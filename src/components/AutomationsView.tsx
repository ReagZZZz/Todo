'use client';

import React from 'react';
import { CheckCircle2, Play, Workflow } from 'lucide-react';
import { useDietia } from '@/context/DietiaContext';

export function AutomationsView() {
  const { automations, toggleAutomation, triggerAutomationTest } = useDietia();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold">Automatisations & Suivi inter-consultations</h1>
        <p className="text-sm text-[#6B7C75] dark:text-[#9FB2AA]">
          Scénarios programmés bienveillants pour maintenir le lien entre deux rendez-vous sans charge administrative
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {automations.map((rule) => (
          <div key={rule.id} className="clinical-card p-6 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span
                    className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                      rule.enabled
                        ? 'bg-sage-50 dark:bg-sage-900/40 text-sage-700 dark:text-sage-300'
                        : 'bg-sand-100 dark:bg-[#1D2C28] text-[#7E8F88]'
                    }`}
                  >
                    <Workflow className="w-5 h-5" />
                  </span>
                  <div>
                    <h2 className="text-sm font-semibold">{rule.name}</h2>
                    <p className="text-xs text-sage-700 dark:text-sage-400 font-medium mt-0.5">{rule.triggerLabel}</p>
                  </div>
                </div>

                <button
                  onClick={() => toggleAutomation(rule.id)}
                  role="switch"
                  aria-checked={rule.enabled}
                  aria-label={`Activer ou désactiver ${rule.name}`}
                  className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ${
                    rule.enabled ? 'bg-sage-600' : 'bg-[#D6CCB9] dark:bg-[#2E433D]'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                      rule.enabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <p className="text-xs text-[#4D5E57] dark:text-[#9FB2AA] leading-relaxed">{rule.description}</p>
            </div>

            <div className="pt-4 border-t border-[#EFEBE1] dark:border-[#243631] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-4 text-xs text-[#6B7C75]">
                <span>
                  Canal : <strong className="text-[#182621] dark:text-[#EEF4F1]">{rule.channel}</strong>
                </span>
                <span>
                  Envoyés : <strong className="text-[#182621] dark:text-[#EEF4F1]">{rule.sentCount}</strong>
                </span>
                <span className="inline-flex items-center gap-1 text-sage-700 dark:text-sage-400 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" /> {rule.responseRatePct}% réponses
                </span>
              </div>

              <button onClick={() => triggerAutomationTest(rule.id)} className="clinical-btn-secondary !py-1.5 !px-3 !text-xs">
                <Play className="w-3 h-3" /> Tester l’envoi
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
