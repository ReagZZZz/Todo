import { useCallback, useEffect, useRef, useState } from 'react';
import { get, post, whenClosed } from '../api.ts';
import { today } from '../model/dates.ts';
import { demoState } from '../model/demo.ts';
import { emptyState } from '../model/state.ts';
import type { State } from '../model/types.ts';
import { takeTab } from '../session/tab.ts';
import { watchSession } from '../session/watch.ts';
import { browserShelf, importKey, Locker, LockerProblem, type Shelf } from '../store/locker.ts';
import { migrateV5, V5_KEY } from '../store/migrate.ts';
import { Store } from '../store/store.ts';
import { download, Sure } from '../ui/pieces.tsx';
import { App } from './App.tsx';

type Stage =
  | { kind: 'ouverture' }
  | { kind: 'panne'; reason: string }
  | { kind: 'ailleurs' }
  | { kind: 'illisible'; reason: string; locker: Locker; shelf: Shelf }
  | { kind: 'ancien'; raw: string; locker: Locker }
  | { kind: 'debut'; locker: Locker }
  | { kind: 'ouvert'; locker: Locker; store: Store }
  | { kind: 'fermeture' };

/** Ouvre le coffre, dans cet ordre : un seul onglet, la clé du serveur, puis les dossiers. */
export function Boot() {
  const [stage, setStage] = useState<Stage>({ kind: 'ouverture' });
  const [closingSoon, setClosingSoon] = useState(false);
  const opened = useRef<Store | null>(null);

  const run = useCallback((locker: Locker, state: State) => {
    opened.current = new Store(state, locker);
    setStage({ kind: 'ouvert', locker, store: opened.current });
  }, []);

  /** Quitte pour de bon : rien ne reste à l'écran, même si le serveur ne répond pas. */
  const leave = useCallback(async () => {
    const store = opened.current;
    await store?.flush();
    if (store?.saving === 'échec') return; // la bande du haut le dit, et propose de réessayer
    setStage({ kind: 'fermeture' });
    await post('deconnexion').catch(() => {});
    location.replace('/gestion?');
  }, []);

  const start = useCallback(
    async (steal = false) => {
      setStage({ kind: 'ouverture' });
      try {
        const taken = () => {
          opened.current?.stop();
          opened.current = null;
          setStage({ kind: 'ailleurs' });
        };
        if (!(await takeTab(taken, steal))) return setStage({ kind: 'ailleurs' });
        const shelf = browserShelf();
        const locker = new Locker(shelf, await importKey((await get<{ key: string }>('cle')).key));
        let state: State | null;
        try {
          state = await locker.open();
        } catch (error) {
          if (!(error instanceof LockerProblem)) throw error;
          return setStage({ kind: 'illisible', reason: error.message, locker, shelf });
        }
        const old = localStorage.getItem(V5_KEY);
        if (!state && old) {
          try {
            state = migrateV5(old);
          } catch (error) {
            console.error(error);
            return setStage({ kind: 'ancien', raw: old, locker });
          }
          if (state) {
            await locker.store(state);
            state = await locker.open(); // relu avant d'effacer l'original
          }
        }
        localStorage.removeItem(V5_KEY);
        if (state) run(locker, state);
        else setStage({ kind: 'debut', locker });
      } catch (error) {
        console.error(error);
        setStage({ kind: 'panne', reason: error instanceof Error ? error.message : 'Une erreur est survenue.' });
      }
    },
    [run]
  );

  useEffect(() => {
    void start();
    whenClosed(async () => {
      await opened.current?.flush();
      setStage({ kind: 'fermeture' });
      location.replace('/gestion?');
    });
    const save = () => document.hidden && void opened.current?.flush();
    const warn = (event: BeforeUnloadEvent) => {
      if (opened.current && opened.current.saving !== 'fait') event.preventDefault();
    };
    document.addEventListener('visibilitychange', save);
    addEventListener('beforeunload', warn);
    const unwatch = watchSession({ onWarning: setClosingSoon, onExpired: () => void leave() });
    return () => {
      document.removeEventListener('visibilitychange', save);
      removeEventListener('beforeunload', warn);
      unwatch();
    };
  }, [start, leave]);

  if (stage.kind === 'ouvert') return <App store={stage.store} locker={stage.locker} leave={leave} closingSoon={closingSoon} />;
  if (stage.kind === 'ouverture' || stage.kind === 'fermeture') return <p className="seuil-attente">{stage.kind === 'ouverture' ? 'Ouverture' : 'Fermeture'}</p>;
  return (
    <main className="seuil">
      <p className="marque">Diétia</p>
      {stage.kind === 'panne' && (
        <>
          <h1>Diétia ne s’ouvre pas</h1>
          <p>{stage.reason}</p>
          <button type="button" className="bouton" onClick={() => void start()}>
            Réessayer
          </button>
        </>
      )}
      {stage.kind === 'ailleurs' && (
        <>
          <h1>Déjà ouverte à côté</h1>
          <p>Diétia est ouverte dans un autre onglet de ce navigateur. Deux à la fois, l’une effacerait le travail de l’autre.</p>
          <button type="button" className="bouton" onClick={() => void start(true)}>
            Continuer ici
          </button>
        </>
      )}
      {stage.kind === 'debut' && <FirstTime onReady={(state) => run(stage.locker, state)} locker={stage.locker} />}
      {stage.kind === 'illisible' && <Unreadable {...stage} onReady={(state) => run(stage.locker, state)} />}
      {stage.kind === 'ancien' && (
        <>
          <h1>Vos anciens dossiers résistent</h1>
          <p>L’ancienne version de Diétia a laissé des dossiers que celle-ci n’arrive pas à relire. Rien n’a été effacé.</p>
          <p>Mettez d’abord le fichier de côté. Il n’est pas chiffré : gardez-le en lieu sûr.</p>
          <p className="actions">
            <button type="button" className="bouton" onClick={() => download(`dietia-ancienne-version-${today()}.json`, stage.raw, 'application/json')}>
              Mettre le fichier de côté
            </button>
            <Sure
              label="Continuer sans eux"
              sure="Oui, les effacer d’ici"
              onSure={() => {
                localStorage.removeItem(V5_KEY);
                setStage({ kind: 'debut', locker: stage.locker });
              }}
            />
          </p>
        </>
      )}
    </main>
  );
}

/** Le premier état n'est retenu qu'une fois rangé : une panne ici ne doit pas passer inaperçue. */
async function begin(locker: Locker, state: State, onReady: (state: State) => void) {
  await locker.store(state);
  // Demande au navigateur de ne pas faire de place en effaçant les dossiers.
  void navigator.storage?.persist?.();
  onReady(state);
}

function FirstTime({ locker, onReady }: { locker: Locker; onReady: (state: State) => void }) {
  return (
    <>
      <h1>Par quoi on commence ?</h1>
      <p>Il n’y a encore rien dans ce navigateur. Vos dossiers y resteront, chiffrés, sans passer par internet.</p>
      <div className="seuil-choix">
        <button type="button" onClick={() => void begin(locker, demoState(today()), onReady)}>
          <strong>Avec des exemples</strong>
          Sept personnes inventées, leurs rendez-vous, leurs menus. Pour essayer sans rien risquer.
        </button>
        <button type="button" onClick={() => void begin(locker, emptyState(), onReady)}>
          <strong>Avec un cabinet vide</strong>
          Vous créez votre premier dossier tout de suite.
        </button>
      </div>
      <BackupInput locker={locker} onReady={onReady} label="J’ai une sauvegarde" />
    </>
  );
}

function Unreadable({ reason, locker, shelf, onReady }: { reason: string; locker: Locker; shelf: Shelf; onReady: (state: State) => void }) {
  const save = async () => {
    const sealed = (await shelf.get('etat')) as { iv: Uint8Array; data: Uint8Array };
    const hex = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
    download(`dietia-illisible-${today()}.json`, JSON.stringify({ iv: hex(sealed.iv), data: hex(sealed.data) }), 'application/json');
  };
  return (
    <>
      <h1>Vos dossiers ne s’ouvrent pas</h1>
      <p>{reason} Rien n’a été modifié ni effacé.</p>
      <p>Cela arrive si la clé du serveur (GESTION_MASTER_KEY) a changé : remettez l’ancienne et tout revient. Sinon, reprenez votre dernière sauvegarde.</p>
      <p className="actions">
        <button type="button" className="bouton" onClick={() => void save()}>
          Mettre le fichier de côté
        </button>
        <BackupInput locker={locker} onReady={onReady} label="Reprendre une sauvegarde" />
      </p>
      <p>
        <Sure label="Abandonner ces dossiers et repartir de zéro" sure="Oui, ils seront perdus" onSure={() => void begin(locker, emptyState(), onReady)} />
      </p>
    </>
  );
}

function BackupInput({ locker, onReady, label }: { locker: Locker; onReady: (state: State) => void; label: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState('');
  return (
    <>
      <button type="button" className="lien" onClick={() => input.current!.click()}>
        {label}
      </button>
      <input
        ref={input}
        type="file"
        hidden
        aria-label="Fichier de sauvegarde"
        onChange={async (event) => {
          try {
            const file = event.target.files?.[0];
            if (file) await begin(locker, await locker.readBackup(await file.text()), onReady);
          } catch (error) {
            setProblem((error as Error).message);
          }
        }}
      />
      {problem && (
        <p className="erreur" role="alert">
          {problem}
        </p>
      )}
    </>
  );
}
