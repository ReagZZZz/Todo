import { OPENING_HOURS, PRACTICE, TARIFFS } from '../../cabinet/practice.ts';
import { addDays, toClock, toMinutes, weekday } from './dates.ts';
import { TO_FILL } from './drafts.ts';
import { findFood } from './foods.ts';
import { nextInvoiceNumber } from './invoices.ts';
import type { Letter } from './letters.ts';
import { CONSENTS, fullName } from './patients.ts';
import { DEFAULT_TARGETS, newId } from './plans.ts';
import type { Appointment, Clock, ConsentKind, Day, Invoice, LabResult, LetterKind, LetterRule, Measurement, Note, Patient, PaymentMethod, Plan, Sheet, State, VisitKind } from './types.ts';

/** Tout ce qui modifie les dossiers. Chaque fonction rend un nouvel état et ne touche pas à l'ancien. */

const JOURNAL_LIMIT = 400;

/** Garde la trace des gestes sensibles : accords, effacements, copies, sauvegardes. */
export const log = (state: State, action: string, detail = ''): State => ({
  ...state,
  journal: [{ id: newId('trace'), at: Date.now(), action, detail }, ...state.journal].slice(0, JOURNAL_LIMIT),
});

const replace = <T extends { id: string }>(list: T[], id: string, change: (item: T) => T): T[] => list.map((item) => (item.id === id ? change(item) : item));
const upsert = <T extends { id: string }>(list: T[], item: T): T[] => (list.some(({ id }) => id === item.id) ? replace(list, item.id, () => item) : [...list, item]);
const without = <T extends { id: string }>(list: T[], id: string): T[] => list.filter((item) => item.id !== id);

// --- Dossiers ---------------------------------------------------------------------

export function newPatient(fields: Partial<Patient>, now: Day): Patient {
  const patient: Patient = {
    id: newId('patient'), firstName: '', lastName: '', birthDate: '', sex: '', email: '', phone: '', city: '', mode: 'IN_PERSON', goal: '', goals: [], history: '', medications: '',
    allergies: [], intolerances: [], preferences: [], labs: [], measurements: [], notes: [], targets: DEFAULT_TARGETS, createdAt: now,
    consents: (Object.keys(CONSENTS) as ConsentKind[]).map((kind) => ({ kind, granted: false, updatedAt: now })),
    ...fields,
  };
  for (const key of ['firstName', 'lastName', 'email', 'phone', 'city', 'goal'] as const) patient[key] = patient[key].trim();
  return patient;
}

export const addPatient = (state: State, patient: Patient): State => log({ ...state, patients: [...state.patients, patient] }, 'Dossier créé', fullName(patient));

export const updatePatient = (state: State, id: string, change: Partial<Patient> | ((patient: Patient) => Partial<Patient>)): State => ({
  ...state,
  patients: replace(state.patients, id, (patient) => ({ ...patient, ...(typeof change === 'function' ? change(patient) : change) })),
});

/** Une seule mesure par jour : une correction remplace la précédente. */
export const addMeasurement = (state: State, patientId: string, measurement: Omit<Measurement, 'id'>): State =>
  updatePatient(state, patientId, ({ measurements }) => ({
    measurements: [...measurements.filter(({ date }) => date !== measurement.date), { id: newId('mesure'), ...measurement }].sort((a, b) => a.date.localeCompare(b.date)),
  }));

export const removeMeasurement = (state: State, patientId: string, id: string): State => updatePatient(state, patientId, ({ measurements }) => ({ measurements: without(measurements, id) }));

export const addLab = (state: State, patientId: string, lab: Omit<LabResult, 'id'>): State =>
  updatePatient(state, patientId, ({ labs }) => ({ labs: [{ id: newId('analyse'), ...lab }, ...labs].sort((a, b) => b.date.localeCompare(a.date)) }));

export const removeLab = (state: State, patientId: string, id: string): State => updatePatient(state, patientId, ({ labs }) => ({ labs: without(labs, id) }));

export const updateNote = (state: State, patientId: string, noteId: string, change: Partial<Note>): State =>
  updatePatient(state, patientId, ({ notes }) => ({ notes: replace(notes, noteId, (note) => ({ ...note, ...change })) }));

/** Écrit la note du jour. Elle naît au premier mot et disparaît si on l'efface. */
export const writeNote = (state: State, patientId: string, date: Day, kind: VisitKind, text: string): State =>
  updatePatient(state, patientId, ({ notes }) => {
    const existing = notes.find((note) => note.date === date);
    if (!existing) return { notes: text.trim() ? [{ id: newId('note'), date, kind, text, status: 'NONE', visible: false }, ...notes] : notes };
    if (!text.trim() && !existing.report) return { notes: without(notes, existing.id) };
    return { notes: replace(notes, existing.id, (note) => ({ ...note, text })) };
  });

/** Un compte rendu modifié doit être relu : il redevient brouillon et sort du livret du patient. */
export const writeReport = (state: State, patientId: string, noteId: string, report: string): State =>
  updateNote(state, patientId, noteId, { report: report.trim() ? report : undefined, status: report.trim() ? 'DRAFT' : 'NONE', validatedAt: undefined, visible: false });

export const canValidate = (report: string | undefined): boolean => !!report?.trim() && !report.includes(TO_FILL);

export function validateReport(state: State, patientId: string, noteId: string, now: Day): State {
  const note = state.patients.find(({ id }) => id === patientId)?.notes.find(({ id }) => id === noteId);
  return canValidate(note?.report) ? updateNote(state, patientId, noteId, { status: 'VALIDATED', validatedAt: now }) : state;
}

export function setConsent(state: State, patientId: string, kind: ConsentKind, granted: boolean, now: Day): State {
  const patient = state.patients.find(({ id }) => id === patientId);
  if (!patient) return state;
  const consents = [...patient.consents.filter((consent) => consent.kind !== kind), { kind, granted, updatedAt: now }];
  return log(updatePatient(state, patientId, { consents }), granted ? 'Accord donné' : 'Accord retiré', `${fullName(patient)}, ${CONSENTS[kind].toLowerCase()}`);
}

/**
 * Efface un dossier et tout ce qui s'y rattache. Les notes d'honoraires restent : ce sont des
 * pièces comptables, à garder dix ans (article L. 123-22 du Code de commerce).
 */
export function erasePatient(state: State, id: string): State {
  const patient = state.patients.find((p) => p.id === id);
  if (!patient) return state;
  const name = fullName(patient);
  const other = ({ patientId }: { patientId?: string }) => patientId !== id;
  const visits = state.appointments.filter((a) => a.patientId === id).map((a) => a.id);
  const wellness = { ...state.wellness };
  delete wellness[id];
  const kept = state.invoices.filter((invoice) => invoice.patientId === id).length;
  return log(
    {
      ...state,
      patients: without(state.patients, id),
      appointments: state.appointments.filter(other),
      plans: state.plans.filter(other),
      sheets: state.sheets.filter(other),
      diary: state.diary.filter(other),
      chat: state.chat.filter(other),
      tasks: state.tasks.filter(other),
      lettersDone: state.lettersDone.filter(({ key }) => ![id, ...visits].some((mark) => key.includes(mark))),
      journal: state.journal.map((entry) => ({ ...entry, detail: entry.detail.replaceAll(name, 'dossier effacé') })),
      wellness,
    },
    'Dossier effacé',
    kept ? `${kept} note${kept > 1 ? 's' : ''} d’honoraires conservée${kept > 1 ? 's' : ''}` : ''
  );
}

/** La copie que le patient peut demander (articles 15 et 20 du RGPD) : lisible, et réutilisable par un logiciel. */
export function patientCopy(state: State, id: string, now: Day) {
  const patient = state.patients.find((p) => p.id === id)!;
  const own = ({ patientId }: { patientId?: string }) => patientId === id;
  const { id: _id, consents, ...file } = patient;
  return {
    cabinet: { nom: PRACTICE.fullName, adresse: `${PRACTICE.street}, ${PRACTICE.postalCode} ${PRACTICE.city}`, email: PRACTICE.email },
    copieDu: now,
    dossier: file,
    accords: consents.map(({ kind, granted, updatedAt }) => ({ objet: CONSENTS[kind], accord: granted, depuis: updatedAt })),
    rendezVous: state.appointments.filter(own).map(({ id: _, patientId: __, ...rest }) => rest),
    plans: state.plans.filter(own).map((plan) => ({
      titre: plan.title,
      description: plan.description,
      repas: plan.slots.map((slot) => ({ repas: slot.label, heure: slot.time, aliments: slot.items.map((item) => ({ aliment: findFood(item.foodId)?.name ?? item.foodId, grammes: item.grams })), conseil: slot.notes })),
    })),
    fiches: state.sheets.filter(own).map(({ title, summary, sections }) => ({ titre: title, resume: summary, rubriques: sections })),
    notesHonoraires: state.invoices.filter(own).map(({ id: _, patientId: __, ...rest }) => rest),
    carnet: state.diary.filter(own).map(({ id: _, patientId: __, ...rest }) => rest),
    eauEtSommeil: state.wellness[id],
    echanges: state.chat.filter(own).map(({ from, body, at }) => ({ de: from === 'patient' ? 'patient' : 'cabinet', texte: body, le: new Date(at).toISOString() })),
  };
}

// --- Rendez-vous --------------------------------------------------------------------

const LENGTH: Record<VisitKind, number> = { Bilan: TARIFFS.first.minutes, Suivi: TARIFFS.followUp.minutes, 'Couple ou famille': TARIFFS.first.minutes };
export const endOf = (start: Clock, kind: VisitKind): Clock => toClock(toMinutes(start) + LENGTH[kind]);

export const saveAppointment = (state: State, appointment: Appointment): State => ({ ...state, appointments: upsert(state.appointments, appointment) });
export const updateAppointment = (state: State, id: string, change: Partial<Appointment>): State => ({ ...state, appointments: replace(state.appointments, id, (a) => ({ ...a, ...change })) });
export const removeAppointment = (state: State, id: string): State => ({ ...state, appointments: without(state.appointments, id) });

/** Les rendez-vous déjà pris à cette heure-là. */
export const conflicts = (state: State, slot: { id?: string; date: Day; start: Clock; end: Clock }): Appointment[] =>
  state.appointments.filter((a) => a.id !== slot.id && a.date === slot.date && (a.status === 'CONFIRMED' || a.status === 'COMPLETED') && a.start < slot.end && slot.start < a.end);

/** Le premier créneau où ce rendez-vous tiendrait, aux heures d'ouverture et après l'heure qu'il est. */
export function firstFree(state: State, date: Day, kind: VisitKind, now: Day, minutes: number): Clock {
  const [opens, closes] = OPENING_HOURS[weekday(date)].open ?? [0, 0];
  const from = Math.max(opens * 60, date === now ? minutes : 0);
  for (let at = Math.ceil(from / 15) * 15; at + LENGTH[kind] <= closes * 60; at += 15) {
    const start = toClock(at);
    if (!conflicts(state, { date, start, end: endOf(start, kind) }).length) return start;
  }
  return '09:00';
}

// --- Plans et fiches -------------------------------------------------------------------

export const savePlan = (state: State, plan: Plan): State => ({ ...state, plans: upsert(state.plans, plan) });
export const removePlan = (state: State, id: string): State => ({ ...state, plans: without(state.plans, id) });
export const saveSheet = (state: State, sheet: Sheet): State => ({ ...state, sheets: upsert(state.sheets, sheet) });
export const removeSheet = (state: State, id: string): State => ({ ...state, sheets: without(state.sheets, id) });

// --- Notes d'honoraires ------------------------------------------------------------------

const PAYMENT_DAYS = 7;

export function issueInvoice(state: State, bill: { patientId: string; label: string; euros: number; method?: PaymentMethod }, now: Day): State {
  const patient = state.patients.find(({ id }) => id === bill.patientId);
  if (!patient) return state;
  const invoice: Invoice = {
    id: newId('honoraires'), number: nextInvoiceNumber(state.invoices, now), patientId: patient.id, patientName: fullName(patient), issuedAt: now, dueAt: addDays(now, PAYMENT_DAYS),
    label: bill.label.trim(), euros: bill.euros, status: bill.method ? 'PAID' : 'PENDING', method: bill.method, paidAt: bill.method ? now : undefined, reminders: 0,
  };
  return { ...state, invoices: [...state.invoices, invoice] };
}

export const payInvoice = (state: State, id: string, method: PaymentMethod, paidAt: Day): State => ({ ...state, invoices: replace(state.invoices, id, (i) => ({ ...i, status: 'PAID', method, paidAt })) });
export const unpayInvoice = (state: State, id: string): State => ({ ...state, invoices: replace(state.invoices, id, (i) => ({ ...i, status: 'PENDING', method: undefined, paidAt: undefined })) });

// --- Courriers, tâches, échanges -------------------------------------------------------------

export function markLetter(state: State, letter: Pick<Letter, 'key' | 'kind'>, now: Day): State {
  const done = { ...state, lettersDone: [...state.lettersDone, { key: letter.key, at: now }] };
  if (letter.kind !== 'impaye') return done;
  const invoiceId = letter.key.split(':')[1];
  return { ...done, invoices: replace(state.invoices, invoiceId, (i) => ({ ...i, reminders: i.reminders + 1 })) };
}

export const setLetterRule = (state: State, kind: LetterKind, change: Partial<LetterRule>): State => ({ ...state, letterRules: { ...state.letterRules, [kind]: { ...state.letterRules[kind], ...change } } });

export const addTask = (state: State, title: string, patientId?: string): State => (title.trim() ? { ...state, tasks: [...state.tasks, { id: newId('tache'), title: title.trim(), patientId, done: false }] } : state);
export const setTask = (state: State, id: string, done: boolean): State => ({ ...state, tasks: replace(state.tasks, id, (task) => ({ ...task, done })) });
export const removeTask = (state: State, id: string): State => ({ ...state, tasks: without(state.tasks, id) });

export const addExchange = (state: State, patientId: string, from: 'patient' | 'cabinet', body: string): State =>
  body.trim() ? { ...state, chat: [...state.chat, { id: newId('echange'), patientId, from, body: body.trim(), at: Date.now() }] } : state;
export const removeExchange = (state: State, id: string): State => ({ ...state, chat: without(state.chat, id) });
