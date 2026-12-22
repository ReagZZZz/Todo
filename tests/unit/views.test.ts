import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { demoState } from '../../src/gestion/model/demo.ts';
import { duties } from '../../src/gestion/model/duties.ts';
import { CATEGORIES, FOODS } from '../../src/gestion/model/foods.ts';
import { readRoute } from '../../src/gestion/model/pages.ts';
import { matchFoods } from '../../src/gestion/model/plans.ts';
import { search, suggestions } from '../../src/gestion/model/search.ts';
import { emptyState } from '../../src/gestion/model/state.ts';
import { daySummary, shownDays } from '../../src/gestion/model/timeline.ts';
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

describe('la semaine de l’agenda', () => {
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
    assert.equal(daySummary(day, at('16:40')), 'Deux rendez-vous, journée terminée.');
  });
  test('un rendez-vous manqué ne compte pas comme le prochain', () => {
    assert.equal(daySummary([visit('a', '09:30', '10:10', { status: 'NO_SHOW' })], at('09:00')), 'Un rendez-vous, journée terminée.');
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
  test('chaque résultat dit à quel groupe il appartient', () => {
    const groups = (query: string) => [...new Set(search(state, query).map(({ group }) => group))];
    assert.deepEqual(groups('benali ines sportive 0782'), []);
    assert.equal(search(state, 'ines')[0].group, 'Patients');
    assert.equal(search(state, 'agenda')[0].group, 'Navigation');
    assert.ok(groups('mediterraneen').includes('Plans et fiches'));
    assert.deepEqual(groups(state.invoices[0].number), ['Facturation']);
  });
  test('sans rien taper, les patients du jour viennent d’abord, dans l’ordre de leurs rendez-vous', () => {
    const appointments = [visit('tard', '15:00', '15:40', { patientId: 'pat-ines' }), visit('tôt', '09:00', '09:40', { patientId: 'pat-thomas' }), visit('annulé', '08:00', '08:40', { patientId: 'pat-lea', status: 'CANCELLED' })];
    const ids = suggestions({ ...state, appointments }, TODAY).map(({ key }) => key);
    assert.deepEqual(ids.slice(0, 2), ['pat-thomas', 'pat-ines']);
    assert.equal(ids.length, 6);
    assert.equal(new Set(ids).size, 6);
    assert.deepEqual(suggestions(emptyState(), TODAY), []);
  });
});

describe('base alimentaire', () => {
  const names = (query: string, category = '') => matchFoods(query, category).map(({ name }) => name);
  test('sans recherche, elle montre tout, ou toute une famille', () => {
    assert.equal(matchFoods('', '').length, FOODS.length);
    const [category] = CATEGORIES;
    assert.deepEqual(matchFoods('', category), FOODS.filter((food) => food.category === category));
  });
  test('un aliment se trouve sans accent, sans majuscule et par bouts de mots', () => {
    assert.ok(names('epinard').every((name) => /épinard/i.test(name)) && names('epinard').length > 0);
    assert.deepEqual(names('SAUMON vapeur'), names('vapeur saumon'));
    assert.deepEqual(names('zzzz'), []);
  });
  test('un repère comme « ig bas » se cherche aussi', () => {
    assert.deepEqual(matchFoods('ig bas', ''), FOODS.filter((food) => food.tags.includes('ig_bas')));
  });
  test('la recherche reste dans la famille choisie', () => {
    const [category] = CATEGORIES;
    const found = matchFoods('a', category);
    assert.ok(found.length > 0 && found.every((food) => food.category === category));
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
