import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { importKey, Locker, LockerProblem, type Shelf } from '../../src/gestion/store/locker.ts';
import { migrateV5 } from '../../src/gestion/store/migrate.ts';
import { emptyState } from '../../src/gestion/model/state.ts';
import { nextInvoiceNumber } from '../../src/gestion/model/invoices.ts';

const KEY = Buffer.alloc(32, 7).toString('base64url');
const OTHER = Buffer.alloc(32, 8).toString('base64url');

function memoryShelf(): Shelf & { content: Map<string, unknown> } {
  const content = new Map<string, unknown>();
  return {
    content,
    get: async (name) => content.get(name),
    set: async (name, value) => void content.set(name, structuredClone(value)),
    remove: async (name) => void content.delete(name),
  };
}
const withPatient = () => ({ ...emptyState(), journal: [{ id: 'j', at: 1, action: 'Dossier créé', detail: 'Ana Secret' }] });

describe('coffre du navigateur', () => {
  test('ce qui est rangé ressort intact, et rien n’est lisible entre-temps', async () => {
    const shelf = memoryShelf();
    const locker = new Locker(shelf, await importKey(KEY));
    assert.equal(await locker.open(), null);
    await locker.store(withPatient());
    assert.deepEqual((await locker.open())?.journal[0].detail, 'Ana Secret');
    const [raw] = [...shelf.content.values()] as { data: Uint8Array; iv: Uint8Array }[];
    assert.ok(!Buffer.from(raw.data).toString('latin1').includes('Secret'));
    assert.equal(raw.iv.length, 12);
  });

  test('chaque enregistrement utilise un vecteur neuf', async () => {
    const shelf = memoryShelf();
    const locker = new Locker(shelf, await importKey(KEY));
    const seen = new Set<string>();
    for (let i = 0; i < 5; i++) {
      await locker.store(withPatient());
      seen.add(Buffer.from((shelf.content.get('etat') as { iv: Uint8Array }).iv).toString('hex'));
    }
    assert.equal(seen.size, 5);
  });

  test('avec une autre clé, il refuse de s’ouvrir et ne touche à rien', async () => {
    const shelf = memoryShelf();
    await new Locker(shelf, await importKey(KEY)).store(withPatient());
    const before = structuredClone(shelf.content.get('etat'));
    await assert.rejects(new Locker(shelf, await importKey(OTHER)).open(), LockerProblem);
    assert.deepEqual(shelf.content.get('etat'), before);
  });

  test('un octet modifié se voit', async () => {
    const shelf = memoryShelf();
    const locker = new Locker(shelf, await importKey(KEY));
    await locker.store(withPatient());
    (shelf.content.get('etat') as { data: Uint8Array }).data[20] ^= 1;
    await assert.rejects(locker.open(), LockerProblem);
  });

  test('la clé ne peut pas être ressortie du navigateur', async () => {
    const key = await importKey(KEY);
    assert.equal(key.extractable, false);
    await assert.rejects(crypto.subtle.exportKey('raw', key));
    await assert.rejects(importKey('trop-court'));
  });

  test('une sauvegarde est chiffrée, et se relit avec la même clé seulement', async () => {
    const locker = new Locker(memoryShelf(), await importKey(KEY));
    const file = await locker.backup(withPatient());
    assert.ok(!file.includes('Secret'));
    assert.equal((await locker.readBackup(file)).journal[0].detail, 'Ana Secret');
    await assert.rejects(new Locker(memoryShelf(), await importKey(OTHER)).readBackup(file), LockerProblem);
    for (const wrong of ['', '{}', 'null', '[]', '{"format":"dietia-sauvegarde","version":99}', file.slice(0, -20)]) {
      await assert.rejects(locker.readBackup(wrong), LockerProblem, wrong.slice(0, 30));
    }
  });
});

describe('reprise de l’ancienne version', () => {
  const old = {
    practitioner: { firstName: 'Claire', messagingHours: { days: 'Lundi au Vendredi', start: '09:00', end: '18:30', awayMessage: 'x' } },
    patients: [
      {
        id: 'p1', firstName: 'Ana', lastName: 'Ancien', birthDate: '1990-01-02', age: 36, sex: 'F', email: 'ana@exemple.fr', phone: '06', city: 'Lyon', status: 'ACTIVE',
        consultationMode: 'MIXED', primaryGoal: 'But', secondaryGoals: ['a'], medicalHistory: 'h', medications: 'm', allergies: ['x'], intolerances: [], dietaryPreferences: ['p'],
        bioLabs: [{ id: 'b', label: 'HbA1c', value: '5,3', unit: '%', date: '2026-11-12', refRange: '< 5,7 %', status: 'NORMAL' }],
        measurements: [{ id: 'm', date: '2026-08-22', weightKg: 78.4, heightCm: 166, bmi: 28.5, fatMassPct: 34.8, leanMassKg: 51.1, waistCm: 92 }],
        notes: [{ id: 'n', date: '2026-12-18T10:30:00Z', type: 'Suivi', rawNotes: 'note', structuredReport: '## r', aiDraftStatus: 'VALIDATED', validatedAt: '2026-12-18T11:05:00Z', sharedToPortal: true, updatedAt: '2026-12-18T11:05:00Z' }],
        targets: { kcal: 1850, proteinG: 95, carbsG: 195, fatG: 70, fiberG: 32 },
        consents: [
          { id: 'c1', type: 'HEALTH_DATA_HDS', label: 'HDS', granted: true, updatedAt: '2026-08-22', version: '1' },
          { id: 'c4', type: 'AI_ASSISTED_DRAFTING', label: 'IA', granted: true, updatedAt: '2026-08-22', version: '1' },
        ],
        lastConsultationDate: '2026-12-18', portalActive: true,
      },
    ],
    appointments: [{ id: 'a', patientId: 'p1', date: '2026-12-20', startTime: '09:30', endTime: '10:15', channel: 'VIDEO', type: 'Suivi', status: 'CONFIRMED', reminderEmailSent: true, reminderSmsSent: true, notes: 'n' }],
    mealPlans: [{ id: 'pl', title: 't', description: 'd', patientId: 'p1', isTemplate: false, tags: [], season: 'Hiver', budget: 'Modéré', slots: [{ key: 'DINER', label: 'Dîner', timeHint: '20 h', items: [{ id: 'i', foodId: '27001', grams: 160 }] }], sharedToPortal: true, updatedAt: '2026-12-18' }],
    sheets: [], invoices: [
      { id: 'f', invoiceNumber: 'FAC-2026-0134', patientId: 'p1', issuedAt: '2026-11-14', dueAt: '2026-11-28', serviceLabel: 's', amountEur: 50, vatMention: 'v', status: 'OVERDUE', reminderCount: 1 },
      { id: 'g', invoiceNumber: 'FAC-2026-0143', patientId: 'disparu', issuedAt: '2026-11-14', dueAt: '2026-11-28', serviceLabel: 's', amountEur: 50, vatMention: 'v', status: 'PAID', paymentMethod: 'CB', paidAt: '2026-11-15', reminderCount: 0 },
    ],
    automations: [], diaryEntries: [], wellness: {}, messages: [], tasks: [{ id: 't', title: 'À faire', category: 'BILAN', dueLabel: 'x', done: false }], auditLogs: [],
  };

  test('les dossiers, rendez-vous, plans et notes d’honoraires sont repris', () => {
    const state = migrateV5(JSON.stringify(old))!;
    const [p] = state.patients;
    assert.equal(p.goal, 'But');
    assert.equal(p.measurements[0].waistCm, 92);
    assert.equal(p.notes[0].report, '## r');
    assert.equal(p.notes[0].status, 'VALIDATED');
    assert.equal(p.createdAt, '2026-08-22');
    assert.deepEqual(p.consents.map((c) => [c.kind, c.granted]), [['HEALTH_DATA', true], ['TELECONSULTATION', false], ['REMINDERS', false], ['DOCTOR_LETTER', false]]);
    assert.equal(state.appointments[0].start, '09:30');
    assert.equal(state.plans[0].slots[0].items[0].grams, 160);
    assert.equal(state.invoices[0].status, 'PENDING');
    assert.equal(state.invoices[0].patientName, 'Ana Ancien');
    assert.equal(state.invoices[1].patientName, 'Dossier effacé');
    assert.equal(nextInvoiceNumber(state.invoices, '2026-12-22'), 'FAC-2026-0144');
    assert.equal(state.tasks[0].title, 'À faire');
  });

  test('un modèle de plan perd son étiquette et garde une majuscule', () => {
    const [plan] = old.mealPlans;
    const state = migrateV5(JSON.stringify({ ...old, mealPlans: [{ ...plan, isTemplate: true, patientId: undefined, title: 'Modèle : méditerranéen' }] }))!;
    assert.equal(state.plans[0].title, 'Méditerranéen');
  });

  test('sans dossier, il n’y a rien à reprendre', () => {
    for (const raw of [null, '', 'null', '[]', '{"patients":[]}', '{"patients":"x"}']) assert.equal(migrateV5(raw), null);
  });

  test('des dossiers illisibles se signalent, au lieu de passer pour absents', () => {
    for (const raw of ['{', '{"patients":[null]}', '{"patients":[{"id":"p1"}],"mealPlans":[null]}']) assert.throws(() => migrateV5(raw), Error, raw);
  });
});
