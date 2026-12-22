import { useState } from 'react';
import * as actions from '../model/actions.ts';
import { capital, count, hour, longDate, moment, since } from '../model/dates.ts';
import { type Duty, duties } from '../model/duties.ts';
import { pendingLetters } from '../model/letters.ts';
import { euros } from '../model/numbers.ts';
import { followUp, fullName, lastVisit } from '../model/patients.ts';
import { bounds, daySummary } from '../model/timeline.ts';
import { useClock, useDesk, useRecords } from '../app/desk.tsx';
import { Column, Hours } from '../ui/Timeline.tsx';

export function DayView() {
  const state = useRecords();
  const { day, minutes } = useClock();
  const { open, messages } = useDesk();
  const patients = new Map(state.patients.map((patient) => [patient.id, patient]));
  const today = state.appointments.filter((visit) => visit.date === day && visit.status !== 'CANCELLED').sort((a, b) => a.start.localeCompare(b.start));
  const shown = bounds(today);
  const silent = state.patients.filter((patient) => followUp(patient, state.appointments, day) === 'relancer');
  const unread = messages?.filter((message) => !message.read) ?? [];

  return (
    <>
      <div className="tete">
        <div>
          <h1 className="grand">{capital(longDate(day))}</h1>
          <p className="phrase">{daySummary(today, minutes)}</p>
        </div>
        <button type="button" className="bouton" onClick={() => open({ kind: 'rendez-vous', date: day })}>
          Nouveau rendez-vous
        </button>
      </div>

      <div className="journee">
        <section aria-label="Rendez-vous du jour" className="fil">
          <Hours shown={shown} />
          <Column day={day} shown={shown} appointments={today} patients={patients} detailed />
        </section>

        <div className="journee-cote">
          <Duties list={duties(state, day, minutes)} letters={pendingLetters(state, day).length} />

          {unread.length > 0 && (
            <section>
              <h2>Messages du site</h2>
              <ul className="lignes">
                {unread.slice(0, 4).map((message) => (
                  <li key={message.id}>
                    <a href="#messages">{message.name}</a>
                    <span className="discret">{moment(message.receivedAt)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {silent.length > 0 && (
            <section>
              <h2>Sans nouvelles</h2>
              <ul className="lignes">
                {silent.slice(0, 6).map((patient) => {
                  const seen = lastVisit(patient, state.appointments);
                  return (
                    <li key={patient.id}>
                      <a href={`#patient/${patient.id}`}>{fullName(patient)}</a>
                      <span className="discret">{seen ? since(seen, day) : 'jamais venu'}</span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
      </div>
    </>
  );
}

function Duties({ list, letters }: { list: Duty[]; letters: number }) {
  const state = useRecords();
  const { act } = useDesk();
  const [title, setTitle] = useState('');
  return (
    <section>
      <h2>À faire</h2>
      <ul className="lignes">
        {list.slice(0, 8).map((duty) => (
          <DutyLine key={duty.kind === 'venue' ? duty.appointment.id : duty.kind === 'relecture' ? duty.note.id : duty.invoice.id} duty={duty} />
        ))}
        {letters > 0 && (
          <li>
            <a href="#relances">{capital(count(letters, 'courrier'))} à écrire</a>
          </li>
        )}
        {state.tasks.map((task) => (
          <li key={task.id} data-fait={task.done || undefined}>
            <label className="tache">
              <input type="checkbox" checked={task.done} onChange={(event) => act((s) => actions.setTask(s, task.id, event.target.checked))} />
              <span>{task.title}</span>
            </label>
            {task.done && (
              <button type="button" className="lien discret" onClick={() => act((s) => actions.removeTask(s, task.id), 'Tâche retirée.')}>
                Retirer
              </button>
            )}
          </li>
        ))}
      </ul>
      <form
        className="ajout"
        onSubmit={(event) => {
          event.preventDefault();
          act((s) => actions.addTask(s, title));
          setTitle('');
        }}
      >
        <label className="lecteur" htmlFor="nouvelle-tache">
          Ajouter une tâche
        </label>
        <input id="nouvelle-tache" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Ajouter une tâche" maxLength={140} />
        <button type="submit" className="lien" disabled={!title.trim()}>
          Ajouter
        </button>
      </form>
    </section>
  );
}

function DutyLine({ duty }: { duty: Duty }) {
  const { act, open } = useDesk();
  const { day } = useClock();
  if (duty.kind === 'relecture') {
    return (
      <li>
        <a href={`#patient/${duty.patient.id}/suivi`}>Relire le compte rendu de {fullName(duty.patient)}</a>
      </li>
    );
  }
  if (duty.kind === 'impayé') {
    return (
      <li>
        <a href="#relances">Relancer {duty.invoice.patientName}</a>
        <span className="discret">{euros(duty.invoice.euros)}, {since(duty.invoice.dueAt, day)}</span>
      </li>
    );
  }
  const { appointment, patient } = duty;
  return (
    <li>
      <span>
        <a href={`#patient/${patient.id}`}>{fullName(patient)}</a>, {appointment.date === day ? '' : `${since(appointment.date, day)}, `}
        {hour(appointment.start)} : la séance a eu lieu ?
      </span>
      <span className="reponses">
        <button
          type="button"
          className="lien"
          onClick={() => {
            act((s) => actions.updateAppointment(s, appointment.id, { status: 'COMPLETED' }));
            open({ kind: 'honoraires', patientId: patient.id, type: appointment.type });
          }}
        >
          Oui
        </button>
        <button type="button" className="lien" onClick={() => act((s) => actions.updateAppointment(s, appointment.id, { status: 'NO_SHOW' }), `Absence notée pour ${fullName(patient)}.`)}>
          Non
        </button>
      </span>
    </li>
  );
}
