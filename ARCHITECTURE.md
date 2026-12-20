# Diétia — Architecture Logicielle & Produit (Web App 5.0)

Application SaaS e-santé conçue pour les **diététiciens-nutritionnistes en libéral en France** (cabinet physique, téléconsultation ou exercice mixte), avec **Portail Patient** sécurisé et **Copilote IA à validation praticien obligatoire**.

---

## 1. Arborescence des écrans

```text
/ (Espace Praticien — Shell persistent avec barre latérale, raccourcis clavier, Cmd+K et Copilote IA)
├── / (Ma journée — Tableau de bord)
│   ├── Rendez-vous du jour (présentiel / visio, accès direct dossier & démarrage consultation)
│   ├── Tâches prioritaires (bilans à envoyer, factures impayées, messages patients)
│   ├── Alertes de suivi (patients inactifs > 30 jours, rappels automatisés)
│   └── Indicateurs rapides du mois (consultations, CA encaissé sans TVA, taux de présence)
│
├── /patients (CRM Santé — Liste des patients)
│   ├── Recherche instantanée, filtres par statut (Actif, À relancer >30j, Nouveau, Archivé), motif, téléconsultation
│   ├── Création rapide de patient avec consentement RGPD
│   └── /patients/[id] (Fiche Patient complète — 0 clic superflu)
│       ├── En-tête clinique (état civil, allergènes critiques en alerte, dernier poids/IMC, bouton Copilote IA & Nouvelle note)
│       ├── Onglet 1 : Bilan & Antécédents (état civil, pathologies, bilans biologiques, allergies/intolérances, objectifs SMART)
│       ├── Onglet 2 : Suivi & Mesures (graphiques interactifs Poids / IMC / Masse grasse & maigre / Tour de taille + journal de consultation local-first à sauvegarde automatique instantanée)
│       ├── Onglet 3 : Plans & Conseils (plans assignés, journées types, fiches pédagogiques envoyées, accès éditeur Ciqual)
│       └── Onglet 4 : Facturation (notes d'honoraires exonérées de TVA — Art. 261-4-1° CGI, statuts de paiement, relances, export PDF/CSV)
│
├── /agenda (Agenda & Prise de rendez-vous)
│   ├── Vue semaine / jour (créneaux présentiel & visio, code couleur par type : Bilan initial, Suivi, Couple/Famille)
│   ├── Gestion des absences (no-show), annulations et rappels automatiques (Email / SMS J-2 & H-2)
│   └── Création / modification rapide de créneau
│
├── /plans (Bibliothèque & Éditeur de Plans Alimentaires — Base Ciqual)
│   ├── Bibliothèque de modèles (journées types, menus hebdomadaires, recettes, fiches conseils) avec duplication 1-clic
│   ├── Éditeur de plan alimentaire interactif :
│   │   ├── Recherche Ciqual intégrée (kcal, protéines, glucides, lipides, fibres, fer, calcium, vit. D, oméga-3)
│   │   ├── Ajustement instantané des portions (grammes / unités) avec recalcul temps réel vs objectifs patient
│   │   └── Prévisualisation & Export PDF imprimable brandé au logo, RPPS/ADELI et coordonnées du praticien
│
├── /facturation (Facturation & Comptabilité BNC / Micro-entreprise)
│   ├── Registre des notes d'honoraires conformes (mention légale Art. 261-4-1° du CGI, sans TVA)
│   ├── Suivi des paiements (CB, virement, espèces, chèque, mutuelle), relances impayés
│   └── Export comptable CSV (livre des recettes BNC / micro-BNC) & impression PDF
│
├── /automatisations (Automatisations & Suivi inter-consultations)
│   ├── Scénarios programmables : Questionnaire pré-consultation (J-3), Bilan intermédiaire (J+15), Enquête de satisfaction (M+2), Alerte inactivité (>30j)
│   └── Journal des envois automatiques et taux de réponse
│
├── /portail-patient (Aperçu interactif mobile-first du Portail Patient)
│   ├── Mes menus du jour & Liste de courses générée automatiquement
│   ├── Fiches conseils personnalisées & Journal alimentaire (texte + photo)
│   ├── Suivi quotidien Hydratation (ml) & Sommeil (heures / qualité)
│   └── Messagerie asynchrone sécurisée avec affichage des horaires de disponibilité du praticien
│
└── /conformite (Conformité RGPD, Hébergement HDS & Sécurité 2FA)
    ├── État de conformité HDS / RGPD, gestion de l'authentification forte (2FA TOTP praticien)
    ├── Registre des consentements patients & traçabilité des accès (audit log immuable)
    └── Export portable (JSON/PDF) et droit à l'effacement / anonymisation à la demande

Panneaux transversaux globaux :
- Barre de commande rapide (Cmd+K / Ctrl+K) : saut instantané vers un patient, une vue ou une action rapide
- Panneau latéral Copilote IA (v5.0) : Synthèse de consultation (notes brutes / dictée vocale), Adaptation de menu, Rédaction de fiche pédagogique — avec garde-fou strict de validation praticien obligatoire
```

---

## 2. Flux utilisateur principal (Parcours Consultation)

```mermaid
flowchart LR
    A["Authentification Praticien (SSO + 2FA TOTP)"] --> B["Tableau de bord Ma journée"]
    B -->|"1 clic sur RDV ou Cmd+K"| C["Fiche Patient (Bilan & Courbes)"]
    C --> D["Prise de notes temps réel (auto-save local-first)"]
    D -->|"Bouton Copilote IA"| E["Brouillon CR structuré / Fiche conseil"]
    E -->|"Validation explicite praticien"| F["Publication Dossier + Portail Patient"]
    C --> G["Éditeur Plan Ciqual (Ajustement portions)"]
    G -->|"Export PDF brandé + Partage"| F
    F --> H["Note d'honoraires (Art. 261-4-1° CGI)"]
    H --> I["Automatisations J+15 & Journal Patient"]
```

---

## 3. Architecture Technique & Sécurité e-Santé (Production HDS)

- **Frontend** : Next.js (App Router, TypeScript strict), Tailwind CSS, Recharts, Lucide Icons, architecture **local-first** (persistance locale immédiate + synchronisation API temps réel avec gestion hors-ligne et indicateur de sauvegarde instantanée).
- **Base de données** : PostgreSQL 16 (voir [`database/schema.sql`](./database/schema.sql)) avec Row-Level Security (RLS) stricte par `practitioner_id`, chiffrement au repos (AES-256) et en transit (TLS 1.3), hébergement certifié **HDS** en production (ex. SecNumCloud / hébergeur HDS agréé en France).
- **Authentification** : Session sécurisée + **2FA obligatoire (TOTP / WebAuthn)** pour le praticien ; lien magique / OTP à durée limitée pour le portail patient.
- **Traçabilité & RGPD** : Table `audit_logs` en écriture seule (append-only) enregistrant chaque consultation, export ou suppression de dossier médical ; gestion explicite des consentements versionnés.
- **Garde-fou IA (v5.0)** : Toutes les générations IA transitent par un statut `draft` non visible du patient et portent un bandeau de responsabilité clinique ; la publication requiert une action explicite de relecture et validation par le diététicien.
