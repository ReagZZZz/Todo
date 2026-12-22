import type { State } from '../model/types.ts';

export type Saving = 'fait' | 'en cours' | 'échec';

/**
 * Les dossiers ouverts, en mémoire. Chaque changement est chiffré et rangé un instant plus tard ;
 * une seule écriture à la fois, et toujours la version la plus récente.
 */
export class Store {
  state: State;
  saving: Saving = 'fait';
  #locker: { store(state: State): Promise<void> };
  #delay: number;
  #listeners = new Set<() => void>();
  #timer: ReturnType<typeof setTimeout> | undefined;
  #written: State;
  #writing: Promise<void> | null = null;
  #stopped = false;

  constructor(state: State, locker: { store(state: State): Promise<void> }, delay = 300) {
    this.state = state;
    this.#written = state;
    this.#locker = locker;
    this.#delay = delay;
  }

  subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };

  update(change: (state: State) => State): void {
    const next = change(this.state);
    if (next === this.state) return;
    this.state = next;
    this.saving = 'en cours';
    this.#tell();
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => void this.flush(), this.#delay);
  }

  /** Un autre onglet a pris la main : ce qui est ouvert ici n'est plus à jour. */
  stop(): void {
    this.#stopped = true;
    clearTimeout(this.#timer);
  }

  /** Range tout de suite ce qui attend. À appeler avant de fermer. */
  flush(): Promise<void> {
    clearTimeout(this.#timer);
    if (this.#stopped) return Promise.resolve();
    this.#writing ??= this.#write().finally(() => (this.#writing = null));
    return this.#writing;
  }

  async #write(): Promise<void> {
    while (this.state !== this.#written) {
      const target = this.state;
      try {
        await this.#locker.store(target);
      } catch (error) {
        console.error('Enregistrement impossible', error);
        this.#set('échec');
        return;
      }
      this.#written = target;
    }
    this.#set('fait');
  }

  #set(saving: Saving): void {
    if (this.saving === saving) return;
    this.saving = saving;
    this.#tell();
  }
  #tell(): void {
    for (const listener of this.#listeners) listener();
  }
}
