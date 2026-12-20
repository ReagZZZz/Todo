'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  MapPin,
  Plus,
  Search,
  Smartphone,
  UserPlus,
  Video,
  X,
} from 'lucide-react';
import { useDietia } from '@/context/DietiaContext';
import { ConsultationMode, PatientStatus } from '@/types/dietia';

export function PatientsView() {
  const { patients, openPatient, addPatient } = useDietia();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | PatientStatus>('ALL');
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Create form state
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [birthDate, setBirthDate] = useState('1990-06-15');
  const [sex, setSex] = useState<'F' | 'M'>('F');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Lyon');
  const [primaryGoal, setPrimaryGoal] = useState('');
  const [consultationMode, setConsultationMode] = useState<ConsultationMode>('MIXED');
  const [allergiesText, setAllergiesText] = useState('');
  const [rgpdChecked, setRgpdChecked] = useState(true);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return patients.filter((p) => {
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        `${p.firstName} ${p.lastName}`.toLowerCase().includes(q) ||
        p.primaryGoal.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.allergies.some((a) => a.toLowerCase().includes(q))
      );
    });
  }, [patients, search, statusFilter]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim() || !primaryGoal.trim() || !rgpdChecked) return;
    const birthYear = parseInt(birthDate.slice(0, 4), 10) || 1990;
    addPatient({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      birthDate,
      age: Math.max(12, 2026 - birthYear),
      sex,
      email: email.trim() || `${firstName.toLowerCase()}.${lastName.toLowerCase()}@exemple.fr`,
      phone: phone.trim() || '06 00 00 00 00',
      city: city.trim() || 'Lyon',
      status: 'NEW',
      consultationMode,
      primaryGoal: primaryGoal.trim(),
      secondaryGoals: ['Mettre en place des repères durables et sereins'],
      medicalHistory: 'À compléter lors du bilan initial.',
      medications: 'Aucun renseigné',
      allergies: allergiesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      intolerances: [],
      dietaryPreferences: [],
      targets: { kcal: 1950, proteinG: 90, carbsG: 220, fatG: 70, fiberG: 30 },
      portalActive: true,
    });
    setShowCreateModal(false);
    setFirstName('');
    setLastName('');
    setPrimaryGoal('');
    setAllergiesText('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold">Patients & Dossiers cliniques</h1>
          <p className="text-sm text-[#6B7C75] dark:text-[#9FB2AA]">
            {patients.length} dossiers actifs · Hébergement sécurisé HDS & conformité RGPD
          </p>
        </div>
        <button onClick={() => setShowCreateModal(true)} className="clinical-btn-primary">
          <UserPlus className="w-4 h-4" />
          Nouveau patient
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#7E8F88] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrer par nom, objectif, allergie ou ville..."
            className="clinical-input pl-10"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'ALL', label: 'Tous' },
              { id: 'ACTIVE', label: 'Suivi actif' },
              { id: 'INACTIVE_ALERT', label: 'À relancer (> 30 j)' },
              { id: 'NEW', label: 'Nouveaux' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              onClick={() => setStatusFilter(f.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                statusFilter === f.id
                  ? 'bg-sage-600 text-white border-sage-600'
                  : 'bg-white dark:bg-[#16221F] border-[#E5E0D5] dark:border-[#283B36] text-[#4D5E57] dark:text-[#9FB2AA] hover:border-sage-400'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Patient Cards Grid */}
      {filtered.length === 0 ? (
        <div className="clinical-card p-12 text-center">
          <p className="text-sm font-medium mb-1">Aucun patient ne correspond à votre recherche</p>
          <p className="text-xs text-[#6B7C75]">Modifiez les filtres ou créez un nouveau dossier patient.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((p) => {
            const latest = p.measurements[p.measurements.length - 1];
            const first = p.measurements[0];
            const deltaWeight = latest && first ? Number((latest.weightKg - first.weightKg).toFixed(1)) : 0;

            return (
              <div
                key={p.id}
                onClick={() => openPatient(p.id, 'bilan')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openPatient(p.id, 'bilan');
                  }
                }}
                className="clinical-card p-5 hover:border-sage-400 dark:hover:border-sage-600 hover:shadow-soft cursor-pointer transition-all flex flex-col justify-between gap-4 group"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-sage-100 dark:bg-sage-900/50 text-sage-800 dark:text-sage-200 font-semibold text-sm flex items-center justify-center flex-shrink-0">
                        {p.firstName[0]}
                        {p.lastName[0]}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-semibold text-sm group-hover:text-sage-700 dark:group-hover:text-sage-300 truncate">
                          {p.firstName} {p.lastName}
                        </h3>
                        <p className="text-xs text-[#6B7C75] dark:text-[#9FB2AA]">
                          {p.age} ans · {p.city}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full flex-shrink-0 ${
                        p.status === 'INACTIVE_ALERT'
                          ? 'bg-terracotta-100 text-terracotta-600 dark:bg-terracotta-500/20 dark:text-orange-200'
                          : p.status === 'NEW'
                          ? 'bg-sky-50 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300'
                          : 'bg-sage-50 text-sage-700 dark:bg-sage-900/40 dark:text-sage-300'
                      }`}
                    >
                      {p.status === 'INACTIVE_ALERT' ? 'À relancer' : p.status === 'NEW' ? 'Nouveau' : 'Actif'}
                    </span>
                  </div>

                  <p className="text-xs text-[#2D3E37] dark:text-[#CBD7D2] line-clamp-2 mb-3">{p.primaryGoal}</p>

                  {/* Allergies / intolerances badges */}
                  {(p.allergies.length > 0 || p.intolerances.length > 0) && (
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {p.allergies.map((al) => (
                        <span
                          key={al}
                          className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md bg-red-50 dark:bg-red-900/25 text-red-700 dark:text-red-300 border border-red-200/70 dark:border-red-800/50"
                        >
                          <AlertTriangle className="w-3 h-3" /> {al}
                        </span>
                      ))}
                      {p.intolerances.map((intol) => (
                        <span
                          key={intol}
                          className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-900/25 text-amber-800 dark:text-amber-200 border border-amber-200/70 dark:border-amber-800/50"
                        >
                          {intol}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-[#EFEBE1] dark:border-[#243631] flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3 text-[#4D5E57] dark:text-[#9FB2AA]">
                    {latest && (
                      <span>
                        <strong className="text-[#182621] dark:text-[#EEF4F1]">{latest.weightKg} kg</strong>
                        {deltaWeight !== 0 && (
                          <span className={`ml-1 ${deltaWeight < 0 ? 'text-sage-700 dark:text-sage-400' : 'text-sky-600'}`}>
                            ({deltaWeight > 0 ? '+' : ''}
                            {deltaWeight})
                          </span>
                        )}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      {p.consultationMode === 'VIDEO' ? <Video className="w-3.5 h-3.5" /> : <MapPin className="w-3.5 h-3.5" />}
                      {p.consultationMode === 'VIDEO' ? 'Visio' : p.consultationMode === 'MIXED' ? 'Mixte' : 'Cabinet'}
                    </span>
                    {p.portalActive && (
                      <span title="Portail patient actif">
                        <Smartphone className="w-3.5 h-3.5 text-sage-600" />
                      </span>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 font-medium text-sage-700 dark:text-sage-400">
                    Ouvrir <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Patient Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          onClick={() => setShowCreateModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Créer un dossier patient"
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#16221F] border border-[#E5E0D5] dark:border-[#283B36] shadow-2xl p-6 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-xl font-semibold">Nouveau dossier patient</h2>
              <button onClick={() => setShowCreateModal(false)} className="p-1.5 rounded-lg hover:bg-sand-100 dark:hover:bg-[#1D2C28]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Prénom *</label>
                  <input required value={firstName} onChange={(e) => setFirstName(e.target.value)} className="clinical-input" placeholder="Ex: Julien" />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Nom *</label>
                  <input required value={lastName} onChange={(e) => setLastName(e.target.value)} className="clinical-input" placeholder="Ex: Martin" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Date de naissance</label>
                  <input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} className="clinical-input" />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Sexe</label>
                  <select value={sex} onChange={(e) => setSex(e.target.value as 'F' | 'M')} className="clinical-input">
                    <option value="F">Féminin</option>
                    <option value="M">Masculin</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Mode suivi</label>
                  <select
                    value={consultationMode}
                    onChange={(e) => setConsultationMode(e.target.value as ConsultationMode)}
                    className="clinical-input"
                  >
                    <option value="MIXED">Mixte</option>
                    <option value="IN_PERSON">Cabinet</option>
                    <option value="VIDEO">Visio</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Email</label>
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="clinical-input" placeholder="patient@exemple.fr" />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Téléphone</label>
                  <input value={phone} onChange={(e) => setPhone(e.target.value)} className="clinical-input" placeholder="06 12 34 56 78" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Ville</label>
                  <input value={city} onChange={(e) => setCity(e.target.value)} className="clinical-input" />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Allergies (séparées par virgule)</label>
                  <input value={allergiesText} onChange={(e) => setAllergiesText(e.target.value)} className="clinical-input" placeholder="Ex: Arachide, Sésame" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Motif & objectif principal *</label>
                <input
                  required
                  value={primaryGoal}
                  onChange={(e) => setPrimaryGoal(e.target.value)}
                  className="clinical-input"
                  placeholder="Ex: Rééquilibrage alimentaire, diabète gestationnel..."
                />
              </div>

              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-sage-50 dark:bg-sage-900/25 border border-sage-200 dark:border-sage-800 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={rgpdChecked}
                  onChange={(e) => setRgpdChecked(e.target.checked)}
                  className="mt-0.5 accent-sage-600"
                />
                <span>
                  Le patient a été informé de l’hébergement sécurisé de ses données de santé (HDS) et de ses droits RGPD (accès, portabilité, effacement).
                </span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCreateModal(false)} className="clinical-btn-secondary">
                  Annuler
                </button>
                <button type="submit" disabled={!rgpdChecked} className="clinical-btn-primary">
                  <Plus className="w-4 h-4" /> Créer le dossier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
