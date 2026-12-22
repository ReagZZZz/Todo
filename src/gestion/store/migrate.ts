import { DEMO_PATIENTS } from '../model/demo.ts';
import { CONSENTS, fullName } from '../model/patients.ts';
import { emptyState } from '../model/state.ts';
import type { ConsentKind, Patient, State, VisitKind } from '../model/types.ts';

/** La première version de Diétia gardait tout en clair sous ce nom. */
export const V5_KEY = 'dietia_webapp_v5_state';

type Old = Record<string, any>;
const list = (value: unknown): Old[] => (Array.isArray(value) ? value : []);
const day = (value: unknown): string => String(value ?? '').slice(0, 10);
const visit = (type: string): VisitKind => (type === 'Bilan initial' ? 'Bilan' : type === 'Couple / Famille' ? 'Couple ou famille' : 'Suivi');

const OLD_CONSENTS: Partial<Record<ConsentKind, string>> = { HEALTH_DATA: 'HEALTH_DATA_HDS', TELECONSULTATION: 'TELECONSULTATION', REMINDERS: 'REMINDERS_SMS_EMAIL' };

function patientFrom(old: Old): Patient {
  const measurements = list(old.measurements).map((m) => ({
    id: m.id, date: day(m.date), weightKg: m.weightKg, heightCm: m.heightCm,
    fatPct: m.fatMassPct || undefined, leanKg: m.leanMassKg || undefined, waistCm: m.waistCm || undefined,
  }));
  const notes = list(old.notes).map((n) => ({
    id: n.id, date: day(n.date), kind: visit(n.type), text: n.rawNotes ?? '', report: n.structuredReport, status: n.aiDraftStatus ?? 'NONE',
    validatedAt: n.validatedAt ? day(n.validatedAt) : undefined, visible: !!n.sharedToPortal,
  }));
  const known = [...measurements.map((m) => m.date), ...notes.map((n) => n.date), ...list(old.consents).map((c) => day(c.updatedAt)), day(old.lastConsultationDate)].filter(Boolean);
  const createdAt = known.sort()[0] ?? '2026-12-20';
  return {
    id: old.id, firstName: old.firstName, lastName: old.lastName, birthDate: old.birthDate ?? '', sex: old.sex ?? '', email: old.email ?? '', phone: old.phone ?? '', city: old.city ?? '',
    mode: old.consultationMode ?? 'IN_PERSON', goal: old.primaryGoal ?? '', goals: old.secondaryGoals ?? [], history: old.medicalHistory ?? '', medications: old.medications ?? '',
    allergies: old.allergies ?? [], intolerances: old.intolerances ?? [], preferences: old.dietaryPreferences ?? [],
    labs: list(old.bioLabs).map((b) => ({ id: b.id, label: b.label, value: b.value, unit: b.unit, date: day(b.date), reference: b.refRange, status: b.status })),
    measurements, notes, targets: old.targets, createdAt,
    consents: (Object.keys(CONSENTS) as ConsentKind[]).map((kind) => {
      const match = list(old.consents).find((c) => c.type === OLD_CONSENTS[kind]);
      return { kind, granted: match?.granted === true, updatedAt: match ? day(match.updatedAt) : createdAt };
    }),
  };
}

/** Reprend les dossiers de l'ancienne version. Rend null s'il n'y en a pas, lève une erreur s'ils sont illisibles. */
export function migrateV5(raw: string | null): State | null {
  const old: Old | null = JSON.parse(raw || 'null');
  if (!old || list(old.patients).length === 0) return null;
  const patients = list(old.patients).map(patientFrom);
  const names = new Map(patients.map((p) => [p.id, fullName(p)]));
  const hours = old.practitioner?.messagingHours;
  const base = emptyState();
  return {
    ...base,
    demo: patients.some((p) => DEMO_PATIENTS.includes(p.id)),
    patients,
    appointments: list(old.appointments).map((a) => ({ id: a.id, patientId: a.patientId, date: day(a.date), start: a.startTime, end: a.endTime, channel: a.channel, type: visit(a.type), status: a.status, notes: a.notes })),
    plans: list(old.mealPlans).map((p) => ({
      id: p.id, title: p.title.replace(/^Modèle : (.)/, (_: string, first: string) => first.toUpperCase()), description: p.description ?? '', patientId: p.patientId, template: !!p.isTemplate, tags: p.tags ?? [], season: p.season ?? '', budget: p.budget ?? 'Modéré',
      visible: !!p.sharedToPortal, updatedAt: day(p.updatedAt), slots: list(p.slots).map((s) => ({ key: s.key, label: s.label, time: s.timeHint ?? '', items: s.items ?? [], notes: s.notes })),
    })) as State['plans'],
    sheets: list(old.sheets).map((s) => ({ id: s.id, title: s.title, category: s.category ?? '', patientId: s.patientId, summary: s.summary ?? '', sections: s.sections ?? [], visible: !!s.sharedToPortal, createdAt: day(s.createdAt) })),
    invoices: list(old.invoices).map((i) => ({
      id: i.id, number: i.invoiceNumber, patientId: i.patientId, patientName: names.get(i.patientId) ?? 'Dossier effacé', issuedAt: day(i.issuedAt), dueAt: day(i.dueAt), label: i.serviceLabel, euros: i.amountEur,
      status: i.status === 'PAID' ? 'PAID' : 'PENDING', method: i.paymentMethod, paidAt: i.paidAt ? day(i.paidAt) : undefined, reminders: i.reminderCount ?? 0,
    })),
    diary: list(old.diaryEntries).map((d) => ({ id: d.id, patientId: d.patientId, date: day(d.date), time: d.time, slot: d.slot, text: d.description, satiety: d.satiety })),
    tasks: list(old.tasks).map((t) => ({ id: t.id, title: t.title, patientId: t.patientId, done: !!t.done })),
    replyHours: hours ? { days: hours.days, start: hours.start, end: hours.end } : base.replyHours,
    journal: [{ id: 'reprise', at: Date.now(), action: 'Dossiers repris de l’ancienne version, puis chiffrés', detail: `${patients.length} dossiers` }],
  };
}
