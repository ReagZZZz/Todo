/**
 * Coordonnées et contenus du cabinet — tout est centralisé ici pour personnaliser facilement.
 */

export interface PracticeProfile {
  fullName: string;
  firstName: string;
  title: string;
  rpps: string;
  adeliNote: string;
  siret: string;
  city: string;
  district: string;
  postalCode: string;
  streetAddress: string;
  coordinates: { lat: number; lng: number };
  phoneDisplay: string;
  phoneHref: string;
  email: string;
  bookingUrl: string;
  bookingPlatform: string;
  accessNotes: string[];
  openingHours: { days: string; hours: string }[];
  hoursFlexibilityNote: string;
}

export const PRACTICE: PracticeProfile = {
  fullName: 'Claire Delacroix',
  firstName: 'Claire',
  title: 'Diététicienne-nutritionniste diplômée d’État',
  rpps: '10008472915',
  adeliNote: 'Inscrite au répertoire RPPS (ex-ADELI), ARS Auvergne-Rhône-Alpes',
  siret: '894 312 054 00028',
  city: 'Lyon',
  district: 'Lyon 6e',
  postalCode: '69006',
  streetAddress: '42 Cours Franklin Roosevelt',
  coordinates: { lat: 45.7689, lng: 4.8467 },
  phoneDisplay: '04 72 00 14 82',
  phoneHref: 'tel:+33472001482',
  email: 'contact@claire-delacroix-dieteticienne.fr',
  bookingUrl: 'https://www.doctolib.fr/',
  bookingPlatform: 'Doctolib',
  accessNotes: [
    'Métro A, arrêt Foch (2 minutes à pied), bus C6 et 27.',
    'Rez-de-cour avec accès de plain-pied (accessible PMR et poussettes).',
    'Parking Parc Morand à 180 m et arceaux vélos devant l’immeuble.',
    'Consultations également possibles en visio, où que vous soyez en France.',
  ],
  openingHours: [
    { days: 'Lundi au vendredi', hours: '8h30 – 19h30' },
    { days: 'Samedi', hours: '9h00 – 13h00' },
    { days: 'Dimanche', hours: 'Fermé' },
  ],
  hoursFlexibilityNote:
    'Mes horaires sont modulables sur demande : si aucun créneau en ligne ne colle à votre emploi du temps (tôt le matin, sur la pause de midi ou plus tard en soirée), appelez-moi ou envoyez-moi un message.',
};

export interface ConsultationMotif {
  id: string;
  shortTitle: string;
  title: string;
  tagline: string;
  detail: string;
  highlights: string[];
  recommendedFormula: string;
  bookingMotif: string;
}

export const CONSULTATION_MOTIFS: ConsultationMotif[] = [
  {
    id: 'poids',
    shortTitle: 'Poids et équilibre',
    title: 'Perte ou gestion de poids sans régime',
    tagline: 'En finir avec les régimes yo-yo et manger sans culpabiliser.',
    detail:
      'On part de ce que vous mangez vraiment aujourd’hui, de votre appétit et de vos horaires. Je ne donne pas de liste d’aliments interdits et la pesée n’est jamais obligatoire.',
    highlights: [
      'Comprendre sa faim, sa satiété et les envies du soir',
      'Trouver des repas simples pour le bureau et les sorties',
      'Avancer à un rythme qui tient dans le temps',
    ],
    recommendedFormula: 'On commence par un bilan d’1 heure (65 €, ou 50 € au tarif étudiant).',
    bookingMotif: 'Bilan initial : gestion du poids',
  },
  {
    id: 'digestion',
    shortTitle: 'Digestion & SII',
    title: 'Ballonnements, intestin irritable et confort digestif',
    tagline: 'Comprendre ce qui vous gêne sans tout supprimer de votre assiette.',
    detail:
      'Quand on a mal au ventre tous les jours, on finit souvent par enlever trop d’aliments. On prend le temps d’observer vos symptômes et, si c’est adapté, on teste le protocole FODMAPs de façon encadrée et temporaire.',
    highlights: [
      'Identifier ce qui déclenche vraiment vos douleurs ou ballonnements',
      'Mettre en place puis réintroduire les FODMAPs sans stress',
      'Garder une alimentation variée et agréable',
    ],
    recommendedFormula: 'Bilan initial d’1 heure (65 €, ou 50 € étudiant). Pensez à vos comptes-rendus médicaux si vous en avez.',
    bookingMotif: 'Bilan initial : troubles digestifs',
  },
  {
    id: 'grossesse',
    shortTitle: 'Grossesse',
    title: 'Grossesse, allaitement et post-partum',
    tagline: 'Couvrir vos besoins et ceux de bébé sans vous ajouter de charge mentale.',
    detail:
      'Diabète gestationnel, nausées, fatigue ou questions sur ce qu’on peut manger enceinte : on fait simple et rassurant, en lien avec votre sage-femme si besoin.',
    highlights: [
      'Suivi du diabète gestationnel sans manger triste',
      'Point clair sur la toxoplasmose, la listériose et les carences (fer, folates)',
      'Repas rapides pensés pour le retour à la maison',
    ],
    recommendedFormula: 'Bilan maternité d’1 heure (65 €). Pensez à vérifier si votre mutuelle a un forfait grossesse.',
    bookingMotif: 'Bilan initial : grossesse & post-partum',
  },
  {
    id: 'sport',
    shortTitle: 'Sport',
    title: 'Alimentation du sportif',
    tagline: 'Manger en accord avec vos entraînements et bien récupérer.',
    detail:
      'Que vous courriez pour le plaisir ou que vous prépariez un marathon ou un trail, on ajuste vos repas autour des séances et on teste vos ravitaillements pour éviter les troubles digestifs le jour J.',
    highlights: [
      'Adapter les apports à votre semaine d’entraînement',
      'Préparer l’hydratation et la nutrition de course',
      'Limiter la fatigue et mieux récupérer',
    ],
    recommendedFormula: 'Bilan sportif d’1 heure (65 €, ou 50 € au tarif étudiant).',
    bookingMotif: 'Bilan initial : nutrition du sportif',
  },
  {
    id: 'metabolique',
    shortTitle: 'Diabète & bilans',
    title: 'Diabète, cholestérol, SOPK ou thyroïde',
    tagline: 'Adapter vos courses et vos plats suite à une prise de sang.',
    detail:
      'Quand un médecin demande de « faire attention au sucre ou au cholestérol », on ne sait pas toujours par où commencer. On traduit ça concrètement dans votre cuisine de tous les jours.',
    highlights: [
      'Équilibrer la glycémie tout en gardant du plaisir',
      'Savoir lire les étiquettes simplement et choisir les bonnes graisses',
      'Possibilité d’échanger avec votre médecin traitant',
    ],
    recommendedFormula: 'Bilan initial d’1 heure (65 €). Si vous avez une prise de sang récente, apportez-la.',
    bookingMotif: 'Bilan initial : pathologie métabolique',
  },
  {
    id: 'pediatrie',
    shortTitle: 'Enfants & ados',
    title: 'Diversification alimentaire, enfants et ados',
    tagline: 'Des repas plus détendus à la maison, sans bras de fer.',
    detail:
      'Début de diversification (purées ou DME), enfant qui trie son assiette ou questions autour de la croissance d’un ado : on avance tranquillement avec toute la famille.',
    highlights: [
      'Repères simples par âge pour la diversification',
      'Pistes concrètes quand un enfant refuse les légumes',
      'Suivi bienveillant chez l’enfant et l’adolescent',
    ],
    recommendedFormula: 'Bilan pédiatrique d’1 heure (65 €). Pensez au carnet de santé.',
    bookingMotif: 'Bilan initial : pédiatrie / enfant',
  },
];

export const DEROULEMENT_STEPS = [
  {
    number: '1.',
    title: 'Le premier bilan',
    duration: '1 heure · Cabinet ou visio',
    description:
      'On prend une heure pour discuter tranquillement : vos journées, ce que vous aimez manger, vos contraintes, votre santé et ce que vous attendez du suivi. Pas besoin de monter sur la balance si vous ne voulez pas. On pose déjà deux ou trois pistes concrètes ensemble.',
  },
  {
    number: '2.',
    title: 'Vos repères par écrit',
    duration: 'Dans les 48 heures',
    description:
      'Je vous envoie par mail un récapitulatif personnalisé : pas un régime strict à suivre au gramme près, mais des idées de repas simples et des repères qui collent à votre budget, votre temps de cuisine et vos habitudes.',
  },
  {
    number: '3.',
    title: 'Les séances de suivi',
    duration: '40 minutes · À votre rythme',
    description:
      'On se revoit 3 à 5 semaines plus tard pour débriefer ce qui a bien marché et ce qui a été moins évident. On ajuste au fur et à mesure, puis on espace les séances jusqu’à ce que vous soyez à l’aise en autonomie.',
  },
];

export const CREDENTIALS = [
  {
    title: 'Diplôme d’État de diététicienne-nutritionniste',
    detail: 'N° RPPS 10008472915',
  },
  {
    title: 'DU Nutrition clinique et métabolisme',
    detail: 'Université Claude Bernard Lyon 1',
  },
  {
    title: 'Formation approche psycho-comportementale',
    detail: 'Sensations alimentaires et suivi sans restriction',
  },
  {
    title: 'Formation troubles digestifs et FODMAPs',
    detail: 'Protocole clinique Monash University',
  },
];

export interface PatientReview {
  id: string;
  author: string;
  context: string;
  quote: string;
}

export const PATIENT_REVIEWS: PatientReview[] = [
  {
    id: 'rev-1',
    author: 'Sophie M.',
    context: 'Cabinet Lyon 6e',
    quote:
      'Enfin quelqu’un qui écoute sans faire la morale. On a changé quelques habitudes petit à petit, mes grignotages du soir se sont calmés et je ne me sens plus au régime.',
  },
  {
    id: 'rev-2',
    author: 'Julien R.',
    context: 'Téléconsultation · Intestin irritable',
    quote:
      'Très claire sur les FODMAPs. J’ai compris quels aliments me posaient vraiment problème et je retourne au restaurant beaucoup plus sereinement.',
  },
  {
    id: 'rev-3',
    author: 'Lucas B.',
    context: 'Étudiant · Cabinet Lyon 6e',
    quote:
      'Super content du tarif étudiant. Des conseils réalistes pour manger mieux avec un petit budget et préparer mon semi-marathon.',
  },
];

export interface PricingFormula {
  id: string;
  name: string;
  duration: string;
  price: string;
  unit?: string;
  description: string;
  isStudent?: boolean;
}

export const PRICING_FORMULAS: PricingFormula[] = [
  {
    id: 'bilan',
    name: 'Bilan initial',
    duration: '1 heure',
    price: '65 €',
    description:
      'Point complet sur vos habitudes, vos objectifs et votre santé. Récapitulatif écrit envoyé sous 48h.',
  },
  {
    id: 'suivi',
    name: 'Consultation de suivi',
    duration: '40 minutes',
    price: '45 €',
    description:
      'On fait le point sur les dernières semaines, on ajuste ensemble et je reste joignable par message entre deux rendez-vous.',
  },
  {
    id: 'forfait',
    name: 'Forfait 3 mois',
    duration: '1 bilan + 3 suivis',
    price: '185 €',
    unit: 'au lieu de 200 € · réglable en 2 fois',
    description:
      'Pour être accompagné(e) sur un trimestre complet, avec la même souplesse sur le rythme des séances.',
  },
  {
    id: 'etudiant',
    name: 'Tarif étudiant',
    duration: 'Sur carte étudiante · Cabinet ou visio',
    price: '50 € / 35 €',
    unit: '50 € le bilan (1h) · 35 € le suivi (40 min)',
    description:
      'Tarif réduit pour les étudiants (et demandeurs d’emploi), avec des conseils pensés pour les petits budgets et peu d’équipement.',
    isStudent: true,
  },
];
