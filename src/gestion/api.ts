import type { PlaceId, SubjectId } from '../cabinet/practice.ts';

/** Les échanges avec le serveur. Une session fermée ramène toujours à la page de connexion. */

export interface SiteMessage {
  id: string;
  receivedAt: number;
  read: boolean;
  name: string;
  email: string;
  phone: string;
  subject: SubjectId | '';
  place: PlaceId;
  message: string;
}

export interface Security {
  passwordChangedAt: number;
  recoveryCodesLeft: number;
  sessions: { id: string; agent: string; openedAt: number; seenAt: number; current: boolean }[];
  journal: { at: number; kind: string; detail: string; times: number }[];
}

/** Un refus du serveur, avec une phrase à montrer telle quelle. */
export class Refusal extends Error {
  field?: string;
  constructor(message: string, field?: string) {
    super(message);
    this.field = field;
  }
}

let onClosed = () => location.replace('/gestion?');
export const whenClosed = (handler: () => void) => (onClosed = handler);

async function call<T>(method: 'GET' | 'POST', route: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/gestion/api/${route}`, { method, ...(body !== undefined && { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }) });
  } catch {
    throw new Refusal('Le site ne répond pas. Vérifiez votre connexion, puis réessayez.');
  }
  const data = await response.json().catch(() => ({}));
  // Le statut compte aussi : « securite/fermer-sessions » rend le nombre de sessions fermées sous le même nom.
  if (response.status === 401 && data.closed) {
    onClosed();
    return new Promise(() => {}); // la page s'en va : personne n'attend plus la réponse
  }
  if (!response.ok) throw new Refusal(data.error ?? 'Une erreur est survenue. Réessayez dans un instant.', data.field);
  return data as T;
}

export const get = <T>(route: string): Promise<T> => call('GET', route);
export const post = <T>(route: string, body: unknown = {}): Promise<T> => call('POST', route, body);
