import { useState } from 'react';
import { Icon } from '../../ui/Icon.tsx';
import * as actions from '../model/actions.ts';
import { hour, longDate, toClock, toMinutes } from '../model/dates.ts';
import { fullName, hasConsent, lastVisit } from '../model/patients.ts';
import { newId } from '../model/plans.ts';
import type { Appointment, AppointmentStatus, VisitKind } from '../model/types.ts';
import { type Panel, useClock, useDesk, useRecords } from '../app/desk.tsx';
import { Choice, Dialog, Field, Sure } from '../ui/pieces.tsx';
import { STATUS } from '../ui/Visit.tsx';

type Props = Extract<Panel, { kind: 'rendez-vous' }> & { onClose: () => void };

const KINDS: VisitKind[] = ['Bilan', 'Suivi', 'Couple ou famille'];

export function AppointmentPanel({ appointment, onClose, ...wanted }: Props) {
  const state = useRecords();
  const { act, open } = useDesk();
  const { day, minutes } = useClock();
  const people = [...state.patients].sort((a, b) => a.lastName.localeCompare(b.lastName, 'fr'));
  const guess = (id: string): VisitKind => {
    const patient = state.patients.find((p) => p.id === id);
    return patient && !lastVisit(patient, state.appointments) ? 'Bilan' : 'Suivi';
  };

  const [draft, setDraft] = useState<Appointment>(() => {
    if (appointment) return appointment;
    const patientId = wanted.patientId ?? '';
    const type = wanted.type ?? guess(patientId);
    const date = wanted.date ?? day;
    const start = wanted.start ?? actions.firstFree(state, date, type, day, minutes);
    const patient = state.patients.find((p) => p.id === patientId);
    return { id: newId('rdv'), patientId, date, start, end: actions.endOf(start, type), channel: wanted.channel ?? (patient?.mode === 'VIDEO' ? 'VIDEO' : 'IN_PERSON'), type, status: 'CONFIRMED', notes: '' };
  });
  const set = (change: Partial<Appointment>) => setDraft((old) => ({ ...old, ...change }));

  const patient = state.patients.find((p) => p.id === draft.patientId);
  const clash = draft.status === 'CONFIRMED' && draft.start < draft.end ? actions.conflicts(state, draft) : [];
  const nameOf = (id: string) => state.patients.map((p) => (p.id === id ? fullName(p) : '')).join('') || 'un dossier effacé';

  if (!people.length) {
    return (
      <Dialog title="Nouveau rendez-vous" icon="agenda" onClose={onClose}>
        <p>Créez d’abord un dossier patient.</p>
        <button type="button" className="bouton" onClick={() => open({ kind: 'patient' })}>
          Créer un dossier
        </button>
      </Dialog>
    );
  }

  return (
    <Dialog title={appointment ? 'Modifier le rendez-vous' : 'Nouveau rendez-vous'} icon="agenda" onClose={onClose}>
      <form
        className="grille-champs"
        onSubmit={(event) => {
          event.preventDefault();
          act((s) => actions.saveAppointment(s, { ...draft, notes: draft.notes?.trim() }), appointment ? 'Rendez-vous modifié.' : `Rendez-vous ajouté ${longDate(draft.date)} à ${hour(draft.start)}.`);
          onClose();
        }}
      >
        <Field label="Patient" className="large">
          {(id) => (
            <select
              id={id}
              required
              value={draft.patientId}
              onChange={(event) => {
                const type = appointment ? draft.type : guess(event.target.value);
                const mode = state.patients.find((p) => p.id === event.target.value)?.mode;
                set({ patientId: event.target.value, type, end: actions.endOf(draft.start, type), channel: mode === 'VIDEO' ? 'VIDEO' : 'IN_PERSON' });
              }}
            >
              <option value="">Choisir un dossier</option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {fullName(p)}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Jour">{(id) => <input id={id} type="date" required value={draft.date} onChange={(event) => set({ date: event.target.value })} />}</Field>
        <div className="deux">
          <Field label="De">
            {(id) => <input id={id} type="time" required step={300} value={draft.start} onChange={(event) => event.target.value && set({ start: event.target.value, end: actions.endOf(event.target.value, draft.type) })} />}
          </Field>
          <Field label="À">{(id) => <input id={id} type="time" required step={300} min={toClock(toMinutes(draft.start) + 5)} value={draft.end} onChange={(event) => set({ end: event.target.value })} />}</Field>
        </div>
        <Choice legend="Type de rendez-vous" options={KINDS.map((kind) => [kind, kind] as const)} value={draft.type} onChange={(type) => set({ type, end: actions.endOf(draft.start, type) })} />
        <Choice legend="Lieu" options={[['IN_PERSON', 'Au cabinet'], ['VIDEO', 'En visio']] as const} value={draft.channel} onChange={(channel) => set({ channel })} />
        {appointment && (
          <Choice legend="État" options={Object.entries(STATUS) as [AppointmentStatus, string][]} value={draft.status} onChange={(status) => set({ status })} />
        )}
        <Field label="Note" optional className="large">
          {(id) => <input id={id} value={draft.notes ?? ''} maxLength={200} onChange={(event) => set({ notes: event.target.value })} />}
        </Field>

        {clash.length > 0 && (
          <p className="note-ambre large" role="status">
            Ce créneau est déjà occupé : {clash.map((other) => `${nameOf(other.patientId)} de ${hour(other.start)} à ${hour(other.end)}`).join(' et ')}.
          </p>
        )}
        {draft.channel === 'VIDEO' && patient && !hasConsent(patient, 'TELECONSULTATION') && (
          <p className="note-ambre large">{patient.firstName} n’a pas encore donné son consentement pour la visio.</p>
        )}

        <div className="actions large">
          <button type="submit" className="bouton">
            <Icon name={appointment ? 'fait' : 'plus'} /> {appointment ? 'Enregistrer' : 'Ajouter le rendez-vous'}
          </button>
          {appointment && patient && (
            <a className="bouton secondaire" href={`#patient/${patient.id}`} onClick={onClose}>
              Ouvrir le dossier
            </a>
          )}
          {appointment && patient && draft.status === 'COMPLETED' && (
            <button
              type="button"
              className="bouton secondaire"
              onClick={() => {
                act((s) => actions.saveAppointment(s, draft));
                open({ kind: 'honoraires', patientId: patient.id, type: draft.type });
              }}
            >
              Émettre la note d’honoraires
            </button>
          )}
          {appointment && (
            <Sure
              label={
                <>
                  <Icon name="corbeille" /> Supprimer
                </>
              }
              sure="Oui, supprimer"
              className="lien effacer"
              onSure={() => {
                act((s) => actions.removeAppointment(s, appointment.id), 'Rendez-vous supprimé.');
                onClose();
              }}
            />
          )}
        </div>
      </form>
    </Dialog>
  );
}
