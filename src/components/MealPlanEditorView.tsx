'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Leaf,
  Minus,
  Plus,
  Printer,
  Search,
  Share2,
  Sparkles,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useDietia } from '@/context/DietiaContext';
import { CIQUAL_FOODS, computeItemsNutrition, findCiqualFood } from '@/data/ciqual';
import { MealSlotKey } from '@/types/dietia';

export function MealPlanEditorView() {
  const {
    mealPlans,
    selectedPlanId,
    setSelectedPlanId,
    patients,
    practitioner,
    duplicatePlan,
    updatePlanFoodGrams,
    addFoodToPlan,
    removeFoodFromPlan,
    togglePlanSharePortal,
    updatePlanMeta,
    openCopilot,
  } = useDietia();

  const plan = mealPlans.find((p) => p.id === selectedPlanId) || mealPlans[0];
  const assignedPatient = patients.find((p) => p.id === plan?.patientId);

  const [foodQuery, setFoodQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [targetSlot, setTargetSlot] = useState<MealSlotKey>('DEJEUNER');
  const [showPrintPreview, setShowPrintPreview] = useState(false);

  const allItems = useMemo(() => (plan ? plan.slots.flatMap((s) => s.items) : []), [plan]);
  const totals = useMemo(() => computeItemsNutrition(allItems), [allItems]);

  const targets = assignedPatient?.targets ?? {
    kcal: 2000,
    proteinG: 95,
    carbsG: 225,
    fatG: 70,
    fiberG: 30,
  };

  const categories = useMemo(
    () => ['ALL', ...Array.from(new Set(CIQUAL_FOODS.map((f) => f.category)))],
    []
  );

  const filteredFoods = useMemo(() => {
    const q = foodQuery.trim().toLowerCase();
    return CIQUAL_FOODS.filter((f) => {
      if (selectedCategory !== 'ALL' && f.category !== selectedCategory) return false;
      if (!q) return true;
      return f.name.toLowerCase().includes(q) || f.tags.some((t) => t.includes(q));
    });
  }, [foodQuery, selectedCategory]);

  const macroCalTotal = totals.protein * 4 + totals.carbs * 4 + totals.fat * 9 || 1;
  const pctP = Math.round(((totals.protein * 4) / macroCalTotal) * 100);
  const pctC = Math.round(((totals.carbs * 4) / macroCalTotal) * 100);
  const pctF = Math.max(0, 100 - pctP - pctC);

  if (!plan) return null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="font-serif text-2xl font-semibold">Plans alimentaires & Calculateur Ciqual</h1>
          <p className="text-sm text-[#6B7C75] dark:text-[#9FB2AA]">
            Bibliothèque de journées types, ajustement instantané des portions et export PDF brandé au nom du cabinet
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => openCopilot('menu', assignedPatient?.id)}
            className="clinical-btn-secondary"
          >
            <Sparkles className="w-4 h-4 text-terracotta-500" /> Adapter avec l’IA
          </button>
          <button onClick={() => duplicatePlan(plan.id)} className="clinical-btn-secondary">
            <Copy className="w-4 h-4" /> Dupliquer
          </button>
          <button onClick={() => togglePlanSharePortal(plan.id)} className="clinical-btn-secondary">
            <Share2 className="w-4 h-4 text-sage-600" />
            {plan.sharedToPortal ? 'Publié sur le portail' : 'Partager au patient'}
          </button>
          <button onClick={() => setShowPrintPreview(true)} className="clinical-btn-primary">
            <Printer className="w-4 h-4" /> Aperçu & Export PDF
          </button>
        </div>
      </div>

      {/* Plan Selector Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 no-print">
        {mealPlans.map((mp) => {
          const active = mp.id === plan.id;
          return (
            <button
              key={mp.id}
              onClick={() => setSelectedPlanId(mp.id)}
              className={`px-4 py-3 rounded-xl text-xs font-medium border transition-all text-left ${
                active
                  ? 'bg-sage-600 text-white border-sage-600 shadow-xs'
                  : 'bg-white dark:bg-[#16221F] border-[#E5E0D5] dark:border-[#283B36] text-[#4D5E57] dark:text-[#9FB2AA] hover:border-sage-400'
              }`}
            >
              <span className="block font-semibold leading-snug">{mp.title}</span>
              <span className={`block mt-1 text-[11px] ${active ? 'text-sage-100' : 'text-[#6B7C75]'}`}>
                {mp.isTemplate ? 'Modèle bibliothèque' : 'Plan patient'} · {mp.budget} · {mp.season}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Editor Grid: 2 cols plan + 1 col Ciqual & Nutrition */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 no-print">
        {/* Left: Plan metadata & Meal Slots (7 cols) */}
        <div className="xl:col-span-7 space-y-4">
          {/* Plan Meta */}
          <div className="clinical-card p-5 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold uppercase text-[#6B7C75] mb-1">Titre du plan</label>
                <input
                  value={plan.title}
                  onChange={(e) => updatePlanMeta(plan.id, { title: e.target.value })}
                  className="clinical-input font-medium"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#6B7C75] mb-1">Patient associé</label>
                <select
                  value={plan.patientId || ''}
                  onChange={(e) => updatePlanMeta(plan.id, { patientId: e.target.value || undefined })}
                  className="clinical-input"
                >
                  <option value="">Modèle générique</option>
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.firstName} {p.lastName}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase text-[#6B7C75] mb-1">Consignes générales</label>
              <textarea
                rows={2}
                value={plan.description}
                onChange={(e) => updatePlanMeta(plan.id, { description: e.target.value })}
                className="clinical-input text-xs resize-none leading-relaxed"
              />
            </div>
            {assignedPatient && (assignedPatient.allergies.length > 0 || assignedPatient.intolerances.length > 0) && (
              <div className="text-xs px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 text-amber-900 dark:text-amber-200">
                <strong>Vigilance clinique ({assignedPatient.firstName}) :</strong>{' '}
                {[...assignedPatient.allergies.map((a) => `Allergie ${a}`), ...assignedPatient.intolerances.map((i) => `Intolérance ${i}`)].join(' · ')}
              </div>
            )}
          </div>

          {/* Meal Slots */}
          {plan.slots.map((slot) => {
            const slotTotals = computeItemsNutrition(slot.items);
            const isSelectedTarget = targetSlot === slot.key;
            return (
              <section
                key={slot.key}
                className={`clinical-card p-5 transition-all ${
                  isSelectedTarget ? 'ring-2 ring-sage-500/35 border-sage-400 dark:border-sage-600' : ''
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-semibold">{slot.label}</h2>
                      <span className="text-[11px] text-[#6B7C75]">{slot.timeHint}</span>
                    </div>
                    {slot.notes && <p className="text-xs text-[#6B7C75] mt-0.5">{slot.notes}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-sage-700 dark:text-sage-400 bg-sage-50 dark:bg-sage-900/40 px-2.5 py-1 rounded-lg">
                      {Math.round(slotTotals.kcal)} kcal · P {Math.round(slotTotals.protein)}g
                    </span>
                    <button
                      onClick={() => setTargetSlot(slot.key)}
                      className={`text-[11px] font-medium px-2.5 py-1 rounded-lg border ${
                        isSelectedTarget
                          ? 'bg-sage-600 text-white border-sage-600'
                          : 'border-[#E5E0D5] dark:border-[#283B36] text-[#4D5E57] dark:text-[#9FB2AA]'
                      }`}
                    >
                      {isSelectedTarget ? 'Repas actif +' : 'Cibler'}
                    </button>
                  </div>
                </div>

                {slot.items.length === 0 ? (
                  <p className="text-xs text-[#6B7C75] py-3 text-center bg-sand-50 dark:bg-[#1B2A26] rounded-xl">
                    Aucun aliment dans ce repas. Sélectionnez un aliment dans la base Ciqual à droite.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {slot.items.map((item) => {
                      const food = findCiqualFood(item.foodId);
                      if (!food) return null;
                      const kcal = Math.round((food.kcal * item.grams) / 100);
                      const prot = ((food.protein * item.grams) / 100).toFixed(1);
                      const carbs = ((food.carbs * item.grams) / 100).toFixed(1);
                      const fat = ((food.fat * item.grams) / 100).toFixed(1);

                      return (
                        <div
                          key={item.id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-xl bg-sand-50/75 dark:bg-[#1A2824] border border-[#EAE5DA] dark:border-[#253833]"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium truncate">{food.name}</p>
                            <p className="text-[11px] text-[#6B7C75] dark:text-[#9FB2AA]">
                              {kcal} kcal · P {prot}g · G {carbs}g · L {fat}g · Repère : {food.portionHint}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            <button
                              onClick={() => updatePlanFoodGrams(plan.id, slot.key, item.id, item.grams - 10)}
                              className="w-7 h-7 rounded-lg bg-white dark:bg-[#131E1B] border border-[#DDD7C9] dark:border-[#2E433D] flex items-center justify-center hover:bg-sand-100"
                              aria-label="Réduire de 10 grammes"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <div className="relative">
                              <input
                                type="number"
                                min={0}
                                max={1500}
                                value={item.grams}
                                onChange={(e) =>
                                  updatePlanFoodGrams(plan.id, slot.key, item.id, parseInt(e.target.value, 10) || 0)
                                }
                                aria-label={`Portion en grammes pour ${food.name}`}
                                className="w-16 text-center text-xs font-semibold py-1.5 rounded-lg border border-[#DDD7C9] dark:border-[#2E433D] bg-white dark:bg-[#131E1B]"
                              />
                              <span className="text-[10px] text-[#6B7C75] ml-1">g</span>
                            </div>
                            <button
                              onClick={() => updatePlanFoodGrams(plan.id, slot.key, item.id, item.grams + 10)}
                              className="w-7 h-7 rounded-lg bg-white dark:bg-[#131E1B] border border-[#DDD7C9] dark:border-[#2E433D] flex items-center justify-center hover:bg-sand-100"
                              aria-label="Augmenter de 10 grammes"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => removeFoodFromPlan(plan.id, slot.key, item.id)}
                              className="p-1.5 rounded-lg text-[#7E8F88] hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 ml-1"
                              aria-label={`Retirer ${food.name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>

        {/* Right: Live Macro/Micro Calculator + Ciqual Library (5 cols) */}
        <div className="xl:col-span-5 space-y-4">
          {/* Sticky Live Nutrition Panel */}
          <div className="clinical-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <UtensilsCrossed className="w-4 h-4 text-sage-600" /> Bilan nutritionnel instantané
              </h2>
              <span className="text-xs font-semibold text-sage-700 dark:text-sage-400">
                {Math.round(totals.kcal)} / {targets.kcal} kcal
              </span>
            </div>

            {/* Energy bar */}
            <div>
              <div className="h-2.5 rounded-full bg-sand-100 dark:bg-[#1D2C28] overflow-hidden">
                <div
                  className="h-full bg-sage-600 rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.round((totals.kcal / targets.kcal) * 100))}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] text-[#6B7C75] mt-1.5">
                <span>Répartition AET :</span>
                <span>
                  Prot. {pctP}% · Gluc. {pctC}% · Lip. {pctF}%
                </span>
              </div>
            </div>

            {/* Macros Grid */}
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Protéines', val: totals.protein, target: targets.proteinG, unit: 'g', color: 'bg-sage-600' },
                { label: 'Glucides', val: totals.carbs, target: targets.carbsG, unit: 'g', color: 'bg-sky-600' },
                { label: 'Lipides', val: totals.fat, target: targets.fatG, unit: 'g', color: 'bg-terracotta-500' },
                { label: 'Fibres', val: totals.fiber, target: targets.fiberG, unit: 'g', color: 'bg-emerald-600' },
              ].map((m) => (
                <div key={m.label} className="p-3 rounded-xl bg-sand-50 dark:bg-[#1A2824]">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#6B7C75]">{m.label}</span>
                    <span className="font-semibold">
                      {Math.round(m.val)} / {m.target} {m.unit}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white dark:bg-[#111B18] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${m.color}`}
                      style={{ width: `${Math.min(100, Math.round((m.val / m.target) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Key Micronutrients */}
            <div className="pt-3 border-t border-[#EFEBE1] dark:border-[#243631]">
              <p className="text-[11px] font-semibold uppercase text-[#6B7C75] mb-2.5">Micronutriments clés (Ciqual)</p>
              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="p-2 rounded-xl bg-sand-50 dark:bg-[#1A2824]">
                  <span className="block text-[10px] text-[#6B7C75]">Fer</span>
                  <span className="text-xs font-semibold">{totals.ironMg.toFixed(1)} mg</span>
                </div>
                <div className="p-2 rounded-xl bg-sand-50 dark:bg-[#1A2824]">
                  <span className="block text-[10px] text-[#6B7C75]">Calcium</span>
                  <span className="text-xs font-semibold">{Math.round(totals.calciumMg)} mg</span>
                </div>
                <div className="p-2 rounded-xl bg-sand-50 dark:bg-[#1A2824]">
                  <span className="block text-[10px] text-[#6B7C75]">Vit. D</span>
                  <span className="text-xs font-semibold">{totals.vitDUg.toFixed(1)} µg</span>
                </div>
                <div className="p-2 rounded-xl bg-sand-50 dark:bg-[#1A2824]">
                  <span className="block text-[10px] text-[#6B7C75]">Oméga-3</span>
                  <span className="text-xs font-semibold">{totals.omega3G.toFixed(1)} g</span>
                </div>
              </div>
            </div>
          </div>

          {/* Ciqual Food Picker */}
          <div className="clinical-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Base alimentaire Ciqual</h2>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-sage-50 dark:bg-sage-900/40 text-sage-700 dark:text-sage-300 font-medium">
                Ajout dans : {plan.slots.find((s) => s.key === targetSlot)?.label}
              </span>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[#7E8F88] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={foodQuery}
                onChange={(e) => setFoodQuery(e.target.value)}
                placeholder="Rechercher un aliment (ex: saumon, lentilles, ig_bas)..."
                className="clinical-input pl-9 !py-2 text-xs"
              />
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`flex-shrink-0 text-[11px] px-2.5 py-1 rounded-lg border ${
                    selectedCategory === cat
                      ? 'bg-sage-600 text-white border-sage-600'
                      : 'border-[#E5E0D5] dark:border-[#283B36] text-[#6B7C75]'
                  }`}
                >
                  {cat === 'ALL' ? 'Tous' : cat}
                </button>
              ))}
            </div>

            <div className="max-h-80 overflow-y-auto space-y-1.5 pr-1">
              {filteredFoods.map((food) => (
                <div
                  key={food.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl hover:bg-sand-50 dark:hover:bg-[#1A2824] border border-transparent hover:border-[#EAE5DA] dark:hover:border-[#263933] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium truncate">{food.name}</p>
                    <p className="text-[10px] text-[#6B7C75]">
                      {food.kcal} kcal/100g · P {food.protein}g · F {food.fiber}g · {food.portionHint}
                    </p>
                  </div>
                  <button
                    onClick={() => addFoodToPlan(plan.id, targetSlot, food.id, food.defaultPortionG)}
                    className="flex-shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sage-50 dark:bg-sage-900/40 hover:bg-sage-600 hover:text-white text-sage-800 dark:text-sage-200 text-[11px] font-semibold transition-colors"
                  >
                    <Plus className="w-3 h-3" /> {food.defaultPortionG}g
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Branded Printable PDF Preview Modal */}
      {showPrintPreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          onClick={() => setShowPrintPreview(false)}
        >
          <div
            className="w-full max-w-3xl bg-white text-[#182621] rounded-2xl shadow-2xl p-8 print-container max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Branded Practitioner Header */}
            <div className="flex items-start justify-between border-b-2 border-sage-600 pb-5 mb-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-sage-600 text-white flex items-center justify-center">
                  <Leaf className="w-6 h-6" />
                </div>
                <div>
                  <p className="font-serif text-xl font-semibold text-sage-800">{practitioner.cabinetName}</p>
                  <p className="text-xs font-medium text-[#4D5E57]">
                    {practitioner.firstName} {practitioner.lastName} · {practitioner.title}
                  </p>
                  <p className="text-[11px] text-[#6B7C75]">
                    {practitioner.address}, {practitioner.city} · RPPS {practitioner.rpps}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-sage-700">
                  Programme Alimentaire Personnalisé
                </span>
                {assignedPatient && (
                  <p className="text-sm font-semibold mt-0.5">
                    Pour {assignedPatient.firstName} {assignedPatient.lastName}
                  </p>
                )}
                <p className="text-xs text-[#6B7C75]">Mis à jour le {plan.updatedAt}</p>
              </div>
            </div>

            <div className="mb-5">
              <h2 className="font-serif text-xl font-semibold">{plan.title}</h2>
              <p className="text-sm text-[#4D5E57] mt-1">{plan.description}</p>
            </div>

            {/* Daily Summary */}
            <div className="grid grid-cols-5 gap-2 p-3.5 rounded-xl bg-sage-50 border border-sage-200 text-center mb-6">
              <div>
                <span className="block text-[10px] uppercase text-[#4D5E57]">Énergie</span>
                <span className="text-sm font-bold text-sage-800">{Math.round(totals.kcal)} kcal</span>
              </div>
              <div>
                <span className="block text-[10px] uppercase text-[#4D5E57]">Protéines</span>
                <span className="text-sm font-bold">{Math.round(totals.protein)} g</span>
              </div>
              <div>
                <span className="block text-[10px] uppercase text-[#4D5E57]">Glucides</span>
                <span className="text-sm font-bold">{Math.round(totals.carbs)} g</span>
              </div>
              <div>
                <span className="block text-[10px] uppercase text-[#4D5E57]">Lipides</span>
                <span className="text-sm font-bold">{Math.round(totals.fat)} g</span>
              </div>
              <div>
                <span className="block text-[10px] uppercase text-[#4D5E57]">Fibres</span>
                <span className="text-sm font-bold">{Math.round(totals.fiber)} g</span>
              </div>
            </div>

            {/* Meal Breakdown */}
            <div className="space-y-4 mb-6">
              {plan.slots.map((slot) => (
                <div key={slot.key} className="p-4 rounded-xl border border-[#E5E0D5]">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-sm text-sage-800">{slot.label}</h3>
                    <span className="text-xs text-[#6B7C75]">{slot.timeHint}</span>
                  </div>
                  <ul className="space-y-1 text-sm">
                    {slot.items.map((item) => {
                      const food = findCiqualFood(item.foodId);
                      if (!food) return null;
                      return (
                        <li key={item.id} className="flex justify-between">
                          <span>• {food.name}</span>
                          <span className="font-medium text-[#4D5E57]">{item.grams} g</span>
                        </li>
                      );
                    })}
                  </ul>
                  {slot.notes && <p className="text-xs italic text-[#4D5E57] mt-2">Conseil : {slot.notes}</p>}
                </div>
              ))}
            </div>

            <div className="text-[11px] text-[#6B7C75] border-t border-[#E5E0D5] pt-4 flex items-center justify-between">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-sage-600" /> Document personnalisé validé par votre diététicienne-nutritionniste.
              </span>
              <span>{practitioner.phone}</span>
            </div>

            <div className="flex justify-end gap-2 mt-6 no-print">
              <button onClick={() => setShowPrintPreview(false)} className="clinical-btn-secondary">
                <X className="w-4 h-4" /> Fermer
              </button>
              <button onClick={() => window.print()} className="clinical-btn-primary">
                <Printer className="w-4 h-4" /> Imprimer / Exporter en PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
