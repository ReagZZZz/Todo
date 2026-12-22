import { type ReactNode, type RefObject, useRef, useState } from 'react';
import { PRACTICE } from '../../cabinet/practice.ts';
import { Icon } from '../../ui/Icon.tsx';
import * as actions from '../model/actions.ts';
import { fullDate } from '../model/dates.ts';
import { CATEGORIES, findFood, FOODS } from '../model/foods.ts';
import { decimal } from '../model/numbers.ts';
import { fullName } from '../model/patients.ts';
import { copyPlan, DEFAULT_TARGETS, energyShares, isExcluded, matchFoods, newId, totals } from '../model/plans.ts';
import type { Day, Food, Meal, MealKey, Patient, Plan, Portion } from '../model/types.ts';
import { go, useClock, useDesk, useRecords } from '../app/desk.tsx';
import { CardHead, Chip, Choice, Field, Sure } from '../ui/pieces.tsx';
import { PaperHead } from '../ui/Paper.tsx';

const EMPTY_DAY: [MealKey, string, string][] = [
  ['PETIT_DEJEUNER', 'Petit-déjeuner', '7 h 30'],
  ['DEJEUNER', 'Déjeuner', '12 h 30'],
  ['COLLATION', 'Collation', '16 h 30'],
  ['DINER', 'Dîner', '19 h 30'],
];
const emptyPlan = (day: Day): Plan => ({
  id: newId('plan'), title: 'Nouveau plan', description: '', template: false, tags: [], season: 'Toute l’année', budget: 'Modéré', visible: false, updatedAt: day,
  slots: EMPTY_DAY.map(([key, label, time]) => ({ key, label, time, items: [] })),
});

export function PlansView({ item }: { item?: string }) {
  const state = useRecords();
  const { act, print } = useDesk();
  const { day } = useClock();
  const plan = state.plans.find(({ id }) => id === item) ?? state.plans[0];
  const patients = new Map(state.patients.map((patient) => [patient.id, patient]));
  const patient = plan?.patientId ? patients.get(plan.patientId) : undefined;
  const add = (next: Plan, message: string) => {
    act((s) => actions.savePlan(s, next), message);
    go(`plans/${next.id}`);
  };

  return (
    <>
      <div className="tete">
        <div>
          <h1>Plans alimentaires & Calculateur Ciqual</h1>
          <p className="sous-titre">Bibliothèque de journées types, ajustement instantané des portions et export PDF au nom du cabinet</p>
        </div>
        <div className="tete-gestes">
          <button type="button" className={plan ? 'bouton secondaire' : 'bouton'} onClick={() => add(emptyPlan(day), 'Plan créé.')}>
            <Icon name="plus" /> Nouveau plan
          </button>
          {plan && (
            <>
              <button type="button" className="bouton secondaire" onClick={() => add(copyPlan(plan, day), 'Plan dupliqué.')}>
                <Icon name="copier" /> Dupliquer
              </button>
              <button type="button" className="bouton" onClick={() => print(<PlanPaper plan={plan} patient={patient} />)}>
                <Icon name="imprimer" /> Imprimer / PDF
              </button>
            </>
          )}
        </div>
      </div>

      {!plan ? (
        <div className="carte vide">
          <p>
            <strong>Aucun plan pour l’instant</strong>
          </p>
          <p>Créez une journée type : elle pourra ensuite servir de modèle.</p>
        </div>
      ) : (
        <>
          <nav className="plans-choix" aria-label="Plans">
            {state.plans.map(({ id, title, template, patientId, budget, season }) => {
              const owner = patientId && patients.get(patientId);
              return (
                <a key={id} href={`#plans/${id}`} aria-current={id === plan.id ? 'page' : undefined}>
                  <strong>{title || 'Plan sans titre'}</strong>
                  <small>{[template ? 'Modèle' : owner ? fullName(owner) : 'Non attribué', budget, season].join(' · ')}</small>
                </a>
              );
            })}
          </nav>
          <PlanEditor key={plan.id} plan={plan} patient={patient} />
        </>
      )}
    </>
  );
}

function PlanEditor({ plan, patient }: { plan: Plan; patient?: Patient }) {
  const state = useRecords();
  const { act } = useDesk();
  const { day } = useClock();
  const [target, setTarget] = useState<MealKey>(plan.slots.some(({ key }) => key === 'DEJEUNER') ? 'DEJEUNER' : plan.slots[0]?.key);
  const search = useRef<HTMLInputElement>(null);
  const avoid = patient ? [...patient.allergies, ...patient.intolerances] : [];
  const save = (change: Partial<Plan>, message?: string) => act((s) => actions.savePlan(s, { ...plan, updatedAt: day, ...change }), message);
  const saveMeal = (key: MealKey, change: Partial<Meal>, message?: string) => save({ slots: plan.slots.map((slot) => (slot.key === key ? { ...slot, ...change } : slot)) }, message);
  const people = [...state.patients].sort((a, b) => a.lastName.localeCompare(b.lastName, 'fr'));
  const meal = plan.slots.find(({ key }) => key === target);

  return (
    <div className="editeur">
      <div className="pile serree">
        <section className="carte" aria-label="Réglages du plan">
          <div className="plan-infos">
            <Field label="Titre du plan" className="large">
              {(id) => <input id={id} value={plan.title} maxLength={90} onChange={(event) => save({ title: event.target.value })} />}
            </Field>
            <Field label="Patient associé">
              {(id) => (
                <select id={id} value={plan.template ? 'modele' : (plan.patientId ?? '')} onChange={(event) => save(event.target.value === 'modele' ? { template: true, patientId: undefined, visible: false } : { template: false, patientId: event.target.value || undefined, visible: !!event.target.value && plan.visible })}>
                  <option value="">Non attribué</option>
                  <option value="modele">Modèle générique</option>
                  {people.map((p) => (
                    <option key={p.id} value={p.id}>
                      {fullName(p)}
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
            <Field label="Consignes générales" className="large">
              {(id) => <textarea id={id} rows={2} value={plan.description} onChange={(event) => save({ description: event.target.value })} />}
            </Field>
          </div>
          {patient && avoid.length > 0 && (
            <p className="note-ambre">
              <span>
                <strong>Vigilance clinique ({patient.firstName}) :</strong> {[...patient.allergies.map((name) => `Allergie ${name}`), ...patient.intolerances.map((name) => `Intolérance ${name}`)].join(' · ')}
              </span>
            </p>
          )}
          <div className="actions ecartees">
            {patient ? (
              <label className="case">
                <input type="checkbox" checked={plan.visible} onChange={(event) => save({ visible: event.target.checked })} /> Dans le livret de {patient.firstName}
              </label>
            ) : (
              <span />
            )}
            <Sure
              label={
                <>
                  <Icon name="corbeille" /> Supprimer ce plan
                </>
              }
              sure="Oui, supprimer"
              className="lien effacer"
              onSure={() => {
                act((s) => actions.removePlan(s, plan.id), 'Plan supprimé.');
                go('plans');
              }}
            />
          </div>
        </section>

        {plan.slots.map((slot) => (
          <MealCard
            key={slot.key}
            slot={slot}
            avoid={avoid}
            targeted={slot.key === target}
            onTarget={() => {
              setTarget(slot.key);
              search.current?.focus();
            }}
            onChange={(change, message) => saveMeal(slot.key, change, message)}
          />
        ))}
      </div>

      <div className="pile serree editeur-cote">
        <Intake plan={plan} patient={patient} />
        {meal && <FoodBase search={search} meal={meal} avoid={avoid} onPick={(food) => saveMeal(meal.key, { items: [...meal.items, { id: newId('portion'), foodId: food.id, grams: food.defaultPortionG }] }, `${food.name} : ajouté, ${meal.label.toLowerCase()}.`)} />}
      </div>
    </div>
  );
}

function MealCard({ slot, avoid, targeted, onTarget, onChange }: { slot: Meal; avoid: string[]; targeted: boolean; onTarget: () => void; onChange: (change: Partial<Meal>, message?: string) => void }) {
  const sum = totals(slot.items);
  const setGrams = (id: string, grams: number) => onChange({ items: slot.items.map((item) => (item.id === id ? { ...item, grams: Math.min(2000, Math.max(0, grams)) } : item)) });
  return (
    <section className="carte repas" data-cible={targeted || undefined} aria-label={slot.label}>
      <div className="repas-tete">
        <h2>
          {slot.label} <span>{slot.time}</span>
        </h2>
        <div>
          <strong className="puce carree">
            {Math.round(sum.kcal)} kcal · P {Math.round(sum.protein)} g
          </strong>
          <button type="button" className={targeted ? 'bouton petit' : 'bouton secondaire petit'} aria-pressed={targeted} aria-label={`${targeted ? 'Repas actif' : 'Ajouter ici'} : ${slot.label}`} onClick={onTarget}>
            {targeted ? 'Repas actif' : 'Ajouter ici'} <Icon name="plus" />
          </button>
        </div>
        <textarea rows={1} aria-label={`Conseil pour ${slot.label.toLowerCase()}`} placeholder="Un conseil pour ce repas" maxLength={200} value={slot.notes ?? ''} onChange={(event) => onChange({ notes: event.target.value })} />
      </div>
      {slot.items.length ? (
        <ul className="portions">
          {slot.items.map((item) => {
            const food = findFood(item.foodId);
            return food && <PortionLine key={item.id} item={item} food={food} excluded={isExcluded(food, avoid)} onGrams={(grams) => setGrams(item.id, grams)} onRemove={() => onChange({ items: slot.items.filter(({ id }) => id !== item.id) }, `${food.name} : retiré.`)} />;
          })}
        </ul>
      ) : (
        <p className="encart uni repas-vide">Aucun aliment dans ce repas. Choisissez-en un dans la base Ciqual.</p>
      )}
    </section>
  );
}

function PortionLine({ item, food, excluded, onGrams, onRemove }: { item: Portion; food: Food; excluded: boolean; onGrams: (grams: number) => void; onRemove: () => void }) {
  const share = (value: number) => decimal((value * item.grams) / 100);
  return (
    <li className="encart">
      <div>
        <p>
          <strong>{food.name}</strong>
          {excluded && (
            <Chip tone="rouge" icon="attention" square>
              À éviter
            </Chip>
          )}
        </p>
        <small>
          {Math.round((food.kcal * item.grams) / 100)} kcal · P {share(food.protein)} g · G {share(food.carbs)} g · L {share(food.fat)} g · Repère : {food.portionHint}
        </small>
      </div>
      <div className="grammes">
        <button type="button" aria-label={`Dix grammes de moins, ${food.name}`} onClick={() => onGrams(item.grams - 10)}>
          <Icon name="moins" />
        </button>
        <input inputMode="numeric" aria-label={`Grammes, ${food.name}`} value={item.grams} onChange={(event) => onGrams(Number(event.target.value.replace(/\D/g, '')))} />
        <span>g</span>
        <button type="button" aria-label={`Dix grammes de plus, ${food.name}`} onClick={() => onGrams(item.grams + 10)}>
          <Icon name="plus" />
        </button>
        <button type="button" className="geste" aria-label={`Retirer ${food.name}`} title="Retirer" onClick={onRemove}>
          <Icon name="corbeille" />
        </button>
      </div>
    </li>
  );
}

function Intake({ plan, patient }: { plan: Plan; patient?: Patient }) {
  const sum = totals(plan.slots.flatMap((slot) => slot.items));
  const targets = patient?.targets ?? DEFAULT_TARGETS;
  const [p, c, f] = energyShares(sum);
  const macros: [string, number, number, string][] = [
    ['Protéines', sum.protein, targets.proteinG, 'proteines'],
    ['Glucides', sum.carbs, targets.carbsG, 'glucides'],
    ['Lipides', sum.fat, targets.fatG, 'lipides'],
    ['Fibres', sum.fiber, targets.fiberG, 'fibres'],
  ];
  const micros: [string, string][] = [
    ['Fer', `${decimal(sum.ironMg)} mg`],
    ['Calcium', `${Math.round(sum.calciumMg)} mg`],
    ['Vit. D', `${decimal(sum.vitDUg)} µg`],
    ['Oméga-3', `${decimal(sum.omega3G)} g`],
  ];
  return (
    <section className="carte apports" aria-label="Bilan nutritionnel">
      <CardHead title="Bilan nutritionnel instantané" icon="couverts">
        <strong className="apports-kcal">
          {Math.round(sum.kcal)} / {targets.kcal} kcal
        </strong>
      </CardHead>
      <div>
        <Gauge share={sum.kcal / targets.kcal} />
        <p className="apports-aet">
          <span>Répartition AET :</span>
          <span>
            Prot. {p} % · Gluc. {c} % · Lip. {f} %
          </span>
        </p>
      </div>
      <dl className="macros">
        {macros.map(([label, value, goal, name]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              {Math.round(value)} / {goal} g
            </dd>
            <Gauge share={value / goal} name={name} />
          </div>
        ))}
      </dl>
      <div className="suite">
        <h3 className="petit-titre">Micronutriments clés (Ciqual)</h3>
        <dl className="micros">
          {micros.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <p className="aide">
        {patient ? `Comparé aux objectifs de ${patient.firstName}.` : 'Comparé à des repères courants : ce plan n’est pas attribué.'} Valeurs indicatives.
      </p>
    </section>
  );
}

/** Les chiffres sont écrits à côté : la barre ne fait que les montrer. */
const Gauge = ({ share, name }: { share: number; name?: string }) => (
  <div className="jauge" data-macro={name} aria-hidden="true">
    <span style={{ width: `${Math.min(100, Math.round((share || 0) * 100))}%` }} />
  </div>
);

function FoodBase({ search, meal, avoid, onPick }: { search: RefObject<HTMLInputElement | null>; meal: Meal; avoid: string[]; onPick: (food: Food) => void }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const found = matchFoods(query, category);
  return (
    <section className="carte base" aria-label="Base alimentaire Ciqual">
      <CardHead title="Base alimentaire Ciqual">
        <Chip>Ajout dans : {meal.label}</Chip>
      </CardHead>
      <div className="champ loupe">
        <label className="lecteur" htmlFor="recherche-aliment">
          Rechercher un aliment
        </label>
        <Icon name="loupe" />
        <input id="recherche-aliment" ref={search} type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher un aliment (saumon, lentilles…)" />
      </div>
      <div className="defile">
        <Choice legend="Famille d’aliments" options={[['', 'Tous'], ...CATEGORIES.map((name) => [name, name] as const)]} value={category} onChange={setCategory} small />
      </div>
      <p className="lecteur" role="status">
        {found.length ? `${found.length} aliments sur ${FOODS.length}` : 'Aucun aliment'}
      </p>
      {found.length ? (
        <ul className="aliments">
          {found.map((food) => (
            <li key={food.id}>
              <p>
                {food.name}
                {isExcluded(food, avoid) && <strong className="alerte"> à éviter</strong>}
                <small>
                  {food.kcal} kcal/100 g · P {decimal(food.protein)} g · F {decimal(food.fiber)} g · {food.portionHint}
                </small>
              </p>
              <button type="button" className="bouton petit pale" aria-label={`Ajouter ${food.defaultPortionG} g : ${food.name}`} onClick={() => onPick(food)}>
                <Icon name="plus" /> {food.defaultPortionG} g
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="discret">Aucun aliment ne correspond. La base en contient {FOODS.length}.</p>
      )}
    </section>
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
                return (
                  food && (
                    <li key={item.id}>
                      <span>{food.name}</span> <span>{item.grams === food.defaultPortionG ? food.portionHint : `${item.grams} g`}</span>
                    </li>
                  )
                );
              })}
            </ul>
            {slot.notes && <p>Conseil : {slot.notes}</p>}
          </section>
        ))}
    </div>
  );
}

function PlanPaper({ plan, patient }: { plan: Plan; patient?: Patient }) {
  const sum = totals(plan.slots.flatMap((slot) => slot.items));
  const line = (label: string, value: ReactNode) => (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
  return (
    <article className="document">
      <PaperHead kind="Programme alimentaire personnalisé">
        {patient && (
          <p>
            <strong>Pour {fullName(patient)}</strong>
          </p>
        )}
        <small>Mis à jour le {fullDate(plan.updatedAt)}</small>
      </PaperHead>
      <h2>{plan.title}</h2>
      {plan.description && <p>{plan.description}</p>}
      <dl className="papier-apports">
        {line('Énergie', `${Math.round(sum.kcal)} kcal`)}
        {line('Protéines', `${Math.round(sum.protein)} g`)}
        {line('Glucides', `${Math.round(sum.carbs)} g`)}
        {line('Lipides', `${Math.round(sum.fat)} g`)}
        {line('Fibres', `${Math.round(sum.fiber)} g`)}
      </dl>
      <PlanMeals plan={plan} />
      <footer>
        <span>Document établi par votre {PRACTICE.title}.</span> <span>{PRACTICE.phone}</span>
      </footer>
    </article>
  );
}
