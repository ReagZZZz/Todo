import type { State } from '../model/types.ts';

/**
 * Le coffre des dossiers : chiffré dans ce navigateur (AES-GCM 256), jamais envoyé au serveur.
 * La clé vient du serveur après la connexion, ne vit qu'en mémoire et ne peut pas être ressortie.
 * Sans session ouverte, le disque de l'ordinateur ne contient donc que du chiffré.
 */

/** Le coffre existe mais ne s'ouvre pas : on s'arrête là, sans rien écraser. */
export class LockerProblem extends Error {}

export interface Shelf {
  get(name: string): Promise<unknown>;
  set(name: string, value: unknown): Promise<void>;
  remove(name: string): Promise<void>;
}

interface Sealed {
  iv: Uint8Array<ArrayBuffer>;
  data: Uint8Array<ArrayBuffer>;
}

const STATE = 'etat';
const BACKUP_FORMAT = 'dietia-sauvegarde';
const text = (value: string) => new TextEncoder().encode(value);

const toBase64 = (bytes: Uint8Array): string => {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
};
const fromBase64 = (value: string) => Uint8Array.from(atob(value), (char) => char.charCodeAt(0));

export async function importKey(base64url: string): Promise<CryptoKey> {
  const bytes = fromBase64(base64url.replaceAll('-', '+').replaceAll('_', '/'));
  if (bytes.length !== 32) throw new LockerProblem('La clé des dossiers est incomplète.');
  return crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

function asState(value: unknown): State {
  const state = value as State | null;
  if (state?.version !== 6 || !Array.isArray(state.patients) || !Array.isArray(state.invoices)) throw new LockerProblem('Ces dossiers viennent d’une version que Diétia ne connaît pas.');
  return state;
}

export class Locker {
  #shelf: Shelf;
  #key: CryptoKey;

  constructor(shelf: Shelf, key: CryptoKey) {
    this.#shelf = shelf;
    this.#key = key;
  }

  /** Le contexte est authentifié : un contenu rangé ailleurs, ou repris d'une sauvegarde, ne passe pas pour l'état. */
  async #seal(value: unknown, context: string): Promise<Sealed> {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: text(`dietia:${context}`) }, this.#key, text(JSON.stringify(value)));
    return { iv, data: new Uint8Array(data) };
  }

  async #open({ iv, data }: Sealed, context: string): Promise<State> {
    let clear: ArrayBuffer;
    try {
      clear = await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: text(`dietia:${context}`) }, this.#key, data);
    } catch {
      throw new LockerProblem('Ces dossiers ont été chiffrés avec une autre clé, ou ont été abîmés.');
    }
    return asState(JSON.parse(new TextDecoder().decode(clear)));
  }

  async open(): Promise<State | null> {
    const sealed = (await this.#shelf.get(STATE)) as Sealed | undefined;
    return sealed ? this.#open(sealed, STATE) : null;
  }

  async store(state: State): Promise<void> {
    await this.#shelf.set(STATE, await this.#seal(state, STATE));
  }

  /** Un fichier à garder ailleurs. Il ne s'ouvre que depuis Diétia, une fois connecté. */
  async backup(state: State): Promise<string> {
    const { iv, data } = await this.#seal(state, BACKUP_FORMAT);
    return JSON.stringify({ format: BACKUP_FORMAT, version: 1, savedAt: new Date().toISOString(), iv: toBase64(iv), data: toBase64(data) });
  }

  async readBackup(content: string): Promise<State> {
    let sealed: Sealed;
    try {
      const file = JSON.parse(content) as { format?: string; version?: number; iv: string; data: string };
      if (file.format !== BACKUP_FORMAT || file.version !== 1) throw new Error();
      sealed = { iv: fromBase64(file.iv), data: fromBase64(file.data) };
    } catch {
      throw new LockerProblem('Ce fichier n’est pas une sauvegarde de Diétia, ou il est incomplet.');
    }
    return this.#open(sealed, BACKUP_FORMAT);
  }
}

/** L'étagère réelle : IndexedDB, propre à ce navigateur et à ce site. */
export function browserShelf(): Shelf {
  const database = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('dietia', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('coffre');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  const run = async <T>(mode: IDBTransactionMode, act: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
    const transaction = (await database).transaction('coffre', mode, { durability: 'strict' });
    const request = act(transaction.objectStore('coffre'));
    return new Promise((resolve, reject) => {
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = transaction.onabort = () => reject(transaction.error);
    });
  };
  return {
    get: (name) => run('readonly', (store) => store.get(name)),
    set: async (name, value) => void (await run('readwrite', (store) => store.put(value, name))),
    remove: async (name) => void (await run('readwrite', (store) => store.delete(name))),
  };
}
