import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { clockTime, duration, openingLines } from '../../src/cabinet/hours.ts';
import { TARIFFS } from '../../src/cabinet/practice.ts';

const NAMES = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const week = (...open: ([number, number] | null)[]) => NAMES.map((day, i) => ({ day, open: open[i] ?? null }));

describe('les horaires écrits sur la vitrine viennent de practice.ts', () => {
  test('les jours qui se suivent aux mêmes heures tiennent sur une ligne', () => {
    assert.deepEqual(openingLines(week([8.5, 19.5], [8.5, 19.5], [8.5, 19.5], [8.5, 19.5], [8.5, 19.5], [9, 13], null)), [
      ['Lundi au vendredi', '8h30 – 19h30'],
      ['Samedi', '9h00 – 13h00'],
      ['Dimanche', 'Fermé'],
    ]);
  });
  test('un jour fermé coupe la semaine, deux jours se disent « et »', () => {
    assert.deepEqual(openingLines(week([9, 18], [9, 18], null, [9, 18], [9.25, 12], null, null)), [
      ['Lundi et mardi', '9h00 – 18h00'],
      ['Mercredi', 'Fermé'],
      ['Jeudi', '9h00 – 18h00'],
      ['Vendredi', '9h15 – 12h00'],
      ['Samedi et dimanche', 'Fermé'],
    ]);
  });
  test('ceux du cabinet couvrent toute la semaine', () => {
    const lines = openingLines();
    assert.match(lines[0][0], /^Lundi/);
    assert.match(lines.at(-1)![0], /dimanche$/i);
    for (const [, hours] of lines) assert.match(hours, /^(Fermé|\d+h\d\d – \d+h\d\d)$/);
  });
  test('les moteurs de recherche reçoivent la même heure, au quart d’heure près', () => {
    assert.deepEqual([8.5, 9.25, 13, 19.75].map(clockTime), ['08:30', '09:15', '13:00', '19:45']);
  });
});

test('les durées se lisent dans une phrase', () => {
  assert.deepEqual([40, 60, 90, 180].map(duration), ['40 minutes', '1 heure', '1h30', '3 heures']);
});

test('le forfait de trois mois coûte moins cher que les séances séparées', () => {
  assert.ok(TARIFFS.quarter.euros < TARIFFS.first.euros + TARIFFS.quarter.followUps * TARIFFS.followUp.euros);
});
