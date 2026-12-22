import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SUBJECTS, TARIFFS } from '../../src/cabinet/practice.ts';
import { REASONS } from '../../src/cabinet/reasons.ts';

test('chaque motif de la vitrine existe aussi dans le formulaire, une seule fois', () => {
  const ids = REASONS.map(({ id }) => id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.ok(id in SUBJECTS, id);
});

test('les titres et les listes n’ont pas de point final, les phrases en ont un', () => {
  for (const { id, short, title, tagline, detail, points, advice } of REASONS) {
    for (const heading of [short, title, ...points]) assert.match(heading, /^[A-ZÀÉ].*[^.]$/, id);
    for (const sentence of [tagline, detail, advice]) assert.match(sentence, /^[A-ZÀÉ].*\.$/, id);
    assert.ok(points.length > 0, id);
  }
});

test('la consultation conseillée annonce le prix du tarif, jamais un autre', () => {
  const { euros, studentEuros } = TARIFFS.first;
  for (const { id, advice } of REASONS) {
    const prices = [...advice.matchAll(/(\d+) €/g)].map(([, price]) => Number(price));
    assert.ok(prices.includes(euros), id);
    for (const price of prices) assert.ok(price === euros || price === studentEuros, `${id} : ${price} €`);
  }
});
