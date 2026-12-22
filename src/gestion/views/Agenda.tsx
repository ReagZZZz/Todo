import { useState } from 'react';
import { OPENING_HOURS } from '../../cabinet/practice.ts';
import { addDays, capital, count, fromDay, hour, longDate, weekStart } from '../model/dates.ts';
import { fullName } from '../model/patients.ts';
import { bounds, shownDays } from '../model/timeline.ts';
import type { Day } from '../model/types.ts';
import { useClock, useDesk, useRecords } from '../app/desk.tsx';
import { Column, Hours, placeOf, STATUS } from '../ui/Timeline.tsx';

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
  const { open } = useDesk();
  const [monday, setMonday] = useState(weekStart(day));
  const patients = new Map(state.patients.map((patient) => [patient.id, patient]));
  const days = shownDays(monday, state.appointments);
  const visits = state.appointments.filter((visit) => days.includes(visit.date));
  const shown = bounds(visits);
  const expected = visits.filter((visit) => visit.status === 'CONFIRMED' || visit.status === 'COMPLETED').length;

  return (
    <>
      <div className="tete">
        <div>
          <h1>{weekTitle(days)}</h1>
          <p className="phrase petite">{expected ? `${capital(count(expected, 'rendez-vous', 'rendez-vous'))}.` : 'Rien de prévu.'}</p>
        </div>
        <div className="tete-actions">
          <div className="semaines">
            <button type="button" onClick={() => setMonday(addDays(monday, -7))}>
              Précédente
            </button>
            <button type="button" aria-pressed={monday === weekStart(day)} onClick={() => setMonday(weekStart(day))}>
              Cette semaine
            </button>
            <button type="button" onClick={() => setMonday(addDays(monday, 7))}>
              Suivante
            </button>
          </div>
          <button type="button" className="bouton" onClick={() => open({ kind: 'rendez-vous', date: days.includes(day) ? day : monday })}>
            Nouveau rendez-vous
          </button>
        </div>
      </div>

      <div className="agenda">
        <Hours shown={shown} />
        {days.map((date, i) => {
          const list = visits.filter((visit) => visit.date === date).sort((a, b) => a.start.localeCompare(b.start));
          return (
            <section key={date} className="agenda-jour" data-aujourdhui={date === day || undefined} aria-label={longDate(date)}>
              <h2>
                {OPENING_HOURS[i].day} <span>{fromDay(date).getDate()}</span>
              </h2>
              <Column day={date} shown={shown} appointments={list} patients={patients} />
              {/* Sur un téléphone, la grille laisse la place à cette liste. */}
              <ul className="agenda-liste">
                {list.map((visit) => {
                  const patient = patients.get(visit.patientId);
                  return (
                    <li key={visit.id} data-etat={visit.status}>
                      <button type="button" onClick={() => open({ kind: 'rendez-vous', appointment: visit })}>
                        <strong>{hour(visit.start)}</strong>
                        <span>
                          {patient ? fullName(patient) : 'Dossier effacé'}
                          <em>
                            {visit.type}, {placeOf(visit)}
                            {visit.status !== 'CONFIRMED' && `, ${STATUS[visit.status].toLowerCase()}`}
                          </em>
                        </span>
                      </button>
                    </li>
                  );
                })}
                {!list.length && <li className="discret">Rien de prévu</li>}
              </ul>
            </section>
          );
        })}
      </div>
      <p className="legende">
        <span data-lieu="cabinet">Au cabinet</span> <span data-lieu="visio">En visio</span> <span className="discret">Cliquez dans une colonne pour ajouter un rendez-vous à cette heure.</span>
      </p>
    </>
  );
}
