import { PRACTICE } from '../../cabinet/practice.ts';
import { addDays, daysBetween, fullDate, hour, longDate } from './dates.ts';
import { isOverdue } from './invoices.ts';
import { euros } from './numbers.ts';
import { followUp, hasConsent, lastVisit, nextVisit } from './patients.ts';
import type { Appointment, Day, Invoice, LetterKind, Patient, State } from './types.ts';

/**
 * Diétia n'envoie rien toute seule : elle prépare un e-mail, la praticienne le relit et l'envoie
 * depuis sa messagerie. Un e-mail ordinaire n'est pas confidentiel, donc aucun modèle ne parle de santé.
 */
export const LETTERS: Record<LetterKind, { name: string; when: string; about: string }> = {
  rappel: { name: 'Rappel de rendez-vous', when: 'La veille ou l’avant-veille, avec l’accord du patient', about: 'Redonne le jour, l’heure et le lieu, et demande de prévenir en cas d’empêchement.' },
  questionnaire: { name: 'Avant un premier bilan', when: 'Dans les quatre jours qui précèdent', about: 'Invite à noter trois jours de repas et à apporter les derniers résultats d’analyses.' },
  quinzaine: { name: 'Point à quinze jours', when: 'Deux semaines après une visite, avec l’accord du patient', about: 'Demande ce qui fonctionne et ce qui reste difficile, sans attendre le rendez-vous suivant.' },
  nouvelles: { name: 'Reprise de contact', when: 'Plus de trente jours sans visite ni rendez-vous prévu', about: 'Prend des nouvelles en douceur et propose de reprendre le suivi.' },
  avis: { name: 'Avis sur le suivi', when: 'Après la troisième visite, une seule fois', about: 'Demande ce qui a été utile et ce qui pourrait être amélioré.' },
  impaye: { name: 'Note d’honoraires en retard', when: 'Dès le lendemain de l’échéance', about: 'Rappelle le numéro, le montant et les moyens de régler la note.' },
};

/** Entre deux relances d'une même note. */
const REMINDER_GAP_DAYS = 15;

const SIGNATURE = '\n\nBien à vous,\n{signature}';

export const DEFAULT_TEMPLATES: Record<LetterKind, { subject: string; body: string }> = {
  rappel: {
    subject: 'Votre rendez-vous du {date}',
    body: `Bonjour {prénom},\n\nJe vous rappelle notre rendez-vous du {date} à {heure}, {lieu}.\n\nEn cas d’empêchement, merci de me prévenir au {téléphone}, pour que je puisse proposer ce créneau à une autre personne.${SIGNATURE}`,
  },
  questionnaire: {
    subject: 'Avant notre premier rendez-vous',
    body: `Bonjour {prénom},\n\nNotre premier rendez-vous est prévu le {date} à {heure}, {lieu}. D’ici là, notez si possible ce que vous mangez pendant trois jours ordinaires, sans rien changer à vos habitudes. Apportez vos derniers résultats d’analyses et la liste de vos traitements : merci de ne pas les envoyer par e-mail.${SIGNATURE}`,
  },
  quinzaine: {
    subject: 'Point après notre rendez-vous',
    body: `Bonjour {prénom},\n\nNotre rendez-vous date de deux semaines. Qu’est-ce qui fonctionne, et qu’est-ce qui reste difficile ? Quelques lignes suffisent, ou un appel au {téléphone}.${SIGNATURE}`,
  },
  nouvelles: {
    subject: 'Reprise de votre suivi',
    body: `Bonjour {prénom},\n\nNous ne nous sommes pas vus depuis quelque temps. Si vous souhaitez reprendre votre suivi, appelez-moi au {téléphone} ou répondez à ce message.${SIGNATURE}`,
  },
  avis: {
    subject: 'Votre avis sur le suivi',
    body: `Bonjour {prénom},\n\nNous nous sommes vus trois fois. Qu’est-ce qui vous a été utile, et que pourrais-je améliorer ? Votre réponse m’aidera à mieux accompagner les personnes que je reçois.${SIGNATURE}`,
  },
  impaye: {
    subject: 'Note d’honoraires {numéro}',
    body: `Bonjour {prénom},\n\nSauf erreur de ma part, la note {numéro} du {émission}, d’un montant de {montant}, n’est pas encore réglée. Si votre paiement est parti entre-temps, ne tenez pas compte de ce message. Vous pouvez régler par virement, carte ou chèque.${SIGNATURE}`,
  },
};

export interface Letter {
  /** Identifie le courrier : une fois préparé, il ne revient pas. */
  key: string;
  kind: LetterKind;
  patient: Patient;
  reason: string;
  subject: string;
  body: string;
}

/** Remplace {champ} par sa valeur. Un champ inconnu reste visible, pour qu'on le remarque à la relecture. */
export const fillTemplate = (text: string, values: Record<string, string>): string => text.replace(/\{([^{}]+)\}/g, (whole, name: string) => values[name] ?? whole);

export const mailLink = (to: string, subject: string, body: string): string =>
  `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\r?\n/g, '\r\n'))}`;

const common = (patient: Patient) => ({ prénom: patient.firstName, téléphone: PRACTICE.phone, signature: `${PRACTICE.fullName}\n${PRACTICE.street}, ${PRACTICE.postalCode} ${PRACTICE.city}` });
const about = (appointment: Appointment) => ({
  date: longDate(appointment.date),
  heure: hour(appointment.start),
  lieu: appointment.channel === 'VIDEO' ? 'en visio' : `au ${PRACTICE.street}`,
});

export function pendingLetters(state: Pick<State, 'patients' | 'appointments' | 'invoices' | 'letterRules' | 'lettersDone'>, now: Day): Letter[] {
  const done = new Set(state.lettersDone.map(({ key }) => key));
  const letters: Letter[] = [];
  const add = (kind: LetterKind, key: string, patient: Patient, reason: string, values: Record<string, string>) => {
    const rule = state.letterRules[kind];
    if (!rule.enabled || !patient.email || done.has(key)) return;
    const all = { ...common(patient), ...values };
    letters.push({ key, kind, patient, reason, subject: fillTemplate(rule.subject, all), body: fillTemplate(rule.body, all) });
  };
  const patients = new Map(state.patients.map((patient) => [patient.id, patient]));

  for (const appointment of state.appointments) {
    const patient = patients.get(appointment.patientId);
    if (!patient || appointment.status !== 'CONFIRMED') continue;
    const wait = daysBetween(now, appointment.date);
    const reason = `Rendez-vous ${longDate(appointment.date)} à ${hour(appointment.start)}`;
    if (wait >= 1 && wait <= 2 && hasConsent(patient, 'REMINDERS')) add('rappel', `rappel:${appointment.id}:${appointment.date}`, patient, reason, about(appointment));
    if (wait >= 1 && wait <= 4 && appointment.type === 'Bilan') add('questionnaire', `questionnaire:${appointment.id}`, patient, reason, about(appointment));
  }

  for (const patient of state.patients) {
    const seen = lastVisit(patient, state.appointments);
    if (seen) {
      const days = daysBetween(seen, now);
      if (days >= 14 && days <= 20 && !nextVisit(patient, state.appointments, now) && hasConsent(patient, 'REMINDERS')) {
        add('quinzaine', `quinzaine:${patient.id}:${seen}`, patient, `Dernière visite le ${fullDate(seen)}`, {});
      }
    }
    if (followUp(patient, state.appointments, now) === 'relancer') {
      add('nouvelles', `nouvelles:${patient.id}:${seen ?? patient.createdAt}`, patient, seen ? `Dernière visite le ${fullDate(seen)}` : `Dossier ouvert le ${fullDate(patient.createdAt)}, jamais de visite`, {});
    }
    const visits = state.appointments.filter((a) => a.patientId === patient.id && a.status === 'COMPLETED');
    if (visits.length >= 3 && visits.some((a) => a.date >= addDays(now, -14))) add('avis', `avis:${patient.id}`, patient, 'Trois visites ou plus', {});
  }

  for (const invoice of state.invoices) {
    const patient = patients.get(invoice.patientId);
    const recent = state.lettersDone.some(({ key, at }) => key.startsWith(`impaye:${invoice.id}:`) && daysBetween(at, now) < REMINDER_GAP_DAYS);
    if (patient && !recent && isOverdue(invoice, now)) add('impaye', reminderKey(invoice), patient, `${invoice.number}, ${euros(invoice.euros)}, due le ${fullDate(invoice.dueAt)}`, invoiceValues(invoice));
  }
  return letters;
}

const reminderKey = (invoice: Invoice) => `impaye:${invoice.id}:${invoice.reminders}`;
const invoiceValues = (invoice: Invoice) => ({ numéro: invoice.number, émission: fullDate(invoice.issuedAt), montant: euros(invoice.euros) });
