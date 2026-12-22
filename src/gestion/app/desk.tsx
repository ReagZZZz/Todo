import { createContext, type ReactNode, useContext, useSyncExternalStore } from 'react';
import type { SiteMessage } from '../api.ts';
import { readRoute } from '../model/pages.ts';
import type { Appointment, Channel, Clock, Day, Invoice, Patient, State, VisitKind } from '../model/types.ts';
import type { Locker } from '../store/locker.ts';
import type { Store } from '../store/store.ts';

/** Les fenêtres qui s'ouvrent par-dessus la page, depuis n'importe où. */
export type Panel =
  | { kind: 'recherche' }
  | { kind: 'rendez-vous'; appointment?: Appointment; date?: Day; start?: Clock; patientId?: string; type?: VisitKind; channel?: Channel }
  | { kind: 'patient'; patient?: Patient; prefill?: Partial<Patient> }
  | { kind: 'honoraires'; patientId?: string; type?: VisitKind }
  | { kind: 'note'; invoice: Invoice }
  | { kind: 'redaction'; patientId?: string; mode?: 'compte-rendu' | 'menu' | 'fiche' };

export interface Desk {
  store: Store;
  locker: Locker;
  /** Modifie les dossiers. Avec un message, la modification s'annonce et peut s'annuler. */
  act(change: (state: State) => State, message?: string): void;
  notify(message: string): void;
  open(panel: Panel): void;
  print(paper: ReactNode): void;
  leave(): void;
  /** Messages du formulaire du site. Null : pas encore reçus. */
  messages: SiteMessage[] | null;
  messagesProblem: string;
  refreshMessages(): Promise<void>;
}

export const DeskContext = createContext<Desk>(null!);
export const useDesk = (): Desk => useContext(DeskContext);

export function useRecords(): State {
  const { store } = useDesk();
  return useSyncExternalStore(store.subscribe, () => store.state);
}

/** Le jour et la minute, rafraîchis pendant que la page reste ouverte. */
export const ClockContext = createContext<{ day: Day; minutes: number }>(null!);
export const useClock = () => useContext(ClockContext);

const onHash = (listener: () => void) => {
  addEventListener('hashchange', listener);
  return () => removeEventListener('hashchange', listener);
};
export const useRoute = () => readRoute(useSyncExternalStore(onHash, () => location.hash));
export const go = (hash: string) => (location.hash = hash);
