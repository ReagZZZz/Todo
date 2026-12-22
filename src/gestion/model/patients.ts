import { daysBetween, fromDay, toMinutes } from './dates.ts';
import type { Appointment, ConsentKind, Day, Patient } from './types.ts';

export const SILENCE_DAYS = 30;

export const CONSENTS: Record<ConsentKind, string> = {
  HEALTH_DATA: 'Tenue du dossier de suivi',
  TELECONSULTATION: 'Consultation en visio',
  REMINDERS: 'Rappels par e-mail ou SMS',
  DOCTOR_LETTER: 'Courrier au médecin traitant',
};

export const fullName = (patient: Pick<Patient, 'firstName' | 'lastName'>): string => `${patient.firstName} ${patient.lastName}`.trim();

export function ageAt(birthDate: Day | '', now: Day): number | null {
  if (!birthDate) return null;
  const [from, to] = [fromDay(birthDate), fromDay(now)];
  const before = to.getMonth() < from.getMonth() || (to.getMonth() === from.getMonth() && to.getDate() < from.getDate());
  return to.getFullYear() - from.getFullYear() - (before ? 1 : 0);
}

export const bmi = (weightKg: number, heightCm: number): number | null => (heightCm > 0 ? Math.round((weightKg / (heightCm / 100) ** 2) * 10) / 10 : null);

export const hasConsent = (patient: Patient, kind: ConsentKind): boolean => patient.consents.some((consent) => consent.kind === kind && consent.granted);

export const latest = (patient: Patient) => patient.measurements.at(-1);

export function lastVisit(patient: Patient, appointments: Appointment[]): Day | null {
  const days = [
    ...appointments.filter((a) => a.patientId === patient.id && a.status === 'COMPLETED').map((a) => a.date),
    ...patient.measurements.map((m) => m.date),
    ...patient.notes.filter((note) => note.text.trim() || note.report).map((note) => note.date),
  ];
  return days.length ? days.reduce((a, b) => (a > b ? a : b)) : null;
}

/** `minutes` : l'heure qu'il est. Sans elle, un rendez-vous du jour compte jusqu'au soir. */
export const nextVisit = (patient: Patient, appointments: Appointment[], now: Day, minutes = 0): Appointment | undefined =>
  appointments
    .filter((a) => a.patientId === patient.id && a.status === 'CONFIRMED' && (a.date > now || (a.date === now && toMinutes(a.end) > minutes)))
    .sort((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`))[0];

export type FollowUp = 'nouveau' | 'suivi' | 'relancer';

/** À relancer : plus de trente jours sans se voir, et rien de prévu. */
export function followUp(patient: Patient, appointments: Appointment[], now: Day): FollowUp {
  const seen = lastVisit(patient, appointments);
  const planned = nextVisit(patient, appointments, now);
  if (!planned && daysBetween(seen ?? patient.createdAt, now) > SILENCE_DAYS) return 'relancer';
  return daysBetween(patient.createdAt, now) <= SILENCE_DAYS ? 'nouveau' : 'suivi';
}
