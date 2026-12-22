import type { ReactNode } from 'react';
import * as actions from '../model/actions.ts';
import { fullDate } from '../model/dates.ts';
import { CONSENTS, fullName } from '../model/patients.ts';
import type { ConsentKind, Patient } from '../model/types.ts';
import { useClock, useDesk, useRecords } from '../app/desk.tsx';
import { download } from './pieces.tsx';

/** Ce qu'une personne a accepté, et quand : dans son dossier, et au registre du cabinet. */
export function Consents({ patient, register }: { patient: Patient; register?: boolean }) {
  const { act } = useDesk();
  const { day } = useClock();
  return (
    <ul className={register ? 'registre' : 'accords'}>
      {(Object.entries(CONSENTS) as [ConsentKind, string][]).map(([kind, label]) => {
        const consent = patient.consents.find((c) => c.kind === kind);
        return (
          <li key={kind} className={register ? 'encart' : undefined}>
            <label className="case">
              <input
                type="checkbox"
                role={register ? 'switch' : undefined}
                className={register ? 'interrupteur' : undefined}
                checked={consent?.granted ?? false}
                onChange={(event) => act((s) => actions.setConsent(s, patient.id, kind, event.target.checked, day))}
              />
              <span>
                {label}
                {(consent || register) && <small>{consent ? `${consent.granted ? 'Accordé' : 'Retiré'} le ${fullDate(consent.updatedAt)}` : 'Pas encore demandé'}</small>}
              </span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}

/** Remet le dossier complet dans un fichier : c'est le droit à la portabilité, et la remise laisse une trace au journal. */
export function CopyButton({ patient, children }: { patient: Patient; children: ReactNode }) {
  const state = useRecords();
  const { act } = useDesk();
  const { day } = useClock();
  return (
    <button
      type="button"
      className="bouton secondaire petit"
      onClick={() => {
        download(`dossier-${patient.lastName}-${day}.json`.toLowerCase(), JSON.stringify(actions.patientCopy(state, patient.id, day), null, 2), 'application/json');
        act((s) => actions.log(s, 'Copie du dossier remise', fullName(patient)));
      }}
    >
      {children}
    </button>
  );
}
