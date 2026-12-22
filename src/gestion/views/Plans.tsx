import { useState } from 'react';
import { PRACTICE } from '../../cabinet/practice.ts';
import * as actions from '../model/actions.ts';
import { fullDate, shortDate } from '../model/dates.ts';
import { CATEGORIES, findFood, FOODS } from '../model/foods.ts';
import { decimal } from '../model/numbers.ts';
import { fullName } from '../model/patients.ts';
import { copyPlan, DEFAULT_TARGETS, energyShares, isExcluded, newId, totals } from '../model/plans.ts';
import type { Food, Meal, MealKey, Patient, Plan, Portion } from '../model/types.ts';
import { go, useClock, useDesk, useRecords } from '../app/desk.tsx';
import { Field, Sure } from '../ui/pieces.tsx';

const EMPTY_DAY: [MealKey, string, string][] = [
  ['PETIT_DEJEUNER', 'Petit-déjeuner', '7 h 30'],
  ['DEJEUNER', 'Déjeuner', '12 h 30'],
  ['COLLATION', 'Collation', '16 h 30'],
  ['DINER', 'Dîner', '19 h 30'],
];

export function PlansView({ item }: { item?: string }) {
  const state = useRecords();
  const plan = state.plans.find(({ id }) => id === item);
  return plan ? <PlanEditor plan={plan} /> : <PlanList />;
}

function PlanList() {
  const state = useRecords();
  const { act } = useDesk();
  const { day } = useClock();
  const names = new Map(state.patients.map((patient) => [patient.id, fullName(patient)]));
  const create = () => {
    const plan: Plan = { id: newId('plan'), title: 'Nouveau plan', description: '', template: false, tags: [], season: 'Toute l’année', budget: 'Modéré', visible: false, updatedAt: day, slots: EMPTY_DAY.map(([key, label, time]) => ({ key, label, time, items: [] })) };
    act((s) => actions.savePlan(s, plan));
    go(`plans/${plan.id}`);
  };
  const table = (plans: Plan[], who: boolean) => (
    <table className="tableau empile plans">
      <thead>
        <tr>
          <th scope="col">Plan</th>
          <th scope="col">Pour</th>
          <th scope="col">Saison</th>
          <th scope="col" className="nombre">
            Énergie
          </th>
          <th scope="col">Modifié</th>
        </tr>
      </thead>
      <tbody>
        {plans.map((plan) => (
          <tr key={plan.id}>
            <th scope="row">
              <a href={`#plans/${plan.id}`}>{plan.title}</a>
            </th>
            <td data-label="Pour">{who ? (plan.patientId ? names.get(plan.patientId) : <span className="discret">personne encore</span>) : plan.tags.join(', ')}</td>
            <td data-label="Saison">{plan.season}</td>
            <td data-label="Énergie" className="nombre">
              {decimal(Math.round(totals(plan.slots.flatMap((slot) => slot.items)).kcal))} kcal
            </td>
            <td data-label="Modifié">{shortDate(plan.updatedAt)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
  const templates = state.plans.filter((plan) => plan.template);
  const others = state.plans.filter((plan) => !plan.template);
  return (
    <>
      <div className="tete">
        <h1>Plans</h1>
        <button type="button" className="bouton" onClick={create}>
          Nouveau plan
        </button>
      </div>
      {others.length > 0 ? table(others, true) : <p>Aucun plan pour l’instant. Partez d’une page blanche ou d’un modèle.</p>}
      {templates.length > 0 && (
        <section className="espace">
          <h2>Modèles</h2>
          {table(templates, false)}
        </section>
      )}
    </>
  );
}

function PlanEditor({ plan }: { plan: Plan }) {
  const state = useRecords();
  const { act, print } = useDesk();
  const { day } = useClock();
  const patient = state.patients.find((p) => p.id === plan.patientId);
  const avoid = patient ? [...patient.allergies, ...patient.intolerances] : [];
  const save = (change: Partial<Plan>, message?: string) => act((s) => actions.savePlan(s, { ...plan, updatedAt: day, ...change }), message);
  const setItems = (key: MealKey, items: Portion[], message?: string) => save({ slots: plan.slots.map((slot) => (slot.key === key ? { ...slot, items } : slot)) }, message);
  const people = [...state.patients].sort((a, b) => a.lastName.localeCompare(b.lastName, 'fr'));

  return (
    <>
      <h1 className="lecteur">{plan.title || 'Plan sans titre'}</h1>
      <p>
        <a href="#plans">Tous les plans</a>
      </p>
      <div className="tete">
        <div className="champ titre">
          <label className="lecteur" htmlFor="titre-plan">
            Titre du plan
          </label>
          <textarea id="titre-plan" rows={1} value={plan.title} maxLength={90} onChange={(event) => save({ title: event.target.value.replace(/\s*\n\s*/g, ' ') })} />
        </div>
        <div className="tete-actions">
          <button
            type="button"
            className="lien"
            onClick={() => {
              const copy = copyPlan(plan, day);
              act((s) => actions.savePlan(s, copy), 'Plan copié.');
              go(`plans/${copy.id}`);
            }}
          >
            Copier
          </button>
          <Sure
            label="Supprimer"
            sure="Oui, supprimer"
            onSure={() => {
              act((s) => actions.removePlan(s, plan.id), 'Plan supprimé.');
              go('plans');
            }}
          />
          <button type="button" className="bouton" onClick={() => print(<PlanPaper plan={plan} patient={patient} />)}>
            Imprimer
          </button>
        </div>
      </div>

      <div className="plan">
        <div>
          <div className="plan-infos">
            <Field label="Pour">
              {(id) => (
                <select id={id} value={plan.template ? 'modele' : (plan.patientId ?? '')} onChange={(event) => save(event.target.value === 'modele' ? { template: true, patientId: undefined, visible: false } : { template: false, patientId: event.target.value || undefined, visible: !!event.target.value && plan.visible })}>
                  <option value="">Personne encore</option>
                  <option value="modele">Modèle à réutiliser</option>
                  {people.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.lastName} {p.firstName}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="Saison">
              {(id) => (
                <select id={id} value={plan.season} onChange={(event) => save({ season: event.target.value })}>
                  {[...new Set([plan.season, 'Toute l’année', 'Printemps', 'Été', 'Automne', 'Hiver'])].map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="Budget">
              {(id) => (
                <select id={id} value={plan.budget} onChange={(event) => save({ budget: event.target.value as Plan['budget'] })}>
                  {['Économique', 'Modéré', 'Confort'].map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="Mot d’introduction" optional className="large">
              {(id) => <textarea id={id} rows={2} value={plan.description} onChange={(event) => save({ description: event.target.value })} />}
            </Field>
            {patient && (
              <label className="case large">
                <input type="checkbox" checked={plan.visible} onChange={(event) => save({ visible: event.target.checked })} /> Dans le livret de {patient.firstName}
              </label>
            )}
          </div>
          {avoid.length > 0 && (
            <p className="eviter">
              <strong>À éviter</strong> {avoid.join(', ')}
            </p>
          )}

          <div className="repas-liste">
            {plan.slots.map((slot) => (
              <MealBlock key={slot.key} slot={slot} avoid={avoid} onItems={(items, message) => setItems(slot.key, items, message)} onNotes={(notes) => save({ slots: plan.slots.map((s) => (s.key === slot.key ? { ...s, notes } : s)) })} />
            ))}
          </div>
        </div>
        <Intake plan={plan} patient={patient} />
      </div>
    </>
  );
}

function MealBlock({ slot, avoid, onItems, onNotes }: { slot: Meal; avoid: string[]; onItems: (items: Portion[], message?: string) => void; onNotes: (notes: string) => void }) {
  const setGrams = (id: string, grams: number) => onItems(slot.items.map((item) => (item.id === id ? { ...item, grams: Math.min(2000, Math.max(0, grams)) } : item)));
  return (
    <section className="repas-bloc" aria-label={slot.label}>
      <h2>
        <span>{slot.label}</span>
      </h2>
      <table className="tableau serre">
        <tbody>
          {slot.items.map((item) => {
            const food = findFood(item.foodId);
            if (!food) return null;
            return (
              <tr key={item.id}>
                <th scope="row">
                  {food.name}
                  {isExcluded(food, avoid) && <strong className="accent"> à éviter</strong>}
                  <span className="discret">{item.grams === food.defaultPortionG ? food.portionHint : `repère : ${food.portionHint}`}</span>
                </th>
                <td className="grammes">
                  <button type="button" aria-label={`Dix grammes de moins, ${food.name}`} onClick={() => setGrams(item.id, item.grams - 10)}>
                    −
                  </button>
                  <input inputMode="numeric" aria-label={`Grammes, ${food.name}`} value={item.grams} onChange={(event) => setGrams(item.id, Number(event.target.value.replace(/\D/g, '')))} />
                  <button type="button" aria-label={`Dix grammes de plus, ${food.name}`} onClick={() => setGrams(item.id, item.grams + 10)}>
                    +
                  </button>
                  <span>g</span>
                </td>
                <td className="nombre discret">{Math.round((food.kcal * item.grams) / 100)} kcal</td>
                <td className="nombre">
                  <button type="button" className="lien discret" aria-label={`Retirer ${food.name}`} onClick={() => onItems(slot.items.filter(({ id }) => id !== item.id), `${food.name} : retiré.`)}>
                    Retirer
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="repas-pied">
        <FoodPicker meal={slot.label} avoid={avoid} onPick={(food) => onItems([...slot.items, { id: newId('portion'), foodId: food.id, grams: food.defaultPortionG }])} />
        <textarea className="repas-conseil" rows={1} aria-label={`Conseil pour ${slot.label.toLowerCase()}`} placeholder="Un conseil pour ce repas" maxLength={200} value={slot.notes ?? ''} onChange={(event) => onNotes(event.target.value)} />
      </div>
    </section>
  );
}

function FoodPicker({ meal, avoid, onPick }: { meal: string; avoid: string[]; onPick: (food: Food) => void }) {
  return (
    <select className="saut" aria-label={`Ajouter un aliment, ${meal.toLowerCase()}`} value="" onChange={(event) => onPick(findFood(event.target.value)!)}>
      <option value="">Ajouter un aliment</option>
      {CATEGORIES.map((category) => (
        <optgroup key={category} label={category}>
          {FOODS.filter((food) => food.category === category).map((food) => (
            <option key={food.id} value={food.id}>
              {food.name}
              {isExcluded(food, avoid) ? ' (à éviter)' : ''}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}

function Intake({ plan, patient }: { plan: Plan; patient?: Patient }) {
  const [micros, setMicros] = useState(false);
  const sum = totals(plan.slots.flatMap((slot) => slot.items));
  const targets = patient?.targets ?? DEFAULT_TARGETS;
  const [p, c, f] = energyShares(sum);
  const lines: [string, number, number, string][] = [
    ['Énergie', sum.kcal, targets.kcal, 'kcal'],
    ['Protéines', sum.protein, targets.proteinG, 'g'],
    ['Glucides', sum.carbs, targets.carbsG, 'g'],
    ['Lipides', sum.fat, targets.fatG, 'g'],
    ['Fibres', sum.fiber, targets.fiberG, 'g'],
  ];
  return (
    <aside className="apports" aria-label="Apports de la journée">
      <h2>Sur la journée</h2>
      <p className="aide">{patient ? `Comparé aux repères de ${patient.firstName}.` : 'Comparé à des repères courants, faute de patient.'}</p>
      <table>
        <tbody>
          {lines.map(([label, value, target, unit]) => {
            const share = target ? value / target : 0;
            return (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td>
                  {decimal(Math.round(value))} <span className="discret">sur {decimal(target)} {unit}</span>
                  {/* La barre va jusqu'à 125 % du repère ; le trait marque le repère. */}
                  <span className="jauge" aria-hidden="true">
                    <span style={{ width: `${Math.min(100, share * 80)}%` }} />
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p>
        L’énergie vient à {p} % des protéines, {c} % des glucides et {f} % des lipides.
      </p>
      <button type="button" className="lien" aria-expanded={micros} onClick={() => setMicros(!micros)}>
        {micros ? 'Masquer' : 'Voir'} le fer, le calcium, la vitamine D et les oméga-3
      </button>
      {micros && (
        <dl className="definitions serrees">
          <div>
            <dt>Fer</dt>
            <dd>{decimal(sum.ironMg)} mg</dd>
          </div>
          <div>
            <dt>Calcium</dt>
            <dd>{Math.round(sum.calciumMg)} mg</dd>
          </div>
          <div>
            <dt>Vitamine D</dt>
            <dd>{decimal(sum.vitDUg)} µg</dd>
          </div>
          <div>
            <dt>Oméga-3</dt>
            <dd>{decimal(sum.omega3G)} g</dd>
          </div>
        </dl>
      )}
      <p className="aide">Calcul fait sur 34 aliments repris de la table Ciqual. Un ordre de grandeur, pas une mesure.</p>
    </aside>
  );
}

export function PlanMeals({ plan }: { plan: Plan }) {
  return (
    <div className="menu-papier">
      {plan.slots
        .filter((slot) => slot.items.length)
        .map((slot) => (
          <section key={slot.key}>
            <h4>
              {slot.label} <span>{slot.time}</span>
            </h4>
            <ul>
              {slot.items.map((item) => {
                const food = findFood(item.foodId);
                return food && <li key={item.id}>{food.name}, {item.grams === food.defaultPortionG ? food.portionHint : `${item.grams} g`}</li>;
              })}
            </ul>
            {slot.notes && <p>{slot.notes}</p>}
          </section>
        ))}
    </div>
  );
}

function PlanPaper({ plan, patient }: { plan: Plan; patient?: Patient }) {
  const { day } = useClock();
  return (
    <article>
      <h2>{plan.title}</h2>
      <p>
        {patient ? `Pour ${fullName(patient)}, le ${fullDate(day)}. ` : ''}
        {plan.description}
      </p>
      <PlanMeals plan={plan} />
      <footer>
        {PRACTICE.fullName}, {PRACTICE.title}. {PRACTICE.street}, {PRACTICE.postalCode} {PRACTICE.city}. {PRACTICE.phone}
      </footer>
    </article>
  );
}
