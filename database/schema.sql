-- ============================================================================
-- DIÉTIA (Web App 5.0) — Modèle Relationnel PostgreSQL 16 (Production HDS)
-- Conformité : RGPD, Hébergement de Données de Santé (HDS), CGI Art. 261-4-1°
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. PRATICIENS & CONFIGURATION CABINET (2FA obligatoire)
-- ----------------------------------------------------------------------------
CREATE TABLE practitioners (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email             TEXT NOT NULL UNIQUE,
  first_name        TEXT NOT NULL,
  last_name         TEXT NOT NULL,
  rpps_number       TEXT UNIQUE,                 -- Répertoire Partagé des Professionnels de Santé
  adeli_number      TEXT UNIQUE,                 -- Numéro ADELI (historique)
  siret             TEXT,
  cabinet_name      TEXT NOT NULL,
  cabinet_address   TEXT,
  phone             TEXT,
  logo_url          TEXT,
  tax_regime        TEXT NOT NULL DEFAULT 'BNC' CHECK (tax_regime IN ('MICRO_BNC', 'BNC')),
  vat_exempt_notice TEXT NOT NULL DEFAULT 'TVA non applicable, art. 261-4-1° du CGI (actes de soins dispensés par un professionnel de santé)',
  totp_enabled      BOOLEAN NOT NULL DEFAULT TRUE,
  totp_verified_at  TIMESTAMPTZ,
  messaging_hours   JSONB NOT NULL DEFAULT '{"days":[1,2,3,4,5],"start":"09:00","end":"18:30","awayMessage":"Je réponds aux messages du lundi au vendredi entre 9h et 18h30."}'::jsonb,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 2. PATIENTS (CRM SANTÉ) & CONSENTEMENTS RGPD
-- ----------------------------------------------------------------------------
CREATE TABLE patients (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  practitioner_id       UUID NOT NULL REFERENCES practitioners(id) ON DELETE CASCADE,
  first_name            TEXT NOT NULL,
  last_name             TEXT NOT NULL,
  birth_date            DATE NOT NULL,
  sex                   TEXT CHECK (sex IN ('F', 'M', 'OTHER')),
  email                 TEXT,
  phone                 TEXT,
  status                TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('NEW', 'ACTIVE', 'INACTIVE_ALERT', 'ARCHIVED')),
  consultation_mode     TEXT NOT NULL DEFAULT 'MIXED' CHECK (consultation_mode IN ('IN_PERSON', 'VIDEO', 'MIXED')),
  primary_goal          TEXT NOT NULL,
  medical_history       TEXT DEFAULT '',
  allergies             TEXT[] NOT NULL DEFAULT '{}',
  intolerances          TEXT[] NOT NULL DEFAULT '{}',
  dietary_preferences   TEXT[] NOT NULL DEFAULT '{}',
  bio_labs_summary      JSONB NOT NULL DEFAULT '[]'::jsonb, -- [{label, value, unit, date, refRange, status}]
  target_kcal           INTEGER DEFAULT 2000,
  target_protein_g      INTEGER DEFAULT 95,
  target_carbs_g        INTEGER DEFAULT 230,
  target_fat_g          INTEGER DEFAULT 70,
  target_fiber_g        INTEGER DEFAULT 30,
  portal_access_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  last_consultation_at  TIMESTAMPTZ,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_patients_practitioner ON patients (practitioner_id);
CREATE INDEX idx_patients_last_consult ON patients (practitioner_id, last_consultation_at);

CREATE TABLE patient_consents (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id      UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  practitioner_id UUID NOT NULL REFERENCES practitioners(id) ON DELETE CASCADE,
  consent_type    TEXT NOT NULL CHECK (consent_type IN ('HEALTH_DATA_HDS', 'TELECONSULTATION', 'REMINDERS_SMS_EMAIL', 'AI_ASSISTED_DRAFTING')),
  policy_version  TEXT NOT NULL DEFAULT '2026.1',
  granted         BOOLEAN NOT NULL,
  granted_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  revoked_at      TIMESTAMPTZ,
  proof_metadata  JSONB NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX idx_consents_patient ON patient_consents (patient_id);

-- ----------------------------------------------------------------------------
-- 3. MESURES ANTHROPOMÉTRIQUES & NOTES DE CONSULTATION (LOCAL-FIRST SYNC)
-- ----------------------------------------------------------------------------
CREATE TABLE anthropometric_measurements (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id       UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  practitioner_id  UUID NOT NULL REFERENCES practitioners(id) ON DELETE CASCADE,
  measured_at      DATE NOT NULL,
  weight_kg        NUMERIC(5,2) NOT NULL,
  height_cm        NUMERIC(5,1) NOT NULL,
  bmi              NUMERIC(4,1) GENERATED ALWAYS AS (ROUND((weight_kg / POWER(height_cm / 100.0, 2))::numeric, 1)) STORED,
  fat_mass_pct     NUMERIC(4,1),
  lean_mass_kg     NUMERIC(5,2),
  waist_cm         NUMERIC(5,1),
  visceral_fat_idx NUMERIC(4,1),
  notes            TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_measurements_patient_date ON anthropometric_measurements (patient_id, measured_at DESC);

CREATE TABLE consultation_notes (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id        UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  practitioner_id   UUID NOT NULL REFERENCES practitioners(id) ON DELETE CASCADE,
  consultation_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  consultation_type TEXT NOT NULL CHECK (consultation_type IN ('BILAN_INITIAL', 'SUIVI', 'TELECONSULTATION', 'ATELIER')),
  raw_notes         TEXT NOT NULL DEFAULT '',
  structured_report TEXT,
  ai_draft_status   TEXT NOT NULL DEFAULT 'NONE' CHECK (ai_draft_status IN ('NONE', 'DRAFT', 'VALIDATED_BY_PRACTITIONER')),
  validated_at      TIMESTAMPTZ,
  shared_to_portal  BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_notes_patient ON consultation_notes (patient_id, consultation_date DESC);

-- ----------------------------------------------------------------------------
-- 4. AGENDA & RENDEZ-VOUS
-- ----------------------------------------------------------------------------
CREATE TABLE appointments (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  practitioner_id    UUID NOT NULL REFERENCES practitioners(id) ON DELETE CASCADE,
  patient_id         UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  starts_at          TIMESTAMPTZ NOT NULL,
  ends_at            TIMESTAMPTZ NOT NULL,
  channel            TEXT NOT NULL CHECK (channel IN ('IN_PERSON', 'VIDEO')),
  consultation_type  TEXT NOT NULL CHECK (consultation_type IN ('BILAN_INITIAL', 'SUIVI', 'COUPLE', 'SUIVI_SPORT')),
  status             TEXT NOT NULL DEFAULT 'CONFIRMED' CHECK (status IN ('CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW')),
  video_link         TEXT,
  reminder_email_sent BOOLEAN NOT NULL DEFAULT FALSE,
  reminder_sms_sent   BOOLEAN NOT NULL DEFAULT FALSE,
  notes              TEXT,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_appointments_practitioner_time ON appointments (practitioner_id, starts_at);

-- ----------------------------------------------------------------------------
-- 5. BASE ALIMENTAIRE CIQUAL, PLANS ALIMENTAIRES & FICHES CONSEILS
-- ----------------------------------------------------------------------------
CREATE TABLE ciqual_foods (
  id             TEXT PRIMARY KEY,              -- Code Ciqual ANSES (ex: "25000")
  name_fr        TEXT NOT NULL,
  category       TEXT NOT NULL,
  kcal_100g      NUMERIC(6,1) NOT NULL,
  protein_100g   NUMERIC(5,1) NOT NULL,
  carbs_100g     NUMERIC(5,1) NOT NULL,
  fat_100g       NUMERIC(5,1) NOT NULL,
  fiber_100g     NUMERIC(5,1) NOT NULL DEFAULT 0,
  iron_mg_100g   NUMERIC(5,2) NOT NULL DEFAULT 0,
  calcium_mg_100g NUMERIC(6,1) NOT NULL DEFAULT 0,
  vit_d_ug_100g  NUMERIC(5,2) NOT NULL DEFAULT 0,
  omega3_g_100g  NUMERIC(5,2) NOT NULL DEFAULT 0,
  default_portion_g INTEGER NOT NULL DEFAULT 100,
  portion_label  TEXT DEFAULT '100 g',
  tags           TEXT[] NOT NULL DEFAULT '{}'   -- ex: {'sans_gluten', 'vegetarien', 'ig_bas', 'saison_hiver'}
);
CREATE INDEX idx_ciqual_name ON ciqual_foods USING GIN (to_tsvector('french', name_fr));

CREATE TABLE meal_plans (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  practitioner_id UUID NOT NULL REFERENCES practitioners(id) ON DELETE CASCADE,
  patient_id      UUID REFERENCES patients(id) ON DELETE SET NULL, -- NULL si modèle bibliothèque
  is_template     BOOLEAN NOT NULL DEFAULT FALSE,
  title           TEXT NOT NULL,
  description     TEXT DEFAULT '',
  pathology_tags  TEXT[] NOT NULL DEFAULT '{}',
  season_tag      TEXT DEFAULT 'Toutes saisons',
  budget_level    TEXT DEFAULT 'Modéré' CHECK (budget_level IN ('Économique', 'Modéré', 'Confort')),
  meals_json      JSONB NOT NULL DEFAULT '[]'::jsonb, -- [{slot, items:[{ciqualId, grams}]}]
  shopping_list   JSONB NOT NULL DEFAULT '[]'::jsonb,
  shared_to_portal BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_meal_plans_practitioner ON meal_plans (practitioner_id, is_template);

CREATE TABLE educational_sheets (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  practitioner_id UUID NOT NULL REFERENCES practitioners(id) ON DELETE CASCADE,
  patient_id      UUID REFERENCES patients(id) ON DELETE SET NULL,
  title           TEXT NOT NULL,
  category        TEXT NOT NULL,
  content_md      TEXT NOT NULL,
  ai_assisted     BOOLEAN NOT NULL DEFAULT FALSE,
  validated_by_practitioner BOOLEAN NOT NULL DEFAULT TRUE,
  shared_to_portal BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 6. FACTURATION CONFORME FRANCE (NOTES D'HONORAIRES SANS TVA — CGI 261-4-1°)
-- ----------------------------------------------------------------------------
CREATE TABLE invoices (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  practitioner_id   UUID NOT NULL REFERENCES practitioners(id) ON DELETE CASCADE,
  patient_id        UUID NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
  invoice_number    TEXT NOT NULL UNIQUE,       -- Format séquentiel obligatoire: FAC-2026-0142
  issued_at         DATE NOT NULL DEFAULT CURRENT_DATE,
  due_at            DATE NOT NULL,
  service_label     TEXT NOT NULL,
  amount_eur        NUMERIC(8,2) NOT NULL CHECK (amount_eur >= 0),
  vat_rate          NUMERIC(4,2) NOT NULL DEFAULT 0.00,
  vat_mention       TEXT NOT NULL DEFAULT 'TVA non applicable, art. 261-4-1° du CGI',
  payment_status    TEXT NOT NULL DEFAULT 'PENDING' CHECK (payment_status IN ('PAID', 'PENDING', 'OVERDUE', 'CANCELLED')),
  payment_method    TEXT CHECK (payment_method IN ('CB', 'VIREMENT', 'ESPECES', 'CHEQUE')),
  paid_at           TIMESTAMPTZ,
  reminder_count    INTEGER NOT NULL DEFAULT 0,
  last_reminder_at  TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_invoices_practitioner_date ON invoices (practitioner_id, issued_at DESC);

-- ----------------------------------------------------------------------------
-- 7. PORTAIL PATIENT : JOURNAL ALIMENTAIRE, HYDRATATION/SOMMEIL & MESSAGERIE
-- ----------------------------------------------------------------------------
CREATE TABLE patient_diary_entries (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id      UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  logged_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  meal_slot       TEXT NOT NULL CHECK (meal_slot IN ('PETIT_DEJEUNER', 'DEJEUNER', 'COLLATION', 'DINER')),
  description     TEXT NOT NULL,
  photo_url       TEXT,
  satiety_score   SMALLINT CHECK (satiety_score BETWEEN 1 AND 5),
  mood_tag        TEXT
);

CREATE TABLE patient_daily_trackers (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id      UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  tracked_date    DATE NOT NULL,
  hydration_ml    INTEGER NOT NULL DEFAULT 0,
  sleep_hours     NUMERIC(3,1),
  sleep_quality   SMALLINT CHECK (sleep_quality BETWEEN 1 AND 5),
  UNIQUE (patient_id, tracked_date)
);

CREATE TABLE secure_messages (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  practitioner_id UUID NOT NULL REFERENCES practitioners(id) ON DELETE CASCADE,
  patient_id      UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  sender_role     TEXT NOT NULL CHECK (sender_role IN ('PRACTITIONER', 'PATIENT')),
  body            TEXT NOT NULL,
  read_at         TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_messages_thread ON secure_messages (practitioner_id, patient_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 8. AUTOMATISATIONS & JOURNAL D'AUDIT HDS/RGPD (APPEND-ONLY)
-- ----------------------------------------------------------------------------
CREATE TABLE automation_rules (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  practitioner_id UUID NOT NULL REFERENCES practitioners(id) ON DELETE CASCADE,
  trigger_type    TEXT NOT NULL CHECK (trigger_type IN ('PRE_CONSULTATION_J_MINUS_3', 'CHECKIN_J_PLUS_15', 'SATISFACTION_SURVEY', 'INACTIVITY_30_DAYS', 'UNPAID_INVOICE_REMINDER')),
  enabled         BOOLEAN NOT NULL DEFAULT TRUE,
  channel         TEXT NOT NULL CHECK (channel IN ('EMAIL', 'SMS', 'PORTAL', 'EMAIL_AND_PORTAL')),
  template_subject TEXT NOT NULL,
  template_body   TEXT NOT NULL,
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE audit_logs (
  id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  practitioner_id UUID NOT NULL REFERENCES practitioners(id) ON DELETE RESTRICT,
  patient_id      UUID REFERENCES patients(id) ON DELETE SET NULL,
  actor_email     TEXT NOT NULL,
  action          TEXT NOT NULL, -- ex: 'PATIENT_VIEW', 'NOTE_AUTOSAVE', 'AI_DRAFT_VALIDATED', 'RGPD_EXPORT', 'RGPD_DELETE'
  resource_type   TEXT NOT NULL,
  resource_id     TEXT,
  ip_hash         TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_audit_logs_practitioner ON audit_logs (practitioner_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 9. SÉCURITÉ : ROW-LEVEL SECURITY (RLS) PAR PRATICIEN
-- ----------------------------------------------------------------------------
ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE anthropometric_measurements ENABLE ROW LEVEL SECURITY;
ALTER TABLE consultation_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE secure_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Exemple de politique d'isolation stricte par praticien authentifié (session app.practitioner_id)
CREATE POLICY patients_isolation ON patients
  USING (practitioner_id = current_setting('app.practitioner_id', true)::uuid);
CREATE POLICY invoices_isolation ON invoices
  USING (practitioner_id = current_setting('app.practitioner_id', true)::uuid);
CREATE POLICY audit_logs_isolation ON audit_logs
  FOR SELECT USING (practitioner_id = current_setting('app.practitioner_id', true)::uuid);
