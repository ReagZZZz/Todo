import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clientBucket, NO_FAILURES, registerFailure, remainingLock, SESSION_IDLE_MS, SESSION_MAX_MS, sessionAlive } from '../../src/worker/policy.ts';

const MIN = 60_000;
const HOUR = 60 * MIN;

test('une session expire après 30 minutes sans activité', () => {
  assert.equal(SESSION_IDLE_MS, 30 * MIN);
  assert.ok(sessionAlive({ createdAt: 0, seenAt: 0 }, 30 * MIN - 1));
  assert.ok(!sessionAlive({ createdAt: 0, seenAt: 0 }, 30 * MIN));
});

test('une session active expire quand même au bout de 10 heures', () => {
  assert.equal(SESSION_MAX_MS, 10 * HOUR);
  assert.ok(sessionAlive({ createdAt: 0, seenAt: 10 * HOUR - 2 }, 10 * HOUR - 1));
  assert.ok(!sessionAlive({ createdAt: 0, seenAt: 10 * HOUR - 1 }, 10 * HOUR));
});

test('une horloge qui recule ne prolonge pas une session', () => {
  assert.ok(!sessionAlive({ createdAt: 5 * HOUR, seenAt: 5 * HOUR }, HOUR));
});

test('quatre échecs ne bloquent pas, le cinquième bloque 15 minutes', () => {
  let state = NO_FAILURES;
  for (let i = 0; i < 4; i++) state = registerFailure(state, i * 1000);
  assert.equal(remainingLock(state, 4000), 0);
  state = registerFailure(state, 5000);
  assert.equal(remainingLock(state, 5000), 15 * MIN);
  assert.equal(remainingLock(state, 5000 + 15 * MIN), 0);
});

test('chaque nouvelle série d’échecs double le blocage, jusqu’à 24 heures', () => {
  let state = NO_FAILURES;
  let now = 0;
  const locks: number[] = [];
  for (let series = 0; series < 9; series++) {
    for (let i = 0; i < 5; i++) state = registerFailure(state, now);
    locks.push(remainingLock(state, now) / MIN);
    now += remainingLock(state, now);
  }
  assert.deepEqual(locks, [15, 30, 60, 120, 240, 480, 960, 1440, 1440]);
});

test('le seuil peut être relevé, pour compter tous les appareils inconnus ensemble', () => {
  let state = NO_FAILURES;
  for (let i = 0; i < 49; i++) state = registerFailure(state, 0, 50);
  assert.equal(remainingLock(state, 0), 0);
  assert.equal(remainingLock(registerFailure(state, 0, 50), 0), 15 * MIN);
});

test('les échecs s’oublient après une journée calme', () => {
  let state = NO_FAILURES;
  for (let i = 0; i < 5; i++) state = registerFailure(state, 0);
  state = registerFailure(state, 15 * MIN + 24 * HOUR + 1);
  assert.equal(state.failures, 1);
  assert.equal(state.series, 0);
});

test('une adresse IPv6 est ramenée à son réseau /64', () => {
  assert.equal(clientBucket('203.0.113.7'), '203.0.113.7');
  assert.equal(clientBucket('2001:db8:1:2:3:4:5:6'), '2001:db8:1:2::/64');
  assert.equal(clientBucket('2001:db8:1:2:ffff::1'), '2001:db8:1:2::/64');
  assert.equal(clientBucket('2001:DB8::1'), '2001:db8:0:0::/64');
  assert.equal(clientBucket('::1'), '0:0:0:0::/64');
  assert.equal(clientBucket('::ffff:203.0.113.7'), '203.0.113.7');
  assert.equal(clientBucket(null), 'inconnu');
});
