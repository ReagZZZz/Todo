import { DurableObject } from 'cloudflare:workers';
import { MESSAGE_RETENTION_MONTHS, PRACTICE } from '../cabinet/practice.ts';
import type { Contact } from './contact.ts';
import {
  base32Decode,
  base32Encode,
  deriveKeys,
  hashPassword,
  hmac,
  type Keys,
  matchTotp,
  newRecoveryCodes,
  normalizeRecoveryCode,
  openSealed,
  passwordProblem,
  randomBytes,
  safeEqual,
  seal,
  toBase64Url,
  toHex,
} from './crypto.ts';
import { type FailureState, NO_FAILURES, registerFailure, remainingLock, SESSION_MAX_MS, sessionAlive } from './policy.ts';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const PREPARATION_MS = 15 * MINUTE;
const TOUCH_EVERY_MS = MINUTE;
const MAX_SESSIONS = 8;
const MAX_MESSAGES_PER_DAY = 200;
const JOURNAL_LENGTH = 300;
/** Au-delà, tout appareil inconnu attend : c'est une attaque répartie sur beaucoup d'adresses. */
const FAILURES_BEFORE_GLOBAL_LOCK = 50;

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value BLOB NOT NULL, at INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS account (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    setup TEXT NOT NULL,
    salt BLOB NOT NULL,
    password BLOB NOT NULL,
    totp BLOB NOT NULL,
    totp_step INTEGER NOT NULL,
    password_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS recovery (code TEXT PRIMARY KEY);
  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY, id TEXT NOT NULL, created_at INTEGER NOT NULL, seen_at INTEGER NOT NULL, agent TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS failures (
    bucket TEXT PRIMARY KEY, failures INTEGER NOT NULL, series INTEGER NOT NULL, last_at INTEGER NOT NULL, locked_until INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS messages (id TEXT PRIMARY KEY, received_at INTEGER NOT NULL, sealed BLOB NOT NULL, read INTEGER NOT NULL DEFAULT 0);
  CREATE TABLE IF NOT EXISTS journal (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, kind TEXT NOT NULL, detail TEXT NOT NULL, times INTEGER NOT NULL DEFAULT 1);
`;

export type JournalKind =
  | 'installation' | 'connexion' | 'echec' | 'blocage' | 'code-de-secours'
  | 'mot-de-passe' | 'codes' | 'deconnexion' | 'sessions-fermees';

/** Qui frappe à la porte, tel que le Worker l'a vu. */
export interface Visitor {
  address: string;
  agent: string;
  device: string | null;
}

export type Mode = 'indisponible' | 'installation' | 'connexion' | 'ouverte';
export type Opened = { kind: 'open'; token: string; device: string };
export type Refused = { kind: 'refused' } | { kind: 'locked'; waitMs: number };

type AccountRow = { setup: string; salt: ArrayBuffer; password: ArrayBuffer; totp: ArrayBuffer; totp_step: number; password_at: number };
type SessionRow = { token: string; id: string; created_at: number; seen_at: number; agent: string };

const bytes = (value: ArrayBuffer) => new Uint8Array(value);
const sha256 = async (text: string) => toHex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))));

/**
 * Le coffre du cabinet : un seul exemplaire, qui garde le compte, les sessions, les
 * messages reçus et le journal des accès. Sans la clé maîtresse, qui n'est pas dans la base
 * mais dans les secrets du Worker, on n'y lit que des dates, des gestes et des noms de navigateur.
 */
export class Vault extends DurableObject<Env> {
  #sql: SqlStorage;
  #keys: Keys | null = null;
  #setup = '';

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.#sql = ctx.storage.sql;
    this.#sql.exec(SCHEMA);
    ctx.blockConcurrencyWhile(() => this.#unlock());
  }

  /** Dérive les clés et vérifie, grâce à un témoin scellé, que ce sont toujours les mêmes. */
  async #unlock(): Promise<void> {
    try {
      const keys = await deriveKeys(this.env.GESTION_MASTER_KEY ?? '');
      const witness = this.#sql.exec<{ value: ArrayBuffer }>("SELECT value FROM meta WHERE key = 'temoin'").toArray()[0];
      if (witness) await openSealed(keys.secrets, bytes(witness.value), 'temoin');
      else this.#sql.exec("INSERT INTO meta VALUES ('temoin', ?, ?)", await seal(keys.secrets, 'dietia', 'temoin'), Date.now());
      this.#setup = toHex(await hmac(keys.fingerprint, `installation:${this.env.GESTION_SETUP_CODE ?? ''}`));
      this.#keys = keys;
    } catch {
      console.error('Coffre fermé : GESTION_MASTER_KEY est absente, trop courte, ou différente de celle d’origine.');
    }
  }

  get #unlocked(): Keys {
    if (!this.#keys) throw new Error('Coffre fermé.');
    return this.#keys;
  }

  // --- État ---------------------------------------------------------------------

  #account(): AccountRow | undefined {
    return this.#sql.exec<AccountRow>('SELECT * FROM account WHERE id = 1').toArray()[0];
  }

  /**
   * L'installation s'ouvre s'il n'y a pas de compte, ou si le code d'installation a changé
   * depuis. C'est la porte de secours : seule la personne qui tient le compte Cloudflare peut
   * poser un nouveau code, donc réinitialiser l'accès.
   */
  #installed(): boolean {
    return this.#account()?.setup === this.#setup;
  }

  async mode(token: string | null): Promise<Mode> {
    if (!this.#keys) return 'indisponible';
    if (!this.#installed()) return 'installation';
    return (await this.#session(token, true)) ? 'ouverte' : 'connexion';
  }

  // --- Essais -------------------------------------------------------------------

  #failures(bucket: string): FailureState {
    const row = this.#sql
      .exec<{ failures: number; series: number; last_at: number; locked_until: number }>('SELECT * FROM failures WHERE bucket = ?', bucket)
      .toArray()[0];
    return row ? { failures: row.failures, series: row.series, lastAt: row.last_at, lockedUntil: row.locked_until } : NO_FAILURES;
  }

  #count(bucket: string, limit?: number): void {
    const now = Date.now();
    const next = registerFailure(this.#failures(bucket), now, limit);
    this.#sql.exec(
      'INSERT OR REPLACE INTO failures VALUES (?, ?, ?, ?, ?)',
      bucket, next.failures, next.series, next.lastAt, next.lockedUntil
    );
    if (remainingLock(next, now) > 0) this.#log('blocage', bucket === 'tous' ? 'Trop d’échecs depuis des appareils inconnus' : 'Une adresse après cinq échecs');
  }

  /**
   * Vérifie une identité. L'essai est compté AVANT la vérification, qui prend du temps :
   * sinon, cent essais envoyés ensemble passeraient tous avant le premier échec.
   */
  async #guarded(purpose: string, visitor: Visitor, check: () => Promise<boolean>): Promise<'ok' | Refused> {
    const keys = this.#unlocked;
    const [deviceId, signature] = (visitor.device ?? '').split('.');
    const expected = await this.#signDevice(deviceId ?? '');
    const known = !!signature && safeEqual(new TextEncoder().encode(signature), new TextEncoder().encode(expected));
    const bucket = known
      ? `${purpose}:appareil:${deviceId}`
      : `${purpose}:adresse:${toHex(await hmac(keys.fingerprint, `adresse:${visitor.address}`)).slice(0, 32)}`;

    const now = Date.now();
    const waitMs = Math.max(remainingLock(this.#failures(bucket), now), known ? 0 : remainingLock(this.#failures('tous'), now));
    if (waitMs > 0) return { kind: 'locked', waitMs };
    this.#count(bucket);

    if (!(await check())) {
      this.#log('echec', visitor.agent);
      if (!known) this.#count('tous', FAILURES_BEFORE_GLOBAL_LOCK);
      return { kind: 'refused' };
    }
    this.#sql.exec('DELETE FROM failures WHERE bucket = ?', bucket);
    return 'ok';
  }

  /** Un appareil déjà connu garde ses propres essais : une attaque extérieure ne peut pas l'enfermer dehors. */
  async #signDevice(id: string): Promise<string> {
    return toBase64Url(await hmac(this.#unlocked.fingerprint, `appareil:${id}`));
  }

  /** Mot de passe ET second facteur. Les deux sont toujours calculés, pour que la durée ne dise pas lequel est faux. */
  async #verify(password: string, code: string): Promise<boolean> {
    const keys = this.#unlocked;
    const account = this.#account();
    if (!account) return false;
    const hash = await hashPassword(password, bytes(account.salt), keys.pepper);
    const secret = base32Decode(await openSealed(keys.secrets, bytes(account.totp), 'totp'));
    const step = await matchTotp(secret, code.replace(/\s/g, ''), Date.now(), account.totp_step);
    const recovery = normalizeRecoveryCode(code);
    const recoveryHash = await this.#recoveryHash(recovery ?? '');

    // À partir d'ici, plus d'attente : deux requêtes simultanées ne peuvent pas user le même code.
    if (!safeEqual(hash, bytes(account.password))) return false;
    if (step !== null) {
      return this.#sql.exec('UPDATE account SET totp_step = ? WHERE id = 1 AND totp_step < ? RETURNING id', step, step).toArray().length === 1;
    }
    if (!recovery) return false;
    const used = this.#sql.exec('DELETE FROM recovery WHERE code = ? RETURNING code', recoveryHash).toArray().length === 1;
    if (used) this.#log('code-de-secours', `${this.#recoveryLeft()} restants`);
    return used;
  }

  async #recoveryHash(code: string): Promise<string> {
    return toHex(await hmac(this.#unlocked.fingerprint, `secours:${code}`));
  }

  #recoveryLeft(): number {
    return this.#sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM recovery').one().n;
  }

  async #replaceRecoveryCodes(): Promise<string[]> {
    const codes = newRecoveryCodes();
    const hashes = await Promise.all(codes.map((code) => this.#recoveryHash(code.replace('-', ''))));
    this.#sql.exec('DELETE FROM recovery');
    for (const hash of hashes) this.#sql.exec('INSERT INTO recovery VALUES (?)', hash);
    return codes;
  }

  // --- Installation -------------------------------------------------------------

  async #setupCodeMatches(setupCode: string): Promise<boolean> {
    const given = toHex(await hmac(this.#unlocked.fingerprint, `installation:${setupCode.trim()}`));
    return safeEqual(new TextEncoder().encode(given), new TextEncoder().encode(this.#setup));
  }

  /** Remet le secret à enregistrer dans l'application d'authentification, valable un quart d'heure. */
  async prepareInstallation(setupCode: string, visitor: Visitor): Promise<{ kind: 'prepared'; secret: string; uri: string } | { kind: 'installed' } | Refused> {
    if (this.#installed()) return { kind: 'installed' };
    const outcome = await this.#guarded('installation', visitor, () => this.#setupCodeMatches(setupCode));
    if (outcome !== 'ok') return outcome;
    let secret = await this.#pendingSecret();
    if (!secret) {
      secret = base32Encode(randomBytes(20));
      this.#sql.exec("INSERT OR REPLACE INTO meta VALUES ('totp', ?, ?)", await seal(this.#unlocked.secrets, secret, 'totp-en-attente'), Date.now());
    }
    const label = encodeURIComponent(`Diétia:${PRACTICE.fullName}`);
    return { kind: 'prepared', secret, uri: `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent('Diétia')}` };
  }

  async #pendingSecret(): Promise<string | null> {
    const row = this.#sql.exec<{ value: ArrayBuffer; at: number }>("SELECT value, at FROM meta WHERE key = 'totp'").toArray()[0];
    if (!row || Date.now() - row.at > PREPARATION_MS) return null;
    return openSealed(this.#unlocked.secrets, bytes(row.value), 'totp-en-attente');
  }

  async install(
    input: { setupCode: string; password: string; code: string },
    visitor: Visitor
  ): Promise<(Opened & { recoveryCodes: string[] }) | { kind: 'installed' } | { kind: 'weak-password'; reason: string } | { kind: 'wrong-code' } | Refused> {
    if (this.#installed()) return { kind: 'installed' };
    const outcome = await this.#guarded('installation', visitor, () => this.#setupCodeMatches(input.setupCode));
    if (outcome !== 'ok') return outcome;
    const weakness = passwordProblem(input.password);
    if (weakness) return { kind: 'weak-password', reason: weakness };

    const keys = this.#unlocked;
    const secret = await this.#pendingSecret();
    const step = secret ? await matchTotp(base32Decode(secret), input.code.replace(/\s/g, ''), Date.now(), 0) : null;
    if (!secret || step === null) return { kind: 'wrong-code' };
    const salt = randomBytes(16);
    const password = await hashPassword(input.password, salt, keys.pepper);
    const totp = await seal(keys.secrets, secret, 'totp');

    // Une autre installation a pu aboutir pendant ces calculs.
    if (this.#installed()) return { kind: 'installed' };
    this.#sql.exec('INSERT OR REPLACE INTO account VALUES (1, ?, ?, ?, ?, ?, ?)', this.#setup, salt, password, totp, step, Date.now());
    this.#sql.exec("DELETE FROM meta WHERE key = 'totp'");
    this.#sql.exec('DELETE FROM sessions');
    this.#log('installation', visitor.agent);
    const recoveryCodes = await this.#replaceRecoveryCodes();
    return { ...(await this.#open(visitor)), recoveryCodes };
  }

  // --- Sessions -----------------------------------------------------------------

  async #open(visitor: Visitor): Promise<Opened> {
    const token = toBase64Url(randomBytes(32));
    const now = Date.now();
    this.#sql.exec('INSERT INTO sessions VALUES (?, ?, ?, ?, ?)', await sha256(token), toHex(randomBytes(8)), now, now, visitor.agent);
    this.#sql.exec('DELETE FROM sessions WHERE token NOT IN (SELECT token FROM sessions ORDER BY seen_at DESC LIMIT ?)', MAX_SESSIONS);
    await this.#planCleaning();
    const deviceId = toHex(randomBytes(8));
    return { kind: 'open', token, device: `${deviceId}.${await this.#signDevice(deviceId)}` };
  }

  async #session(token: string | null, touch: boolean): Promise<SessionRow | null> {
    if (!token || !this.#keys || !this.#installed()) return null;
    const hash = await sha256(token);
    const row = this.#sql.exec<SessionRow>('SELECT * FROM sessions WHERE token = ?', hash).toArray()[0];
    if (!row) return null;
    const now = Date.now();
    if (!sessionAlive({ createdAt: row.created_at, seenAt: row.seen_at }, now)) {
      this.#sql.exec('DELETE FROM sessions WHERE token = ?', hash);
      return null;
    }
    if (touch && now - row.seen_at > TOUCH_EVERY_MS) this.#sql.exec('UPDATE sessions SET seen_at = ? WHERE token = ?', now, hash);
    return row;
  }

  /** `touch` : la requête vient d'un geste de la praticienne, donc prolonge la session. */
  async isOpen(token: string | null, touch: boolean): Promise<boolean> {
    return (await this.#session(token, touch)) !== null;
  }

  async signIn(input: { password: string; code: string }, visitor: Visitor): Promise<Opened | Refused> {
    const outcome = await this.#guarded('connexion', visitor, () => this.#verify(input.password, input.code));
    if (outcome !== 'ok') return outcome;
    this.#log('connexion', visitor.agent);
    return this.#open(visitor);
  }

  async signOut(token: string): Promise<void> {
    const session = await this.#session(token, false);
    if (!session) return;
    this.#sql.exec('DELETE FROM sessions WHERE id = ?', session.id);
    this.#log('deconnexion', session.agent);
  }

  async closeOtherSessions(token: string): Promise<number | null> {
    const session = await this.#session(token, true);
    if (!session) return null;
    const closed = this.#sql.exec('DELETE FROM sessions WHERE id != ? RETURNING id', session.id).toArray().length;
    this.#log('sessions-fermees', String(closed));
    return closed;
  }

  // --- Gestion de l'accès -------------------------------------------------------

  async changePassword(token: string, input: { password: string; code: string; newPassword: string }, visitor: Visitor): Promise<'ok' | 'closed' | Refused> {
    const session = await this.#session(token, true);
    if (!session) return 'closed';
    const outcome = await this.#guarded('connexion', visitor, () => this.#verify(input.password, input.code));
    if (outcome !== 'ok') return outcome;
    const salt = randomBytes(16);
    const hash = await hashPassword(input.newPassword, salt, this.#unlocked.pepper);
    this.#sql.exec('UPDATE account SET salt = ?, password = ?, password_at = ? WHERE id = 1', salt, hash, Date.now());
    this.#sql.exec('DELETE FROM sessions WHERE id != ?', session.id);
    this.#log('mot-de-passe', session.agent);
    return 'ok';
  }

  async renewRecoveryCodes(token: string, input: { password: string; code: string }, visitor: Visitor): Promise<{ kind: 'renewed'; recoveryCodes: string[] } | 'closed' | Refused> {
    const session = await this.#session(token, true);
    if (!session) return 'closed';
    const outcome = await this.#guarded('connexion', visitor, () => this.#verify(input.password, input.code));
    if (outcome !== 'ok') return outcome;
    this.#log('codes', session.agent);
    return { kind: 'renewed', recoveryCodes: await this.#replaceRecoveryCodes() };
  }

  async security(token: string) {
    const session = await this.#session(token, false);
    if (!session) return null;
    return {
      passwordChangedAt: this.#account()!.password_at,
      recoveryCodesLeft: this.#recoveryLeft(),
      sessions: this.#sql
        .exec<SessionRow>('SELECT * FROM sessions ORDER BY seen_at DESC')
        .toArray()
        .map((row) => ({ id: row.id, agent: row.agent, openedAt: row.created_at, seenAt: row.seen_at, current: row.id === session.id })),
      journal: this.#sql
        .exec<{ at: number; kind: JournalKind; detail: string; times: number }>('SELECT at, kind, detail, times FROM journal ORDER BY id DESC LIMIT 60')
        .toArray(),
    };
  }

  async recordsKey(token: string): Promise<string | null> {
    return (await this.#session(token, true)) ? toBase64Url(this.#unlocked.records) : null;
  }

  #log(kind: JournalKind, detail: string): void {
    const now = Date.now();
    // Les échecs d'une même heure tiennent sur une ligne : une attaque ne peut pas effacer le reste du journal.
    const last = this.#sql.exec<{ id: number; at: number; kind: string }>('SELECT id, at, kind FROM journal ORDER BY id DESC LIMIT 1').toArray()[0];
    if (last && last.kind === kind && (kind === 'echec' || kind === 'blocage') && now - last.at < 60 * MINUTE) {
      this.#sql.exec('UPDATE journal SET times = times + 1 WHERE id = ?', last.id);
      return;
    }
    this.#sql.exec('INSERT INTO journal (at, kind, detail) VALUES (?, ?, ?)', now, kind, detail);
    this.#sql.exec('DELETE FROM journal WHERE id <= (SELECT MAX(id) FROM journal) - ?', JOURNAL_LENGTH);
  }

  // --- Messages du formulaire de contact ----------------------------------------

  async receive(contact: Contact): Promise<boolean> {
    if (!this.#keys) return false;
    const now = Date.now();
    const today = this.#sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM messages WHERE received_at > ?', now - DAY).one().n;
    if (today >= MAX_MESSAGES_PER_DAY) return false;
    const id = toHex(randomBytes(8));
    this.#sql.exec('INSERT INTO messages (id, received_at, sealed) VALUES (?, ?, ?)', id, now, await seal(this.#keys.messages, JSON.stringify(contact), `message:${id}`));
    await this.#planCleaning();
    return true;
  }

  async messages(token: string) {
    if (!(await this.#session(token, false))) return null;
    const rows = this.#sql
      .exec<{ id: string; received_at: number; sealed: ArrayBuffer; read: number }>('SELECT * FROM messages ORDER BY received_at DESC LIMIT 500')
      .toArray();
    return Promise.all(
      rows.map(async (row) => ({
        id: row.id,
        receivedAt: row.received_at,
        read: row.read === 1,
        ...(JSON.parse(await openSealed(this.#unlocked.messages, bytes(row.sealed), `message:${row.id}`)) as Contact),
      }))
    );
  }

  async markMessage(token: string, id: string, read: boolean): Promise<'ok' | 'closed' | 'missing'> {
    if (!(await this.#session(token, true))) return 'closed';
    return this.#sql.exec('UPDATE messages SET read = ? WHERE id = ? RETURNING id', read ? 1 : 0, id).toArray().length ? 'ok' : 'missing';
  }

  async deleteMessage(token: string, id: string): Promise<'ok' | 'closed' | 'missing'> {
    if (!(await this.#session(token, true))) return 'closed';
    return this.#sql.exec('DELETE FROM messages WHERE id = ? RETURNING id', id).toArray().length ? 'ok' : 'missing';
  }

  // --- Ménage quotidien ----------------------------------------------------------

  async #planCleaning(): Promise<void> {
    if ((await this.ctx.storage.getAlarm()) === null) await this.ctx.storage.setAlarm(Date.now() + DAY);
  }

  async alarm(): Promise<void> {
    const now = Date.now();
    const oldest = new Date(now);
    oldest.setMonth(oldest.getMonth() - MESSAGE_RETENTION_MONTHS);
    this.#sql.exec('DELETE FROM messages WHERE received_at < ?', oldest.getTime());
    this.#sql.exec('DELETE FROM journal WHERE at < ?', oldest.getTime());
    this.#sql.exec('DELETE FROM sessions WHERE created_at < ?', now - SESSION_MAX_MS);
    this.#sql.exec('DELETE FROM failures WHERE MAX(last_at, locked_until) < ?', now - DAY);
    await this.ctx.storage.setAlarm(now + DAY);
  }
}
