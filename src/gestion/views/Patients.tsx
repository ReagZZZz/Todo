import { useState } from 'react';
import { capital, count, hour, shortDate, since } from '../model/dates.ts';
import { decimal, signed } from '../model/numbers.ts';
import { type FollowUp, followUp, fullName, lastVisit, latest, nextVisit } from '../model/patients.ts';
import { plain } from '../model/plans.ts';
import { useClock, useDesk, useRecords } from '../app/desk.tsx';
import { Choice } from '../ui/pieces.tsx';

type Filter = 'tous' | FollowUp;
const LABEL: Record<FollowUp, string> = { nouveau: 'Nouveau', suivi: 'En suivi', relancer: 'À relancer' };

export function PatientsView() {
  const state = useRecords();
  const { day, minutes } = useClock();
  const { open } = useDesk();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('tous');

  const rows = state.patients
    .map((patient) => ({ patient, stage: followUp(patient, state.appointments, day), seen: lastVisit(patient, state.appointments), next: nextVisit(patient, state.appointments, day, minutes) }))
    .sort((a, b) => a.patient.lastName.localeCompare(b.patient.lastName, 'fr'));
  const total = (stage: FollowUp) => rows.filter((row) => row.stage === stage).length;
  const words = plain(query).split(/\s+/).filter(Boolean);
  const shown = rows.filter(({ patient, stage }) => {
    const text = plain(`${fullName(patient)} ${patient.goal} ${patient.city} ${patient.phone.replace(/\s/g, '')} ${patient.preferences.join(' ')} ${patient.allergies.join(' ')} ${patient.intolerances.join(' ')}`);
    return (filter === 'tous' || stage === filter) && words.every((word) => text.includes(word));
  });

  return (
    <>
      <div className="tete">
        <div>
          <h1>Patients</h1>
          <p className="phrase petite">
            {rows.length ? `${capital(count(rows.length, 'dossier'))}${total('relancer') ? `, dont ${count(total('relancer'), 'à relancer', 'à relancer')}` : ''}.` : 'Aucun dossier pour l’instant.'}
          </p>
        </div>
        <button type="button" className="bouton" onClick={() => open({ kind: 'patient' })}>
          Nouveau dossier
        </button>
      </div>

      {rows.length > 0 && (
        <>
          <div className="filtres">
            <Choice legend="Montrer" options={[['tous', 'Tous'], ['nouveau', `Nouveaux ${total('nouveau')}`], ['suivi', `En suivi ${total('suivi')}`], ['relancer', `À relancer ${total('relancer')}`]] as const} value={filter} onChange={setFilter} small />
            <div className="champ">
              <label className="lecteur" htmlFor="filtre">
                Filtrer
              </label>
              <input id="filtre" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nom, motif, ville, allergie" />
            </div>
          </div>
          <table className="tableau empile">
            <thead>
              <tr>
                <th scope="col">Nom</th>
                <th scope="col">Motif</th>
                <th scope="col">Dernière visite</th>
                <th scope="col">Prochain rendez-vous</th>
                <th scope="col" className="nombre">
                  Poids
                </th>
                <th scope="col">Suivi</th>
              </tr>
            </thead>
            <tbody>
              {shown.map(({ patient, stage, seen, next }) => {
                const last = latest(patient);
                const change = last && patient.measurements.length > 1 ? last.weightKg - patient.measurements[0].weightKg : null;
                return (
                  <tr key={patient.id}>
                    <th scope="row">
                      <a href={`#patient/${patient.id}`}>{fullName(patient)}</a>
                    </th>
                    <td data-label="Motif">{patient.goal || <span className="discret">Pas précisé</span>}</td>
                    <td data-label="Dernière visite">{seen ? since(seen, day) : <span className="discret">aucune</span>}</td>
                    <td data-label="Prochain rendez-vous">{next ? `${next.date === day ? 'aujourd’hui' : shortDate(next.date)}, ${hour(next.start)}` : <span className="discret">aucun</span>}</td>
                    <td data-label="Poids" className="nombre">
                      {last ? `${decimal(last.weightKg)} kg` : <span className="discret">pas mesuré</span>}
                      {change !== null && <span className="discret ecart">{signed(change)}</span>}
                    </td>
                    <td data-label="Suivi">{stage === 'relancer' ? <strong>{LABEL[stage]}</strong> : LABEL[stage]}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!shown.length && <p>Aucun patient ne correspond à cette recherche.</p>}
        </>
      )}
    </>
  );
}
