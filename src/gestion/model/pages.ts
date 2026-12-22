import type { IconName } from '../../ui/Icon.tsx';

/** Le menu, dans l'ordre. `about` se lit sous le nom dans la recherche, `also` aide seulement à trouver la page. */
export const PAGES: { id: string; label: string; icon: IconName; about: string; also?: string }[] = [
  { id: 'journee', label: 'Ma journée', icon: 'soleil', about: 'Rendez-vous, tâches et alertes de suivi', also: 'accueil aujourd’hui' },
  { id: 'patients', label: 'Patients', icon: 'patients', about: 'Dossiers cliniques, mesures et comptes rendus' },
  { id: 'agenda', label: 'Agenda', icon: 'agenda', about: 'Consultations au cabinet et en visio', also: 'semaine rendez-vous planning téléconsultation' },
  { id: 'plans', label: 'Plans & Ciqual', icon: 'couverts', about: 'Menus, portions et apports calculés', also: 'plans alimentaires repas modèles calculateur' },
  { id: 'honoraires', label: 'Facturation', icon: 'facture', about: 'Notes d’honoraires sans TVA et livre des recettes', also: 'factures paiement comptabilité bnc' },
  { id: 'relances', label: 'Relances', icon: 'courriers', about: 'Courriers à relire puis à envoyer', also: 'rappels e-mail modèles' },
  { id: 'livrets', label: 'Livret patient', icon: 'livret', about: 'Compte rendu, menu, courses et fiches à remettre', also: 'imprimer carnet pdf' },
  { id: 'messages', label: 'Messages', icon: 'message', about: 'Ce que les visiteurs écrivent depuis le site', also: 'contact formulaire' },
  { id: 'securite', label: 'RGPD & sécurité', icon: 'bouclier', about: 'Sauvegardes, consentements, sessions et journal', also: 'coffre mot de passe accès' },
];

/** « #patient/abc/suivi » donne ['patient', 'abc', 'suivi']. Une adresse inconnue ramène à la journée. */
export function readRoute(hash: string): [page: string, item?: string, part?: string] {
  const [page, item, part] = hash.slice(1).split('/');
  return page === 'patient' || PAGES.some(({ id }) => id === page) ? [page, item, part] : ['journee'];
}
