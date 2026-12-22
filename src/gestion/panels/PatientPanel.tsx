import { Icon } from '../../ui/Icon.tsx';
import * as actions from '../model/actions.ts';
import { parseDecimal } from '../model/numbers.ts';
import { CONSENTS, fullName } from '../model/patients.ts';
import type { ConsentKind, Patient, Targets } from '../model/types.ts';
import { go, type Panel, useClock, useDesk } from '../app/desk.tsx';
import { Dialog, Field, useForm } from '../ui/pieces.tsx';

type Props = Extract<Panel, { kind: 'patient' }> & { onClose: () => void };

const words = (text: string) => text.split(/[,;\n]/).map((word) => word.trim()).filter(Boolean);
const lines = (text: string) => text.split('\n').map((line) => line.trim()).filter(Boolean);

const TARGETS: [keyof Targets, string][] = [
  ['kcal', 'Énergie, kcal'],
  ['proteinG', 'Protéines, g'],
  ['carbsG', 'Glucides, g'],
  ['fatG', 'Lipides, g'],
  ['fiberG', 'Fibres, g'],
];

export function PatientPanel({ patient, prefill, onClose }: Props) {
  const { act } = useDesk();
  const { day } = useClock();
  const from: Partial<Patient> = patient ?? prefill ?? {};

  const form = useForm((field) => {
    const targets = Object.fromEntries(TARGETS.map(([key]) => [key, Math.round(parseDecimal(field(key)) ?? 0)])) as unknown as Targets;
    const fields: Partial<Patient> = {
      firstName: field('firstName'), lastName: field('lastName'), birthDate: field('birthDate'), sex: field('sex') as Patient['sex'],
      email: field('email'), phone: field('phone'), city: field('city'), mode: field('mode') as Patient['mode'], goal: field('goal'),
      allergies: words(field('allergies')), intolerances: words(field('intolerances')), preferences: words(field('preferences')),
      goals: lines(field('goals')), history: field('history'), medications: field('medications'),
      ...(patient && { targets }),
    };
    if (patient) act((s) => actions.updatePatient(s, patient.id, fields), 'Dossier modifié.');
    else {
      const consents = (Object.keys(CONSENTS) as ConsentKind[]).map((kind) => ({ kind, granted: field(kind) === 'on', updatedAt: day }));
      const created = actions.newPatient({ ...fields, consents }, day);
      act((s) => actions.addPatient(s, created), `Dossier de ${fullName(created)} créé.`);
      go(`patient/${created.id}`);
    }
    onClose();
  });

  const text = (name: keyof Patient & string, label: string, props: Record<string, unknown> = {}, optional = true) => (
    <Field label={label} optional={optional}>
      {(id) => <input id={id} name={name} defaultValue={String(from[name] ?? '')} maxLength={160} autoComplete="off" {...props} />}
    </Field>
  );
  const list = (name: 'allergies' | 'intolerances' | 'preferences', label: string, placeholder: string) => (
    <Field label={label} optional hint="Séparées par des virgules">
      {(id, hint) => <input id={id} name={name} defaultValue={from[name]?.join(', ')} placeholder={placeholder} aria-describedby={hint} autoComplete="off" />}
    </Field>
  );
  const area = (name: 'history' | 'medications' | 'goals', label: string) => (
    <Field label={label} optional>
      {(id) => <textarea id={id} name={name} rows={3} defaultValue={name === 'goals' ? from.goals?.join('\n') : from[name]} />}
    </Field>
  );

  return (
    <Dialog title={patient ? `Dossier de ${fullName(patient)}` : 'Nouveau dossier patient'} icon={patient ? 'modifier' : 'nouveau'} onClose={onClose} size="large">
      <form className="grille-champs" onSubmit={form.onSubmit}>
        {text('firstName', 'Prénom', { required: true }, false)}
        {text('lastName', 'Nom', { required: true }, false)}
        <div className="trois large">
          {text('birthDate', 'Date de naissance', { type: 'date', min: '1900-01-01', max: day })}
          <Field label="Sexe" optional>
            {(id) => (
              <select id={id} name="sex" defaultValue={from.sex ?? ''}>
                <option value="">Non précisé</option>
                <option value="F">Féminin</option>
                <option value="M">Masculin</option>
              </select>
            )}
          </Field>
          <Field label="Mode de suivi">
            {(id) => (
              <select id={id} name="mode" defaultValue={from.mode ?? 'IN_PERSON'}>
                <option value="IN_PERSON">Cabinet</option>
                <option value="VIDEO">Visio</option>
                <option value="MIXED">Mixte</option>
              </select>
            )}
          </Field>
        </div>
        {text('email', 'E-mail', { type: 'email' })}
        {text('phone', 'Téléphone', { type: 'tel' })}
        {text('city', 'Ville')}
        {text('goal', 'Motif et objectif principal', { placeholder: 'Rééquilibrage alimentaire' })}
        {list('allergies', 'Allergies', 'Arachide, sésame')}
        {list('intolerances', 'Intolérances', 'Lactose')}

        {patient ? (
          <>
            <div className="large">{list('preferences', 'Goûts et habitudes', 'Végétarien, petit budget')}</div>
            <div className="large">{area('goals', 'Objectifs, un par ligne')}</div>
            {area('history', 'Antécédents')}
            {area('medications', 'Traitements')}
            <h3 className="petit-titre large">Objectifs nutritionnels journaliers</h3>
            <div className="reperes large">
              {TARGETS.map(([key, label]) => (
                <Field key={key} label={label}>
                  {(id) => <input id={id} name={key} inputMode="numeric" required pattern="[0-9]{1,5}" defaultValue={patient.targets[key]} />}
                </Field>
              ))}
            </div>
          </>
        ) : (
          <fieldset className="note-verte consentements large">
            <legend className="lecteur">Consentements</legend>
            <strong>La personne a été informée de ses droits RGPD, et accepte :</strong>
            {(Object.entries(CONSENTS) as [ConsentKind, string][]).map(([kind, label]) => (
              <label key={kind} className="case">
                <input type="checkbox" name={kind} /> <span>{label}</span>
              </label>
            ))}
            <small>Ne cochez que ce qu’elle a accepté. La date du jour est enregistrée.</small>
          </fieldset>
        )}

        <div className="large">{form.problem}</div>
        <div className="actions a-droite large">
          <button type="button" className="bouton secondaire" onClick={onClose}>
            Annuler
          </button>
          <button type="submit" className="bouton">
            <Icon name={patient ? 'fait' : 'plus'} /> {patient ? 'Enregistrer' : 'Créer le dossier'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
