import { type ReactNode, useState } from 'react';
import { PRACTICE } from '../../cabinet/practice.ts';
import { Icon, type IconName } from '../../ui/Icon.tsx';
import * as actions from '../model/actions.ts';
import { capital, fullDate, hour, longDate, moment, since } from '../model/dates.ts';
import { type Duty, duties } from '../model/duties.ts';
import { received, sum } from '../model/invoices.ts';
import { pendingLetters } from '../model/letters.ts';
import { euros } from '../model/numbers.ts';
import { followUp, fullName, lastVisit, SILENCE_DAYS } from '../model/patients.ts';
import { daySummary } from '../model/timeline.ts';
import type { Appointment, Patient } from '../model/types.ts';
import { useClock, useDesk, useRecords } from '../app/desk.tsx';
import { CardHead, Chip } from '../ui/pieces.tsx';
import { Visit } from '../ui/Visit.tsx';

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n > 1 ? many : one}`;

export function DayView() {
  const state = useRecords();
  const { day, minutes } = useClock();
  const { open, messages } = useDesk();
  const patients = new Map(state.patients.map((patient) => [patient.id, patient]));
  const visits = state.appointments.filter((visit) => visit.date === day && visit.status !== 'CANCELLED').sort((a, b) => a.start.localeCompare(b.start));
  const video = visits.filter((visit) => visit.channel === 'VIDEO').length;
  const stages = state.patients.map((patient) => followUp(patient, state.appointments, day));
  const silent = state.patients.filter((_, i) => stages[i] === 'relancer');
  const newcomers = stages.filter((stage) => stage === 'nouveau').length;
  const waiting = duties(state, day, minutes);
  const letters = pendingLetters(state, day).length;
  const left = waiting.length + (letters ? 1 : 0) + state.tasks.filter((task) => !task.done).length;
  const pending = sum(state.invoices.filter((invoice) => invoice.status === 'PENDING'));
  const unread = messages?.filter((message) => !message.read) ?? [];

  return (
    <>
      <div className="tete accueil">
        <div>
          <p className="surtitre">
            {fullDateWithDay(day)} · Cabinet {PRACTICE.area}
          </p>
          <h1>Bonjour {PRACTICE.firstName}, voici votre journée</h1>
        </div>
        <div className="tete-gestes">
          <a className="bouton secondaire" href="#plans">
            Éditeur Ciqual
          </a>
          <button type="button" className="bouton" onClick={() => open({ kind: 'redaction' })}>
            <Icon name="rediger" /> Rédiger un compte rendu
          </button>
        </div>
      </div>

      <dl className="chiffres">
        <Figure label="Consultations du jour" icon="agenda" value={visits.length}>
          {visits.length ? `${visits.length - video} cabinet · ${video} visio` : 'Rien de prévu'}
        </Figure>
        <Figure label="File active patients" icon="patients" value={state.patients.length}>
          <Icon name="tendance" /> {newcomers ? plural(newcomers, 'nouveau dossier', 'nouveaux dossiers') : 'Pas de nouveau dossier'}
        </Figure>
        <Figure label="Honoraires encaissés" icon="facture" value={euros(received(state.invoices, day))}>
          en {day.slice(0, 4)} · {euros(pending)} en attente
        </Figure>
        <Figure label={`Alertes suivi (> ${SILENCE_DAYS} j)`} icon="alerte" value={silent.length} alert>
          {left ? plural(left, 'tâche en attente', 'tâches en attente') : 'Aucune tâche en attente'}
        </Figure>
      </dl>

      <div className="colonnes">
        <section className="carte">
          <CardHead title="Rendez-vous du jour" about={daySummary(visits, minutes)}>
            <a className="voir" href="#agenda">
              Voir l’agenda <Icon name="droite" />
            </a>
            <button type="button" className="bouton secondaire petit" onClick={() => open({ kind: 'rendez-vous', date: day })}>
              <Icon name="plus" /> Rendez-vous
            </button>
          </CardHead>
          {visits.length > 0 && (
            <ul className="seances">
              {visits.map((visit) => (
                <Visit key={visit.id} appointment={visit} patient={patients.get(visit.patientId)}>
                  <VisitActions visit={visit} patient={patients.get(visit.patientId)} />
                </Visit>
              ))}
            </ul>
          )}
        </section>

        <div className="pile">
          <Tasks list={waiting} letters={letters} left={left} />

          {silent.length > 0 && (
            <section className="carte terre">
              <CardHead title={`Alertes de suivi (> ${SILENCE_DAYS} jours)`} icon="alerte" about="Patients sans consultation récente : une relance bienveillante favorise la continuité du suivi." />
              <ul className="encarts">
                {silent.slice(0, 6).map((patient) => {
                  const seen = lastVisit(patient, state.appointments);
                  return (
                    <li key={patient.id} className="encart terre">
                      <p>
                        <strong>{fullName(patient)}</strong>
                        <span className="alerte-douce">{seen ? `Dernier suivi ${since(seen, day)}` : 'Aucune visite'}</span>
                      </p>
                      <a className="bouton secondaire petit" href={`#patient/${patient.id}`} aria-label={`Dossier de ${fullName(patient)}`}>
                        Dossier
                      </a>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {unread.length > 0 && (
            <section className="carte">
              <CardHead title="Messages du site" icon="message">
                <a className="voir" href="#messages">
                  Lire <Icon name="droite" />
                </a>
              </CardHead>
              <ul className="taches">
                {unread.slice(0, 4).map((message) => (
                  <li key={message.id}>
                    <Icon name="courriel" />
                    <p>
                      <a href="#messages">{message.name}</a>
                      <small>
                        <Icon name="horloge" /> {moment(message.receivedAt)}
                      </small>
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </>
  );
}

/** « Mardi 22 décembre 2026 » */
const fullDateWithDay = (day: string) => `${capital(longDate(day))} ${day.slice(0, 4)}`;

function Figure({ label, icon, value, alert, children }: { label: string; icon: IconName; value: ReactNode; alert?: boolean; children: ReactNode }) {
  return (
    <div className="carte chiffre" data-alerte={alert || undefined}>
      <dt>
        {label}
        <span className="carre-icone">
          <Icon name={icon} />
        </span>
      </dt>
      <dd>
        <strong>{value}</strong>
        <span>{children}</span>
      </dd>
    </div>
  );
}

function VisitActions({ visit, patient }: { visit: Appointment; patient?: Patient }) {
  const { invoices } = useRecords();
  const { act, open } = useDesk();
  if (!patient) return null;
  const billed = invoices.some((invoice) => invoice.patientId === patient.id && invoice.issuedAt === visit.date);
  return (
    <>
      {visit.status === 'CONFIRMED' && (
        <button type="button" className="bouton secondaire petit" onClick={() => act((s) => actions.updateAppointment(s, visit.id, { status: 'COMPLETED' }), `Séance de ${fullName(patient)} terminée.`)}>
          Terminer
        </button>
      )}
      {visit.status === 'COMPLETED' && (
        <span className="seance-fait">
          <Icon name="venu" /> Réalisé
        </span>
      )}
      {visit.status === 'NO_SHOW' && <Chip tone="rouge">Absence</Chip>}
      {visit.status === 'COMPLETED' && !billed && (
        <button type="button" className="bouton secondaire petit" onClick={() => open({ kind: 'honoraires', patientId: patient.id, type: visit.type })}>
          Facturer
        </button>
      )}
      <a className="bouton petit" href={`#patient/${patient.id}/suivi`}>
        Ouvrir dossier
      </a>
    </>
  );
}

function Tasks({ list, letters, left }: { list: Duty[]; letters: number; left: number }) {
  const state = useRecords();
  const { act } = useDesk();
  const [title, setTitle] = useState('');
  return (
    <section className="carte">
      <CardHead title="Tâches en attente">
        <Chip tone="sable">{left ? plural(left, 'restante') : 'À jour'}</Chip>
      </CardHead>
      <ul className="taches">
        {list.slice(0, 8).map((duty) => (
          <DutyLine key={duty.kind === 'venue' ? duty.appointment.id : duty.kind === 'relecture' ? duty.note.id : duty.invoice.id} duty={duty} />
        ))}
        {letters > 0 && (
          <li>
            <Icon name="courriers" />
            <p>
              <a href="#relances">{plural(letters, 'courrier')} à relire et à envoyer</a>
              <small>
                <Icon name="horloge" /> Aujourd’hui
              </small>
            </p>
          </li>
        )}
        {state.tasks.map((task) => (
          <li key={task.id} data-fait={task.done || undefined}>
            <label>
              <input type="checkbox" className="rond" checked={task.done} onChange={(event) => act((s) => actions.setTask(s, task.id, event.target.checked))} />
              <span>{task.title}</span>
            </label>
            {task.done && (
              <button type="button" className="geste" aria-label={`Retirer la tâche « ${task.title} »`} title="Retirer" onClick={() => act((s) => actions.removeTask(s, task.id), 'Tâche retirée.')}>
                <Icon name="corbeille" />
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
        <div className="champ">
          <label className="lecteur" htmlFor="nouvelle-tache">
            Ajouter une tâche
          </label>
          <input id="nouvelle-tache" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Ajouter une tâche" maxLength={140} />
        </div>
        <button type="submit" className="bouton secondaire carre" aria-label="Ajouter" title="Ajouter" disabled={!title.trim()}>
          <Icon name="plus" />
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
        <Icon name="rediger" />
        <p>
          <a href={`#patient/${duty.patient.id}/suivi`}>Relire et valider le compte rendu de {fullName(duty.patient)}</a>
          <small>
            <Icon name="horloge" /> Séance du {fullDate(duty.note.date)}
          </small>
        </p>
      </li>
    );
  }
  if (duty.kind === 'impayé') {
    const { invoice } = duty;
    return (
      <li>
        <Icon name="facture" />
        <p>
          <a href="#relances">
            Relancer la note {invoice.number} ({invoice.patientName}, {euros(invoice.euros)})
          </a>
          <small>
            <Icon name="horloge" /> Échue {since(invoice.dueAt, day)}
          </small>
        </p>
      </li>
    );
  }
  const { appointment, patient } = duty;
  return (
    <li>
      <Icon name="agenda" />
      <div>
        <p>
          <a href={`#patient/${patient.id}/suivi`}>{fullName(patient)}</a> : la séance a-t-elle eu lieu ?
          <small>
            <Icon name="horloge" /> {capital(since(appointment.date, day))}, {hour(appointment.start)}
          </small>
        </p>
        <p className="reponses">
          <button
            type="button"
            className="bouton secondaire petit"
            aria-label={`Oui, la séance de ${fullName(patient)} a eu lieu`}
            onClick={() => {
              act((s) => actions.updateAppointment(s, appointment.id, { status: 'COMPLETED' }));
              open({ kind: 'honoraires', patientId: patient.id, type: appointment.type });
            }}
          >
            Oui
          </button>
          <button type="button" className="bouton secondaire petit" aria-label={`Non, noter l’absence de ${fullName(patient)}`} onClick={() => act((s) => actions.updateAppointment(s, appointment.id, { status: 'NO_SHOW' }), `Absence notée pour ${fullName(patient)}.`)}>
            Non
          </button>
        </p>
      </div>
    </li>
  );
}
