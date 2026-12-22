import { useState } from 'react';
import { PRACTICE, TARIFFS } from '../../cabinet/practice.ts';
import * as actions from '../model/actions.ts';
import { capital, fullDate } from '../model/dates.ts';
import { isOverdue, METHODS } from '../model/invoices.ts';
import { decimal, euros, parseDecimal } from '../model/numbers.ts';
import type { Invoice, PaymentMethod } from '../model/types.ts';
import { type Panel, useClock, useDesk, useRecords } from '../app/desk.tsx';
import { Choice, Dialog, Field, useForm } from '../ui/pieces.tsx';

const { first, followUp, quarter } = TARIFFS;
const SERVICES: [string, string, number][] = [
  ['bilan', `${first.label}, ${first.minutes} minutes`, first.euros],
  ['suivi', `${followUp.label}, ${followUp.minutes} minutes`, followUp.euros],
  ['bilan-reduit', `${first.label}, ${first.minutes} minutes, tarif réduit`, first.studentEuros],
  ['suivi-reduit', `${followUp.label}, ${followUp.minutes} minutes, tarif réduit`, followUp.studentEuros],
  ['trois-mois', `${quarter.label} : un bilan et ${quarter.followUps} suivis`, quarter.euros],
];
const LATER = 'plus-tard';

export function NewInvoicePanel({ patientId = '', type, onClose }: Extract<Panel, { kind: 'honoraires' }> & { onClose: () => void }) {
  const state = useRecords();
  const { act, open, store } = useDesk();
  const { day } = useClock();
  const [service, setService] = useState(SERVICES[!type || type === 'Suivi' ? 1 : 0]);
  const [label, setLabel] = useState(service[1]);
  const [amount, setAmount] = useState(decimal(service[2]));
  const [method, setMethod] = useState<PaymentMethod | typeof LATER>(LATER);
  const people = [...state.patients].sort((a, b) => a.lastName.localeCompare(b.lastName, 'fr'));

  const form = useForm((field) => {
    const value = parseDecimal(amount);
    if (!value || value > 10_000) return 'Le montant doit être un nombre supérieur à zéro.';
    act((s) => actions.issueInvoice(s, { patientId: field('patient'), label, euros: Math.round(value * 100) / 100, method: method === LATER ? undefined : method }, day));
    open({ kind: 'note', invoice: store.state.invoices.at(-1)! });
  });

  return (
    <Dialog title="Nouvelle note d’honoraires" onClose={onClose}>
      <form className="grille-champs" onSubmit={form.onSubmit}>
        <Field label="Patient" className="large">
          {(id) => (
            <select id={id} name="patient" required defaultValue={patientId}>
              <option value="">Choisir un dossier</option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.lastName} {p.firstName}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Séance" className="large">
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
        <Field label="Libellé sur la note">{(id) => <input id={id} required maxLength={120} value={label} onChange={(event) => setLabel(event.target.value)} />}</Field>
        <Field label="Montant en euros">{(id) => <input id={id} required inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} />}</Field>
        <Choice legend="Règlement" options={[[LATER, 'À payer'], ...(Object.entries(METHODS) as [PaymentMethod, string][])]} value={method} onChange={setMethod} />
        <p className="aide large">Une note émise garde son numéro pour toujours : relisez avant de valider.</p>
        <div className="large">{form.problem}</div>
        <div className="actions large">
          <button type="submit" className="bouton">
            Émettre la note
          </button>
        </div>
      </form>
    </Dialog>
  );
}

export function InvoicePanel({ invoice: given, onClose }: { invoice: Invoice; onClose: () => void }) {
  const state = useRecords();
  const { act, print } = useDesk();
  const { day } = useClock();
  const invoice = state.invoices.find(({ id }) => id === given.id) ?? given;
  return (
    <Dialog title={`Note ${invoice.number}`} onClose={onClose} size="papier">
      <div className="actions">
        <button type="button" className="bouton" onClick={() => print(<InvoicePaper invoice={invoice} />)}>
          Imprimer ou enregistrer en PDF
        </button>
        {invoice.status === 'PAID' ? (
          <button type="button" className="lien" onClick={() => act((s) => actions.unpayInvoice(s, invoice.id), 'La note est de nouveau à payer.')}>
            Pas encore payée, en fait
          </button>
        ) : (
          <span className="encaisser">
            Payée aujourd’hui par{' '}
            {(Object.entries(METHODS) as [PaymentMethod, string][]).map(([method, name], i) => (
              <span key={method}>
                {i > 0 && (i === 3 ? ' ou ' : ', ')}
                <button type="button" className="lien" onClick={() => act((s) => actions.payInvoice(s, invoice.id, method, day), `Paiement noté : ${name.toLowerCase()}.`)}>
                  {name.toLowerCase()}
                </button>
              </span>
            ))}
            .
          </span>
        )}
      </div>
      <InvoicePaper invoice={invoice} />
    </Dialog>
  );
}

export function InvoicePaper({ invoice }: { invoice: Invoice }) {
  const { day } = useClock();
  return (
    <article className="papier-note">
      <header>
        <div>
          <strong>{PRACTICE.fullName}</strong>
          <p>
            {capital(PRACTICE.title)}
            <br />
            {PRACTICE.street}, {PRACTICE.postalCode} {PRACTICE.city}
            <br />
            {PRACTICE.phone}, {PRACTICE.email}
          </p>
        </div>
        <p>
          RPPS {PRACTICE.rpps}
          <br />
          SIRET {PRACTICE.siret}
        </p>
      </header>
      <h3>Note d’honoraires {invoice.number}</h3>
      <p>
        Émise le {fullDate(invoice.issuedAt)} pour <strong>{invoice.patientName}</strong>
      </p>
      <table>
        <thead>
          <tr>
            <th scope="col">Prestation</th>
            <th scope="col" className="nombre">
              Montant
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>{invoice.label}</td>
            <td className="nombre">{euros(invoice.euros)}</td>
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Total</th>
            <td className="nombre">{euros(invoice.euros)}</td>
          </tr>
        </tfoot>
      </table>
      <p>
        {invoice.status === 'PAID' && invoice.paidAt && invoice.method
          ? `Payée le ${fullDate(invoice.paidAt)}, ${{ CB: 'par carte', VIREMENT: 'par virement', ESPECES: 'en espèces', CHEQUE: 'par chèque' }[invoice.method]}.`
          : `À régler avant le ${fullDate(invoice.dueAt)}${isOverdue(invoice, day) ? ' (échéance dépassée)' : ''}, par carte, virement, chèque ou espèces.`}
      </p>
      <p className="petit">{PRACTICE.vatMention}. Les consultations de diététique ne sont pas remboursées par la Sécurité sociale ; votre mutuelle peut en prendre une partie en charge sur présentation de cette note.</p>
    </article>
  );
}
