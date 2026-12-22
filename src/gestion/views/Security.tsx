import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { get, post, type Security } from '../api.ts';
import * as actions from '../model/actions.ts';
import { capital, count, fullDate, inWords, moment, since, toDay } from '../model/dates.ts';
import { CONSENTS, fullName } from '../model/patients.ts';
import { emptyState, inventory } from '../model/state.ts';
import type { ConsentKind, State } from '../model/types.ts';
import { useClock, useDesk, useRecords } from '../app/desk.tsx';
import { download, Field, Sure, useForm } from '../ui/pieces.tsx';

const SAVED = 'Sauvegarde téléchargée';

export function SecurityView() {
  const [security, setSecurity] = useState<Security | null>(null);
  const [problem, setProblem] = useState('');
  const refresh = useCallback(() => get<Security>('securite').then(setSecurity, (error: Error) => setProblem(error.message)), []);
  useEffect(() => void refresh(), [refresh]);
  return (
    <>
      <div className="tete">
        <h1>Sécurité et sauvegardes</h1>
      </div>
      <div className="deux-colonnes">
        <div>
          <Records />
          <Agreements />
        </div>
        <div>
          {problem && <p className="erreur" role="alert">{problem}</p>}
          {security && (
            <>
              <Sessions security={security} refresh={refresh} />
              <Password security={security} refresh={refresh} />
              <RecoveryCodes security={security} refresh={refresh} />
            </>
          )}
        </div>
      </div>
      <Journal security={security} />
    </>
  );
}

function Records() {
  const state = useRecords();
  const { locker, store, act, notify } = useDesk();
  const { day } = useClock();
  const input = useRef<HTMLInputElement>(null);
  const [found, setFound] = useState<State | null>(null);
  const [problem, setProblem] = useState('');
  const last = state.journal.find((entry) => entry.action === SAVED);
  const age = last ? toDay(new Date(last.at)) : null;
  const kept = inventory(state);

  return (
    <section>
      <h2>Sauvegarde des dossiers</h2>
      <p>
        {kept ? `${capital(kept)}. Les dossiers sont chiffrés et enregistrés` : 'Aucun dossier pour l’instant. Ils seront chiffrés et enregistrés'} uniquement dans ce navigateur, sur cet ordinateur. En cas de panne, seule une sauvegarde permet de les retrouver.
      </p>
      {kept && (
        <p>
          {age ? `Dernière sauvegarde : ${since(age, day)}.` : <strong className="alerte">Aucune sauvegarde à ce jour.</strong>} Conservez le fichier sur une clé USB ou un autre ordinateur. Il est chiffré et ne s’ouvre que dans Diétia.
        </p>
      )}
      <p className="actions">
        {kept && (
          <button
            type="button"
            className="bouton"
            onClick={async () => {
              act((s) => actions.log(s, SAVED, count(s.patients.length, 'dossier')));
              download(`dietia-${day}.sauvegarde`, await locker.backup(store.state), 'application/json');
            }}
          >
            Télécharger une sauvegarde
          </button>
        )}
        <button type="button" className="lien" onClick={() => input.current!.click()}>
          Restaurer une sauvegarde
        </button>
        <input
          ref={input}
          type="file"
          hidden
          aria-label="Fichier de sauvegarde"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (!file) return;
            setProblem('');
            try {
              setFound(await locker.readBackup(await file.text()));
            } catch (error) {
              setFound(null);
              setProblem((error as Error).message);
            }
          }}
        />
      </p>
      {problem && <p className="erreur" role="alert">{problem}</p>}
      {found && (
        <div className="attention">
          <p>
            {inventory(found) ? `Cette sauvegarde contient ${inventory(found)}.` : 'Cette sauvegarde est vide.'} Elle remplacera les dossiers actuels.
          </p>
          <p className="actions">
            <Sure
              label="Remplacer"
              sure="Oui, tout remplacer"
              className="bouton"
              onSure={() => {
                store.update(() => actions.log(found, 'Sauvegarde restaurée', count(found.patients.length, 'dossier')));
                setFound(null);
                notify('Sauvegarde restaurée.');
              }}
            />
            <button type="button" className="lien" onClick={() => setFound(null)}>
              Annuler
            </button>
          </p>
        </div>
      )}
      {kept && (
        <p className="actions">
          <Sure label="Effacer tous les dossiers" sure="Oui, effacer tous les dossiers" onSure={() => act(() => actions.log(emptyState(), 'Tous les dossiers effacés'), 'Tous les dossiers sont effacés.')} />
        </p>
      )}
    </section>
  );
}

function Agreements() {
  const state = useRecords();
  const kinds = Object.entries(CONSENTS) as [ConsentKind, string][];
  return (
    <section>
      <h2>Consentements</h2>
      {state.patients.length === 0 ? (
        <p>Aucun dossier.</p>
      ) : (
        <table className="tableau serre empile accords">
          <thead>
            <tr>
              <th scope="col">Patient</th>
              {kinds.map(([kind, label]) => (
                <th key={kind} scope="col">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...state.patients]
              .sort((a, b) => a.lastName.localeCompare(b.lastName, 'fr'))
              .map((patient) => (
                <tr key={patient.id}>
                  <th scope="row">
                    <a href={`#patient/${patient.id}`}>{fullName(patient)}</a>
                  </th>
                  {kinds.map(([kind, label]) => {
                    const consent = patient.consents.find((c) => c.kind === kind);
                    return (
                      <td key={kind} data-label={label} title={consent && `Le ${fullDate(consent.updatedAt)}`}>
                        {consent?.granted ? 'oui' : <span className="discret">non</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
          </tbody>
        </table>
      )}
      <p className="aide">Un consentement se modifie dans le dossier du patient, à l’onglet Bilan.</p>
    </section>
  );
}

function Sessions({ security, refresh }: { security: Security; refresh: () => Promise<void> }) {
  const { notify } = useDesk();
  const others = security.sessions.length - 1;
  return (
    <section>
      <h2>Sessions ouvertes</h2>
      <ul className="lignes">
        {security.sessions.map((session) => (
          <li key={session.id}>
            <span>
              {session.agent}
              {session.current && <strong> (cet appareil)</strong>}
            </span>
            <span className="discret">depuis le {moment(session.openedAt)}</span>
          </li>
        ))}
      </ul>
      {others > 0 && (
        <p className="actions">
          <button
            type="button"
            className="bouton"
            onClick={async () => {
              try {
                const { closed } = await post<{ closed: number }>('securite/fermer-sessions');
                notify(`${capital(count(closed, 'session fermée', 'sessions fermées', 'f'))}.`);
                await refresh();
              } catch (error) {
                notify((error as Error).message);
              }
            }}
          >
            Fermer les autres sessions
          </button>
        </p>
      )}
      <p className="aide">Une session se ferme après trente minutes sans activité, et au bout de dix heures dans tous les cas.</p>
    </section>
  );
}

/** Le mot de passe actuel et un code du téléphone : une session volée ne suffit pas à changer l'accès. */
function Proof() {
  return (
    <>
      <Field label="Mot de passe actuel">{(id) => <input id={id} name="password" type="password" autoComplete="current-password" required />}</Field>
      <Field label="Code du téléphone">{(id) => <input id={id} name="code" inputMode="numeric" autoComplete="one-time-code" required maxLength={12} />}</Field>
    </>
  );
}

function Folder({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="ajouter">
      <summary>{title}</summary>
      {children}
    </details>
  );
}

function Password({ security, refresh }: { security: Security; refresh: () => Promise<void> }) {
  const { notify } = useDesk();
  const { day } = useClock();
  const form = useForm(async (field, element) => {
    await post('securite/mot-de-passe', { password: field('password'), code: field('code'), newPassword: field('newPassword') });
    element.reset();
    notify('Mot de passe changé. Les autres sessions sont fermées.');
    await refresh();
  });
  return (
    <section>
      <h2>Mot de passe</h2>
      <p>Modifié {since(toDay(new Date(security.passwordChangedAt)), day)}.</p>
      <Folder title="Changer de mot de passe">
        <form className="rangee" onSubmit={form.onSubmit}>
          <Proof />
          <Field label="Nouveau mot de passe" hint="Douze caractères au moins. Quatre mots sans rapport entre eux font un bon mot de passe." className="large">
            {(id, hint) => <input id={id} name="newPassword" type="password" autoComplete="new-password" required minLength={12} aria-describedby={hint} />}
          </Field>
          <button type="submit" className="bouton" aria-busy={form.busy}>
            Changer
          </button>
          {form.problem}
        </form>
      </Folder>
    </section>
  );
}

function RecoveryCodes({ security, refresh }: { security: Security; refresh: () => Promise<void> }) {
  const { print } = useDesk();
  const [codes, setCodes] = useState<string[]>([]);
  const form = useForm(async (field, element) => {
    setCodes((await post<{ recoveryCodes: string[] }>('securite/codes', { password: field('password'), code: field('code') })).recoveryCodes);
    element.reset();
    await refresh();
  });
  const list = (
    <ul className="codes">
      {codes.map((code) => (
        <li key={code}>{code}</li>
      ))}
    </ul>
  );
  return (
    <section>
      <h2>Codes de secours</h2>
      <p>
        {security.recoveryCodesLeft === 0 ? <strong className="alerte">Il n’en reste aucun.</strong> : `Il en reste ${inWords(security.recoveryCodesLeft)}.`} Ils remplacent le code du téléphone s’il est perdu ou cassé, une fois chacun.
      </p>
      {codes.length > 0 ? (
        <>
          {list}
          <p>Notez-les maintenant, ils ne seront plus affichés. Les anciens codes ne sont plus valables.</p>
          <p className="actions">
            <button type="button" className="bouton" onClick={() => print(<><h2>Diétia, codes de secours</h2>{list}</>)}>
              Imprimer
            </button>
            <button type="button" className="lien" onClick={() => setCodes([])}>
              J’ai noté ces codes
            </button>
          </p>
        </>
      ) : (
        <Folder title="Créer huit nouveaux codes">
          <form className="rangee" onSubmit={form.onSubmit}>
            <Proof />
            <button type="submit" className="bouton" aria-busy={form.busy}>
              Créer les codes
            </button>
            {form.problem}
          </form>
        </Folder>
      )}
    </section>
  );
}

const EVENTS: Record<string, string> = {
  installation: 'Accès installé',
  connexion: 'Connexion',
  echec: 'Mot de passe ou code refusé',
  blocage: 'Trop d’essais, accès bloqué un moment',
  'code-de-secours': 'Code de secours utilisé',
  'mot-de-passe': 'Mot de passe changé',
  codes: 'Codes de secours renouvelés',
  deconnexion: 'Déconnexion',
  'sessions-fermees': 'Autres sessions fermées',
};

function Journal({ security }: { security: Security | null }) {
  const state = useRecords();
  const [all, setAll] = useState(false);
  const lines = [
    ...(security?.journal ?? []).map((entry, i) => ({ id: `acces-${i}`, at: entry.at, action: EVENTS[entry.kind] ?? entry.kind, detail: [entry.detail, entry.times > 1 && `${entry.times} fois`].filter(Boolean).join(', ') })),
    ...state.journal,
  ].sort((a, b) => b.at - a.at);
  if (!lines.length) return null;
  return (
    <section className="espace">
      <h2>Journal</h2>
      <table className="tableau serre">
        <tbody>
          {lines.slice(0, all ? undefined : 12).map((line) => (
            <tr key={line.id}>
              <td className="discret">{moment(line.at)}</td>
              <th scope="row">{line.action}</th>
              <td>{line.detail}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {lines.length > 12 && (
        <button type="button" className="lien" onClick={() => setAll(!all)}>
          {all ? 'Moins' : `Voir les ${lines.length} lignes`}
        </button>
      )}
      <p className="aide">Les connexions sont enregistrées par le serveur, les actions sur les dossiers par ce navigateur.</p>
    </section>
  );
}
