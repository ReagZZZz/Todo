import type { Clock, Day } from './types.ts';

const pad = (n: number) => String(n).padStart(2, '0');

export const toDay = (date: Date): Day => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
export const today = (): Day => toDay(new Date());

/** Midi : un passage à l'heure d'été ne fait jamais changer de jour. */
export function fromDay(day: Day): Date {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date, 12);
}

export function addDays(day: Day, count: number): Day {
  const date = fromDay(day);
  date.setDate(date.getDate() + count);
  return toDay(date);
}

export const daysBetween = (from: Day, to: Day): number => Math.round((fromDay(to).getTime() - fromDay(from).getTime()) / 86_400_000);
/** 0 = lundi, 6 = dimanche. */
export const weekday = (day: Day): number => (fromDay(day).getDay() + 6) % 7;
export const weekStart = (day: Day): Day => addDays(day, -weekday(day));

export const toMinutes = (time: Clock): number => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};
export const toClock = (minutes: number): Clock => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat('fr-FR', options);
  return (day: Day) => formatter.format(fromDay(day)).replace(/^1 /, '1er ').replace(/ 1 (?=\p{L})/u, ' 1er ');
};
/** « mardi 22 décembre » */
export const longDate = format({ weekday: 'long', day: 'numeric', month: 'long' });
/** « 22 décembre 2026 » */
export const fullDate = format({ day: 'numeric', month: 'long', year: 'numeric' });
/** « 22 déc. » */
export const shortDate = format({ day: 'numeric', month: 'short' });

/** « 9 h 30 », « 14 h » */
export function hour(time: Clock): string {
  const [h, m] = time.split(':').map(Number);
  return m ? `${h} h ${pad(m)}` : `${h} h`;
}

const stamp = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
/** « 22 déc., 9 h 05 » à partir d'un horodatage. */
export const moment = (at: number): string => stamp.format(at).replace(/(\d{1,2}):(\d{2})/, '$1 h $2');

export function since(day: Day, now: Day): string {
  const days = daysBetween(day, now);
  if (days < 0) return `dans ${-days} jour${days < -1 ? 's' : ''}`;
  if (days === 0) return 'aujourd’hui';
  if (days === 1) return 'hier';
  return days < 60 ? `il y a ${days} jours` : `il y a ${Math.round(days / 30.4)} mois`;
}

const WORDS = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize'];
export const inWords = (n: number, gender: 'm' | 'f' = 'm'): string => (n === 1 && gender === 'f' ? 'une' : (WORDS[n] ?? String(n)));

/** « trois rendez-vous », « une note », « deux notes » */
export const count = (n: number, one: string, many = `${one}s`, gender: 'm' | 'f' = 'm'): string => `${inWords(n, gender)} ${n > 1 ? many : one}`;

export const capital = (text: string): string => text.slice(0, 1).toUpperCase() + text.slice(1);
