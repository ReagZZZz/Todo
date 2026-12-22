import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { PRACTICE } from '../../cabinet/practice.ts';
import { Brand, Icon } from '../../ui/Icon.tsx';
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
        <div className="cadre">
          <Shell />
          <Page />
        </div>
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
          <Icon name="fait" />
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
              Revenir en arrière
            </button>
          )}
        </p>
      )}
    </div>
  );
}

/** « ⌘ » sur un Mac ou un iPad, « Ctrl » ailleurs. */
const SHORTCUT = /Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘' : 'Ctrl ';

function Shell() {
  const { open, store } = useDesk();
  const saving = useSyncExternalStore(store.subscribe, () => store.saving);
  const theme = useTheme();
  const [page] = useRoute();
  const [drawer, setDrawer] = useState(false);
  useEffect(() => setDrawer(false), [page]);

  return (
    <>
      <a className="evitement" href="#contenu" onClick={(event) => (event.preventDefault(), document.getElementById('contenu')!.focus())}>
        Aller au contenu
      </a>
      <aside className="volet" aria-label="Menu et compte">
        <Menu />
      </aside>
      {drawer && <Drawer onClose={() => setDrawer(false)} />}

      <header className="barre">
        <button type="button" className="bouton secondaire carre burger" aria-label="Ouvrir le menu" aria-haspopup="dialog" onClick={() => setDrawer(true)}>
          <Icon name="menu" />
        </button>
        <button type="button" className="recherche" aria-keyshortcuts="Control+K Meta+K" onClick={() => open({ kind: 'recherche' })}>
          <Icon name="loupe" />
          <span>Accéder à un dossier patient ou une action…</span>
          <kbd aria-hidden="true">{SHORTCUT}K</kbd>
        </button>
        <p className="etat" role="status" data-etat={saving}>
          <Icon name={saving === 'échec' ? 'alerte' : saving === 'en cours' ? 'nuage' : 'fait'} />
          {saving === 'échec' ? (
            <>
              Non enregistré{' '}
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
        <button type="button" className="bouton rediger" aria-label="Rédiger" onClick={() => open({ kind: 'redaction' })}>
          <Icon name="rediger" />
          <span>Rédiger</span>
        </button>
        <button type="button" className="bouton secondaire carre" aria-label={theme === 'sombre' ? 'Mode clair' : 'Mode sombre'} title={theme === 'sombre' ? 'Mode clair' : 'Mode sombre'} onClick={toggleTheme}>
          <Icon name={theme === 'sombre' ? 'soleil' : 'lune'} />
        </button>
      </header>
    </>
  );
}

/** Sur un petit écran, le menu glisse depuis la gauche. Le navigateur gère le focus et la touche Échap. */
function Drawer({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} className="tiroir" aria-label="Menu" onClose={onClose} onClick={(event) => event.target === ref.current && onClose()}>
      <div>
        <button type="button" className="fermer" aria-label="Fermer le menu" onClick={onClose}>
          <Icon name="fermer" />
        </button>
        <Menu />
      </div>
    </dialog>
  );
}

function Menu() {
  const { open, leave, messages } = useDesk();
  const state = useRecords();
  const [page] = useRoute();
  const day = readClock().day;
  const waiting: Record<string, number> = {
    patients: state.patients.filter((patient) => followUp(patient, state.appointments, day) === 'relancer').length,
    honoraires: state.invoices.filter((invoice) => isOverdue(invoice, day)).length,
    relances: pendingLetters(state, day).length,
    messages: messages?.filter((message) => !message.read).length ?? 0,
  };
  const why: Record<string, string> = { patients: 'à relancer', honoraires: 'en retard', relances: 'à écrire', messages: 'non lus' };
  const tone: Record<string, string> = { patients: 'terre', honoraires: 'ambre' };
  const current = page === 'patient' ? 'patients' : page;
  return (
    <>
      <a className="marque" href="#journee">
        <Brand />
      </a>
      <nav className="menu" aria-label="Diétia">
        {PAGES.map(({ id, label, icon }) => (
          <a key={id} href={`#${id}`} aria-current={current === id ? 'page' : undefined}>
            <Icon name={icon} />
            <span>{label}</span>
            {waiting[id] > 0 && (
              <b className="compte" data-ton={tone[id]}>
                {waiting[id]}
                <span className="lecteur"> {why[id]}</span>
              </b>
            )}
          </a>
        ))}
      </nav>
      <div className="volet-carte">
        <p>
          <Icon name="rediger" /> <strong>Comptes rendus & fiches</strong>
        </p>
        <p>Une trame préparée à partir du dossier, que vous complétez et relisez.</p>
        <button type="button" className="bouton petit" aria-keyshortcuts="Control+J Meta+J" onClick={() => open({ kind: 'redaction' })}>
          Ouvrir la rédaction <kbd aria-hidden="true">{SHORTCUT}J</kbd>
        </button>
      </div>
      <div className="volet-profil">
        <a href="#securite">
          <span className="initiales pleines" aria-hidden="true">
            {PRACTICE.firstName[0]}
            {PRACTICE.lastName[0]}
          </span>
          <span>
            <strong>{PRACTICE.fullName}</strong>
            <small>
              <Icon name="bouclier" /> 2FA TOTP actif
            </small>
          </span>
        </a>
        <button type="button" className="bouton secondaire carre" aria-label="Se déconnecter" title="Se déconnecter" onClick={leave}>
          <Icon name="sortie" />
        </button>
      </div>
    </>
  );
}

function DemoNotice() {
  const { act } = useDesk();
  return (
    <p className="note-ambre exemple">
      <Icon name="alerte" />
      <span>Vous consultez des dossiers d’exemple, aux noms inventés.</span>
      <Sure label="Retirer les exemples" sure="Oui, les retirer" onSure={() => act(withoutDemo, 'Exemples retirés. Vos propres dossiers sont restés.')} />
    </p>
  );
}

function Page() {
  const [page, item, part] = useRoute();
  const { demo } = useRecords();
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
    <main ref={main} id="contenu" className="page" tabIndex={-1}>
      {demo && <DemoNotice />}
      <Safety key={`${page}/${item ?? ''}`}>
        <View item={item} part={part} />
      </Safety>
    </main>
  );
}
