import { OPENING_HOURS } from '../../cabinet/practice.ts';
import { addDays, capital, count, hour, toClock, toMinutes } from './dates.ts';
import type { Appointment, Clock, Day } from './types.ts';

/** Ce que la grille montre, en minutes depuis minuit. */
export interface Bounds {
  from: number;
  to: number;
}

const HALF_HOUR = 30;
const STEP = 15;
const OPEN = OPENING_HOURS.flatMap(({ open }) => (open ? [open] : []));

/** Les heures d'ouverture de la semaine, élargies à la demi-heure quand un rendez-vous en sort. */
export function bounds(appointments: Pick<Appointment, 'start' | 'end'>[]): Bounds {
  const from = Math.min(...OPEN.map(([opens]) => opens * 60), ...appointments.map(({ start }) => toMinutes(start)));
  const to = Math.max(...OPEN.map(([, closes]) => closes * 60), ...appointments.map(({ end }) => toMinutes(end)));
  return { from: Math.floor(from / HALF_HOUR) * HALF_HOUR, to: Math.ceil(to / HALF_HOUR) * HALF_HOUR };
}

/** Les heures rondes à écrire dans la marge. */
export function hoursIn({ from, to }: Bounds): number[] {
  const first = Math.ceil(from / 60);
  return Array.from({ length: Math.floor(to / 60) - first + 1 }, (_, i) => (first + i) * 60);
}

/** Les jours d'une semaine, sans la fin de semaine fermée, sauf si quelqu'un y vient quand même. */
export function shownDays(monday: Day, appointments: Pick<Appointment, 'date'>[]): Day[] {
  const days = OPENING_HOURS.map((_, i) => addDays(monday, i));
  while (days.length > 1 && !OPENING_HOURS[days.length - 1].open && !appointments.some(({ date }) => date === days.at(-1))) days.pop();
  return days;
}

export interface Placed {
  appointment: Appointment;
  column: number;
  columns: number;
}

/** Range côte à côte les rendez-vous qui se chevauchent. */
export function place(appointments: Appointment[]): Placed[] {
  const placed: Placed[] = [];
  let group: Placed[] = [];
  let groupEnd = '';
  const close = () => {
    const columns = Math.max(0, ...group.map((item) => item.column)) + 1;
    for (const item of group) item.columns = columns;
    group = [];
  };
  for (const appointment of [...appointments].sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end))) {
    if (appointment.start >= groupEnd) {
      close();
      groupEnd = '';
    }
    const busy = new Set(group.filter((item) => item.appointment.end > appointment.start).map((item) => item.column));
    let column = 0;
    while (busy.has(column)) column++;
    const item = { appointment, column, columns: 1 };
    group.push(item);
    placed.push(item);
    if (appointment.end > groupEnd) groupEnd = appointment.end;
  }
  close();
  return placed;
}

/** L'heure proposée quand on clique dans la grille : au quart d'heure, et assez tôt pour finir à temps. */
export const slotAt = (minutes: number, { from, to }: Bounds): Clock => toClock(Math.min(to - HALF_HOUR, Math.max(from, Math.round(minutes / STEP) * STEP)));

/** « Quatre rendez-vous, le prochain à 14 h 15. » Les rendez-vous sont ceux du jour, dans l'ordre. */
export function daySummary(visits: Appointment[], minutes: number): string {
  if (!visits.length) return 'Aucun rendez-vous aujourd’hui.';
  const total = capital(count(visits.length, 'rendez-vous', 'rendez-vous'));
  const expected = visits.filter(({ status }) => status === 'CONFIRMED');
  const next = expected.find(({ start }) => toMinutes(start) > minutes);
  if (next) return `${total}, le ${next === visits[0] ? 'premier' : 'prochain'} à ${hour(next.start)}.`;
  return expected.some(({ end }) => toMinutes(end) > minutes) ? `${total}, le dernier est en cours.` : `${total}, la journée est faite.`;
}

/** Position et hauteur d'un rendez-vous dans la grille, en minutes depuis le haut. */
export const span = ({ start, end }: { start: Clock; end: Clock }, { from }: Bounds) => ({ top: toMinutes(start) - from, height: toMinutes(end) - toMinutes(start) });
