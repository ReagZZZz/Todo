import { scrypt, timingSafeEqual } from 'node:crypto';
import { PRACTICE } from '../cabinet/practice.ts';

/**
 * Toute la cryptographie du site. Rien d'inventé ici : scrypt, HKDF, HMAC, AES-GCM et
 * TOTP (RFC 6238), fournis par la plateforme et assemblés simplement.
 */

/** Octets en mémoire propre à la page (jamais partagée) : c'est ce qu'exige l'API de chiffrement. */
export type Bytes = Uint8Array<ArrayBuffer>;

const utf8 = new TextEncoder();

export const randomBytes = (length: number): Bytes => crypto.getRandomValues(new Uint8Array(length));

export const toHex = (bytes: Bytes): string => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
export const toBase64Url = (bytes: Bytes): string =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export function safeEqual(a: Bytes, b: Bytes): boolean {
  return a.length === b.length && timingSafeEqual(a, b);
}

// --- Clés -------------------------------------------------------------------

export interface Keys {
  /** Mélangée au mot de passe : une copie de la base seule ne permet pas de le deviner. */
  pepper: Bytes;
  /** Empreintes d'adresses IP, de jetons et de codes de secours. */
  fingerprint: Bytes;
  /** Remise au navigateur une fois la session ouverte, pour chiffrer les dossiers. */
  records: Bytes;
  messages: CryptoKey;
  secrets: CryptoKey;
}

/** Un seul secret est à conserver ; chaque usage en reçoit une clé différente (HKDF). */
export async function deriveKeys(master: string): Promise<Keys> {
  if (!master || master.length < 32) throw new Error('GESTION_MASTER_KEY doit contenir au moins 32 caractères.');
  const material = await crypto.subtle.importKey('raw', utf8.encode(master), 'HKDF', false, ['deriveBits']);
  const derive = async (usage: string) =>
    new Uint8Array(
      await crypto.subtle.deriveBits(
        { name: 'HKDF', hash: 'SHA-256', salt: utf8.encode('dietia/v1'), info: utf8.encode(usage) },
        material,
        256
      )
    );
  const aes = async (usage: string) =>
    crypto.subtle.importKey('raw', await derive(usage), 'AES-GCM', false, ['encrypt', 'decrypt']);
  return {
    pepper: await derive('mot-de-passe'),
    fingerprint: await derive('empreintes'),
    records: await derive('dossiers'),
    messages: await aes('messages'),
    secrets: await aes('secrets'),
  };
}

export async function hmac(key: Bytes, data: string | Bytes, hash: 'SHA-1' | 'SHA-256' = 'SHA-256'): Promise<Bytes> {
  const imported = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', imported, typeof data === 'string' ? utf8.encode(data) : data));
}

// --- Texte scellé (AES-GCM, vecteur d'initialisation en tête) ----------------

export async function seal(key: CryptoKey, text: string, context: string): Promise<Bytes> {
  const iv = randomBytes(12);
  const sealed = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: utf8.encode(context) }, key, utf8.encode(text));
  const out = new Uint8Array(iv.length + sealed.byteLength);
  out.set(iv);
  out.set(new Uint8Array(sealed), iv.length);
  return out;
}

export async function openSealed(key: CryptoKey, sealed: Bytes, context: string): Promise<string> {
  const clear = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: sealed.slice(0, 12), additionalData: utf8.encode(context) },
    key,
    sealed.slice(12)
  );
  return new TextDecoder().decode(clear);
}

// --- Mot de passe -------------------------------------------------------------

/** Réglages recommandés par l'OWASP pour 16 Mio de mémoire. */
const SCRYPT = { N: 2 ** 14, r: 8, p: 5, maxmem: 64 * 1024 * 1024 };

export async function hashPassword(password: string, salt: Bytes, pepper: Bytes): Promise<Bytes> {
  const stretched = await new Promise<Bytes>((resolve, reject) =>
    scrypt(password.normalize('NFKC'), salt, 32, SCRYPT, (error, key) => (error ? reject(error) : resolve(new Uint8Array(key))))
  );
  return hmac(pepper, stretched);
}

/** Sans majuscules ni accents. */
const bare = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

const PREDICTABLE = [
  'motdepasse', 'password', 'azertyuiop', 'azerty', 'qwertyuiop', 'qwerty', '1234567890', '123456789', '0123456789',
  'dieteticienne', 'dietetique', 'dietia', 'nutrition', 'gestion', 'cabinet', 'admin', 'bonjour',
  bare(PRACTICE.firstName), bare(PRACTICE.lastName),
];

/** Ce qui ne va pas dans le mot de passe choisi, ou null s'il convient. */
export function passwordProblem(password: string): string | null {
  const text = password.normalize('NFKC');
  const length = [...text].length;
  if (length < 12) return 'Choisissez au moins 12 caractères. Quatre mots sans rapport entre eux font très bien l’affaire.';
  if (length > 128) return 'Le mot de passe est limité à 128 caractères.';
  let rest = bare(text);
  for (const chunk of PREDICTABLE) rest = rest.replaceAll(chunk, '');
  if (rest.length < 8 || new Set(rest).size < 5) return 'Ce mot de passe est trop facile à deviner. Essayez quatre mots sans rapport entre eux.';
  return null;
}

// --- Codes à usage unique (RFC 6238) --------------------------------------------

const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function base32Encode(bytes: Bytes): string {
  let bits = 0;
  let value = 0;
  let out = '';
  for (const byte of bytes) {
    value = ((value << 8) | byte) & 0xffff;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      out += BASE32[(value >>> bits) & 31];
    }
  }
  return bits > 0 ? out + BASE32[(value << (5 - bits)) & 31] : out;
}

export function base32Decode(text: string): Bytes {
  const out: number[] = [];
  let bits = 0;
  let value = 0;
  for (const char of text) {
    const index = BASE32.indexOf(char);
    if (index < 0) throw new Error('Base32 invalide.');
    value = ((value << 5) | index) & 0xffff;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      out.push((value >>> bits) & 255);
    }
  }
  return new Uint8Array(out);
}

export const TOTP_PERIOD_MS = 30_000;

export async function totpAt(secret: Bytes, step: number): Promise<string> {
  const counter = new DataView(new ArrayBuffer(8));
  counter.setUint32(0, Math.floor(step / 2 ** 32));
  counter.setUint32(4, step >>> 0);
  const digest = await hmac(secret, new Uint8Array(counter.buffer), 'SHA-1');
  const offset = digest[digest.length - 1] & 15;
  const number = new DataView(digest.buffer, digest.byteOffset).getUint32(offset) & 0x7fffffff;
  return String(number % 1_000_000).padStart(6, '0');
}

/**
 * Rend le pas de temps du code s'il est juste, sinon null. Un pas d'écart est toléré pour
 * les horloges décalées. Un pas déjà utilisé (`lastStep`) n'est jamais accepté deux fois.
 */
export async function matchTotp(secret: Bytes, code: string, now: number, lastStep: number): Promise<number | null> {
  if (!/^[0-9]{6}$/.test(code)) return null;
  const current = Math.floor(now / TOTP_PERIOD_MS);
  let matched: number | null = null;
  for (const step of [current - 1, current, current + 1]) {
    if (safeEqual(utf8.encode(await totpAt(secret, step)), utf8.encode(code)) && step > lastStep) matched = step;
  }
  return matched;
}

// --- Codes de secours -------------------------------------------------------------

/** Alphabet de Crockford : ni I, ni L, ni O, ni U, pour recopier sans se tromper. */
const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

export function newRecoveryCodes(): string[] {
  const codes = new Set<string>();
  while (codes.size < 8) {
    const symbols = [...randomBytes(10)].map((byte) => CROCKFORD[byte & 31]).join('');
    codes.add(`${symbols.slice(0, 5)}-${symbols.slice(5)}`);
  }
  return [...codes];
}

export function normalizeRecoveryCode(input: string): string | null {
  const text = input.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  return /^[0-9A-HJKMNP-TV-Z]{10}$/.test(text) ? text : null;
}
