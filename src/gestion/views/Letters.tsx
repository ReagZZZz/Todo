import { useState } from 'react';
import * as actions from '../model/actions.ts';
import { capital, count } from '../model/dates.ts';
import { DEFAULT_TEMPLATES, type Letter, LETTERS, mailLink, pendingLetters } from '../model/letters.ts';
import { fullName } from '../model/patients.ts';
import type { LetterKind } from '../model/types.ts';
import { useClock, useDesk, useRecords } from '../app/desk.tsx';
import { Field } from '../ui/pieces.tsx';

export function LettersView() {
  const state = useRecords();
  const { day } = useClock();
  const letters = pendingLetters(state, day);
  return (
    <>
      <div className="tete">
        <div>
          <h1>Relances</h1>
          <p className="phrase petite">
            {letters.length ? `${capital(count(letters.length, 'courrier'))} à relire et à envoyer.` : 'Personne à relancer aujourd’hui.'}
          </p>
        </div>
      </div>
      <p className="mesure">Diétia prépare les courriers, vous les relisez et les envoyez depuis votre messagerie. Un e-mail n’est pas confidentiel : aucun modèle ne parle de santé.</p>
      {letters.map((letter) => (
        <LetterLine key={letter.key} letter={letter} />
      ))}
      <section className="espace">
        <h2>Modèles de courrier</h2>
        {(Object.keys(LETTERS) as LetterKind[]).map((kind) => (
          <Template key={kind} kind={kind} />
        ))}
      </section>
    </>
  );
}

function LetterLine({ letter }: { letter: Letter }) {
  const { act } = useDesk();
  const { day } = useClock();
  // Tant qu'on n'y a pas touché, le courrier suit son modèle.
  const [edited, setEdited] = useState<{ subject?: string; body?: string }>({});
  const { subject, body } = { ...letter, ...edited };
  const [opened, setOpened] = useState(false);
  const { patient } = letter;
  return (
    <article className="courrier">
      <div>
        <h2>
          <a href={`#patient/${patient.id}`}>{fullName(patient)}</a>
        </h2>
        <p>{LETTERS[letter.kind].name}</p>
        <p className="discret">{letter.reason}</p>
      </div>
      <div>
        <details className="ajouter">
          <summary>{subject}</summary>
          <Field label="Objet">{(id) => <input id={id} value={subject} onChange={(event) => setEdited({ ...edited, subject: event.target.value })} />}</Field>
          <Field label="Message">{(id) => <textarea id={id} rows={9} value={body} onChange={(event) => setEdited({ ...edited, body: event.target.value })} />}</Field>
        </details>
        <p className="actions">
          <a className="bouton" href={mailLink(patient.email, subject, body)} onClick={() => setOpened(true)}>
            Ouvrir dans ma messagerie
          </a>
          {letter.kind === 'rappel' && patient.phone && (
            <a href={`sms:${patient.phone.replace(/[^\d+]/g, '')}?body=${encodeURIComponent(body)}`} onClick={() => setOpened(true)}>
              Par SMS
            </a>
          )}
          <button type="button" className="lien" onClick={() => act((s) => actions.markLetter(s, letter, day), `Courrier à ${fullName(patient)} retiré de la liste.`)}>
            {opened ? 'Marquer comme envoyé' : 'Retirer de la liste'}
          </button>
        </p>
      </div>
    </article>
  );
}

const FIELDS: Record<LetterKind, string> = {
  rappel: '{prénom}, {date}, {heure}, {lieu}, {téléphone}, {signature}',
  questionnaire: '{prénom}, {date}, {heure}, {lieu}, {téléphone}, {signature}',
  quinzaine: '{prénom}, {téléphone}, {signature}',
  nouvelles: '{prénom}, {téléphone}, {signature}',
  avis: '{prénom}, {téléphone}, {signature}',
  impaye: '{prénom}, {numéro}, {émission}, {montant}, {téléphone}, {signature}',
};

function Template({ kind }: { kind: LetterKind }) {
  const rule = useRecords().letterRules[kind];
  const { act } = useDesk();
  const original = DEFAULT_TEMPLATES[kind];
  const changed = rule.subject !== original.subject || rule.body !== original.body;
  return (
    <details className="modele">
      <summary>
        <strong>{LETTERS[kind].name}</strong>
        <span className="discret">{rule.enabled ? LETTERS[kind].when : 'Désactivé'}</span>
      </summary>
      <div className="modele-corps">
        <label className="case">
          <input type="checkbox" checked={rule.enabled} onChange={(event) => act((s) => actions.setLetterRule(s, kind, { enabled: event.target.checked }))} /> Proposer ce courrier
        </label>
        <Field label="Objet">{(id) => <input id={id} value={rule.subject} onChange={(event) => act((s) => actions.setLetterRule(s, kind, { subject: event.target.value }))} />}</Field>
        <Field label="Message" hint={`Champs remplis automatiquement : ${FIELDS[kind]}`}>
          {(id, hint) => <textarea id={id} rows={9} value={rule.body} aria-describedby={hint} onChange={(event) => act((s) => actions.setLetterRule(s, kind, { body: event.target.value }))} />}
        </Field>
        {changed && (
          <button type="button" className="lien" onClick={() => act((s) => actions.setLetterRule(s, kind, original), 'Texte d’origine remis.')}>
            Revenir au texte d’origine
          </button>
        )}
      </div>
    </details>
  );
}
