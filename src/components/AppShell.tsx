'use client';

import React, { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Cloud,
  Leaf,
  Menu,
  Moon,
  Receipt,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Users,
  UtensilsCrossed,
  Workflow,
  X,
} from 'lucide-react';
import { useDietia } from '@/context/DietiaContext';
import { NavSection } from '@/types/dietia';

const NAV_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }>; badgeKey?: 'alerts' | 'unpaid' }[] = [
  { id: 'dashboard', label: 'Ma journée', icon: Sun },
  { id: 'patients', label: 'Patients', icon: Users, badgeKey: 'alerts' },
  { id: 'agenda', label: 'Agenda', icon: Calendar },
  { id: 'plans', label: 'Plans & Ciqual', icon: UtensilsCrossed },
  { id: 'billing', label: 'Facturation', icon: Receipt, badgeKey: 'unpaid' },
  { id: 'automations', label: 'Automatisations', icon: Workflow },
  { id: 'portal', label: 'Portail patient', icon: Smartphone },
  { id: 'compliance', label: 'RGPD & HDS', icon: ShieldCheck },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    activeSection,
    setActiveSection,
    closePatient,
    practitioner,
    patients,
    invoices,
    darkMode,
    toggleDarkMode,
    setCommandPaletteOpen,
    openCopilot,
    setTwoFactorModalOpen,
    saveStatus,
    lastSavedAt,
    toastMessage,
  } = useDietia();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const inactiveCount = patients.filter((p) => p.status === 'INACTIVE_ALERT').length;
  const unpaidCount = invoices.filter((i) => i.status === 'OVERDUE' || i.status === 'PENDING').length;

  const handleNav = (id: NavSection) => {
    closePatient();
    setActiveSection(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-[#FAF9F6] dark:bg-[#0F1715] text-[#182621] dark:text-[#EEF4F1]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white dark:bg-[#131E1B] border-r border-[#E5E0D5] dark:border-[#243631] no-print z-30">
        {/* Brand */}
        <div className="px-5 h-16 flex items-center justify-between border-b border-[#EFEBE1] dark:border-[#20302B]">
          <button onClick={() => handleNav('dashboard')} className="flex items-center gap-2.5 text-left group">
            <span className="w-9 h-9 rounded-xl bg-sage-600 text-white flex items-center justify-center shadow-sm group-hover:bg-sage-700 transition-colors">
              <Leaf className="w-5 h-5" />
            </span>
            <div>
              <span className="font-serif text-lg font-semibold tracking-tight block leading-none">Diétia</span>
              <span className="text-[11px] text-[#6B7C75] dark:text-[#8FA59C] font-medium">Espace Praticien</span>
            </div>
          </button>
          <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-sage-50 dark:bg-sage-900/40 text-sage-700 dark:text-sage-300 border border-sage-200 dark:border-sage-800">
            HDS
          </span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Navigation principale">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            const badge =
              item.badgeKey === 'alerts' && inactiveCount > 0
                ? inactiveCount
                : item.badgeKey === 'unpaid' && unpaidCount > 0
                ? unpaidCount
                : null;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? 'bg-sage-50 dark:bg-sage-900/45 text-sage-800 dark:text-sage-100 shadow-2xs'
                    : 'text-[#4D5E57] dark:text-[#9FB2AA] hover:bg-sand-100/80 dark:hover:bg-[#1B2A26] hover:text-[#182621] dark:hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`w-[18px] h-[18px] ${active ? 'text-sage-600 dark:text-sage-400' : 'text-[#6B7C75]'}`} />
                  {item.label}
                </span>
                {badge !== null && (
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                      item.badgeKey === 'alerts'
                        ? 'bg-terracotta-100 text-terracotta-600 dark:bg-terracotta-500/20 dark:text-orange-200'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Copilote IA shortcut card */}
        <div className="p-3 mx-3 mb-3 rounded-2xl bg-gradient-to-br from-sage-50 to-sand-100 dark:from-[#1B2C27] dark:to-[#16221F] border border-sage-200/80 dark:border-[#2A3F39]">
          <div className="flex items-center gap-2 text-xs font-semibold text-sage-800 dark:text-sage-200 mb-1">
            <Sparkles className="w-3.5 h-3.5 text-terracotta-500" />
            Copilote Clinique IA
          </div>
          <p className="text-[11px] text-[#4D5E57] dark:text-[#9FB2AA] leading-relaxed mb-2.5">
            Synthèses de consultation & fiches patients validées par vos soins.
          </p>
          <button
            onClick={() => openCopilot('synthesis')}
            className="w-full py-1.5 px-3 rounded-lg bg-sage-600 hover:bg-sage-700 text-white text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
          >
            Ouvrir le copilote
            <kbd className="text-[10px] opacity-80 bg-white/15 px-1.5 py-0.2 rounded">⌘J</kbd>
          </button>
        </div>

        {/* Practitioner Profile + 2FA */}
        <div className="p-3 border-t border-[#EFEBE1] dark:border-[#20302B]">
          <button
            onClick={() => setTwoFactorModalOpen(true)}
            className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-sand-100 dark:hover:bg-[#1D2C28] transition-colors text-left"
          >
            <div className="w-9 h-9 rounded-full bg-sage-700 text-white font-semibold text-xs flex items-center justify-center flex-shrink-0">
              CM
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold truncate">
                {practitioner.firstName} {practitioner.lastName}
              </p>
              <p className="text-[11px] text-sage-700 dark:text-sage-400 flex items-center gap-1 truncate">
                <ShieldCheck className="w-3 h-3 flex-shrink-0" /> 2FA TOTP actif
              </p>
            </div>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden bg-black/40 no-print" onClick={() => setMobileMenuOpen(false)}>
          <div
            className="w-72 max-w-[85vw] h-full bg-white dark:bg-[#131E1B] p-4 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-[#EFEBE1] dark:border-[#243631]">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-sage-600 text-white flex items-center justify-center">
                  <Leaf className="w-4 h-4" />
                </span>
                <span className="font-serif text-lg font-semibold">Diétia</span>
              </div>
              <button onClick={() => setMobileMenuOpen(false)} className="p-1.5 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium ${
                      active ? 'bg-sage-50 dark:bg-sage-900/40 text-sage-800 dark:text-sage-100' : 'text-[#4D5E57] dark:text-[#9FB2AA]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-20 h-16 bg-[#FAF9F6]/90 dark:bg-[#0F1715]/90 backdrop-blur-md border-b border-[#E5E0D5] dark:border-[#243631] px-4 lg:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 flex-1 max-w-lg">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[#E5E0D5] dark:border-[#283B36] bg-white dark:bg-[#16221F]"
              aria-label="Ouvrir le menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            <button
              onClick={() => setCommandPaletteOpen(true)}
              className="w-full flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl bg-white dark:bg-[#16221F] border border-[#E5E0D5] dark:border-[#283B36] hover:border-sage-400 dark:hover:border-sage-600 text-sm text-[#6B7C75] dark:text-[#9FB2AA] transition-colors shadow-2xs"
            >
              <span className="flex items-center gap-2.5 truncate">
                <Search className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">Accéder à un dossier patient ou une action...</span>
              </span>
              <kbd className="hidden sm:inline-flex items-center gap-0.5 text-[11px] font-medium px-2 py-0.5 rounded-md bg-sand-100 dark:bg-[#1D2C28] text-[#4D5E57] dark:text-[#9FB2AA] border border-[#E5E0D5] dark:border-[#2E433D]">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Local-first auto-save status */}
            <div
              className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-[#16221F] border border-[#E5E0D5] dark:border-[#283B36] text-xs text-[#4D5E57] dark:text-[#9FB2AA]"
              title="Architecture local-first : chaque note et portion est enregistrée instantanément"
            >
              {saveStatus === 'SAVING' ? (
                <>
                  <Cloud className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
                  <span>Enregistrement...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-sage-600 dark:text-sage-400" />
                  <span>Sauvegardé · {lastSavedAt}</span>
                </>
              )}
            </div>

            <button
              onClick={() => openCopilot('synthesis')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sage-600 hover:bg-sage-700 text-white text-xs sm:text-sm font-medium shadow-xs transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              <span className="hidden sm:inline">Copilote IA</span>
            </button>

            <button
              onClick={toggleDarkMode}
              className="p-2 rounded-xl bg-white dark:bg-[#16221F] border border-[#E5E0D5] dark:border-[#283B36] text-[#4D5E57] dark:text-[#9FB2AA] hover:text-[#182621] dark:hover:text-white transition-colors"
              aria-label={darkMode ? 'Passer en mode clair' : 'Passer en mode sombre'}
              title={darkMode ? 'Mode clair' : 'Mode sombre'}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>

      {/* Live Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#182621] dark:bg-sage-700 text-white text-sm font-medium shadow-xl border border-white/10 no-print"
        >
          <CheckCircle2 className="w-4 h-4 text-sage-300 flex-shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
