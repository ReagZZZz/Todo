import { useState } from 'react';
import { Icon } from '../../ui/Icon.tsx';
import * as actions from '../model/actions.ts';
import { addDays, capital, count, fromDay, longDate, weekStart } from '../model/dates.ts';
import { fullName } from '../model/patients.ts';
import { shownDays } from '../model/timeline.ts';
import type { AppointmentStatus, Day } from '../model/types.ts';
import { useClock, useDesk, useRecords } from '../app/desk.tsx';
import { Visit } from '../ui/Visit.tsx';

/** « Semaine du 21 au 26 décembre », ou du 28 décembre au 2 janvier. */
function weekTitle(days: Day[]): string {
  const [from, to] = [fromDay(days[0]), fromDay(days.at(-1)!)];
  const month = (date: Date) => date.toLocaleDateString('fr-FR', { month: 'long' });
  const day = (date: Date) => (date.getDate() === 1 ? '1er' : String(date.getDate()));
  return `Semaine du ${day(from)}${from.getMonth() === to.getMonth() ? '' : ` ${month(from)}`} au ${day(to)} ${month(to)}`;
}

export function AgendaView() {
  const state = useRecords();
  const { day } = useClock();
  const { act, open } = useDesk();
  const [monday, setMonday] = useState(weekStart(day));
  const patients = new Map(state.patients.map((patient) => [patient.id, patient]));
  const days = shownDays(monday, state.appointments);
  const visits = state.appointments.filter((visit) => days.includes(visit.date)).sort((a, b) => a.start.localeCompare(b.start));
  const expected = visits.filter((visit) => visit.status === 'CONFIRMED' || visit.status === 'COMPLETED').length;
  const mark = (id: string, status: AppointmentStatus, message: string) => act((s) => actions.updateAppointment(s, id, { status }), message);

  return (
    <>
      <div className="tete">
        <div>
          <h1>Agenda & Téléconsultations</h1>
          <p className="sous-titre">Créneaux au cabinet et en visio, suivi des absences</p>
        </div>
        <button type="button" className="bouton" onClick={() => open({ kind: 'rendez-vous', date: days.includes(day) ? day : monday })}>
          <Icon name="plus" /> Nouveau rendez-vous
        </button>
      </div>

      <div className="semaine">
        <button type="button" className="bouton secondaire carre" aria-label="Semaine précédente" title="Semaine précédente" onClick={() => setMonday(addDays(monday, -7))}>
          <Icon name="avant" />
        </button>
        <button type="button" className="bouton secondaire carre" aria-label="Semaine suivante" title="Semaine suivante" onClick={() => setMonday(addDays(monday, 7))}>
          <Icon name="apres" />
        </button>
        <p aria-live="polite">
          <strong>{weekTitle(days)}</strong> <span className="discret">{expected ? capital(count(expected, 'rendez-vous', 'rendez-vous')) : 'Rien de prévu'}</span>
        </p>
        {monday !== weekStart(day) && (
          <button type="button" className="bouton secondaire" onClick={() => setMonday(weekStart(day))}>
            Cette semaine
          </button>
        )}
      </div>

      <div className="pile">
        {days.map((date) => {
          const list = visits.filter((visit) => visit.date === date);
          return (
            <section key={date} className="carte jour" data-vide={!list.length || undefined}>
              <div className="jour-tete">
                <h2>
                  <Icon name="agenda" /> {capital(longDate(date))}
                </h2>
                {date === day && <span className="puce pleine">Aujourd’hui</span>}
                {!list.length && <span className="discret">Rien de prévu</span>}
                <button type="button" className="bouton secondaire petit" aria-label={`Ajouter un rendez-vous ${longDate(date)}`} onClick={() => open({ kind: 'rendez-vous', date })}>
                  <Icon name="plus" /> <span>Ajouter</span>
                </button>
              </div>
              {list.length > 0 && (
                <ul className="seances larges">
                  {list.map((visit) => {
                    const patient = patients.get(visit.patientId);
                    const name = patient ? fullName(patient) : 'ce patient';
                    return (
                      <Visit key={visit.id} appointment={visit} patient={patient} withStatus>
                        {visit.status === 'CONFIRMED' && (
                          <>
                            <button type="button" className="bouton secondaire petit vert" onClick={() => mark(visit.id, 'COMPLETED', `Séance de ${name} terminée.`)}>
                              <Icon name="fait" /> Réalisé
                            </button>
                            <button type="button" className="bouton secondaire petit rouge" onClick={() => mark(visit.id, 'NO_SHOW', `Absence notée pour ${name}.`)}>
                              <Icon name="absent" /> Absent
                            </button>
                            <button type="button" className="bouton secondaire petit" onClick={() => mark(visit.id, 'CANCELLED', `Rendez-vous de ${name} annulé.`)}>
                              <Icon name="annuler" /> Annuler
                            </button>
                          </>
                        )}
                      </Visit>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}
