import { type ReactNode, useState } from 'react';
import { OPENING_HOURS, PRACTICE } from '../../cabinet/practice.ts';
import { Icon } from '../../ui/Icon.tsx';
import * as actions from '../model/actions.ts';
import { fullDate, hour, moment, shortDate } from '../model/dates.ts';
import { findFood } from '../model/foods.ts';
import { decimal, parseDecimal } from '../model/numbers.ts';
import { fullName } from '../model/patients.ts';
import { newId, shoppingList } from '../model/plans.ts';
import type { MealKey, Patient, Plan, Sheet, State } from '../model/types.ts';
import { go, useClock, useDesk, useRecords } from '../app/desk.tsx';
import { PaperHead } from '../ui/Paper.tsx';
import { CardHead, Choice, Field, Report, useForm } from '../ui/pieces.tsx';
import { PlanMeals } from './Plans.tsx';

const SLOTS: Record<MealKey, string> = { PETIT_DEJEUNER: 'Petit-déjeuner', DEJEUNER: 'Déjeuner', COLLATION: 'Collation', DINER: 'Dîner' };
const TABS = [
  ['menu', 'Menu', 'couverts'],
  ['journal', 'Journal', 'bilan'],
  ['fiches', 'Fiches', 'livret'],
  ['echanges', 'Échanges', 'message'],
] as const;

const weight = (grams: number) => (grams >= 1000 ? `${decimal(grams / 1000)} kg` : `${grams} g`);
const sheetText = (sheet: Sheet) => sheet.sections.map((section) => [section.heading && `### ${section.heading}`, ...section.bullets.map((line) => `- ${line}`)].join('\n')).join('\n');
const sheetsOf = (state: State, patient: Patient) => state.sheets.filter((sheet) => sheet.patientId === patient.id || !sheet.patientId);
const planOf = (state: State, patient: Patient) => state.plans.find((plan) => plan.patientId === patient.id && plan.visible);

/** Le livret : ce que la personne emporte. Rien n'est mis en ligne, il s'imprime ou s'envoie en PDF. */
export function BookletsView({ item }: { item?: string }) {
  const state = useRecords();
  const { print } = useDesk();
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('menu');
  const [days, setDays] = useState<'3' | '7'>('3');
  const [grid, setGrid] = useState(true);
  const people = [...state.patients].sort((a, b) => a.lastName.localeCompare(b.lastName, 'fr'));
  const patient = people.find((p) => p.id === item) ?? people.find((p) => planOf(state, p)) ?? people[0];

  if (!patient) {
    return (
      <div className="carte vide">
        <h1>Livret patient</h1>
        <p>Il réunit ce que vous remettez après la consultation : compte rendu, menu, liste de courses et fiches. Créez d’abord un dossier.</p>
      </div>
    );
  }
  return (
    <>
      <div className="tete">
        <div>
          <h1>Livret patient</h1>
          <p className="sous-titre">Menus, courses automatiques, carnet alimentaire et fiches : ce que la personne emporte, imprimé ou en PDF</p>
        </div>
        <div className="tete-gestes">
          <Field label="Aperçu pour :" className="en-ligne">
            {(id) => (
              <select id={id} value={patient.id} onChange={(event) => go(`livrets/${event.target.value}`)}>
                {people.map((p) => (
                  <option key={p.id} value={p.id}>
                    {fullName(p)}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <button type="button" className="bouton" onClick={() => print(<Booklet patient={patient} state={state} days={Number(days)} grid={grid} />)}>
            <Icon name="imprimer" /> Imprimer / PDF
          </button>
        </div>
      </div>
      <div className="editeur">
        <article className="livret" aria-label={`Livret de ${patient.firstName}`}>
          <header>
            <p>
              <Icon name="feuille" /> Cabinet {PRACTICE.fullName}
            </p>
            <h2>Bonjour {patient.firstName}</h2>
            <p>{patient.goal}</p>
          </header>
          <Choice legend="Rubrique du livret" options={TABS} value={tab} onChange={setTab} />
          <div className="livret-corps" role="region" aria-label="Contenu de la rubrique" tabIndex={0}>
            {tab === 'menu' && <MenuTab plan={planOf(state, patient)} patient={patient} days={Number(days)} />}
            {tab === 'journal' && <DiaryTab key={patient.id} patient={patient} />}
            {tab === 'fiches' && <SheetsTab patient={patient} />}
            {tab === 'echanges' && <ExchangesTab patient={patient} />}
          </div>
        </article>
        <div className="pile">
          <section className="carte">
            <CardHead title="Dans le livret imprimé" about="Tout changement dans l’éditeur Ciqual ou dans une fiche s’y retrouve aussitôt." />
            <Contents patient={patient} />
            <Choice legend="Liste de courses" options={[['3', 'Courses pour 3 jours'], ['7', 'pour 7 jours']] as const} value={days} onChange={setDays} />
            <label className="case">
              <input type="checkbox" checked={grid} onChange={(event) => setGrid(event.target.checked)} /> <span>Joindre une grille de la semaine à remplir</span>
            </label>
          </section>
          <ReplyHours />
        </div>
      </div>
    </>
  );
}

// --- L'aperçu, rubrique par rubrique ---------------------------------------------------------------

const Nothing = ({ children }: { children: ReactNode }) => <p className="vide">{children}</p>;

function MenuTab({ plan, patient, days }: { plan?: Plan; patient: Patient; days: number }) {
  if (!plan) {
    return (
      <Nothing>
        Aucun menu dans ce livret. <a href="#plans">Préparer un plan pour {patient.firstName}</a>
      </Nothing>
    );
  }
  return (
    <>
      <h3 className="surtitre">Mon plan du jour · {plan.title}</h3>
      {plan.slots
        .filter((slot) => slot.items.length)
        .map((slot) => (
          <section key={slot.key} className="encart livret-repas">
            <h4>
              {slot.label} <span>{slot.time}</span>
            </h4>
            <ul>
              {slot.items.map((entry) => (
                <li key={entry.id}>
                  <span>{findFood(entry.foodId)?.name}</span> <b>{entry.grams} g</b>
                </li>
              ))}
            </ul>
          </section>
        ))}
      <h3 className="surtitre">
        <Icon name="panier" /> Liste de courses automatique ({days} jours)
      </h3>
      <Groceries plan={plan} days={days} />
    </>
  );
}

const Groceries = ({ plan, days }: { plan: Plan; days: number }) => (
  <ul className="courses">
    {shoppingList(plan.slots, days).map(({ food, grams }) => (
      <li key={food.id}>
        <span>{food.name}</span> <b>{weight(grams)}</b>
      </li>
    ))}
  </ul>
);

function DiaryTab({ patient }: { patient: Patient }) {
  const state = useRecords();
  const { act } = useDesk();
  const { day } = useClock();
  const entries = state.diary.filter((entry) => entry.patientId === patient.id).sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`));
  const wellness = state.wellness[patient.id];
  const form = useForm((field, element) => {
    act((s) => ({ ...s, diary: [...s.diary, { id: newId('repas'), patientId: patient.id, date: field('date'), time: field('heure'), slot: field('repas') as MealKey, text: field('texte'), satiety: Number(field('satiete')) }] }), 'Repas noté.');
    element.reset();
  });
  const habits = useForm((field) => {
    const [water, sleep] = [parseDecimal(field('eau')), parseDecimal(field('sommeil'))];
    if (water === null || water > 10 || sleep === null || sleep > 24) return 'Donnez des litres et des heures.';
    act((s) => ({ ...s, wellness: { ...s.wellness, [patient.id]: { date: day, waterMl: Math.round(water * 1000), sleepHours: sleep } } }), 'Eau et sommeil notés.');
  });
  return (
    <>
      <p className="aide">Reportez ici ce que {patient.firstName} a noté à la maison.</p>
      <form className="habitudes" onSubmit={habits.onSubmit}>
        <Field label="Hydratation, en litres" className="eau">
          {(id) => <input id={id} name="eau" inputMode="decimal" required defaultValue={wellness ? (wellness.waterMl / 1000).toLocaleString('fr-FR') : ''} />}
        </Field>
        <Field label="Sommeil, en heures" className="nuit">
          {(id) => <input id={id} name="sommeil" inputMode="decimal" required defaultValue={wellness ? decimal(wellness.sleepHours) : ''} />}
        </Field>
        <p>
          <small>{wellness ? `Noté le ${fullDate(wellness.date)}` : 'Pas encore noté'}</small>
          <button type="submit" className="bouton secondaire petit">
            Noter l’eau et le sommeil
          </button>
        </p>
        {habits.problem}
      </form>
      <form className="encart livret-ajout" onSubmit={form.onSubmit}>
        <h3>Ajouter un repas au journal</h3>
        <div className="deux">
          <Field label="Jour">{(id) => <input id={id} name="date" type="date" required max={day} defaultValue={day} />}</Field>
          <Field label="Heure">{(id) => <input id={id} name="heure" type="time" required defaultValue="12:30" />}</Field>
          <Field label="Repas">
            {(id) => (
              <select id={id} name="repas" defaultValue="DEJEUNER">
                {Object.entries(SLOTS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Satiété, de 1 à 5">{(id) => <input id={id} name="satiete" type="number" min={1} max={5} required defaultValue={3} />}</Field>
        </div>
        <Field label="Ce qui a été mangé, et le ressenti">{(id) => <textarea id={id} name="texte" rows={2} required maxLength={400} />}</Field>
        <button type="submit" className="bouton petit">
          Enregistrer dans le journal
        </button>
      </form>
      {entries.slice(0, 12).map((entry) => (
        <article key={entry.id} className="encart blanc livret-entree">
          <p>
            <b>
              {SLOTS[entry.slot]} · {shortDate(entry.date)}, {hour(entry.time)}
            </b>
            <span>Satiété {entry.satiety}/5</span>
            <Withdraw label={`Retirer le repas du ${shortDate(entry.date)}, ${hour(entry.time)}`} onClick={() => act((s) => ({ ...s, diary: s.diary.filter(({ id }) => id !== entry.id) }), 'Repas retiré.')} />
          </p>
          <p>{entry.text}</p>
        </article>
      ))}
    </>
  );
}

const Withdraw = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button type="button" className="geste" aria-label={label} title="Retirer" onClick={onClick}>
    <Icon name="corbeille" />
  </button>
);

function SheetsTab({ patient }: { patient: Patient }) {
  const state = useRecords();
  const { open } = useDesk();
  const reports = patient.notes.filter((note) => note.visible && note.status === 'VALIDATED');
  const sheets = sheetsOf(state, patient).filter((sheet) => sheet.visible);
  return (
    <>
      {!reports.length && !sheets.length && <Nothing>Aucun compte rendu ni fiche dans ce livret.</Nothing>}
      {reports.map((note) => (
        <article key={note.id} className="encart">
          <p className="surtitre">Compte rendu du {shortDate(note.date)}</p>
          <Report text={note.report!} />
        </article>
      ))}
      {sheets.map((sheet) => (
        <article key={sheet.id} className="encart">
          <p className="surtitre">{sheet.category}</p>
          <h3>{sheet.title}</h3>
          {sheet.summary && <p className="discret">{sheet.summary}</p>}
          <Report text={sheetText(sheet)} />
        </article>
      ))}
      <button type="button" className="bouton secondaire petit" onClick={() => open({ kind: 'redaction', patientId: patient.id, mode: 'fiche' })}>
        <Icon name="rediger" /> Rédiger une fiche
      </button>
    </>
  );
}

function ExchangesTab({ patient }: { patient: Patient }) {
  const state = useRecords();
  const { act } = useDesk();
  const [from, setFrom] = useState<'patient' | 'cabinet'>('patient');
  const { days, start, end } = state.replyHours;
  const list = state.chat.filter((message) => message.patientId === patient.id).sort((a, b) => a.at - b.at);
  const form = useForm((field, element) => {
    act((s) => actions.addExchange(s, patient.id, from, field('texte')), 'Échange noté.');
    element.reset();
  });
  return (
    <>
      <p className="note-verte">
        <Icon name="horloge" />
        <span>
          <strong>Disponibilité de {PRACTICE.firstName} :</strong> {days}, de {hour(start)} à {hour(end)}.
        </span>
      </p>
      {!list.length && <Nothing>Aucun échange noté.</Nothing>}
      {list.length > 0 && (
        <ul className="bulles">
          {list.map((message) => (
            <li key={message.id} data-de={message.from}>
              <p>{message.body}</p>
              <small>
                {message.from === 'patient' ? patient.firstName : 'Vous'}, {moment(message.at)}
                <Withdraw label={`Retirer l’échange du ${moment(message.at)}`} onClick={() => act((s) => actions.removeExchange(s, message.id), 'Échange retiré.')} />
              </small>
            </li>
          ))}
        </ul>
      )}
      <form className="livret-ajout" onSubmit={form.onSubmit}>
        <Choice legend="Qui parle" options={[['patient', patient.firstName], ['cabinet', 'Vous']] as const} value={from} onChange={setFrom} small />
        <Field label="Noter un échange" hint="Pour garder la trace d’un appel ou d’un e-mail. Rien n’est envoyé.">
          {(id, hint) => <textarea id={id} name="texte" rows={2} required maxLength={600} aria-describedby={hint} />}
        </Field>
        <button type="submit" className="bouton petit">
          Noter
        </button>
      </form>
    </>
  );
}

// --- Les réglages, à droite ------------------------------------------------------------------------

function Contents({ patient }: { patient: Patient }) {
  const state = useRecords();
  const { act } = useDesk();
  const reports = patient.notes.filter((note) => note.status === 'VALIDATED');
  const plans = state.plans.filter((plan) => plan.patientId === patient.id);
  const sheets = sheetsOf(state, patient);
  const line = (key: string, label: string, checked: boolean, change: (checked: boolean) => (s: State) => State) => (
    <li key={key}>
      <label className="case">
        <input type="checkbox" checked={checked} onChange={(event) => act(change(event.target.checked))} />
        <span>{label}</span>
      </label>
    </li>
  );
  if (!reports.length && !plans.length && !sheets.length) return <p className="aide">Aucun compte rendu relu, plan ou fiche pour l’instant.</p>;
  return (
    <ul className="accords">
      {reports.map((note) => line(note.id, `Compte rendu du ${shortDate(note.date)}`, note.visible, (visible) => (s) => actions.updateNote(s, patient.id, note.id, { visible })))}
      {plans.map((plan) => line(plan.id, `Menu : ${plan.title}`, plan.visible, (visible) => (s) => actions.savePlan(s, { ...plan, visible })))}
      {sheets.map((sheet) => line(sheet.id, `Fiche : ${sheet.title}`, sheet.visible, (visible) => (s) => actions.saveSheet(s, { ...sheet, visible })))}
    </ul>
  );
}

function ReplyHours() {
  const { replyHours } = useRecords();
  const { act } = useDesk();
  const set = (change: Partial<State['replyHours']>) => act((s) => ({ ...s, replyHours: { ...s.replyHours, ...change } }));
  return (
    <section className="carte">
      <CardHead title="Horaires de disponibilité" about="Protégez votre équilibre vie pro / vie perso : ces horaires s’impriment au bas de chaque livret." />
      <Field label="Jours de réponse">{(id) => <input id={id} value={replyHours.days} maxLength={60} onChange={(event) => set({ days: event.target.value })} />}</Field>
      <div className="deux">
        <Field label="Début">{(id) => <input id={id} type="time" value={replyHours.start} onChange={(event) => event.target.value && set({ start: event.target.value })} />}</Field>
        <Field label="Fin">{(id) => <input id={id} type="time" value={replyHours.end} onChange={(event) => event.target.value && set({ end: event.target.value })} />}</Field>
      </div>
    </section>
  );
}

// --- La feuille imprimée -----------------------------------------------------------------------------

function Booklet({ patient, state, days, grid }: { patient: Patient; state: State; days: number; grid: boolean }) {
  const { day } = useClock();
  const plan = planOf(state, patient);
  const reports = patient.notes.filter((note) => note.visible && note.status === 'VALIDATED');
  const sheets = sheetsOf(state, patient).filter((sheet) => sheet.visible);
  const { days: when, start, end } = state.replyHours;
  return (
    <article className="document">
      <PaperHead kind="Livret de suivi">
        <p>
          <strong>Pour {fullName(patient)}</strong>
        </p>
        <small>Remis le {fullDate(day)}</small>
      </PaperHead>
      {reports.map((note) => (
        <Report key={note.id} text={note.report!} />
      ))}
      {plan && (
        <>
          <h2>{plan.title}</h2>
          {plan.description && <p>{plan.description}</p>}
          <PlanMeals plan={plan} />
          <section>
            <h2>Courses pour {days} jours</h2>
            <Groceries plan={plan} days={days} />
          </section>
        </>
      )}
      {sheets.map((sheet) => (
        <section key={sheet.id}>
          <h2>{sheet.title}</h2>
          {sheet.summary && <p>{sheet.summary}</p>}
          <Report text={sheetText(sheet)} />
        </section>
      ))}
      {grid && <EmptyWeek />}
      <footer>
        <span>
          {PRACTICE.fullName}, {PRACTICE.phone}
        </span>
        <span>
          Je réponds {when}, de {hour(start)} à {hour(end)}.
        </span>
      </footer>
    </article>
  );
}

const DAYS = OPENING_HOURS.map(({ day }) => day);
const MEALS = ['Matin', 'Midi', 'Soir'];

/** Une grille à remplir à la main : sept jours, trois repas. */
function EmptyWeek() {
  return (
    <section className="semaine-vide">
      <h2>Relevé alimentaire de la semaine</h2>
      <p>Notez ce que vous mangez, sans rien changer à vos habitudes. Ajoutez votre faim avant le repas, de&nbsp;1&nbsp;à&nbsp;5.</p>
      <table>
        <thead>
          <tr>
            <td />
            {DAYS.map((name) => (
              <th key={name} scope="col">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {MEALS.map((meal) => (
            <tr key={meal}>
              <th scope="row">{meal}</th>
              {DAYS.map((name) => (
                <td key={name} />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
