import { useState } from 'react';
import * as actions from '../model/actions.ts';
import { csv } from '../model/csv.ts';
import { fullDate } from '../model/dates.ts';
import { invoiceRows, isOverdue, METHODS, sum } from '../model/invoices.ts';
import { euros } from '../model/numbers.ts';
import { useClock, useDesk, useRecords } from '../app/desk.tsx';
import { Choice, download } from '../ui/pieces.tsx';

export function InvoicesView() {
  const state = useRecords();
  const { open, act } = useDesk();
  const { day } = useClock();
  const [filter, setFilter] = useState<'toutes' | 'PENDING' | 'PAID'>('toutes');
  const year = day.slice(0, 4);
  const received = sum(state.invoices.filter((invoice) => invoice.status === 'PAID' && invoice.paidAt?.startsWith(year)));
  const pending = state.invoices.filter((invoice) => invoice.status === 'PENDING');
  const late = pending.filter((invoice) => isOverdue(invoice, day));
  const known = new Set(state.patients.map((patient) => patient.id));
  const shown = state.invoices.filter((invoice) => filter === 'toutes' || invoice.status === filter).sort((a, b) => b.number.localeCompare(a.number, 'fr', { numeric: true }));

  return (
    <>
      <div className="tete">
        <div>
          <h1>Honoraires</h1>
          <p className="phrase petite">
            {euros(received)} encaissés en {year}.{' '}
            {pending.length ? (
              <>
                {euros(sum(pending))} à recevoir{late.length > 0 && <>, dont <strong className="accent">{euros(sum(late))} en retard</strong></>}.
              </>
            ) : (
              'Rien en attente.'
            )}
          </p>
        </div>
        <button type="button" className="bouton" onClick={() => open({ kind: 'honoraires' })}>
          Nouvelle note
        </button>
      </div>
      {state.invoices.length === 0 ? (
        <p>Aucune note d’honoraires pour l’instant.</p>
      ) : (
        <>
          <div className="filtres">
            <Choice legend="Montrer" options={[['toutes', 'Toutes'], ['PENDING', `À payer ${pending.length}`], ['PAID', 'Payées']] as const} value={filter} onChange={setFilter} small />
            <button
              type="button"
              className="lien"
              onClick={() => {
                download(`honoraires-${day}.csv`, csv(invoiceRows(state.invoices)), 'text/csv;charset=utf-8');
                act((s) => actions.log(s, 'Livre des recettes exporté', `${state.invoices.length} notes`));
              }}
            >
              Exporter pour le tableur
            </button>
          </div>
          <table className="tableau empile">
            <thead>
              <tr>
                <th scope="col">Numéro</th>
                <th scope="col">Patient</th>
                <th scope="col">Émise le</th>
                <th scope="col">Séance</th>
                <th scope="col" className="nombre">
                  Montant
                </th>
                <th scope="col">État</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((invoice) => (
                <tr key={invoice.id}>
                  <th scope="row">
                    <button type="button" className="lien" onClick={() => open({ kind: 'note', invoice })}>
                      {invoice.number}
                    </button>
                  </th>
                  <td data-label="Patient">{known.has(invoice.patientId) ? <a href={`#patient/${invoice.patientId}/honoraires`}>{invoice.patientName}</a> : invoice.patientName}</td>
                  <td data-label="Émise le">{fullDate(invoice.issuedAt)}</td>
                  <td data-label="Séance">{invoice.label}</td>
                  <td data-label="Montant" className="nombre">
                    {euros(invoice.euros)}
                  </td>
                  <td data-label="État">
                    {invoice.status === 'PAID' ? (
                      <>
                        Payée <span className="discret">{invoice.method && METHODS[invoice.method].toLowerCase()}</span>
                      </>
                    ) : isOverdue(invoice, day) ? (
                      <strong className="accent">En retard</strong>
                    ) : (
                      'À payer'
                    )}
                    {invoice.reminders > 0 && invoice.status === 'PENDING' && <span className="discret"> relancée {invoice.reminders} fois</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </>
  );
}
