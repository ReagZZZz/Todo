import { useState } from 'react';
import { PRACTICE, TARIFFS } from '../../cabinet/practice.ts';
import { Icon } from '../../ui/Icon.tsx';
import * as actions from '../model/actions.ts';
import { fullDate } from '../model/dates.ts';
import { isOverdue, METHODS, PAID_BY } from '../model/invoices.ts';
import { decimal, euros, parseDecimal } from '../model/numbers.ts';
import { fullName } from '../model/patients.ts';
import type { Invoice, PaymentMethod, VisitKind } from '../model/types.ts';
import { type Panel, useClock, useDesk, useRecords } from '../app/desk.tsx';
import { Chip, Dialog, Field, useForm } from '../ui/pieces.tsx';
import { PaperHead } from '../ui/Paper.tsx';

const { first, followUp, quarter } = TARIFFS;
const SERVICES: [string, string, number][] = [
  ['bilan', `${first.label}, ${first.minutes} minutes`, first.euros],
  ['suivi', `${followUp.label}, ${followUp.minutes} minutes`, followUp.euros],
  ['bilan-reduit', `${first.label}, ${first.minutes} minutes, tarif réduit`, first.studentEuros],
  ['suivi-reduit', `${followUp.label}, ${followUp.minutes} minutes, tarif réduit`, followUp.studentEuros],
  ['trois-mois', `${quarter.label} : un bilan et ${quarter.followUps} suivis`, quarter.euros],
];
const LATER = 'plus-tard';

export function InvoiceChip({ invoice }: { invoice: Invoice }) {
  const { day } = useClock();
  if (invoice.status === 'PAID') return <Chip>Payée{invoice.method && ` · ${METHODS[invoice.method]}`}</Chip>;
  if (!isOverdue(invoice, day)) return <Chip tone="ambre">En attente</Chip>;
  return <Chip tone="rouge">Impayée{invoice.reminders > 0 && ` (${invoice.reminders} ${invoice.reminders > 1 ? 'relances' : 'relance'})`}</Chip>;
}

/** Dans une fenêtre, on choisit le patient ; dans son dossier, il est déjà connu. */
export function InvoiceForm({ patientId, type, choosePatient }: { patientId?: string; type?: VisitKind; choosePatient?: boolean }) {
  const state = useRecords();
  const { act, open, store } = useDesk();
  const { day } = useClock();
  const [service, setService] = useState(SERVICES[!type || type === 'Suivi' ? 1 : 0]);
  const [label, setLabel] = useState(service[1]);
  const [amount, setAmount] = useState(decimal(service[2]));
  const people = [...state.patients].sort((a, b) => a.lastName.localeCompare(b.lastName, 'fr'));

  const form = useForm((field) => {
    const value = parseDecimal(amount);
    if (!value || value > 10_000) return 'Le montant doit être un nombre supérieur à zéro.';
    const method = field('reglement');
    act((s) => actions.issueInvoice(s, { patientId: choosePatient ? field('patient') : patientId!, label, euros: Math.round(value * 100) / 100, method: method === LATER ? undefined : (method as PaymentMethod) }, day));
    open({ kind: 'note', invoice: store.state.invoices.at(-1)! });
  });

  return (
    <form className={choosePatient ? 'grille-champs' : 'champs'} onSubmit={form.onSubmit}>
      {choosePatient && (
        <Field label="Patient" className="large">
          {(id) => (
            <select id={id} name="patient" required defaultValue={patientId ?? ''}>
              <option value="">Choisir un dossier</option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {fullName(p)}
                </option>
              ))}
            </select>
          )}
        </Field>
      )}
      <Field label="Prestation" className="large">
        {(id) => (
          <select
            id={id}
            value={service[0]}
            onChange={(event) => {
              const chosen = SERVICES.find(([key]) => key === event.target.value)!;
              setService(chosen);
              setLabel(chosen[1]);
              setAmount(decimal(chosen[2]));
            }}
          >
            {SERVICES.map(([key, name, price]) => (
              <option key={key} value={key}>
                {name}, {euros(price)}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Intitulé sur la note" className="large">
        {(id) => <input id={id} required maxLength={120} value={label} onChange={(event) => setLabel(event.target.value)} />}
      </Field>
      <Field label="Montant net (€, sans TVA)">{(id) => <input id={id} required inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} />}</Field>
      <Field label="Règlement">
        {(id) => (
          <select id={id} name="reglement" defaultValue={LATER}>
            <option value={LATER}>En attente</option>
            {(Object.entries(PAID_BY) as [PaymentMethod, string][]).map(([method, by]) => (
              <option key={method} value={method}>
                Payée {by}
              </option>
            ))}
          </select>
        )}
      </Field>
      <p className="aide large">Le numéro d’une note émise est définitif : relisez avant de valider.</p>
      {form.problem}
      <button type="submit" className="bouton large">
        <Icon name="facture" /> Générer la note d’honoraires
      </button>
    </form>
  );
}

export const NewInvoicePanel = ({ patientId, type, onClose }: Extract<Panel, { kind: 'honoraires' }> & { onClose: () => void }) => (
  <Dialog title="Nouvelle note d’honoraires" icon="facture" onClose={onClose}>
    <InvoiceForm patientId={patientId} type={type} choosePatient />
  </Dialog>
);

export function InvoicePanel({ invoice: given, onClose }: { invoice: Invoice; onClose: () => void }) {
  const state = useRecords();
  const { act, print } = useDesk();
  const { day } = useClock();
  const invoice = state.invoices.find(({ id }) => id === given.id) ?? given;
  return (
    <Dialog title={`Note d’honoraires ${invoice.number}`} icon="facture" onClose={onClose} size="papier">
      <div className="actions">
        <button type="button" className="bouton" onClick={() => print(<InvoicePaper invoice={invoice} />)}>
          <Icon name="imprimer" /> Imprimer / Enregistrer PDF
        </button>
        {invoice.status === 'PAID' ? (
          <button type="button" className="bouton secondaire" onClick={() => act((s) => actions.unpayInvoice(s, invoice.id), 'La note est de nouveau en attente.')}>
            Annuler le paiement
          </button>
        ) : (
          <div className="encaisser" role="group" aria-label="Encaisser">
            <span>Encaisser :</span>
            {(Object.entries(METHODS) as [PaymentMethod, string][]).map(([method, name]) => (
              <button key={method} type="button" className="bouton secondaire petit" onClick={() => act((s) => actions.payInvoice(s, invoice.id, method, day), `Paiement enregistré, ${PAID_BY[method]}.`)}>
                {name}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="papier">
        <InvoicePaper invoice={invoice} />
      </div>
    </Dialog>
  );
}

export function InvoicePaper({ invoice }: { invoice: Invoice }) {
  const { day } = useClock();
  return (
    <article className="document">
      <PaperHead kind="Note d’honoraires" bill>
        <p>
          <code>{invoice.number}</code>
        </p>
        <small>Émise le {fullDate(invoice.issuedAt)}</small>
      </PaperHead>
      <div className="papier-encart">
        <p className="petit-titre">Patient / Destinataire</p>
        <p>
          <strong>{invoice.patientName}</strong>
        </p>
      </div>
      <table>
        <thead>
          <tr>
            <th scope="col">Désignation de l’acte</th>
            <th scope="col" className="nombre">
              TVA
            </th>
            <th scope="col" className="nombre">
              Total net à payer
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>{invoice.label}</td>
            <td className="nombre">Exonérée</td>
            <td className="nombre">
              <strong>{euros(invoice.euros)}</strong>
            </td>
          </tr>
        </tbody>
      </table>
      <div className="papier-encart vert">
        <p>
          <strong>{PRACTICE.vatMention}.</strong>
        </p>
        <p>
          {invoice.status === 'PAID' && invoice.paidAt && invoice.method
            ? `Payée le ${fullDate(invoice.paidAt)}, ${PAID_BY[invoice.method]}.`
            : `En attente de règlement, avant le ${fullDate(invoice.dueAt)}${isOverdue(invoice, day) ? ' (échéance dépassée)' : ''}, par carte, virement, chèque ou espèces.`}
        </p>
        <p>Les consultations de diététique ne sont pas remboursées par la Sécurité sociale ; votre mutuelle peut en prendre une partie en charge sur présentation de cette note.</p>
      </div>
    </article>
  );
}
