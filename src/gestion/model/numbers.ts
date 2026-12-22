const whole = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
const cents = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const tenth = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });

export const euros = (value: number): string => `${Number.isInteger(value) ? whole.format(value) : cents.format(value)} €`;
/** Une décimale au plus, avec la virgule. */
export const decimal = (value: number): string => tenth.format(value).replace(/^-0$/, '0');
/** Avec son signe : « -1,5 », « +2 ». */
export const signed = (value: number): string => (value > 0 ? '+' : '') + decimal(value);
/** Lit « 72,5 » comme « 72.5 ». Rend null si ce n'est pas un nombre positif. */
export function parseDecimal(text: string): number | null {
  const value = Number(text.trim().replace(',', '.'));
  return text.trim() !== '' && Number.isFinite(value) && value >= 0 ? value : null;
}
