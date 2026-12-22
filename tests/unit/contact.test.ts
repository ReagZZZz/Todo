import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseContact } from '../../src/worker/contact.ts';

const valid = {
  name: 'Marie Durand',
  email: 'marie@exemple.fr',
  phone: '06 12 34 56 78',
  subject: 'digestion',
  place: 'cabinet',
  message: 'Bonjour, avez-vous un créneau le samedi matin ?',
  consent: true,
  elapsedMs: 20_000,
  complement: '',
};
const outcome = (patch: Record<string, unknown>) => parseContact({ ...valid, ...patch });

test('une demande complète est acceptée et nettoyée', () => {
  const result = outcome({ name: '  Marie   Durand ', message: ' Bonjour,\r\n\r\n\r\n\r\navez-vous un créneau ? ' });
  assert.equal(result.kind, 'accepted');
  assert.ok(result.kind === 'accepted');
  assert.equal(result.contact.name, 'Marie Durand');
  assert.equal(result.contact.message, 'Bonjour,\n\navez-vous un créneau ?');
  assert.deepEqual(Object.keys(result.contact).sort(), ['email', 'message', 'name', 'phone', 'place', 'subject']);
});

test('chaque champ fautif est désigné', () => {
  const cases: [Record<string, unknown>, string][] = [
    [{ name: 'A' }, 'name'],
    [{ name: 'x'.repeat(121) }, 'name'],
    [{ name: 42 }, 'name'],
    [{ email: 'pas-une-adresse' }, 'email'],
    [{ email: 'a@b.fr\nBcc: tous@exemple.fr' }, 'email'],
    [{ email: `${'a'.repeat(200)}@exemple.fr` }, 'email'],
    [{ phone: 'appelez-moi' }, 'phone'],
    [{ phone: '1'.repeat(40) }, 'phone'],
    [{ subject: '<script>' }, 'subject'],
    [{ place: 'ailleurs' }, 'place'],
    [{ message: 'court' }, 'message'],
    [{ message: 'x'.repeat(2001) }, 'message'],
    [{ consent: 'oui' }, 'consent'],
    [{ consent: false }, 'consent'],
  ];
  for (const [patch, field] of cases) {
    const result = outcome(patch);
    assert.equal(result.kind, 'rejected', JSON.stringify(patch));
    assert.ok(result.kind === 'rejected');
    assert.equal(result.field, field);
    assert.ok(result.error.length > 10);
  }
});

test('le téléphone et le motif sont facultatifs', () => {
  const result = outcome({ phone: '', subject: '' });
  assert.ok(result.kind === 'accepted');
  assert.equal(result.contact.phone, '');
  assert.equal(result.contact.subject, '');
});

test('les caractères de contrôle et les marques d’écriture invisibles sont retirés', () => {
  const result = outcome({ name: 'Marie\u0000 \u202EDurand\u200B', message: 'Bonjour\u0007, avez-vous un créneau ?' });
  assert.ok(result.kind === 'accepted');
  assert.equal(result.contact.name, 'Marie Durand');
  assert.equal(result.contact.message, 'Bonjour, avez-vous un créneau ?');
});

test('un robot qui remplit le champ caché est refusé, sans lui faire croire le contraire', () => {
  const result = outcome({ complement: 'https://spam.example' });
  assert.ok(result.kind === 'rejected');
  assert.match(result.error, /04 72 00 14 82/, 'une vraie personne piégée à tort doit savoir où appeler');
});

test('un envoi en moins de trois secondes est refusé avec une explication', () => {
  const result = outcome({ elapsedMs: 900 });
  assert.ok(result.kind === 'rejected');
  assert.match(result.error, /quelques secondes/);
  assert.equal(outcome({ elapsedMs: 3000 }).kind, 'accepted');
});

test('sans durée mesurée (navigateur sans JavaScript), la demande reste acceptée', () => {
  assert.equal(outcome({ elapsedMs: undefined }).kind, 'accepted');
});

test('une entrée qui n’est pas un objet est refusée', () => {
  for (const input of [null, 'texte', 12, [], undefined]) {
    assert.equal(parseContact(input).kind, 'rejected');
  }
});
