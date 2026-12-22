import { useId, useState } from 'react';
import { Icon } from '../../ui/Icon.tsx';
import * as actions from '../model/actions.ts';
import { DEFAULT_TEMPLATES, type Letter, LETTERS, mailLink, pendingLetters } from '../model/letters.ts';
import { fullName } from '../model/patients.ts';
import type { LetterKind } from '../model/types.ts';
import { useClock, useDesk, useRecords } from '../app/desk.tsx';
import { CardHead, Chip, Field, type Tone } from '../ui/pieces.tsx';
import { Initials } from './Patients.tsx';

const TONES: Record<LetterKind, Tone> = { rappel: 'ciel', questionnaire: 'ciel', quinzaine: 'sauge', nouvelles: 'terre', avis: 'sauge', impaye: 'ambre' };

export function LettersView() {
  const state = useRecords();
  const { day } = useClock();
  const letters = pendingLetters(state, day);
  return (
    <>
      <div className="tete">
        <div>
          <h1>Relances & Suivi inter-consultations</h1>
          <p className="sous-titre">Des courriers bienveillants pour garder le lien entre deux rendez-vous, préparés ici et envoyés par vous</p>
        </div>
      </div>
      <section className="carte">
        <CardHead title="À relire et à envoyer" about="Le courrier s’ouvre dans votre messagerie. Un e-mail n’est pas confidentiel : aucun modèle ne parle de santé.">
          <Chip tone={letters.length ? 'sauge' : 'sable'}>{letters.length ? `${letters.length} en attente` : 'À jour'}</Chip>
        </CardHead>
        {letters.length > 0 ? (
          <ul className="encarts">
            {letters.map((letter) => (
              <LetterLine key={letter.key} letter={letter} />
            ))}
          </ul>
        ) : (
          <p className="vide">Personne à relancer aujourd’hui.</p>
        )}
      </section>
      <div className="paire">
        {(Object.keys(LETTERS) as LetterKind[]).map((kind) => (
          <Template key={kind} kind={kind} waiting={letters.filter((letter) => letter.kind === kind).length} />
        ))}
      </div>
    </>
  );
}

function LetterLine({ letter }: { letter: Letter }) {
  const { act } = useDesk();
  const { day } = useClock();
  // Tant qu'on n'y a pas touché, le courrier suit son modèle.
  const [edited, setEdited] = useState<{ subject?: string; body?: string }>({});
  const { subject, body } = { ...letter, ...edited };
  const [reading, setReading] = useState(false);
  const [opened, setOpened] = useState(false);
  const { patient } = letter;
  return (
    <li className="encart courrier">
      <div className="courrier-tete">
        <Initials patient={patient} />
        <div>
          <p className="puces">
            <a href={`#patient/${patient.id}`}>{fullName(patient)}</a>
            <Chip tone={TONES[letter.kind]}>{LETTERS[letter.kind].name}</Chip>
          </p>
          <small>{letter.reason}</small>
        </div>
        <div className="carte-gestes">
          <button type="button" className="bouton secondaire petit" aria-expanded={reading} onClick={() => setReading(!reading)}>
            <Icon name="modifier" /> Relire
          </button>
          <a className="bouton petit" href={mailLink(patient.email, subject, body)} onClick={() => setOpened(true)}>
            <Icon name="courriel" /> Ouvrir dans ma messagerie
          </a>
          {letter.kind === 'rappel' && patient.phone && (
            <a className="bouton secondaire petit" href={`sms:${patient.phone.replace(/[^\d+]/g, '')}?body=${encodeURIComponent(body)}`} onClick={() => setOpened(true)}>
              Par SMS
            </a>
          )}
          <button type="button" className={opened ? 'bouton secondaire petit' : 'lien petit'} onClick={() => act((s) => actions.markLetter(s, letter, day), `Courrier à ${fullName(patient)} retiré de la liste.`)}>
            {opened ? 'Marquer comme envoyé' : 'Retirer'}
          </button>
        </div>
      </div>
      {reading && (
        <div className="champs">
          <Field label="Objet">{(id) => <input id={id} value={subject} onChange={(event) => setEdited({ ...edited, subject: event.target.value })} />}</Field>
          <Field label="Message">{(id) => <textarea id={id} rows={9} value={body} onChange={(event) => setEdited({ ...edited, body: event.target.value })} />}</Field>
        </div>
      )}
    </li>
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

/** Un scénario : quand le courrier est proposé, ce qu'il dit, et son texte à adapter. */
function Template({ kind, waiting }: { kind: LetterKind; waiting: number }) {
  const rule = useRecords().letterRules[kind];
  const { act } = useDesk();
  const [editing, setEditing] = useState(false);
  const id = useId();
  const original = DEFAULT_TEMPLATES[kind];
  const changed = rule.subject !== original.subject || rule.body !== original.body;
  const { name, when, about } = LETTERS[kind];
  return (
    <section className="carte scenario" aria-labelledby={id}>
      <div className="scenario-tete">
        <span className="carre-icone" data-eteint={!rule.enabled || undefined}>
          <Icon name="courriers" />
        </span>
        <div>
          <h2 id={id}>{name}</h2>
          <p>{when}</p>
        </div>
        <input type="checkbox" role="switch" className="interrupteur" aria-label={`Proposer ce courrier : ${name}`} checked={rule.enabled} onChange={(event) => act((s) => actions.setLetterRule(s, kind, { enabled: event.target.checked }))} />
      </div>
      <p className="scenario-texte">{about}</p>
      <div className="scenario-pied">
        <span>
          Canal : <strong>{kind === 'rappel' ? 'E-mail ou SMS' : 'E-mail'}</strong>
        </span>
        <span>
          En attente : <strong>{waiting}</strong>
        </span>
        <button type="button" className="bouton secondaire petit" aria-expanded={editing} onClick={() => setEditing(!editing)}>
          <Icon name="modifier" /> {editing ? 'Refermer' : 'Modifier le texte'}
        </button>
      </div>
      {editing && (
        <div className="champs">
          <Field label="Objet">{(field) => <input id={field} value={rule.subject} onChange={(event) => act((s) => actions.setLetterRule(s, kind, { subject: event.target.value }))} />}</Field>
          <Field label="Message" hint={`Champs remplis automatiquement : ${FIELDS[kind]}`}>
            {(field, hint) => <textarea id={field} rows={9} value={rule.body} aria-describedby={hint} onChange={(event) => act((s) => actions.setLetterRule(s, kind, { body: event.target.value }))} />}
          </Field>
          {changed && (
            <button type="button" className="lien" onClick={() => act((s) => actions.setLetterRule(s, kind, original), 'Texte d’origine remis.')}>
              Revenir au texte d’origine
            </button>
          )}
        </div>
      )}
    </section>
  );
}
