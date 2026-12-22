import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { csv } from '../../src/gestion/model/csv.ts';
import { addDays, daysBetween, hour, inWords, since, weekStart } from '../../src/gestion/model/dates.ts';
import { invoiceRows, isOverdue, nextInvoiceNumber, received } from '../../src/gestion/model/invoices.ts';
import { ageAt, bmi, followUp, lastVisit, nextVisit } from '../../src/gestion/model/patients.ts';
import { shoppingList, swaps, totals } from '../../src/gestion/model/plans.ts';
import { reportDraft } from '../../src/gestion/model/drafts.ts';
import { DEFAULT_TEMPLATES, fillTemplate, mailLink, pendingLetters } from '../../src/gestion/model/letters.ts';
import { demoState } from '../../src/gestion/model/demo.ts';
import { emptyState, inventory } from '../../src/gestion/model/state.ts';
import type { Appointment, Invoice, Patient } from '../../src/gestion/model/types.ts';

const TODAY = '2026-12-22';
const patient = (over: Partial<Patient> = {}): Patient => ({
  id: 'p1', firstName: 'Ana', lastName: 'Test', birthDate: '1990-12-23', sex: 'F', email: 'ana@exemple.fr', phone: '06 00 00 00 01', city: 'Lyon',
  mode: 'IN_PERSON', goal: 'Reprendre le sport', goals: [], history: '', medications: '', allergies: [], intolerances: [], preferences: [],
  labs: [], measurements: [], notes: [], targets: { kcal: 2000, proteinG: 90, carbsG: 220, fatG: 70, fiberG: 30 }, consents: [], createdAt: '2026-08-01',
  ...over,
});
const appointment = (over: Partial<Appointment> = {}): Appointment => ({
  id: 'a1', patientId: 'p1', date: TODAY, start: '09:30', end: '10:10', channel: 'IN_PERSON', type: 'Suivi', status: 'CONFIRMED', ...over,
});
const invoice = (over: Partial<Invoice> = {}): Invoice => ({
  id: 'i1', number: 'FAC-2026-0142', patientId: 'p1', patientName: 'Ana Test', issuedAt: '2026-12-10', dueAt: '2026-12-17', label: 'Suivi', euros: 45,
  status: 'PENDING', reminders: 0, ...over,
});

describe('dates', () => {
  test('les jours s’ajoutent en heure locale, changement d’heure compris', () => {
    assert.equal(addDays('2026-03-28', 1), '2026-03-29');
    assert.equal(addDays('2026-10-24', 2), '2026-10-26');
    assert.equal(addDays('2026-12-31', 1), '2027-01-01');
    assert.equal(daysBetween('2026-03-28', '2026-03-30'), 2);
  });
  test('la semaine commence le lundi', () => {
    assert.equal(weekStart('2026-12-22'), '2026-12-21');
    assert.equal(weekStart('2026-12-27'), '2026-12-21');
    assert.equal(weekStart('2026-12-21'), '2026-12-21');
  });
  test('les heures et les durées se lisent en français', () => {
    assert.equal(hour('09:30'), '9 h 30');
    assert.equal(hour('14:00'), '14 h');
    assert.equal(since('2026-12-22', TODAY), 'aujourd’hui');
    assert.equal(since('2026-12-21', TODAY), 'hier');
    assert.equal(since('2026-12-12', TODAY), 'il y a 10 jours');
    assert.equal(since('2026-10-01', TODAY), 'il y a 3 mois');
    assert.equal(inWords(4), 'quatre');
    assert.equal(inWords(1, 'f'), 'une');
    assert.equal(inWords(23), '23');
  });
});

describe('export comptable', () => {
  test('les guillemets, les points-virgules et les retours à la ligne restent dans leur case', () => {
    assert.equal(csv([['a;b', 'dit "oui"', 'x\ny']]), '\uFEFF"a;b";"dit ""oui""";"x\ny"\r\n');
  });
  test('un texte ne devient jamais une formule dans le tableur', () => {
    for (const danger of ['=HYPERLINK("http://mal.example")', '+33 6', '-2+3', '@SUM(A1)', '\t=1', '\r=1']) {
      assert.match(csv([[danger]]), /^\uFEFF"'/, JSON.stringify(danger));
    }
    assert.equal(csv([['Ana Test']]), '\uFEFF"Ana Test"\r\n');
  });
  test('les montants sont des nombres français, y compris négatifs', () => {
    assert.equal(csv([[45, 1250.5, -20]]), '\uFEFF45,00;1250,50;-20,00\r\n');
  });
  test('une note garde le nom du patient même quand son dossier est effacé', () => {
    const rows = invoiceRows([invoice({ patientName: 'Ana Test', status: 'PAID', method: 'CB', paidAt: '2026-12-11' })]);
    assert.equal(rows.length, 2);
    assert.ok(rows[1].includes('Ana Test'));
    assert.ok(rows[1].includes('2026-12-11'));
    assert.equal(rows[0].length, rows[1].length);
  });
});

describe('notes d’honoraires', () => {
  test('les numéros se suivent sans trou ni doublon, quel que soit l’ordre de la liste', () => {
    const list = [invoice({ number: 'FAC-2026-0140' }), invoice({ number: 'FAC-2026-0142' }), invoice({ number: 'FAC-2026-0141' })];
    assert.equal(nextInvoiceNumber(list, '2026-12-22'), 'FAC-2026-0143');
  });
  test('la série repart à 1 chaque année', () => {
    assert.equal(nextInvoiceNumber([invoice()], '2027-01-04'), 'FAC-2027-0001');
    assert.equal(nextInvoiceNumber([], '2026-12-22'), 'FAC-2026-0001');
    assert.equal(nextInvoiceNumber([invoice({ number: 'FAC-2026-9999' })], '2026-12-22'), 'FAC-2026-10000');
  });
  test('les recettes de l’année sont celles encaissées dans l’année, pas celles facturées', () => {
    const paid = (paidAt: string, euros: number) => invoice({ status: 'PAID', method: 'CB', paidAt, euros });
    const list = [paid('2026-01-02', 70), paid('2026-12-22', 45), paid('2025-12-31', 100), invoice({ euros: 30 }), invoice({ issuedAt: '2025-12-30', status: 'PAID', method: 'CB', paidAt: '2026-01-04', euros: 5 })];
    assert.equal(received(list, TODAY), 120);
    assert.equal(received(list, '2025-06-01'), 100);
    assert.equal(received([], TODAY), 0);
  });
  test('le retard se calcule, il ne se stocke pas', () => {
    assert.equal(isOverdue(invoice({ dueAt: '2026-12-21' }), TODAY), true);
    assert.equal(isOverdue(invoice({ dueAt: TODAY }), TODAY), false);
    assert.equal(isOverdue(invoice({ dueAt: '2026-12-01', status: 'PAID' }), TODAY), false);
  });
});

describe('patients', () => {
  test('l’âge change le jour de l’anniversaire', () => {
    assert.equal(ageAt('1990-12-23', '2026-12-22'), 35);
    assert.equal(ageAt('1990-12-23', '2026-12-23'), 36);
    assert.equal(ageAt('', '2026-12-23'), null);
  });
  test('l’IMC est arrondi à une décimale, et absent sans taille', () => {
    assert.equal(bmi(72.1, 166), 26.2);
    assert.equal(bmi(72.1, 0), null);
  });
  test('la dernière visite vient des rendez-vous honorés, des mesures et des notes', () => {
    const p = patient({ measurements: [{ id: 'm', date: '2026-10-10', weightKg: 70, heightCm: 170 }] });
    assert.equal(lastVisit(p, []), '2026-10-10');
    assert.equal(lastVisit(p, [appointment({ date: '2026-11-02', status: 'COMPLETED' })]), '2026-11-02');
    assert.equal(lastVisit(p, [appointment({ date: '2026-11-02', status: 'NO_SHOW' })]), '2026-10-10');
    assert.equal(lastVisit(patient(), []), null);
  });
  test('le prochain rendez-vous ignore les annulés et le passé', () => {
    const list = [appointment({ id: '1', date: '2026-12-20' }), appointment({ id: '2', date: '2026-12-24', status: 'CANCELLED' }), appointment({ id: '3', date: '2026-12-29' })];
    assert.equal(nextVisit(patient(), list, TODAY)?.id, '3');
    const today = [appointment({ id: 'matin', start: '09:30', end: '10:10' }), ...list];
    assert.equal(nextVisit(patient(), today, TODAY, 10 * 60)?.id, 'matin', 'en cours');
    assert.equal(nextVisit(patient(), today, TODAY, 11 * 60)?.id, '3', 'terminé');
  });
  test('à relancer : plus de trente jours sans visite et rien de prévu', () => {
    const old = patient({ measurements: [{ id: 'm', date: '2026-11-14', weightKg: 70, heightCm: 170 }] });
    assert.equal(followUp(old, [], TODAY), 'relancer');
    assert.equal(followUp(old, [appointment({ date: '2026-12-29' })], TODAY), 'suivi');
    assert.equal(followUp(patient({ createdAt: '2026-12-16' }), [], TODAY), 'nouveau');
    assert.equal(followUp(patient({ createdAt: '2026-08-01' }), [], TODAY), 'relancer');
  });
});

describe('plans', () => {
  const items = [{ id: '1', foodId: '26001', grams: 130 }, { id: '2', foodId: '31002', grams: 10 }];
  test('les apports sont proportionnels aux grammes', () => {
    const sum = totals(items);
    assert.equal(Math.round(sum.kcal), Math.round(206 * 1.3 + 884 * 0.1));
    assert.equal(totals([{ id: 'x', foodId: 'inconnu', grams: 100 }]).kcal, 0);
  });
  test('la liste de courses additionne les portions et multiplie par le nombre de jours', () => {
    const list = shoppingList([{ key: 'DEJEUNER', label: 'Déjeuner', time: '', items }, { key: 'DINER', label: 'Dîner', time: '', items: [items[1]] }], 3);
    assert.equal(list.find((line) => line.food.id === '31002')?.grams, 60);
  });
  test('les échanges proposés écartent les allergies et gardent l’énergie', () => {
    const list = swaps('31004', 20, { avoid: ['Fruits à coque'], cheap: false });
    assert.ok(list.length > 0);
    for (const swap of list) assert.equal(swap.food.category, 'Matières grasses & Oléagineux');
    const nuts = swaps('31006', 20, { avoid: ['Noisette (fruits à coque)'], cheap: false });
    assert.ok(nuts.every(({ food }) => !/amande/i.test(food.name)), 'amandes proposées malgré l’allergie');
    const lactose = swaps('30002', 125, { avoid: ['Lactose'], cheap: false });
    assert.ok(lactose.every(({ food }) => !/skyr|fromage/i.test(food.name)));
    const fish = swaps('26003', 130, { avoid: ['Poisson'], cheap: false });
    assert.ok(fish.every(({ food }) => !/saumon|maquereau|cabillaud/i.test(food.name)));
    const salmon = swaps('26001', 130, { avoid: [], cheap: true });
    assert.ok(salmon.every(({ food }) => food.tags.includes('economique')));
  });
});

describe('trames', () => {
  test('un compte rendu ne contient que ce qui est au dossier', () => {
    const p = patient({
      allergies: ['Arachide'],
      measurements: [{ id: '1', date: '2026-11-01', weightKg: 72, heightCm: 170 }, { id: '2', date: '2026-12-20', weightKg: 70.5, heightCm: 170 }],
    });
    const text = reportDraft(p, 'Dort mieux.', TODAY);
    assert.match(text, /Ana Test/);
    assert.match(text, /70,5 kg/);
    assert.match(text, /-1,5 kg/);
    assert.match(text, /Arachide/);
    assert.match(text, /Dort mieux\./);
    assert.match(text, /À compléter/);
    assert.doesNotMatch(text, /automatique|J\+15|envoyé/i);
  });
  test('sans mesure, il le dit au lieu d’inventer', () => {
    assert.match(reportDraft(patient(), '', TODAY), /Aucune mesure/);
  });
});

describe('courriers', () => {
  test('les champs sont remplis, et un champ inconnu reste visible', () => {
    assert.equal(fillTemplate('Bonjour {prénom}, {truc}', { prénom: 'Ana' }), 'Bonjour Ana, {truc}');
  });
  test('le lien ouvre un e-mail prêt, sans laisser passer d’en-tête ajouté', () => {
    const link = mailLink('ana@exemple.fr?bcc=x@mal.example', 'Un sujet & demi', 'Ligne 1\nLigne 2');
    assert.ok(link.startsWith('mailto:ana%40exemple.fr%3Fbcc%3Dx%40mal.example?') || link.startsWith('mailto:ana@exemple.fr%3Fbcc%3Dx@mal.example?'), link);
    assert.equal(new URL(link).searchParams.get('bcc'), null);
    assert.equal(new URL(link).searchParams.get('subject'), 'Un sujet & demi');
    assert.match(link, /Ligne%201%0D%0ALigne%202/);
  });
  test('le rappel demande l’accord du patient, et ne revient pas une fois préparé', () => {
    const consent = { kind: 'REMINDERS' as const, granted: true, updatedAt: '2026-08-01' };
    const base = { ...emptyState(), patients: [patient({ consents: [consent] })], appointments: [appointment({ date: '2026-12-23' })] };
    const [letter] = pendingLetters(base, TODAY).filter((l) => l.kind === 'rappel');
    assert.equal(letter.patient.id, 'p1');
    assert.match(letter.body, /9 h 30/);
    assert.equal(pendingLetters({ ...base, patients: [patient({ consents: [{ ...consent, granted: false }] })] }, TODAY).some((l) => l.kind === 'rappel'), false);
    const done = { ...base, lettersDone: [{ key: letter.key, at: TODAY }] };
    assert.equal(pendingLetters(done, TODAY).some((l) => l.kind === 'rappel'), false);
    const off = { ...base, letterRules: { ...base.letterRules, rappel: { ...base.letterRules.rappel, enabled: false } } };
    assert.equal(pendingLetters(off, TODAY).some((l) => l.kind === 'rappel'), false);
  });
  test('aucun modèle ne parle de santé', () => {
    for (const { subject, body } of Object.values(DEFAULT_TEMPLATES)) {
      assert.doesNotMatch(`${subject} ${body}`, /\{motif\}|poids|diab|allerg|cholest/i);
    }
  });
});

describe('contenu du coffre', () => {
  test('ne nomme que ce qu’il contient', () => {
    const { patients, invoices, plans } = demoState('2026-12-22');
    assert.equal(inventory(emptyState()), '');
    assert.equal(inventory({ ...emptyState(), patients: patients.slice(0, 1) }), 'un dossier');
    assert.equal(inventory({ ...emptyState(), patients: patients.slice(0, 2), invoices: invoices.slice(0, 1) }), 'deux dossiers et une note d’honoraires');
    assert.equal(inventory({ ...emptyState(), patients: patients.slice(0, 2), invoices: invoices.slice(0, 3), plans: plans.slice(0, 1) }), 'deux dossiers, trois notes d’honoraires et un plan');
  });
});

describe('dossiers d’exemple', () => {
  test('ils sont cohérents, quelle que soit la date', () => {
    for (const day of ['2026-12-22', '2027-03-06', '2028-02-29']) {
      const state = demoState(day);
      const ids = new Set(state.patients.map((p) => p.id));
      for (const { patientId } of [...state.appointments, ...state.invoices]) assert.ok(ids.has(patientId));
      for (const plan of state.plans) assert.ok(!plan.patientId || ids.has(plan.patientId));
      assert.ok(state.patients.every((p) => p.measurements.every((m) => m.date <= day)));
      assert.ok(state.appointments.some((a) => a.date >= day));
      assert.ok(state.patients.some((p) => followUp(p, state.appointments, day) === 'relancer'));
      assert.ok(state.patients.every((p) => p.email.endsWith('@exemple.fr')));
      assert.ok(!state.patients.some((p) => p.lastName === 'Delacroix'));
      assert.equal(new Set(state.invoices.map((i) => i.number)).size, state.invoices.length);
    }
  });
});
