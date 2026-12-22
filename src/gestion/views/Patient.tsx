import { type ReactNode, useState } from 'react';
import * as actions from '../model/actions.ts';
import { capital, count, fullDate, hour, longDate, shortDate } from '../model/dates.ts';
import { isOverdue, METHODS } from '../model/invoices.ts';
import { decimal, euros, parseDecimal } from '../model/numbers.ts';
import { ageAt, bmi, CONSENTS, fullName, latest, nextVisit } from '../model/patients.ts';
import { copyPlan } from '../model/plans.ts';
import type { ConsentKind, LabResult, Measurement, Note, Patient, VisitKind } from '../model/types.ts';
import { go, useClock, useDesk, useRecords } from '../app/desk.tsx';
import { Chart, type Point } from '../ui/Chart.tsx';
import { Choice, download, Field, Report, Sure, useForm } from '../ui/pieces.tsx';

const TABS = [['bilan', 'Bilan'], ['suivi', 'Suivi'], ['plans', 'Plans et fiches'], ['honoraires', 'Honoraires']] as const;

export function PatientView({ item, part }: { item?: string; part?: string }) {
  const state = useRecords();
  const { day, minutes } = useClock();
  const { open } = useDesk();
  const patient = state.patients.find((p) => p.id === item);
  if (!patient) {
    return (
      <>
        <h1>Dossier introuvable</h1>
        <p>
          Il a peut-être été effacé. <a href="#patients">Revenir aux patients</a>
        </p>
      </>
    );
  }
  const tab = TABS.some(([id]) => id === part) ? (part as (typeof TABS)[number][0]) : 'bilan';
  const next = nextVisit(patient, state.appointments, day, minutes);
  const age = ageAt(patient.birthDate, day);
  const avoid = [...patient.allergies, ...patient.intolerances];

  return (
    <>
      <div className="tete">
        <div>
          <h1 className="grand">{fullName(patient)}</h1>
          <p className="phrase petite">{[[age !== null && `${age} ans`, patient.city].filter(Boolean).join(', '), patient.goal].filter(Boolean).join('. ') || 'Dossier à compléter'}</p>
        </div>
        <div className="tete-actions">
          <button type="button" className="lien" onClick={() => open({ kind: 'patient', patient })}>
            Modifier
          </button>
          <button type="button" className="bouton" onClick={() => open({ kind: 'rendez-vous', patientId: patient.id })}>
            Prendre rendez-vous
          </button>
        </div>
      </div>

      <div className="fiche-haut">
        <p className="eviter" data-vide={!avoid.length || undefined}>
          {avoid.length ? (
            <>
              <strong>À éviter</strong> {avoid.join(', ')}
            </>
          ) : (
            'Ni allergie ni intolérance notée.'
          )}
        </p>
        <dl className="contact">
          <div>
            <dt>Prochain rendez-vous</dt>
            <dd>{next ? `${longDate(next.date)} à ${hour(next.start)}` : 'aucun'}</dd>
          </div>
          {patient.phone && (
            <div>
              <dt>Téléphone</dt>
              <dd>
                <a href={`tel:${patient.phone.replace(/\s/g, '')}`}>{patient.phone}</a>
              </dd>
            </div>
          )}
          {patient.email && (
            <div>
              <dt>E-mail</dt>
              <dd>
                <a href={`mailto:${encodeURIComponent(patient.email)}`}>{patient.email}</a>
              </dd>
            </div>
          )}
        </dl>
      </div>

      <nav className="onglets fiche-onglets" aria-label="Dossier">
        {TABS.map(([id, label]) => (
          <a key={id} href={`#patient/${patient.id}/${id}`} aria-current={tab === id ? 'page' : undefined}>
            {label}
          </a>
        ))}
      </nav>

      {tab === 'bilan' && <Overview patient={patient} />}
      {tab === 'suivi' && <Notes patient={patient} />}
      {tab === 'plans' && <PlansAndSheets patient={patient} />}
      {tab === 'honoraires' && <Bills patient={patient} />}
    </>
  );
}

// --- Bilan --------------------------------------------------------------------------

const METRICS = {
  poids: { label: 'Poids', unit: 'kg', of: (m: Measurement) => m.weightKg },
  taille: { label: 'Tour de taille', unit: 'cm', of: (m: Measurement) => m.waistCm },
  masse: { label: 'Masse grasse', unit: '%', of: (m: Measurement) => m.fatPct },
} as const;
type Metric = keyof typeof METRICS;

function Overview({ patient }: { patient: Patient }) {
  const { act } = useDesk();
  const { day } = useClock();
  const [metric, setMetric] = useState<Metric>('poids');
  const { label, unit, of } = METRICS[metric];
  const points = patient.measurements.flatMap((m): Point[] => (of(m) === undefined ? [] : [{ day: m.date, value: of(m)! }]));
  const last = latest(patient);
  const index = last && bmi(last.weightKg, last.heightCm);

  return (
    <div className="fiche-bilan">
      <section>
        <h2>Mesures</h2>
        {patient.measurements.length > 0 ? (
          <>
            <Choice legend="Mesure affichée" options={Object.entries(METRICS).map(([id, m]) => [id as Metric, m.label] as const)} value={metric} onChange={setMetric} small />
            {points.length ? <Chart points={points} unit={unit} label={label} /> : <p className="discret">Jamais relevé.</p>}
            <table className="tableau mesures">
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col" className="nombre">Poids</th>
                  <th scope="col" className="nombre">Tour de taille</th>
                  <th scope="col" className="nombre">Masse grasse</th>
                  <th scope="col">
                    <span className="lecteur">Corriger</span>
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
                    <td className="nombre">
                      <button type="button" className="lien discret" onClick={() => act((s) => actions.removeMeasurement(s, patient.id, m.id), 'Mesure retirée.')}>
                        Retirer
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {index && (
              <p className="aide">
                IMC {decimal(index)}, pour {last.heightCm} cm. Le tour de taille et l’état général comptent davantage que ce chiffre.
              </p>
            )}
          </>
        ) : (
          <p>Aucune mesure. La pesée n’est jamais obligatoire.</p>
        )}
        <MeasureForm patient={patient} day={day} />
      </section>

      <div className="fiche-contexte">
        <section>
          <h2>Contexte</h2>
          <dl className="definitions">
            <Line term="Objectifs">
              {patient.goals.length > 0 && (
                <ul>
                  {patient.goals.map((goal) => (
                    <li key={goal}>{goal}</li>
                  ))}
                </ul>
              )}
            </Line>
            <Line term="Antécédents">{patient.history}</Line>
            <Line term="Traitements">{patient.medications}</Line>
            <Line term="Habitudes">{patient.preferences.join(', ')}</Line>
            <Line term="Repères du jour">
              {`${decimal(patient.targets.kcal)} kcal, ${patient.targets.proteinG} g de protéines, ${patient.targets.carbsG} g de glucides, ${patient.targets.fatG} g de lipides, ${patient.targets.fiberG} g de fibres`}
            </Line>
          </dl>
        </section>
        <Labs patient={patient} />
        <Rights patient={patient} />
      </div>
    </div>
  );
}

function Line({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div>
      <dt>{term}</dt>
      <dd>{children || <span className="discret">Pas noté</span>}</dd>
    </div>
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
    <details className="ajouter">
      <summary>Ajouter une mesure</summary>
      <form className="rangee" onSubmit={form.onSubmit}>
        {box('date', 'Date', { type: 'date', defaultValue: day, max: day, required: true })}
        {box('poids', 'Poids, kg', { required: true })}
        {box('hauteur', 'Taille, cm', { required: true, defaultValue: last?.heightCm })}
        {box('tour', 'Tour de taille, cm', {}, true)}
        {box('masse', 'Masse grasse, %', {}, true)}
        <button type="submit" className="bouton">
          Ajouter
        </button>
        {form.problem}
      </form>
    </details>
  );
}

const LAB_STATUS: Record<LabResult['status'], string> = { NORMAL: 'normal', LOW: 'bas', HIGH: 'haut' };

function Labs({ patient }: { patient: Patient }) {
  const { act } = useDesk();
  const { day } = useClock();
  const form = useForm((field, element) => {
    act((s) => actions.addLab(s, patient.id, { label: field('nom'), value: field('valeur'), unit: field('unite'), reference: field('norme'), date: field('date'), status: field('etat') as LabResult['status'] }), 'Résultat ajouté.');
    element.reset();
  });
  const box = (name: string, label: string, props: Record<string, unknown> = {}) => (
    <Field label={label}>{(id) => <input id={id} name={name} autoComplete="off" maxLength={60} required {...props} />}</Field>
  );
  return (
    <section>
      <h2>Analyses</h2>
      {patient.labs.length > 0 ? (
        <table className="tableau serre">
          <tbody>
            {patient.labs.map((lab) => (
              <tr key={lab.id}>
                <th scope="row">
                  {lab.label}
                  <span className="discret">{shortDate(lab.date)}</span>
                </th>
                <td className="nombre">
                  {lab.value} {lab.unit}
                </td>
                <td>
                  {lab.status === 'NORMAL' ? LAB_STATUS.NORMAL : <strong className="accent">{LAB_STATUS[lab.status]}</strong>}
                  <span className="discret">{lab.reference}</span>
                </td>
                <td className="nombre">
                  <button type="button" className="lien discret" onClick={() => act((s) => actions.removeLab(s, patient.id, lab.id), 'Résultat retiré.')}>
                    Retirer
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>Aucun résultat au dossier.</p>
      )}
      <details className="ajouter">
        <summary>Ajouter un résultat</summary>
        <form className="rangee" onSubmit={form.onSubmit}>
          {box('nom', 'Analyse', { placeholder: 'Ferritine' })}
          {box('valeur', 'Valeur', { placeholder: '24' })}
          {box('unite', 'Unité', { placeholder: 'µg/L' })}
          {box('norme', 'Norme du laboratoire', { placeholder: '30 à 150' })}
          {box('date', 'Date', { type: 'date', defaultValue: day, max: day })}
          <Field label="Lecture">
            {(id) => (
              <select id={id} name="etat" defaultValue="NORMAL">
                <option value="NORMAL">Normal</option>
                <option value="LOW">Bas</option>
                <option value="HIGH">Haut</option>
              </select>
            )}
          </Field>
          <button type="submit" className="bouton">
            Ajouter
          </button>
        </form>
      </details>
    </section>
  );
}

function Rights({ patient }: { patient: Patient }) {
  const state = useRecords();
  const { act } = useDesk();
  const { day } = useClock();
  const bills = state.invoices.filter((invoice) => invoice.patientId === patient.id).length;
  return (
    <section>
      <h2>Accords et données</h2>
      <ul className="lignes accords-donnes">
        {(Object.entries(CONSENTS) as [ConsentKind, string][]).map(([kind, label]) => {
          const consent = patient.consents.find((c) => c.kind === kind);
          return (
            <li key={kind}>
              <label className="tache">
                <input type="checkbox" checked={consent?.granted ?? false} onChange={(event) => act((s) => actions.setConsent(s, patient.id, kind, event.target.checked, day))} />
                <span>{label}</span>
              </label>
              <span className="discret">{consent && `${consent.granted ? 'depuis le' : 'non, le'} ${fullDate(consent.updatedAt)}`}</span>
            </li>
          );
        })}
      </ul>
      <p className="actions">
        <button
          type="button"
          className="lien"
          onClick={() => {
            download(`dossier-${patient.lastName}-${day}.json`.toLowerCase(), JSON.stringify(actions.patientCopy(state, patient.id, day), null, 2), 'application/json');
            act((s) => actions.log(s, 'Copie du dossier remise', fullName(patient)));
          }}
        >
          Copie du dossier
        </button>
        <Sure
          label="Effacer le dossier"
          sure={`Oui, effacer tout sur ${patient.firstName}`}
          onSure={() => {
            act((s) => actions.erasePatient(s, patient.id), `Dossier effacé.${bills ? ' Les notes d’honoraires restent, la loi l’impose.' : ''}`);
            go('patients');
          }}
        />
      </p>
      <p className="aide">La copie contient tout le dossier, vos notes de séance comprises. Relisez-la avant de la remettre.</p>
    </section>
  );
}

// --- Suivi ---------------------------------------------------------------------------

function Notes({ patient }: { patient: Patient }) {
  const state = useRecords();
  const { act, open } = useDesk();
  const { day } = useClock();
  const today = patient.notes.find((note) => note.date === day);
  const visit = state.appointments.find((a) => a.patientId === patient.id && a.date === day);
  const kind: VisitKind = today?.kind ?? visit?.type ?? 'Suivi';
  const older = patient.notes.filter((note) => note !== today);
  return (
    <div className="fiche-suivi">
      <section>
        <h2>Aujourd’hui</h2>
        <Field label="Notes de séance" hint="Enregistrées et chiffrées pendant que vous écrivez.">
          {(id, hint) => <textarea id={id} rows={12} value={today?.text ?? ''} aria-describedby={hint} onChange={(event) => act((s) => actions.writeNote(s, patient.id, day, kind, event.target.value))} />}
        </Field>
        <p className="actions">
          <button type="button" className="bouton" onClick={() => open({ kind: 'redaction', patientId: patient.id })}>
            {today?.status === 'DRAFT' ? 'Reprendre le compte rendu' : 'Préparer le compte rendu'}
          </button>
        </p>
        {today?.report && <NoteReport patient={patient} note={today} />}
      </section>
      <section>
        <h2>Avant</h2>
        {older.length === 0 && <p>Rien encore.</p>}
        {older.map((note) => (
          <article key={note.id} className="note">
            <h3>
              {fullDate(note.date)} <span>{note.kind}</span>
            </h3>
            {note.text && <p className="note-texte">{note.text}</p>}
            {note.report && <NoteReport patient={patient} note={note} />}
          </article>
        ))}
      </section>
    </div>
  );
}

function NoteReport({ patient, note }: { patient: Patient; note: Note }) {
  const { act, open, print } = useDesk();
  const { day } = useClock();
  if (note.status === 'DRAFT') {
    return (
      <div className="attention">
        <p>Un compte rendu attend votre relecture.</p>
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
    );
  }
  return (
    <details className="ajouter">
      <summary>Compte rendu, relu le {fullDate(note.validatedAt ?? note.date)}</summary>
      <Report text={note.report!} />
      <p className="actions">
        <label className="case">
          <input type="checkbox" checked={note.visible} onChange={(event) => act((s) => actions.updateNote(s, patient.id, note.id, { visible: event.target.checked }))} /> Dans le livret de {patient.firstName}
        </label>
        <button type="button" className="lien" onClick={() => print(<Report text={note.report!} />)}>
          Imprimer
        </button>
      </p>
    </details>
  );
}

// --- Plans et fiches, honoraires --------------------------------------------------------

function PlansAndSheets({ patient }: { patient: Patient }) {
  const state = useRecords();
  const { act, open } = useDesk();
  const { day } = useClock();
  const plans = state.plans.filter((plan) => plan.patientId === patient.id);
  const templates = state.plans.filter((plan) => plan.template);
  const sheets = state.sheets.filter((sheet) => sheet.patientId === patient.id);
  return (
    <div className="deux-colonnes">
      <section>
        <h2>Plans</h2>
        {plans.length ? (
          <ul className="lignes">
            {plans.map((plan) => (
              <li key={plan.id}>
                <a href={`#plans/${plan.id}`}>{plan.title}</a>
                <span className="discret">{plan.visible ? 'dans le livret' : 'pas encore dans le livret'}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p>Aucun plan.</p>
        )}
        <p className="actions">
          {templates.length > 0 && (
            <select
              className="saut"
              aria-label="Partir d’un modèle"
              value=""
              onChange={(event) => {
                const copy = copyPlan(templates.find((plan) => plan.id === event.target.value)!, day, patient.id);
                act((s) => actions.savePlan(s, copy), 'Plan créé à partir du modèle.');
                go(`plans/${copy.id}`);
              }}
            >
              <option value="">Partir d’un modèle</option>
              {templates.map((plan) => (
                <option key={plan.id} value={plan.id}>
                  {plan.title}
                </option>
              ))}
            </select>
          )}
          <a href={`#livrets/${patient.id}`}>Voir le livret</a>
        </p>
      </section>
      <section>
        <h2>Fiches</h2>
        {sheets.length === 0 && <p>Aucune fiche.</p>}
        {sheets.map((sheet) => (
          <details key={sheet.id} className="ajouter">
            <summary>{sheet.title}</summary>
            {sheet.summary && <p>{sheet.summary}</p>}
            <Report text={sheet.sections.map((section) => [section.heading && `### ${section.heading}`, ...section.bullets.map((line) => `- ${line}`)].join('\n')).join('\n')} />
            <p className="actions">
              <label className="case">
                <input type="checkbox" checked={sheet.visible} onChange={(event) => act((s) => actions.saveSheet(s, { ...sheet, visible: event.target.checked }))} /> Dans le livret
              </label>
              <button type="button" className="lien discret" onClick={() => act((s) => actions.removeSheet(s, sheet.id), 'Fiche supprimée.')}>
                Supprimer
              </button>
            </p>
          </details>
        ))}
        <p className="actions">
          <button type="button" className="lien" onClick={() => open({ kind: 'redaction', patientId: patient.id, mode: 'fiche' })}>
            Écrire une fiche
          </button>
          <button type="button" className="lien" onClick={() => open({ kind: 'redaction', patientId: patient.id, mode: 'menu' })}>
            Proposer des échanges
          </button>
        </p>
      </section>
    </div>
  );
}

function Bills({ patient }: { patient: Patient }) {
  const state = useRecords();
  const { open } = useDesk();
  const { day } = useClock();
  const bills = state.invoices.filter((invoice) => invoice.patientId === patient.id).reverse();
  const due = bills.filter((invoice) => invoice.status === 'PENDING');
  return (
    <section>
      <h2>Honoraires</h2>
      <p>
        {bills.length ? `${capital(count(bills.length, 'note émise', 'notes émises', 'f'))}, ${due.length ? `${euros(due.reduce((sum, i) => sum + i.euros, 0))} à recevoir` : 'tout est réglé'}.` : 'Aucune note d’honoraires.'}
      </p>
      {bills.length > 0 && (
        <table className="tableau empile">
          <thead>
            <tr>
              <th scope="col">Numéro</th>
              <th scope="col">Date</th>
              <th scope="col">Séance</th>
              <th scope="col" className="nombre">
                Montant
              </th>
              <th scope="col">État</th>
            </tr>
          </thead>
          <tbody>
            {bills.map((invoice) => (
              <tr key={invoice.id}>
                <th scope="row">
                  <button type="button" className="lien" onClick={() => open({ kind: 'note', invoice })}>
                    {invoice.number}
                  </button>
                </th>
                <td data-label="Date">{fullDate(invoice.issuedAt)}</td>
                <td data-label="Séance">{invoice.label}</td>
                <td data-label="Montant" className="nombre">
                  {euros(invoice.euros)}
                </td>
                <td data-label="État">{invoice.status === 'PAID' ? `Payée, ${METHODS[invoice.method!].toLowerCase()}` : isOverdue(invoice, day) ? <strong className="accent">En retard</strong> : 'À payer'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="actions">
        <button type="button" className="bouton" onClick={() => open({ kind: 'honoraires', patientId: patient.id })}>
          Nouvelle note d’honoraires
        </button>
      </p>
    </section>
  );
}

