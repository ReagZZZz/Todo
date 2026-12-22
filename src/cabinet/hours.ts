import { OPENING_HOURS, TARIFFS } from './practice.ts';

/** Les horaires et les durées de practice.ts, écrits comme on les dit. */

const minutesOf = (decimal: number) => Math.round(decimal * 60);
const pad = (n: number) => String(n).padStart(2, '0');

/** « 8 h 30 », « 9 h » */
function written(minutes: number): string {
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)} h${rest ? ` ${pad(rest)}` : ''}`;
}

/** « 08:30 », pour les moteurs de recherche. */
export const clockTime = (decimal: number): string => `${pad(Math.floor(minutesOf(decimal) / 60))}:${pad(minutesOf(decimal) % 60)}`;

/** Les jours qui se suivent aux mêmes heures tiennent sur une ligne : « Lundi à vendredi », « 8 h 30 à 19 h 30 ». */
export function openingLines(week = OPENING_HOURS): [days: string, hours: string][] {
  const runs: { days: string[]; hours: string }[] = [];
  let before = '';
  for (const { day, open } of week) {
    const hours = open ? `${written(minutesOf(open[0]))} à ${written(minutesOf(open[1]))}` : '';
    if (hours && hours === before) runs.at(-1)!.days.push(day);
    else if (hours) runs.push({ days: [day], hours });
    before = hours;
  }
  return runs.map(({ days, hours }) => [days.length === 1 ? days[0] : `${days[0]} ${days.length === 2 ? 'et' : 'à'} ${days.at(-1)!.toLowerCase()}`, hours]);
}

/** Dans un tableau : « 40 minutes », « 1 heure », « 1 h 30 ». */
export function duration(minutes: number): string {
  if (minutes < 60) return `${minutes} minutes`;
  if (minutes % 60) return written(minutes);
  return minutes === 60 ? '1 heure' : `${minutes / 60} heures`;
}

const HOURS = ['', 'une heure', 'deux heures', 'trois heures', 'quatre heures', 'cinq heures', 'six heures'];
const MINUTES: Record<number, string> = {
  5: 'cinq', 10: 'dix', 15: 'quinze', 20: 'vingt', 25: 'vingt-cinq', 30: 'trente', 35: 'trente-cinq', 40: 'quarante', 45: 'quarante-cinq', 50: 'cinquante', 55: 'cinquante-cinq',
};

/** Dans une phrase : « quarante minutes », « une heure », « une heure quinze ». */
export function spokenDuration(minutes: number): string {
  const rest = minutes % 60;
  const spoken = MINUTES[rest] ?? String(rest);
  if (minutes < 60) return `${spoken} minutes`;
  return rest ? `${HOURS[Math.floor(minutes / 60)]} ${spoken}` : HOURS[minutes / 60];
}

/** Le temps passé ensemble en trois mois : un bilan et les suivis du forfait. */
export const QUARTER_MINUTES = TARIFFS.first.minutes + TARIFFS.quarter.followUps * TARIFFS.followUp.minutes;
