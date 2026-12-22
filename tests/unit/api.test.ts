import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { get, post, Refusal, whenClosed } from '../../src/gestion/api.ts';

let left = false;
beforeEach(() => {
  left = false;
  whenClosed(() => (left = true));
});
const answers = (status: number, body: unknown) => {
  globalThis.fetch = async () => Response.json(body, { status });
};
/** Rend « en attente » si la promesse n'a pas abouti tout de suite. */
const now = (promise: Promise<unknown>) => Promise.race([promise, new Promise((done) => setTimeout(done, 20, 'en attente'))]);

test('fermer les autres sessions ne ferme pas la sienne', async () => {
  answers(200, { closed: 2 });
  assert.deepEqual(await now(post('securite/fermer-sessions')), { closed: 2 });
  assert.ok(!left);
});

test('une session fermée ramène à la connexion, et la page n’attend plus rien', async () => {
  answers(401, { error: 'Votre session est fermée. Reconnectez-vous.', closed: true });
  assert.equal(await now(get('messages')), 'en attente');
  assert.ok(left);
});

test('un mot de passe refusé se dit, sans quitter la page', async () => {
  answers(401, { error: 'Mot de passe ou code incorrect.', field: 'password' });
  await assert.rejects(post('securite/codes'), (error: Refusal) => error instanceof Refusal && error.message === 'Mot de passe ou code incorrect.' && error.field === 'password');
  assert.ok(!left);
});

test('un site muet se dit aussi', async () => {
  globalThis.fetch = async () => {
    throw new TypeError('fetch failed');
  };
  await assert.rejects(get('cle'), /Le site ne répond pas/);
});
