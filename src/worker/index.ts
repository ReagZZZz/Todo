import { ACCESS_PAGES, GESTION_PAGE, PRIVATE_FILES, REFUSAL_PAGE } from '../../build/private.js';
import { PRACTICE } from '../cabinet/practice.ts';
import { describeAgent } from './agent.ts';
import { parseContact } from './contact.ts';
import { passwordProblem } from './crypto.ts';
import { file, json, page } from './headers.ts';
import { clientBucket } from './policy.ts';
import { cameFromHere, isSameOrigin, readBody, readCookie, RequestProblem } from './requests.ts';
import type { Opened, Refused, Visitor } from './vault.ts';

export { Vault } from './vault.ts';

const MAX_BODY = 16 * 1024;
const SESSION_COOKIE = '__Host-gestion';
const DEVICE_COOKIE = '__Host-appareil';
const COOKIE = 'Path=/; Secure; HttpOnly; SameSite=Strict';
const SIX_MONTHS = 180 * 24 * 60 * 60;

const problem = (status: number, error: string, extra: Record<string, string> = {}) => json({ error }, status, extra);
/** « closed » distingue une session fermée d'un mot de passe mal tapé : les deux répondent 401. */
const closed = () => json({ error: 'Votre session est fermée. Reconnectez-vous.', closed: true }, 401);

/**
 * Les données restent dans l'Union européenne, où que se trouve le visiteur (DATA_JURISDICTION
 * dans wrangler.jsonc). Le moteur local ne connaît pas cette règle : on l'y laisse vide.
 */
const vaultOf = (env: Env) =>
  (env.DATA_JURISDICTION ? env.VAULT.jurisdiction(env.DATA_JURISDICTION) : env.VAULT).getByName('cabinet');
type VaultStub = ReturnType<typeof vaultOf>;

const visitorOf = (request: Request): Visitor => ({
  address: clientBucket(request.headers.get('cf-connecting-ip')),
  agent: describeAgent(request.headers.get('user-agent') ?? ''),
  device: readCookie(request, DEVICE_COOKIE),
});

const isConfigured = (env: Env) => (env.GESTION_MASTER_KEY?.length ?? 0) >= 32 && (env.GESTION_SETUP_CODE?.length ?? 0) >= 16;

export default {
  async fetch(request, env): Promise<Response> {
    try {
      return await route(request, env);
    } catch (error) {
      if (error instanceof RequestProblem) return problem(error.status, error.message);
      console.error('Erreur inattendue', error instanceof Error ? error.message : 'inconnue');
      return problem(500, 'Une erreur est survenue. Réessayez dans un instant.');
    }
  },
} satisfies ExportedHandler<Env>;

async function route(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (url.protocol === 'http:' && !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
    if (request.method !== 'GET') return problem(403, 'Connexion non chiffrée refusée.');
    url.protocol = 'https:';
    return file(null, 308, { location: url.href });
  }
  const { pathname } = url;
  if (pathname === '/api/contact') return contact(request, env);
  if (pathname === '/gestion') return gestion(request, env);
  if (pathname === '/gestion/') return file(null, 308, { location: '/gestion' });
  if (pathname.startsWith('/gestion/app/')) return privateFile(request, env, pathname.slice('/gestion/app/'.length));
  if (pathname.startsWith('/gestion/api/')) return api(request, env, pathname.slice('/gestion/api/'.length));
  return problem(404, 'Rien à cette adresse.');
}

// --- Page et fichiers de Diétia -------------------------------------------------

async function gestion(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') return problem(405, 'Méthode refusée.', { allow: 'GET' });
  if (!isConfigured(env)) return page(ACCESS_PAGES.indisponible, 503);
  const mode = await vaultOf(env).mode(readCookie(request, SESSION_COOKIE));
  if (mode === 'indisponible') return page(ACCESS_PAGES.indisponible, 503);
  return page(mode === 'ouverte' ? GESTION_PAGE : ACCESS_PAGES[mode]);
}

const TYPES: Record<string, string> = {
  js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  svg: 'image/svg+xml',
  woff2: 'font/woff2',
};

async function privateFile(request: Request, env: Env, name: string): Promise<Response> {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token || !isConfigured(env) || !(await vaultOf(env).isOpen(token, false))) return closed();
  if (!Object.hasOwn(PRIVATE_FILES, name)) return problem(404, 'Rien à cette adresse.');
  const { body, encoding, etag } = PRIVATE_FILES[name];
  const headers = { 'cache-control': 'private, no-cache', etag, 'content-type': TYPES[name.split('.').pop()!] ?? 'application/octet-stream' };
  if (request.headers.get('if-none-match')?.replace(/^W\//, '') === etag) return file(null, 304, headers);
  return file(encoding === 'text' ? body : Uint8Array.from(atob(body), (char) => char.charCodeAt(0)), 200, headers);
}

// --- Données de Diétia ------------------------------------------------------------

type Handler = (context: { vault: VaultStub; body: Record<string, unknown>; token: string; visitor: Visitor }) => Promise<Response>;

const text = (value: unknown): string => (typeof value === 'string' ? value : '');
const missing = () => problem(404, 'Ce message n’existe plus.');

function refused(outcome: Refused): Response {
  if (outcome.kind === 'refused') return problem(401, 'Mot de passe ou code incorrect.');
  const minutes = Math.ceil(outcome.waitMs / 60_000);
  const wait = minutes < 90 ? `${minutes} minute${minutes > 1 ? 's' : ''}` : `${Math.ceil(minutes / 60)} heures`;
  return problem(429, `Trop d’essais. Réessayez dans ${wait}.`, { 'retry-after': String(Math.ceil(outcome.waitMs / 1000)) });
}

function opened(session: Opened, data: unknown, status = 200): Response {
  const response = json(data, status);
  response.headers.append('set-cookie', `${SESSION_COOKIE}=${session.token}; ${COOKIE}`);
  response.headers.append('set-cookie', `${DEVICE_COOKIE}=${session.device}; ${COOKIE}; Max-Age=${SIX_MONTHS}`);
  return response;
}

/** Ouvertes sans session : ce sont elles qui la créent. */
const DOOR: Record<string, Handler> = {
  async 'installation/preparation'({ vault, body, visitor }) {
    const outcome = await vault.prepareInstallation(text(body.setupCode), visitor);
    if (outcome.kind === 'prepared') return json({ secret: outcome.secret, uri: outcome.uri });
    if (outcome.kind === 'installed') return problem(409, 'L’accès est déjà installé.');
    return outcome.kind === 'refused' ? problem(401, 'Ce code d’installation n’est pas le bon.') : refused(outcome);
  },

  async installation({ vault, body, visitor }) {
    const outcome = await vault.install({ setupCode: text(body.setupCode), password: text(body.password), code: text(body.code) }, visitor);
    if (outcome.kind === 'open') return opened(outcome, { recoveryCodes: outcome.recoveryCodes }, 201);
    if (outcome.kind === 'installed') return problem(409, 'L’accès est déjà installé.');
    if (outcome.kind === 'weak-password') return json({ error: outcome.reason, field: 'password' }, 422);
    if (outcome.kind === 'wrong-code') {
      return json({ error: 'Ce code ne correspond pas. Vérifiez l’heure de votre téléphone, puis saisissez le code affiché maintenant.', field: 'code' }, 422);
    }
    return outcome.kind === 'refused' ? problem(401, 'Ce code d’installation n’est pas le bon.') : refused(outcome);
  },

  async connexion({ vault, body, visitor }) {
    const outcome = await vault.signIn({ password: text(body.password).slice(0, 512), code: text(body.code).slice(0, 32) }, visitor);
    return outcome.kind === 'open' ? opened(outcome, { ok: true }) : refused(outcome);
  },
};

const WRITE: Record<string, Handler> = {
  async deconnexion({ vault, token }) {
    await vault.signOut(token);
    return json({ ok: true }, 200, { 'set-cookie': `${SESSION_COOKIE}=; ${COOKIE}; Max-Age=0`, 'clear-site-data': '"cache"' });
  },

  async presence({ vault, token }) {
    return (await vault.isOpen(token, true)) ? json({ ok: true }) : closed();
  },

  async 'messages/lu'({ vault, token, body }) {
    const outcome = await vault.markMessage(token, text(body.id), body.read === true);
    return outcome === 'ok' ? json({ ok: true }) : outcome === 'closed' ? closed() : missing();
  },

  async 'messages/suppression'({ vault, token, body }) {
    const outcome = await vault.deleteMessage(token, text(body.id));
    return outcome === 'ok' ? json({ ok: true }) : outcome === 'closed' ? closed() : missing();
  },

  async 'securite/fermer-sessions'({ vault, token }) {
    const count = await vault.closeOtherSessions(token);
    return count === null ? closed() : json({ closed: count });
  },

  async 'securite/mot-de-passe'({ vault, token, body, visitor }) {
    const newPassword = text(body.newPassword);
    if (!(await vault.isOpen(token, true))) return closed();
    const weakness = passwordProblem(newPassword);
    if (weakness) return json({ error: weakness, field: 'newPassword' }, 422);
    const outcome = await vault.changePassword(token, { password: text(body.password).slice(0, 512), code: text(body.code).slice(0, 32), newPassword }, visitor);
    return outcome === 'ok' ? json({ ok: true }) : outcome === 'closed' ? closed() : refused(outcome);
  },

  async 'securite/codes'({ vault, token, body, visitor }) {
    const outcome = await vault.renewRecoveryCodes(token, { password: text(body.password).slice(0, 512), code: text(body.code).slice(0, 32) }, visitor);
    if (outcome === 'closed') return closed();
    return outcome.kind === 'renewed' ? json({ recoveryCodes: outcome.recoveryCodes }) : refused(outcome);
  },
};

const READ: Record<string, (vault: VaultStub, token: string) => Promise<Response>> = {
  async cle(vault, token) {
    const key = await vault.recordsKey(token);
    return key ? json({ key }) : closed();
  },
  async messages(vault, token) {
    const messages = await vault.messages(token);
    return messages ? json({ messages }) : closed();
  },
  async securite(vault, token) {
    const state = await vault.security(token);
    return state ? json(state) : closed();
  },
};

async function api(request: Request, env: Env, name: string): Promise<Response> {
  if (!isConfigured(env)) return problem(503, 'L’espace de gestion n’est pas encore configuré.');
  const reads = Object.hasOwn(READ, name);
  const door = Object.hasOwn(DOOR, name);
  const writes = Object.hasOwn(WRITE, name);
  if (!reads && !door && !writes) return problem(404, 'Rien à cette adresse.');
  if (request.method !== (reads ? 'GET' : 'POST')) return problem(405, 'Méthode refusée.', { allow: reads ? 'GET' : 'POST' });

  const token = readCookie(request, SESSION_COOKIE);
  if (reads) {
    if (!token || !cameFromHere(request)) return closed();
    return READ[name](vaultOf(env), token);
  }

  if (!isSameOrigin(request)) return problem(403, 'Requête refusée : elle ne vient pas de ce site.');
  const visitor = visitorOf(request);
  if (door && !(await env.LIMIT_ACCESS.limit({ key: visitor.address })).success) {
    return problem(429, 'Trop d’essais. Réessayez dans une minute.', { 'retry-after': '60' });
  }
  if (writes && !token) return closed();
  const body = await readBody(request, MAX_BODY);
  if (typeof body !== 'object' || body === null) return problem(400, 'La requête est illisible.');
  return (door ? DOOR : WRITE)[name]({ vault: vaultOf(env), body: body as Record<string, unknown>, token: token ?? '', visitor });
}

// --- Formulaire de contact -----------------------------------------------------------

const escape = (value: string) => value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

async function contact(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') return problem(405, 'Méthode refusée.', { allow: 'POST' });
  const isForm = (request.headers.get('content-type') ?? '').startsWith('application/x-www-form-urlencoded');
  /** Sans JavaScript, le navigateur affiche la réponse telle quelle : il lui faut une page. */
  const answer = (status: number, error: string, field: string | null = null) =>
    isForm
      ? page(REFUSAL_PAGE.replace('%RAISON%', () => escape(error)), status)
      : json({ error, field }, status);

  if (!isSameOrigin(request)) return answer(403, 'Le message ne vient pas du formulaire du cabinet.');
  const { success } = await env.LIMIT_CONTACT.limit({ key: clientBucket(request.headers.get('cf-connecting-ip')) });
  if (!success) return answer(429, `Trop de messages d’affilée. Attendez une minute, ou appelez le ${PRACTICE.phone}.`);

  let input: unknown;
  try {
    input = await readBody(request, MAX_BODY, { allowForm: true });
  } catch (error) {
    if (error instanceof RequestProblem) return answer(error.status, error.message);
    throw error;
  }
  if (isForm) {
    const form = input as Record<string, unknown>;
    form.consent = form.consent === 'on';
  }

  const result = parseContact(input);
  if (result.kind === 'rejected') return answer(422, result.error, result.field);
  const received = (env.GESTION_MASTER_KEY?.length ?? 0) >= 32 && (await vaultOf(env).receive(result.contact));
  if (!received) return answer(503, `Le formulaire est momentanément indisponible. Appelez le ${PRACTICE.phone} ou écrivez à ${PRACTICE.email}.`);
  return isForm ? file(null, 303, { location: '/message-recu' }) : json({ ok: true }, 201);
}
