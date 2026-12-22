import { fullDate } from './dates.ts';
import { euros } from './numbers.ts';
import { PAGES } from './pages.ts';
import { fullName } from './patients.ts';
import { plain } from './plans.ts';
import type { State } from './types.ts';

export interface Found {
  key: string;
  title: string;
  detail: string;
  href: string;
}

/** Tous les mots doivent s'y trouver, dans n'importe quel ordre. Le titre pèse plus que le reste. */
export function search(state: State, query: string): Found[] {
  const words = plain(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const digits = query.replace(/\D/g, '');
  const found: (Found & { score: number })[] = [];
  const consider = (item: Found, more = '', phone = '') => {
    const title = plain(item.title);
    const all = `${title} ${plain(item.detail)} ${plain(more)}`;
    const byPhone = digits.length >= 4 && /^[\d\s.+]+$/.test(query) && phone.replace(/\D/g, '').includes(digits);
    if (!byPhone && !words.every((word) => all.includes(word))) return;
    const inTitle = words.filter((word) => title.split(/[\s’'-]+/).some((part) => part.startsWith(word))).length;
    found.push({ ...item, score: byPhone ? 10 : inTitle });
  };

  for (const patient of state.patients) {
    consider({ key: patient.id, title: fullName(patient), detail: patient.goal, href: `#patient/${patient.id}` }, `${patient.email} ${patient.city} ${patient.preferences.join(' ')}`, patient.phone);
  }
  for (const { id, label, also } of PAGES) consider({ key: id, title: label, detail: 'Page', href: `#${id}` }, also);
  const names = new Map(state.patients.map((patient) => [patient.id, fullName(patient)]));
  for (const plan of state.plans) consider({ key: plan.id, title: plan.title, detail: plan.patientId ? `Plan de ${names.get(plan.patientId)}` : 'Plan modèle', href: `#plans/${plan.id}` }, plan.tags.join(' '));
  for (const sheet of state.sheets) consider({ key: sheet.id, title: sheet.title, detail: sheet.patientId ? `Fiche de ${names.get(sheet.patientId)}` : 'Fiche', href: sheet.patientId ? `#patient/${sheet.patientId}/plans` : '#livrets' });
  for (const invoice of state.invoices) consider({ key: invoice.id, title: invoice.number, detail: `${invoice.patientName}, ${euros(invoice.euros)}, ${fullDate(invoice.issuedAt)}`, href: '#honoraires' });

  return found
    .sort((a, b) => b.score - a.score)
    .slice(0, 12)
    .map(({ score: _, ...item }) => item);
}
