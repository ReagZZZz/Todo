import { test } from 'node:test';
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';

test('les feuilles de style n’appellent que les fichiers du site', () => {
  const sheets = globSync('src/**/*.css');
  assert.ok(sheets.length >= 4, sheets.join());
  for (const sheet of sheets) {
    // La politique de sécurité refuse le reste, images « data: » comprises : elles ne s'afficheraient pas.
    const outside = [...readFileSync(sheet, 'utf8').matchAll(/url\(\s*['"]?([^'")]{1,40})/g)].map(([, target]) => target).filter((target) => !target.startsWith('/'));
    assert.deepEqual(outside, [], sheet);
  }
});
