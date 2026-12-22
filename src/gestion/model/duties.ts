import { toMinutes } from './dates.ts';
import { isOverdue } from './invoices.ts';
import type { Appointment, Day, Invoice, Note, Patient, State } from './types.ts';

export type Duty =
  | { kind: 'venue'; appointment: Appointment; patient: Patient }
  | { kind: 'relecture'; patient: Patient; note: Note }
  | { kind: 'impayé'; invoice: Invoice };

/** Ce que les dossiers laissent en suspens, sans que personne ait à le noter. */
export function duties(state: State, now: Day, minutes: number): Duty[] {
  const patients = new Map(state.patients.map((patient) => [patient.id, patient]));
  const past = state.appointments
    .filter((a) => a.status === 'CONFIRMED' && (a.date < now || (a.date === now && toMinutes(a.end) <= minutes)))
    .sort((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`));
  return [
    ...past.flatMap((appointment): Duty[] => {
      const patient = patients.get(appointment.patientId);
      return patient ? [{ kind: 'venue', appointment, patient }] : [];
    }),
    ...state.patients.flatMap((patient) => patient.notes.filter((note) => note.status === 'DRAFT').map((note): Duty => ({ kind: 'relecture', patient, note }))),
    ...state.invoices.filter((invoice) => isOverdue(invoice, now)).map((invoice): Duty => ({ kind: 'impayé', invoice })),
  ];
}
