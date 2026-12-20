/**
 * Configuration centralisée du cabinet — à personnaliser avec vos propres coordonnées
 * (prénom, nom, n° RPPS/ADELI, ville, adresse, liens Doctolib, téléphone et e-mail).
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
}

export const PRACTICE: PracticeProfile = {
  fullName: 'Claire Delacroix',
  firstName: 'Claire',
  title: 'Diététicienne-Nutritionniste diplômée d’État',
  rpps: '10008472915',
  adeliNote: 'Enregistrée au répertoire RPPS (ex-ADELI) — Agence Régionale de Santé Auvergne-Rhône-Alpes',
  siret: '894 312 054 00028',
  city: 'Lyon',
  district: 'Lyon 6e',
  postalCode: '69006',
  streetAddress: '42 Cours Franklin Roosevelt',
  // Coordonnées de démonstration (Lyon 6e) — à ajuster avec la position exacte de votre cabinet
  coordinates: { lat: 45.7689, lng: 4.8467 },
  phoneDisplay: '04 72 00 14 82',
  phoneHref: 'tel:+33472001482',
  email: 'contact@claire-delacroix-dieteticienne.fr',
  bookingUrl: 'https://www.doctolib.fr/',
  bookingPlatform: 'Doctolib',
  accessNotes: [
    'Métro A — arrêt Foch (à 2 min à pied) · Bus C6 & 27',
    'Cabinet en rez-de-cour avec accès de plain-pied (normes PMR)',
    'Stationnement public Parc Morand à 180 m · Arceaux vélos devant l’immeuble',
    'Téléconsultations sécurisées disponibles partout en France',
  ],
  openingHours: [
    { days: 'Lundi – Vendredi', hours: '08h30 – 19h30' },
    { days: 'Samedi', hours: '09h00 – 13h00' },
    { days: 'Dimanche', hours: 'Fermé' },
  ],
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
    shortTitle: 'Gestion du poids durable',
    title: 'Perte & gestion de poids sans régime',
    tagline: 'Sortir du cycle des régimes restrictifs et retrouver un poids d’équilibre serein.',
    detail:
      'Nous travaillons sur les mécanismes de la faim, de la satiété et de l’alimentation émotionnelle, sans aliments interdits ni pesée systématique. L’objectif est une évolution progressive qui respecte votre métabolisme et votre vie sociale.',
    highlights: [
      'Écoute des sensations alimentaires et fin de la culpabilité',
      'Repères pratiques adaptés aux repas à l’extérieur et au rythme pro',
      'Stabilité à long terme sans effet yo-yo',
    ],
    recommendedFormula: 'Bilan nutritionnel initial (1h) ou Forfait 3 mois',
    recommendedPrice: '65 € (ou 185 € en forfait 4 séances)',
    bookingMotif: 'Bilan initial — Gestion du poids durable',
    mutuelleTip: 'Facture RPPS fournie — prise en charge fréquente de 30 € à 60 € par séance selon contrat.',
  },
  {
    id: 'digestion',
    shortTitle: 'Troubles digestifs & SII',
    title: 'Confort digestif, SII & protocole FODMAPs',
    tagline: 'Apaiser ballonnements, douleurs abdominales, reflux ou transit perturbé.',
    detail:
      'Un accompagnement structuré et rigoureux pour identifier vos seuils de tolérance sans appauvrir inutilement votre alimentation ni votre microbiote. Si pertinent, mise en place encadrée et temporaire de l’alimentation pauvre en FODMAPs.',
    highlights: [
      'Analyse fine des déclencheurs alimentaires et du rythme des repas',
      'Protocole FODMAPs en 3 phases (éviction courte, réintroduction, personnalisation)',
      'Préservation de la diversité alimentaire et du plaisir',
    ],
    recommendedFormula: 'Bilan nutritionnel initial spécialisé (1h)',
    recommendedPrice: '65 €',
    bookingMotif: 'Bilan initial — Troubles digestifs / SII',
    mutuelleTip: 'Pensez à apporter vos comptes-rendus gastro-entérologiques si vous en avez.',
  },
  {
    id: 'grossesse',
    shortTitle: 'Grossesse & post-partum',
    title: 'Maternité, grossesse & allaitement',
    tagline: 'Couvrir sereinement vos besoins et ceux de bébé, du désir de grossesse au post-partum.',
    detail:
      'Prévention des carences (fer, folates, oméga-3, iode), gestion des nausées, diabète gestationnel et récupération énergétique après l’accouchement, avec des repas simples compatibles avec le quotidien de jeunes parents.',
    highlights: [
      'Accompagnement du diabète gestationnel en lien avec votre sage-femme',
      'Sécurité alimentaire (toxoplasmose, listériose) expliquée sans anxiété',
      'Récupération post-partum et besoins de l’allaitement',
    ],
    recommendedFormula: 'Bilan maternité / périnatalité (1h)',
    recommendedPrice: '65 €',
    bookingMotif: 'Bilan initial — Grossesse & Post-partum',
    mutuelleTip: 'Certaines mutuelles proposent un forfait maternité dédié incluant la diététique.',
  },
  {
    id: 'sport',
    shortTitle: 'Nutrition du sportif',
    title: 'Performance, endurance & récupération',
    tagline: 'Adapter vos apports à votre charge d’entraînement, en loisir comme en compétition.',
    detail:
      'Planification des apports avant, pendant et après l’effort, hydratation, tolérance digestive en course (trail, marathon, triathlon) et prévention du déficit énergétique relatif (RED-S).',
    highlights: [
      'Stratégie nutritionnelle d’entraînement et plan de ravitaillement jour J',
      'Optimisation de la récupération musculaire et prévention des blessures',
      'Approche concrète à partir d’aliments vrais avant tout complément',
    ],
    recommendedFormula: 'Bilan nutrition du sportif (1h)',
    recommendedPrice: '65 €',
    bookingMotif: 'Bilan initial — Nutrition du sportif',
    mutuelleTip: 'Apportez votre calendrier d’objectifs sportifs et vos habitudes d’entraînement.',
  },
  {
    id: 'metabolique',
    shortTitle: 'Pathologies métaboliques',
    title: 'Diabète, cholestérol, SOPK & thyroïde',
    tagline: 'Traduire les recommandations médicales en assiettes savoureuses et réalistes.',
    detail:
      'Prise en charge diététique thérapeutique fondée sur les recommandations de la HAS : diabète de type 2, hypercholestérolémie, hypertension, stéatose hépatique, SOPK ou endométriose.',
    highlights: [
      'Régulation glycémique et index glycémique appliqués au quotidien',
      'Alimentation cardioprotectrice et anti-inflammatoire fondée sur les preuves',
      'Coordination possible avec votre médecin traitant ou endocrinologue',
    ],
    recommendedFormula: 'Bilan thérapeutique initial (1h)',
    recommendedPrice: '65 €',
    bookingMotif: 'Bilan initial — Suivi pathologie métabolique',
    mutuelleTip: 'Un bilan biologique récent (< 6 mois) est utile mais non obligatoire pour démarrer.',
  },
  {
    id: 'famille',
    shortTitle: 'Pédiatrie & Duo / Famille',
    title: 'Enfants, adolescents & consultations Duo',
    tagline: 'Apaiser les repas en famille, accompagner la diversification ou consulter à deux.',
    detail:
      'De la diversification alimentaire du nourrisson (classique ou DME) aux repas sereins de l’enfant ou de l’adolescent, ainsi que des bilans en couple pour bâtir une dynamique commune à la maison.',
    highlights: [
      'Diversification alimentaire et néophobie sans rapport de force',
      'Prévention du surpoids pédiatrique dans le respect de la croissance',
      'Format Duo / Couple pour aligner vos courses et vos menus',
    ],
    recommendedFormula: 'Bilan Duo / Famille (1h15)',
    recommendedPrice: '95 € (ou 65 € pour un bilan pédiatrique individuel)',
    bookingMotif: 'Bilan Duo / Famille ou Pédiatrie',
    mutuelleTip: 'En consultation Duo, une facture nominative distincte peut être émise pour chaque adulte.',
  },
];

export const METHOD_STEPS = [
  {
    number: '01',
    title: 'Bilan initial approfondi',
    duration: '1 heure · Cabinet ou Visio',
    description:
      'Un temps d’échange attentif et sans jugement pour comprendre votre histoire alimentaire, votre rythme quotidien, vos goûts, votre sommeil et vos éventuels bilans médicaux. Vous repartez déjà avec vos premiers repères concrets.',
  },
  {
    number: '02',
    title: 'Plan d’action sur mesure',
    duration: 'Sous 48h · Guide personnalisé',
    description:
      'Fini les feuilles de régime photocopiées. Je conçois des repères souples adaptés à votre budget, votre temps de cuisine et votre vie sociale : structure d’assiette, idées de menus de saison et outils d’écoute des sensations.',
  },
  {
    number: '03',
    title: 'Suivi durable & ajustements',
    duration: '40 min · Rythme adapté',
    description:
      'Nous faisons le point toutes les 3 à 6 semaines pour lever les freins rencontrés, célébrer les avancées et ajuster vos objectifs. L’ambition finale : votre pleine autonomie sereine, sans dépendance aux consultations.',
  },
];

export const CREDENTIALS = [
  {
    title: 'Diplôme d’État de Diététicienne-Nutritionniste',
    detail: 'Profession de santé réglementée · N° RPPS 10008472915',
  },
  {
    title: 'DU Nutrition Clinique & Métabolisme',
    detail: 'Faculté de Médecine Lyon Est — Université Claude Bernard',
  },
  {
    title: 'Approche Psycho-Comportementale (sans régime)',
    detail: 'Sensations alimentaires, alimentation intuitive & prévention des TCA',
  },
  {
    title: 'Spécialisation Troubles Digestifs & FODMAPs',
    detail: 'Formation continue certifiée (protocole clinique Monash University)',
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
    context: 'Gestion du poids durable',
    modality: 'Cabinet Lyon 6e',
    quote:
      'Pour la première fois, je n’ai pas eu le sentiment d’être jugée ni mise au régime. En cinq mois, j’ai retrouvé un vrai plaisir à manger, mes compulsions du soir ont disparu et mon poids s’est stabilisé naturellement.',
  },
  {
    id: 'rev-2',
    author: 'Julien R.',
    context: 'Troubles digestifs (SII)',
    modality: 'Téléconsultation',
    quote:
      'Claire a pris le temps d’expliquer le protocole FODMAPs étape par étape. Aujourd’hui je connais précisément mes seuils de tolérance, je remange varié au restaurant et mes douleurs quotidiennes ont nettement diminué.',
  },
  {
    id: 'rev-3',
    author: 'Amélie & Thomas D.',
    context: 'Bilan Duo & organisation familiale',
    modality: 'Cabinet Lyon 6e',
    quote:
      'Venir à deux a transformé notre organisation des repas de la semaine. Les conseils sont concrets, rapides à mettre en œuvre et parfaitement adaptés à nos emplois du temps chargés.',
  },
  {
    id: 'rev-4',
    author: 'Camille L.',
    context: 'Diabète gestationnel',
    modality: 'Téléconsultation',
    quote:
      'Un suivi rassurant et très réactif pendant ma grossesse. J’ai pu équilibrer mes glycémies sans frustration tout en continuant à me faire plaisir à table.',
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
    name: 'Bilan nutritionnel initial',
    duration: '60 min',
    price: '65 €',
    description: 'La première rencontre indispensable pour poser un diagnostic diététique complet et définir votre feuille de route.',
    includes: [
      'Anamnèse complète (habitudes, rythme, santé)',
      'Synthèse écrite et premiers repères sous 48h',
      'Facture nominative RPPS pour votre mutuelle',
    ],
  },
  {
    id: 'suivi',
    name: 'Consultation de suivi',
    duration: '40 min',
    price: '45 €',
    description: 'Pour ancrer vos nouvelles habitudes dans la durée, ajuster votre plan et surmonter les obstacles du quotidien.',
    includes: [
      'Bilan des avancées et ajustements personnalisés',
      'Outils pratiques (recettes, lecture d’étiquettes, restaurants)',
      'Suivi par messagerie bienveillante entre deux séances',
    ],
  },
  {
    id: 'forfait',
    name: 'Forfait Accompagnement 3 mois',
    duration: '1 bilan + 3 suivis',
    price: '185 €',
    unit: 'au lieu de 200 €',
    badge: 'Le plus choisi',
    highlighted: true,
    description: 'Un cadre rassurant et continu sur un trimestre pour installer des changements profonds et durables.',
    includes: [
      '1 bilan initial (1h) + 3 consultations de suivi (40 min)',
      'Carnet de saison personnalisé et suivi entre les séances',
      'Paiement possible en 2 fois · Factures mutuelles à chaque séance',
    ],
  },
  {
    id: 'duo',
    name: 'Bilan Duo / Couple',
    duration: '75 min',
    price: '95 €',
    unit: 'pour 2 personnes',
    description: 'Idéal pour partager une dynamique commune à la maison tout en respectant les besoins individuels de chacun.',
    includes: [
      'Évaluation croisée des rythmes et préférences',
      'Repères individuels + organisation commune des repas',
      'Deux factures nominatives distinctes pour vos mutuelles',
    ],
  },
];

export interface ResourceArticle {
  id: string;
  category: 'Recettes de saison' | 'Digestion' | 'Équilibre';
  title: string;
  excerpt: string;
  readTime: string;
  seasonTag: string;
  image: string;
  imageAlt: string;
  ingredients?: string[];
  sections: { heading: string; body: string }[];
  dietitianTip: string;
}

export const RESOURCE_ARTICLES: ResourceArticle[] = [
  {
    id: 'bol-automne-hiver',
    category: 'Recettes de saison',
    title: 'Bol chaud courge rôtie, lentilles vertes du Puy & sauce tahini-citron',
    excerpt:
      'Une assiette complète, riche en fibres douces, fer végétal et protéines, prête en 25 minutes pour les soirs d’hiver.',
    readTime: '25 min · 2 pers.',
    seasonTag: 'Recette de saison',
    image: '/images/recette-bol-saison.jpg',
    imageAlt: 'Bol chaud équilibré à la courge butternut rôtie, lentilles vertes, pois chiches, épinards frais et sauce au tahini',
    ingredients: [
      '300 g de courge butternut coupée en dés',
      '140 g de lentilles vertes du Puy (crues) ou 1 bocal rincé',
      '120 g de pois chiches cuits et égouttés',
      '2 belles poignées de pousses d’épinards frais',
      '30 g de cerneaux de noix + 2 c. à s. de graines de grenade',
      'Sauce : 2 c. à s. de purée de sésame (tahini), jus d’1/2 citron, 3 c. à s. d’eau tiède, pincée de cumin',
    ],
    sections: [
      {
        heading: 'Préparation express',
        body: 'Préchauffez le four à 200 °C. Mélangez les dés de butternut et les pois chiches avec 1 cuillère à soupe d’huile d’olive, du thym et du paprika doux, puis enfournez 20 minutes. Pendant ce temps, faites cuire les lentilles 18 minutes dans l’eau frémissante non salée (avec une feuille de laurier pour la digestibilité).',
      },
      {
        heading: 'Assemblage équilibré',
        body: 'Délayez le tahini avec le jus de citron et l’eau tiède jusqu’à obtenir une texture nappante. Disposez les épinards, les lentilles tièdes, la courge rôtie et les pois chiches dans deux grands bols, puis ajoutez les noix et la grenade.',
      },
    ],
    dietitianTip:
      'La vitamine C du citron et de la grenade multiplie l’absorption du fer présent dans les lentilles vertes. Une association simple, savoureuse et validée scientifiquement.',
  },
  {
    id: 'petit-dejeuner-glycemie',
    category: 'Équilibre',
    title: 'Tartines au levain, ricotta fouettée, poire pochée & noisettes : le petit-déjeuner sans coup de pompe',
    excerpt:
      'Pourquoi associer glucides complexes, protéines douces et bons lipides dès le matin stabilise votre énergie jusqu’au déjeuner.',
    readTime: '10 min · Recette & guide',
    seasonTag: 'Énergie & satiété',
    image: '/images/recette-petit-dejeuner.jpg',
    imageAlt: 'Tartines de pain au levain garnies de ricotta fraîche, lamelles de poire, noisettes torréfiées et thé vert',
    ingredients: [
      '2 tranches de pain de campagne au levain naturel (farine T80 ou complète)',
      '80 g de ricotta fraîche (ou fromage blanc égoutté / skyr)',
      '1 poire mûre (ou légèrement pochée à la cannelle)',
      '15 g de noisettes concassées et torréfiées à sec',
      '1 c. à c. de miel de châtaignier (facultatif) + thé vert ou infusion',
    ],
    sections: [
      {
        heading: 'Comprendre la fatigue de 11h',
        body: 'Un petit-déjeuner composé uniquement de sucres rapides (jus de fruits, pain blanc, confiture) provoque un pic glycémique suivi d’une baisse rapide d’énergie. Le pain au levain naturel possède un index glycémique plus modéré grâce à la fermentation lente.',
      },
      {
        heading: 'Le trio rassasiant en 5 minutes',
        body: 'Faites légèrement griller les tranches de levain, tartinez de ricotta fouettée, disposez la poire en fines lamelles et parsemez de noisettes. Les protéines de la ricotta et les lipides des noisettes prolongent la satiété sur 4 à 5 heures.',
      },
    ],
    dietitianTip:
      'Pas d’appétit au réveil ? Inutile de vous forcer : emportez votre collation pour la déguster vers 10h, à l’écoute de votre vraie faim physiologique.',
  },
  {
    id: 'digestion-sereine-repas',
    category: 'Digestion',
    title: '5 réflexes scientifiquement prouvés pour apaiser les ballonnements au quotidien',
    excerpt:
      'Avant de supprimer des familles entières d’aliments, quelques ajustements simples sur la mastication, les fibres et le rythme soulagent souvent déjà beaucoup.',
    readTime: '4 min de lecture',
    seasonTag: 'Confort digestif',
    image: '/images/guide-digestion.jpg',
    imageAlt: 'Ingrédients apaisants pour la digestion : fenouil frais, gingembre, fleurs de camomille, menthe fraîche et tisane chaude',
    sections: [
      {
        heading: '1. La digestion commence dans l’assiette et la bouche',
        body: 'Prendre 20 minutes pour déjeuner en posant ses couverts réduit l’aérophagie et facilite le travail enzymatique. Une mastication suffisante allège considérablement le travail du côlon.',
      },
      {
        heading: '2. Fractionner les fibres et privilégier les cuissons douces',
        body: 'En période de sensibilité digestive, les légumes cuits à la vapeur douce ou rôtis, les fruits pelés et les légumineuses bien rincées sont nettement mieux tolérés que les crudités en grande quantité.',
      },
      {
        heading: '3. Ne pas multiplier les évictions sans suivi',
        body: 'Supprimer simultanément gluten, lactose et légumineuses sans évaluation clinique risque d’entretenir une hypersensibilité viscérale. Un repérage méthodique permet d’élargir votre tolérance plutôt que de la restreindre.',
      },
    ],
    dietitianTip:
      'Une infusion tiède de fenouil, menthe poivrée ou gingembre après un repas riche peut soutenir le confort digestif, en complément d’une hydratation répartie sur la journée.',
  },
];

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-ordonnance',
    question: 'Faut-il une ordonnance médicale pour consulter une diététicienne-nutritionniste ?',
    answer:
      'Non, aucune ordonnance n’est nécessaire pour prendre rendez-vous au cabinet à Lyon 6e ou en téléconsultation. Si vous disposez d’un bilan sanguin récent ou d’un courrier de votre médecin (en cas de diabète, cholestérol, troubles digestifs ou grossesse), n’hésitez pas à l’apporter afin d’enrichir notre échange.',
  },
  {
    id: 'faq-mutuelle',
    question: 'Les consultations sont-elles remboursées par la Sécurité sociale ou ma mutuelle ?',
    answer:
      'Les consultations de diététique en libéral ne sont pas remboursées par l’Assurance Maladie (Sécurité sociale). En revanche, plus de 80 % des mutuelles complémentaires prennent en charge tout ou partie des séances via un forfait annuel ou un montant fixe par consultation (souvent entre 30 € et 200 €/an). Une facture nominative comportant mon numéro RPPS vous est remise systématiquement.',
  },
  {
    id: 'faq-premiere-seance',
    question: 'Comment se déroule la première séance (bilan nutritionnel initial) ?',
    answer:
      'Le bilan initial dure 1 heure. Nous prenons le temps d’explorer votre parcours, vos habitudes alimentaires, votre rythme de vie, vos contraintes familiales ou professionnelles et vos objectifs, toujours dans une écoute bienveillante. La balance n’est jamais obligatoire. À l’issue de la séance, nous fixons ensemble 2 à 3 actions concrètes et réalistes, puis je vous transmets votre récapitulatif personnalisé sous 48h.',
  },
  {
    id: 'faq-delai',
    question: 'Quel est le délai recommandé entre deux séances de suivi ?',
    answer:
      'Le rythme reste toujours souple et adapté à vos besoins ainsi qu’à votre budget. En début d’accompagnement, espacer les suivis de 3 à 4 semaines permet de tester vos repères dans la vraie vie et de les ajuster sereinement. Progressivement, nous espaçons à 6 ou 8 semaines jusqu’à votre autonomie complète.',
  },
  {
    id: 'faq-difference',
    question: 'Quelle est la différence entre diététicienne-nutritionniste et médecin nutritionniste ?',
    answer:
      'La diététicienne-nutritionniste est une professionnelle de santé paramédicale diplômée d’État (inscrite au répertoire RPPS), spécialiste de la nutrition clinique et de la mise en pratique alimentaire au quotidien. Le médecin nutritionniste est docteur en médecine, habilité à poser un diagnostic médical et prescrire des examens ou traitements. Nos métiers sont complémentaires.',
  },
  {
    id: 'faq-annulation',
    question: 'Comment gérer une annulation ou un report de rendez-vous ?',
    answer:
      'Un imprévu peut arriver. Vous pouvez déplacer ou annuler votre consultation sans frais jusqu’à 24 heures ouvrées avant l’horaire prévu depuis votre lien de confirmation ou par téléphone. Au-delà de ce délai (hors force majeure), la séance reste due afin de permettre à d’autres patients en attente de bénéficier du créneau.',
  },
];
