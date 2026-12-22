import { fullDate } from './dates.ts';
import { findFood } from './foods.ts';
import { decimal, signed } from './numbers.ts';
import { bmi, fullName, latest } from './patients.ts';
import { swaps } from './plans.ts';
import type { Day, Patient, Plan } from './types.ts';

/**
 * Des trames, pas une intelligence : elles recopient ce qui est au dossier et laissent
 * « À compléter » partout où il faut un avis professionnel.
 */
export const TO_FILL = 'À compléter';

const cautions = ({ allergies, intolerances }: Patient) =>
  [allergies.length && `Allergies : ${allergies.join(', ')}.`, intolerances.length && `Intolérances : ${intolerances.join(', ')}.`].filter(Boolean).join(' ') ||
  'Aucune allergie ni intolérance notée au dossier.';

export function reportDraft(patient: Patient, notes: string, now: Day): string {
  const last = latest(patient);
  const first = patient.measurements[0];
  const measures: string[] = [];
  if (last) {
    const index = bmi(last.weightKg, last.heightCm);
    measures.push(`- ${decimal(last.weightKg)} kg le ${fullDate(last.date)}${index ? `, IMC ${decimal(index)}` : ''}.`);
    if (first !== last) measures.push(`- ${signed(last.weightKg - first.weightKg)} kg depuis le ${fullDate(first.date)}.`);
    if (last.waistCm && first.waistCm && first !== last) measures.push(`- Tour de taille : ${decimal(last.waistCm)} cm (${signed(last.waistCm - first.waistCm)} cm).`);
  } else measures.push('- Aucune mesure au dossier.');
  const labs = patient.labs.filter((lab) => lab.status !== 'NORMAL');
  if (labs.length) measures.push(`- Analyses à surveiller : ${labs.map((lab) => `${lab.label} ${lab.value} ${lab.unit}`).join(', ')}.`);

  return [
    `## Compte rendu du ${fullDate(now)}`,
    `${fullName(patient)}. ${patient.goal}`,
    '',
    '### Mesures',
    ...measures,
    `- ${cautions(patient)}`,
    '',
    '### Ce qu’on s’est dit',
    notes.trim() || TO_FILL,
    '',
    '### D’ici au prochain rendez-vous',
    `- ${TO_FILL}`,
  ].join('\n');
}

export function menuDraft(patient: Patient, plan: Plan | undefined, budget: Plan['budget'], wishes: string): string {
  const avoid = [...patient.allergies, ...patient.intolerances];
  const lines = (plan?.slots ?? []).flatMap((slot) =>
    slot.items.flatMap(({ foodId, grams }) => {
      const options = swaps(foodId, grams, { avoid, cheap: budget === 'Économique' });
      const food = findFood(foodId);
      return food && options.length ? [`- **${food.name}** (${grams} g, ${slot.label.toLowerCase()}) : ${options.map((o) => `${o.food.name}, ${o.grams} g`).join(' ou ')}.`] : [];
    })
  );
  return [
    `## Échanges possibles pour ${patient.firstName}`,
    plan ? `À partir du plan « ${plan.title} ». Budget ${budget.toLowerCase()}.` : 'Aucun plan au dossier : choisissez-en un d’abord.',
    ...(wishes.trim() ? [`Souhaits : ${wishes.trim()}`] : []),
    '',
    '### Même famille, même énergie',
    ...(lines.length ? lines : [`- ${TO_FILL}`]),
    '',
    '### À vérifier',
    `- ${cautions(patient)} Le tri se fait sur le nom des aliments : relisez chaque ligne.`,
  ].join('\n');
}

const TOPICS: Record<string, string[]> = {
  'L’index glycémique sans compter': [
    '### L’idée',
    '- Un même aliment fait monter la glycémie plus ou moins vite selon ce qu’on mange avec lui.',
    '- Les fibres, les protéines et les matières grasses ralentissent cette montée.',
    '',
    '### Dans l’assiette',
    '- Commencez par des légumes, crus ou cuits.',
    '- Gardez les pâtes et le riz fermes à la cuisson.',
    '- Le fruit passe mieux en fin de repas que seul dans l’après-midi.',
  ],
  'Manger au restaurant': [
    '### Avant',
    '- N’arrivez pas affamé : une collation à 17 h évite de finir la corbeille de pain.',
    '',
    '### Sur place',
    '- Choisissez d’abord le plat qui vous fait envie, puis ce qui va autour.',
    '- Demandez la sauce à part si vous la trouvez lourde.',
    '- Arrêtez-vous quand vous n’avez plus faim. On peut emporter le reste.',
    '',
    '### Le lendemain',
    '- Rien à compenser. Le repas suivant est un repas normal.',
  ],
  'Boire et récupérer après le sport': [
    '### Boire',
    '- Buvez un peu avant d’avoir soif, par petites gorgées.',
    '- Au-delà d’une heure d’effort, ajoutez un peu de sucre et une pincée de sel.',
    '',
    '### Récupérer',
    '- Dans les deux heures : une source de glucides et une source de protéines.',
    '- Un repas habituel suffit s’il tombe à ce moment-là.',
  ],
};
export const SHEET_TOPICS = Object.keys(TOPICS);

export const sheetDraft = (topic: string): string =>
  [`## ${topic}`, '', ...(TOPICS[topic] ?? ['### L’idée', `- ${TO_FILL}`, '', '### En pratique', `- ${TO_FILL}`])].join('\n');

/** Découpe un texte relu en rubriques, pour l'afficher et l'imprimer comme une fiche. */
export function toSections(text: string): { heading: string; bullets: string[] }[] {
  const sections: { heading: string; bullets: string[] }[] = [];
  for (const line of text.split('\n').map((l) => l.trim())) {
    if (line.startsWith('### ')) sections.push({ heading: line.slice(4), bullets: [] });
    else if (line && !line.startsWith('## ')) {
      if (!sections.length) sections.push({ heading: '', bullets: [] });
      sections.at(-1)!.bullets.push(line.replace(/^- /, ''));
    }
  }
  return sections;
}
