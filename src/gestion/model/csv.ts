/**
 * Tableau CSV pour un tableur français : point-virgule, virgule décimale, marque UTF-8.
 *
 * Un texte qui commence par = + - @ serait exécuté comme une formule à l'ouverture. Un patient
 * peut écrire ce qu'il veut dans son nom : une apostrophe force donc ces cases à rester du texte.
 */
export function csv(rows: (string | number)[][]): string {
  return '\uFEFF' + rows.map((row) => row.map(cell).join(';') + '\r\n').join('');
}

function cell(value: string | number): string {
  if (typeof value === 'number') return value.toFixed(2).replace('.', ',');
  const safe = /^[=+\-@\t\r\n]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}
