import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SUBJECTS } from '../../src/cabinet/practice.ts';
import { REASONS } from '../../src/cabinet/reasons.ts';

test('chaque motif de la vitrine existe aussi dans le formulaire, une seule fois', () => {
  const ids = REASONS.map(({ id }) => id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.ok(id in SUBJECTS, id);
});

test('les textes se lisent comme la page les assemble', () => {
  for (const { id, title, text, bring } of REASONS) {
    assert.doesNotMatch(title, /\.$/, id);
    assert.match(text, /^[A-ZÀÉ].*\.$/, id);
    // La page écrit « À apporter : … . » autour de cette phrase.
    if (bring) assert.match(bring, /^[a-zà-ÿ].*[^.]$/, id);
  }
});
