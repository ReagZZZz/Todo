import { count } from './dates.ts';
import { DEFAULT_TEMPLATES } from './letters.ts';
import type { LetterKind, LetterRule, State } from './types.ts';

export const emptyState = (): State => ({
  version: 6,
  demo: false,
  patients: [],
  appointments: [],
  plans: [],
  sheets: [],
  invoices: [],
  letterRules: Object.fromEntries(Object.entries(DEFAULT_TEMPLATES).map(([kind, template]) => [kind, { enabled: true, ...template }])) as Record<LetterKind, LetterRule>,
  lettersDone: [],
  diary: [],
  wellness: {},
  chat: [],
  tasks: [],
  journal: [],
  replyHours: { days: 'du lundi au vendredi', start: '09:00', end: '18:30' },
});

/** « deux dossiers, trois notes d’honoraires et un plan » ; rien quand il n'y a rien. */
export function inventory({ patients, invoices, plans }: State): string {
  const parts = [
    patients.length && count(patients.length, 'dossier'),
    invoices.length && count(invoices.length, 'note d’honoraires', 'notes d’honoraires', 'f'),
    plans.length && count(plans.length, 'plan'),
  ].filter(Boolean);
  return parts.join(', ').replace(/, ([^,]*)$/, ' et $1');
}
