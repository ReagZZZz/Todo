/**
 * Tout ce que le site et Diétia savent du cabinet : identité, horaires, tarifs, accès.
 * Un changement ici se répercute sur la vitrine, les pages légales et les notes d'honoraires.
 */

export const PRACTICE = {
  firstName: 'Claire',
  lastName: 'Delacroix',
  fullName: 'Claire Delacroix',
  title: 'diététicienne-nutritionniste diplômée d’État',
  rpps: '10008472915',
  registration: 'inscrite au répertoire RPPS (ex-ADELI), ARS Auvergne-Rhône-Alpes',
  siret: '894 312 054 00028',
  street: '42 Cours Franklin Roosevelt',
  postalCode: '69006',
  city: 'Lyon',
  /** Le lieu comme on le dit, dans l'en-tête, le titre de la page et les moteurs de recherche. */
  area: 'Lyon 6e',
  coordinates: { lat: 45.7689, lng: 4.8467 },
  phone: '04 72 00 14 82',
  phoneHref: 'tel:+33472001482',
  email: 'contact@claire-delacroix-dieteticienne.fr',
  /**
   * Adresse de la réservation en ligne. Celle-ci ouvre l'accueil de Doctolib : à remplacer par la
   * fiche du cabinet, par exemple https://www.doctolib.fr/dieteticien/lyon/prenom-nom.
   */
  bookingUrl: 'https://www.doctolib.fr/',
  bookingPlatform: 'Doctolib',
  /** Adresse publique du site. À changer le jour où un nom de domaine y est rattaché. */
  siteUrl: 'https://dietia.paulanne50490.workers.dev',
  /**
   * Médiateur de la consommation dont relève le cabinet : nom, adresse, site. Son affichage est
   * obligatoire (article L. 616-1 du Code de la consommation).
   */
  mediator: '',
  vatMention: 'TVA non applicable, article 261-4-1° du CGI',
} as const;

/** Heures d'ouverture, du lundi au dimanche, en heures décimales. */
export const OPENING_HOURS: { day: string; open: [number, number] | null }[] = [
  { day: 'Lundi', open: [8.5, 19.5] },
  { day: 'Mardi', open: [8.5, 19.5] },
  { day: 'Mercredi', open: [8.5, 19.5] },
  { day: 'Jeudi', open: [8.5, 19.5] },
  { day: 'Vendredi', open: [8.5, 19.5] },
  { day: 'Samedi', open: [9, 13] },
  { day: 'Dimanche', open: null },
];

export const TARIFFS = {
  first: { label: 'Bilan', minutes: 60, euros: 65, studentEuros: 50 },
  followUp: { label: 'Suivi', minutes: 40, euros: 45, studentEuros: 35 },
  quarter: { label: 'Trois mois', followUps: 3, euros: 185 },
} as const;

export const CREDENTIALS = [
  { title: 'Diplôme d’État de diététicienne-nutritionniste', detail: `N° RPPS ${PRACTICE.rpps}` },
  { title: 'DU Nutrition clinique et métabolisme', detail: 'Université Claude Bernard Lyon 1' },
  { title: 'Formation approche psycho-comportementale', detail: 'Sensations alimentaires et suivi sans restriction' },
  { title: 'Formation troubles digestifs et FODMAPs', detail: 'Protocole clinique Monash University' },
];

/** Où se passe la consultation ; aussi la liste des valeurs acceptées par le formulaire. */
export const PLACES = {
  cabinet: 'Au cabinet',
  visio: 'En visio',
  indifferent: 'Peu importe',
} as const;
export type PlaceId = keyof typeof PLACES;

/** Sujets proposés par le formulaire ; aussi la liste des valeurs acceptées par le serveur. */
export const SUBJECTS = {
  poids: 'Bilan initial : gestion du poids',
  digestion: 'Bilan initial : troubles digestifs',
  grossesse: 'Bilan initial : grossesse & post-partum',
  sport: 'Bilan initial : nutrition du sportif',
  metabolique: 'Bilan initial : pathologie métabolique',
  pediatrie: 'Bilan initial : pédiatrie / enfant',
  creneau: 'Demande de créneau sur mesure',
  tarif: 'Question sur le tarif étudiant ou la mutuelle',
} as const;
export type SubjectId = keyof typeof SUBJECTS;

/** Durée de conservation des messages, annoncée dans la politique de confidentialité. */
export const MESSAGE_RETENTION_MONTHS = 12;
