import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DAYS, MEALS, REASONS, WEEK } from '../../src/cabinet/week.ts';
import { TARIFFS } from '../../src/cabinet/practice.ts';

test('la semaine compte bien vingt-et-un repas', () => {
  assert.equal(WEEK.length, MEALS.length);
  for (const row of WEEK) assert.equal(row.length, DAYS.length);
  assert.equal(WEEK.flat().length, 21);
});

test('chaque motif change deux ou trois repas, comme annoncé, et jamais deux fois le même', () => {
  for (const reason of REASONS) {
    assert.ok(reason.changes.length >= 2 && reason.changes.length <= 3, reason.id);
    const cells = reason.changes.map((c) => `${c.day}-${c.meal}`);
    assert.equal(new Set(cells).size, cells.length, reason.id);
    for (const change of reason.changes) {
      assert.ok(WEEK[change.meal]?.[change.day], `${reason.id} ${change.day}-${change.meal}`);
      assert.notEqual(change.after, WEEK[change.meal][change.day]);
    }
  }
});

test('le forfait de trois mois coûte moins cher que les séances séparées', () => {
  assert.ok(TARIFFS.quarter.euros < TARIFFS.first.euros + TARIFFS.quarter.followUps * TARIFFS.followUp.euros);
});
