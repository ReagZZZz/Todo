'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  FileText,
  Receipt,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  User,
  UtensilsCrossed,
  Workflow,
  ArrowRight,
  X,
} from 'lucide-react';
import { useDietia } from '@/context/DietiaContext';
import { NavSection } from '@/types/dietia';

interface CommandItem {
  id: string;
  group: 'Patients' | 'Navigation' | 'Actions rapides';
  label: string;
  subtitle: string;
  icon: React.ReactNode;
  onSelect: () => void;
}

export function CommandPalette() {
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    patients,
    openPatient,
    setActiveSection,
    closePatient,
    openCopilot,
    exportInvoicesCsv,
    setTwoFactorModalOpen,
  } = useDietia();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (commandPaletteOpen) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [commandPaletteOpen]);

  const items = useMemo<CommandItem[]>(() => {
    const goSection = (s: NavSection) => () => {
      closePatient();
      setActiveSection(s);
      setCommandPaletteOpen(false);
    };

    const patientItems: CommandItem[] = patients.map((p) => ({
      id: `pat-${p.id}`,
      group: 'Patients',
      label: `${p.firstName} ${p.lastName}`,
      subtitle: `${p.primaryGoal} • ${p.age} ans`,
      icon: <User className="w-4 h-4 text-sage-600 dark:text-sage-400" />,
      onSelect: () => {
        openPatient(p.id, 'bilan');
        setCommandPaletteOpen(false);
      },
    }));

    const navItems: CommandItem[] = [
      {
        id: 'nav-dash',
        group: 'Navigation',
        label: 'Ma journée (Tableau de bord)',
        subtitle: 'RDV du jour, tâches et alertes > 30 jours',
        icon: <Sun className="w-4 h-4 text-sage-600" />,
        onSelect: goSection('dashboard'),
      },
      {
        id: 'nav-agenda',
        group: 'Navigation',
        label: 'Agenda & Téléconsultations',
        subtitle: 'Créneaux présentiel / visio et rappels',
        icon: <Calendar className="w-4 h-4 text-sage-600" />,
        onSelect: goSection('agenda'),
      },
      {
        id: 'nav-plans',
        group: 'Navigation',
        label: 'Éditeur de plans alimentaires (Ciqual)',
        subtitle: 'Calcul des macros, fibres, micronutriments & PDF',
        icon: <UtensilsCrossed className="w-4 h-4 text-sage-600" />,
        onSelect: goSection('plans'),
      },
      {
        id: 'nav-billing',
        group: 'Navigation',
        label: 'Facturation & Livre des recettes BNC',
        subtitle: 'Notes d’honoraires sans TVA (Art. 261-4-1° CGI)',
        icon: <Receipt className="w-4 h-4 text-sage-600" />,
        onSelect: goSection('billing'),
      },
      {
        id: 'nav-auto',
        group: 'Navigation',
        label: 'Automatisations inter-consultations',
        subtitle: 'Questionnaire J-3, bilan J+15, satisfaction',
        icon: <Workflow className="w-4 h-4 text-sage-600" />,
        onSelect: goSection('automations'),
      },
      {
        id: 'nav-portal',
        group: 'Navigation',
        label: 'Portail Patient (Aperçu mobile-first)',
        subtitle: 'Menus, liste de courses, journal & messagerie',
        icon: <Smartphone className="w-4 h-4 text-sage-600" />,
        onSelect: goSection('portal'),
      },
      {
        id: 'nav-compliance',
        group: 'Navigation',
        label: 'Conformité RGPD, HDS & Audit',
        subtitle: 'Consentements, traçabilité des accès et 2FA',
        icon: <ShieldCheck className="w-4 h-4 text-sage-600" />,
        onSelect: goSection('compliance'),
      },
    ];

    const quickItems: CommandItem[] = [
      {
        id: 'act-copilot-cr',
        group: 'Actions rapides',
        label: 'Ouvrir le Copilote IA — Compte rendu de consultation',
        subtitle: 'Structurer des notes brutes ou une dictée vocale (brouillon supervisé)',
        icon: <Sparkles className="w-4 h-4 text-terracotta-500" />,
        onSelect: () => {
          setCommandPaletteOpen(false);
          openCopilot('synthesis');
        },
      },
      {
        id: 'act-copilot-sheet',
        group: 'Actions rapides',
        label: 'Rédiger une fiche pédagogique patient avec le Copilote IA',
        subtitle: 'Vulgarisation clinique avec validation praticien',
        icon: <FileText className="w-4 h-4 text-terracotta-500" />,
        onSelect: () => {
          setCommandPaletteOpen(false);
          openCopilot('sheet');
        },
      },
      {
        id: 'act-export-csv',
        group: 'Actions rapides',
        label: 'Exporter la comptabilité BNC / Micro-BNC (CSV)',
        subtitle: 'Téléchargement immédiat du livre des recettes',
        icon: <Receipt className="w-4 h-4 text-sage-600" />,
        onSelect: () => {
          exportInvoicesCsv();
          setCommandPaletteOpen(false);
        },
      },
      {
        id: 'act-2fa',
        group: 'Actions rapides',
        label: 'Vérifier la session 2FA Praticien',
        subtitle: 'Authentification forte TOTP',
        icon: <ShieldCheck className="w-4 h-4 text-sage-600" />,
        onSelect: () => {
          setCommandPaletteOpen(false);
          setTwoFactorModalOpen(true);
        },
      },
    ];

    const all = [...patientItems, ...quickItems, ...navItems];
    if (!query.trim()) return all;
    const q = query.toLowerCase();
    return all.filter(
      (item) => item.label.toLowerCase().includes(q) || item.subtitle.toLowerCase().includes(q)
    );
  }, [patients, query, openPatient, setActiveSection, closePatient, openCopilot, exportInvoicesCsv, setCommandPaletteOpen, setTwoFactorModalOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!commandPaletteOpen) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (items.length ? (prev + 1) % items.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (items.length ? (prev - 1 + items.length) % items.length : 0));
    } else if (e.key === 'Enter' && items[activeIndex]) {
      e.preventDefault();
      items[activeIndex].onSelect();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 backdrop-blur-xs pt-[12vh] px-4 no-print"
      onClick={() => setCommandPaletteOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Barre de commande rapide"
    >
      <div
        className="w-full max-w-xl rounded-2xl bg-white dark:bg-[#16221F] border border-[#E5E0D5] dark:border-[#283B36] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#E5E0D5] dark:border-[#283B36]">
          <Search className="w-4 h-4 text-[#6B7C75]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un dossier patient, un écran ou une action rapide..."
            className="w-full bg-transparent text-sm text-[#182621] dark:text-[#EEF4F1] placeholder:text-[#7E8F88] focus:outline-none"
          />
          <button
            onClick={() => setCommandPaletteOpen(false)}
            className="p-1 rounded-lg text-[#6B7C75] hover:bg-sand-100 dark:hover:bg-[#1D2C28]"
            aria-label="Fermer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2">
          {items.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#6B7C75]">
              Aucun résultat pour « {query} ». Essayez un nom de patient ou « Ciqual ».
            </div>
          ) : (
            (['Patients', 'Actions rapides', 'Navigation'] as const).map((group) => {
              const groupItems = items.filter((i) => i.group === group);
              if (groupItems.length === 0) return null;
              return (
                <div key={group} className="mb-2">
                  <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#6B7C75]">
                    {group}
                  </div>
                  {groupItems.map((item) => {
                    const idx = items.indexOf(item);
                    const active = idx === activeIndex;
                    return (
                      <button
                        key={item.id}
                        onClick={item.onSelect}
                        onMouseEnter={() => setActiveIndex(idx)}
                        className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-colors ${
                          active
                            ? 'bg-sage-50 dark:bg-sage-900/40 text-sage-900 dark:text-sage-50'
                            : 'text-[#182621] dark:text-[#EEF4F1] hover:bg-sand-50 dark:hover:bg-[#1D2C28]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="flex-shrink-0 w-8 h-8 rounded-lg bg-sand-100 dark:bg-[#1D2C28] flex items-center justify-center">
                            {item.icon}
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">{item.label}</p>
                            <p className="text-xs text-[#6B7C75] dark:text-[#9FB2AA] truncate">{item.subtitle}</p>
                          </div>
                        </div>
                        <ArrowRight className={`w-4 h-4 flex-shrink-0 ${active ? 'text-sage-600' : 'text-transparent'}`} />
                      </button>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between px-4 py-2.5 bg-sand-50 dark:bg-[#111B18] border-t border-[#E5E0D5] dark:border-[#283B36] text-[11px] text-[#6B7C75]">
          <div className="flex items-center gap-3">
            <span>↑↓ Naviguer</span>
            <span>↵ Ouvrir</span>
            <span>Échap Fermer</span>
          </div>
          <span>Raccourci Copilote IA : Cmd+J</span>
        </div>
      </div>
    </div>
  );
}
