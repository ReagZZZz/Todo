'use client';

import React, { useState } from 'react';
import { ShieldCheck, KeyRound, Lock, CheckCircle2, X } from 'lucide-react';
import { useDietia } from '@/context/DietiaContext';

export function TwoFactorModal() {
  const { twoFactorModalOpen, setTwoFactorModalOpen, practitioner, verifyTwoFactorCode } = useDietia();
  const [code, setCode] = useState('482916');
  const [error, setError] = useState('');

  if (!twoFactorModalOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(code.trim())) {
      setError('Veuillez saisir un code TOTP à 6 chiffres.');
      return;
    }
    setError('');
    verifyTwoFactorCode();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4 no-print"
      onClick={() => setTwoFactorModalOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Authentification forte 2FA Praticien"
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white dark:bg-[#16221F] border border-[#E5E0D5] dark:border-[#283B36] shadow-2xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sage-100 dark:bg-sage-900/50 text-sage-700 dark:text-sage-300 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold">Authentification forte (2FA)</h2>
              <p className="text-xs text-[#6B7C75] dark:text-[#9FB2AA]">Accès sécurisé données de santé (HDS)</p>
            </div>
          </div>
          <button
            onClick={() => setTwoFactorModalOpen(false)}
            className="p-1.5 rounded-lg text-[#6B7C75] hover:bg-sand-100 dark:hover:bg-[#1D2C28]"
            aria-label="Fermer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-xl bg-sage-50 dark:bg-sage-900/25 border border-sage-200 dark:border-sage-800 p-3.5 mb-5 text-xs text-sage-900 dark:text-sage-100 space-y-1">
          <p className="font-medium flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-sage-600" />
            Session active vérifiée pour {practitioner.firstName} {practitioner.lastName}
          </p>
          <p className="text-[#4D5E57] dark:text-[#9FB2AA]">
            RPPS {practitioner.rpps} • Chiffrement TLS 1.3 & stockage HDS.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="totp-code" className="block text-xs font-medium text-[#4D5E57] dark:text-[#9FB2AA] mb-1.5">
              Code à usage unique (application d’authentification TOTP)
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-[#7E8F88] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="totp-code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                className="clinical-input pl-10 tracking-[0.35em] font-mono text-center text-base font-semibold"
                placeholder="000000"
              />
            </div>
            {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="inline-flex items-center gap-1.5 text-xs text-[#6B7C75]">
              <Lock className="w-3.5 h-3.5" /> Journalisé dans l’audit HDS
            </span>
            <button type="submit" className="clinical-btn-primary">
              Valider le code 2FA
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
