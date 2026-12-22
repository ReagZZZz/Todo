import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  base32Decode,
  base32Encode,
  deriveKeys,
  hashPassword,
  matchTotp,
  newRecoveryCodes,
  normalizeRecoveryCode,
  openSealed,
  passwordProblem,
  safeEqual,
  seal,
  totpAt,
} from '../../src/worker/crypto.ts';

const ascii = (s: string) => new TextEncoder().encode(s);
const MASTER = 'ceci-est-un-secret-de-test-assez-long-pour-passer';

test('base32 suit les vecteurs de la RFC 4648 (sans remplissage)', () => {
  const vectors: [string, string][] = [
    ['', ''],
    ['f', 'MY'],
    ['fo', 'MZXQ'],
    ['foo', 'MZXW6'],
    ['foob', 'MZXW6YQ'],
    ['fooba', 'MZXW6YTB'],
    ['foobar', 'MZXW6YTBOI'],
  ];
  for (const [clear, encoded] of vectors) {
    assert.equal(base32Encode(ascii(clear)), encoded);
    assert.deepEqual(base32Decode(encoded), ascii(clear));
  }
});

test('TOTP suit les vecteurs SHA-1 de la RFC 6238', async () => {
  const secret = ascii('12345678901234567890');
  const vectors: [number, string][] = [
    [59, '287082'],
    [1111111109, '081804'],
    [1111111111, '050471'],
    [1234567890, '005924'],
    [2000000000, '279037'],
    [20000000000, '353130'],
  ];
  for (const [seconds, code] of vectors) {
    assert.equal(await totpAt(secret, Math.floor(seconds / 30)), code);
  }
});

test('un code TOTP est accepté à un pas près, pas à deux', async () => {
  const secret = ascii('12345678901234567890');
  const now = 1234567890_000;
  const step = Math.floor(now / 30_000);
  for (const offset of [-1, 0, 1]) {
    assert.equal(await matchTotp(secret, await totpAt(secret, step + offset), now, 0), step + offset);
  }
  for (const offset of [-2, 2]) {
    assert.equal(await matchTotp(secret, await totpAt(secret, step + offset), now, 0), null);
  }
});

test('un code TOTP déjà utilisé est refusé', async () => {
  const secret = ascii('12345678901234567890');
  const now = 1234567890_000;
  const step = Math.floor(now / 30_000);
  const code = await totpAt(secret, step);
  assert.equal(await matchTotp(secret, code, now, step), null);
  assert.equal(await matchTotp(secret, code, now, step - 1), step);
});

test('un code TOTP mal formé est refusé', async () => {
  const secret = ascii('12345678901234567890');
  for (const code of ['', '12345', '1234567', 'abcdef', '１２３４５６', '-12345', '12 345']) {
    assert.equal(await matchTotp(secret, code, 1234567890_000, 0), null);
  }
});

test('le hachage du mot de passe dépend du sel et du secret du serveur', async () => {
  const keys = await deriveKeys(MASTER);
  const other = await deriveKeys(MASTER + '!');
  const salt = new Uint8Array(16).fill(1);
  const a = await hashPassword('trois petits radis roses', salt, keys.pepper);
  assert.equal(a.length, 32);
  assert.ok(safeEqual(a, await hashPassword('trois petits radis roses', salt, keys.pepper)));
  assert.ok(!safeEqual(a, await hashPassword('trois petits radis rose', salt, keys.pepper)));
  assert.ok(!safeEqual(a, await hashPassword('trois petits radis roses', new Uint8Array(16).fill(2), keys.pepper)));
  assert.ok(!safeEqual(a, await hashPassword('trois petits radis roses', salt, other.pepper)));
});

test('un accent composé ou décomposé donne le même mot de passe', async () => {
  const { pepper } = await deriveKeys(MASTER);
  const salt = new Uint8Array(16).fill(1);
  const composed = await hashPassword('crème fraîche épaisse', salt, pepper);
  const decomposed = await hashPassword('crème fraîche épaisse'.normalize('NFD'), salt, pepper);
  assert.ok(safeEqual(composed, decomposed));
});

test('les mots de passe trop courts ou triviaux sont refusés', () => {
  for (const weak of ['', 'court', 'onzecaractr', 'aaaaaaaaaaaaaaaa', '121212121212', 'motdepasse123', 'azertyuiop123', '123456789012', 'Dietia-gestion']) {
    assert.notEqual(passwordProblem(weak), null, weak);
  }
  assert.notEqual(passwordProblem('x'.repeat(100) + 'abcdefghijkl'.repeat(20)), null);
  assert.equal(passwordProblem('trois petits radis roses'), null);
});

test('les clés dérivées sont stables et toutes différentes', async () => {
  const a = await deriveKeys(MASTER);
  const b = await deriveKeys(MASTER);
  assert.deepEqual(a.pepper, b.pepper);
  assert.deepEqual(a.records, b.records);
  const values = [a.pepper, a.records, a.fingerprint].map((k) => Buffer.from(k).toString('hex'));
  assert.equal(new Set(values).size, values.length);
});

test('un secret maître absent ou trop court est refusé', async () => {
  await assert.rejects(deriveKeys(''));
  await assert.rejects(deriveKeys('trop-court'));
});

test('un texte scellé se rouvre, et toute altération est détectée', async () => {
  const { messages } = await deriveKeys(MASTER);
  const sealed = await seal(messages, 'Bonjour, je voudrais un rendez-vous.', 'message:1');
  assert.ok(!Buffer.from(sealed).toString('utf8').includes('rendez-vous'));
  assert.equal(await openSealed(messages, sealed, 'message:1'), 'Bonjour, je voudrais un rendez-vous.');

  await assert.rejects(openSealed(messages, sealed, 'message:2'), 'le contexte est authentifié');
  const altered = sealed.slice();
  altered[altered.length - 1] ^= 1;
  await assert.rejects(openSealed(messages, altered, 'message:1'));
});

test('deux scellés du même texte diffèrent', async () => {
  const { messages } = await deriveKeys(MASTER);
  const a = await seal(messages, 'même texte', 'x');
  const b = await seal(messages, 'même texte', 'x');
  assert.notDeepEqual(a, b);
});

test('huit codes de secours distincts, tolérants à la saisie', () => {
  const codes = newRecoveryCodes();
  assert.equal(codes.length, 8);
  assert.equal(new Set(codes).size, 8);
  for (const code of codes) assert.match(code, /^[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}$/);
  assert.equal(normalizeRecoveryCode(' 7k3mp-9xq2r '), '7K3MP9XQ2R');
  assert.equal(normalizeRecoveryCode('OIL00 11111'), '0110011111');
  assert.equal(normalizeRecoveryCode('123456'), null);
  assert.equal(normalizeRecoveryCode('7K3MP-9XQ2'), null);
});
