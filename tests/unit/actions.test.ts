import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import * as act from '../../src/gestion/model/actions.ts';
import { demoState, withoutDemo } from '../../src/gestion/model/demo.ts';
import { pendingLetters } from '../../src/gestion/model/letters.ts';
import { emptyState } from '../../src/gestion/model/state.ts';
import type { Appointment, State } from '../../src/gestion/model/types.ts';

const TODAY = '2026-12-22';
const open = (): State => act.addPatient(emptyState(), act.newPatient({ firstName: ' Ana ', lastName: 'Test', email: 'ana@exemple.fr' }, TODAY));
const idOf = (state: State) => state.patients[0].id;
const slot = (over: Partial<Appointment> = {}): Appointment => ({ id: 'a', patientId: 'p', date: TODAY, start: '09:30', end: '10:10', channel: 'IN_PERSON', type: 'Suivi', status: 'CONFIRMED', ...over });

describe('dossiers', () => {
  test('un nouveau dossier ne contient que ce qui a été saisi', () => {
    const [patient] = open().patients;
    assert.equal(patient.firstName, 'Ana');
    assert.equal(patient.phone, '');
    assert.deepEqual(patient.measurements, []);
    assert.equal(patient.consents.length, 4);
    assert.ok(patient.consents.every((consent) => !consent.granted), 'aucun accord n’est donné d’avance');
  });

  test('les mesures restent dans l’ordre des dates, une seule par jour', () => {
    let state = open();
    const id = idOf(state);
    state = act.addMeasurement(state, id, { date: '2026-12-10', weightKg: 71, heightCm: 170 });
    state = act.addMeasurement(state, id, { date: '2026-11-10', weightKg: 73, heightCm: 170 });
    state = act.addMeasurement(state, id, { date: '2026-12-10', weightKg: 70.5, heightCm: 170, waistCm: 84 });
    assert.deepEqual(state.patients[0].measurements.map((m) => [m.date, m.weightKg]), [['2026-11-10', 73], ['2026-12-10', 70.5]]);
    state = act.removeMeasurement(state, id, state.patients[0].measurements[0].id);
    assert.equal(state.patients[0].measurements.length, 1);
  });

  test('la note du jour s’ouvre une fois, et une note vide disparaît', () => {
    let state = open();
    const id = idOf(state);
    state = act.writeNote(state, id, TODAY, 'Suivi', 'Dort mieux.');
    state = act.writeNote(state, id, TODAY, 'Suivi', 'Dort mieux. Marche le midi.');
    assert.equal(state.patients[0].notes.length, 1);
    assert.equal(state.patients[0].notes[0].text, 'Dort mieux. Marche le midi.');
    assert.equal(act.writeNote(state, id, TODAY, 'Suivi', '  ').patients[0].notes.length, 0);
  });

  test('retoucher un compte rendu relu le repasse en brouillon et le retire du patient', () => {
    let state = open();
    const id = idOf(state);
    state = act.writeNote(state, id, TODAY, 'Suivi', 'Texte');
    const note = state.patients[0].notes[0].id;
    state = act.writeReport(state, id, note, '## Compte rendu');
    assert.equal(state.patients[0].notes[0].status, 'DRAFT');
    state = act.validateReport(state, id, note, TODAY);
    state = act.updateNote(state, id, note, { visible: true });
    assert.equal(state.patients[0].notes[0].status, 'VALIDATED');
    assert.equal(state.patients[0].notes[0].validatedAt, TODAY);
    state = act.writeReport(state, id, note, '## Compte rendu corrigé');
    assert.equal(state.patients[0].notes[0].status, 'DRAFT');
    assert.equal(state.patients[0].notes[0].validatedAt, undefined);
    assert.equal(state.patients[0].notes[0].visible, false);
  });

  test('un compte rendu à trous ne peut pas être validé', () => {
    let state = open();
    const id = idOf(state);
    state = act.writeNote(state, id, TODAY, 'Suivi', 'Texte');
    const note = state.patients[0].notes[0].id;
    state = act.writeReport(state, id, note, '### Suite\n- À compléter');
    assert.equal(act.validateReport(state, id, note, TODAY).patients[0].notes[0].status, 'DRAFT');
  });

  test('un accord porte la date où il a été donné ou retiré', () => {
    let state = open();
    state = act.setConsent(state, idOf(state), 'REMINDERS', true, '2026-12-22');
    const consent = state.patients[0].consents.find((c) => c.kind === 'REMINDERS')!;
    assert.deepEqual([consent.granted, consent.updatedAt], [true, '2026-12-22']);
    assert.match(state.journal[0].action, /Accord/);
  });

  test('effacer un dossier retire tout, sauf les notes d’honoraires', () => {
    const demo = demoState(TODAY);
    const after = act.erasePatient(demo, 'pat-camille');
    assert.ok(!after.patients.some((p) => p.id === 'pat-camille'));
    for (const list of [after.appointments, after.plans, after.sheets, after.diary, after.chat, after.tasks]) {
      assert.ok(!list.some((item) => item.patientId === 'pat-camille'));
    }
    assert.equal(after.wellness['pat-camille'], undefined);
    const kept = after.invoices.filter((i) => i.patientId === 'pat-camille');
    assert.equal(kept.length, demo.invoices.filter((i) => i.patientId === 'pat-camille').length);
    assert.equal(kept[0].patientName, 'Camille Laurent');
    // Hors comptabilité, le nom ne subsiste nulle part, journal compris.
    assert.ok(!JSON.stringify({ ...after, invoices: [] }).includes('Laurent'));
  });

  test('la copie remise au patient contient tout ce qui le concerne, et personne d’autre', () => {
    const copy = JSON.stringify(act.patientCopy(demoState(TODAY), 'pat-camille', TODAY));
    for (const word of ['Laurent', 'SOPK', 'Ferritine', 'FAC-', 'graines de courge', 'Porridge']) assert.ok(copy.includes(word), word);
    for (const word of ['Mercier', 'Benali', 'Vasseur']) assert.ok(!copy.includes(word), word);
  });
});

describe('rendez-vous', () => {
  test('deux rendez-vous qui se chevauchent sont signalés, pas deux qui se suivent', () => {
    const state = { ...emptyState(), appointments: [slot()] };
    const at = (start: string, end: string, date = TODAY) => act.conflicts(state, { date, start, end }).length;
    assert.equal(at('10:00', '10:40'), 1);
    assert.equal(at('09:00', '09:45'), 1);
    assert.equal(at('09:35', '09:50'), 1);
    assert.equal(at('10:10', '10:50'), 0);
    assert.equal(at('08:50', '09:30'), 0);
    assert.equal(at('09:30', '10:10', '2026-12-23'), 0);
    assert.equal(act.conflicts(state, slot()).length, 0, 'un rendez-vous ne se gêne pas lui-même');
    assert.equal(act.conflicts({ ...state, appointments: [slot({ status: 'CANCELLED' })] }, { date: TODAY, start: '09:30', end: '10:00' }).length, 0);
  });
  test('la fin se déduit de la durée affichée sur le site', () => {
    assert.equal(act.endOf('09:30', 'Bilan'), '10:30');
    assert.equal(act.endOf('09:30', 'Suivi'), '10:10');
  });
});

describe('notes d’honoraires', () => {
  test('émettre une note prend le numéro suivant et copie le nom', () => {
    let state = open();
    const bill = { patientId: idOf(state), label: 'Suivi, 40 minutes', euros: 45 };
    state = act.issueInvoice(state, bill, TODAY);
    state = act.issueInvoice(state, { ...bill, method: 'CB' }, TODAY);
    assert.deepEqual(state.invoices.map((i) => i.number), ['FAC-2026-0001', 'FAC-2026-0002']);
    assert.equal(state.invoices[0].patientName, 'Ana Test');
    assert.equal(state.invoices[0].status, 'PENDING');
    assert.equal(state.invoices[0].dueAt, '2026-12-29');
    assert.deepEqual([state.invoices[1].status, state.invoices[1].paidAt, state.invoices[1].method], ['PAID', TODAY, 'CB']);
  });
  test('un règlement se note, et se corrige si l’on s’est trompé', () => {
    let state = open();
    state = act.issueInvoice(state, { patientId: idOf(state), label: 'Suivi', euros: 45 }, TODAY);
    const { id } = state.invoices[0];
    state = act.payInvoice(state, id, 'CHEQUE', '2026-12-23');
    assert.deepEqual([state.invoices[0].status, state.invoices[0].method, state.invoices[0].paidAt], ['PAID', 'CHEQUE', '2026-12-23']);
    state = act.unpayInvoice(state, id);
    assert.deepEqual([state.invoices[0].status, state.invoices[0].method, state.invoices[0].paidAt], ['PENDING', undefined, undefined]);
  });
});

describe('courriers préparés', () => {
  const late = (): State => {
    const state = open();
    return { ...state, invoices: [{ id: 'i1', number: 'FAC-2026-0001', patientId: idOf(state), patientName: 'Ana Test', issuedAt: '2026-12-01', dueAt: '2026-12-08', label: 'Suivi', euros: 45, status: 'PENDING', reminders: 0 }] };
  };
  test('une note en retard se relance, puis on attend quinze jours avant de recommencer', () => {
    let state = late();
    const [letter] = pendingLetters(state, TODAY).filter((l) => l.kind === 'impaye');
    assert.ok(letter);
    state = act.markLetter(state, letter, TODAY);
    assert.equal(state.invoices[0].reminders, 1);
    const pending = (day: string) => pendingLetters(state, day).some((l) => l.kind === 'impaye');
    assert.equal(pending(TODAY), false);
    assert.equal(pending('2027-01-05'), false);
    assert.equal(pending('2027-01-06'), true);
  });
});

describe('premier créneau libre', () => {
  const NOW = 11 * 60 + 20;
  const busy: State = { ...emptyState(), appointments: [slot({ id: 'a' }), slot({ id: 'b', start: '11:00', end: '11:40' }), slot({ id: 'c', start: '12:30', end: '13:10' }), slot({ id: 'd', start: '13:15', end: '13:55', status: 'CANCELLED' })] };
  test('il suit l’heure qu’il est et contourne ce qui est déjà pris', () => {
    assert.equal(act.firstFree(busy, TODAY, 'Suivi', TODAY, NOW), '11:45');
    assert.equal(act.firstFree(busy, TODAY, 'Bilan', TODAY, NOW), '13:15', 'une heure ne tient pas avant 12 h 30');
  });
  test('un autre jour, il part de l’ouverture', () => {
    assert.equal(act.firstFree(busy, '2026-12-23', 'Suivi', TODAY, NOW), '08:30');
    assert.equal(act.firstFree(busy, '2026-12-26', 'Suivi', TODAY, NOW), '09:00', 'le samedi ouvre plus tard');
  });
  test('un jour fermé ou trop avancé garde une heure à corriger', () => {
    assert.equal(act.firstFree(busy, '2026-12-27', 'Suivi', TODAY, NOW), '09:00');
    assert.equal(act.firstFree(busy, TODAY, 'Suivi', TODAY, 19 * 60), '09:00');
  });
});

describe('dossiers d’exemple', () => {
  test('on les retire sans toucher aux vrais dossiers', () => {
    let state = demoState(TODAY);
    state = act.addPatient(state, act.newPatient({ firstName: 'Ana', lastName: 'Vraie' }, TODAY));
    const id = state.patients.at(-1)!.id;
    state = act.issueInvoice(state, { patientId: id, label: 'Bilan', euros: 65 }, TODAY);
    const after = withoutDemo(state);
    assert.equal(after.demo, false);
    assert.deepEqual(after.patients.map((p) => p.lastName), ['Vraie']);
    assert.equal(after.appointments.length, 0);
    assert.ok(after.plans.every((plan) => plan.template));
    assert.equal(after.invoices.length, 1);
    assert.equal(after.invoices[0].patientId, id);
  });
  test('le journal oublie les personnes inventées, pas les vraies', () => {
    let state = act.addPatient(demoState(TODAY), act.newPatient({ firstName: 'Une', lastName: 'Vraie' }, TODAY));
    state = act.setConsent(state, 'pat-camille', 'DOCTOR_LETTER', false, TODAY);
    const { journal } = withoutDemo(state);
    assert.ok(journal.some((entry) => entry.detail === 'Une Vraie'));
    assert.ok(!journal.some((entry) => /Camille|exemple créés/.test(entry.action + entry.detail)));
  });
});
