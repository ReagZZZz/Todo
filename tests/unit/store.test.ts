import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { Store } from '../../src/gestion/store/store.ts';
import { emptyState } from '../../src/gestion/model/state.ts';
import type { State } from '../../src/gestion/model/types.ts';

const named = (title: string) => (state: State): State => ({ ...state, tasks: [{ id: 't', title, done: false }] });
const settle = () => new Promise((resolve) => setImmediate(resolve));

function setUp(write: (state: State) => Promise<void>) {
  const store = new Store(emptyState(), { store: write }, 300);
  const seen: string[] = [];
  store.subscribe(() => seen.push(store.saving));
  return { store, seen };
}

describe('enregistrement', () => {
  test('plusieurs changements rapprochés ne font qu’une écriture, la dernière', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const written: State[] = [];
    const { store } = setUp(async (state) => void written.push(state));
    store.update(named('a'));
    store.update(named('ab'));
    t.mock.timers.tick(200);
    store.update(named('abc'));
    t.mock.timers.tick(299);
    assert.equal(written.length, 0);
    assert.equal(store.saving, 'en cours');
    t.mock.timers.tick(1);
    await settle();
    assert.deepEqual(written.map((s) => s.tasks[0].title), ['abc']);
    assert.equal(store.saving, 'fait');
  });

  test('un changement pendant une écriture est écrit ensuite, jamais en même temps', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const written: string[] = [];
    let running = 0;
    let release = () => {};
    const { store } = setUp(async (state) => {
      assert.equal(++running, 1, 'deux écritures en même temps');
      await new Promise<void>((resolve) => (release = resolve));
      written.push(state.tasks[0].title);
      running--;
    });
    store.update(named('un'));
    t.mock.timers.tick(300);
    await settle();
    store.update(named('deux'));
    t.mock.timers.tick(300);
    await settle();
    assert.equal(running, 1);
    release();
    await settle();
    release();
    await settle();
    assert.deepEqual(written, ['un', 'deux']);
    assert.equal(store.saving, 'fait');
  });

  test('un échec se voit, et l’on peut réessayer sans rien perdre', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const reported = t.mock.method(console, 'error', () => {});
    let full = true;
    const written: string[] = [];
    const { store } = setUp(async (state) => {
      if (full) throw new Error('disque plein');
      written.push(state.tasks[0].title);
    });
    store.update(named('important'));
    t.mock.timers.tick(300);
    await settle();
    assert.equal(store.saving, 'échec');
    assert.equal(reported.mock.callCount(), 1);
    assert.equal(store.state.tasks[0].title, 'important');
    full = false;
    await store.flush();
    assert.deepEqual(written, ['important']);
    assert.equal(store.saving, 'fait');
  });

  test('fermer enregistre tout de suite, et ne réécrit rien s’il n’y a rien de neuf', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    let count = 0;
    const { store } = setUp(async () => void count++);
    await store.flush();
    assert.equal(count, 0);
    store.update(named('x'));
    await store.flush();
    assert.equal(count, 1);
    t.mock.timers.tick(1000);
    await settle();
    assert.equal(count, 1);
    store.update((state) => state);
    await store.flush();
    assert.equal(count, 1, 'un changement qui ne change rien ne s’écrit pas');
  });

  test('repris par un autre onglet, il n’écrit plus jamais par-dessus', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    let count = 0;
    const { store } = setUp(async () => void count++);
    store.update(named('ici'));
    store.stop();
    t.mock.timers.tick(1000);
    await store.flush();
    store.update(named('encore'));
    t.mock.timers.tick(1000);
    await store.flush();
    assert.equal(count, 0);
  });
});
