import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { clockTime, duration, openingLines, openingSentence, QUARTER_MINUTES } from '../../src/cabinet/hours.ts';
import { OPENING_HOURS, TARIFFS } from '../../src/cabinet/practice.ts';

const NAMES = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const week = (...open: ([number, number] | null)[]) => NAMES.map((day, i) => ({ day, open: open[i] ?? null }));

describe('les horaires écrits sur la vitrine viennent de practice.ts', () => {
  test('les jours qui se suivent aux mêmes heures tiennent sur une ligne', () => {
    assert.deepEqual(openingLines(week([8.5, 19.5], [8.5, 19.5], [8.5, 19.5], [8.5, 19.5], [8.5, 19.5], [9, 13], null)), [
      ['Lundi à vendredi', '8 h 30 à 19 h 30'],
      ['Samedi', '9 h à 13 h'],
    ]);
  });
  test('un jour fermé coupe la semaine, deux jours se disent « et »', () => {
    assert.deepEqual(openingLines(week([9, 18], [9, 18], null, [9, 18], [9.25, 12], null, null)), [
      ['Lundi et mardi', '9 h à 18 h'],
      ['Jeudi', '9 h à 18 h'],
      ['Vendredi', '9 h 15 à 12 h'],
    ]);
  });
  test('ceux du cabinet se lisent, et leurs lignes couvrent les jours ouverts', () => {
    const lines = openingLines();
    assert.ok(lines.length > 0 && lines.length <= OPENING_HOURS.filter(({ open }) => open).length);
    for (const [days, hours] of lines) assert.match(`${days}, ${hours}`, /^[A-Z][a-z]+( (et|à) [a-z]+)?, \d+ h( \d\d)? à \d+ h( \d\d)?$/);
  });
  test('le bandeau du haut les dit en une phrase', () => {
    assert.equal(openingSentence(week([8.5, 19.5], [8.5, 19.5], [8.5, 19.5], [8.5, 19.5], [8.5, 19.5], [9, 13], null)), 'Lundi à vendredi de 8 h 30 à 19 h 30, samedi de 9 h à 13 h');
    assert.equal(openingSentence(week([9, 18], [9, 18], null, [14, 18], null, null, null)), 'Lundi et mardi de 9 h à 18 h, jeudi de 14 h à 18 h');
  });
  test('les moteurs de recherche reçoivent la même heure, au quart d’heure près', () => {
    assert.deepEqual([8.5, 9.25, 13, 19.75].map(clockTime), ['08:30', '09:15', '13:00', '19:45']);
  });
});

describe('les durées', () => {
  test('se lisent dans un tableau', () => {
    assert.deepEqual([40, 60, 90, 180].map(duration), ['40 minutes', '1 heure', '1 h 30', '3 heures']);
  });
  test('le trimestre additionne un bilan et ses suivis', () => {
    assert.equal(QUARTER_MINUTES, TARIFFS.first.minutes + 3 * TARIFFS.followUp.minutes);
  });
  test('le forfait de la vitrine compte bien trois suivis', () => {
    assert.equal(TARIFFS.quarter.followUps, 3, 'src/site/Home.tsx dit « un bilan et trois suivis » : à réécrire avec ce nombre');
  });
});

test('le forfait de trois mois coûte moins cher que les séances séparées', () => {
  assert.ok(TARIFFS.quarter.euros < TARIFFS.first.euros + TARIFFS.quarter.followUps * TARIFFS.followUp.euros);
});
