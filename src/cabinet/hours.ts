import { OPENING_HOURS } from './practice.ts';

/** Les horaires et les durées de practice.ts, écrits comme sur la vitrine. */

const minutesOf = (decimal: number) => Math.round(decimal * 60);
const pad = (n: number) => String(n).padStart(2, '0');

/** « 8h30 », « 9h00 » */
const written = (minutes: number): string => `${Math.floor(minutes / 60)}h${pad(minutes % 60)}`;

/** « 08:30 », pour les moteurs de recherche. */
export const clockTime = (decimal: number): string => `${pad(Math.floor(minutesOf(decimal) / 60))}:${pad(minutesOf(decimal) % 60)}`;

/** Les jours qui se suivent aux mêmes heures tiennent sur une ligne : « Lundi au vendredi », « 8h30 – 19h30 ». */
export function openingLines(week = OPENING_HOURS): [days: string, hours: string][] {
  const runs: { days: string[]; hours: string }[] = [];
  for (const { day, open } of week) {
    const hours = open ? open.map((time) => written(minutesOf(time))).join(' – ') : 'Fermé';
    if (hours === runs.at(-1)?.hours) runs.at(-1)!.days.push(day);
    else runs.push({ days: [day], hours });
  }
  return runs.map(({ days, hours }) => [days.length === 1 ? days[0] : `${days[0]} ${days.length === 2 ? 'et' : 'au'} ${days.at(-1)!.toLowerCase()}`, hours]);
}

/** « 40 minutes », « 1 heure », « 1h30 » */
export function duration(minutes: number): string {
  if (minutes < 60) return `${minutes} minutes`;
  if (minutes % 60) return written(minutes);
  return minutes === 60 ? '1 heure' : `${minutes / 60} heures`;
}
