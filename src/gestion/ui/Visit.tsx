import type { ReactNode } from 'react';
import { PRACTICE } from '../../cabinet/practice.ts';
import { Icon } from '../../ui/Icon.tsx';
import { fullName } from '../model/patients.ts';
import type { Appointment, AppointmentStatus, Patient } from '../model/types.ts';
import { useDesk } from '../app/desk.tsx';
import { Chip, type Tone } from './pieces.tsx';

export const STATUS: Record<AppointmentStatus, string> = { CONFIRMED: 'Confirmé', COMPLETED: 'Réalisé', CANCELLED: 'Annulé', NO_SHOW: 'Absence' };
const TONE: Record<AppointmentStatus, Tone> = { CONFIRMED: 'sauge', COMPLETED: 'sauge', CANCELLED: 'sable', NO_SHOW: 'rouge' };

/** Un rendez-vous sur une ligne : l'heure, la personne, ce qu'il faut savoir, et ce qu'on peut faire. */
export function Visit({ appointment, patient, withStatus, children }: { appointment: Appointment; patient?: Patient; withStatus?: boolean; children?: ReactNode }) {
  const { open } = useDesk();
  const name = patient ? fullName(patient) : 'Dossier effacé';
  const video = appointment.channel === 'VIDEO';
  const about = appointment.notes || patient?.goal;
  return (
    <li className="seance" data-etat={appointment.status}>
      <p className="seance-heure">
        <strong>{appointment.start}</strong> <span>{appointment.end}</span>
      </p>
      <div className="seance-texte">
        <p className="seance-nom">
          {patient ? <a href={`#patient/${patient.id}/suivi`}>{name}</a> : <strong>{name}</strong>}
          {withStatus ? (
            <>
              <Chip tone={TONE[appointment.status]}>{STATUS[appointment.status]}</Chip>
              <span className="seance-lieu" data-visio={video || undefined}>
                <Icon name={video ? 'visio' : 'lieu'} /> {video ? 'Visio' : `Cabinet ${PRACTICE.area}`}
              </span>
            </>
          ) : (
            <Chip tone={video ? 'ciel' : 'sauge'} icon={video ? 'visio' : 'lieu'}>
              {video ? 'Visio' : 'Cabinet'}
            </Chip>
          )}
          <span className="discret">{appointment.type}</span>
        </p>
        {about && <p className="seance-note">{about}</p>}
        {patient && patient.allergies.length > 0 && <p className="seance-allergie">Allergie : {patient.allergies.join(', ')}</p>}
      </div>
      <div className="seance-gestes">
        <button type="button" className="bouton secondaire petit carre" aria-label={`Modifier le rendez-vous de ${name}`} title="Modifier" onClick={() => open({ kind: 'rendez-vous', appointment })}>
          <Icon name="modifier" />
        </button>
        {children}
      </div>
    </li>
  );
}
