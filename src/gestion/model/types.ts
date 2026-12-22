/** Jour local, AAAA-MM-JJ. */
export type Day = string;
/** Heure locale, HH:MM. */
export type Clock = string;

export type Channel = 'IN_PERSON' | 'VIDEO';
export type VisitKind = 'Bilan' | 'Suivi' | 'Couple ou famille';
export type AppointmentStatus = 'CONFIRMED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
export type PaymentMethod = 'CB' | 'VIREMENT' | 'ESPECES' | 'CHEQUE';

export interface LabResult {
  id: string;
  label: string;
  value: string;
  unit: string;
  date: Day;
  reference: string;
  status: 'NORMAL' | 'LOW' | 'HIGH';
}

/** Seuls le poids et la taille sont demandés à chaque fois ; le reste dépend du matériel et de l'accord du patient. */
export interface Measurement {
  id: string;
  date: Day;
  weightKg: number;
  heightCm: number;
  fatPct?: number;
  leanKg?: number;
  waistCm?: number;
}

export interface Note {
  id: string;
  date: Day;
  kind: VisitKind;
  text: string;
  report?: string;
  /** DRAFT : une trame attend d'être relue. VALIDATED : le compte rendu a été relu. */
  status: 'NONE' | 'DRAFT' | 'VALIDATED';
  validatedAt?: Day;
  visible: boolean;
}

export type ConsentKind = 'HEALTH_DATA' | 'TELECONSULTATION' | 'REMINDERS' | 'DOCTOR_LETTER';
export interface Consent {
  kind: ConsentKind;
  granted: boolean;
  updatedAt: Day;
}

export interface Targets {
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
}

export interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  birthDate: Day | '';
  sex: 'F' | 'M' | '';
  email: string;
  phone: string;
  city: string;
  mode: Channel | 'MIXED';
  goal: string;
  goals: string[];
  history: string;
  medications: string;
  allergies: string[];
  intolerances: string[];
  preferences: string[];
  labs: LabResult[];
  measurements: Measurement[];
  notes: Note[];
  targets: Targets;
  consents: Consent[];
  createdAt: Day;
}

export interface Appointment {
  id: string;
  patientId: string;
  date: Day;
  start: Clock;
  end: Clock;
  channel: Channel;
  type: VisitKind;
  status: AppointmentStatus;
  notes?: string;
}

export interface Food {
  id: string;
  name: string;
  category: string;
  /** Tout ce qui suit est donné pour 100 g. */
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  ironMg: number;
  calciumMg: number;
  vitDUg: number;
  omega3G: number;
  defaultPortionG: number;
  portionHint: string;
  tags: string[];
}

export type MealKey = 'PETIT_DEJEUNER' | 'DEJEUNER' | 'COLLATION' | 'DINER';
export interface Portion {
  id: string;
  foodId: string;
  grams: number;
}
export interface Meal {
  key: MealKey;
  label: string;
  time: string;
  items: Portion[];
  notes?: string;
}

export interface Plan {
  id: string;
  title: string;
  description: string;
  patientId?: string;
  template: boolean;
  tags: string[];
  season: string;
  budget: 'Économique' | 'Modéré' | 'Confort';
  slots: Meal[];
  visible: boolean;
  updatedAt: Day;
}

export interface Sheet {
  id: string;
  title: string;
  category: string;
  patientId?: string;
  summary: string;
  sections: { heading: string; bullets: string[] }[];
  visible: boolean;
  createdAt: Day;
}

export interface Invoice {
  id: string;
  number: string;
  patientId: string;
  /** Copié à l'émission : la note reste lisible si le dossier est effacé. */
  patientName: string;
  issuedAt: Day;
  dueAt: Day;
  label: string;
  euros: number;
  status: 'PENDING' | 'PAID';
  method?: PaymentMethod;
  paidAt?: Day;
  reminders: number;
}

export type LetterKind = 'rappel' | 'questionnaire' | 'quinzaine' | 'nouvelles' | 'avis' | 'impaye';
export interface LetterRule {
  enabled: boolean;
  subject: string;
  body: string;
}

export interface DiaryEntry {
  id: string;
  patientId: string;
  date: Day;
  time: Clock;
  slot: MealKey;
  text: string;
  satiety: number;
}

/** Hydratation et sommeil d'un patient, un jour donné. */
export interface Wellness {
  date: Day;
  waterMl: number;
  sleepHours: number;
}

export interface ChatMessage {
  id: string;
  patientId: string;
  from: 'patient' | 'cabinet';
  body: string;
  at: number;
}

export interface JournalEntry {
  id: string;
  at: number;
  action: string;
  detail: string;
}

export interface Task {
  id: string;
  title: string;
  patientId?: string;
  done: boolean;
}

export interface State {
  version: 6;
  /** Vrai tant que les dossiers d'exemple sont là. */
  demo: boolean;
  patients: Patient[];
  appointments: Appointment[];
  plans: Plan[];
  sheets: Sheet[];
  invoices: Invoice[];
  letterRules: Record<LetterKind, LetterRule>;
  lettersDone: { key: string; at: Day }[];
  diary: DiaryEntry[];
  wellness: Record<string, Wellness>;
  chat: ChatMessage[];
  tasks: Task[];
  journal: JournalEntry[];
  replyHours: { days: string; start: Clock; end: Clock };
}
