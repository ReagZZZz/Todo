import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { get, type SiteMessage } from '../api.ts';
import { toDay } from '../model/dates.ts';
import { withoutDemo } from '../model/demo.ts';
import { isOverdue } from '../model/invoices.ts';
import { pendingLetters } from '../model/letters.ts';
import { PAGES } from '../model/pages.ts';
import { followUp } from '../model/patients.ts';
import type { State } from '../model/types.ts';
import { AppointmentPanel } from '../panels/AppointmentPanel.tsx';
import { DraftPanel } from '../panels/DraftPanel.tsx';
import { InvoicePanel, NewInvoicePanel } from '../panels/InvoicePanels.tsx';
import { PatientPanel } from '../panels/PatientPanel.tsx';
import { SearchPanel } from '../panels/SearchPanel.tsx';
import type { Locker } from '../store/locker.ts';
import type { Store } from '../store/store.ts';
import { Sure } from '../ui/pieces.tsx';
import { AgendaView } from '../views/Agenda.tsx';
import { BookletsView } from '../views/Booklets.tsx';
import { DayView } from '../views/Day.tsx';
import { InvoicesView } from '../views/Invoices.tsx';
import { LettersView } from '../views/Letters.tsx';
import { MessagesView } from '../views/Messages.tsx';
import { PatientView } from '../views/Patient.tsx';
import { PatientsView } from '../views/Patients.tsx';
import { PlansView } from '../views/Plans.tsx';
import { SecurityView } from '../views/Security.tsx';
import { ClockContext, type Desk, DeskContext, type Panel, useDesk, useRecords, useRoute } from './desk.tsx';
import { Safety } from './Safety.tsx';
import { toggleTheme, useTheme } from './theme.ts';

const VIEWS: Record<string, (props: { item?: string; part?: string }) => ReactNode> = {
  journee: DayView,
  agenda: AgendaView,
  patients: PatientsView,
  patient: PatientView,
  plans: PlansView,
  livrets: BookletsView,
  honoraires: InvoicesView,
  relances: LettersView,
  messages: MessagesView,
  securite: SecurityView,
};

const MESSAGES_EVERY_MS = 5 * 60_000;

function readClock() {
  const now = new Date();
  return { day: toDay(now), minutes: now.getHours() * 60 + now.getMinutes() };
}

export function App({ store, locker, leave, closingSoon }: { store: Store; locker: Locker; leave: () => void; closingSoon: boolean }) {
  const [clock, setClock] = useState(readClock);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [toast, setToast] = useState<{ message: string; before?: State; after?: State } | null>(null);
  const [paper, setPaper] = useState<ReactNode>(null);
  const [messages, setMessages] = useState<SiteMessage[] | null>(null);
  const [messagesProblem, setMessagesProblem] = useState('');

  useEffect(() => {
    const timer = setInterval(() => setClock((old) => (old.minutes === readClock().minutes ? old : readClock())), 10_000);
    return () => clearInterval(timer);
  }, []);

  const refreshMessages = useCallback(async () => {
    try {
      setMessages((await get<{ messages: SiteMessage[] }>('messages')).messages);
      setMessagesProblem('');
    } catch (error) {
      setMessagesProblem((error as Error).message);
    }
  }, []);
  useEffect(() => {
    void refreshMessages();
    const timer = setInterval(() => !document.hidden && void refreshMessages(), MESSAGES_EVERY_MS);
    return () => clearInterval(timer);
  }, [refreshMessages]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 7000);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
      const kind = { k: 'recherche', j: 'redaction' }[event.key.toLowerCase()] as 'recherche' | 'redaction' | undefined;
      if (!kind || document.querySelector('dialog[open]')) return;
      event.preventDefault();
      setPanel({ kind });
    };
    addEventListener('keydown', onKeyDown);
    return () => removeEventListener('keydown', onKeyDown);
  }, []);

  const desk = useMemo<Desk>(
    () => ({
      store,
      locker,
      leave,
      messages,
      messagesProblem,
      refreshMessages,
      open: setPanel,
      notify: (message) => setToast({ message }),
      act(change, message) {
        const before = store.state;
        store.update(change);
        if (message && store.state !== before) setToast({ message, before, after: store.state });
      },
      print(content) {
        flushSync(() => setPaper(content));
        window.print();
        // Sur un téléphone, print() rend la main avant d'avoir composé la feuille : on la range au geste suivant.
        for (const gesture of ['pointerdown', 'keydown']) addEventListener(gesture, () => setPaper(null), { once: true });
      },
    }),
    [store, locker, leave, messages, messagesProblem, refreshMessages]
  );

  const close = useCallback(() => setPanel(null), []);
  return (
    <ClockContext value={clock}>
      <DeskContext value={desk}>
        <Shell />
        <Page />
        {panel?.kind === 'recherche' && <SearchPanel onClose={close} />}
        {panel?.kind === 'rendez-vous' && <AppointmentPanel {...panel} onClose={close} />}
        {panel?.kind === 'patient' && <PatientPanel {...panel} onClose={close} />}
        {panel?.kind === 'honoraires' && <NewInvoicePanel {...panel} onClose={close} />}
        {panel?.kind === 'note' && <InvoicePanel invoice={panel.invoice} onClose={close} />}
        {panel?.kind === 'redaction' && <DraftPanel {...panel} onClose={close} />}
        {closingSoon && (
          <p className="avis urgent" role="alert">
            Votre session va se fermer dans deux minutes, faute d’activité. Bougez la souris ou touchez l’écran pour la garder ouverte.
          </p>
        )}
        <Toast toast={toast} onDone={() => setToast(null)} />
        {createPortal(paper, document.getElementById('papier')!)}
      </DeskContext>
    </ClockContext>
  );
}

function Toast({ toast, onDone }: { toast: { message: string; before?: State; after?: State } | null; onDone: () => void }) {
  const { store } = useDesk();
  const state = useRecords();
  // On n'annule que le dernier geste : après un autre changement, revenir en arrière l'effacerait aussi.
  const undo = toast?.before && toast.after === state ? toast.before : null;
  return (
    <div role="status">
      {toast && (
        <p className="avis">
          {toast.message}
          {undo && (
            <button
              type="button"
              className="lien"
              onClick={() => {
                store.update(() => undo);
                onDone();
              }}
            >
              Annuler
            </button>
          )}
        </p>
      )}
    </div>
  );
}

function Shell() {
  const { open, leave, store, messages } = useDesk();
  const state = useRecords();
  const saving = useSyncExternalStore(store.subscribe, () => store.saving);
  const theme = useTheme();
  const [page] = useRoute();
  const [menu, setMenu] = useState(false);
  useEffect(() => setMenu(false), [page]);

  const day = readClock().day;
  const waiting: Record<string, number> = {
    patients: state.patients.filter((patient) => followUp(patient, state.appointments, day) === 'relancer').length,
    honoraires: state.invoices.filter((invoice) => isOverdue(invoice, day)).length,
    relances: pendingLetters(state, day).length,
    messages: messages?.filter((message) => !message.read).length ?? 0,
  };
  const why: Record<string, string> = { patients: 'à relancer', honoraires: 'en retard', relances: 'à écrire', messages: 'non lus' };
  const current = page === 'patient' ? 'patients' : page;
  // Dans la barre sur un écran large, au bas du menu sur un téléphone : la feuille de style montre l'un ou l'autre.
  const extras = (
    <>
      <button type="button" className="repli" onClick={toggleTheme}>
        {theme === 'sombre' ? 'Mode clair' : 'Mode sombre'}
      </button>
      <button type="button" className="repli" onClick={leave}>
        Se déconnecter
      </button>
    </>
  );

  return (
    <header>
      <a className="evitement" href="#contenu" onClick={(event) => (event.preventDefault(), document.getElementById('contenu')!.focus())}>
        Aller au contenu
      </a>
      <div className="barre">
        <div className="page">
          <a className="marque" href="#journee">
            Diétia
          </a>
          <p className="etat" role="status" data-etat={saving}>
            {saving === 'échec' ? (
              <>
                Non enregistré.{' '}
                <button type="button" className="lien" onClick={() => void store.flush()}>
                  Réessayer
                </button>
              </>
            ) : saving === 'en cours' ? (
              'Enregistrement'
            ) : (
              'Enregistré'
            )}
          </p>
          <div className="outils">
            <button type="button" onClick={() => open({ kind: 'recherche' })}>
              Rechercher
            </button>
            <button type="button" onClick={() => open({ kind: 'redaction' })}>
              Rédiger
            </button>
            {extras}
          </div>
        </div>
      </div>
      <div className="navigation">
        <div className="page">
          <button type="button" className="menu-bouton" aria-expanded={menu} aria-controls="onglets" onClick={() => setMenu(!menu)}>
            {PAGES.find(({ id }) => id === current)!.label}
            <span>{menu ? 'Fermer' : 'Menu'}</span>
          </button>
          <nav id="onglets" className="onglets" aria-label="Diétia" data-ouvert={menu || undefined}>
            {PAGES.map(({ id, label }) => (
              <a key={id} href={`#${id}`} aria-current={current === id ? 'page' : undefined}>
                {label}
                {waiting[id] > 0 && (
                  <>
                    {' '}
                    <b>
                      {waiting[id]}
                      <span className="lecteur"> {why[id]}</span>
                    </b>
                  </>
                )}
              </a>
            ))}
            {extras}
          </nav>
        </div>
      </div>
      {state.demo && (
        <div className="page">
          <DemoNotice />
        </div>
      )}
    </header>
  );
}

function DemoNotice() {
  const { act } = useDesk();
  return (
    <p className="exemple">
      Vous consultez des dossiers d’exemple, aux noms inventés. <Sure label="Retirer les exemples" sure="Oui, les retirer" onSure={() => act(withoutDemo, 'Exemples retirés. Vos propres dossiers sont restés.')} />
    </p>
  );
}

function Page() {
  const [page, item, part] = useRoute();
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);
  const View = VIEWS[page];
  useEffect(() => {
    const label = PAGES.find(({ id }) => id === page)?.label;
    document.title = `${(!item && label) || main.current?.querySelector('h1')?.textContent} | Diétia`;
    if (first.current) {
      first.current = false;
      return;
    }
    scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [page, item]);
  return (
    <main ref={main} id="contenu" className="page contenu" tabIndex={-1}>
      <Safety key={`${page}/${item ?? ''}`}>
        <View item={item} part={part} />
      </Safety>
    </main>
  );
}
