'use client';

import React from 'react';
import { useDietia } from '@/context/DietiaContext';
import { AppShell } from '@/components/AppShell';
import { CommandPalette } from '@/components/CommandPalette';
import { AiCopilotDrawer } from '@/components/AiCopilotDrawer';
import { TwoFactorModal } from '@/components/TwoFactorModal';
import { DashboardView } from '@/components/DashboardView';
import { PatientsView } from '@/components/PatientsView';
import { PatientDetailView } from '@/components/PatientDetailView';
import { AgendaView } from '@/components/AgendaView';
import { MealPlanEditorView } from '@/components/MealPlanEditorView';
import { BillingView } from '@/components/BillingView';
import { AutomationsView } from '@/components/AutomationsView';
import { PatientPortalView } from '@/components/PatientPortalView';
import { ComplianceView } from '@/components/ComplianceView';

export default function HomePage() {
  const { activeSection, selectedPatientId } = useDietia();

  const renderContent = () => {
    if (activeSection === 'patients' && selectedPatientId) {
      return <PatientDetailView />;
    }
    switch (activeSection) {
      case 'dashboard':
        return <DashboardView />;
      case 'patients':
        return <PatientsView />;
      case 'agenda':
        return <AgendaView />;
      case 'plans':
        return <MealPlanEditorView />;
      case 'billing':
        return <BillingView />;
      case 'automations':
        return <AutomationsView />;
      case 'portal':
        return <PatientPortalView />;
      case 'compliance':
        return <ComplianceView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <>
      <AppShell>{renderContent()}</AppShell>
      <CommandPalette />
      <AiCopilotDrawer />
      <TwoFactorModal />
    </>
  );
}
