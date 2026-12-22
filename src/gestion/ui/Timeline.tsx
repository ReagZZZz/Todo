import type { CSSProperties, MouseEvent } from 'react';
import { hour, toMinutes } from '../model/dates.ts';
import { fullName } from '../model/patients.ts';
import { type Bounds, hoursIn, place, slotAt, span } from '../model/timeline.ts';
import type { Appointment, Day, Patient } from '../model/types.ts';
import { useClock, useDesk } from '../app/desk.tsx';

export const STATUS = { CONFIRMED: 'Prévu', COMPLETED: 'Honoré', CANCELLED: 'Annulé', NO_SHOW: 'Absence' } as const;
export const placeOf = (appointment: Appointment) => (appointment.channel === 'VIDEO' ? 'en visio' : 'au cabinet');

/** Une journée à l'échelle : la hauteur d'un rendez-vous est sa durée. */
export function Column({ day, shown, appointments, patients, detailed }: { day: Day; shown: Bounds; appointments: Appointment[]; patients: Map<string, Patient>; detailed?: boolean }) {
  const { open } = useDesk();
  const clock = useClock();
  const { from, to } = shown;
  const onEmpty = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    const box = event.currentTarget.getBoundingClientRect();
    open({ kind: 'rendez-vous', date: day, start: slotAt(from + ((event.clientY - box.top) / box.height) * (to - from), shown) });
  };
  const now = clock.day === day && clock.minutes >= from && clock.minutes <= to ? clock.minutes - from : null;
  return (
    // Le bouton « Nouveau rendez-vous » fait la même chose au clavier.
    <div className="colonne" style={{ '--duree': to - from, '--premiere-heure': (60 - (from % 60)) % 60 } as CSSProperties} onClick={onEmpty}>
      {now !== null && <span className="maintenant" style={{ top: `calc(${now} * var(--minute))` }} aria-hidden="true" />}
      {place(appointments).map(({ appointment, column, columns }) => {
        const patient = patients.get(appointment.patientId);
        const { top, height } = span(appointment, shown);
        const current = clock.day === day && toMinutes(appointment.start) <= clock.minutes && clock.minutes < toMinutes(appointment.end);
        return (
          <button
            key={appointment.id}
            type="button"
            className="creneau"
            data-lieu={appointment.channel === 'VIDEO' ? 'visio' : 'cabinet'}
            data-etat={appointment.status}
            data-encours={current || undefined}
            style={{ top: `calc(${top} * var(--minute))`, height: `calc(${height} * var(--minute) - 3px)`, left: `${(column / columns) * 100}%`, width: `calc(${100 / columns}% - ${column < columns - 1 ? 3 : 0}px)` }}
            onClick={() => open({ kind: 'rendez-vous', appointment })}
          >
            <strong>{patient ? fullName(patient) : 'Dossier effacé'}</strong>
            <span>
              {hour(appointment.start)}
              {detailed && ` à ${hour(appointment.end)}, ${appointment.type.toLowerCase()} ${placeOf(appointment)}`}
              {appointment.status !== 'CONFIRMED' && `, ${STATUS[appointment.status].toLowerCase()}`}
            </span>
            {detailed && appointment.notes && <em>{appointment.notes}</em>}
          </button>
        );
      })}
    </div>
  );
}

export function Hours({ shown }: { shown: Bounds }) {
  return (
    <div className="heures" aria-hidden="true">
      {hoursIn(shown).map((minutes) => (
        <span key={minutes} style={{ top: `calc(${minutes - shown.from} * var(--minute))` }}>
          {minutes / 60} h
        </span>
      ))}
    </div>
  );
}
