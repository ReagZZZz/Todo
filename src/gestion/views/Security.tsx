import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { PRACTICE } from '../../cabinet/practice.ts';
import { Icon, type IconName } from '../../ui/Icon.tsx';
import { get, post, type Security } from '../api.ts';
import * as actions from '../model/actions.ts';
import { capital, count, inWords, moment, since, toDay } from '../model/dates.ts';
import { CONSENTS, fullName, hasConsent } from '../model/patients.ts';
import { emptyState, inventory } from '../model/state.ts';
import type { ConsentKind, State } from '../model/types.ts';
import { useClock, useDesk, useRecords } from '../app/desk.tsx';
import { CardHead, Chip, download, Field, Sure, useForm } from '../ui/pieces.tsx';
import { Consents, CopyButton } from '../ui/Rights.tsx';

const SAVED = 'Sauvegarde téléchargée';

export function SecurityView() {
  const [security, setSecurity] = useState<Security | null>(null);
  const [problem, setProblem] = useState('');
  const refresh = useCallback(() => get<Security>('securite').then(setSecurity, (error: Error) => setProblem(error.message)), []);
  useEffect(() => void refresh(), [refresh]);
  return (
    <>
      <div className="tete">
        <div>
          <h1>Conformité RGPD & Sécurité</h1>
          <p className="sous-titre">Traçabilité des accès aux données de santé, registre des consentements patients et authentification forte 2FA</p>
        </div>
      </div>
      <div className="garanties">
        <Guarantee icon="cadenas" theme="Dossiers patients" title="Chiffrés dans ce navigateur">
          Chiffrement AES-256, avec une clé que le serveur ne remet qu’après la connexion. Les dossiers ne quittent pas cet ordinateur.
        </Guarantee>
        <Guarantee icon="bouclier" theme="Authentification forte (2FA)" title="TOTP activé pour la praticienne">
          RPPS {PRACTICE.rpps}. Mot de passe et code du téléphone à chaque connexion, avec blocage après plusieurs échecs.
        </Guarantee>
        <Guarantee icon="fait" theme="Droits des personnes (RGPD)" title="Portabilité & effacement">
          Export structuré JSON (art. 20) et suppression du dossier sur demande, avec conservation légale des notes d’honoraires.
        </Guarantee>
      </div>
      <Register />
      <div className="paire">
        <Records />
        {problem && <p className="erreur" role="alert">{problem}</p>}
        {security && (
          <>
            <Sessions security={security} refresh={refresh} />
            <Password security={security} refresh={refresh} />
            <RecoveryCodes security={security} refresh={refresh} />
          </>
        )}
      </div>
      <Journal security={security} />
    </>
  );
}

const Guarantee = ({ icon, theme, title, children }: { icon: IconName; theme: string; title: string; children: ReactNode }) => (
  <section className="carte garantie">
    <p>
      <Icon name={icon} /> {theme}
    </p>
    <h2>{title}</h2>
    <small>{children}</small>
  </section>
);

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
    <section className="carte">
      <CardHead title="Sauvegarde des dossiers" icon="telecharger">
        {kept && <Chip tone={age ? 'sauge' : 'rouge'}>{age ? `Faite ${since(age, day)}` : 'Aucune à ce jour'}</Chip>}
      </CardHead>
      <p>
        {kept ? `${capital(kept)}. Les dossiers sont chiffrés et enregistrés` : 'Aucun dossier pour l’instant. Ils seront chiffrés et enregistrés'} uniquement dans ce navigateur, sur cet ordinateur. En cas de panne, seule une sauvegarde permet de les retrouver.
      </p>
      {kept && <p>Conservez le fichier sur une clé USB ou un autre ordinateur. Il est chiffré et ne s’ouvre que dans Diétia.</p>}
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
            <Icon name="telecharger" /> Télécharger une sauvegarde
          </button>
        )}
        <button type="button" className="bouton secondaire" onClick={() => input.current!.click()}>
          <Icon name="televerser" /> Restaurer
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
        <div className="note-ambre empiles">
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
          <Sure
            label={
              <>
                <Icon name="corbeille" /> Effacer tous les dossiers
              </>
            }
            sure="Oui, effacer tous les dossiers"
            className="lien effacer"
            onSure={() => act(() => actions.log(emptyState(), 'Tous les dossiers effacés'), 'Tous les dossiers sont effacés.')}
          />
        </p>
      )}
    </section>
  );
}

function Register() {
  const state = useRecords();
  const [chosen, setChosen] = useState('');
  const kinds = Object.keys(CONSENTS) as ConsentKind[];
  const people = [...state.patients].sort((a, b) => a.lastName.localeCompare(b.lastName, 'fr'));
  const patient = people.find(({ id }) => id === chosen) ?? people[0];
  return (
    <section className="carte">
      <CardHead title="Registre des consentements patient" about="Chaque modification est datée et inscrite au journal.">
        {patient && (
          <>
            <Field label="Patient" className="muet">
              {(id) => (
                <select id={id} value={patient.id} onChange={(event) => setChosen(event.target.value)}>
                  {people.map((person) => (
                    <option key={person.id} value={person.id}>
                      {fullName(person)} ({kinds.filter((kind) => hasConsent(person, kind)).length}/{kinds.length})
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <CopyButton patient={patient}>
              <Icon name="telecharger" /> Export art. 20
            </CopyButton>
          </>
        )}
      </CardHead>
      {patient ? <Consents patient={patient} register /> : <p className="vide">Aucun dossier pour l’instant.</p>}
    </section>
  );
}

function Sessions({ security, refresh }: { security: Security; refresh: () => Promise<void> }) {
  const { notify } = useDesk();
  const others = security.sessions.length - 1;
  return (
    <section className="carte">
      <CardHead title="Sessions ouvertes" icon="ecran" about="Une session se ferme après trente minutes sans activité, et au bout de dix heures dans tous les cas." />
      <ul className="encarts">
        {security.sessions.map((session) => (
          <li key={session.id} className="encart session">
            <strong>{session.agent}</strong>
            {session.current && <Chip>Cet appareil</Chip>}
            <small>depuis le {moment(session.openedAt)}</small>
          </li>
        ))}
      </ul>
      {others > 0 && (
        <p className="actions">
          <button
            type="button"
            className="bouton secondaire"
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
    <section className="carte">
      <CardHead title="Mot de passe" icon="cle" about={`Modifié ${since(toDay(new Date(security.passwordChangedAt)), day)}.`} />
      <Folder title="Changer de mot de passe">
        <form className="saisie" onSubmit={form.onSubmit}>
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
    <section className="carte">
      <CardHead title="Codes de secours" icon="bouclier" about="Ils remplacent le code du téléphone s’il est perdu ou cassé, une fois chacun.">
        <Chip tone={security.recoveryCodesLeft > 2 ? 'sauge' : 'rouge'}>{security.recoveryCodesLeft ? `Il en reste ${inWords(security.recoveryCodesLeft)}` : 'Il n’en reste aucun'}</Chip>
      </CardHead>
      {codes.length > 0 ? (
        <>
          {list}
          <p>Notez-les maintenant, ils ne seront plus affichés. Les anciens codes ne sont plus valables.</p>
          <p className="actions">
            <button type="button" className="bouton" onClick={() => print(<><h2>Diétia, codes de secours</h2>{list}</>)}>
              <Icon name="imprimer" /> Imprimer
            </button>
            <button type="button" className="lien" onClick={() => setCodes([])}>
              J’ai noté ces codes
            </button>
          </p>
        </>
      ) : (
        <Folder title="Créer huit nouveaux codes">
          <form className="saisie" onSubmit={form.onSubmit}>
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
    ...(security?.journal ?? []).map((entry, i) => ({ id: `acces-${i}`, at: entry.at, action: EVENTS[entry.kind] ?? entry.kind, detail: [entry.detail, entry.times > 1 && `${entry.times} fois`].filter(Boolean).join(', '), access: true })),
    ...state.journal.map((entry) => ({ ...entry, access: false })),
  ].sort((a, b) => b.at - a.at);
  if (!lines.length) return null;
  return (
    <section className="carte bord-a-bord">
      <CardHead title="Journal de traçabilité des accès" about="Les connexions sont enregistrées par le serveur, les actions sur les dossiers par ce navigateur.">
        <span className="numero-discret">{lines.length} événement{lines.length > 1 && 's'}</span>
      </CardHead>
      <table className="tableau empile">
        <thead>
          <tr>
            <th scope="col">Horodatage</th>
            <th scope="col">Action</th>
            <th scope="col">Dossier / Ressource</th>
            <th scope="col">Catégorie</th>
          </tr>
        </thead>
        <tbody>
          {lines.slice(0, all ? undefined : 12).map((line) => (
            <tr key={line.id}>
              <td data-label="Horodatage" className="numero-discret">
                {moment(line.at)}
              </td>
              <th scope="row">{line.action}</th>
              <td data-label="Dossier / Ressource">{line.detail || '–'}</td>
              <td data-label="Catégorie">
                <Chip tone={line.access ? 'ciel' : 'sauge'}>{line.access ? 'Accès' : 'Dossiers'}</Chip>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {lines.length > 12 && (
        <p className="bord-pied">
          <button type="button" className="lien" onClick={() => setAll(!all)}>
            {all ? 'Afficher seulement les derniers' : `Voir les ${lines.length} événements`}
          </button>
        </p>
      )}
    </section>
  );
}
