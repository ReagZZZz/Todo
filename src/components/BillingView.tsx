'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Mail,
  Plus,
  Printer,
  Receipt,
  X,
} from 'lucide-react';
import { useDietia } from '@/context/DietiaContext';
import { Invoice, PaymentMethod } from '@/types/dietia';

export function BillingView() {
  const {
    invoices,
    patients,
    practitioner,
    createInvoice,
    markInvoicePaid,
    remindInvoice,
    exportInvoicesCsv,
    openPatient,
  } = useDietia();

  const [showNew, setShowNew] = useState(false);
  const [patientId, setPatientId] = useState(patients[0]?.id || '');
  const [serviceLabel, setServiceLabel] = useState('Consultation de suivi diététique (45 min)');
  const [amount, setAmount] = useState('50');
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);

  const totalPaid = invoices.filter((i) => i.status === 'PAID').reduce((s, i) => s + i.amountEur, 0);
  const totalPending = invoices.filter((i) => i.status === 'PENDING').reduce((s, i) => s + i.amountEur, 0);
  const totalOverdue = invoices.filter((i) => i.status === 'OVERDUE').reduce((s, i) => s + i.amountEur, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="font-serif text-2xl font-semibold">Facturation & Comptabilité BNC</h1>
          <p className="text-sm text-[#6B7C75] dark:text-[#9FB2AA]">
            Notes d’honoraires exonérées de TVA (Art. 261-4-1° du CGI) · Export livre des recettes BNC / Micro-BNC
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={exportInvoicesCsv} className="clinical-btn-secondary">
            <Download className="w-4 h-4" /> Export CSV comptable
          </button>
          <button onClick={() => setShowNew((v) => !v)} className="clinical-btn-primary">
            <Plus className="w-4 h-4" /> Nouvelle note d’honoraires
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 no-print">
        <div className="clinical-card p-5">
          <span className="text-xs font-medium text-[#6B7C75]">Encaissé (net sans TVA)</span>
          <p className="text-2xl font-semibold text-sage-700 dark:text-sage-400 mt-1">{totalPaid.toFixed(2)} €</p>
          <span className="text-xs text-[#6B7C75]">Régime déclaré : {practitioner.taxRegime}</span>
        </div>
        <div className="clinical-card p-5">
          <span className="text-xs font-medium text-[#6B7C75]">En attente de règlement</span>
          <p className="text-2xl font-semibold text-amber-700 dark:text-amber-300 mt-1">{totalPending.toFixed(2)} €</p>
          <span className="text-xs text-[#6B7C75]">Échéance sous 7 jours</span>
        </div>
        <div className="clinical-card p-5">
          <span className="text-xs font-medium text-[#6B7C75]">Impayés à relancer</span>
          <p className="text-2xl font-semibold text-red-600 dark:text-red-400 mt-1">{totalOverdue.toFixed(2)} €</p>
          <span className="text-xs text-[#6B7C75]">Relance amiable en 1 clic</span>
        </div>
      </div>

      {/* Create Invoice Form */}
      {showNew && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!patientId) return;
            createInvoice(patientId, serviceLabel, parseFloat(amount) || 50);
            setShowNew(false);
          }}
          className="clinical-card p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end no-print"
        >
          <div>
            <label className="block text-xs font-medium mb-1">Patient</label>
            <select value={patientId} onChange={(e) => setPatientId(e.target.value)} className="clinical-input">
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.firstName} {p.lastName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Prestation</label>
            <input value={serviceLabel} onChange={(e) => setServiceLabel(e.target.value)} className="clinical-input" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Montant (€ sans TVA)</label>
            <input type="number" min={0} step="1" value={amount} onChange={(e) => setAmount(e.target.value)} className="clinical-input" />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="clinical-btn-primary flex-1">
              Émettre
            </button>
            <button type="button" onClick={() => setShowNew(false)} className="clinical-btn-secondary">
              Annuler
            </button>
          </div>
        </form>
      )}

      {/* Invoices Table */}
      <div className="clinical-card overflow-hidden no-print">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-[#6B7C75] bg-sand-50 dark:bg-[#131E1B] border-b border-[#E5E0D5] dark:border-[#243631]">
                <th className="py-3 px-4 font-semibold">N° Facture</th>
                <th className="py-3 px-4 font-semibold">Date</th>
                <th className="py-3 px-4 font-semibold">Patient</th>
                <th className="py-3 px-4 font-semibold">Acte / Prestation</th>
                <th className="py-3 px-4 font-semibold">Montant</th>
                <th className="py-3 px-4 font-semibold">Statut</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE2] dark:divide-[#20302B]">
              {invoices.map((inv) => {
                const patient = patients.find((p) => p.id === inv.patientId);
                return (
                  <tr key={inv.id} className="hover:bg-sand-50/50 dark:hover:bg-[#192723]">
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold">{inv.invoiceNumber}</td>
                    <td className="py-3.5 px-4 text-xs text-[#6B7C75]">{inv.issuedAt}</td>
                    <td className="py-3.5 px-4 font-medium">
                      {patient ? (
                        <button onClick={() => openPatient(patient.id, 'facturation')} className="hover:text-sage-700">
                          {patient.firstName} {patient.lastName}
                        </button>
                      ) : (
                        'Patient archivé'
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#4D5E57] dark:text-[#9FB2AA]">{inv.serviceLabel}</td>
                    <td className="py-3.5 px-4 font-semibold">{inv.amountEur.toFixed(2)} €</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                          inv.status === 'PAID'
                            ? 'bg-sage-50 text-sage-700 dark:bg-sage-900/40 dark:text-sage-300'
                            : inv.status === 'OVERDUE'
                            ? 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                            : 'bg-amber-50 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200'
                        }`}
                      >
                        {inv.status === 'PAID'
                          ? `Payée · ${inv.paymentMethod}`
                          : inv.status === 'OVERDUE'
                          ? `Impayée (${inv.reminderCount} rel.)`
                          : 'En attente'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => setPreviewInvoice(inv)}
                          className="p-1.5 rounded-lg border border-[#E5E0D5] dark:border-[#283B36] hover:bg-sand-100 dark:hover:bg-[#1D2C28]"
                          title="Aperçu & impression PDF"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        {inv.status !== 'PAID' && (
                          <>
                            <select
                              aria-label="Enregistrer le mode de paiement"
                              defaultValue=""
                              onChange={(e) => {
                                if (e.target.value) markInvoicePaid(inv.id, e.target.value as PaymentMethod);
                              }}
                              className="text-xs rounded-lg border border-sage-300 dark:border-sage-700 bg-sage-50 dark:bg-sage-900/30 px-2 py-1 text-sage-800 dark:text-sage-200 font-medium"
                            >
                              <option value="" disabled>
                                Encaisser...
                              </option>
                              <option value="CB">CB</option>
                              <option value="VIREMENT">Virement</option>
                              <option value="ESPECES">Espèces</option>
                              <option value="CHEQUE">Chèque</option>
                            </select>
                            <button
                              onClick={() => remindInvoice(inv.id)}
                              className="p-1.5 rounded-lg border border-[#E5E0D5] dark:border-[#283B36] hover:bg-sand-100"
                              title="Envoyer une relance amiable"
                            >
                              <Mail className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Printable Legal French Invoice Modal */}
      {previewInvoice && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setPreviewInvoice(null)}
        >
          <div
            className="w-full max-w-2xl bg-white text-[#182621] rounded-2xl shadow-2xl p-8 print-container max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-[#E5E0D5] pb-5 mb-6">
              <div>
                <p className="font-serif text-xl font-semibold text-sage-700">{practitioner.cabinetName}</p>
                <p className="text-sm font-medium mt-0.5">
                  {practitioner.firstName} {practitioner.lastName} — {practitioner.title}
                </p>
                <p className="text-xs text-[#6B7C75] mt-1">
                  {practitioner.address}, {practitioner.city} · Tél : {practitioner.phone}
                </p>
                <p className="text-xs text-[#6B7C75]">
                  RPPS : {practitioner.rpps} · ADELI : {practitioner.adeli} · SIRET : {practitioner.siret}
                </p>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sage-700">
                  <Receipt className="w-4 h-4" /> Note d’honoraires
                </span>
                <p className="font-mono text-base font-bold mt-1">{previewInvoice.invoiceNumber}</p>
                <p className="text-xs text-[#6B7C75]">Émise le {previewInvoice.issuedAt}</p>
              </div>
            </div>

            {(() => {
              const p = patients.find((item) => item.id === previewInvoice.patientId);
              return (
                <div className="mb-6 p-4 rounded-xl bg-sand-50 border border-[#E5E0D5] text-sm">
                  <p className="text-xs font-semibold uppercase text-[#6B7C75] mb-1">Patient / Destinataire (pour mutuelle)</p>
                  <p className="font-semibold">{p ? `${p.firstName} ${p.lastName}` : 'Patient'}</p>
                  {p && <p className="text-xs text-[#4D5E57]">{p.city} · {p.email}</p>}
                </div>
              );
            })()}

            <table className="w-full text-sm mb-6">
              <thead>
                <tr className="border-b border-[#E5E0D5] text-left text-xs text-[#6B7C75]">
                  <th className="py-2">Désignation de l’acte</th>
                  <th className="py-2 text-right">TVA</th>
                  <th className="py-2 text-right">Total net à payer</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-[#EFEBE1]">
                  <td className="py-4 font-medium">{previewInvoice.serviceLabel}</td>
                  <td className="py-4 text-right text-[#6B7C75]">Exonéré (0 %)</td>
                  <td className="py-4 text-right font-bold">{previewInvoice.amountEur.toFixed(2)} €</td>
                </tr>
              </tbody>
            </table>

            <div className="p-4 rounded-xl bg-sage-50 border border-sage-200 text-xs text-sage-900 space-y-1 mb-6">
              <p className="font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-sage-700" />
                {previewInvoice.vatMention}
              </p>
              <p>
                Statut :{' '}
                {previewInvoice.status === 'PAID'
                  ? `Acquittée le ${previewInvoice.paidAt} par ${previewInvoice.paymentMethod} — Facture acquittée valant justificatif de remboursement mutuelle.`
                  : `En attente de règlement (échéance : ${previewInvoice.dueAt}).`}
              </p>
            </div>

            <div className="flex justify-end gap-2 no-print">
              <button onClick={() => setPreviewInvoice(null)} className="clinical-btn-secondary">
                <X className="w-4 h-4" /> Fermer
              </button>
              <button onClick={() => window.print()} className="clinical-btn-primary">
                <Printer className="w-4 h-4" /> Imprimer / Enregistrer PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
