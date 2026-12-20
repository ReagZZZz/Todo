'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  FileText,
  Mic,
  MicOff,
  ShieldAlert,
  Sparkles,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { CopilotMode, useDietia } from '@/context/DietiaContext';

export function AiCopilotDrawer() {
  const {
    copilotOpen,
    closeCopilot,
    copilotMode,
    openCopilot,
    copilotPatientId,
    setCopilotPatientId,
    patients,
    validateAndSaveAiReport,
    addEducationalSheet,
  } = useDietia();

  const patient = patients.find((p) => p.id === copilotPatientId) || patients[0];
  const latestNote = patient?.notes[0];

  const [rawInput, setRawInput] = useState('');
  const [dictating, setDictating] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [draftText, setDraftText] = useState('');
  const [practitionerConfirmed, setPractitionerConfirmed] = useState(false);
  const [shareToPortal, setShareToPortal] = useState(true);

  // Menu adaptation constraints
  const [budgetConstraint, setBudgetConstraint] = useState('Économique');
  const [seasonConstraint, setSeasonConstraint] = useState('Hiver (décembre)');
  const [cultureConstraint, setCultureConstraint] = useState('Méditerranéen / Cuisine maison rapide');

  // Sheet theme
  const [sheetTopic, setSheetTopic] = useState('Comprendre l’index glycémique sans compter les calories');

  useEffect(() => {
    if (copilotOpen && patient) {
      setRawInput(latestNote?.rawNotes || '');
      setDraftText('');
      setPractitionerConfirmed(false);
    }
  }, [copilotOpen, patient?.id, copilotMode, latestNote?.rawNotes]);

  if (!copilotOpen || !patient) return null;

  const latestMeasure = patient.measurements[patient.measurements.length - 1];
  const firstMeasure = patient.measurements[0];
  const weightDelta =
    latestMeasure && firstMeasure ? Number((latestMeasure.weightKg - firstMeasure.weightKg).toFixed(1)) : 0;

  const simulateDictation = () => {
    if (dictating) {
      setDictating(false);
      return;
    }
    setDictating(true);
    setTimeout(() => {
      const sample = `\n[Dictée vocale] Bonne adhésion au petit-déjeuner structuré, énergie plus stable en journée. Hydratation autour de 1,6 L/j. Souhaite des idées de dîners rapides (15 min) pour la semaine prochaine, en respectant les évictions habituelles.`;
      setRawInput((prev) => (prev + sample).trim());
      setDictating(false);
    }, 900);
  };

  const handleGenerate = () => {
    setGenerating(true);
    setPractitionerConfirmed(false);

    setTimeout(() => {
      const allergyNote =
        patient.allergies.length > 0
          ? `Évictions strictes vérifiées : ${patient.allergies.join(', ')}.`
          : 'Aucune allergie majeure déclarée au dossier.';
      const intolNote =
        patient.intolerances.length > 0 ? `Intolérances prises en compte : ${patient.intolerances.join(', ')}.` : '';

      if (copilotMode === 'synthesis') {
        const abnormalLabs = patient.bioLabs.filter((b) => b.status !== 'NORMAL');
        const bioLine =
          abnormalLabs.length > 0
            ? abnormalLabs.map((b) => `${b.label} (${b.value} ${b.unit})`).join(', ')
            : 'Bilans récents dans les normes de référence';

        setDraftText(
          `## Compte rendu de consultation — ${patient.firstName} ${patient.lastName}\n` +
            `Date : 20/12/2026 · Objectif : ${patient.primaryGoal}\n\n` +
            `### 1. Évolution anthropométrique & biologique\n` +
            `- Poids actuel : ${latestMeasure ? `${latestMeasure.weightKg} kg (IMC ${latestMeasure.bmi})` : 'Non renseigné'} — Évolution depuis le début du suivi : ${weightDelta > 0 ? '+' : ''}${weightDelta} kg.\n` +
            `- Points d’attention biologiques : ${bioLine}.\n` +
            `- Vigilances alimentaires : ${allergyNote} ${intolNote}\n\n` +
            `### 2. Points clés de l’échange\n` +
            `- ${rawInput.trim() || 'Poursuite du rééquilibrage alimentaire à un rythme confortable et durable.'}\n\n` +
            `### 3. Plan d’action jusqu’au prochain rendez-vous\n` +
            `- Maintenir une source de protéines dès le petit-déjeuner et viser ${patient.targets.fiberG} g de fibres/jour.\n` +
            `- Conserver une hydratation régulière (1,5 à 2 L/j) et partager 2 à 3 repas sur le journal du portail patient.\n` +
            `- Bilan intermédiaire automatique programmé à J+15.`
        );
      } else if (copilotMode === 'menu') {
        setDraftText(
          `## Propositions d’adaptations de menu — ${patient.firstName} ${patient.lastName}\n` +
            `Contraintes : ${budgetConstraint} · ${seasonConstraint} · ${cultureConstraint}\n` +
            `Sécurité allergènes : ${allergyNote} ${intolNote}\n\n` +
            `### Substitutions adaptées (à valider avant intégration Ciqual)\n` +
            `1. **Protéine économique riche en oméga-3** : remplacer le pavé de saumon par du **filet de maquereau au naturel (120 g)** ou des **sardines** (coût divisé par 2, apport vitamine D & oméga-3 équivalent).\n` +
            `2. **Féculent d’hiver à IG bas** : alterner le quinoa avec des **lentilles vertes du Puy (150 g cuites)** ou de la **patate douce rôtie (180 g)** — excellente satiété et budget maîtrisé.\n` +
            `3. **Légumes de saison (décembre)** : privilégier **courge butternut rôtie, carottes râpées au citron, épinards tombés et mâche** (riches en fibres prébiotiques).\n` +
            `4. **Collation sécurisée** : pomme de saison + **graines de courge (15 g)** (alternative sûre sans fruit à coque).`
        );
      } else {
        setDraftText(
          `## Fiche pédagogique : ${sheetTopic}\n` +
            `Destinée à : ${patient.firstName} ${patient.lastName} · Rédigée dans un ton bienveillant et pratique\n\n` +
            `### L’essentiel à retenir\n` +
            `- L’objectif n’est jamais la perfection ni la privation : de petits repères simples dans l’ordre et la composition de l’assiette suffisent à stabiliser votre énergie toute la journée.\n` +
            `- Les fibres des légumes et des céréales complètes agissent comme un « coussin » naturel qui adoucit la digestion.\n\n` +
            `### 3 réflexes simples au quotidien\n` +
            `- Commencez le repas par une portion de crudités ou légumes de saison (même un petit bol de carottes râpées ou de mâche).\n` +
            `- Associez toujours un féculent complet ou une légumineuse avec une protéine et une cuillère d’huile vierge (olive ou colza).\n` +
            `- Prenez le temps de mastiquer et d’observer votre niveau de satiété à mi-repas (sans culpabilité).`
        );
      }
      setGenerating(false);
    }, 500);
  };

  const handleValidateAndPublish = () => {
    if (!practitionerConfirmed || !draftText.trim()) return;
    if (copilotMode === 'synthesis') {
      validateAndSaveAiReport(patient.id, latestNote?.id || `note-${Date.now()}`, draftText, shareToPortal);
      closeCopilot();
    } else if (copilotMode === 'sheet') {
      addEducationalSheet({
        title: sheetTopic,
        category: 'Pédagogie nutritionnelle',
        patientId: patient.id,
        summary: `Fiche personnalisée pour ${patient.firstName} ${patient.lastName}, relue et validée en consultation.`,
        sections: [
          {
            heading: 'Repères pratiques validés',
            bullets: draftText
              .split('\n')
              .filter((l) => l.trim().startsWith('- '))
              .map((l) => l.replace(/^- /, '').trim()),
          },
        ],
        aiAssisted: true,
        validatedByPractitioner: true,
        sharedToPortal: shareToPortal,
      });
      closeCopilot();
    } else {
      validateAndSaveAiReport(patient.id, latestNote?.id || `note-${Date.now()}`, draftText, false);
      closeCopilot();
    }
  };

  const modeTabs: { id: CopilotMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'synthesis', label: 'Compte rendu', icon: FileText },
    { id: 'menu', label: 'Adapter menu', icon: UtensilsCrossed },
    { id: 'sheet', label: 'Fiche patient', icon: BookOpen },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs no-print"
      onClick={closeCopilot}
      role="dialog"
      aria-modal="true"
      aria-label="Copilote IA clinique"
    >
      <div
        className="w-full max-w-xl bg-white dark:bg-[#131E1B] h-full shadow-2xl border-l border-[#E5E0D5] dark:border-[#283B36] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#EFEBE1] dark:border-[#243631] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-sage-600 text-white flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base font-semibold">Copilote IA d’assistance clinique</h2>
              <p className="text-xs text-[#6B7C75] dark:text-[#9FB2AA]">Brouillons supervisés · Zéro décision autonome</p>
            </div>
          </div>
          <button
            onClick={closeCopilot}
            className="p-2 rounded-xl hover:bg-sand-100 dark:hover:bg-[#1D2C28]"
            aria-label="Fermer le copilote"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Strict Guardrail Banner */}
        <div className="mx-6 mt-4 p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-amber-700 dark:text-amber-300 flex-shrink-0 mt-0.5" />
          <span>
            <strong>Garde-fou strict :</strong> l’IA propose uniquement des brouillons rédactionnels. Votre relecture et votre validation explicite sont obligatoires avant tout enregistrement ou partage patient.
          </span>
        </div>

        {/* Patient Selector + Mode Tabs */}
        <div className="px-6 pt-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="copilot-patient" className="text-xs font-medium text-[#6B7C75]">
              Contexte dossier :
            </label>
            <select
              id="copilot-patient"
              value={patient.id}
              onChange={(e) => setCopilotPatientId(e.target.value)}
              className="clinical-input !py-1.5 text-xs flex-1"
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.firstName} {p.lastName} — {p.primaryGoal}
                </option>
              ))}
            </select>
          </div>

          {patient.allergies.length > 0 && (
            <div className="text-[11px] flex items-center gap-1.5 text-red-700 dark:text-red-300 font-medium">
              <AlertTriangle className="w-3.5 h-3.5" />
              Allergies automatiquement injectées dans le contexte : {patient.allergies.join(', ')}
            </div>
          )}

          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-sand-100 dark:bg-[#1B2A26]">
            {modeTabs.map((t) => {
              const Icon = t.icon;
              const active = copilotMode === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => openCopilot(t.id, patient.id)}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-all ${
                    active
                      ? 'bg-white dark:bg-[#131E1B] text-sage-800 dark:text-sage-100 shadow-xs'
                      : 'text-[#6B7C75] hover:text-[#182621]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {copilotMode === 'synthesis' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold">Notes brutes ou dictée vocale</label>
                <button
                  type="button"
                  onClick={simulateDictation}
                  className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg border ${
                    dictating
                      ? 'bg-red-50 text-red-700 border-red-200 animate-pulse'
                      : 'bg-white dark:bg-[#1B2A26] border-[#E5E0D5] dark:border-[#283B36]'
                  }`}
                >
                  {dictating ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5 text-terracotta-500" />}
                  {dictating ? 'Écoute en cours...' : 'Dictée vocale'}
                </button>
              </div>
              <textarea
                rows={5}
                value={rawInput}
                onChange={(e) => setRawInput(e.target.value)}
                placeholder="Collez ou dictez vos notes de consultation en vrac..."
                className="clinical-input text-xs leading-relaxed"
              />
            </div>
          )}

          {copilotMode === 'menu' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium mb-1">Contrainte budgétaire</label>
                <select value={budgetConstraint} onChange={(e) => setBudgetConstraint(e.target.value)} className="clinical-input text-xs">
                  <option value="Économique">Budget économique / étudiant</option>
                  <option value="Modéré">Budget modéré</option>
                  <option value="Confort">Budget confort / bio local</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Saisonnalité</label>
                <select value={seasonConstraint} onChange={(e) => setSeasonConstraint(e.target.value)} className="clinical-input text-xs">
                  <option value="Hiver (décembre)">Hiver (décembre — courges, choux, agrumes, kiwis)</option>
                  <option value="Printemps">Printemps (asperges, épinards, fraises)</option>
                  <option value="Été">Été (tomates, courgettes, fruits rouges)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Préférences culturelles & rythme</label>
                <input
                  value={cultureConstraint}
                  onChange={(e) => setCultureConstraint(e.target.value)}
                  className="clinical-input text-xs"
                />
              </div>
            </div>
          )}

          {copilotMode === 'sheet' && (
            <div>
              <label className="block text-xs font-medium mb-1">Thème de la fiche pédagogique vulgarisée</label>
              <input
                value={sheetTopic}
                onChange={(e) => setSheetTopic(e.target.value)}
                className="clinical-input text-xs"
                placeholder="Ex: Lire les étiquettes nutritionnelles facilement"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {[
                  'Comprendre l’index glycémique sans compter les calories',
                  'Gérer les repas au restaurant sereinement',
                  'Hydratation et récupération sportive',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setSheetTopic(preset)}
                    className="text-[11px] px-2.5 py-1 rounded-lg bg-sand-100 dark:bg-[#1B2A26] hover:bg-sage-100 dark:hover:bg-sage-900/40 text-[#4D5E57] dark:text-[#9FB2AA]"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleGenerate}
            disabled={generating}
            className="clinical-btn-primary w-full"
          >
            <Sparkles className="w-4 h-4" />
            {generating ? 'Génération du brouillon en cours...' : 'Générer une proposition de brouillon'}
          </button>

          {/* Editable Draft Output + Explicit Validation Gate */}
          {draftText && (
            <div className="space-y-3 pt-2 border-t border-[#EFEBE1] dark:border-[#243631]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-sage-800 dark:text-sage-200">
                  Brouillon modifiable (non publié)
                </span>
                <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                  Statut : Brouillon IA
                </span>
              </div>
              <textarea
                rows={10}
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                className="clinical-input text-xs font-mono leading-relaxed"
              />

              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-sage-50 dark:bg-sage-900/25 border border-sage-200 dark:border-sage-800 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={practitionerConfirmed}
                  onChange={(e) => setPractitionerConfirmed(e.target.checked)}
                  className="mt-0.5 accent-sage-600"
                />
                <span>
                  <strong>Validation clinique obligatoire :</strong> j’ai relu, corrigé si nécessaire et j’assume la responsabilité professionnelle de ce contenu avant enregistrement.
                </span>
              </label>

              {copilotMode !== 'menu' && (
                <label className="flex items-center gap-2 text-xs text-[#4D5E57] dark:text-[#9FB2AA] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={shareToPortal}
                    onChange={(e) => setShareToPortal(e.target.checked)}
                    className="accent-sage-600"
                  />
                  Rendre visible sur le portail patient de {patient.firstName} après validation
                </label>
              )}

              <button
                type="button"
                disabled={!practitionerConfirmed}
                onClick={handleValidateAndPublish}
                className="clinical-btn-primary w-full"
              >
                <CheckCircle2 className="w-4 h-4" />
                Valider en tant que praticien & enregistrer
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
