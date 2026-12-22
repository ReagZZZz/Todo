import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { base32Decode, type Bytes, totpAt } from '../../src/worker/crypto.ts';
import { cookiesOf, MASTER_KEY, SETUP_CODE, startSite, type Site } from './harness.ts';

/** Ce que promet ARCHITECTURE.md quand un secret change sur le Worker : la même base, d'autres clés. */
const NEW_CODE = 'un-autre-code-installation-43';
const OLD_PASSWORD = 'trois petits radis roses';
const NEW_PASSWORD = 'quatre navets violets et ronds';
const step = () => Math.floor(Date.now() / 30_000);
/** Installation avec le code du moment, connexion avec le suivant : les deux restent valables si la demi-minute change en route. */
const codeNow = (secret: Bytes) => totpAt(secret, step());
const codeNext = (secret: Bytes) => totpAt(secret, step() + 1);

let site: Site;
after(() => site?.stop());

async function restart(secrets: Record<string, string>): Promise<void> {
  await site.stop(true);
  site = await startSite(secrets, site.state);
}
async function install(setupCode: string, password: string): Promise<{ cookie: string; secret: Bytes }> {
  const { secret } = (await (await site.call('/gestion/api/installation/preparation', { body: { setupCode } })).json()) as { secret: string };
  const code = await codeNow(base32Decode(secret));
  const response = await site.call('/gestion/api/installation', { body: { setupCode, password, code } });
  assert.equal(response.status, 201, await response.clone().text());
  return { cookie: cookiesOf(response), secret: base32Decode(secret) };
}
const signIn = async (password: string, secret: Bytes) => site.call('/gestion/api/connexion', { body: { password, code: await codeNext(secret) } });
const keyFor = async (cookie: string) => ((await (await site.call('/gestion/api/cle', { cookie })).json()) as { key?: string }).key;
const namesFor = async (cookie: string) => ((await (await site.call('/gestion/api/messages', { cookie })).json()) as { messages: { name: string }[] }).messages.map(({ name }) => name);
const modeOf = async () => /data-mode="(\w+)"/.exec(await (await site.call('/gestion')).text())?.[1];

let before: { cookie: string; secret: Bytes };
let now: { cookie: string; secret: Bytes };
let key: string | undefined;

test('téléphone ou mot de passe perdu : un nouveau code d’installation rouvre l’accès, sans rien perdre', async () => {
  site = await startSite({ GESTION_MASTER_KEY: MASTER_KEY, GESTION_SETUP_CODE: SETUP_CODE });
  before = await install(SETUP_CODE, OLD_PASSWORD);
  key = await keyFor(before.cookie);
  assert.match(key ?? '', /^[\w-]{43}$/);
  const message = { name: 'Marie Durand', email: 'marie@exemple.fr', phone: '', subject: '', place: 'visio', message: 'Avez-vous un créneau ?', consent: true };
  assert.equal((await site.call('/api/contact', { body: message })).status, 201);

  await restart({ GESTION_MASTER_KEY: MASTER_KEY, GESTION_SETUP_CODE: NEW_CODE });
  assert.equal(await modeOf(), 'installation');
  assert.equal((await site.call('/gestion/api/messages', { cookie: before.cookie })).status, 401, 'l’ancienne session est fermée');
  assert.equal((await site.call('/gestion/api/installation/preparation', { body: { setupCode: SETUP_CODE } })).status, 401, 'l’ancien code ne sert plus');

  now = await install(NEW_CODE, NEW_PASSWORD);
  assert.equal(await keyFor(now.cookie), key, 'la même clé rouvre les dossiers rangés dans le navigateur');
  assert.deepEqual(await namesFor(now.cookie), ['Marie Durand']);
  assert.equal((await signIn(OLD_PASSWORD, before.secret)).status, 401, 'l’ancien mot de passe ne sert plus');
});

test('clé maîtresse remplacée : tout reste fermé, et tout revient avec la bonne', async () => {
  await restart({ GESTION_MASTER_KEY: 'une-autre-cle-maitresse-0123456789-abcdef', GESTION_SETUP_CODE: NEW_CODE });
  assert.equal((await site.call('/gestion')).status, 503);
  assert.equal(await modeOf(), 'indisponible');
  assert.equal((await site.call('/gestion/api/cle', { cookie: now.cookie })).status, 401);
  for (const route of ['installation/preparation', 'connexion']) {
    const { status } = await site.call(`/gestion/api/${route}`, { body: { setupCode: NEW_CODE, password: NEW_PASSWORD, code: await codeNext(now.secret) } });
    assert.ok(status >= 500, `${route} : ${status}`);
  }

  await restart({ GESTION_MASTER_KEY: MASTER_KEY, GESTION_SETUP_CODE: NEW_CODE });
  assert.equal(await modeOf(), 'connexion');
  const response = await signIn(NEW_PASSWORD, now.secret);
  assert.equal(response.status, 200, await response.clone().text());
  assert.equal(await keyFor(cookiesOf(response)), key);
  assert.deepEqual(await namesFor(cookiesOf(response)), ['Marie Durand']);
});
