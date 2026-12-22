import { useState } from 'react';
import { Icon } from '../../ui/Icon.tsx';
import { count } from '../model/dates.ts';
import { decimal, signed } from '../model/numbers.ts';
import { ageAt, type FollowUp, followUp, fullName, latest, SILENCE_DAYS } from '../model/patients.ts';
import { plain } from '../model/plans.ts';
import type { Patient } from '../model/types.ts';
import { useClock, useDesk, useRecords } from '../app/desk.tsx';
import { Choice, Chip, type Tone } from '../ui/pieces.tsx';

type Filter = 'tous' | FollowUp;
export const STAGE: Record<FollowUp, { label: string; tone: Tone }> = {
  suivi: { label: 'Actif', tone: 'sauge' },
  relancer: { label: 'À relancer', tone: 'terre' },
  nouveau: { label: 'Nouveau', tone: 'ciel' },
};
const MODE: Record<Patient['mode'], string> = { IN_PERSON: 'Cabinet', VIDEO: 'Visio', MIXED: 'Mixte' };

export function PatientsView() {
  const state = useRecords();
  const { day } = useClock();
  const { open } = useDesk();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('tous');

  const words = plain(query).split(/\s+/).filter(Boolean);
  const shown = state.patients
    .map((patient) => ({ patient, stage: followUp(patient, state.appointments, day) }))
    .filter(({ patient, stage }) => {
      const text = plain(`${fullName(patient)} ${patient.goal} ${patient.city} ${patient.phone.replace(/\s/g, '')} ${patient.preferences.join(' ')} ${patient.allergies.join(' ')} ${patient.intolerances.join(' ')}`);
      return (filter === 'tous' || stage === filter) && words.every((word) => text.includes(word));
    })
    .sort((a, b) => a.patient.lastName.localeCompare(b.patient.lastName, 'fr'));

  return (
    <>
      <div className="tete">
        <div>
          <h1>Patients & Dossiers cliniques</h1>
          <p className="sous-titre">{state.patients.length ? `${state.patients.length} ${state.patients.length > 1 ? 'dossiers chiffrés' : 'dossier chiffré'} dans ce navigateur` : 'Vos dossiers seront chiffrés dans ce navigateur'}</p>
        </div>
        <button type="button" className="bouton" onClick={() => open({ kind: 'patient' })}>
          <Icon name="nouveau" /> Nouveau patient
        </button>
      </div>

      {state.patients.length === 0 ? (
        <div className="carte vide">
          <p>
            <strong>Aucun dossier pour l’instant</strong>
          </p>
          <p>Créez le premier : il servira aux rendez-vous, aux plans et aux notes d’honoraires.</p>
        </div>
      ) : (
        <>
          <div className="filtres">
            <div className="champ loupe">
              <label className="lecteur" htmlFor="filtre">
                Filtrer les patients
              </label>
              <Icon name="loupe" />
              <input id="filtre" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Filtrer par nom, objectif, allergie ou ville…" />
            </div>
            <Choice legend="Montrer" options={[['tous', 'Tous'], ['suivi', 'Suivi actif'], ['relancer', `À relancer (> ${SILENCE_DAYS} j)`], ['nouveau', 'Nouveaux']] as const} value={filter} onChange={setFilter} small />
          </div>
          <p className="lecteur" role="status">
            {count(shown.length, 'patient')}
          </p>
          {shown.length ? (
            <ul className="fiches">
              {shown.map(({ patient, stage }) => (
                <PatientCard key={patient.id} patient={patient} stage={stage} />
              ))}
            </ul>
          ) : (
            <div className="carte vide">
              <p>
                <strong>Aucun patient ne correspond à votre recherche</strong>
              </p>
              <p>Modifiez les filtres ou créez un nouveau dossier patient.</p>
            </div>
          )}
        </>
      )}
    </>
  );
}

function PatientCard({ patient, stage }: { patient: Patient; stage: FollowUp }) {
  const { day } = useClock();
  const age = ageAt(patient.birthDate, day);
  const last = latest(patient);
  const change = last ? last.weightKg - patient.measurements[0].weightKg : 0;
  return (
    <li className="carte fiche">
      <div className="fiche-tete">
        <Initials patient={patient} />
        <div>
          <h2>
            <a href={`#patient/${patient.id}`}>{fullName(patient)}</a>
          </h2>
          <p>{[age !== null && `${age} ans`, patient.city].filter(Boolean).join(' · ')}</p>
        </div>
        <Chip tone={STAGE[stage].tone}>{STAGE[stage].label}</Chip>
      </div>
      {patient.goal && <p className="fiche-motif">{patient.goal}</p>}
      <Avoid patient={patient} />
      <div className="fiche-pied">
        {last && (
          <span>
            <strong>{decimal(last.weightKg)} kg</strong> {Math.abs(change) >= 0.05 && <span className={change < 0 ? 'baisse' : 'hausse'}>({signed(change)})</span>}
          </span>
        )}
        <span>
          <Icon name={patient.mode === 'VIDEO' ? 'visio' : 'lieu'} /> {MODE[patient.mode]}
        </span>
        <span className="voir" aria-hidden="true">
          Ouvrir <Icon name="droite" />
        </span>
      </div>
    </li>
  );
}

export const Initials = ({ patient, large }: { patient: Patient; large?: boolean }) => (
  <span className={large ? 'initiales grandes' : 'initiales'} aria-hidden="true">
    {patient.firstName.slice(0, 1)}
    {patient.lastName.slice(0, 1)}
  </span>
);

/** Ce que la personne ne doit pas manger : les allergies en rouge, les intolérances en ambre. */
export function Avoid({ patient, named }: { patient: Patient; named?: boolean }) {
  if (!patient.allergies.length && !patient.intolerances.length) return null;
  return (
    <p className="puces">
      {patient.allergies.map((name) => (
        <Chip key={name} tone="rouge" icon="attention" square>
          {named ? 'Allergie : ' : <span className="lecteur">Allergie : </span>}
          {name}
        </Chip>
      ))}
      {patient.intolerances.map((name) => (
        <Chip key={name} tone="ambre" square>
          {named ? 'Intolérance : ' : <span className="lecteur">Intolérance : </span>}
          {name}
        </Chip>
      ))}
    </p>
  );
}
