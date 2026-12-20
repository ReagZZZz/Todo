export type NavSection =
  | 'dashboard'
  | 'patients'
  | 'agenda'
  | 'plans'
  | 'billing'
  | 'automations'
  | 'portal'
  | 'compliance';

export type PatientStatus = 'ACTIVE' | 'INACTIVE_ALERT' | 'NEW' | 'ARCHIVED';
export type ConsultationMode = 'IN_PERSON' | 'VIDEO' | 'MIXED';
export type AppointmentStatus = 'CONFIRMED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
export type InvoiceStatus = 'PAID' | 'PENDING' | 'OVERDUE';
export type PaymentMethod = 'CB' | 'VIREMENT' | 'ESPECES' | 'CHEQUE';

export interface PractitionerProfile {
  id: string;
  firstName: string;
  lastName: string;
  title: string;
  cabinetName: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  rpps: string;
  adeli: string;
  siret: string;
  taxRegime: 'BNC' | 'MICRO_BNC';
  vatMention: string;
  totpEnabled: boolean;
  lastTotpVerifiedAt: string;
  messagingHours: {
    days: string;
    start: string;
    end: string;
    awayMessage: string;
  };
}

export interface BioLabResult {
  id: string;
  label: string;
  value: string;
  unit: string;
  date: string;
  refRange: string;
  status: 'NORMAL' | 'LOW' | 'HIGH';
}

export interface AnthropometricEntry {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  heightCm: number;
  bmi: number;
  fatMassPct: number;
  leanMassKg: number;
  waistCm: number;
}

export interface ConsultationNote {
  id: string;
  date: string; // ISO
  type: 'Bilan initial' | 'Suivi' | 'Téléconsultation' | 'Suivi sport';
  rawNotes: string;
  structuredReport?: string;
  aiDraftStatus: 'NONE' | 'DRAFT' | 'VALIDATED';
  validatedAt?: string;
  sharedToPortal: boolean;
  updatedAt: string;
}

export interface PatientConsent {
  id: string;
  type: 'HEALTH_DATA_HDS' | 'TELECONSULTATION' | 'REMINDERS_SMS_EMAIL' | 'AI_ASSISTED_DRAFTING';
  label: string;
  granted: boolean;
  updatedAt: string;
  version: string;
}

export interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  birthDate: string;
  age: number;
  sex: 'F' | 'M';
  email: string;
  phone: string;
  city: string;
  status: PatientStatus;
  consultationMode: ConsultationMode;
  primaryGoal: string;
  secondaryGoals: string[];
  medicalHistory: string;
  medications: string;
  allergies: string[];
  intolerances: string[];
  dietaryPreferences: string[];
  bioLabs: BioLabResult[];
  measurements: AnthropometricEntry[];
  notes: ConsultationNote[];
  targets: {
    kcal: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
    fiberG: number;
  };
  consents: PatientConsent[];
  lastConsultationDate: string; // YYYY-MM-DD
  nextAppointmentDate?: string;
  portalActive: boolean;
}

export interface Appointment {
  id: string;
  patientId: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  channel: 'IN_PERSON' | 'VIDEO';
  type: 'Bilan initial' | 'Suivi' | 'Téléconsultation' | 'Couple / Famille';
  status: AppointmentStatus;
  reminderEmailSent: boolean;
  reminderSmsSent: boolean;
  notes?: string;
}

export interface CiqualFood {
  id: string;
  name: string;
  category:
    | 'Féculents & Céréales'
    | 'Protéines & Œufs'
    | 'Légumes'
    | 'Fruits'
    | 'Produits laitiers & Végétaux'
    | 'Matières grasses & Oléagineux'
    | 'Légumineuses';
  kcal: number; // per 100g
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

export type MealSlotKey = 'PETIT_DEJEUNER' | 'DEJEUNER' | 'COLLATION' | 'DINER';

export interface MealFoodItem {
  id: string;
  foodId: string;
  grams: number;
}

export interface MealSlot {
  key: MealSlotKey;
  label: string;
  timeHint: string;
  items: MealFoodItem[];
  notes?: string;
}

export interface MealPlan {
  id: string;
  title: string;
  description: string;
  patientId?: string;
  isTemplate: boolean;
  tags: string[];
  season: string;
  budget: 'Économique' | 'Modéré' | 'Confort';
  slots: MealSlot[];
  sharedToPortal: boolean;
  updatedAt: string;
}

export interface EducationalSheet {
  id: string;
  title: string;
  category: string;
  patientId?: string;
  summary: string;
  sections: { heading: string; bullets: string[] }[];
  aiAssisted: boolean;
  validatedByPractitioner: boolean;
  sharedToPortal: boolean;
  createdAt: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  patientId: string;
  issuedAt: string;
  dueAt: string;
  serviceLabel: string;
  amountEur: number;
  vatMention: string;
  status: InvoiceStatus;
  paymentMethod?: PaymentMethod;
  paidAt?: string;
  reminderCount: number;
}

export interface AutomationRule {
  id: string;
  name: string;
  triggerLabel: string;
  channel: 'Email' | 'SMS' | 'Portail' | 'Email + Portail';
  enabled: boolean;
  sentCount: number;
  responseRatePct: number;
  description: string;
  lastRunAt: string;
}

export interface PatientDiaryEntry {
  id: string;
  patientId: string;
  date: string;
  time: string;
  slot: MealSlotKey;
  description: string;
  photoLabel?: string;
  satiety: number; // 1-5
  mood: string;
}

export interface PatientDailyWellness {
  date: string;
  hydrationMl: number;
  hydrationTargetMl: number;
  sleepHours: number;
  sleepQuality: number; // 1-5
}

export interface SecureMessage {
  id: string;
  patientId: string;
  sender: 'PRACTITIONER' | 'PATIENT';
  body: string;
  timestamp: string;
  read: boolean;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  resource: string;
  patientName?: string;
  level: 'INFO' | 'SECURITY' | 'RGPD';
}

export interface PendingTask {
  id: string;
  title: string;
  category: 'BILAN' | 'FACTURE' | 'MESSAGE' | 'RELANCE';
  patientId?: string;
  dueLabel: string;
  done: boolean;
}
