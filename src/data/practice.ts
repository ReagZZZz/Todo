/**
 * Informations du cabinet à personnaliser facilement
 * (prénom, nom, n° RPPS, adresse, téléphone, e-mail et lien Doctolib).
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
  title: 'Diététicienne-Nutritionniste diplômée d’État',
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
    'Métro A, arrêt Foch (2 min à pied), bus C6 et 27',
    'Cabinet en rez-de-cour, accès de plain-pied (PMR et poussettes)',
    'Parking public Parc Morand à 180 m et arceaux vélos devant l’immeuble',
    'Téléconsultations en visio partout en France',
  ],
  openingHours: [
    { days: 'Lundi – Vendredi', hours: '08h30 – 19h30' },
    { days: 'Samedi', hours: '09h00 – 13h00' },
    { days: 'Dimanche', hours: 'Fermé' },
  ],
  hoursFlexibilityNote:
    'Mes horaires sont modulables sur demande : si vous avez besoin d’un créneau tôt le matin, sur votre pause déjeuner ou en fin de journée, écrivez-moi ou appelez-moi directement.',
};

export interface ConsultationMotif {
  id: string;
  shortTitle: string;
  title: string;
  tagline: string;
  detail: string;
  highlights: string[];
  recommendedFormula: string;
  recommendedPrice: string;
  bookingMotif: string;
  mutuelleTip: string;
}

export const CONSULTATION_MOTIFS: ConsultationMotif[] = [
  {
    id: 'poids',
    shortTitle: 'Poids et équilibre',
    title: 'Perte ou gestion de poids sans régime',
    tagline: 'Sortir des régimes yo-yo et retrouver une alimentation qui tient dans la durée.',
    detail:
      'On repart de vos habitudes réelles, de votre appétit et de votre rythme de vie. Pas de liste d’aliments interdits ni de pesée obligatoire : on ajuste progressivement ce qui compte vraiment pour vous.',
    highlights: [
      'Travail sur la faim, la satiété et les grignotages du soir',
      'Repères simples pour les déjeuners au travail et les sorties',
      'Des habitudes tenables sur le long terme',
    ],
    recommendedFormula: 'Bilan initial (1h) ou Forfait 3 mois',
    recommendedPrice: '65 € (50 € tarif étudiant)',
    bookingMotif: 'Bilan initial : gestion du poids',
    mutuelleTip: 'Une facture avec mon n° RPPS vous est remise pour votre mutuelle.',
  },
  {
    id: 'digestion',
    shortTitle: 'Troubles digestifs',
    title: 'Confort digestif, intestin irritable et FODMAPs',
    tagline: 'Soulager les ballonnements, douleurs abdominales, reflux ou troubles du transit.',
    detail:
      'L’idée n’est pas de supprimer la moitié de vos aliments, mais de repérer précisément ce qui vous gêne. Si c’est pertinent, on met en place un protocole pauvre en FODMAPs encadré et limité dans le temps.',
    highlights: [
      'Repérage concret des aliments et rythmes qui déclenchent vos symptômes',
      'Protocole FODMAPs étape par étape avec réintroduction',
      'On garde un maximum de variété dans l’assiette',
    ],
    recommendedFormula: 'Bilan initial (1h)',
    recommendedPrice: '65 € (50 € tarif étudiant)',
    bookingMotif: 'Bilan initial : troubles digestifs',
    mutuelleTip: 'Si vous avez un compte-rendu de gastro-entérologue, pensez à l’apporter.',
  },
  {
    id: 'grossesse',
    shortTitle: 'Grossesse et post-partum',
    title: 'Grossesse, allaitement et après-accouchement',
    tagline: 'Couvrir vos besoins sans stress, du début de grossesse au retour à la maison.',
    detail:
      'Prévention des carences (fer, folates, oméga-3), diabète gestationnel, nausées ou grosse fatigue : on trouve des solutions pratiques qui ne vous rajoutent pas de charge mentale.',
    highlights: [
      'Suivi du diabète gestationnel en lien avec votre sage-femme',
      'Règles d’hygiène alimentaire expliquées clairement, sans panique',
      'Idées de repas rapides pour le post-partum et l’allaitement',
    ],
    recommendedFormula: 'Bilan grossesse / maternité (1h)',
    recommendedPrice: '65 €',
    bookingMotif: 'Bilan initial : grossesse & post-partum',
    mutuelleTip: 'Vérifiez votre contrat : plusieurs mutuelles incluent un forfait maternité.',
  },
  {
    id: 'sport',
    shortTitle: 'Nutrition du sportif',
    title: 'Sport, endurance et récupération',
    tagline: 'Caler votre alimentation sur vos entraînements, en loisir comme en préparation de course.',
    detail:
      'Quoi manger avant une séance, comment gérer l’hydratation et les ravitaillements sans maux de ventre, et comment bien récupérer entre deux entraînements, avec des vrais aliments avant tout.',
    highlights: [
      'Plan alimentaire adapté à votre volume d’entraînement',
      'Test des ravitaillements pour le trail, le marathon ou le triathlon',
      'Prévention de la fatigue chronique et des blessures',
    ],
    recommendedFormula: 'Bilan nutrition du sportif (1h)',
    recommendedPrice: '65 € (50 € tarif étudiant)',
    bookingMotif: 'Bilan initial : nutrition du sportif',
    mutuelleTip: 'Notez vos jours d’entraînement et vos prochaines échéances avant le bilan.',
  },
  {
    id: 'metabolique',
    shortTitle: 'Pathologies métaboliques',
    title: 'Diabète, cholestérol, SOPK et thyroïde',
    tagline: 'Adapter vos repas suite à un bilan sanguin ou un diagnostic médical.',
    detail:
      'On traduit les recommandations médicales en changements concrets dans vos courses et vos plats de tous les jours : diabète de type 2, cholestérol, tension, SOPK ou endométriose.',
    highlights: [
      'Gestion de la glycémie sans manger fade',
      'Repères clairs sur les graisses, les fibres et les étiquettes',
      'Lien possible avec votre médecin traitant si vous le souhaitez',
    ],
    recommendedFormula: 'Bilan thérapeutique initial (1h)',
    recommendedPrice: '65 €',
    bookingMotif: 'Bilan initial : pathologie métabolique',
    mutuelleTip: 'Un bilan sanguin de moins de 6 mois est utile si vous en avez un.',
  },
  {
    id: 'pediatrie',
    shortTitle: 'Enfants et ados',
    title: 'Pédiatrie et diversification alimentaire',
    tagline: 'Démarrer la diversification sereinement ou apaiser les repas avec votre enfant.',
    detail:
      'Diversification classique ou DME, enfant très sélectif, croissance ou alimentation de l’adolescent : on avance au rythme de la famille, sans bras de fer à table.',
    highlights: [
      'Repères d’âge pour la diversification et les textures',
      'Conseils pratiques face au refus des légumes',
      'Suivi respectueux de la croissance chez l’enfant et l’ado',
    ],
    recommendedFormula: 'Bilan pédiatrique (1h)',
    recommendedPrice: '65 €',
    bookingMotif: 'Bilan initial : pédiatrie / enfant',
    mutuelleTip: 'Pensez au carnet de santé pour consulter les courbes de croissance.',
  },
];

export const DEROULEMENT_STEPS = [
  {
    number: '01',
    title: 'Le premier bilan',
    duration: '1 heure · Cabinet ou visio',
    description:
      'On prend le temps de faire connaissance. On parle de vos journées types, de ce que vous aimez cuisiner ou non, de votre santé et de vos attentes. La balance n’est jamais obligatoire. Vous repartez déjà avec 2 ou 3 pistes concrètes.',
  },
  {
    number: '02',
    title: 'Votre récapitulatif personnalisé',
    duration: 'Envoyé sous 48h',
    description:
      'Pas de menu photocopié à suivre au gramme près. Je vous envoie un document clair avec vos repères, des idées de repas simples et des astuces adaptées à votre budget, votre temps et vos sorties.',
  },
  {
    number: '03',
    title: 'Les séances de suivi',
    duration: '40 min · À votre rythme',
    description:
      'On se revoit 3 à 5 semaines plus tard pour voir ce qui a bien fonctionné et ce qui a été plus compliqué. On ajuste tranquillement, puis on espace les rendez-vous jusqu’à ce que vous n’ayez plus besoin de moi.',
  },
];

export const CREDENTIALS = [
  {
    title: 'Diplôme d’État de Diététicienne-Nutritionniste',
    detail: 'Profession de santé réglementée · N° RPPS 10008472915',
  },
  {
    title: 'DU Nutrition Clinique & Métabolisme',
    detail: 'Université Claude Bernard Lyon 1',
  },
  {
    title: 'Formation approche psycho-comportementale',
    detail: 'Sensations alimentaires et accompagnement sans restriction',
  },
  {
    title: 'Formation troubles digestifs & FODMAPs',
    detail: 'Protocole clinique Monash University',
  },
];

export interface PatientReview {
  id: string;
  author: string;
  context: string;
  modality: string;
  quote: string;
}

export const PATIENT_REVIEWS: PatientReview[] = [
  {
    id: 'rev-1',
    author: 'Sophie M.',
    context: 'Rééquilibrage alimentaire',
    modality: 'Cabinet Lyon 6e',
    quote:
      'Enfin quelqu’un qui écoute sans faire la morale. On a changé quelques habitudes petit à petit, mes grignotages du soir se sont calmés et je ne me sens plus au régime.',
  },
  {
    id: 'rev-2',
    author: 'Julien R.',
    context: 'Intestin irritable',
    modality: 'Téléconsultation',
    quote:
      'Très pédagogue sur les FODMAPs. J’ai enfin compris quels aliments me posaient vraiment problème, je remange au restaurant sans appréhension.',
  },
  {
    id: 'rev-3',
    author: 'Camille L.',
    context: 'Diabète gestationnel',
    modality: 'Téléconsultation',
    quote:
      'Suivi rassurant pendant ma grossesse. Les explications étaient claires, mes glycémies se sont vite stabilisées et j’ai gardé du plaisir à manger.',
  },
  {
    id: 'rev-4',
    author: 'Lucas B.',
    context: 'Étudiant · Nutrition sportive',
    modality: 'Cabinet Lyon 6e',
    quote:
      'Super rapport qualité-prix avec le tarif étudiant. Des conseils réalistes pour manger mieux avec un petit budget et préparer mon semi-marathon.',
  },
];

export interface PricingFormula {
  id: string;
  name: string;
  duration: string;
  price: string;
  unit?: string;
  badge?: string;
  description: string;
  includes: string[];
  highlighted?: boolean;
}

export const PRICING_FORMULAS: PricingFormula[] = [
  {
    id: 'bilan',
    name: 'Bilan initial',
    duration: '60 min',
    price: '65 €',
    description: 'La première consultation pour faire le point complet et définir vos objectifs.',
    includes: [
      'Point complet sur vos habitudes et votre santé',
      'Récapitulatif écrit personnalisé envoyé sous 48h',
      'Facture avec n° RPPS pour votre mutuelle',
    ],
  },
  {
    id: 'suivi',
    name: 'Consultation de suivi',
    duration: '40 min',
    price: '45 €',
    description: 'Pour faire le point sur ce qui fonctionne, ajuster vos repères et avancer à votre rythme.',
    includes: [
      'Bilan des dernières semaines et ajustements',
      'Idées de repas et outils concrets selon vos besoins',
      'Réponse par message entre deux rendez-vous',
    ],
  },
  {
    id: 'forfait',
    name: 'Forfait 3 mois',
    duration: '1 bilan + 3 suivis',
    price: '185 €',
    unit: 'au lieu de 200 €',
    badge: 'Le plus choisi',
    highlighted: true,
    description: 'Un accompagnement suivi sur un trimestre pour installer vos nouvelles habitudes.',
    includes: [
      '1 bilan initial (1h) + 3 suivis (40 min)',
      'Supports pratiques adaptés à votre quotidien',
      'Règlement possible en 2 fois, factures mutuelles incluses',
    ],
  },
  {
    id: 'etudiant',
    name: 'Tarif étudiant',
    duration: 'Sur carte étudiante',
    price: '50 €',
    unit: 'bilan · 35 € suivi',
    badge: 'Tarif réduit',
    description: 'Honoraires adaptés aux étudiants (et demandeurs d’emploi), au cabinet comme en visio.',
    includes: [
      'Bilan initial 1h à 50 € · Suivi 40 min à 35 €',
      'Conseils pensés pour les petits budgets et peu d’équipement',
      'Facture RPPS fournie pour remboursement mutuelle',
    ],
  },
];
