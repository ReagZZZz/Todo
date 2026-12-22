import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { nextStep } from '../../src/gestion/session/rules.ts';
import { SESSION_IDLE_MS } from '../../src/worker/policy.ts';

const MIN = 60_000;
const step = (lastActivity: number, lastPresence: number, now: number) => nextStep({ lastActivity: lastActivity * MIN, lastPresence: lastPresence * MIN }, now * MIN);

describe('verrouillage', () => {
  test('tant qu’on travaille, la session est prolongée toutes les quatre minutes', () => {
    assert.equal(step(3, 0, 3), 'rien');
    assert.equal(step(4, 0, 4), 'prolonger');
    assert.equal(step(4, 4, 5), 'rien');
  });
  test('sans activité, on ne prolonge pas : un écran oublié finit par se fermer', () => {
    assert.equal(step(0, 0, 10), 'rien');
    assert.equal(step(3, 2, 12), 'prolonger', 'la dernière activité est postérieure au dernier signe de vie');
    assert.equal(step(3, 12, 20), 'rien');
  });
  test('on prévient deux minutes avant, puis on ferme', () => {
    assert.equal(step(0, 1, 27.9), 'rien');
    assert.equal(step(0, 1, 28), 'prévenir');
    assert.equal(step(0, 1, 29.9), 'prévenir');
    assert.equal(step(0, 1, 30), 'fermer');
    assert.equal(step(0, 1, 500), 'fermer', 'au réveil de l’ordinateur aussi');
  });
  test('l’écran se ferme au plus tard en même temps que le serveur', () => {
    // Dernier signe de vie envoyé juste avant la dernière activité : le serveur expire le premier, l'écran suit aussitôt.
    assert.equal(nextStep({ lastActivity: 0, lastPresence: 0 }, SESSION_IDLE_MS), 'fermer');
  });
});

describe('un seul onglet', () => {
  /** Le gestionnaire de verrous du navigateur, réduit à ce dont un onglet a besoin. */
  function fakeLocks() {
    let holder: { lost: (reason: Error) => void } | null = null;
    return {
      request(_name: string, { steal, ifAvailable }: { steal?: boolean; ifAvailable?: boolean }, use: (lock: object | null) => unknown) {
        if (holder && ifAvailable) return Promise.resolve(use(null));
        if (holder && steal) holder.lost(new DOMException('repris', 'AbortError'));
        return new Promise((_, lost) => {
          holder = { lost };
          void use({});
        });
      },
    };
  }
  /** Chaque onglet charge son propre exemplaire du module, comme dans un navigateur. */
  const openTab = async (name: string) => (await import(`../../src/gestion/session/tab.ts?${name}`)) as typeof import('../../src/gestion/session/tab.ts');

  test('le deuxième attend, ou prend la place ; le premier l’apprend', async () => {
    const locks = fakeLocks();
    Object.defineProperty(navigator, 'locks', { configurable: true, get: () => locks });
    const [one, two] = [await openTab('un'), await openTab('deux')];
    let lost = 0;
    assert.equal(await one.takeTab(() => lost++), true);
    assert.equal(await two.takeTab(() => {}), false);
    assert.equal(lost, 0);
    assert.equal(await two.takeTab(() => {}, true), true);
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(lost, 1);
  });

  test('réessayer après une panne ne fait pas passer l’onglet pour un autre', async () => {
    const locks = fakeLocks();
    Object.defineProperty(navigator, 'locks', { configurable: true, get: () => locks });
    const { takeTab } = await openTab('trois');
    assert.equal(await takeTab(() => {}), true);
    assert.equal(await takeTab(() => {}), true);
  });
});
