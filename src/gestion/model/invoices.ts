import type { Day, Invoice, PaymentMethod } from './types.ts';

export const METHODS: Record<PaymentMethod, string> = { CB: 'Carte', VIREMENT: 'Virement', ESPECES: 'Espèces', CHEQUE: 'Chèque' };
/** « Payée par carte », « Payée en espèces ». */
export const PAID_BY: Record<PaymentMethod, string> = { CB: 'par carte', VIREMENT: 'par virement', ESPECES: 'en espèces', CHEQUE: 'par chèque' };

/** Numérotation continue, une série par année : le plus grand numéro déjà émis, plus un. */
export function nextInvoiceNumber(invoices: Invoice[], day: Day): string {
  const year = day.slice(0, 4);
  const last = invoices.reduce((max, { number }) => {
    const match = /^FAC-(\d{4})-(\d+)$/.exec(number);
    return match && match[1] === year ? Math.max(max, Number(match[2])) : max;
  }, 0);
  return `FAC-${year}-${String(last + 1).padStart(4, '0')}`;
}

export const isOverdue = (invoice: Invoice, now: Day): boolean => invoice.status === 'PENDING' && invoice.dueAt < now;

export const sum = (invoices: Invoice[]): number => invoices.reduce((total, { euros }) => total + euros, 0);

/** Ce qui a été encaissé dans l'année du jour donné : c'est ce que déclare une profession libérale. */
export const received = (invoices: Invoice[], now: Day): number => sum(invoices.filter(({ status, paidAt }) => status === 'PAID' && paidAt?.slice(0, 4) === now.slice(0, 4)));

/** Le livre des recettes, prêt pour le tableur. */
export function invoiceRows(invoices: Invoice[]): (string | number)[][] {
  return [
    ['Numéro', 'Émise le', 'Patient', 'Prestation', 'Montant en euros', 'TVA', 'État', 'Règlement', 'Encaissée le'],
    ...[...invoices]
      .sort((a, b) => a.number.localeCompare(b.number, 'fr', { numeric: true }))
      .map((invoice) => [
        invoice.number,
        invoice.issuedAt,
        invoice.patientName,
        invoice.label,
        invoice.euros,
        'Exonérée, article 261-4-1° du CGI',
        invoice.status === 'PAID' ? 'Payée' : 'À payer',
        invoice.method ? METHODS[invoice.method] : '',
        invoice.paidAt ?? '',
      ]),
  ];
}
