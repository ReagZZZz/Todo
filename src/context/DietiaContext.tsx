'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  AnthropometricEntry,
  Appointment,
  AppointmentStatus,
  AuditLogEntry,
  AutomationRule,
  EducationalSheet,
  Invoice,
  MealPlan,
  MealSlotKey,
  NavSection,
  Patient,
  PatientDailyWellness,
  PatientDiaryEntry,
  PaymentMethod,
  PendingTask,
  PractitionerProfile,
  SecureMessage,
} from '@/types/dietia';
import {
  INITIAL_APPOINTMENTS,
  INITIAL_AUDIT_LOGS,
  INITIAL_AUTOMATIONS,
  INITIAL_DIARY,
  INITIAL_INVOICES,
  INITIAL_MEAL_PLANS,
  INITIAL_MESSAGES,
  INITIAL_PATIENTS,
  INITIAL_SHEETS,
  INITIAL_TASKS,
  INITIAL_WELLNESS,
  PRACTITIONER_PROFILE,
} from '@/data/mockData';

export type PatientTab = 'bilan' | 'suivi' | 'plans' | 'facturation';
export type CopilotMode = 'synthesis' | 'menu' | 'sheet';

interface DietiaPersistedState {
  practitioner: PractitionerProfile;
  patients: Patient[];
  appointments: Appointment[];
  mealPlans: MealPlan[];
  sheets: EducationalSheet[];
  invoices: Invoice[];
  automations: AutomationRule[];
  diaryEntries: PatientDiaryEntry[];
  wellness: PatientDailyWellness;
  messages: SecureMessage[];
  tasks: PendingTask[];
  auditLogs: AuditLogEntry[];
}

interface DietiaContextValue extends DietiaPersistedState {
  activeSection: NavSection;
  setActiveSection: (s: NavSection) => void;
  selectedPatientId: string | null;
  activePatientTab: PatientTab;
  setActivePatientTab: (tab: PatientTab) => void;
  openPatient: (patientId: string, tab?: PatientTab) => void;
  closePatient: () => void;

  // Theme & UI overlays
  darkMode: boolean;
  toggleDarkMode: () => void;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
  copilotOpen: boolean;
  copilotMode: CopilotMode;
  openCopilot: (mode?: CopilotMode, patientId?: string) => void;
  closeCopilot: () => void;
  copilotPatientId: string;
  setCopilotPatientId: (id: string) => void;
  twoFactorModalOpen: boolean;
  setTwoFactorModalOpen: (open: boolean) => void;

  // Local-first real-time auto-save indicator
  saveStatus: 'SAVED' | 'SAVING';
  lastSavedAt: string;
  toastMessage: string | null;
  showToast: (msg: string) => void;

  // Domain actions
  toggleTask: (taskId: string) => void;
  addPatient: (patient: Omit<Patient, 'id' | 'measurements' | 'notes' | 'bioLabs' | 'consents' | 'lastConsultationDate'>) => void;
  addMeasurement: (patientId: string, entry: Omit<AnthropometricEntry, 'id' | 'bmi'>) => void;
  upsertConsultationNote: (
    patientId: string,
    noteId: string | null,
    rawNotes: string,
    type?: 'Bilan initial' | 'Suivi' | 'Téléconsultation' | 'Suivi sport'
  ) => string;
  validateAndSaveAiReport: (patientId: string, noteId: string, structuredReport: string, shareToPortal: boolean) => void;
  togglePatientConsent: (patientId: string, consentId: string) => void;
  exportPatientRgpd: (patientId: string) => void;
  deletePatientRgpd: (patientId: string) => void;

  // Appointments
  addAppointment: (apt: Omit<Appointment, 'id'>) => void;
  updateAppointmentStatus: (aptId: string, status: AppointmentStatus) => void;
  sendAppointmentReminder: (aptId: string) => void;

  // Meal plans & educational sheets
  selectedPlanId: string;
  setSelectedPlanId: (id: string) => void;
  duplicatePlan: (planId: string, targetPatientId?: string) => string;
  updatePlanFoodGrams: (planId: string, slotKey: MealSlotKey, itemId: string, grams: number) => void;
  addFoodToPlan: (planId: string, slotKey: MealSlotKey, foodId: string, grams: number) => void;
  removeFoodFromPlan: (planId: string, slotKey: MealSlotKey, itemId: string) => void;
  togglePlanSharePortal: (planId: string) => void;
  updatePlanMeta: (planId: string, patch: Partial<Pick<MealPlan, 'title' | 'description' | 'patientId' | 'budget' | 'season'>>) => void;
  addEducationalSheet: (sheet: Omit<EducationalSheet, 'id' | 'createdAt'>) => void;

  // Invoices
  createInvoice: (patientId: string, serviceLabel: string, amountEur: number) => void;
  markInvoicePaid: (invoiceId: string, method: PaymentMethod) => void;
  remindInvoice: (invoiceId: string) => void;
  exportInvoicesCsv: () => void;

  // Automations
  toggleAutomation: (ruleId: string) => void;
  triggerAutomationTest: (ruleId: string) => void;

  // Patient Portal
  addDiaryEntry: (entry: Omit<PatientDiaryEntry, 'id'>) => void;
  updateWellness: (patch: Partial<PatientDailyWellness>) => void;
  sendMessage: (patientId: string, sender: 'PRACTITIONER' | 'PATIENT', body: string) => void;
  updateMessagingHours: (start: string, end: string, days: string) => void;
  verifyTwoFactorCode: () => void;

  resetDemoData: () => void;
}

const STORAGE_KEY = 'dietia_webapp_v5_state';

const DEFAULT_STATE: DietiaPersistedState = {
  practitioner: PRACTITIONER_PROFILE,
  patients: INITIAL_PATIENTS,
  appointments: INITIAL_APPOINTMENTS,
  mealPlans: INITIAL_MEAL_PLANS,
  sheets: INITIAL_SHEETS,
  invoices: INITIAL_INVOICES,
  automations: INITIAL_AUTOMATIONS,
  diaryEntries: INITIAL_DIARY,
  wellness: INITIAL_WELLNESS,
  messages: INITIAL_MESSAGES,
  tasks: INITIAL_TASKS,
  auditLogs: INITIAL_AUDIT_LOGS,
};

const DietiaContext = createContext<DietiaContextValue | null>(null);

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function nowAuditStamp(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${day} ${hh}:${mm}`;
}

export function DietiaProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DietiaPersistedState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);

  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [activePatientTab, setActivePatientTab] = useState<PatientTab>('bilan');
  const [selectedPlanId, setSelectedPlanId] = useState<string>('plan-camille-sopk');

  const [darkMode, setDarkMode] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [copilotMode, setCopilotMode] = useState<CopilotMode>('synthesis');
  const [copilotPatientId, setCopilotPatientId] = useState<string>('pat-camille');
  const [twoFactorModalOpen, setTwoFactorModalOpen] = useState(false);

  const [saveStatus, setSaveStatus] = useState<'SAVED' | 'SAVING'>('SAVED');
  const [lastSavedAt, setLastSavedAt] = useState<string>('à l’instant');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 3400);
    return () => clearTimeout(t);
  }, [toastMessage]);

  // Hydrate local-first state from localStorage
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<DietiaPersistedState>;
        if (parsed.patients && parsed.patients.length > 0) {
          setState((prev) => ({ ...prev, ...parsed }));
        }
      }
      const savedTheme = window.localStorage.getItem('dietia_theme');
      if (savedTheme === 'dark') {
        setDarkMode(true);
        document.documentElement.classList.add('dark');
      }
    } catch {
      // Ignore storage parsing errors
    } finally {
      setHydrated(true);
    }
  }, []);

  // Local-first automatic persistence
  useEffect(() => {
    if (!hydrated) return;
    setSaveStatus('SAVING');
    const timer = setTimeout(() => {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Ignore quota errors
      }
      setSaveStatus('SAVED');
      setLastSavedAt(nowTimeLabel());
    }, 220);
    return () => clearTimeout(timer);
  }, [state, hydrated]);

  // Global keyboard shortcuts (Cmd+K / Ctrl+K, Esc, Alt+I for Copilot)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((v) => !v);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setCopilotOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setCommandPaletteOpen(false);
        setTwoFactorModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add('dark');
        window.localStorage.setItem('dietia_theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        window.localStorage.setItem('dietia_theme', 'light');
      }
      return next;
    });
  }, []);

  const appendAudit = useCallback(
    (action: string, resource: string, level: AuditLogEntry['level'] = 'INFO', patientName?: string) => {
      setState((prev) => ({
        ...prev,
        auditLogs: [
          {
            id: `log-${Date.now()}`,
            timestamp: nowAuditStamp(),
            actor: `${prev.practitioner.firstName} ${prev.practitioner.lastName} (2FA TOTP)`,
            action,
            resource,
            patientName,
            level,
          },
          ...prev.auditLogs.slice(0, 49),
        ],
      }));
    },
    []
  );

  const openPatient = useCallback(
    (patientId: string, tab: PatientTab = 'bilan') => {
      setSelectedPatientId(patientId);
      setActivePatientTab(tab);
      setActiveSection('patients');
      setCopilotPatientId(patientId);
      const p = state.patients.find((item) => item.id === patientId);
      if (p) {
        appendAudit('Ouverture dossier patient', `Onglet ${tab}`, 'INFO', `${p.firstName} ${p.lastName}`);
      }
    },
    [state.patients, appendAudit]
  );

  const closePatient = useCallback(() => {
    setSelectedPatientId(null);
  }, []);

  const openCopilot = useCallback((mode: CopilotMode = 'synthesis', patientId?: string) => {
    setCopilotMode(mode);
    if (patientId) setCopilotPatientId(patientId);
    setCopilotOpen(true);
  }, []);

  const closeCopilot = useCallback(() => setCopilotOpen(false), []);

  const toggleTask = useCallback((taskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)),
    }));
  }, []);

  const addPatient = useCallback(
    (input: Omit<Patient, 'id' | 'measurements' | 'notes' | 'bioLabs' | 'consents' | 'lastConsultationDate'>) => {
      const today = new Date().toISOString().slice(0, 10);
      const newId = `pat-${Date.now()}`;
      const newPatient: Patient = {
        ...input,
        id: newId,
        bioLabs: [],
        measurements: [
          {
            id: `m-${Date.now()}`,
            date: today,
            weightKg: 68,
            heightCm: 168,
            bmi: 24.1,
            fatMassPct: 26,
            leanMassKg: 50.3,
            waistCm: 78,
          },
        ],
        notes: [
          {
            id: `note-${Date.now()}`,
            date: new Date().toISOString(),
            type: 'Bilan initial',
            rawNotes: '',
            aiDraftStatus: 'NONE',
            sharedToPortal: false,
            updatedAt: new Date().toISOString(),
          },
        ],
        consents: [
          { id: `c1-${Date.now()}`, type: 'HEALTH_DATA_HDS', label: 'Hébergement sécurisé des données de santé (HDS)', granted: true, updatedAt: today, version: '2026.2' },
          { id: `c2-${Date.now()}`, type: 'TELECONSULTATION', label: 'Téléconsultation & portail patient sécurisé', granted: true, updatedAt: today, version: '2026.2' },
          { id: `c3-${Date.now()}`, type: 'REMINDERS_SMS_EMAIL', label: 'Rappels automatiques RDV & suivis J+15 (SMS / Email)', granted: true, updatedAt: today, version: '2026.2' },
          { id: `c4-${Date.now()}`, type: 'AI_ASSISTED_DRAFTING', label: 'Aide à la rédaction de synthèses (validées par le praticien)', granted: true, updatedAt: today, version: '2026.2' },
        ],
        lastConsultationDate: today,
      };
      setState((prev) => ({
        ...prev,
        patients: [newPatient, ...prev.patients],
      }));
      appendAudit('Création dossier patient + Consentement RGPD', 'CRM Santé', 'RGPD', `${input.firstName} ${input.lastName}`);
      setSelectedPatientId(newId);
      setActivePatientTab('bilan');
      showToast(`Dossier de ${input.firstName} ${input.lastName} créé.`);
    },
    [appendAudit, showToast]
  );

  const addMeasurement = useCallback(
    (patientId: string, entry: Omit<AnthropometricEntry, 'id' | 'bmi'>) => {
      const bmi = Number((entry.weightKg / Math.pow(entry.heightCm / 100, 2)).toFixed(1));
      setState((prev) => ({
        ...prev,
        patients: prev.patients.map((p) => {
          if (p.id !== patientId) return p;
          const nextMeasurements = [...p.measurements, { ...entry, id: `m-${Date.now()}`, bmi }].sort((a, b) =>
            a.date.localeCompare(b.date)
          );
          return { ...p, measurements: nextMeasurements, lastConsultationDate: entry.date, status: 'ACTIVE' };
        }),
      }));
      showToast('Nouvelle mesure anthropométrique enregistrée.');
    },
    [showToast]
  );

  const upsertConsultationNote = useCallback(
    (
      patientId: string,
      noteId: string | null,
      rawNotes: string,
      type: 'Bilan initial' | 'Suivi' | 'Téléconsultation' | 'Suivi sport' = 'Suivi'
    ) => {
      const targetId = noteId || `note-${Date.now()}`;
      const nowIso = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        patients: prev.patients.map((p) => {
          if (p.id !== patientId) return p;
          const exists = p.notes.some((n) => n.id === targetId);
          if (exists) {
            return {
              ...p,
              notes: p.notes.map((n) => (n.id === targetId ? { ...n, rawNotes, updatedAt: nowIso } : n)),
            };
          }
          return {
            ...p,
            notes: [
              {
                id: targetId,
                date: nowIso,
                type,
                rawNotes,
                aiDraftStatus: 'NONE',
                sharedToPortal: false,
                updatedAt: nowIso,
              },
              ...p.notes,
            ],
          };
        }),
      }));
      return targetId;
    },
    []
  );

  const validateAndSaveAiReport = useCallback(
    (patientId: string, noteId: string, structuredReport: string, shareToPortal: boolean) => {
      const nowIso = new Date().toISOString();
      const patient = state.patients.find((p) => p.id === patientId);
      setState((prev) => ({
        ...prev,
        patients: prev.patients.map((p) => {
          if (p.id !== patientId) return p;
          const exists = p.notes.some((n) => n.id === noteId);
          if (exists) {
            return {
              ...p,
              notes: p.notes.map((n) =>
                n.id === noteId
                  ? {
                      ...n,
                      structuredReport,
                      aiDraftStatus: 'VALIDATED',
                      validatedAt: nowIso,
                      sharedToPortal: shareToPortal,
                      updatedAt: nowIso,
                    }
                  : n
              ),
            };
          }
          return {
            ...p,
            notes: [
              {
                id: noteId,
                date: nowIso,
                type: 'Suivi',
                rawNotes: '',
                structuredReport,
                aiDraftStatus: 'VALIDATED',
                validatedAt: nowIso,
                sharedToPortal: shareToPortal,
                updatedAt: nowIso,
              },
              ...p.notes,
            ],
          };
        }),
      }));
      appendAudit(
        'Validation praticien d’un compte rendu assisté IA',
        shareToPortal ? 'Dossier + Portail Patient' : 'Dossier clinique',
        'RGPD',
        patient ? `${patient.firstName} ${patient.lastName}` : undefined
      );
      showToast(
        shareToPortal
          ? 'Compte rendu validé par vos soins et publié sur le portail patient.'
          : 'Compte rendu validé et enregistré au dossier.'
      );
    },
    [state.patients, appendAudit, showToast]
  );

  const togglePatientConsent = useCallback(
    (patientId: string, consentId: string) => {
      const today = new Date().toISOString().slice(0, 10);
      const patient = state.patients.find((p) => p.id === patientId);
      setState((prev) => ({
        ...prev,
        patients: prev.patients.map((p) =>
          p.id !== patientId
            ? p
            : {
                ...p,
                consents: p.consents.map((c) => (c.id === consentId ? { ...c, granted: !c.granted, updatedAt: today } : c)),
              }
        ),
      }));
      appendAudit(
        'Mise à jour consentement RGPD',
        'Registre des consentements',
        'RGPD',
        patient ? `${patient.firstName} ${patient.lastName}` : undefined
      );
      showToast('Statut du consentement RGPD mis à jour et tracé.');
    },
    [state.patients, appendAudit, showToast]
  );

  const exportPatientRgpd = useCallback(
    (patientId: string) => {
      const patient = state.patients.find((p) => p.id === patientId);
      if (!patient) return;
      const payload = {
        exportedAt: new Date().toISOString(),
        rgpdBasis: 'Article 20 RGPD — Droit à la portabilité des données de santé',
        practitioner: {
          name: `${state.practitioner.firstName} ${state.practitioner.lastName}`,
          rpps: state.practitioner.rpps,
          cabinet: state.practitioner.cabinetName,
        },
        patient,
        mealPlans: state.mealPlans.filter((mp) => mp.patientId === patientId),
        invoices: state.invoices.filter((inv) => inv.patientId === patientId),
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dossier-rgpd-${patient.lastName.toLowerCase()}-${patient.firstName.toLowerCase()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      appendAudit('Export portable RGPD (Art. 20)', 'JSON chiffrable', 'RGPD', `${patient.firstName} ${patient.lastName}`);
      showToast(`Export RGPD de ${patient.firstName} ${patient.lastName} téléchargé.`);
    },
    [state, appendAudit, showToast]
  );

  const deletePatientRgpd = useCallback(
    (patientId: string) => {
      const patient = state.patients.find((p) => p.id === patientId);
      if (!patient) return;
      setState((prev) => ({
        ...prev,
        patients: prev.patients.filter((p) => p.id !== patientId),
        appointments: prev.appointments.filter((a) => a.patientId !== patientId),
      }));
      if (selectedPatientId === patientId) setSelectedPatientId(null);
      appendAudit(
        'Suppression / Effacement dossier RGPD (Art. 17)',
        'Effacement demandé (factures légales conservées 10 ans)',
        'RGPD',
        `${patient.firstName} ${patient.lastName}`
      );
      showToast(`Dossier de ${patient.firstName} ${patient.lastName} supprimé conformément au RGPD.`);
    },
    [state.patients, selectedPatientId, appendAudit, showToast]
  );

  const addAppointment = useCallback(
    (apt: Omit<Appointment, 'id'>) => {
      setState((prev) => ({
        ...prev,
        appointments: [...prev.appointments, { ...apt, id: `apt-${Date.now()}` }].sort((a, b) =>
          `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`)
        ),
      }));
      showToast('Rendez-vous ajouté à l’agenda.');
    },
    [showToast]
  );

  const updateAppointmentStatus = useCallback(
    (aptId: string, status: AppointmentStatus) => {
      setState((prev) => ({
        ...prev,
        appointments: prev.appointments.map((a) => (a.id === aptId ? { ...a, status } : a)),
      }));
      const labels: Record<AppointmentStatus, string> = {
        CONFIRMED: 'confirmé',
        COMPLETED: 'terminé',
        CANCELLED: 'annulé',
        NO_SHOW: 'marqué absent',
      };
      showToast(`Rendez-vous ${labels[status]}.`);
    },
    [showToast]
  );

  const sendAppointmentReminder = useCallback(
    (aptId: string) => {
      setState((prev) => ({
        ...prev,
        appointments: prev.appointments.map((a) =>
          a.id === aptId ? { ...a, reminderEmailSent: true, reminderSmsSent: true } : a
        ),
      }));
      showToast('Rappel Email + SMS envoyé au patient.');
    },
    [showToast]
  );

  const duplicatePlan = useCallback(
    (planId: string, targetPatientId?: string) => {
      const source = state.mealPlans.find((p) => p.id === planId);
      const newId = `plan-${Date.now()}`;
      if (!source) return newId;
      const copy: MealPlan = {
        ...source,
        id: newId,
        title: targetPatientId ? `${source.title.replace(/^Modèle — /, '')} (Personnalisé)` : `${source.title} (Copie)`,
        patientId: targetPatientId ?? source.patientId,
        isTemplate: false,
        sharedToPortal: false,
        updatedAt: new Date().toISOString().slice(0, 10),
        slots: source.slots.map((slot) => ({
          ...slot,
          items: slot.items.map((it, idx) => ({ ...it, id: `it-${Date.now()}-${idx}` })),
        })),
      };
      setState((prev) => ({
        ...prev,
        mealPlans: [copy, ...prev.mealPlans],
      }));
      setSelectedPlanId(newId);
      showToast('Plan alimentaire dupliqué dans l’éditeur.');
      return newId;
    },
    [state.mealPlans, showToast]
  );

  const updatePlanFoodGrams = useCallback((planId: string, slotKey: MealSlotKey, itemId: string, grams: number) => {
    const safeGrams = Math.max(0, Math.min(1500, Math.round(grams)));
    setState((prev) => ({
      ...prev,
      mealPlans: prev.mealPlans.map((plan) =>
        plan.id !== planId
          ? plan
          : {
              ...plan,
              updatedAt: new Date().toISOString().slice(0, 10),
              slots: plan.slots.map((slot) =>
                slot.key !== slotKey
                  ? slot
                  : {
                      ...slot,
                      items: slot.items.map((it) => (it.id === itemId ? { ...it, grams: safeGrams } : it)),
                    }
              ),
            }
      ),
    }));
  }, []);

  const addFoodToPlan = useCallback((planId: string, slotKey: MealSlotKey, foodId: string, grams: number) => {
    setState((prev) => ({
      ...prev,
      mealPlans: prev.mealPlans.map((plan) =>
        plan.id !== planId
          ? plan
          : {
              ...plan,
              updatedAt: new Date().toISOString().slice(0, 10),
              slots: plan.slots.map((slot) =>
                slot.key !== slotKey
                  ? slot
                  : {
                      ...slot,
                      items: [...slot.items, { id: `it-${Date.now()}`, foodId, grams }],
                    }
              ),
            }
      ),
    }));
  }, []);

  const removeFoodFromPlan = useCallback((planId: string, slotKey: MealSlotKey, itemId: string) => {
    setState((prev) => ({
      ...prev,
      mealPlans: prev.mealPlans.map((plan) =>
        plan.id !== planId
          ? plan
          : {
              ...plan,
              updatedAt: new Date().toISOString().slice(0, 10),
              slots: plan.slots.map((slot) =>
                slot.key !== slotKey ? slot : { ...slot, items: slot.items.filter((it) => it.id !== itemId) }
              ),
            }
      ),
    }));
  }, []);

  const togglePlanSharePortal = useCallback(
    (planId: string) => {
      setState((prev) => ({
        ...prev,
        mealPlans: prev.mealPlans.map((p) => (p.id === planId ? { ...p, sharedToPortal: !p.sharedToPortal } : p)),
      }));
      showToast('Partage sur le portail patient mis à jour.');
    },
    [showToast]
  );

  const updatePlanMeta = useCallback(
    (planId: string, patch: Partial<Pick<MealPlan, 'title' | 'description' | 'patientId' | 'budget' | 'season'>>) => {
      setState((prev) => ({
        ...prev,
        mealPlans: prev.mealPlans.map((p) => (p.id === planId ? { ...p, ...patch } : p)),
      }));
    },
    []
  );

  const addEducationalSheet = useCallback(
    (sheet: Omit<EducationalSheet, 'id' | 'createdAt'>) => {
      const today = new Date().toISOString().slice(0, 10);
      setState((prev) => ({
        ...prev,
        sheets: [{ ...sheet, id: `sheet-${Date.now()}`, createdAt: today }, ...prev.sheets],
      }));
      appendAudit('Publication fiche pédagogique validée', sheet.title, 'INFO');
      showToast('Fiche pédagogique validée et ajoutée à la bibliothèque.');
    },
    [appendAudit, showToast]
  );

  const createInvoice = useCallback(
    (patientId: string, serviceLabel: string, amountEur: number) => {
      const today = new Date();
      const issuedAt = today.toISOString().slice(0, 10);
      const due = new Date(today.getTime() + 7 * 86400000).toISOString().slice(0, 10);
      const nextNum = 143 + state.invoices.length;
      const invoiceNumber = `FAC-2026-${String(nextNum).padStart(4, '0')}`;
      const inv: Invoice = {
        id: `inv-${Date.now()}`,
        invoiceNumber,
        patientId,
        issuedAt,
        dueAt: due,
        serviceLabel,
        amountEur,
        vatMention: state.practitioner.vatMention,
        status: 'PENDING',
        reminderCount: 0,
      };
      setState((prev) => ({
        ...prev,
        invoices: [inv, ...prev.invoices],
      }));
      appendAudit('Émission note d’honoraires (CGI 261-4-1°)', invoiceNumber, 'INFO');
      showToast(`Note d’honoraires ${invoiceNumber} générée.`);
    },
    [state.invoices.length, state.practitioner.vatMention, appendAudit, showToast]
  );

  const markInvoicePaid = useCallback(
    (invoiceId: string, method: PaymentMethod) => {
      const today = new Date().toISOString().slice(0, 10);
      setState((prev) => ({
        ...prev,
        invoices: prev.invoices.map((inv) =>
          inv.id === invoiceId ? { ...inv, status: 'PAID', paymentMethod: method, paidAt: today } : inv
        ),
      }));
      showToast(`Paiement enregistré (${method}).`);
    },
    [showToast]
  );

  const remindInvoice = useCallback(
    (invoiceId: string) => {
      setState((prev) => ({
        ...prev,
        invoices: prev.invoices.map((inv) =>
          inv.id === invoiceId ? { ...inv, reminderCount: inv.reminderCount + 1 } : inv
        ),
      }));
      showToast('Relance amiable envoyée par email au patient.');
    },
    [showToast]
  );

  const exportInvoicesCsv = useCallback(() => {
    const header = [
      'Numero',
      'Date_Emission',
      'Patient',
      'Prestation',
      'Montant_HT_TTC_EUR',
      'TVA',
      'Statut',
      'Mode_Reglement',
      'Date_Encaissement',
      'Mention_Legale',
    ];
    const rows = state.invoices.map((inv) => {
      const p = state.patients.find((pat) => pat.id === inv.patientId);
      return [
        inv.invoiceNumber,
        inv.issuedAt,
        p ? `${p.firstName} ${p.lastName}` : 'Patient archivé',
        `"${inv.serviceLabel.replace(/"/g, '""')}"`,
        inv.amountEur.toFixed(2),
        '0.00',
        inv.status,
        inv.paymentMethod || '',
        inv.paidAt || '',
        `"${inv.vatMention}"`,
      ].join(';');
    });
    const csv = '\uFEFF' + [header.join(';'), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `livre-recettes-bnc-dietia-2026.csv`;
    a.click();
    URL.revokeObjectURL(url);
    appendAudit('Export comptable BNC (CSV)', 'Livre des recettes', 'INFO');
    showToast('Export comptable CSV (BNC / Micro-BNC) téléchargé.');
  }, [state.invoices, state.patients, appendAudit, showToast]);

  const toggleAutomation = useCallback((ruleId: string) => {
    setState((prev) => ({
      ...prev,
      automations: prev.automations.map((r) => (r.id === ruleId ? { ...r, enabled: !r.enabled } : r)),
    }));
  }, []);

  const triggerAutomationTest = useCallback(
    (ruleId: string) => {
      setState((prev) => ({
        ...prev,
        automations: prev.automations.map((r) =>
          r.id === ruleId ? { ...r, sentCount: r.sentCount + 1, lastRunAt: nowAuditStamp() } : r
        ),
      }));
      showToast('Envoi test déclenché et journalisé.');
    },
    [showToast]
  );

  const addDiaryEntry = useCallback(
    (entry: Omit<PatientDiaryEntry, 'id'>) => {
      setState((prev) => ({
        ...prev,
        diaryEntries: [{ ...entry, id: `diary-${Date.now()}` }, ...prev.diaryEntries],
      }));
      showToast('Repas ajouté au journal alimentaire du portail.');
    },
    [showToast]
  );

  const updateWellness = useCallback((patch: Partial<PatientDailyWellness>) => {
    setState((prev) => ({
      ...prev,
      wellness: { ...prev.wellness, ...patch },
    }));
  }, []);

  const sendMessage = useCallback((patientId: string, sender: 'PRACTITIONER' | 'PATIENT', body: string) => {
    if (!body.trim()) return;
    setState((prev) => ({
      ...prev,
      messages: [
        ...prev.messages,
        {
          id: `msg-${Date.now()}`,
          patientId,
          sender,
          body: body.trim(),
          timestamp: `À l’instant (${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })})`,
          read: sender === 'PRACTITIONER',
        },
      ],
    }));
  }, []);

  const updateMessagingHours = useCallback(
    (start: string, end: string, days: string) => {
      setState((prev) => ({
        ...prev,
        practitioner: {
          ...prev.practitioner,
          messagingHours: {
            ...prev.practitioner.messagingHours,
            start,
            end,
            days,
          },
        },
      }));
      showToast('Horaires de disponibilité messagerie mis à jour.');
    },
    [showToast]
  );

  const verifyTwoFactorCode = useCallback(() => {
    setState((prev) => ({
      ...prev,
      practitioner: {
        ...prev.practitioner,
        totpEnabled: true,
        lastTotpVerifiedAt: new Date().toISOString(),
      },
    }));
    appendAudit('Vérification 2FA TOTP renouvelée', 'Session Praticien HDS', 'SECURITY');
    setTwoFactorModalOpen(false);
    showToast('Authentification forte 2FA vérifiée avec succès.');
  }, [appendAudit, showToast]);

  const resetDemoData = useCallback(() => {
    window.localStorage.removeItem(STORAGE_KEY);
    setState(DEFAULT_STATE);
    setSelectedPatientId(null);
    setSelectedPlanId('plan-camille-sopk');
    showToast('Données de démonstration réinitialisées.');
  }, [showToast]);

  return (
    <DietiaContext.Provider
      value={{
        ...state,
        activeSection,
        setActiveSection,
        selectedPatientId,
        activePatientTab,
        setActivePatientTab,
        openPatient,
        closePatient,
        darkMode,
        toggleDarkMode,
        commandPaletteOpen,
        setCommandPaletteOpen,
        copilotOpen,
        copilotMode,
        openCopilot,
        closeCopilot,
        copilotPatientId,
        setCopilotPatientId,
        twoFactorModalOpen,
        setTwoFactorModalOpen,
        saveStatus,
        lastSavedAt,
        toastMessage,
        showToast,
        toggleTask,
        addPatient,
        addMeasurement,
        upsertConsultationNote,
        validateAndSaveAiReport,
        togglePatientConsent,
        exportPatientRgpd,
        deletePatientRgpd,
        addAppointment,
        updateAppointmentStatus,
        sendAppointmentReminder,
        selectedPlanId,
        setSelectedPlanId,
        duplicatePlan,
        updatePlanFoodGrams,
        addFoodToPlan,
        removeFoodFromPlan,
        togglePlanSharePortal,
        updatePlanMeta,
        addEducationalSheet,
        createInvoice,
        markInvoicePaid,
        remindInvoice,
        exportInvoicesCsv,
        toggleAutomation,
        triggerAutomationTest,
        addDiaryEntry,
        updateWellness,
        sendMessage,
        updateMessagingHours,
        verifyTwoFactorCode,
        resetDemoData,
      }}
    >
      {children}
    </DietiaContext.Provider>
  );
}

export function useDietia() {
  const ctx = useContext(DietiaContext);
  if (!ctx) throw new Error('useDietia must be used within DietiaProvider');
  return ctx;
}
