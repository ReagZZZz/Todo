import { type ReactNode, useState } from 'react';
import { PRACTICE } from '../../cabinet/practice.ts';
import { Icon, type IconName } from '../../ui/Icon.tsx';
import * as actions from '../model/actions.ts';
import { fullDate, hour, longDate } from '../model/dates.ts';
import { decimal, euros, parseDecimal, signed } from '../model/numbers.ts';
import { ageAt, bmi, CONSENTS, followUp, fullName, hasConsent, latest, nextVisit } from '../model/patients.ts';
import { copyPlan, totals } from '../model/plans.ts';
import type { ConsentKind, LabResult, Measurement, Note, Patient, VisitKind } from '../model/types.ts';
import { go, useClock, useDesk, useRecords } from '../app/desk.tsx';
import { InvoiceChip, InvoiceForm } from '../panels/InvoicePanels.tsx';
import { Chart, type Point } from '../ui/Chart.tsx';
import { PaperHead } from '../ui/Paper.tsx';
import { CardHead, Chip, Choice, Field, Report, Sure, type Tone, useForm } from '../ui/pieces.tsx';
import { Consents, CopyButton } from '../ui/Rights.tsx';
import { Avoid, Initials, STAGE } from './Patients.tsx';

const TABS: [string, string, IconName][] = [
  ['bilan', 'Bilan & Antécédents', 'bilan'],
  ['suivi', 'Suivi & Courbes', 'courbe'],
  ['plans', 'Plans & Conseils', 'couverts'],
  ['honoraires', 'Facturation', 'facture'],
];

export function PatientView({ item, part }: { item?: string; part?: string }) {
  const state = useRecords();
  const { day } = useClock();
  const { open } = useDesk();
  const patient = state.patients.find((p) => p.id === item);
  if (!patient) {
    return (
      <div className="carte vide">
        <h1>Dossier introuvable</h1>
        <p>
          Il a peut-être été effacé. <a href="#patients">Retour aux patients</a>
        </p>
      </div>
    );
  }
  const tab = TABS.some(([id]) => id === part) ? part : 'bilan';

  return (
    <>
      <div className="tete milieu">
        <a className="retour" href="#patients">
          <Icon name="gauche" /> Retour aux patients
        </a>
        <div className="tete-gestes">
          <button type="button" className="bouton secondaire petit" onClick={() => open({ kind: 'patient', patient })}>
            <Icon name="modifier" /> Modifier
          </button>
          <button type="button" className="bouton secondaire petit" onClick={() => open({ kind: 'rendez-vous', patientId: patient.id })}>
            <Icon name="agenda" /> Rendez-vous
          </button>
          <button type="button" className="bouton petit" onClick={() => open({ kind: 'redaction', patientId: patient.id })}>
            <Icon name="rediger" /> Rédiger pour {patient.firstName}
          </button>
        </div>
      </div>

      <div className="carte">
        <Identity patient={patient} />
        <nav className="onglets" aria-label="Dossier">
          {TABS.map(([id, label, icon]) => (
            <a key={id} href={`#patient/${patient.id}/${id}`} aria-current={tab === id ? 'page' : undefined}>
              <Icon name={icon} /> {label}
            </a>
          ))}
        </nav>
      </div>

      {tab === 'bilan' && <Overview patient={patient} day={day} />}
      {tab === 'suivi' && <FollowUpTab patient={patient} day={day} />}
      {tab === 'plans' && <PlansAndSheets patient={patient} day={day} />}
      {tab === 'honoraires' && <Bills patient={patient} />}
    </>
  );
}

function Identity({ patient }: { patient: Patient }) {
  const state = useRecords();
  const { day, minutes } = useClock();
  const age = ageAt(patient.birthDate, day);
  const stage = STAGE[followUp(patient, state.appointments, day)];
  const next = nextVisit(patient, state.appointments, day, minutes);
  const [first, last] = [patient.measurements[0], latest(patient)];
  const about = [age !== null && `${age} ans`, { F: 'Femme', M: 'Homme', '': '' }[patient.sex]].filter(Boolean).join(' · ');
  const index = last && bmi(last.weightKg, last.heightCm);
  return (
    <div className="identite">
      <Initials patient={patient} large />
      <div>
        <div className="identite-nom">
          <h1>{fullName(patient)}</h1>
          {about && <Chip>{about}</Chip>}
          <Chip tone={stage.tone}>{stage.label}</Chip>
        </div>
        {patient.goal && <p>{patient.goal}</p>}
        <p className="contacts">
          {patient.email && (
            <a href={`mailto:${encodeURIComponent(patient.email)}`}>
              <Icon name="courriel" /> {patient.email}
            </a>
          )}
          {patient.phone && (
            <a href={`tel:${patient.phone.replace(/\s/g, '')}`}>
              <Icon name="telephone" /> {patient.phone}
            </a>
          )}
          <span>
            <Icon name="agenda" /> {next ? `Prochain rendez-vous ${longDate(next.date)} à ${hour(next.start)}` : 'Aucun rendez-vous prévu'}
          </span>
        </p>
        <Avoid patient={patient} named />
      </div>
      {last && (
        <dl className="reperes-corps">
          <Snapshot label="Poids actuel" value={`${decimal(last.weightKg)} kg`}>
            {first !== last && `${signed(last.weightKg - first.weightKg)} kg depuis J0`}
          </Snapshot>
          <Snapshot label="IMC" value={index ? decimal(index) : '–'} plain>
            {last.heightCm} cm
          </Snapshot>
          <Snapshot label="Tour de taille" value={last.waistCm ? `${decimal(last.waistCm)} cm` : '–'}>
            {last.waistCm && first.waistCm && first !== last ? `${signed(last.waistCm - first.waistCm)} cm` : ''}
          </Snapshot>
        </dl>
      )}
    </div>
  );
}

const Snapshot = ({ label, value, plain, children }: { label: string; value: string; plain?: boolean; children: ReactNode }) => (
  <div className="encart">
    <dt>{label}</dt>
    <dd>
      <strong>{value}</strong>
      <span className={plain ? '' : 'baisse'}>{children}</span>
    </dd>
  </div>
);

// --- Bilan & Antécédents -------------------------------------------------------------------

function Overview({ patient, day }: { patient: Patient; day: string }) {
  const { targets } = patient;
  const lines: [string, string][] = [
    ['Énergie cible', `${decimal(targets.kcal)} kcal`],
    ['Protéines', `${targets.proteinG} g`],
    ['Glucides', `${targets.carbsG} g`],
    ['Lipides', `${targets.fatG} g`],
    ['Fibres alimentaires', `${targets.fiberG} g`],
  ];
  return (
    <div className="colonnes">
      <div className="pile">
        <section className="carte">
          <CardHead title="Antécédents médicaux & contexte clinique" />
          <p className="long">{patient.history || <Missing />}</p>
          <div className="deux">
            <div className="encart uni">
              <h3>Traitements & compléments</h3>
              <p>{patient.medications || <Missing />}</p>
            </div>
            <div className="encart uni">
              <h3>Préférences & habitudes</h3>
              {patient.preferences.length > 0 ? (
                <p className="puces">
                  {patient.preferences.map((name) => (
                    <span key={name} className="puce carree blanche">
                      {name}
                    </span>
                  ))}
                </p>
              ) : (
                <p>
                  <Missing />
                </p>
              )}
            </div>
          </div>
        </section>
        <Labs patient={patient} day={day} />
      </div>

      <div className="pile">
        <section className="carte">
          <CardHead title="Objectifs nutritionnels journaliers" />
          <dl className="paires">
            {lines.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <div className="suite">
            <h3 className="petit-titre">Objectifs comportementaux</h3>
            {patient.goals.length > 0 ? (
              <ul className="coches">
                {patient.goals.map((goal) => (
                  <li key={goal}>
                    <Icon name="fait" /> {goal}
                  </li>
                ))}
              </ul>
            ) : (
              <p>
                <Missing />
              </p>
            )}
          </div>
        </section>
        <Rights patient={patient} />
      </div>
    </div>
  );
}

const Missing = () => <span className="discret">Non renseigné</span>;

const LAB_STATUS: Record<LabResult['status'], [string, Tone]> = { NORMAL: ['Normal', 'sauge'], LOW: ['Limite basse', 'ambre'], HIGH: ['Élevé', 'rouge'] };

function Labs({ patient, day }: { patient: Patient; day: string }) {
  const { act } = useDesk();
  const [adding, setAdding] = useState(false);
  const form = useForm((field, element) => {
    act((s) => actions.addLab(s, patient.id, { label: field('nom'), value: field('valeur'), unit: field('unite'), reference: field('norme'), date: field('date'), status: field('etat') as LabResult['status'] }), 'Résultat ajouté.');
    element.reset();
  });
  const box = (name: string, label: string, props: Record<string, unknown> = {}) => (
    <Field label={label}>{(id) => <input id={id} name={name} autoComplete="off" maxLength={60} required {...props} />}</Field>
  );
  return (
    <section className="carte">
      <CardHead title="Bilans biologiques récents">
        <button type="button" className="bouton secondaire petit" aria-expanded={adding} onClick={() => setAdding(!adding)}>
          <Icon name="plus" /> Résultat
        </button>
      </CardHead>
      {adding && (
        <form className="saisie" onSubmit={form.onSubmit}>
          {box('nom', 'Marqueur', { placeholder: 'Ferritine' })}
          {box('valeur', 'Résultat', { placeholder: '24' })}
          {box('unite', 'Unité', { placeholder: 'µg/L' })}
          {box('norme', 'Valeurs de référence', { placeholder: '30 à 150' })}
          {box('date', 'Date', { type: 'date', defaultValue: day, max: day })}
          <Field label="Interprétation">
            {(id) => (
              <select id={id} name="etat" defaultValue="NORMAL">
                {Object.entries(LAB_STATUS).map(([key, [label]]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <button type="submit" className="bouton">
            Enregistrer
          </button>
        </form>
      )}
      {patient.labs.length > 0 ? (
        <table className="tableau empile">
          <thead>
            <tr>
              <th scope="col">Marqueur</th>
              <th scope="col">Résultat</th>
              <th scope="col">Valeurs de réf.</th>
              <th scope="col">Date</th>
              <th scope="col">Interprétation</th>
              <th scope="col">
                <span className="lecteur">Retirer</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {patient.labs.map((lab) => (
              <tr key={lab.id}>
                <th scope="row">{lab.label}</th>
                <td data-label="Résultat">
                  <strong>
                    {lab.value} {lab.unit}
                  </strong>
                </td>
                <td data-label="Valeurs de réf.">{lab.reference}</td>
                <td data-label="Date">{fullDate(lab.date)}</td>
                <td data-label="Interprétation">
                  <Chip tone={LAB_STATUS[lab.status][1]}>{LAB_STATUS[lab.status][0]}</Chip>
                </td>
                <td className="tableau-geste">
                  <Remove label={`Retirer ${lab.label}`} onClick={() => act((s) => actions.removeLab(s, patient.id, lab.id), 'Résultat retiré.')} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="discret">Aucun bilan biologique enregistré pour le moment.</p>
      )}
    </section>
  );
}

const Remove = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button type="button" className="geste" aria-label={label} title="Retirer" onClick={onClick}>
    <Icon name="corbeille" />
  </button>
);

function Rights({ patient }: { patient: Patient }) {
  const state = useRecords();
  const { act } = useDesk();
  const kinds = Object.entries(CONSENTS) as [ConsentKind, string][];
  const bills = state.invoices.filter((invoice) => invoice.patientId === patient.id).length;
  return (
    <section className="carte">
      <CardHead title="Droits RGPD du patient" icon="bouclier" about={`${kinds.filter(([kind]) => hasConsent(patient, kind)).length}/${kinds.length} consentements actifs.`} />
      <Consents patient={patient} />
      <div className="empiles">
        <CopyButton patient={patient}>
          <Icon name="telecharger" /> Exporter le dossier complet (JSON)
        </CopyButton>
        <p className="aide">L’export contient aussi vos notes de séance : à relire avant de le remettre.</p>
        <Sure
          label={
            <>
              <Icon name="corbeille" /> Exercer le droit à l’effacement
            </>
          }
          sure={`Oui, effacer le dossier de ${patient.firstName}`}
          className="lien effacer"
          onSure={() => {
            act((s) => actions.erasePatient(s, patient.id), `Dossier effacé.${bills ? ' Les notes d’honoraires restent, la loi l’impose.' : ''}`);
            go('patients');
          }}
        />
      </div>
    </section>
  );
}

// --- Suivi & Courbes --------------------------------------------------------------------------

function FollowUpTab({ patient, day }: { patient: Patient; day: string }) {
  const state = useRecords();
  const today = patient.notes.find((note) => note.date === day);
  const validated = patient.notes.find((note) => note.status === 'VALIDATED');
  const visit = state.appointments.find((a) => a.patientId === patient.id && a.date === day);
  const older = patient.notes.filter((note) => note !== today && (note.text.trim() || note.report));
  return (
    <>
      <Measurements patient={patient} day={day} />
      <div className="colonnes egales">
        <LiveNotes patient={patient} day={day} today={today} kind={today?.kind ?? visit?.type ?? 'Suivi'} />
        <LastReport patient={patient} note={validated} />
      </div>
      {older.length > 0 && (
        <section className="carte">
          <CardHead title="Séances précédentes" />
          <div className="encarts">
            {older.map((note) => (
              <article key={note.id} className="encart">
                <h3>
                  {fullDate(note.date)} <span className="discret">{note.kind}</span>
                </h3>
                {note.text && <p className="note-texte">{note.text}</p>}
                {note.status === 'DRAFT' && <Waiting patient={patient} note={note} />}
                {note.status === 'VALIDATED' && note !== validated && (
                  <details className="ajouter">
                    <summary>Compte rendu validé le {fullDate(note.validatedAt ?? note.date)}</summary>
                    <Report text={note.report!} />
                    <ReportActions patient={patient} note={note} />
                  </details>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

const METRICS = {
  poids: { label: 'Poids', unit: 'kg', of: (m: Measurement) => m.weightKg },
  masse: { label: 'Masse grasse', unit: '%', of: (m: Measurement) => m.fatPct },
  taille: { label: 'Tour de taille', unit: 'cm', of: (m: Measurement) => m.waistCm },
} as const;
type Metric = keyof typeof METRICS;

function Measurements({ patient, day }: { patient: Patient; day: string }) {
  const { act } = useDesk();
  const [metric, setMetric] = useState<Metric>('poids');
  const [adding, setAdding] = useState(false);
  const { label, unit, of } = METRICS[metric];
  const points = patient.measurements.flatMap((m): Point[] => (of(m) === undefined ? [] : [{ day: m.date, value: of(m)! }]));
  return (
    <section className="carte">
      <CardHead title="Évolution anthropométrique" icon="balance" about="Suivi visuel de la composition corporelle et des mensurations">
        <Choice legend="Mesure affichée" options={Object.entries(METRICS).map(([id, m]) => [id as Metric, m.label] as const)} value={metric} onChange={setMetric} small />
        <button type="button" className="bouton secondaire petit" aria-expanded={adding} onClick={() => setAdding(!adding)}>
          <Icon name="plus" /> Mesure
        </button>
      </CardHead>
      {adding && <MeasureForm patient={patient} day={day} />}
      {points.length > 0 ? <Chart points={points} unit={unit} label={label} /> : <p className="discret">{patient.measurements.length ? 'Aucun relevé pour cette mesure.' : 'Aucune mesure au dossier.'}</p>}
      {patient.measurements.length > 0 && (
        <details className="ajouter">
          <summary>Toutes les mesures</summary>
          <table className="tableau">
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col" className="nombre">
                  Poids
                </th>
                <th scope="col" className="nombre">
                  Tour de taille
                </th>
                <th scope="col" className="nombre">
                  Masse grasse
                </th>
                <th scope="col">
                  <span className="lecteur">Retirer</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {[...patient.measurements].reverse().map((m) => (
                <tr key={m.id}>
                  <th scope="row">{fullDate(m.date)}</th>
                  <td className="nombre">{decimal(m.weightKg)} kg</td>
                  <td className="nombre">{m.waistCm ? `${decimal(m.waistCm)} cm` : ''}</td>
                  <td className="nombre">{m.fatPct ? `${decimal(m.fatPct)} %` : ''}</td>
                  <td className="tableau-geste">
                    <Remove label={`Retirer la mesure du ${fullDate(m.date)}`} onClick={() => act((s) => actions.removeMeasurement(s, patient.id, m.id), 'Mesure retirée.')} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </section>
  );
}

function MeasureForm({ patient, day }: { patient: Patient; day: string }) {
  const { act } = useDesk();
  const last = latest(patient);
  const form = useForm((field, element) => {
    const [weightKg, heightCm] = [parseDecimal(field('poids')), parseDecimal(field('hauteur'))];
    if (!weightKg || weightKg > 400) return 'Le poids doit être un nombre de kilos.';
    if (!heightCm || heightCm < 40 || heightCm > 250) return 'La taille se donne en centimètres, par exemple 166.';
    act((s) => actions.addMeasurement(s, patient.id, { date: field('date'), weightKg, heightCm, waistCm: parseDecimal(field('tour')) || undefined, fatPct: parseDecimal(field('masse')) || undefined }), 'Mesure ajoutée.');
    element.reset();
  });
  const box = (name: string, label: string, props: Record<string, unknown> = {}, optional = false) => (
    <Field label={label} optional={optional}>
      {(id) => <input id={id} name={name} inputMode="decimal" autoComplete="off" {...props} />}
    </Field>
  );
  return (
    <form className="saisie" onSubmit={form.onSubmit}>
      {box('date', 'Date', { type: 'date', defaultValue: day, max: day, required: true })}
      {box('poids', 'Poids (kg)', { required: true })}
      {box('hauteur', 'Taille (cm)', { required: true, defaultValue: last?.heightCm })}
      {box('tour', 'Tour taille (cm)', {}, true)}
      {box('masse', 'Masse grasse (%)', {}, true)}
      <button type="submit" className="bouton">
        Enregistrer
      </button>
      {form.problem}
    </form>
  );
}

function LiveNotes({ patient, day, today, kind }: { patient: Patient; day: string; today?: Note; kind: VisitKind }) {
  const { act, open } = useDesk();
  return (
    <section className="carte">
      <CardHead title="Notes de consultation en direct" about="Enregistrées et chiffrées pendant que vous écrivez">
        <button type="button" className="bouton petit" onClick={() => open({ kind: 'redaction', patientId: patient.id })}>
          <Icon name="rediger" /> {today?.status === 'DRAFT' ? 'Reprendre le brouillon' : 'Compte rendu'}
        </button>
      </CardHead>
      <div className="champ">
        <label className="lecteur" htmlFor="notes-de-seance">
          Notes de séance
        </label>
        <textarea
          id="notes-de-seance"
          rows={10}
          value={today?.text ?? ''}
          placeholder="Notez librement les ressentis, l’adhésion, les symptômes digestifs, l’activité physique…"
          onChange={(event) => act((s) => actions.writeNote(s, patient.id, day, kind, event.target.value))}
        />
      </div>
      {today?.status === 'DRAFT' && <Waiting patient={patient} note={today} />}
    </section>
  );
}

/** Un compte rendu préparé, que personne n'a encore relu. */
function Waiting({ patient, note }: { patient: Patient; note: Note }) {
  const { act, open } = useDesk();
  const { day } = useClock();
  return (
    <div className="note-ambre">
      <Icon name="alerte" />
      <div>
        <p>Compte rendu en attente de relecture.</p>
        <p className="actions">
          <button type="button" className="lien" onClick={() => open({ kind: 'redaction', patientId: patient.id })}>
            Relire et compléter
          </button>
          {actions.canValidate(note.report) && (
            <button type="button" className="lien" onClick={() => act((s) => actions.validateReport(s, patient.id, note.id, day), 'Compte rendu validé.')}>
              Valider tel quel
            </button>
          )}
        </p>
      </div>
    </div>
  );
}

function LastReport({ patient, note }: { patient: Patient; note?: Note }) {
  const { open } = useDesk();
  return (
    <section className="carte">
      <CardHead title="Dernier compte rendu validé" about={note && `Séance du ${fullDate(note.date)}`}>
        {note && <Chip icon="fait">Validé praticien</Chip>}
      </CardHead>
      {note ? (
        <>
          <div className="encart uni">
            <Report text={note.report!} />
          </div>
          <ReportActions patient={patient} note={note} />
        </>
      ) : (
        <div className="encart uni vide">
          <p>
            <strong>Aucun compte rendu validé</strong>
          </p>
          <p>Partez de vos notes : la trame reprend le dossier, vous complétez et relisez.</p>
          <button type="button" className="bouton secondaire petit" onClick={() => open({ kind: 'redaction', patientId: patient.id })}>
            <Icon name="rediger" /> Préparer un brouillon
          </button>
        </div>
      )}
    </section>
  );
}

function ReportActions({ patient, note }: { patient: Patient; note: Note }) {
  const { act, print } = useDesk();
  const paper = (
    <article className="document">
      <PaperHead kind="Compte rendu">
        <p>
          <strong>Pour {fullName(patient)}</strong>
        </p>
        <small>Séance du {fullDate(note.date)}</small>
      </PaperHead>
      <Report text={note.report!} />
    </article>
  );
  return (
    <div className="actions">
      <label className="case">
        <input type="checkbox" checked={note.visible} onChange={(event) => act((s) => actions.updateNote(s, patient.id, note.id, { visible: event.target.checked }))} /> Dans le livret de {patient.firstName}
      </label>
      <button type="button" className="bouton secondaire petit" onClick={() => print(paper)}>
        <Icon name="imprimer" /> Imprimer
      </button>
    </div>
  );
}

// --- Plans & Conseils ---------------------------------------------------------------------------

function PlansAndSheets({ patient, day }: { patient: Patient; day: string }) {
  const state = useRecords();
  const { act, open } = useDesk();
  const plans = state.plans.filter((plan) => plan.patientId === patient.id);
  const templates = state.plans.filter((plan) => plan.template);
  const sheets = state.sheets.filter((sheet) => sheet.patientId === patient.id || !sheet.patientId);
  const start = (id: string) => {
    const copy = copyPlan(templates.find((plan) => plan.id === id)!, day, patient.id);
    act((s) => actions.savePlan(s, copy), 'Plan créé à partir du modèle.');
    go(`plans/${copy.id}`);
  };
  return (
    <div className="colonnes egales">
      <section className="carte">
        <CardHead title="Plans alimentaires assignés">
          <a className="voir" href={`#livrets/${patient.id}`}>
            Voir le livret <Icon name="droite" />
          </a>
        </CardHead>
        {plans.length ? (
          <div className="encarts">
            {plans.map((plan) => {
              const sum = totals(plan.slots.flatMap((slot) => slot.items));
              return (
                <article key={plan.id} className="encart assigne">
                  <div className="assigne-tete">
                    <h3>{plan.title}</h3>
                    {plan.visible && <Chip>Dans le livret</Chip>}
                  </div>
                  {plan.description && <p className="discret">{plan.description}</p>}
                  <p className="apports-courts">
                    <span>{decimal(Math.round(sum.kcal))} kcal</span> <span>P : {Math.round(sum.protein)} g</span> <span>G : {Math.round(sum.carbs)} g</span> <span>L : {Math.round(sum.fat)} g</span> <span>Fibres : {Math.round(sum.fiber)} g</span>
                  </p>
                  <p className="actions">
                    <a className="bouton secondaire petit" href={`#plans/${plan.id}`}>
                      Ouvrir dans l’éditeur Ciqual & PDF
                    </a>
                    <button type="button" className="bouton secondaire petit" onClick={() => open({ kind: 'redaction', patientId: patient.id, mode: 'menu' })}>
                      Proposer des échanges
                    </button>
                  </p>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="discret">Aucun plan alimentaire encore assigné à {patient.firstName}.</p>
        )}
        {templates.length > 0 && (
          <form
            className="ajout"
            onSubmit={(event) => {
              event.preventDefault();
              start(String(new FormData(event.currentTarget).get('modele')));
            }}
          >
            <div className="champ">
              <label className="lecteur" htmlFor="modele-de-plan">
                Modèle de plan
              </label>
              <select id="modele-de-plan" name="modele">
                {templates.map((plan) => (
                  <option key={plan.id} value={plan.id}>
                    {plan.title}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="bouton">
              <Icon name="plus" /> Créer depuis modèle
            </button>
          </form>
        )}
      </section>

      <section className="carte">
        <CardHead title="Fiches conseils pédagogiques">
          <button type="button" className="bouton secondaire petit" onClick={() => open({ kind: 'redaction', patientId: patient.id, mode: 'fiche' })}>
            <Icon name="rediger" /> Rédiger une fiche
          </button>
        </CardHead>
        {sheets.length === 0 && <p className="discret">Aucune fiche pour l’instant.</p>}
        <div className="encarts">
          {sheets.map((sheet) => (
            <article key={sheet.id} className="encart blanc">
              <p className="surtitre partage">
                {sheet.category} <span className="discret">{fullDate(sheet.createdAt)}</span>
              </p>
              <h3>{sheet.title}</h3>
              {sheet.summary && <p className="discret">{sheet.summary}</p>}
              <details className="ajouter">
                <summary>Lire la fiche</summary>
                <Report text={sheet.sections.map((section) => [section.heading && `### ${section.heading}`, ...section.bullets.map((line) => `- ${line}`)].join('\n')).join('\n')} />
              </details>
              <div className="actions">
                <label className="case">
                  <input type="checkbox" checked={sheet.visible} onChange={(event) => act((s) => actions.saveSheet(s, { ...sheet, visible: event.target.checked }))} /> {sheet.patientId ? 'Dans le livret' : 'Dans tous les livrets'}
                </label>
                <Remove label={`Supprimer la fiche ${sheet.title}`} onClick={() => act((s) => actions.removeSheet(s, sheet.id), 'Fiche supprimée.')} />
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

// --- Facturation ----------------------------------------------------------------------------------

function Bills({ patient }: { patient: Patient }) {
  const state = useRecords();
  const { open } = useDesk();
  const bills = state.invoices.filter((invoice) => invoice.patientId === patient.id).reverse();
  return (
    <div className="colonnes">
      <section className="carte">
        <CardHead title={`Notes d’honoraires — ${fullName(patient)}`} />
        {bills.length > 0 ? (
          <ul className="encarts">
            {bills.map((invoice) => (
              <li key={invoice.id} className="encart blanc note">
                <div>
                  <p className="note-numero">
                    <code>{invoice.number}</code> <InvoiceChip invoice={invoice} />
                  </p>
                  <p className="note-acte">{invoice.label}</p>
                  <p className="discret">
                    Émise le {fullDate(invoice.issuedAt)} · {PRACTICE.vatMention}
                  </p>
                </div>
                <strong className="note-montant">{euros(invoice.euros)}</strong>
                <button type="button" className={invoice.status === 'PAID' ? 'bouton secondaire petit' : 'bouton petit'} aria-label={`${invoice.status === 'PAID' ? 'Ouvrir' : 'Encaisser'} la note ${invoice.number}`} onClick={() => open({ kind: 'note', invoice })}>
                  {invoice.status === 'PAID' ? 'Ouvrir' : 'Encaisser'}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="discret">Aucune note d’honoraires émise pour ce patient.</p>
        )}
      </section>
      <section className="carte">
        <CardHead title="Émettre une note d’honoraires" about={`Mention légale automatique : « ${PRACTICE.vatMention} ».`} />
        <InvoiceForm patientId={patient.id} />
      </section>
    </div>
  );
}
