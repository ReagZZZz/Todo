export const PAGES: { id: string; label: string; also?: string }[] = [
  { id: 'journee', label: 'Ma journée', also: 'accueil aujourd’hui tâches' },
  { id: 'agenda', label: 'Agenda', also: 'semaine rendez-vous planning' },
  { id: 'patients', label: 'Patients', also: 'dossiers' },
  { id: 'plans', label: 'Plans', also: 'menus alimentaires repas' },
  { id: 'livrets', label: 'Livrets', also: 'imprimer courses carnet fiches' },
  { id: 'honoraires', label: 'Honoraires', also: 'factures notes paiement comptabilité' },
  { id: 'relances', label: 'Relances', also: 'courriers rappels e-mail' },
  { id: 'messages', label: 'Messages', also: 'site contact formulaire' },
  { id: 'securite', label: 'Sécurité', also: 'sauvegarde coffre mot de passe sessions rgpd accords' },
];

/** « #patient/abc/suivi » donne ['patient', 'abc', 'suivi']. Une adresse inconnue ramène à la journée. */
export function readRoute(hash: string): [page: string, item?: string, part?: string] {
  const [page, item, part] = hash.slice(1).split('/');
  return page === 'patient' || PAGES.some(({ id }) => id === page) ? [page, item, part] : ['journee'];
}
