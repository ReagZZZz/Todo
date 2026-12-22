import { PLACES, PRACTICE, SUBJECTS, type PlaceId, type SubjectId } from '../cabinet/practice.ts';

export interface Contact {
  name: string;
  email: string;
  phone: string;
  subject: SubjectId | '';
  place: PlaceId;
  message: string;
}

export type ContactField = keyof Contact | 'consent';

export type ContactResult =
  | { kind: 'accepted'; contact: Contact }
  | { kind: 'rejected'; field: ContactField | null; error: string };

const EMAIL = /^[^\s@<>()[\]\\,;:"]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i;
const PHONE = /^\+?[0-9][0-9 .()-]{7,22}$/;
const FASTEST_HUMAN_MS = 3000;

/** Caractères de contrôle, espaces de largeur nulle et inversions de sens de lecture. */
const INVISIBLE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u00AD\u200B-\u200F\u2028-\u202E\u2060-\u206F\uFEFF]/g;

const visible = (value: unknown): string => (typeof value === 'string' ? value.normalize('NFC').replace(INVISIBLE, '') : '');
const singleLine = (value: unknown): string => visible(value).replace(/\s+/g, ' ').trim();
const multiLine = (value: unknown): string =>
  visible(value)
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

const reject = (field: ContactField | null, error: string): ContactResult => ({ kind: 'rejected', field, error });

export function parseContact(input: unknown): ContactResult {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return reject(null, 'La demande est illisible.');
  const raw = input as Record<string, unknown>;

  // `complement` est un champ caché, que seuls les robots remplissent. On refuse franchement :
  // faire croire à l'envoi perdrait le message d'une vraie personne prise à tort pour un robot.
  if (raw.complement) return reject(null, `Le message n’est pas parti. Appelez le cabinet au ${PRACTICE.phone}.`);
  if (typeof raw.elapsedMs === 'number' && !(raw.elapsedMs >= FASTEST_HUMAN_MS)) {
    return reject(null, 'L’envoi a été bloqué parce qu’il était trop rapide. Réessayez dans quelques secondes.');
  }

  const name = singleLine(raw.name);
  if (name.length < 2 || name.length > 120) return reject('name', 'Indiquez votre prénom et votre nom (120 caractères au plus).');

  const email = singleLine(raw.email);
  if (email.length > 160 || !EMAIL.test(email)) return reject('email', 'Cette adresse e-mail semble incomplète. Exemple : vous@exemple.fr');

  const phone = singleLine(raw.phone);
  if (phone && !PHONE.test(phone)) return reject('phone', 'Ce numéro semble incorrect. Exemple : 06 12 34 56 78');

  const subject = singleLine(raw.subject);
  if (subject && !Object.hasOwn(SUBJECTS, subject)) return reject('subject', 'Choisissez un sujet dans la liste.');

  const place = singleLine(raw.place);
  if (!Object.hasOwn(PLACES, place)) return reject('place', 'Précisez si vous préférez le cabinet ou la visio.');

  const message = multiLine(raw.message);
  if (message.length < 10) return reject('message', 'Écrivez au moins une phrase, pour que je puisse vous répondre.');
  if (message.length > 2000) return reject('message', 'Votre message dépasse 2 000 caractères. Gardez l’essentiel, on verra le reste ensemble.');

  if (raw.consent !== true) return reject('consent', 'Cochez la case pour que je puisse conserver vos coordonnées et vous répondre.');

  return {
    kind: 'accepted',
    contact: { name, email, phone, subject: subject as SubjectId | '', place: place as PlaceId, message },
  };
}
