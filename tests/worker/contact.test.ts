import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { base32Decode, totpAt } from '../../src/worker/crypto.ts';
import { cookiesOf, MASTER_KEY, SETUP_CODE, startSite, vaultFiles, type Site } from './harness.ts';

let site: Site;
let session = '';
const message = {
  name: 'Marie Durand',
  email: 'marie.durand@exemple.fr',
  phone: '06 12 34 56 78',
  subject: 'digestion',
  place: 'cabinet',
  message: 'Bonjour, avez-vous un créneau le samedi matin ?',
  consent: true,
  elapsedMs: 20_000,
  complement: '',
};
type Inbox = { messages: { id: string; name: string; message: string; read: boolean }[] };
const inbox = async () => ((await (await site.call('/gestion/api/messages', { cookie: session })).json()) as Inbox).messages;

before(async () => {
  site = await startSite({ GESTION_MASTER_KEY: MASTER_KEY, GESTION_SETUP_CODE: SETUP_CODE });
  const { secret } = (await (await site.call('/gestion/api/installation/preparation', { body: { setupCode: SETUP_CODE } })).json()) as { secret: string };
  const code = await totpAt(base32Decode(secret), Math.floor(Date.now() / 30_000));
  session = cookiesOf(await site.call('/gestion/api/installation', { body: { setupCode: SETUP_CODE, password: 'trois petits radis roses', code } }));
});
after(() => site?.stop());

test('un message envoyé arrive vraiment dans la messagerie', async () => {
  const response = await site.call('/api/contact', { body: message, ip: '203.0.113.1' });
  assert.equal(response.status, 201, await response.clone().text());
  const messages = await inbox();
  assert.equal(messages.length, 1);
  assert.equal(messages[0].name, 'Marie Durand');
  assert.equal(messages[0].message, message.message);
  assert.equal(messages[0].read, false);
});

test('le message est chiffré dans la base', async () => {
  const files = await vaultFiles(site);
  assert.ok(files.length > 0);
  for (const { name, content } of files) {
    for (const clear of ['Marie Durand', 'marie.durand@exemple.fr', 'samedi matin', '203.0.113.1']) assert.ok(!content.includes(clear), `${name} : ${clear}`);
  }
});

test('un message invalide est refusé avec le champ à corriger', async () => {
  const response = await site.call('/api/contact', { body: { ...message, email: 'oups' }, ip: '203.0.113.2' });
  assert.equal(response.status, 422);
  assert.equal(((await response.json()) as { field: string }).field, 'email');
});

test('un autre site ne peut pas poster dans la messagerie', async () => {
  const response = await site.call('/api/contact', {
    body: JSON.stringify(message),
    raw: true,
    headers: { 'content-type': 'application/json', origin: 'https://attaquant.exemple' },
  });
  assert.equal(response.status, 403);
});

test('sans JavaScript, le formulaire classique marche aussi', async () => {
  const form = new URLSearchParams({ name: 'Paul Sans-Script', email: 'paul@exemple.fr', phone: '', subject: '', place: 'visio', message: 'Je n’ai pas de JavaScript.', consent: 'on', complement: '' });
  const send = (body: URLSearchParams) =>
    site.call('/api/contact', { body: body.toString(), raw: true, method: 'POST', ip: '203.0.113.3', headers: { 'content-type': 'application/x-www-form-urlencoded', origin: site.url } });
  const response = await send(form);
  assert.equal(response.status, 303);
  assert.equal(response.headers.get('location'), '/message-recu');
  form.delete('consent');
  const refused = await send(form);
  assert.equal(refused.status, 422);
  assert.match(refused.headers.get('content-type') ?? '', /text\/html/);
  assert.match(await refused.text(), /Cochez la case/);
  assert.equal((await inbox()).length, 2);
});

test('une rafale depuis la même adresse est freinée, sans perdre les messages acceptés', async () => {
  const before = (await inbox()).length;
  let accepted = 0;
  let refused = 0;
  for (let i = 0; i < 9; i++) {
    const { status } = await site.call('/api/contact', { body: { ...message, message: `Message numéro ${i}, bonjour.` }, ip: '203.0.113.9' });
    if (status === 201) accepted++;
    else if (status === 429) refused++;
    else assert.fail(`statut ${status}`);
  }
  assert.ok(accepted >= 3 && refused >= 3, `${accepted} acceptés, ${refused} refusés`);
  assert.equal((await inbox()).length, before + accepted);
});

test('un message se marque comme lu et se supprime', async () => {
  const [first] = await inbox();
  assert.equal((await site.call('/gestion/api/messages/lu', { body: { id: first.id, read: true }, cookie: session })).status, 200);
  assert.equal((await inbox()).find((m) => m.id === first.id)?.read, true);
  assert.equal((await site.call('/gestion/api/messages/suppression', { body: { id: first.id }, cookie: session })).status, 200);
  assert.equal((await inbox()).some((m) => m.id === first.id), false);
  assert.equal((await site.call('/gestion/api/messages/suppression', { body: { id: first.id }, cookie: session })).status, 404);
});
