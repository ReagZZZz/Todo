import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { demoState } from '../../src/gestion/model/demo.ts';
import { duties } from '../../src/gestion/model/duties.ts';
import { readRoute } from '../../src/gestion/model/pages.ts';
import { search } from '../../src/gestion/model/search.ts';
import { emptyState } from '../../src/gestion/model/state.ts';
import { bounds, daySummary, hoursIn, place, shownDays, slotAt, span } from '../../src/gestion/model/timeline.ts';
import { reader } from '../../src/gestion/ui/fields.ts';
import { ticks } from '../../src/gestion/ui/scale.ts';
import { frenchSpaces } from '../../src/site/typography.ts';
import type { Appointment } from '../../src/gestion/model/types.ts';

const TODAY = '2026-12-22';
const visit = (id: string, start: string, end: string, over: Partial<Appointment> = {}): Appointment => ({ id, patientId: 'p', date: TODAY, start, end, channel: 'IN_PERSON', type: 'Suivi', status: 'CONFIRMED', ...over });

describe('adresses des pages', () => {
  test('une adresse donne la page, le dossier et l’onglet', () => {
    assert.deepEqual(readRoute('#patient/abc/suivi'), ['patient', 'abc', 'suivi']);
    assert.deepEqual(readRoute('#plans'), ['plans', undefined, undefined]);
    assert.equal(readRoute('')[0], 'journee');
  });
  test('une adresse inconnue ou abîmée ramène à la journée', () => {
    for (const hash of ['#/agenda', '#inconnu', '#%', '#%E0%A4%A/x', '#constructor', '#__proto__', '#toString/a']) assert.deepEqual(readRoute(hash), ['journee'], hash);
  });
  test('un numéro de dossier abîmé n’empêche pas la page de s’ouvrir', () => {
    assert.deepEqual(readRoute('#patient/%E0%A4%A'), ['patient', '%E0%A4%A', undefined]);
  });
});

describe('grille horaire', () => {
  test('deux rendez-vous simultanés se partagent la largeur, les autres la gardent', () => {
    const placed = place([visit('c', '14:00', '14:40'), visit('a', '09:00', '10:00'), visit('b', '09:30', '10:10')]);
    const of = (id: string) => placed.find((item) => item.appointment.id === id)!;
    assert.deepEqual([of('a').column, of('a').columns], [0, 2]);
    assert.deepEqual([of('b').column, of('b').columns], [1, 2]);
    assert.deepEqual([of('c').column, of('c').columns], [0, 1]);
  });
  test('une chaîne de chevauchements réutilise les colonnes libérées', () => {
    const placed = place([visit('a', '09:00', '10:00'), visit('b', '09:30', '10:30'), visit('c', '10:00', '11:00')]);
    assert.deepEqual(placed.map((p) => [p.appointment.id, p.column, p.columns]), [['a', 0, 2], ['b', 1, 2], ['c', 0, 2]]);
  });
  test('la grille montre les heures d’ouverture, et s’élargit pour un rendez-vous qui en sort', () => {
    assert.deepEqual(bounds([]), { from: 8 * 60 + 30, to: 19 * 60 + 30 });
    assert.deepEqual(bounds([visit('a', '09:00', '10:00')]), { from: 8 * 60 + 30, to: 19 * 60 + 30 });
    assert.deepEqual(bounds([visit('tôt', '07:10', '07:50'), visit('tard', '20:00', '20:40')]), { from: 7 * 60, to: 21 * 60 });
  });
  test('un rendez-vous matinal reste dans la grille, à sa place', () => {
    const early = visit('tôt', '07:15', '08:15');
    assert.deepEqual(span(early, bounds([early])), { top: 15, height: 60 });
  });
  test('les heures écrites à gauche tombent toutes dans la grille', () => {
    assert.deepEqual(hoursIn({ from: 8 * 60 + 30, to: 11 * 60 + 30 }), [540, 600, 660]);
    assert.deepEqual(hoursIn({ from: 7 * 60, to: 9 * 60 }), [420, 480, 540]);
  });
  test('un clic sur la grille donne une heure ronde, dans ce qu’elle montre', () => {
    const open = bounds([]);
    assert.equal(slotAt(9 * 60 + 33, open), '09:30');
    assert.equal(slotAt(9 * 60 + 58, open), '10:00');
    assert.equal(slotAt(8 * 60, open), '08:30');
    assert.equal(slotAt(23 * 60, open), '19:00');
    assert.equal(slotAt(7 * 60 + 4, { from: 7 * 60, to: 21 * 60 }), '07:00');
  });
  test('un dimanche de repos ne s’affiche pas, sauf si quelqu’un vient', () => {
    const monday = '2026-12-21';
    assert.deepEqual([shownDays(monday, []).length, shownDays(monday, []).at(-1)], [6, '2026-12-26']);
    assert.equal(shownDays(monday, [visit('d', '10:00', '11:00', { date: '2026-12-27' })]).at(-1), '2026-12-27');
    assert.equal(shownDays(monday, [visit('d', '10:00', '11:00', { date: '2027-01-03' })]).length, 6);
  });
});

describe('la phrase du jour', () => {
  const day = [visit('a', '09:30', '10:10'), visit('b', '16:00', '16:40')];
  const at = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
  test('elle suit l’heure', () => {
    assert.equal(daySummary([], at('09:00')), 'Aucun rendez-vous aujourd’hui.');
    assert.equal(daySummary(day, at('08:00')), 'Deux rendez-vous, le premier à 9 h 30.');
    assert.equal(daySummary(day, at('10:00')), 'Deux rendez-vous, le prochain à 16 h.');
    assert.equal(daySummary(day, at('16:10')), 'Deux rendez-vous, le dernier est en cours.');
    assert.equal(daySummary(day, at('16:40')), 'Deux rendez-vous, la journée est faite.');
  });
  test('un rendez-vous manqué ne compte pas comme le prochain', () => {
    assert.equal(daySummary([visit('a', '09:30', '10:10', { status: 'NO_SHOW' })], at('09:00')), 'Un rendez-vous, la journée est faite.');
  });
});

describe('à faire', () => {
  test('un rendez-vous passé attend une réponse, un rendez-vous à venir non', () => {
    const state = { ...demoState(TODAY), appointments: [visit('passé', '09:00', '09:40', { patientId: 'pat-ines' }), visit('à venir', '15:00', '15:40', { patientId: 'pat-ines' }), visit('hier', '09:00', '09:40', { patientId: 'pat-ines', date: '2026-12-21' }), visit('honoré', '09:00', '09:40', { patientId: 'pat-ines', date: '2026-12-21', status: 'COMPLETED' })] };
    const ids = duties(state, TODAY, 12 * 60).flatMap((d) => (d.kind === 'venue' ? [d.appointment.id] : []));
    assert.deepEqual(ids, ['hier', 'passé']);
  });
  test('les comptes rendus à relire et les notes en retard y sont', () => {
    const list = duties(demoState(TODAY), TODAY, 8 * 60);
    assert.ok(list.some((d) => d.kind === 'relecture' && d.patient.id === 'pat-lea'));
    assert.ok(list.some((d) => d.kind === 'impayé' && d.invoice.patientId === 'pat-sophie'));
    assert.deepEqual(duties(emptyState(), TODAY, 8 * 60), []);
  });
});

describe('recherche', () => {
  const state = demoState(TODAY);
  const first = (query: string) => search(state, query)[0]?.title;
  test('les accents, les majuscules et l’ordre des mots ne comptent pas', () => {
    assert.equal(first('ines'), 'Inès Benali');
    assert.equal(first('BENALI inès'), 'Inès Benali');
    assert.equal(first('sopk'), 'Camille Laurent');
  });
  test('un numéro de téléphone se cherche avec ou sans espaces', () => {
    assert.equal(first('0782'), 'Inès Benali');
    assert.equal(first('07 82 34'), 'Inès Benali');
  });
  test('un plan, une note d’honoraires et une page se trouvent aussi', () => {
    assert.ok(search(state, 'mediterraneen').some((r) => r.href.startsWith('#plans/')));
    assert.ok(search(state, state.invoices[0].number).some((r) => r.href === '#honoraires'));
    assert.ok(search(state, 'agenda').some((r) => r.href === '#agenda'));
  });
  test('rien de trouvé, rien de rendu', () => {
    assert.deepEqual(search(state, 'zzzz'), []);
  });
});

describe('graduations', () => {
  test('elles sont rondes et encadrent les valeurs', () => {
    assert.deepEqual(ticks(72.1, 78.4, 4), [72, 74, 76, 78, 80]);
    assert.deepEqual(ticks(20.6, 21.8, 4), [20.5, 21, 21.5, 22]);
  });
  test('une seule valeur garde une échelle lisible', () => {
    const list = ticks(57.5, 57.5, 4);
    assert.ok(list.length >= 2 && list[0] < 57.5 && list.at(-1)! > 57.5, list.join(' '));
  });
});

describe('unités', () => {
  test('une unité ne quitte jamais son nombre', () => {
    for (const text of ['72,5 kg', '130 g', '84 cm', '1 850 kcal', '250 ml', '32 ans', '40 min', '2 µg']) assert.doesNotMatch(frenchSpaces(text), /\d \S/, text);
    assert.equal(frenchSpaces('en 2026 grâce à vous, 1250 grammes'), 'en 2026 grâce à vous, 1250 grammes');
  });
});

describe('ce qui est tapé dans un formulaire', () => {
  const form = new FormData();
  form.set('firstName', '  Inès ');
  form.set('password', ' quatre mots au hasard ');
  form.set('newPassword', 'finit par une espace ');
  const field = reader(form);

  test('les espaces autour d’un texte ne comptent pas', () => {
    assert.equal(field('firstName'), 'Inès');
    assert.equal(field('absent'), '');
  });
  test('un mot de passe se prend tel quel : la page de connexion ne retire rien non plus', () => {
    assert.equal(field('password'), ' quatre mots au hasard ');
    assert.equal(field('newPassword'), 'finit par une espace ');
  });
});
