import type { SubjectId } from './practice.ts';

export interface Reason {
  id: SubjectId;
  title: string;
  text: string;
  /** Ce qu'il est utile d'avoir avec soi au premier rendez-vous. */
  bring?: string;
}

/** Les motifs de consultation, dans l'ordre où la vitrine les présente. À relire par la praticienne. */
export const REASONS: Reason[] = [
  {
    id: 'poids',
    title: 'Poids et équilibre alimentaire',
    text: 'Nous partons de ce que vous mangez aujourd’hui, de votre appétit et de vos horaires. Il n’y a pas de liste d’aliments interdits, et la pesée n’est jamais obligatoire.',
  },
  {
    id: 'metabolique',
    title: 'Diabète, cholestérol, SOPK, thyroïde',
    text: 'Les recommandations de votre médecin, traduites dans vos courses et dans votre cuisine de tous les jours. Je peux échanger avec votre médecin traitant.',
    bring: 'votre dernière prise de sang',
  },
  {
    id: 'digestion',
    title: 'Troubles digestifs',
    text: 'Ballonnements, intestin irritable : nous cherchons les aliments en cause, puis nous réintroduisons les autres. Si c’est adapté, nous suivons le protocole FODMAP, encadré et temporaire.',
    bring: 'vos comptes rendus médicaux, si vous en avez',
  },
  {
    id: 'grossesse',
    title: 'Grossesse et allaitement',
    text: 'Diabète gestationnel, nausées, aliments à éviter, fer et folates : un accompagnement simple et rassurant, en lien avec votre sage-femme si besoin.',
    bring: 'vos dernières analyses',
  },
  {
    id: 'pediatrie',
    title: 'Enfants et adolescents',
    text: 'Diversification, enfant qui trie son assiette, croissance d’un adolescent : nous posons des repères simples pour chaque âge, avec toute la famille.',
    bring: 'le carnet de santé',
  },
  {
    id: 'sport',
    title: 'Pratique sportive',
    text: 'Repas autour des séances, hydratation, récupération. Les ravitaillements se testent à l’entraînement, avant le jour de la compétition.',
    bring: 'votre semaine d’entraînement type',
  },
];
