'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  KeyRound,
  Lock,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { useDietia } from '@/context/DietiaContext';

export function ComplianceView() {
  const {
    practitioner,
    patients,
    auditLogs,
    togglePatientConsent,
    exportPatientRgpd,
    setTwoFactorModalOpen,
    resetDemoData,
  } = useDietia();

  const [selectedConsentPatient, setSelectedConsentPatient] = useState(patients[0]?.id || '');
  const patient = patients.find((p) => p.id === selectedConsentPatient) || patients[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold">Conformité RGPD, Hébergement HDS & Sécurité</h1>
          <p className="text-sm text-[#6B7C75] dark:text-[#9FB2AA]">
            Traçabilité des accès aux données de santé, registre des consentements patients et authentification forte 2FA
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={resetDemoData} className="clinical-btn-secondary !text-xs">
            <RotateCcw className="w-3.5 h-3.5" /> Réinitialiser la démo
          </button>
          <button onClick={() => setTwoFactorModalOpen(true)} className="clinical-btn-primary !text-xs">
            <KeyRound className="w-3.5 h-3.5" /> Vérifier la session 2FA
          </button>
        </div>
      </div>

      {/* Security Posture Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="clinical-card p-5 space-y-1.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sage-700 dark:text-sage-400">
            <ShieldCheck className="w-4 h-4" /> Hébergement HDS (Production)
          </span>
          <p className="text-sm font-semibold">Architecture prête HDS France</p>
          <p className="text-xs text-[#6B7C75] dark:text-[#9FB2AA]">
            Chiffrement AES-256 au repos, TLS 1.3 en transit, cloisonnement PostgreSQL RLS par identifiant praticien.
          </p>
        </div>

        <div className="clinical-card p-5 space-y-1.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sage-700 dark:text-sage-400">
            <Lock className="w-4 h-4" /> Authentification Forte (2FA)
          </span>
          <p className="text-sm font-semibold">
            {practitioner.totpEnabled ? 'TOTP activé pour le praticien' : 'À activer'}
          </p>
          <p className="text-xs text-[#6B7C75] dark:text-[#9FB2AA]">
            RPPS {practitioner.rpps} · Dernière vérification forte enregistrée dans le journal d’audit.
          </p>
        </div>

        <div className="clinical-card p-5 space-y-1.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sage-700 dark:text-sage-400">
            <CheckCircle2 className="w-4 h-4" /> Droits des personnes (RGPD)
          </span>
          <p className="text-sm font-semibold">Portabilité & effacement 1-clic</p>
          <p className="text-xs text-[#6B7C75] dark:text-[#9FB2AA]">
            Export structuré JSON (Art. 20) et suppression de dossier sur demande avec conservation légale des factures.
          </p>
        </div>
      </div>

      {/* Patient Consent Manager */}
      {patient && (
        <section className="clinical-card p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold">Registre des consentements patient</h2>
              <p className="text-xs text-[#6B7C75]">Chaque modification est horodatée et enregistrée dans le journal d’audit.</p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={patient.id}
                onChange={(e) => setSelectedConsentPatient(e.target.value)}
                className="clinical-input !w-auto !py-1.5 text-xs"
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.firstName} {p.lastName}
                  </option>
                ))}
              </select>
              <button onClick={() => exportPatientRgpd(patient.id)} className="clinical-btn-secondary !py-1.5 !text-xs">
                <Download className="w-3.5 h-3.5" /> Export Art. 20
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {patient.consents.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-3 p-4 rounded-xl bg-sand-50 dark:bg-[#1A2824] border border-[#EAE5DA] dark:border-[#263933]"
              >
                <div>
                  <p className="text-sm font-medium">{c.label}</p>
                  <p className="text-[11px] text-[#6B7C75]">
                    Version {c.version} · Mis à jour le {c.updatedAt}
                  </p>
                </div>
                <button
                  onClick={() => togglePatientConsent(patient.id, c.id)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                    c.granted
                      ? 'bg-sage-600 text-white'
                      : 'bg-sand-200 dark:bg-[#243631] text-[#4D5E57] dark:text-[#9FB2AA]'
                  }`}
                >
                  {c.granted ? 'Accordé' : 'Refusé'}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Immutable Audit Log */}
      <section className="clinical-card overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EFEBE1] dark:border-[#243631] flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold">Journal de traçabilité des accès (Audit Log)</h2>
            <p className="text-xs text-[#6B7C75]">Enregistrement en lecture seule des consultations, validations IA et actions RGPD</p>
          </div>
          <span className="text-xs font-mono text-[#6B7C75]">{auditLogs.length} événements</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-[#6B7C75] bg-sand-50 dark:bg-[#131E1B] border-b border-[#E5E0D5] dark:border-[#243631]">
                <th className="py-2.5 px-4 font-semibold">Horodatage</th>
                <th className="py-2.5 px-4 font-semibold">Acteur</th>
                <th className="py-2.5 px-4 font-semibold">Action</th>
                <th className="py-2.5 px-4 font-semibold">Dossier / Ressource</th>
                <th className="py-2.5 px-4 font-semibold">Catégorie</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE2] dark:divide-[#20302B]">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-3 px-4 font-mono text-[#6B7C75]">{log.timestamp}</td>
                  <td className="py-3 px-4 font-medium">{log.actor}</td>
                  <td className="py-3 px-4">{log.action}</td>
                  <td className="py-3 px-4 text-[#4D5E57] dark:text-[#9FB2AA]">
                    {log.patientName ? `${log.patientName} · ` : ''}
                    {log.resource}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        log.level === 'SECURITY'
                          ? 'bg-sky-50 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300'
                          : log.level === 'RGPD'
                          ? 'bg-sage-50 text-sage-700 dark:bg-sage-900/40 dark:text-sage-300'
                          : 'bg-sand-100 text-[#6B7C75] dark:bg-[#1D2C28]'
                      }`}
                    >
                      {log.level}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
