import { type SubjectId, TARIFFS } from './practice.ts';

export interface Reason {
  id: SubjectId;
  /** Sur les pastilles « Quel est votre besoin principal ? ». */
  short: string;
  title: string;
  tagline: string;
  detail: string;
  points: string[];
  /** La consultation conseillée, affichée sous les pastilles. */
  advice: string;
}

const { euros, studentEuros } = TARIFFS.first;

/** Les motifs de consultation, dans l'ordre où la vitrine les présente. */
export const REASONS: Reason[] = [
  {
    id: 'poids',
    short: 'Poids et équilibre',
    title: 'Perte ou gestion de poids sans régime',
    tagline: 'En finir avec les régimes yo-yo et manger sans culpabiliser.',
    detail:
      'On part de ce que vous mangez vraiment aujourd’hui, de votre appétit et de vos horaires. Je ne donne pas de liste d’aliments interdits et la pesée n’est jamais obligatoire.',
    points: ['Comprendre sa faim, sa satiété et les envies du soir', 'Trouver des repas simples pour le bureau et les sorties', 'Avancer à un rythme qui tient dans le temps'],
    advice: `On commence par un bilan d’1 heure (${euros} €, ou ${studentEuros} € au tarif étudiant).`,
  },
  {
    id: 'digestion',
    short: 'Digestion & SII',
    title: 'Ballonnements, intestin irritable et confort digestif',
    tagline: 'Comprendre ce qui vous gêne sans tout supprimer de votre assiette.',
    detail:
      'Quand on a mal au ventre tous les jours, on finit souvent par enlever trop d’aliments. On prend le temps d’observer vos symptômes et, si c’est adapté, on teste le protocole FODMAPs de façon encadrée et temporaire.',
    points: ['Identifier ce qui déclenche vraiment vos douleurs ou ballonnements', 'Mettre en place puis réintroduire les FODMAPs sans stress', 'Garder une alimentation variée et agréable'],
    advice: `Bilan initial d’1 heure (${euros} €, ou ${studentEuros} € étudiant). Pensez à vos comptes-rendus médicaux si vous en avez.`,
  },
  {
    id: 'grossesse',
    short: 'Grossesse',
    title: 'Grossesse, allaitement et post-partum',
    tagline: 'Couvrir vos besoins et ceux de bébé sans vous ajouter de charge mentale.',
    detail:
      'Diabète gestationnel, nausées, fatigue ou questions sur ce qu’on peut manger enceinte : on fait simple et rassurant, en lien avec votre sage-femme si besoin.',
    points: ['Suivi du diabète gestationnel sans manger triste', 'Point clair sur la toxoplasmose, la listériose et les carences (fer, folates)', 'Repas rapides pensés pour le retour à la maison'],
    advice: `Bilan maternité d’1 heure (${euros} €). Pensez à vérifier si votre mutuelle a un forfait grossesse.`,
  },
  {
    id: 'sport',
    short: 'Sport',
    title: 'Alimentation du sportif',
    tagline: 'Manger en accord avec vos entraînements et bien récupérer.',
    detail:
      'Que vous couriez pour le plaisir ou que vous prépariez un marathon ou un trail, on ajuste vos repas autour des séances et on teste vos ravitaillements pour éviter les troubles digestifs le jour J.',
    points: ['Adapter les apports à votre semaine d’entraînement', 'Préparer l’hydratation et la nutrition de course', 'Limiter la fatigue et mieux récupérer'],
    advice: `Bilan sportif d’1 heure (${euros} €, ou ${studentEuros} € au tarif étudiant).`,
  },
  {
    id: 'metabolique',
    short: 'Diabète & bilans',
    title: 'Diabète, cholestérol, SOPK ou thyroïde',
    tagline: 'Adapter vos courses et vos plats suite à une prise de sang.',
    detail:
      'Quand un médecin demande de « faire attention au sucre ou au cholestérol », on ne sait pas toujours par où commencer. On traduit ça concrètement dans votre cuisine de tous les jours.',
    points: ['Équilibrer la glycémie tout en gardant du plaisir', 'Savoir lire les étiquettes simplement et choisir les bonnes graisses', 'Possibilité d’échanger avec votre médecin traitant'],
    advice: `Bilan initial d’1 heure (${euros} €). Si vous avez une prise de sang récente, apportez-la.`,
  },
  {
    id: 'pediatrie',
    short: 'Enfants & ados',
    title: 'Diversification alimentaire, enfants et ados',
    tagline: 'Des repas plus détendus à la maison, sans bras de fer.',
    detail:
      'Début de diversification (purées ou DME), enfant qui trie son assiette ou questions autour de la croissance d’un ado : on avance tranquillement avec toute la famille.',
    points: ['Repères simples par âge pour la diversification', 'Pistes concrètes quand un enfant refuse les légumes', 'Suivi bienveillant chez l’enfant et l’adolescent'],
    advice: `Bilan pédiatrique d’1 heure (${euros} €). Pensez au carnet de santé.`,
  },
];
