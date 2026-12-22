import { type ReactNode, useState } from 'react';
import { Icon } from '../../ui/Icon.tsx';
import * as actions from '../model/actions.ts';
import { csv } from '../model/csv.ts';
import { fullDate } from '../model/dates.ts';
import { invoiceRows, isOverdue, received, sum } from '../model/invoices.ts';
import { euros } from '../model/numbers.ts';
import { useClock, useDesk, useRecords } from '../app/desk.tsx';
import { InvoiceChip, InvoicePaper } from '../panels/InvoicePanels.tsx';
import { Choice, download } from '../ui/pieces.tsx';

export function InvoicesView() {
  const state = useRecords();
  const { open, act, print } = useDesk();
  const { day } = useClock();
  const [filter, setFilter] = useState<'toutes' | 'PENDING' | 'PAID'>('toutes');
  const pending = state.invoices.filter((invoice) => invoice.status === 'PENDING');
  const late = pending.filter((invoice) => isOverdue(invoice, day));
  const known = new Set(state.patients.map((patient) => patient.id));
  const shown = state.invoices.filter((invoice) => filter === 'toutes' || invoice.status === filter).sort((a, b) => b.number.localeCompare(a.number, 'fr', { numeric: true }));

  return (
    <>
      <div className="tete">
        <div>
          <h1>Facturation & Comptabilité BNC</h1>
          <p className="sous-titre">Notes d’honoraires sans TVA (article 261-4-1° du CGI) · Livre des recettes BNC / Micro-BNC</p>
        </div>
        <div className="tete-gestes">
          {state.invoices.length > 0 && (
            <button
              type="button"
              className="bouton secondaire"
              onClick={() => {
                download(`honoraires-${day}.csv`, csv(invoiceRows(state.invoices)), 'text/csv;charset=utf-8');
                act((s) => actions.log(s, 'Livre des recettes exporté', `${state.invoices.length} notes`));
              }}
            >
              <Icon name="telecharger" /> Export CSV comptable
            </button>
          )}
          <button type="button" className="bouton" onClick={() => open({ kind: 'honoraires' })}>
            <Icon name="plus" /> Nouvelle note d’honoraires
          </button>
        </div>
      </div>

      <dl className="chiffres trois">
        <Amount label="Encaissé (net sans TVA)" value={received(state.invoices, day)} tone="sauge">
          Depuis le 1er janvier {day.slice(0, 4)}
        </Amount>
        <Amount label="En attente de règlement" value={sum(pending) - sum(late)} tone="ambre">
          Échéance sous 7 jours
        </Amount>
        <Amount label="Impayés à relancer" value={sum(late)} tone="rouge">
          {late.length ? <a href="#relances">Voir les courriers préparés</a> : 'Aucun retard'}
        </Amount>
      </dl>

      {state.invoices.length === 0 ? (
        <div className="carte vide">
          <p>
            <strong>Aucune note d’honoraires pour l’instant</strong>
          </p>
          <p>La première portera le numéro 1 de l’année.</p>
        </div>
      ) : (
        <>
          <Choice legend="Montrer" options={[['toutes', 'Toutes'], ['PENDING', 'En attente'], ['PAID', 'Payées']] as const} value={filter} onChange={setFilter} small />
          <div className="carte bord-a-bord">
            <table className="tableau empile">
              <thead>
                <tr>
                  <th scope="col">N° Facture</th>
                  <th scope="col">Date</th>
                  <th scope="col">Patient</th>
                  <th scope="col">Acte / Prestation</th>
                  <th scope="col" className="nombre">
                    Montant
                  </th>
                  <th scope="col">Statut</th>
                  <th scope="col" className="nombre">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((invoice) => (
                  <tr key={invoice.id}>
                    <th scope="row">
                      <button type="button" className="numero" onClick={() => open({ kind: 'note', invoice })}>
                        {invoice.number}
                      </button>
                    </th>
                    <td data-label="Date">{fullDate(invoice.issuedAt)}</td>
                    <td data-label="Patient">{known.has(invoice.patientId) ? <a href={`#patient/${invoice.patientId}/honoraires`}>{invoice.patientName}</a> : invoice.patientName}</td>
                    <td data-label="Acte">{invoice.label}</td>
                    <td data-label="Montant" className="nombre">
                      <strong>{euros(invoice.euros)}</strong>
                    </td>
                    <td data-label="Statut">
                      <InvoiceChip invoice={invoice} />
                    </td>
                    <td className="tableau-geste">
                      {isOverdue(invoice, day) && (
                        <a className="bouton secondaire petit carre" href="#relances" aria-label={`Relancer pour la note ${invoice.number}`} title="Relancer">
                          <Icon name="courriel" />
                        </a>
                      )}
                      {invoice.status === 'PENDING' && (
                        <button type="button" className="bouton secondaire petit vert" aria-label={`Encaisser la note ${invoice.number}`} onClick={() => open({ kind: 'note', invoice })}>
                          Encaisser
                        </button>
                      )}
                      <button type="button" className="bouton secondaire petit carre" aria-label={`Imprimer la note ${invoice.number}`} title="Imprimer ou enregistrer en PDF" onClick={() => print(<InvoicePaper invoice={invoice} />)}>
                        <Icon name="imprimer" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!shown.length && <p className="vide">Aucune note dans cette liste.</p>}
          </div>
        </>
      )}
    </>
  );
}

const Amount = ({ label, value, tone, children }: { label: string; value: number; tone: 'sauge' | 'ambre' | 'rouge'; children: ReactNode }) => (
  <div className="carte chiffre" data-ton={tone}>
    <dt>{label}</dt>
    <dd>
      <strong>{euros(value)}</strong>
      <span>{children}</span>
    </dd>
  </div>
);
