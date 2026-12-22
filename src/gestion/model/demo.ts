import { TARIFFS } from '../../cabinet/practice.ts';
import { addDays, weekday } from './dates.ts';
import { CONSENTS, fullName } from './patients.ts';
import { copyPlan } from './plans.ts';
import { emptyState } from './state.ts';
import type { Appointment, ConsentKind, Day, Invoice, Meal, Measurement, Patient, PaymentMethod, Plan, State } from './types.ts';

/** Des personnes inventées, pour essayer Diétia. Toutes les dates suivent le jour où l'on ouvre. */
export const DEMO_PATIENTS = ['pat-camille', 'pat-thomas', 'pat-ines', 'pat-henri', 'pat-lea', 'pat-sophie', 'pat-nadia'];

/** Le n-ième jour ouvré à partir d'aujourd'hui (0 : aujourd'hui, ou lundi si l'on est en week-end). */
function workday(now: Day, count: number): Day {
  let day = now;
  while (weekday(day) > 4) day = addDays(day, 1);
  for (let left = count; left > 0; ) {
    day = addDays(day, 1);
    if (weekday(day) < 5) left--;
  }
  return day;
}

const meal = (key: Meal['key'], label: string, time: string, foods: [string, number][], notes?: string): Meal => ({
  key, label, time, notes, items: foods.map(([foodId, grams], i) => ({ id: `${key}-${i}`, foodId, grams })),
});

export function demoState(now: Day): State {
  const ago = (days: number) => addDays(now, -days);
  const consents = (since: number, refused: ConsentKind[] = []): Patient['consents'] =>
    (Object.keys(CONSENTS) as ConsentKind[]).map((kind) => ({ kind, granted: !refused.includes(kind), updatedAt: ago(since) }));
  /** [jours écoulés, poids, masse grasse, masse maigre, tour de taille] */
  const measures = (id: string, heightCm: number, rows: [number, number, number, number, number][]): Measurement[] =>
    rows.map(([days, weightKg, fatPct, leanKg, waistCm], i) => ({ id: `${id}-m${i}`, date: ago(days), weightKg, heightCm, fatPct, leanKg, waistCm }));

  const patients: Patient[] = [
    {
      id: 'pat-camille', firstName: 'Camille', lastName: 'Laurent', birthDate: '1992-04-14', sex: 'F', email: 'camille.laurent@exemple.fr', phone: '06 42 18 93 11', city: 'Lyon 3e', mode: 'MIXED', createdAt: ago(120),
      goal: 'SOPK, stabiliser la glycémie',
      goals: ['Tenir l’après-midi sans grignotage sucré', 'Atteindre 30 g de fibres par jour', 'Remonter la ferritine'],
      history: 'SOPK diagnostiqué en 2023, suivi par un endocrinologue. Fatigue après les repas en début de suivi. Pas d’antécédent chirurgical.',
      medications: 'Vitamine D3, 1000 UI par jour',
      allergies: ['Noisette (fruits à coque)'], intolerances: ['Lactose'], preferences: ['Cuisine le dimanche pour la semaine', 'IG bas'],
      labs: [
        { id: 'c-l1', label: 'Glycémie à jeun', value: '0,94', unit: 'g/L', date: ago(38), reference: '0,70 à 1,05', status: 'NORMAL' },
        { id: 'c-l2', label: 'HbA1c', value: '5,3', unit: '%', date: ago(38), reference: 'moins de 5,7', status: 'NORMAL' },
        { id: 'c-l3', label: 'Ferritine', value: '24', unit: 'µg/L', date: ago(38), reference: '30 à 150', status: 'LOW' },
        { id: 'c-l4', label: 'Vitamine D (25-OH)', value: '22', unit: 'ng/mL', date: ago(38), reference: '30 à 60', status: 'LOW' },
      ],
      measurements: measures('c', 166, [[120, 78.4, 34.8, 51.1, 92], [86, 76.6, 33.5, 50.9, 89.5], [53, 74.9, 32.1, 50.8, 87.5], [24, 73.2, 31, 50.5, 85.5], [2, 72.1, 30.2, 50.3, 84]]),
      notes: [
        {
          id: 'c-n1', date: ago(2), kind: 'Suivi', status: 'VALIDATED', validatedAt: ago(2), visible: true,
          text: 'Plus de coup de fatigue à 16 h depuis qu’elle déjeune le matin (œufs et pain complet, ou porridge au soja). Dort 7 h 30. Ferritine encore basse : lentilles et kiwi, maquereau deux fois par semaine. Pilates deux fois par semaine.',
          report: '## Compte rendu de suivi\nCamille Laurent. SOPK, stabiliser la glycémie\n\n### Mesures\n- 72,1 kg, soit -6,3 kg en quatre mois. La masse maigre ne bouge pas.\n- Tour de taille : 84 cm (-8 cm).\n\n### Ce qu’on s’est dit\nPlus de coup de fatigue à 16 h depuis que le petit-déjeuner contient des protéines.\n\n### D’ici au prochain rendez-vous\n- Un plat de lentilles ou de pois chiches deux fois par semaine, avec un kiwi ou du citron.\n- Deux dîners végétariens, pour essayer.',
        },
      ],
      targets: { kcal: 1850, proteinG: 95, carbsG: 195, fatG: 70, fiberG: 32 }, consents: consents(120),
    },
    {
      id: 'pat-thomas', firstName: 'Thomas', lastName: 'Mercier', birthDate: '1979-09-03', sex: 'M', email: 'thomas.mercier@exemple.fr', phone: '06 11 75 20 84', city: 'Villeurbanne', mode: 'IN_PERSON', createdAt: ago(93),
      goal: 'Prédiabète et stéatose hépatique', goals: ['Faire baisser les triglycérides', 'Organiser les déjeuners pris dehors'],
      history: 'Prédiabète dépisté à l’automne, adressé par le médecin traitant. Stéatose hépatique de grade 1 à l’échographie.', medications: 'Aucun traitement pour l’instant',
      allergies: ['Arachide'], intolerances: [], preferences: ['Méditerranéen', 'Déjeuners rapides en semaine'],
      labs: [
        { id: 't-l1', label: 'HbA1c', value: '6,1', unit: '%', date: ago(76), reference: 'moins de 5,7', status: 'HIGH' },
        { id: 't-l2', label: 'Triglycérides', value: '1,95', unit: 'g/L', date: ago(76), reference: 'moins de 1,50', status: 'HIGH' },
        { id: 't-l3', label: 'LDL-cholestérol', value: '1,58', unit: 'g/L', date: ago(76), reference: 'moins de 1,30', status: 'HIGH' },
        { id: 't-l4', label: 'ALAT', value: '48', unit: 'UI/L', date: ago(76), reference: 'moins de 45', status: 'HIGH' },
      ],
      measurements: measures('t', 179, [[93, 96.2, 29.4, 67.9, 105], [61, 94.1, 28.2, 67.6, 103], [31, 92.3, 27.1, 67.3, 101], [10, 91, 26.3, 67.1, 99.5]]),
      notes: [{ id: 't-n1', date: ago(10), kind: 'Suivi', status: 'NONE', visible: false, text: 'Plus de soda le midi, remplacé par de l’eau pétillante au citron. Deux verres d’alcool le week-end. Vélo deux fois 45 min par semaine. Prise de sang de contrôle dans un mois.' }],
      targets: { kcal: 2150, proteinG: 115, carbsG: 210, fatG: 80, fiberG: 35 }, consents: consents(93),
    },
    {
      id: 'pat-ines', firstName: 'Inès', lastName: 'Benali', birthDate: '1998-07-21', sex: 'F', email: 'ines.benali@exemple.fr', phone: '07 82 34 55 19', city: 'Lyon 7e', mode: 'VIDEO', createdAt: ago(79),
      goal: 'Semi-marathon, alimentation végétarienne', goals: ['Mieux récupérer entre les séances', 'Éviter les troubles digestifs à l’effort'],
      history: 'Court quatre fois par semaine, 45 km. Dit mal tolérer le gluten ; maladie cœliaque écartée par la sérologie.', medications: 'Vitamine B12, 1000 µg deux fois par semaine',
      allergies: [], intolerances: ['Gluten (ressenti)'], preferences: ['Végétarien', 'Cuisine rapide'],
      labs: [
        { id: 'i-l1', label: 'Ferritine', value: '38', unit: 'µg/L', date: ago(66), reference: '30 à 150', status: 'NORMAL' },
        { id: 'i-l2', label: 'Vitamine B12', value: '310', unit: 'pg/mL', date: ago(66), reference: '200 à 900', status: 'NORMAL' },
      ],
      measurements: measures('i', 168, [[79, 58.2, 21.8, 45.5, 69], [45, 58.6, 21.1, 46.2, 68.5], [12, 58.9, 20.6, 46.8, 68]]),
      notes: [{ id: 'i-n1', date: ago(12), kind: 'Suivi', status: 'NONE', visible: false, text: 'Digère bien la collation après la séance (skyr, myrtilles, graines de chia). Parler des glucides des trois jours avant la course.' }],
      targets: { kcal: 2250, proteinG: 95, carbsG: 295, fatG: 72, fiberG: 30 }, consents: consents(79),
    },
    {
      id: 'pat-henri', firstName: 'Henri', lastName: 'Fontanel', birthDate: '1962-02-11', sex: 'M', email: 'henri.fontanel@exemple.fr', phone: '06 09 41 28 77', city: 'Caluire-et-Cuire', mode: 'IN_PERSON', createdAt: ago(81),
      goal: 'Cholestérol et tension', goals: ['Saler moins', 'Manger du poisson gras chaque semaine'],
      history: 'Hypertension modérée, traitée. Cholestérol élevé dans la famille.', medications: 'Ramipril 5 mg',
      allergies: [], intolerances: [], preferences: ['Cuisine traditionnelle', 'Petit budget'],
      labs: [
        { id: 'h-l1', label: 'LDL-cholestérol', value: '1,74', unit: 'g/L', date: ago(83), reference: 'moins de 1,30', status: 'HIGH' },
        { id: 'h-l2', label: 'HDL-cholestérol', value: '0,44', unit: 'g/L', date: ago(83), reference: 'plus de 0,40', status: 'NORMAL' },
      ],
      measurements: measures('h', 175, [[81, 84.5, 26.8, 61.8, 99], [42, 83.1, 26, 61.5, 97]]),
      notes: [{ id: 'h-n1', date: ago(42), kind: 'Suivi', status: 'NONE', visible: false, text: 'A remplacé le beurre du soir par de l’huile de colza. Aime les herbes à la place du sel. Devait reprendre rendez-vous.' }],
      targets: { kcal: 2050, proteinG: 90, carbsG: 235, fatG: 72, fiberG: 32 }, consents: consents(81, ['TELECONSULTATION']),
    },
    {
      id: 'pat-lea', firstName: 'Léa', lastName: 'Garnier', birthDate: '2004-05-29', sex: 'F', email: 'lea.garnier@exemple.fr', phone: '06 58 29 14 02', city: 'Lyon 1er', mode: 'VIDEO', createdAt: ago(4),
      goal: 'Intestin irritable', goals: ['Trouver ses seuils de tolérance', 'Garder un budget d’étudiante'],
      history: 'Intestin irritable diagnostiqué par un gastro-entérologue. Ballonnements surtout le soir.', medications: 'Aucun',
      allergies: [], intolerances: ['Fructanes (ail, oignon)', 'Polyols'], preferences: ['Petit budget', 'Pauvre en FODMAP'],
      labs: [{ id: 'l-l1', label: 'Calprotectine fécale', value: '18', unit: 'µg/g', date: ago(30), reference: 'moins de 50', status: 'NORMAL' }],
      measurements: measures('l', 164, [[4, 57.5, 24.5, 43.4, 71]]),
      notes: [
        {
          id: 'l-n1', date: ago(4), kind: 'Bilan', status: 'DRAFT', visible: false,
          text: 'On retire ail et oignon trois semaines, pas plus, puis on réintroduit un aliment à la fois. Pas de restriction de quantité. Tient un carnet de symptômes.',
          report: '## Compte rendu du bilan\nLéa Garnier. Intestin irritable\n\n### Ce qu’on s’est dit\nOn retire ail et oignon trois semaines, pas plus, puis on réintroduit un aliment à la fois.\n\n### D’ici au prochain rendez-vous\n- À compléter',
        },
      ],
      targets: { kcal: 1950, proteinG: 80, carbsG: 245, fatG: 65, fiberG: 25 }, consents: consents(4, ['DOCTOR_LETTER']),
    },
    {
      id: 'pat-sophie', firstName: 'Sophie', lastName: 'Vasseur', birthDate: '1975-11-08', sex: 'F', email: 'sophie.vasseur@exemple.fr', phone: '06 71 04 62 39', city: 'Tassin-la-Demi-Lune', mode: 'MIXED', createdAt: ago(76),
      goal: 'Périménopause, garder du muscle', goals: ['Assez de calcium et de vitamine D', 'Moins de fringales la nuit'],
      history: 'Périménopause, sommeil irrégulier.', medications: 'Magnésium',
      allergies: ['Crustacés'], intolerances: [], preferences: ['Cuisine familiale', 'Produits de saison'],
      labs: [
        { id: 's-l1', label: 'TSH', value: '2,1', unit: 'mUI/L', date: ago(99), reference: '0,4 à 4,0', status: 'NORMAL' },
        { id: 's-l2', label: 'Vitamine D (25-OH)', value: '26', unit: 'ng/mL', date: ago(99), reference: '30 à 60', status: 'LOW' },
      ],
      measurements: measures('s', 165, [[76, 69.8, 33, 46.8, 84], [36, 68.5, 31.8, 46.7, 82]]),
      notes: [{ id: 's-n1', date: ago(36), kind: 'Suivi', status: 'NONE', visible: false, text: 'Renforcement musculaire doux deux fois par semaine, elle s’y tient.' }],
      targets: { kcal: 1800, proteinG: 90, carbsG: 185, fatG: 68, fiberG: 30 }, consents: consents(76),
    },
    {
      id: 'pat-nadia', firstName: 'Nadia', lastName: 'Ferrand', birthDate: '1989-01-30', sex: 'F', email: 'nadia.ferrand@exemple.fr', phone: '06 33 80 47 15', city: 'Bron', mode: 'IN_PERSON', createdAt: ago(1),
      goal: 'Diabète gestationnel, 26 semaines', goals: [], history: '', medications: '', allergies: [], intolerances: [], preferences: [], labs: [], measurements: [], notes: [],
      targets: { kcal: 2100, proteinG: 90, carbsG: 220, fatG: 78, fiberG: 30 }, consents: consents(1, ['TELECONSULTATION', 'DOCTOR_LETTER']),
    },
  ];

  const visit = (id: string, patientId: string, date: Day, start: string, end: string, over: Partial<Appointment> = {}): Appointment => ({
    id, patientId, date, start, end, channel: 'IN_PERSON', type: 'Suivi', status: 'CONFIRMED', ...over,
  });
  const appointments: Appointment[] = [
    visit('rdv-1', 'pat-camille', ago(53), '09:30', '10:10', { status: 'COMPLETED' }),
    visit('rdv-2', 'pat-camille', ago(24), '09:30', '10:10', { status: 'COMPLETED' }),
    visit('rdv-3', 'pat-ines', ago(12), '14:15', '14:55', { status: 'COMPLETED', channel: 'VIDEO' }),
    visit('rdv-4', 'pat-thomas', ago(10), '11:00', '11:40', { status: 'COMPLETED' }),
    visit('rdv-5', 'pat-lea', ago(4), '16:00', '17:00', { status: 'COMPLETED', channel: 'VIDEO', type: 'Bilan' }),
    visit('rdv-6', 'pat-camille', workday(now, 0), '09:30', '10:10', { notes: 'Revoir la ferritine, plan d’hiver' }),
    visit('rdv-7', 'pat-thomas', workday(now, 0), '11:00', '11:40', { notes: 'Préparer la prise de sang de contrôle' }),
    visit('rdv-8', 'pat-ines', workday(now, 0), '14:15', '14:55', { channel: 'VIDEO', notes: 'Glucides avant la course' }),
    visit('rdv-9', 'pat-lea', workday(now, 0), '16:00', '16:40', { channel: 'VIDEO', notes: 'Carnet de symptômes' }),
    visit('rdv-10', 'pat-henri', workday(now, 1), '10:00', '10:40', { status: 'CANCELLED', notes: 'Annulé, en déplacement' }),
    visit('rdv-11', 'pat-nadia', workday(now, 2), '11:30', '12:30', { type: 'Bilan', notes: 'Adressée par sa sage-femme' }),
    visit('rdv-12', 'pat-camille', workday(now, 20), '09:30', '10:10'),
  ];

  const plans: Plan[] = [
    {
      id: 'plan-camille', title: 'IG bas, sans lactose, riche en fer', patientId: 'pat-camille', template: false, tags: ['IG bas', 'Sans lactose', 'Hiver'], season: 'Hiver', budget: 'Modéré', visible: true, updatedAt: ago(2),
      description: 'Trois repas et une collation si la faim est là. Le fer végétal est toujours accompagné de vitamine C.',
      slots: [
        meal('PETIT_DEJEUNER', 'Petit-déjeuner', '7 h 30', [['25001', 50], ['30002', 125], ['31003', 15], ['29001', 100]], 'Le kiwi aide à absorber le fer de l’avoine.'),
        meal('DEJEUNER', 'Déjeuner', '12 h 30', [['26001', 130], ['25003', 150], ['28001', 180], ['31002', 10]], 'Huile de colza à froid, après la cuisson.'),
        meal('COLLATION', 'Collation', '16 h 30', [['29002', 150], ['31006', 20]], 'Seulement si vous avez faim. Pas de noisettes.'),
        meal('DINER', 'Dîner', '19 h 30', [['27001', 160], ['28002', 160], ['28003', 180], ['31001', 10], ['29004', 140]]),
      ],
    },
    {
      id: 'modele-mediterraneen', title: 'Méditerranéen', template: true, tags: ['Cholestérol', 'Prédiabète', 'Oméga-3'], season: 'Toute l’année', budget: 'Modéré', visible: false, updatedAt: ago(10),
      description: 'Beaucoup de fibres, de l’huile d’olive, du poisson gras. Pour les bilans lipidiques élevés.',
      slots: [
        meal('PETIT_DEJEUNER', 'Petit-déjeuner', '7 h 30', [['25002', 60], ['26004', 110], ['31005', 60]]),
        meal('DEJEUNER', 'Déjeuner', '12 h 30', [['26002', 120], ['27002', 140], ['28004', 120], ['28006', 60], ['31001', 10]]),
        meal('COLLATION', 'Collation', '16 h 30', [['30001', 150], ['29003', 80]]),
        meal('DINER', 'Dîner', '20 h', [['26003', 130], ['25005', 180], ['28005', 200], ['31002', 10]]),
      ],
    },
    {
      id: 'modele-fodmap', title: 'Pauvre en FODMAP, petit budget', template: true, tags: ['FODMAP', 'Économique'], season: 'Hiver', budget: 'Économique', visible: false, updatedAt: ago(4),
      description: 'Une journée refuge, sans ail ni oignon, prête en un quart d’heure par repas.',
      slots: [
        meal('PETIT_DEJEUNER', 'Petit-déjeuner', '8 h', [['25001', 45], ['30004', 200], ['29001', 100]]),
        meal('DEJEUNER', 'Déjeuner', '12 h 45', [['26004', 110], ['25004', 160], ['28004', 130], ['31002', 10]]),
        meal('COLLATION', 'Collation', '16 h 30', [['29004', 140], ['31006', 15]]),
        meal('DINER', 'Dîner', '19 h 45', [['26005', 125], ['25006', 150], ['28005', 200], ['31001', 10]]),
      ],
    },
  ];
  plans.push({ ...copyPlan(plans[2], ago(4), 'pat-lea'), id: 'plan-lea', visible: true });

  const { first, followUp } = TARIFFS;
  /** [jours écoulés, patient, bilan ?, euros, règlement, réglée il y a] */
  const issued: [number, string, boolean, number, PaymentMethod?, number?][] = [
    [42, 'pat-henri', false, followUp.euros, 'CHEQUE', 42],
    [36, 'pat-sophie', false, followUp.euros],
    [12, 'pat-ines', false, followUp.euros, 'CB', 12],
    [10, 'pat-thomas', false, followUp.euros, 'VIREMENT', 9],
    [4, 'pat-lea', true, first.studentEuros],
    [2, 'pat-camille', false, followUp.euros, 'CB', 2],
  ];
  const lastNumber: Record<string, number> = { [ago(42).slice(0, 4)]: 131 };
  const invoices: Invoice[] = issued.map(([days, patientId, isFirst, euros, method, paid], i) => {
    const issuedAt = ago(days);
    const year = issuedAt.slice(0, 4);
    lastNumber[year] = (lastNumber[year] ?? 0) + 1;
    const patient = patients.find((p) => p.id === patientId)!;
    const service = isFirst ? first : followUp;
    return {
      id: `note-${i}`, number: `FAC-${year}-${String(lastNumber[year]).padStart(4, '0')}`, patientId, patientName: `${patient.firstName} ${patient.lastName}`, issuedAt, dueAt: addDays(issuedAt, 7),
      label: `${service.label}, ${service.minutes} minutes`, euros, status: method ? 'PAID' : 'PENDING', method, paidAt: method ? ago(paid!) : undefined, reminders: 0,
    };
  });

  const at = (days: number, clock: string) => new Date(`${ago(days)}T${clock}:00`).getTime();
  return {
    ...emptyState(),
    demo: true,
    patients, appointments, plans, invoices,
    sheets: [
      {
        id: 'fiche-fer', title: 'Mieux absorber le fer', category: 'Fer', patientId: 'pat-camille', summary: 'Quelques duos à retenir quand la ferritine est basse.', visible: true, createdAt: ago(2),
        sections: [
          { heading: 'Les bons duos', bullets: ['Lentilles, pois chiches ou graines de courge avec du kiwi, du citron, du persil ou du poivron.', 'Du maquereau ou des sardines deux fois par semaine.'] },
          { heading: 'À espacer', bullets: ['Le thé et le café : attendez une heure après le repas.', 'Juste après manger, une verveine ou un rooibos ne gênent pas.'] },
        ],
      },
      {
        id: 'fiche-ig', title: 'Une assiette à IG bas', category: 'Glycémie', patientId: 'pat-thomas', summary: 'Sans peser, sans compter.', visible: true, createdAt: ago(10),
        sections: [
          { heading: 'L’ordre du repas', bullets: ['Des légumes d’abord, crus ou cuits.', 'Des pâtes et du riz encore fermes.'] },
          { heading: 'L’assaisonnement', bullets: ['Un filet de vinaigre ou de citron.', 'Toujours une source de protéines à côté du féculent.'] },
        ],
      },
    ],
    diary: [
      { id: 'repas-1', patientId: 'pat-camille', date: now, time: '08:05', slot: 'PETIT_DEJEUNER', text: 'Porridge au soja, graines de chia, un kiwi bien mûr. Pas de coup de barre ce matin.', satiety: 5 },
      { id: 'repas-2', patientId: 'pat-camille', date: ago(1), time: '20:10', slot: 'DINER', text: 'Dahl de lentilles, épinards, butternut rôtie. Une verveine.', satiety: 4 },
      { id: 'repas-3', patientId: 'pat-camille', date: ago(1), time: '12:50', slot: 'DEJEUNER', text: 'Saumon, quinoa, brocoli, huile de colza et citron.', satiety: 4 },
    ],
    wellness: { 'pat-camille': { date: now, waterMl: 1250, sleepHours: 7.5 } },
    chat: [
      { id: 'mot-1', patientId: 'pat-camille', from: 'patient', body: 'Bonjour Claire, j’ai mis des graines de courge à la place des amandes, ça me va très bien. Je peux remplacer le brocoli par des courgettes demain ?', at: at(1, '17:20') },
      { id: 'mot-2', patientId: 'pat-camille', from: 'cabinet', body: 'Bonjour Camille, bien sûr. Gardez juste le filet d’huile de colza à la fin.', at: at(1, '18:05') },
    ],
    tasks: [
      { id: 'tache-1', title: 'Appeler le médecin de Thomas au sujet de la prise de sang', patientId: 'pat-thomas', done: false },
      { id: 'tache-2', title: 'Commander des carnets alimentaires', done: false },
    ],
    journal: [{ id: 'exemple', at: Date.now(), action: 'Dossiers d’exemple créés', detail: '' }],
  };
}

/** Retire les personnes inventées et tout ce qui les concerne. Les vrais dossiers restent. */
export function withoutDemo(state: State): State {
  const real = (patientId: string | undefined) => !patientId || !DEMO_PATIENTS.includes(patientId);
  const wellness = Object.fromEntries(Object.entries(state.wellness).filter(([id]) => real(id)));
  const names = state.patients.filter((p) => !real(p.id)).map(fullName);
  return {
    ...state,
    demo: false,
    patients: state.patients.filter((p) => real(p.id)),
    appointments: state.appointments.filter((a) => real(a.patientId)),
    plans: state.plans.filter((p) => real(p.patientId)),
    sheets: state.sheets.filter((s) => real(s.patientId)),
    invoices: state.invoices.filter((i) => real(i.patientId)),
    diary: state.diary.filter((d) => real(d.patientId)),
    chat: state.chat.filter((c) => real(c.patientId)),
    tasks: state.tasks.filter((t) => real(t.patientId) && !t.id.startsWith('tache-')),
    lettersDone: state.lettersDone.filter(({ key }) => !DEMO_PATIENTS.some((id) => key.includes(id)) && !key.includes(':rdv-') && !key.includes(':note-')),
    wellness,
    journal: state.journal.filter(({ id, detail }) => id !== 'exemple' && !names.some((name) => detail.includes(name))),
  };
}
