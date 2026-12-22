import { OPENING_HOURS } from '../../cabinet/practice.ts';
import { addDays, capital, count, hour, toMinutes } from './dates.ts';
import type { Appointment, Day } from './types.ts';

/** Les jours d'une semaine, sans la fin de semaine fermée, sauf si quelqu'un y vient quand même. */
export function shownDays(monday: Day, appointments: Pick<Appointment, 'date'>[]): Day[] {
  const days = OPENING_HOURS.map((_, i) => addDays(monday, i));
  while (days.length > 1 && !OPENING_HOURS[days.length - 1].open && !appointments.some(({ date }) => date === days.at(-1))) days.pop();
  return days;
}

/** « Quatre rendez-vous, le prochain à 14 h 15. » Les rendez-vous sont ceux du jour, dans l'ordre. */
export function daySummary(visits: Appointment[], minutes: number): string {
  if (!visits.length) return 'Aucun rendez-vous aujourd’hui.';
  const total = capital(count(visits.length, 'rendez-vous', 'rendez-vous'));
  const expected = visits.filter(({ status }) => status === 'CONFIRMED');
  const next = expected.find(({ start }) => toMinutes(start) > minutes);
  if (next) return `${total}, le ${next === visits[0] ? 'premier' : 'prochain'} à ${hour(next.start)}.`;
  return expected.some(({ end }) => toMinutes(end) > minutes) ? `${total}, le dernier est en cours.` : `${total}, journée terminée.`;
}
