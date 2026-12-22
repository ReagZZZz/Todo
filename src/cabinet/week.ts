import type { SubjectId } from './practice.ts';

/**
 * Une semaine ordinaire de 21 repas, et ce qu'on y change selon le motif de consultation.
 * Les exemples illustrent la méthode ; ils sont à relire par la praticienne.
 */

export const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'] as const;
export const MEALS = ['Matin', 'Midi', 'Soir'] as const;

export const WEEK: readonly (readonly string[])[] = [
  [
    'Café, tartines beurre-confiture',
    'Café, rien d’autre',
    'Bol de céréales au lait',
    'Café, croissant',
    'Café, rien d’autre',
    'Tartines, fromage blanc',
    'Café au lait, brioche',
  ],
  [
    'Jambon-beurre',
    'Reste de pâtes',
    'Quiche, salade verte',
    'Sandwich devant l’écran',
    'Quenelles au bouchon',
    'Poulet rôti, haricots verts',
    'Rôti, gratin dauphinois',
  ],
  [
    'Pâtes, emmental râpé',
    'Soupe de légumes, comté',
    'Poisson pané, riz',
    'Pizza livrée',
    'Apéro qui s’éternise',
    'Raclette entre amis',
    'Œuf à la coque, mouillettes',
  ],
];

export interface MealChange {
  day: number;
  meal: number;
  after: string;
  why: string;
}

export interface Reason {
  id: Extract<SubjectId, 'poids' | 'digestion' | 'grossesse' | 'sport' | 'metabolique' | 'pediatrie'>;
  tab: string;
  title: string;
  approach: string;
  alsoAbout: string;
  bring: string | null;
  changes: MealChange[];
  kept: string;
}

export const REASONS: Reason[] = [
  {
    id: 'poids',
    tab: 'Le poids',
    title: 'Le poids, sans régime',
    approach:
      'On part de ce que vous mangez vraiment aujourd’hui, de votre appétit et de vos horaires. Je ne donne pas de liste d’aliments interdits et la pesée n’est jamais obligatoire.',
    alsoAbout: 'On parle aussi de la faim, de la satiété, des envies du soir et des repas au bureau.',
    bring: null,
    changes: [
      {
        day: 1,
        meal: 0,
        after: 'Café, pain, fromage blanc',
        why: 'Si la faim vous tombe dessus à 11 h, on essaie un vrai petit-déjeuner. Si elle n’est pas là, on n’y touche pas.',
      },
      {
        day: 3,
        meal: 1,
        after: 'Le même sandwich, loin de l’écran',
        why: 'Quand on mange en faisant autre chose, on rate souvent le moment où l’on n’a plus faim.',
      },
      {
        day: 4,
        meal: 2,
        after: 'Le même apéro, puis un vrai plat',
        why: 'Prévoir une assiette chaude ensuite marche mieux que se retenir devant les chips.',
      },
    ],
    kept: 'La raclette de samedi ne bouge pas.',
  },
  {
    id: 'digestion',
    tab: 'La digestion',
    title: 'Ballonnements, intestin irritable',
    approach:
      'Quand on a mal au ventre tous les jours, on finit souvent par supprimer trop d’aliments. On prend le temps d’observer vos symptômes et, si c’est adapté, on teste le protocole FODMAP, encadré et temporaire.',
    alsoAbout: 'Le but est de retrouver ce qui vous gêne vraiment, puis de réintroduire tout le reste.',
    bring: 'vos comptes rendus médicaux, si vous en avez',
    changes: [
      {
        day: 1,
        meal: 2,
        after: 'Soupe sans oignon ni poireau, comté',
        why: 'Oignon, ail et poireau contiennent des fructanes, que certains intestins tolèrent mal. On les retire quelques semaines, puis on les remet pour savoir.',
      },
      {
        day: 3,
        meal: 1,
        after: 'Sandwich, assis, en vingt minutes',
        why: 'Manger vite, c’est aussi avaler de l’air. Vingt minutes assis changent parfois beaucoup.',
      },
      {
        day: 4,
        meal: 2,
        after: 'Le même apéro, sans bulles',
        why: 'Boissons gazeuses, ventre gonflé : le lien est parfois aussi direct que ça.',
      },
    ],
    kept: 'Le comté reste : un fromage affiné ne contient presque plus de lactose.',
  },
  {
    id: 'grossesse',
    tab: 'Une grossesse',
    title: 'Grossesse, allaitement et après',
    approach:
      'Diabète gestationnel, nausées, fatigue ou questions sur ce qu’on peut manger enceinte : on fait simple et rassurant, en lien avec votre sage-femme si besoin.',
    alsoAbout: 'On fait le point sur le fer, les folates, et sur des repas rapides pour le retour à la maison.',
    bring: 'vos dernières analyses ; pensez aussi à regarder si votre mutuelle a un forfait maternité',
    changes: [
      {
        day: 2,
        meal: 1,
        after: 'Quiche, salade très bien lavée',
        why: 'Sans immunité contre la toxoplasmose, les crudités se lavent à grande eau, même celles en sachet.',
      },
      {
        day: 5,
        meal: 2,
        after: 'Raclette au lait pasteurisé, sans la croûte',
        why: 'On garde la soirée. On laisse le lait cru, la croûte et la charcuterie crue, à cause de la listériose.',
      },
      {
        day: 6,
        meal: 2,
        after: 'Omelette bien cuite, pain',
        why: 'Les jaunes coulants attendront quelques mois.',
      },
    ],
    kept: 'Le comté reste : les pâtes pressées cuites, comme lui ou l’emmental, ne posent pas de problème.',
  },
  {
    id: 'sport',
    tab: 'Le sport',
    title: 'Manger pour s’entraîner',
    approach:
      'Que vous couriez pour le plaisir ou que vous prépariez un marathon, on ajuste vos repas autour des séances et on teste vos ravitaillements avant le jour J, pas pendant.',
    alsoAbout: 'On parle aussi d’hydratation, de fatigue et de récupération.',
    bring: 'votre semaine d’entraînement type',
    changes: [
      {
        day: 3,
        meal: 1,
        after: 'Sandwich, un fruit, un yaourt',
        why: 'Séance à 19 h : ce qu’on mange à midi sert encore le soir.',
      },
      {
        day: 5,
        meal: 2,
        after: 'Raclette, surtout les pommes de terre',
        why: 'La veille d’une sortie longue, plus de féculents et moins de gras : le ventre suit mieux.',
      },
      {
        day: 6,
        meal: 0,
        after: 'Pain, confiture, banane, deux heures avant',
        why: 'De quoi partir avec des réserves, et le temps de digérer.',
      },
    ],
    kept: 'Rôti et gratin après la sortie : c’est déjà un repas de récupération.',
  },
  {
    id: 'metabolique',
    tab: 'Une prise de sang',
    title: 'Diabète, cholestérol, SOPK, thyroïde',
    approach:
      'Quand un médecin demande de « faire attention au sucre ou au cholestérol », on ne sait pas toujours par où commencer. On traduit ça dans vos courses et dans votre cuisine de tous les jours.',
    alsoAbout: 'On apprend à lire une étiquette en dix secondes, et je peux échanger avec votre médecin traitant.',
    bring: 'votre dernière prise de sang',
    changes: [
      {
        day: 0,
        meal: 2,
        after: 'Pâtes al dente, autant de légumes',
        why: 'Les fibres et une cuisson ferme ralentissent l’arrivée du sucre dans le sang.',
      },
      {
        day: 2,
        meal: 2,
        after: 'Sardines, riz, citron',
        why: 'Un poisson gras par semaine, pour ses oméga-3. La panure n’apportait pas grand-chose.',
      },
      {
        day: 3,
        meal: 0,
        after: 'Café, pain complet, œuf',
        why: 'Des fibres et des protéines le matin évitent souvent le coup de barre de 11 h.',
      },
    ],
    kept: 'Les quenelles restent. Une prise de sang raconte des habitudes, pas un déjeuner.',
  },
  {
    id: 'pediatrie',
    tab: 'Un enfant',
    title: 'Diversification, enfants et ados',
    approach:
      'Début de diversification, enfant qui trie son assiette, questions sur la croissance d’un ado : on avance tranquillement, avec toute la famille.',
    alsoAbout: 'On pose des repères simples par âge, pour que les repas redeviennent un moment calme.',
    bring: 'le carnet de santé',
    changes: [
      {
        day: 2,
        meal: 1,
        after: 'Quiche, une feuille de salade à goûter',
        why: 'On propose, on n’insiste pas, et on représente plus tard. Il faut parfois une dizaine d’essais.',
      },
      {
        day: 5,
        meal: 1,
        after: 'Poulet, haricots équeutés ensemble',
        why: 'Un légume qu’on a préparé soi-même se goûte plus facilement.',
      },
      {
        day: 6,
        meal: 2,
        after: 'Œuf dur, mouillettes',
        why: 'Avant 5 ans, les œufs se mangent bien cuits. Les mouillettes, elles, ne changent pas.',
      },
    ],
    kept: 'Les pâtes au fromage du lundi restent. Un repas qui se passe bien, ça compte.',
  },
];
