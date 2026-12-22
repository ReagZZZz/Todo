import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isSameOrigin, readBody, readCookie, RequestProblem } from '../../src/worker/requests.ts';

const URL_ = 'https://cabinet.exemple/gestion/api/connexion';
const post = (headers: Record<string, string>, body: BodyInit = '{}') =>
  new Request(URL_, { method: 'POST', headers, body, duplex: 'half' } as RequestInit);

test('une requête du même site est acceptée', () => {
  assert.ok(isSameOrigin(post({ origin: 'https://cabinet.exemple', 'sec-fetch-site': 'same-origin' })));
  assert.ok(isSameOrigin(post({ origin: 'https://cabinet.exemple' })), 'navigateur sans Sec-Fetch-Site');
});

test('une requête d’un autre site est refusée', () => {
  assert.ok(!isSameOrigin(post({ origin: 'https://attaquant.exemple' })));
  assert.ok(!isSameOrigin(post({ origin: 'https://cabinet.exemple.attaquant.fr' })));
  assert.ok(!isSameOrigin(post({ origin: 'http://cabinet.exemple' })), 'même hôte, autre protocole');
  assert.ok(!isSameOrigin(post({ origin: 'null' })));
  assert.ok(!isSameOrigin(post({})), 'sans origine déclarée');
  assert.ok(!isSameOrigin(post({ origin: 'https://cabinet.exemple', 'sec-fetch-site': 'cross-site' })));
  assert.ok(!isSameOrigin(post({ origin: 'https://cabinet.exemple', 'sec-fetch-site': 'same-site' })));
});

test('un corps JSON est lu quand son type est déclaré', async () => {
  const body = await readBody(post({ 'content-type': 'application/json; charset=utf-8' }, '{"a":1}'), 100);
  assert.deepEqual(body, { a: 1 });
});

test('un formulaire classique n’est lu que si on l’autorise', async () => {
  const make = () => post({ 'content-type': 'application/x-www-form-urlencoded' }, 'name=Marie+Durand&consent=on');
  await assert.rejects(readBody(make(), 100), (e: RequestProblem) => e.status === 415);
  assert.deepEqual(await readBody(make(), 100, { allowForm: true }), { name: 'Marie Durand', consent: 'on' });
});

test('un type de contenu « simple » ne contourne pas le contrôle', async () => {
  for (const type of ['text/plain', 'text/plain;application/json', 'multipart/form-data; boundary=x', '']) {
    await assert.rejects(readBody(post(type ? { 'content-type': type } : {}, '{}'), 100), (e: RequestProblem) => e.status === 415, type);
  }
});

test('un corps trop gros est coupé, même sans longueur annoncée', async () => {
  const flood = new ReadableStream({
    pull(controller) {
      controller.enqueue(new Uint8Array(1024));
    },
  });
  await assert.rejects(readBody(post({ 'content-type': 'application/json' }, flood), 4096), (e: RequestProblem) => e.status === 413);
});

test('un JSON invalide donne une erreur 400', async () => {
  await assert.rejects(readBody(post({ 'content-type': 'application/json' }, '{oups'), 100), (e: RequestProblem) => e.status === 400);
  await assert.rejects(readBody(post({ 'content-type': 'application/json' }, new Uint8Array([0x22, 0xff, 0x22])), 100), (e: RequestProblem) => e.status === 400);
});

test('un cookie est lu par son nom exact', () => {
  const request = new Request(URL_, { headers: { cookie: 'a=1; x__Host-session=faux; __Host-session=vrai; b=2' } });
  assert.equal(readCookie(request, '__Host-session'), 'vrai');
  assert.equal(readCookie(request, 'session'), null);
});

test('un cookie présent deux fois est refusé', () => {
  const request = new Request(URL_, { headers: { cookie: '__Host-session=un; __Host-session=deux' } });
  assert.equal(readCookie(request, '__Host-session'), null);
});
