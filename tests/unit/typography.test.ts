import { test } from 'node:test';
import assert from 'node:assert/strict';
import { frenchPage, frenchSpaces } from '../../src/site/typography.ts';

test('les signes doubles et les unités ne sont jamais séparés de leur mot', () => {
  assert.equal(frenchSpaces('Combien ? 65 € : c’est « clair » !'), 'Combien\u202F? 65\u00A0€\u00A0: c’est «\u00A0clair\u00A0»\u202F!');
  assert.equal(frenchSpaces('8 h 30 à 19 h 30'), '8\u00A0h\u00A030 à 19\u00A0h\u00A030');
  assert.equal(frenchSpaces('04 72 00 14 82'), '04\u00A072\u00A000\u00A014\u00A082');
  assert.equal(frenchSpaces('SIRET 894 312 054 00028'), 'SIRET 894\u00A0312\u00A0054\u00A000028');
  assert.equal(frenchSpaces('quatre rendez-vous, puis rien'), 'quatre rendez-vous, puis rien');
  assert.equal(frenchSpaces('Alertes suivi (> 30 j)'), 'Alertes suivi (>\u00A030\u00A0j)');
});

test('une date ou une cuillère à soupe ne se coupe pas en fin de ligne', () => {
  assert.equal(frenchSpaces('due le 23 novembre 2026'), 'due le 23\u00A0novembre 2026');
  assert.equal(frenchSpaces('le 1er août'), 'le 1er\u00A0août');
  assert.equal(frenchSpaces('le 22 déc.'), 'le 22\u00A0déc.');
  assert.equal(frenchSpaces('5 c. à s. (50 g)'), '5\u00A0c.\u00A0à\u00A0s. (50\u00A0g)');
});

test('un petit nombre reste avec ce qu’il compte, pas avec un mot de liaison', () => {
  assert.equal(frenchSpaces('enrichi en calcium, 1 pot'), 'enrichi en calcium, 1\u00A0pot');
  assert.equal(frenchSpaces('2 clémentines'), '2\u00A0clémentines');
  assert.equal(frenchSpaces('du 21 au 26, 3 ou 4 fois'), 'du 21 au 26, 3 ou 4\u00A0fois');
  assert.equal(frenchSpaces('à 14 h 15 demain, en 2026 puis 42 Cours Roosevelt'), 'à 14\u00A0h\u00A015 demain, en 2026 puis 42 Cours Roosevelt');
});

test('un nombre négatif porte un vrai signe moins, un numéro garde son tiret', () => {
  assert.equal(frenchSpaces('soit -6,3 kg (-8 cm)'), 'soit −6,3\u00A0kg (−8\u00A0cm)');
  assert.equal(frenchSpaces('-1,5'), '−1,5');
  assert.equal(frenchSpaces('FAC-2026-0137, 10-15 min, Lyon-6'), 'FAC-2026-0137, 10-15\u00A0min, Lyon-6');
});

test('ni les balises ni les scripts ne sont modifiés', () => {
  const html = '<a href="/a ?b" title="x : y">Oui ?</a><script type="application/ld+json">{"a":"65 €"}</script>';
  assert.equal(frenchPage(html), '<a href="/a ?b" title="x : y">Oui\u202F?</a><script type="application/ld+json">{"a":"65 €"}</script>');
});
