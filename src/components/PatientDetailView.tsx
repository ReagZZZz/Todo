'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  FileText,
  Mail,
  Phone,
  Plus,
  Receipt,
  Scale,
  ShieldCheck,
  Sparkles,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PatientTab, useDietia } from '@/context/DietiaContext';
import { computeItemsNutrition } from '@/data/ciqual';

export function PatientDetailView() {
  const {
    patients,
    selectedPatientId,
    closePatient,
    activePatientTab,
    setActivePatientTab,
    mealPlans,
    sheets,
    invoices,
    addMeasurement,
    upsertConsultationNote,
    openCopilot,
    setSelectedPlanId,
    setActiveSection,
    duplicatePlan,
    createInvoice,
    markInvoicePaid,
    remindInvoice,
    exportPatientRgpd,
    deletePatientRgpd,
  } = useDietia();

  const patient = patients.find((p) => p.id === selectedPatientId);

  const [chartMetric, setChartMetric] = useState<'weight' | 'bodycomp' | 'waist'>('weight');
  const [showAddMeasure, setShowAddMeasure] = useState(false);
  const [mDate, setMDate] = useState('2026-12-20');
  const [mWeight, setMWeight] = useState('71.5');
  const [mFat, setMFat] = useState('29.8');
  const [mLean, setMLean] = useState('50.2');
  const [mWaist, setMWaist] = useState('83.0');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const activeNote = patient?.notes[0] ?? null;
  const [invoiceLabel, setInvoiceLabel] = useState('Consultation de suivi diététique (45 min)');
  const [invoiceAmount, setInvoiceAmount] = useState('50');

  const chartData = useMemo(() => {
    if (!patient) return [];
    return patient.measurements.map((m) => ({
      date: new Date(m.date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }),
      Poids: m.weightKg,
      IMC: m.bmi,
      'Masse grasse (%)': m.fatMassPct,
      'Masse maigre (kg)': m.leanMassKg,
      'Tour de taille (cm)': m.waistCm,
    }));
  }, [patient]);

  if (!patient) return null;

  const latest = patient.measurements[patient.measurements.length - 1];
  const first = patient.measurements[0];
  const weightDelta = latest && first ? Number((latest.weightKg - first.weightKg).toFixed(1)) : 0;
  const waistDelta = latest && first ? Number((latest.waistCm - first.waistCm).toFixed(1)) : 0;

  const patientPlans = mealPlans.filter((mp) => mp.patientId === patient.id);
  const patientSheets = sheets.filter((s) => s.patientId === patient.id || !s.patientId);
  const patientInvoices = invoices.filter((inv) => inv.patientId === patient.id);

  const handleSaveMeasurement = (e: React.FormEvent) => {
    e.preventDefault();
    addMeasurement(patient.id, {
      date: mDate,
      weightKg: parseFloat(mWeight) || latest?.weightKg || 70,
      heightCm: latest?.heightCm || 168,
      fatMassPct: parseFloat(mFat) || latest?.fatMassPct || 25,
      leanMassKg: parseFloat(mLean) || latest?.leanMassKg || 50,
      waistCm: parseFloat(mWaist) || latest?.waistCm || 80,
    });
    setShowAddMeasure(false);
  };

  const tabs: { id: PatientTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'bilan', label: 'Bilan & Antécédents', icon: FileText },
    { id: 'suivi', label: 'Suivi & Courbes', icon: Activity },
    { id: 'plans', label: 'Plans & Conseils', icon: UtensilsCrossed },
    { id: 'facturation', label: 'Facturation', icon: Receipt },
  ];

  return (
    <div className="space-y-6">
      {/* Back + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={closePatient}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#4D5E57] dark:text-[#9FB2AA] hover:text-[#182621] dark:hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" /> Retour aux patients
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => exportPatientRgpd(patient.id)} className="clinical-btn-secondary !py-1.5 !text-xs">
            <Download className="w-3.5 h-3.5" /> Export RGPD
          </button>
          <button
            onClick={() => openCopilot('synthesis', patient.id)}
            className="clinical-btn-primary !py-1.5 !text-xs"
          >
            <Sparkles className="w-3.5 h-3.5" /> Copilote IA pour {patient.firstName}
          </button>
        </div>
      </div>

      {/* Patient Clinical Header Card */}
      <div className="clinical-card p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-sage-600 text-white font-serif text-xl font-semibold flex items-center justify-center flex-shrink-0">
              {patient.firstName[0]}
              {patient.lastName[0]}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-serif text-2xl font-semibold">
                  {patient.firstName} {patient.lastName}
                </h1>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-sage-50 dark:bg-sage-900/40 text-sage-800 dark:text-sage-200 font-medium">
                  {patient.age} ans · {patient.sex === 'F' ? 'Femme' : 'Homme'}
                </span>
                {patient.portalActive && (
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-sky-50 dark:bg-sky-900/30 text-sky-700 dark:text-sky-300 font-medium">
                    Portail patient actif
                  </span>
                )}
              </div>
              <p className="text-sm text-[#4D5E57] dark:text-[#9FB2AA] mt-1">{patient.primaryGoal}</p>
              <div className="flex flex-wrap items-center gap-4 mt-2.5 text-xs text-[#6B7C75] dark:text-[#9FB2AA]">
                <span className="inline-flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5" /> {patient.email}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5" /> {patient.phone}
                </span>
              </div>

              {(patient.allergies.length > 0 || patient.intolerances.length > 0) && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {patient.allergies.map((al) => (
                    <span
                      key={al}
                      className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800/60"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" /> Allergie : {al}
                    </span>
                  ))}
                  {patient.intolerances.map((intol) => (
                    <span
                      key={intol}
                      className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-900/25 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800/50"
                    >
                      Intolérance : {intol}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Quick Anthropometry Snapshot */}
          {latest && (
            <div className="grid grid-cols-3 gap-3 lg:min-w-[330px]">
              <div className="p-3 rounded-xl bg-sand-50 dark:bg-[#1B2A26] border border-[#E5E0D5] dark:border-[#283B36]">
                <span className="text-[11px] text-[#6B7C75] block">Poids actuel</span>
                <span className="text-lg font-semibold">{latest.weightKg} kg</span>
                <span className={`text-[11px] block font-medium ${weightDelta <= 0 ? 'text-sage-700 dark:text-sage-400' : 'text-sky-600'}`}>
                  {weightDelta > 0 ? '+' : ''}
                  {weightDelta} kg depuis J0
                </span>
              </div>
              <div className="p-3 rounded-xl bg-sand-50 dark:bg-[#1B2A26] border border-[#E5E0D5] dark:border-[#283B36]">
                <span className="text-[11px] text-[#6B7C75] block">IMC</span>
                <span className="text-lg font-semibold">{latest.bmi}</span>
                <span className="text-[11px] text-[#6B7C75] block">{latest.heightCm} cm</span>
              </div>
              <div className="p-3 rounded-xl bg-sand-50 dark:bg-[#1B2A26] border border-[#E5E0D5] dark:border-[#283B36]">
                <span className="text-[11px] text-[#6B7C75] block">Tour de taille</span>
                <span className="text-lg font-semibold">{latest.waistCm} cm</span>
                <span className="text-[11px] text-sage-700 dark:text-sage-400 block font-medium">
                  {waistDelta > 0 ? '+' : ''}
                  {waistDelta} cm
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-1.5 mt-6 pt-4 border-t border-[#EFEBE1] dark:border-[#243631]" role="tablist">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activePatientTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={active}
                onClick={() => setActivePatientTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? 'bg-sage-600 text-white shadow-xs'
                    : 'text-[#4D5E57] dark:text-[#9FB2AA] hover:bg-sand-100 dark:hover:bg-[#1D2C28]'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: BILAN & ANTÉCÉDENTS */}
      {activePatientTab === 'bilan' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="clinical-card p-6 space-y-4">
              <h2 className="text-base font-semibold">Antécédents médicaux & contexte clinique</h2>
              <p className="text-sm text-[#2D3E37] dark:text-[#CBD7D2] leading-relaxed">{patient.medicalHistory}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="p-3.5 rounded-xl bg-sand-50 dark:bg-[#1B2A26]">
                  <p className="text-xs font-semibold text-[#6B7C75] uppercase mb-1">Traitements & compléments</p>
                  <p className="text-sm">{patient.medications}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-sand-50 dark:bg-[#1B2A26]">
                  <p className="text-xs font-semibold text-[#6B7C75] uppercase mb-1">Préférences & habitudes</p>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {patient.dietaryPreferences.length > 0 ? (
                      patient.dietaryPreferences.map((pref) => (
                        <span key={pref} className="text-xs px-2 py-0.5 rounded-md bg-white dark:bg-[#131E1B] border border-[#E5E0D5] dark:border-[#283B36]">
                          {pref}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-[#6B7C75]">Non renseigné</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Bilans biologiques */}
            <div className="clinical-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold">Bilans biologiques récents</h2>
                <span className="text-xs text-[#6B7C75]">Repères cliniques</span>
              </div>
              {patient.bioLabs.length === 0 ? (
                <p className="text-sm text-[#6B7C75]">Aucun bilan biologique enregistré pour le moment.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-[#6B7C75] border-b border-[#EFEBE1] dark:border-[#243631]">
                        <th className="pb-2.5 font-medium">Marqueur</th>
                        <th className="pb-2.5 font-medium">Résultat</th>
                        <th className="pb-2.5 font-medium">Valeurs de réf.</th>
                        <th className="pb-2.5 font-medium">Date</th>
                        <th className="pb-2.5 font-medium">Interprétation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F4F1EA] dark:divide-[#20302B]">
                      {patient.bioLabs.map((lab) => (
                        <tr key={lab.id}>
                          <td className="py-3 font-medium">{lab.label}</td>
                          <td className="py-3 font-semibold">
                            {lab.value} {lab.unit}
                          </td>
                          <td className="py-3 text-[#6B7C75]">{lab.refRange}</td>
                          <td className="py-3 text-[#6B7C75]">{lab.date}</td>
                          <td className="py-3">
                            <span
                              className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                                lab.status === 'NORMAL'
                                  ? 'bg-sage-50 text-sage-700 dark:bg-sage-900/40 dark:text-sage-300'
                                  : lab.status === 'LOW'
                                  ? 'bg-amber-50 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200'
                                  : 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                              }`}
                            >
                              {lab.status === 'NORMAL' ? 'Normal' : lab.status === 'LOW' ? 'Limite basse' : 'Élevé'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Right column: Objectives & Targets + RGPD */}
          <div className="space-y-6">
            <div className="clinical-card p-6">
              <h2 className="text-base font-semibold mb-3">Objectifs nutritionnels journaliers</h2>
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between py-1.5 border-b border-[#F4F1EA] dark:border-[#20302B]">
                  <span className="text-[#6B7C75]">Énergie cible</span>
                  <span className="font-semibold">{patient.targets.kcal} kcal</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#F4F1EA] dark:border-[#20302B]">
                  <span className="text-[#6B7C75]">Protéines</span>
                  <span className="font-semibold">{patient.targets.proteinG} g</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#F4F1EA] dark:border-[#20302B]">
                  <span className="text-[#6B7C75]">Glucides</span>
                  <span className="font-semibold">{patient.targets.carbsG} g</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#F4F1EA] dark:border-[#20302B]">
                  <span className="text-[#6B7C75]">Lipides</span>
                  <span className="font-semibold">{patient.targets.fatG} g</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-[#6B7C75]">Fibres alimentaires</span>
                  <span className="font-semibold">{patient.targets.fiberG} g</span>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-[#EFEBE1] dark:border-[#243631]">
                <p className="text-xs font-semibold uppercase text-[#6B7C75] mb-2">Objectifs comportementaux</p>
                <ul className="space-y-1.5 text-xs text-[#2D3E37] dark:text-[#CBD7D2]">
                  {patient.secondaryGoals.map((g) => (
                    <li key={g} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-sage-600 flex-shrink-0 mt-0.5" />
                      <span>{g}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="clinical-card p-5">
              <h3 className="text-sm font-semibold flex items-center gap-2 mb-2">
                <ShieldCheck className="w-4 h-4 text-sage-600" /> Droits RGPD du patient
              </h3>
              <p className="text-xs text-[#6B7C75] dark:text-[#9FB2AA] mb-3">
                {patient.consents.filter((c) => c.granted).length}/{patient.consents.length} consentements actifs.
              </p>
              <div className="flex flex-col gap-2">
                <button onClick={() => exportPatientRgpd(patient.id)} className="clinical-btn-secondary !text-xs w-full">
                  <Download className="w-3.5 h-3.5" /> Exporter le dossier complet (JSON)
                </button>
                {!confirmDelete ? (
                  <button
                    onClick={() => setConfirmDelete(true)}
                    className="text-xs text-red-600 dark:text-red-400 hover:underline py-1.5 inline-flex items-center justify-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Exercer le droit à l’effacement
                  </button>
                ) : (
                  <div className="p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 space-y-2">
                    <p className="text-xs text-red-800 dark:text-red-200 font-medium">
                      Confirmer la suppression RGPD du dossier de {patient.firstName} ?
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => deletePatientRgpd(patient.id)}
                        className="flex-1 py-1.5 rounded-lg bg-red-600 text-white text-xs font-medium"
                      >
                        Confirmer
                      </button>
                      <button
                        onClick={() => setConfirmDelete(false)}
                        className="flex-1 py-1.5 rounded-lg bg-white dark:bg-[#1D2C28] text-xs font-medium border"
                      >
                        Annuler
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SUIVI, COURBES & NOTES LOCAL-FIRST */}
      {activePatientTab === 'suivi' && (
        <div className="space-y-6">
          {/* Interactive Anthropometry Chart */}
          <div className="clinical-card p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-base font-semibold flex items-center gap-2">
                  <Scale className="w-4 h-4 text-sage-600" /> Évolution anthropométrique
                </h2>
                <p className="text-xs text-[#6B7C75] dark:text-[#9FB2AA]">
                  Suivi visuel de la composition corporelle et des mensurations
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: 'weight', label: 'Poids & IMC' },
                    { id: 'bodycomp', label: 'Masse grasse / maigre' },
                    { id: 'waist', label: 'Tour de taille' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setChartMetric(m.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      chartMetric === m.id
                        ? 'bg-sage-600 text-white'
                        : 'bg-sand-100 dark:bg-[#1D2C28] text-[#4D5E57] dark:text-[#9FB2AA]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
                <button onClick={() => setShowAddMeasure((v) => !v)} className="clinical-btn-secondary !py-1.5 !text-xs">
                  <Plus className="w-3.5 h-3.5" /> Mesure
                </button>
              </div>
            </div>

            {showAddMeasure && (
              <form
                onSubmit={handleSaveMeasurement}
                className="mb-5 p-4 rounded-xl bg-sage-50/70 dark:bg-sage-900/20 border border-sage-200 dark:border-sage-800 grid grid-cols-2 sm:grid-cols-6 gap-3 items-end"
              >
                <div>
                  <label className="block text-[11px] font-medium mb-1">Date</label>
                  <input type="date" value={mDate} onChange={(e) => setMDate(e.target.value)} className="clinical-input !py-1.5 !text-xs" />
                </div>
                <div>
                  <label className="block text-[11px] font-medium mb-1">Poids (kg)</label>
                  <input type="number" step="0.1" value={mWeight} onChange={(e) => setMWeight(e.target.value)} className="clinical-input !py-1.5 !text-xs" />
                </div>
                <div>
                  <label className="block text-[11px] font-medium mb-1">Masse grasse (%)</label>
                  <input type="number" step="0.1" value={mFat} onChange={(e) => setMFat(e.target.value)} className="clinical-input !py-1.5 !text-xs" />
                </div>
                <div>
                  <label className="block text-[11px] font-medium mb-1">Masse maigre (kg)</label>
                  <input type="number" step="0.1" value={mLean} onChange={(e) => setMLean(e.target.value)} className="clinical-input !py-1.5 !text-xs" />
                </div>
                <div>
                  <label className="block text-[11px] font-medium mb-1">Tour taille (cm)</label>
                  <input type="number" step="0.5" value={mWaist} onChange={(e) => setMWaist(e.target.value)} className="clinical-input !py-1.5 !text-xs" />
                </div>
                <button type="submit" className="clinical-btn-primary !py-1.5 !text-xs">
                  Enregistrer
                </button>
              </form>
            )}

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(110,140,128,0.2)" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#6B7C75" />
                  <YAxis tick={{ fontSize: 12 }} stroke="#6B7C75" domain={['auto', 'auto']} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: '1px solid #E5E0D5',
                      fontSize: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  {chartMetric === 'weight' && (
                    <>
                      <Line type="monotone" dataKey="Poids" stroke="#2F6F5E" strokeWidth={2.5} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                      <Line type="monotone" dataKey="IMC" stroke="#C86D51" strokeWidth={2} strokeDasharray="4 4" dot={{ r: 3 }} />
                    </>
                  )}
                  {chartMetric === 'bodycomp' && (
                    <>
                      <Line type="monotone" dataKey="Masse grasse (%)" stroke="#C86D51" strokeWidth={2.5} dot={{ r: 4 }} />
                      <Line type="monotone" dataKey="Masse maigre (kg)" stroke="#2F6F5E" strokeWidth={2.5} dot={{ r: 4 }} />
                    </>
                  )}
                  {chartMetric === 'waist' && (
                    <Line type="monotone" dataKey="Tour de taille (cm)" stroke="#2F6F5E" strokeWidth={2.5} dot={{ r: 4 }} />
                  )}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Local-first Auto-save Consultation Notes */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="clinical-card p-6 flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div>
                  <h2 className="text-base font-semibold">Notes de consultation en direct</h2>
                  <p className="text-xs text-sage-700 dark:text-sage-400">
                    Sauvegarde automatique instantanée (architecture local-first)
                  </p>
                </div>
                <button
                  onClick={() => openCopilot('synthesis', patient.id)}
                  className="clinical-btn-primary !py-1.5 !px-3 !text-xs"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Synthétiser (IA)
                </button>
              </div>
              <textarea
                rows={8}
                value={activeNote?.rawNotes ?? ''}
                onChange={(e) => upsertConsultationNote(patient.id, activeNote?.id ?? null, e.target.value)}
                placeholder="Notez librement les ressentis, l’adhésion, les symptômes digestifs, l’activité physique... Tout est enregistré en temps réel."
                className="clinical-input flex-1 leading-relaxed resize-none"
              />
              <p className="text-[11px] text-[#6B7C75] mt-2">
                Astuce : appuyez sur <kbd className="px-1.5 py-0.5 rounded bg-sand-100 dark:bg-[#1D2C28]">⌘J</kbd> pour générer un brouillon de compte rendu structuré à partir de ces notes.
              </p>
            </div>

            <div className="clinical-card p-6">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-semibold">Dernier compte rendu validé</h2>
                {activeNote?.aiDraftStatus === 'VALIDATED' && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-sage-50 dark:bg-sage-900/40 text-sage-700 dark:text-sage-300">
                    <CheckCircle2 className="w-3 h-3" /> Validé praticien
                  </span>
                )}
              </div>
              {activeNote?.structuredReport ? (
                <div className="bg-sand-50 dark:bg-[#1B2A26] p-4 rounded-xl text-xs sm:text-sm leading-relaxed space-y-2">
                  {activeNote.structuredReport.split('\n').map((line, i) => {
                    const trimmed = line.trim();
                    if (!trimmed) return <div key={i} className="h-1" />;
                    if (trimmed.startsWith('## ')) {
                      return (
                        <h3 key={i} className="font-serif text-base font-semibold text-sage-800 dark:text-sage-200">
                          {trimmed.replace(/^##\s+/, '')}
                        </h3>
                      );
                    }
                    if (trimmed.startsWith('### ')) {
                      return (
                        <h4 key={i} className="text-xs font-semibold uppercase tracking-wider text-sage-700 dark:text-sage-400 pt-1">
                          {trimmed.replace(/^###\s+/, '')}
                        </h4>
                      );
                    }
                    const renderBold = (text: string) =>
                      text.split(/(\*\*[^*]+\*\*)/g).map((part, idx) =>
                        part.startsWith('**') && part.endsWith('**') ? (
                          <strong key={idx} className="font-semibold text-[#182621] dark:text-white">
                            {part.slice(2, -2)}
                          </strong>
                        ) : (
                          <React.Fragment key={idx}>{part}</React.Fragment>
                        )
                      );
                    if (trimmed.startsWith('- ')) {
                      return (
                        <p key={i} className="pl-3 relative text-[#2D3E37] dark:text-[#CBD7D2]">
                          <span className="absolute left-0 text-sage-600">•</span>
                          {renderBold(trimmed.slice(2))}
                        </p>
                      );
                    }
                    return (
                      <p key={i} className="text-[#2D3E37] dark:text-[#CBD7D2]">
                        {renderBold(trimmed)}
                      </p>
                    );
                  })}
                </div>
              ) : (
                <div className="py-10 text-center bg-sand-50 dark:bg-[#1B2A26] rounded-xl px-4">
                  <p className="text-sm font-medium mb-1">Aucun compte rendu structuré validé</p>
                  <p className="text-xs text-[#6B7C75] mb-3">
                    Utilisez le Copilote IA pour transformer vos notes brutes en synthèse claire pour le patient.
                  </p>
                  <button
                    onClick={() => openCopilot('synthesis', patient.id)}
                    className="clinical-btn-secondary !text-xs"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-terracotta-500" /> Générer un brouillon supervisé
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PLANS & CONSEILS */}
      {activePatientTab === 'plans' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="clinical-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">Plans alimentaires assignés</h2>
              <button
                onClick={() => {
                  const newId = duplicatePlan(mealPlans[0].id, patient.id);
                  setSelectedPlanId(newId);
                  setActiveSection('plans');
                }}
                className="clinical-btn-primary !py-1.5 !px-3 !text-xs"
              >
                <Plus className="w-3.5 h-3.5" /> Créer depuis modèle
              </button>
            </div>

            {patientPlans.length === 0 ? (
              <p className="text-sm text-[#6B7C75] py-6 text-center">
                Aucun plan alimentaire encore assigné à {patient.firstName}.
              </p>
            ) : (
              patientPlans.map((plan) => {
                const totals = computeItemsNutrition(plan.slots.flatMap((s) => s.items));
                return (
                  <div
                    key={plan.id}
                    className="p-4 rounded-xl bg-sand-50 dark:bg-[#1B2A26] border border-[#E5E0D5] dark:border-[#283B36] space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold text-sm">{plan.title}</h3>
                        <p className="text-xs text-[#6B7C75] mt-0.5">{plan.description}</p>
                      </div>
                      {plan.sharedToPortal && (
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-sage-100 dark:bg-sage-900/50 text-sage-800 dark:text-sage-200 flex-shrink-0">
                          Sur le portail
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs font-medium text-[#4D5E57] dark:text-[#9FB2AA]">
                      <span>{Math.round(totals.kcal)} kcal</span>
                      <span>P: {Math.round(totals.protein)} g</span>
                      <span>G: {Math.round(totals.carbs)} g</span>
                      <span>L: {Math.round(totals.fat)} g</span>
                      <span>Fibres: {Math.round(totals.fiber)} g</span>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedPlanId(plan.id);
                        setActiveSection('plans');
                      }}
                      className="clinical-btn-secondary !py-1.5 !text-xs"
                    >
                      Ouvrir dans l’éditeur Ciqual & PDF
                    </button>
                  </div>
                );
              })
            )}
          </div>

          <div className="clinical-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">Fiches conseils pédagogiques</h2>
              <button onClick={() => openCopilot('sheet', patient.id)} className="clinical-btn-secondary !py-1.5 !text-xs">
                <Sparkles className="w-3.5 h-3.5 text-terracotta-500" /> Rédiger avec l’IA
              </button>
            </div>
            <div className="space-y-3">
              {patientSheets.map((sheet) => (
                <div key={sheet.id} className="p-4 rounded-xl border border-[#E5E0D5] dark:border-[#283B36] space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase text-sage-700 dark:text-sage-400">{sheet.category}</span>
                    <span className="text-[11px] text-[#6B7C75]">{sheet.createdAt}</span>
                  </div>
                  <h3 className="font-semibold text-sm">{sheet.title}</h3>
                  <p className="text-xs text-[#4D5E57] dark:text-[#9FB2AA]">{sheet.summary}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: FACTURATION PATIENT */}
      {activePatientTab === 'facturation' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 clinical-card p-6">
            <h2 className="text-base font-semibold mb-4">Notes d’honoraires — {patient.firstName} {patient.lastName}</h2>
            {patientInvoices.length === 0 ? (
              <p className="text-sm text-[#6B7C75]">Aucune note d’honoraires émise pour ce patient.</p>
            ) : (
              <div className="space-y-3">
                {patientInvoices.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-[#E5E0D5] dark:border-[#283B36]"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold">{inv.invoiceNumber}</span>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                            inv.status === 'PAID'
                              ? 'bg-sage-50 text-sage-700 dark:bg-sage-900/40 dark:text-sage-300'
                              : inv.status === 'OVERDUE'
                              ? 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                              : 'bg-amber-50 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200'
                          }`}
                        >
                          {inv.status === 'PAID' ? `Payée (${inv.paymentMethod})` : inv.status === 'OVERDUE' ? 'En retard' : 'En attente'}
                        </span>
                      </div>
                      <p className="text-sm font-medium mt-1">{inv.serviceLabel}</p>
                      <p className="text-[11px] text-[#6B7C75] mt-0.5">Émise le {inv.issuedAt} · Exonérée TVA (Art. 261-4-1° CGI)</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-base font-semibold mr-2">{inv.amountEur} €</span>
                      {inv.status !== 'PAID' && (
                        <>
                          <button
                            onClick={() => markInvoicePaid(inv.id, 'CB')}
                            className="clinical-btn-primary !py-1.5 !px-3 !text-xs"
                          >
                            Encaisser CB
                          </button>
                          <button onClick={() => remindInvoice(inv.id)} className="clinical-btn-secondary !py-1.5 !px-2.5 !text-xs">
                            Relancer
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="clinical-card p-6">
            <h3 className="text-base font-semibold mb-3">Émettre une note d’honoraires</h3>
            <p className="text-xs text-[#6B7C75] mb-4">
              Mention légale automatique : « TVA non applicable, art. 261-4-1° du CGI ».
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createInvoice(patient.id, invoiceLabel, parseFloat(invoiceAmount) || 50);
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-medium mb-1">Intitulé de la prestation</label>
                <select value={invoiceLabel} onChange={(e) => setInvoiceLabel(e.target.value)} className="clinical-input">
                  <option value="Consultation de suivi diététique (45 min)">Consultation de suivi diététique (45 min)</option>
                  <option value="Bilan nutritionnel initial (60 min)">Bilan nutritionnel initial (60 min)</option>
                  <option value="Téléconsultation de suivi diététique (45 min)">Téléconsultation de suivi (45 min)</option>
                  <option value="Forfait suivi nutrition sportive">Forfait suivi nutrition sportive</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Montant net (€ — sans TVA)</label>
                <input
                  type="number"
                  min={0}
                  step="1"
                  value={invoiceAmount}
                  onChange={(e) => setInvoiceAmount(e.target.value)}
                  className="clinical-input"
                />
              </div>
              <button type="submit" className="clinical-btn-primary w-full">
                <Receipt className="w-4 h-4" /> Générer la note d’honoraires
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
