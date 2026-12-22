import { useState } from 'react';
import * as actions from '../model/actions.ts';
import { fullDate } from '../model/dates.ts';
import { menuDraft, reportDraft, SHEET_TOPICS, sheetDraft, TO_FILL, toSections } from '../model/drafts.ts';
import { fullName } from '../model/patients.ts';
import { newId } from '../model/plans.ts';
import type { Note, Patient, Plan } from '../model/types.ts';
import { go, type Panel, useClock, useDesk, useRecords } from '../app/desk.tsx';
import { Choice, Dialog, Field, Report, Sure } from '../ui/pieces.tsx';

type Mode = 'compte-rendu' | 'menu' | 'fiche';
const MODES = [['compte-rendu', 'Compte rendu'], ['menu', 'Échanges de menu'], ['fiche', 'Fiche']] as const;
const OTHER = 'Autre sujet';

/** La note à mettre en forme : celle du jour, sinon un brouillon en attente, sinon la dernière. */
const noteToWrite = (patient: Patient | undefined, day: string): Note | undefined =>
  patient?.notes.find((note) => note.date === day) ?? patient?.notes.find((note) => note.status === 'DRAFT') ?? patient?.notes[0];

/**
 * Prépare un texte à partir du dossier, que la praticienne complète et relit. Rien ne part et rien
 * n'entre dans le livret du patient sans ces deux étapes.
 */
export function DraftPanel({ patientId: wanted = '', mode: wantedMode = 'compte-rendu', onClose }: Extract<Panel, { kind: 'redaction' }> & { onClose: () => void }) {
  const state = useRecords();
  const { act } = useDesk();
  const { day } = useClock();
  const [mode, setMode] = useState<Mode>(wantedMode);
  const [patientId, setPatientId] = useState(wanted);
  const patient = state.patients.find((p) => p.id === patientId);
  const note = noteToWrite(patient, day);
  const [text, setText] = useState(() => (wantedMode === 'compte-rendu' && note?.status === 'DRAFT' ? note.report! : ''));
  const [topic, setTopic] = useState(SHEET_TOPICS[0]);
  const [title, setTitle] = useState('');
  const [budget, setBudget] = useState<Plan['budget']>('Modéré');
  const [wishes, setWishes] = useState('');
  const [read, setRead] = useState(false);
  const [share, setShare] = useState(false);

  const plan = state.plans.find((p) => p.patientId === patientId);
  const people = [...state.patients].sort((a, b) => a.lastName.localeCompare(b.lastName, 'fr'));
  const subject = topic === OTHER ? title.trim() : topic;
  const gaps = text.split(TO_FILL).length - 1;
  const ready = !!text.trim() && gaps === 0 && read;
  const canPrepare = mode === 'fiche' ? !!subject : !!patient && (mode === 'compte-rendu' || !!plan);

  const change = (value: string) => {
    setText(value);
    setRead(false);
  };
  const reset = (next: { mode?: Mode; patientId?: string }) => {
    const nextMode = next.mode ?? mode;
    const nextPatient = state.patients.find((p) => p.id === (next.patientId ?? patientId));
    const waiting = noteToWrite(nextPatient, day);
    setMode(nextMode);
    setPatientId(nextPatient?.id ?? '');
    change(nextMode === 'compte-rendu' && waiting?.status === 'DRAFT' ? waiting.report! : '');
  };
  const prepare = () => {
    if (mode === 'compte-rendu') change(reportDraft(patient!, note?.text ?? '', note?.date ?? day));
    else if (mode === 'menu') change(menuDraft(patient!, plan, budget, wishes));
    else change(sheetDraft(subject));
  };

  const saveReport = (validate: boolean) => {
    const target: Note = note ?? { id: newId('note'), date: day, kind: 'Suivi', text: '', status: 'NONE', visible: false };
    act((s) => {
      let next = note ? s : actions.updatePatient(s, patientId, ({ notes }) => ({ notes: [target, ...notes] }));
      next = actions.writeReport(next, patientId, target.id, text);
      if (validate) next = actions.validateReport(next, patientId, target.id, day);
      return validate && share ? actions.updateNote(next, patientId, target.id, { visible: true }) : next;
    }, validate ? 'Compte rendu validé.' : 'Brouillon gardé dans le dossier.');
    go(`patient/${patientId}/suivi`);
    onClose();
  };
  const saveSheet = () => {
    const heading = /^## (.+)$/m.exec(text)?.[1] ?? subject;
    act((s) => actions.saveSheet(s, { id: newId('fiche'), title: heading, category: mode === 'menu' ? 'Échanges' : 'Conseils', patientId: patientId || undefined, summary: '', sections: toSections(text), visible: share, createdAt: day }), 'Fiche enregistrée.');
    go(patientId ? `patient/${patientId}/plans` : 'livrets');
    onClose();
  };

  return (
    <Dialog title="Rédiger" onClose={onClose} size="large">
      <p className="aide">Diétia recopie ce qui est au dossier dans une trame. Elle n’invente rien : ce qui manque est marqué « {TO_FILL} ».</p>
      <Choice legend="Que voulez-vous écrire ?" options={MODES} value={mode} onChange={(next) => reset({ mode: next })} />

      <div className="grille-champs">
        <Field label="Patient" optional={mode === 'fiche'}>
          {(id) => (
            <select id={id} value={patientId} onChange={(event) => reset({ patientId: event.target.value })}>
              <option value="">{mode === 'fiche' ? 'Pour tous mes patients' : 'Choisir un dossier'}</option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.lastName} {p.firstName}
                </option>
              ))}
            </select>
          )}
        </Field>
        {mode === 'compte-rendu' && patient && <p className="aide en-bas">{note ? `À partir de la note du ${fullDate(note.date)}.` : 'Aucune note au dossier : la trame sera presque vide.'}</p>}
        {mode === 'compte-rendu' && note?.status === 'VALIDATED' && <p className="attention large">Le compte rendu du {fullDate(note.date)} est déjà relu. En écrire un autre le remplacera.</p>}
        {mode === 'menu' && (
          <>
            <Field label="Budget">
              {(id) => (
                <select id={id} value={budget} onChange={(event) => setBudget(event.target.value as Plan['budget'])}>
                  {['Économique', 'Modéré', 'Confort'].map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="Souhaits" optional className="large">
              {(id) => <input id={id} value={wishes} maxLength={200} onChange={(event) => setWishes(event.target.value)} />}
            </Field>
            {patient && !plan && <p className="attention large">{fullName(patient)} n’a pas encore de plan : commencez par là.</p>}
          </>
        )}
        {mode === 'fiche' && (
          <>
            <Field label="Sujet">
              {(id) => (
                <select id={id} value={topic} onChange={(event) => setTopic(event.target.value)}>
                  {[...SHEET_TOPICS, OTHER].map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            {topic === OTHER && (
              <Field label="Titre" className="large">
                {(id) => <input id={id} value={title} maxLength={100} onChange={(event) => setTitle(event.target.value)} />}
              </Field>
            )}
          </>
        )}
      </div>

      {!text ? (
        <button type="button" className="bouton" disabled={!canPrepare} onClick={prepare}>
          Préparer la trame
        </button>
      ) : (
        <>
          <div className="redaction">
            <Field label="Texte" hint="« ### » fait un titre, « - » une ligne de liste.">
              {(id, hint) => <textarea id={id} rows={18} value={text} aria-describedby={hint} onChange={(event) => change(event.target.value)} spellCheck />}
            </Field>
            <section aria-label="Aperçu">
              <Report text={text} />
            </section>
          </div>
          {gaps > 0 ? (
            <p className="attention">
              Il reste {gaps > 1 ? `${gaps} passages` : 'un passage'} « {TO_FILL} ».
            </p>
          ) : (
            <div className="champ">
              <label className="case">
                <input type="checkbox" checked={read} onChange={(event) => setRead(event.target.checked)} /> J’ai tout relu
              </label>
              <label className="case">
                <input type="checkbox" checked={share} onChange={(event) => setShare(event.target.checked)} /> À mettre dans le livret {patient ? `de ${patient.firstName}` : 'des patients'}
              </label>
            </div>
          )}
          <div className="actions">
            <button type="button" className="bouton" disabled={!ready} onClick={() => (mode === 'compte-rendu' ? saveReport(true) : saveSheet())}>
              {mode === 'compte-rendu' ? 'Valider le compte rendu' : 'Enregistrer la fiche'}
            </button>
            {mode === 'compte-rendu' && (
              <button type="button" className="lien" onClick={() => saveReport(false)}>
                Garder le brouillon
              </button>
            )}
            <Sure label="Repartir de la trame" sure="Oui, effacer ce texte" onSure={prepare} />
          </div>
        </>
      )}
    </Dialog>
  );
}
