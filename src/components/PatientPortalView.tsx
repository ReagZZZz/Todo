'use client';

import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Camera,
  Check,
  Clock,
  Droplets,
  Leaf,
  MessageSquare,
  Moon,
  Send,
  ShoppingBasket,
  UtensilsCrossed,
} from 'lucide-react';
import { useDietia } from '@/context/DietiaContext';
import { findCiqualFood } from '@/data/ciqual';
import { MealSlotKey } from '@/types/dietia';

export function PatientPortalView() {
  const {
    patients,
    mealPlans,
    sheets,
    diaryEntries,
    wellness,
    messages,
    practitioner,
    addDiaryEntry,
    updateWellness,
    sendMessage,
    updateMessagingHours,
  } = useDietia();

  const [portalPatientId, setPortalPatientId] = useState('pat-camille');
  const [portalTab, setPortalTab] = useState<'menu' | 'journal' | 'fiches' | 'chat'>('menu');
  const [checkedShopping, setCheckedShopping] = useState<Record<string, boolean>>({});

  // Diary entry composer
  const [diarySlot, setDiarySlot] = useState<MealSlotKey>('DEJEUNER');
  const [diaryText, setDiaryText] = useState('');
  const [diaryPhoto, setDiaryPhoto] = useState('');
  const [diarySatiety, setDiarySatiety] = useState(4);

  // Messaging composer
  const [msgText, setMsgText] = useState('');
  const [senderMode, setSenderMode] = useState<'PATIENT' | 'PRACTITIONER'>('PATIENT');

  // Availability hours config
  const [availDays, setAvailDays] = useState(practitioner.messagingHours.days);
  const [availStart, setAvailStart] = useState(practitioner.messagingHours.start);
  const [availEnd, setAvailEnd] = useState(practitioner.messagingHours.end);

  const patient = patients.find((p) => p.id === portalPatientId) || patients[0];
  const activePlan =
    mealPlans.find((mp) => mp.patientId === patient.id && mp.sharedToPortal) ||
    mealPlans.find((mp) => mp.patientId === patient.id) ||
    mealPlans[0];

  // Auto-generated shopping list from the active meal plan
  const shoppingList = useMemo(() => {
    const map = new Map<string, { name: string; category: string; grams: number }>();
    activePlan.slots.forEach((slot) => {
      slot.items.forEach((it) => {
        const food = findCiqualFood(it.foodId);
        if (!food) return;
        const prev = map.get(food.id);
        map.set(food.id, {
          name: food.name,
          category: food.category,
          grams: (prev?.grams || 0) + it.grams * 3, // estimation 3 jours
        });
      });
    });
    return Array.from(map.entries()).map(([id, v]) => ({ id, ...v }));
  }, [activePlan]);

  const patientMessages = messages.filter((m) => m.patientId === patient.id);
  const patientDiary = diaryEntries.filter((d) => d.patientId === patient.id);
  const patientSheets = sheets.filter((s) => s.sharedToPortal && (!s.patientId || s.patientId === patient.id));

  const hydrationPct = Math.min(100, Math.round((wellness.hydrationMl / wellness.hydrationTargetMl) * 100));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold">Portail Patient (Mobile-First)</h1>
          <p className="text-sm text-[#6B7C75] dark:text-[#9FB2AA]">
            Prévisualisation interactive de l’espace patient : menus, courses automatiques, journal photo/texte, hydratation & messagerie cadrée
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="portal-patient-select" className="text-xs font-medium text-[#6B7C75]">
            Aperçu pour :
          </label>
          <select
            id="portal-patient-select"
            value={portalPatientId}
            onChange={(e) => setPortalPatientId(e.target.value)}
            className="clinical-input !w-auto !py-1.5 text-xs"
          >
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.firstName} {p.lastName}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Mobile-First Interactive Patient App (7 cols) */}
        <div className="xl:col-span-7 flex justify-center">
          <div className="w-full max-w-md rounded-[2rem] bg-white dark:bg-[#16221F] border-2 border-[#DDD7C9] dark:border-[#2C423B] shadow-soft overflow-hidden">
            {/* Mobile App Header */}
            <div className="bg-sage-600 text-white px-5 pt-5 pb-4">
              <div className="flex items-center justify-between mb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sage-100">
                  <Leaf className="w-4 h-4" /> {practitioner.cabinetName}
                </span>
                <span className="text-[11px] bg-white/15 px-2.5 py-0.5 rounded-full">Espace sécurisé</span>
              </div>
              <h2 className="font-serif text-xl font-semibold">Bonjour {patient.firstName}</h2>
              <p className="text-xs text-sage-100 mt-0.5">{patient.primaryGoal}</p>
            </div>

            {/* Mobile Tabs */}
            <div className="grid grid-cols-4 border-b border-[#EFEBE1] dark:border-[#243631] bg-sand-50 dark:bg-[#121C19]">
              {(
                [
                  { id: 'menu', label: 'Menu', icon: UtensilsCrossed },
                  { id: 'journal', label: 'Journal', icon: Droplets },
                  { id: 'fiches', label: 'Fiches', icon: BookOpen },
                  { id: 'chat', label: 'Messages', icon: MessageSquare },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                const active = portalTab === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setPortalTab(t.id)}
                    className={`flex flex-col items-center gap-1 py-3 text-[11px] font-medium transition-colors border-b-2 ${
                      active
                        ? 'border-sage-600 text-sage-700 dark:text-sage-300 bg-white dark:bg-[#16221F]'
                        : 'border-transparent text-[#6B7C75]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            {/* Mobile Body */}
            <div className="p-4 max-h-[600px] overflow-y-auto space-y-4">
              {/* TAB 1: MENU & AUTO SHOPPING LIST */}
              {portalTab === 'menu' && (
                <>
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-sage-700 dark:text-sage-400">
                      Mon plan du jour · {activePlan.title}
                    </h3>
                    {activePlan.slots.map((slot) => (
                      <div key={slot.key} className="p-3.5 rounded-2xl bg-sand-50 dark:bg-[#1B2A26] border border-[#EAE5DA] dark:border-[#263933]">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-xs font-semibold">{slot.label}</span>
                          <span className="text-[10px] text-[#6B7C75]">{slot.timeHint}</span>
                        </div>
                        <ul className="space-y-1 text-xs text-[#2D3E37] dark:text-[#CBD7D2]">
                          {slot.items.map((it) => {
                            const food = findCiqualFood(it.foodId);
                            if (!food) return null;
                            return (
                              <li key={it.id} className="flex justify-between">
                                <span>{food.name}</span>
                                <span className="font-medium text-sage-700 dark:text-sage-400">{it.grams} g</span>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ))}
                  </div>

                  {/* Auto Shopping List */}
                  <div className="pt-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-sage-700 dark:text-sage-400 flex items-center gap-1.5 mb-2.5">
                      <ShoppingBasket className="w-3.5 h-3.5" /> Liste de courses automatique (3 jours)
                    </h3>
                    <div className="space-y-1.5">
                      {shoppingList.map((item) => {
                        const checked = !!checkedShopping[item.id];
                        return (
                          <button
                            key={item.id}
                            onClick={() => setCheckedShopping((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border text-left text-xs transition-colors ${
                              checked
                                ? 'bg-sage-50/50 dark:bg-sage-900/20 border-sage-200 dark:border-sage-800 line-through text-[#7E8F88]'
                                : 'bg-white dark:bg-[#131E1B] border-[#EAE5DA] dark:border-[#263933]'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <span
                                className={`w-4 h-4 rounded flex items-center justify-center border ${
                                  checked ? 'bg-sage-600 border-sage-600 text-white' : 'border-[#C8C2B5]'
                                }`}
                              >
                                {checked && <Check className="w-3 h-3" />}
                              </span>
                              {item.name}
                            </span>
                            <span className="font-medium">{item.grams} g</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {/* TAB 2: JOURNAL ALIMENTAIRE + HYDRATATION / SOMMEIL */}
              {portalTab === 'journal' && (
                <>
                  {/* Hydration & Sleep Widgets */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-2xl bg-sky-50/70 dark:bg-sky-900/20 border border-sky-200/70 dark:border-sky-800/40">
                      <div className="flex items-center justify-between text-xs font-semibold text-sky-900 dark:text-sky-200 mb-1">
                        <span className="flex items-center gap-1">
                          <Droplets className="w-3.5 h-3.5" /> Hydratation
                        </span>
                        <span>{hydrationPct}%</span>
                      </div>
                      <p className="text-base font-bold text-sky-800 dark:text-sky-100">
                        {(wellness.hydrationMl / 1000).toFixed(2)} L
                      </p>
                      <div className="h-1.5 rounded-full bg-white/80 dark:bg-sky-950 mt-1.5 mb-2 overflow-hidden">
                        <div className="h-full bg-sky-500 rounded-full transition-all" style={{ width: `${hydrationPct}%` }} />
                      </div>
                      <button
                        onClick={() => updateWellness({ hydrationMl: Math.min(3500, wellness.hydrationMl + 250) })}
                        className="w-full py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-semibold"
                      >
                        + 1 verre (250 ml)
                      </button>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-indigo-50/60 dark:bg-indigo-900/20 border border-indigo-200/60 dark:border-indigo-800/40">
                      <div className="flex items-center justify-between text-xs font-semibold text-indigo-900 dark:text-indigo-200 mb-1">
                        <span className="flex items-center gap-1">
                          <Moon className="w-3.5 h-3.5" /> Sommeil
                        </span>
                        <span>{wellness.sleepQuality}/5</span>
                      </div>
                      <p className="text-base font-bold text-indigo-900 dark:text-indigo-100">{wellness.sleepHours} h</p>
                      <input
                        type="range"
                        min={4}
                        max={10}
                        step={0.5}
                        value={wellness.sleepHours}
                        onChange={(e) => updateWellness({ sleepHours: parseFloat(e.target.value) })}
                        aria-label="Heures de sommeil"
                        className="w-full accent-indigo-600 mt-2"
                      />
                      <span className="text-[10px] text-[#6B7C75]">Ajustez votre nuit dernière</span>
                    </div>
                  </div>

                  {/* Add Meal Diary Entry */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!diaryText.trim()) return;
                      addDiaryEntry({
                        patientId: patient.id,
                        date: '2026-12-20',
                        time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
                        slot: diarySlot,
                        description: diaryText.trim(),
                        photoLabel: diaryPhoto || undefined,
                        satiety: diarySatiety,
                        mood: 'Partagé depuis le portail',
                      });
                      setDiaryText('');
                      setDiaryPhoto('');
                    }}
                    className="p-3.5 rounded-2xl bg-sand-50 dark:bg-[#1B2A26] border border-[#EAE5DA] dark:border-[#263933] space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold">Ajouter un repas au journal</span>
                      <select
                        value={diarySlot}
                        onChange={(e) => setDiarySlot(e.target.value as MealSlotKey)}
                        className="text-[11px] rounded-lg border border-[#DDD7C9] dark:border-[#2E433D] bg-white dark:bg-[#131E1B] px-2 py-1"
                      >
                        <option value="PETIT_DEJEUNER">Petit-déj</option>
                        <option value="DEJEUNER">Déjeuner</option>
                        <option value="COLLATION">Collation</option>
                        <option value="DINER">Dîner</option>
                      </select>
                    </div>
                    <textarea
                      rows={2}
                      value={diaryText}
                      onChange={(e) => setDiaryText(e.target.value)}
                      placeholder="Décrivez votre repas et votre ressenti (faim, satiété, digestion)..."
                      className="clinical-input text-xs resize-none"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setDiaryPhoto('photo-assiette-du-jour.jpg')}
                        className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg bg-white dark:bg-[#131E1B] border border-[#DDD7C9] dark:border-[#2E433D]"
                      >
                        <Camera className="w-3.5 h-3.5 text-sage-600" />
                        {diaryPhoto ? 'Photo jointe ✓' : 'Joindre photo'}
                      </button>
                      <div className="flex items-center gap-1 text-[11px]">
                        <span className="text-[#6B7C75]">Satiété:</span>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setDiarySatiety(n)}
                            className={`w-5 h-5 rounded-full text-[10px] font-semibold ${
                              diarySatiety >= n ? 'bg-sage-600 text-white' : 'bg-sand-200 dark:bg-[#243631]'
                            }`}
                          >
                            {n}
                          </button>
                        ))}
                      </div>
                    </div>
                    <button type="submit" className="clinical-btn-primary w-full !py-1.5 !text-xs">
                      Enregistrer dans mon journal
                    </button>
                  </form>

                  {/* Diary Feed */}
                  <div className="space-y-2.5">
                    {patientDiary.map((d) => (
                      <div key={d.id} className="p-3 rounded-xl border border-[#EAE5DA] dark:border-[#263933] text-xs space-y-1">
                        <div className="flex items-center justify-between text-[11px] text-[#6B7C75]">
                          <span className="font-semibold text-sage-700 dark:text-sage-400">
                            {d.slot.replace('_', ' ')} · {d.time}
                          </span>
                          <span>Satiété {d.satiety}/5</span>
                        </div>
                        <p className="text-[#182621] dark:text-[#EEF4F1] leading-relaxed">{d.description}</p>
                        {d.photoLabel && (
                          <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-md bg-sage-50 dark:bg-sage-900/30 text-sage-700 dark:text-sage-300">
                            <Camera className="w-3 h-3" /> {d.photoLabel}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              )}

              {/* TAB 3: EDUCATIONAL SHEETS */}
              {portalTab === 'fiches' && (
                <div className="space-y-3">
                  {patientSheets.map((s) => (
                    <article key={s.id} className="p-4 rounded-2xl bg-sand-50 dark:bg-[#1B2A26] border border-[#EAE5DA] dark:border-[#263933] space-y-2">
                      <span className="text-[10px] font-semibold uppercase text-sage-700 dark:text-sage-400">{s.category}</span>
                      <h3 className="text-sm font-semibold">{s.title}</h3>
                      <p className="text-xs text-[#4D5E57] dark:text-[#9FB2AA]">{s.summary}</p>
                      {s.sections.map((sec) => (
                        <div key={sec.heading} className="pt-1.5">
                          <p className="text-xs font-semibold mb-1">{sec.heading}</p>
                          <ul className="space-y-1 text-xs text-[#2D3E37] dark:text-[#CBD7D2]">
                            {sec.bullets.map((b) => (
                              <li key={b}>• {b}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </article>
                  ))}
                </div>
              )}

              {/* TAB 4: ASYNC SECURE MESSAGING */}
              {portalTab === 'chat' && (
                <div className="space-y-3">
                  <div className="p-3 rounded-xl bg-sage-50 dark:bg-sage-900/30 border border-sage-200 dark:border-sage-800 text-[11px] text-sage-900 dark:text-sage-100 flex items-start gap-2">
                    <Clock className="w-3.5 h-3.5 text-sage-700 flex-shrink-0 mt-0.5" />
                    <span>
                      <strong>Disponibilité de {practitioner.firstName} :</strong> {practitioner.messagingHours.days}, de{' '}
                      {practitioner.messagingHours.start} à {practitioner.messagingHours.end}.
                    </span>
                  </div>

                  <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                    {patientMessages.map((m) => (
                      <div
                        key={m.id}
                        className={`flex flex-col ${m.sender === 'PATIENT' ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                            m.sender === 'PATIENT'
                              ? 'bg-sage-600 text-white rounded-br-sm'
                              : 'bg-sand-100 dark:bg-[#1D2C28] text-[#182621] dark:text-[#EEF4F1] rounded-bl-sm'
                          }`}
                        >
                          {m.body}
                        </div>
                        <span className="text-[10px] text-[#6B7C75] mt-1">{m.timestamp}</span>
                      </div>
                    ))}
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      sendMessage(patient.id, senderMode, msgText);
                      setMsgText('');
                    }}
                    className="space-y-2 pt-2 border-t border-[#EFEBE1] dark:border-[#243631]"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#6B7C75]">Tester l’envoi en tant que :</span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => setSenderMode('PATIENT')}
                          className={`px-2 py-0.5 rounded-md font-medium ${
                            senderMode === 'PATIENT' ? 'bg-sage-600 text-white' : 'bg-sand-100 dark:bg-[#1D2C28]'
                          }`}
                        >
                          Patient
                        </button>
                        <button
                          type="button"
                          onClick={() => setSenderMode('PRACTITIONER')}
                          className={`px-2 py-0.5 rounded-md font-medium ${
                            senderMode === 'PRACTITIONER' ? 'bg-sage-600 text-white' : 'bg-sand-100 dark:bg-[#1D2C28]'
                          }`}
                        >
                          Praticien
                        </button>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <input
                        value={msgText}
                        onChange={(e) => setMsgText(e.target.value)}
                        placeholder="Écrire un message sécurisé..."
                        className="clinical-input text-xs"
                      />
                      <button type="submit" className="clinical-btn-primary !px-3" aria-label="Envoyer">
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Practitioner Configuration for Async Messaging Hours (5 cols) */}
        <div className="xl:col-span-5 space-y-5">
          <div className="clinical-card p-6 space-y-4">
            <h2 className="text-base font-semibold">Horaires de disponibilité messagerie</h2>
            <p className="text-xs text-[#6B7C75] dark:text-[#9FB2AA] leading-relaxed">
              Protégez votre équilibre vie pro / vie perso : ces horaires s’affichent automatiquement en haut de la messagerie patient.
            </p>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium mb-1">Jours de réponse</label>
                <input value={availDays} onChange={(e) => setAvailDays(e.target.value)} className="clinical-input" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Début</label>
                  <input type="time" value={availStart} onChange={(e) => setAvailStart(e.target.value)} className="clinical-input" />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Fin</label>
                  <input type="time" value={availEnd} onChange={(e) => setAvailEnd(e.target.value)} className="clinical-input" />
                </div>
              </div>
              <button
                onClick={() => updateMessagingHours(availStart, availEnd, availDays)}
                className="clinical-btn-primary w-full"
              >
                Enregistrer les horaires
              </button>
            </div>
          </div>

          <div className="clinical-card p-6 space-y-3">
            <h3 className="text-sm font-semibold">Synchronisation en temps réel</h3>
            <p className="text-xs text-[#4D5E57] dark:text-[#9FB2AA] leading-relaxed">
              Toute modification effectuée dans l’éditeur Ciqual (si le plan est partagé) ou toute fiche validée via le Copilote IA apparaît immédiatement dans ce portail patient, et la liste de courses est recalculée automatiquement.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
