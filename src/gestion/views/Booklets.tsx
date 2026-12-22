import { type ReactNode, useState } from 'react';
import { OPENING_HOURS, PRACTICE } from '../../cabinet/practice.ts';
import * as actions from '../model/actions.ts';
import { fullDate, hour, moment, shortDate } from '../model/dates.ts';
import { parseDecimal, decimal } from '../model/numbers.ts';
import { fullName } from '../model/patients.ts';
import { newId, shoppingList } from '../model/plans.ts';
import type { MealKey, Patient, State } from '../model/types.ts';
import { go, useClock, useDesk, useRecords } from '../app/desk.tsx';
import { Choice, Field, Report, useForm } from '../ui/pieces.tsx';
import { PlanMeals } from './Plans.tsx';

const SLOTS: Record<MealKey, string> = { PETIT_DEJEUNER: 'Petit-déjeuner', DEJEUNER: 'Déjeuner', COLLATION: 'Collation', DINER: 'Dîner' };

/** Le livret : ce que la personne emporte. Rien n'est mis en ligne, il s'imprime ou s'envoie en PDF. */
export function BookletsView({ item }: { item?: string }) {
  const state = useRecords();
  const { print } = useDesk();
  const [days, setDays] = useState<'3' | '7'>('3');
  const [grid, setGrid] = useState(true);
  const people = [...state.patients].sort((a, b) => a.lastName.localeCompare(b.lastName, 'fr'));
  const patient = people.find((p) => p.id === item) ?? people.find((p) => state.plans.some((plan) => plan.patientId === p.id && plan.visible)) ?? people[0];

  if (!patient) {
    return (
      <>
        <h1>Livrets</h1>
        <p>Un livret réunit les documents remis au patient : compte rendu, menu, liste de courses, fiches. Créez d’abord un dossier.</p>
      </>
    );
  }
  const booklet = <Booklet patient={patient} state={state} days={Number(days)} grid={grid} />;
  return (
    <>
      <div className="tete">
        <div>
          <h1>Livret de {patient.firstName}</h1>
          <p className="phrase petite">Les documents à remettre après la consultation. Rien n’est mis en ligne.</p>
        </div>
        <button type="button" className="bouton" onClick={() => print(booklet)}>
          Imprimer ou enregistrer en PDF
        </button>
      </div>
      <div className="livret">
        <div className="papier">{booklet}</div>
        <div className="livret-cote">
          <Field label="Patient">
            {(id) => (
              <select id={id} value={patient.id} onChange={(event) => go(`livrets/${event.target.value}`)}>
                {people.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.lastName} {p.firstName}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Contents patient={patient} />
          <div>
            <h2>Réglages</h2>
            <Choice legend="Courses pour" options={[['3', 'Courses pour 3 jours'], ['7', '7 jours']] as const} value={days} onChange={setDays} small />
            <label className="case">
              <input type="checkbox" checked={grid} onChange={(event) => setGrid(event.target.checked)} /> Joindre une grille de la semaine à remplir
            </label>
            <ReplyHours />
          </div>
          <Diary patient={patient} />
          <Exchanges patient={patient} />
        </div>
      </div>
    </>
  );
}

function Contents({ patient }: { patient: Patient }) {
  const state = useRecords();
  const { act } = useDesk();
  const reports = patient.notes.filter((note) => note.status === 'VALIDATED');
  const plans = state.plans.filter((plan) => plan.patientId === patient.id);
  const sheets = state.sheets.filter((sheet) => sheet.patientId === patient.id || !sheet.patientId);
  const line = (key: string, label: string, checked: boolean, change: (checked: boolean) => (s: State) => State) => (
    <li key={key}>
      <label className="tache">
        <input type="checkbox" checked={checked} onChange={(event) => act(change(event.target.checked))} />
        <span>{label}</span>
      </label>
    </li>
  );
  return (
    <div>
      <h2>Dans le livret</h2>
      <ul className="lignes">
        {reports.map((note) => line(note.id, `Compte rendu du ${shortDate(note.date)}`, note.visible, (visible) => (s) => actions.updateNote(s, patient.id, note.id, { visible })))}
        {plans.map((plan) => line(plan.id, `Menu : ${plan.title}`, plan.visible, (visible) => (s) => actions.savePlan(s, { ...plan, visible })))}
        {sheets.map((sheet) => line(sheet.id, `Fiche : ${sheet.title}`, sheet.visible, (visible) => (s) => actions.saveSheet(s, { ...sheet, visible })))}
      </ul>
      {!reports.length && !plans.length && !sheets.length && <p>Aucun compte rendu relu, plan ou fiche pour l’instant.</p>}
    </div>
  );
}

function Booklet({ patient, state, days, grid }: { patient: Patient; state: State; days: number; grid: boolean }) {
  const { day } = useClock();
  const plan = state.plans.find((p) => p.patientId === patient.id && p.visible);
  const reports = patient.notes.filter((note) => note.visible && note.status === 'VALIDATED');
  const sheets = state.sheets.filter((sheet) => sheet.visible && (sheet.patientId === patient.id || !sheet.patientId));
  const courses = plan ? shoppingList(plan.slots, days) : [];
  const { days: when, start, end } = state.replyHours;
  return (
    <article className="livret-papier">
      <header>
        <h2>Livret de {patient.firstName}</h2>
        <p>{fullDate(day)}</p>
      </header>
      {reports.map((note) => (
        <Report key={note.id} text={note.report!} />
      ))}
      {plan && (
        <>
          <h3>Une journée type</h3>
          {plan.description && <p>{plan.description}</p>}
          <PlanMeals plan={plan} />
          <section>
            <h3>Courses pour {days} jours</h3>
            <ul className="courses">
              {courses.map(({ food, grams }) => (
                <li key={food.id}>
                  <span>{food.name}</span> {grams >= 1000 ? `${decimal(grams / 1000)} kg` : `${grams} g`}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
      {sheets.map((sheet) => (
        <section key={sheet.id}>
          <h3>{sheet.title}</h3>
          {sheet.summary && <p>{sheet.summary}</p>}
          <Report text={sheet.sections.map((section) => [section.heading && `### ${section.heading}`, ...section.bullets.map((line) => `- ${line}`)].join('\n')).join('\n')} />
        </section>
      ))}
      {grid && <EmptyWeek />}
      <footer>
        {PRACTICE.fullName}, {PRACTICE.phone}. Je réponds {when}, de {hour(start)} à {hour(end)}.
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
      <h3>Relevé alimentaire de la semaine</h3>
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

function ReplyHours() {
  const state = useRecords();
  const { act } = useDesk();
  const { replyHours } = state;
  const set = (change: Partial<State['replyHours']>) => act((s) => ({ ...s, replyHours: { ...s.replyHours, ...change } }));
  return (
    <details className="ajouter">
      <summary>Horaires de réponse aux messages</summary>
      <div className="rangee">
        <Field label="Jours">{(id) => <input id={id} value={replyHours.days} maxLength={60} onChange={(event) => set({ days: event.target.value })} />}</Field>
        <Field label="De">{(id) => <input id={id} type="time" value={replyHours.start} onChange={(event) => event.target.value && set({ start: event.target.value })} />}</Field>
        <Field label="À">{(id) => <input id={id} type="time" value={replyHours.end} onChange={(event) => event.target.value && set({ end: event.target.value })} />}</Field>
      </div>
    </details>
  );
}

function Folded({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2>{title}</h2>
      {children}
    </div>
  );
}

function Diary({ patient }: { patient: Patient }) {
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
    <Folded title="Carnet alimentaire">
      <p className="aide">Reportez ici les repas notés par {patient.firstName}.</p>
      {entries.length > 0 && (
        <ul className="lignes carnet">
          {entries.slice(0, 12).map((entry) => (
            <li key={entry.id}>
              <span>
                <strong>
                  {shortDate(entry.date)}, {SLOTS[entry.slot].toLowerCase()}, {hour(entry.time)}
                </strong>
                {entry.text} <span className="discret">Satiété&nbsp;{entry.satiety}&nbsp;sur&nbsp;5.</span>
              </span>
              <button type="button" className="lien discret" onClick={() => act((s) => ({ ...s, diary: s.diary.filter(({ id }) => id !== entry.id) }), 'Repas retiré.')}>
                Retirer
              </button>
            </li>
          ))}
        </ul>
      )}
      {wellness && (
        <p className="habitudes">
          Le {shortDate(wellness.date)} : {decimal(wellness.waterMl / 1000)} L d’eau et {decimal(wellness.sleepHours)} h de sommeil.
        </p>
      )}
      <details className="ajouter">
        <summary>Noter un repas</summary>
        <form className="rangee" onSubmit={form.onSubmit}>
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
          <Field label="Ce qui a été mangé" className="large">
            {(id) => <textarea id={id} name="texte" rows={2} required maxLength={400} />}
          </Field>
          <button type="submit" className="bouton">
            Noter
          </button>
        </form>
      </details>
      <details className="ajouter">
        <summary>Noter l’eau et le sommeil</summary>
        <form className="rangee" onSubmit={habits.onSubmit}>
          <Field label="Eau, en litres">{(id) => <input id={id} name="eau" inputMode="decimal" required defaultValue={wellness ? decimal(wellness.waterMl / 1000) : ''} />}</Field>
          <Field label="Sommeil, en heures">{(id) => <input id={id} name="sommeil" inputMode="decimal" required defaultValue={wellness ? decimal(wellness.sleepHours) : ''} />}</Field>
          <button type="submit" className="bouton">
            Noter
          </button>
          {habits.problem}
        </form>
      </details>
    </Folded>
  );
}

function Exchanges({ patient }: { patient: Patient }) {
  const state = useRecords();
  const { act } = useDesk();
  const [from, setFrom] = useState<'patient' | 'cabinet'>('patient');
  const list = state.chat.filter((message) => message.patientId === patient.id).sort((a, b) => a.at - b.at);
  const form = useForm((field, element) => {
    act((s) => actions.addExchange(s, patient.id, from, field('texte')), 'Échange noté.');
    element.reset();
  });
  return (
    <Folded title="Échanges entre deux séances">
      <p className="aide">Pour garder la trace d’un appel ou d’un e-mail. Rien n’est envoyé.</p>
      {list.length > 0 && (
        <ul className="lignes carnet">
          {list.map((message) => (
            <li key={message.id}>
              <span>
                <strong>
                  {message.from === 'patient' ? patient.firstName : 'Vous'}, {moment(message.at)}
                </strong>
                {message.body}
              </span>
              <button type="button" className="lien discret" onClick={() => act((s) => actions.removeExchange(s, message.id), 'Échange retiré.')}>
                Retirer
              </button>
            </li>
          ))}
        </ul>
      )}
      <details className="ajouter">
        <summary>Noter un échange</summary>
        <form className="rangee" onSubmit={form.onSubmit}>
          <Choice legend="Qui parle" options={[['patient', fullName(patient)], ['cabinet', 'Vous']] as const} value={from} onChange={setFrom} small />
          <Field label="Résumé" className="large">
            {(id) => <textarea id={id} name="texte" rows={2} required maxLength={600} />}
          </Field>
          <button type="submit" className="bouton">
            Noter
          </button>
        </form>
      </details>
    </Folded>
  );
}
