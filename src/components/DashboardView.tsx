'use client';

import React from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  MapPin,
  MessageSquare,
  Receipt,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
  Video,
} from 'lucide-react';
import { useDietia } from '@/context/DietiaContext';

function daysSince(dateStr: string): number {
  const ref = new Date('2026-12-20').getTime();
  const d = new Date(dateStr).getTime();
  return Math.max(0, Math.round((ref - d) / 86400000));
}

export function DashboardView() {
  const {
    practitioner,
    patients,
    appointments,
    invoices,
    tasks,
    toggleTask,
    openPatient,
    setActiveSection,
    openCopilot,
    updateAppointmentStatus,
  } = useDietia();

  const todayAppointments = appointments.filter((a) => a.date === '2026-12-20');
  const inactivePatients = patients.filter((p) => p.status === 'INACTIVE_ALERT' || daysSince(p.lastConsultationDate) > 30);
  const activePatientsCount = patients.filter((p) => p.status !== 'ARCHIVED').length;
  const paidRevenue = invoices.filter((i) => i.status === 'PAID').reduce((s, i) => s + i.amountEur, 0);
  const pendingRevenue = invoices.filter((i) => i.status !== 'PAID').reduce((s, i) => s + i.amountEur, 0);
  const openTasksCount = tasks.filter((t) => !t.done).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-sage-700 dark:text-sage-400 mb-1">
            Dimanche 20 décembre 2026 · {practitioner.cabinetName}
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-[#182621] dark:text-[#EEF4F1]">
            Bonjour {practitioner.firstName}, voici votre journée
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button onClick={() => setActiveSection('plans')} className="clinical-btn-secondary">
            Éditeur Ciqual
          </button>
          <button onClick={() => openCopilot('synthesis')} className="clinical-btn-primary">
            <Sparkles className="w-4 h-4" />
            Rédiger un compte rendu
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="clinical-card p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[#6B7C75] dark:text-[#9FB2AA]">Consultations du jour</span>
            <span className="w-8 h-8 rounded-xl bg-sage-50 dark:bg-sage-900/40 text-sage-700 dark:text-sage-300 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-semibold">{todayAppointments.length}</p>
          <p className="text-xs text-[#6B7C75] dark:text-[#9FB2AA] mt-1">
            {todayAppointments.filter((a) => a.channel === 'IN_PERSON').length} cabinet ·{' '}
            {todayAppointments.filter((a) => a.channel === 'VIDEO').length} visio
          </p>
        </div>

        <div className="clinical-card p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[#6B7C75] dark:text-[#9FB2AA]">File active patients</span>
            <span className="w-8 h-8 rounded-xl bg-sage-50 dark:bg-sage-900/40 text-sage-700 dark:text-sage-300 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-semibold">{activePatientsCount}</p>
          <p className="text-xs text-sage-700 dark:text-sage-400 mt-1 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> {patients.filter((p) => p.portalActive).length} portails patients actifs
          </p>
        </div>

        <div className="clinical-card p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[#6B7C75] dark:text-[#9FB2AA]">Honoraires encaissés</span>
            <span className="w-8 h-8 rounded-xl bg-sage-50 dark:bg-sage-900/40 text-sage-700 dark:text-sage-300 flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-semibold">{paidRevenue} €</p>
          <p className="text-xs text-[#6B7C75] dark:text-[#9FB2AA] mt-1">
            {pendingRevenue > 0 ? `${pendingRevenue} € en attente · Sans TVA` : 'Tout encaissé · Sans TVA'}
          </p>
        </div>

        <div className="clinical-card p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[#6B7C75] dark:text-[#9FB2AA]">Alertes suivi (&gt; 30 j)</span>
            <span className="w-8 h-8 rounded-xl bg-terracotta-50 dark:bg-terracotta-500/20 text-terracotta-600 dark:text-orange-200 flex items-center justify-center">
              <AlertCircle className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-semibold">{inactivePatients.length}</p>
          <p className="text-xs text-terracotta-600 dark:text-orange-300 mt-1">
            {openTasksCount} tâche{openTasksCount > 1 ? 's' : ''} en attente aujourd’hui
          </p>
        </div>
      </div>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Today's Appointments (2 cols) */}
        <section className="xl:col-span-2 clinical-card p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold">Rendez-vous du jour</h2>
              <p className="text-xs text-[#6B7C75] dark:text-[#9FB2AA]">
                Accès en 1 clic au dossier clinique et à la prise de notes instantanée
              </p>
            </div>
            <button
              onClick={() => setActiveSection('agenda')}
              className="text-xs font-medium text-sage-700 dark:text-sage-400 hover:underline flex items-center gap-1"
            >
              Voir l’agenda <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {todayAppointments.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#6B7C75]">
              Aucune consultation planifiée aujourd’hui.
            </div>
          ) : (
            <div className="space-y-3">
              {todayAppointments.map((apt) => {
                const patient = patients.find((p) => p.id === apt.patientId);
                if (!patient) return null;
                const isDone = apt.status === 'COMPLETED';
                return (
                  <div
                    key={apt.id}
                    className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border transition-all ${
                      isDone
                        ? 'bg-sand-50/70 dark:bg-[#121C19] border-[#EAE5DA] dark:border-[#21312C] opacity-80'
                        : 'bg-white dark:bg-[#192723] border-[#E5E0D5] dark:border-[#2A3F39] hover:border-sage-400'
                    }`}
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="flex flex-col items-center justify-center px-2.5 py-1.5 rounded-lg bg-sage-50 dark:bg-sage-900/40 text-sage-800 dark:text-sage-200 font-mono text-xs font-semibold flex-shrink-0">
                        <span>{apt.startTime}</span>
                        <span className="text-[10px] font-normal opacity-75">{apt.endTime}</span>
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            onClick={() => openPatient(patient.id, 'suivi')}
                            className="font-semibold text-sm hover:text-sage-700 dark:hover:text-sage-300 text-left"
                          >
                            {patient.firstName} {patient.lastName}
                          </button>
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full ${
                              apt.channel === 'VIDEO'
                                ? 'bg-sky-50 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300'
                                : 'bg-sage-50 text-sage-700 dark:bg-sage-900/40 dark:text-sage-300'
                            }`}
                          >
                            {apt.channel === 'VIDEO' ? <Video className="w-3 h-3" /> : <MapPin className="w-3 h-3" />}
                            {apt.channel === 'VIDEO' ? 'Visio' : 'Cabinet'}
                          </span>
                          <span className="text-[11px] text-[#6B7C75] dark:text-[#9FB2AA]">{apt.type}</span>
                        </div>
                        <p className="text-xs text-[#4D5E57] dark:text-[#9FB2AA] mt-1 truncate">
                          {apt.notes || patient.primaryGoal}
                        </p>
                        {patient.allergies.length > 0 && (
                          <p className="text-[11px] text-terracotta-600 dark:text-orange-300 mt-1 font-medium">
                            Allergie : {patient.allergies.join(', ')}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0 self-end sm:self-center">
                      {!isDone ? (
                        <button
                          onClick={() => updateAppointmentStatus(apt.id, 'COMPLETED')}
                          className="text-xs px-2.5 py-1.5 rounded-lg border border-[#E5E0D5] dark:border-[#2E433D] hover:bg-sage-50 dark:hover:bg-sage-900/30 text-[#4D5E57] dark:text-[#9FB2AA] font-medium"
                          title="Marquer la consultation terminée"
                        >
                          Terminer
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-sage-700 dark:text-sage-400 px-2">
                          <UserCheck className="w-3.5 h-3.5" /> Réalisé
                        </span>
                      )}
                      <button
                        onClick={() => openPatient(patient.id, 'suivi')}
                        className="clinical-btn-primary !py-1.5 !px-3 !text-xs"
                      >
                        Ouvrir dossier
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right column: Tasks + Inactive Patient Alerts */}
        <div className="space-y-6">
          {/* Pending Tasks */}
          <section className="clinical-card p-5">
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="text-base font-semibold">Tâches en attente</h2>
              <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-sand-100 dark:bg-[#1D2C28] text-[#4D5E57] dark:text-[#9FB2AA]">
                {openTasksCount} restante{openTasksCount > 1 ? 's' : ''}
              </span>
            </div>
            <div className="space-y-2.5">
              {tasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-start gap-2.5 p-2.5 rounded-xl hover:bg-sand-50 dark:hover:bg-[#1C2A26] transition-colors"
                >
                  <button
                    onClick={() => toggleTask(task.id)}
                    className="mt-0.5 text-sage-600 dark:text-sage-400 flex-shrink-0"
                    aria-label={task.done ? 'Marquer non terminée' : 'Marquer terminée'}
                  >
                    {task.done ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4 text-[#93A49D]" />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <button
                      onClick={() => {
                        if (!task.patientId) return;
                        if (task.category === 'FACTURE') openPatient(task.patientId, 'facturation');
                        else if (task.category === 'MESSAGE') setActiveSection('portal');
                        else openPatient(task.patientId, 'suivi');
                      }}
                      className={`text-left text-xs font-medium leading-snug block ${
                        task.done ? 'line-through text-[#8FA199]' : 'text-[#182621] dark:text-[#EEF4F1] hover:text-sage-700'
                      }`}
                    >
                      {task.title}
                    </button>
                    <span className="text-[11px] text-[#6B7C75] dark:text-[#9FB2AA] flex items-center gap-1 mt-0.5">
                      {task.category === 'MESSAGE' ? <MessageSquare className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                      {task.dueLabel}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Inactive Patient Alerts (> 30 days) */}
          <section className="clinical-card p-5 border-terracotta-100 dark:border-terracotta-500/30">
            <div className="flex items-center gap-2 mb-3">
              <AlertCircle className="w-4 h-4 text-terracotta-500" />
              <h2 className="text-base font-semibold">Alertes de suivi (&gt; 30 jours)</h2>
            </div>
            <p className="text-xs text-[#6B7C75] dark:text-[#9FB2AA] mb-3.5">
              Patients sans consultation récente : une relance bienveillante favorise la continuité du suivi.
            </p>
            <div className="space-y-2.5">
              {inactivePatients.map((p) => {
                const days = daysSince(p.lastConsultationDate);
                return (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-2 p-3 rounded-xl bg-terracotta-50/60 dark:bg-terracotta-500/10 border border-terracotta-100 dark:border-terracotta-500/20"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">
                        {p.firstName} {p.lastName}
                      </p>
                      <p className="text-xs text-terracotta-600 dark:text-orange-300">
                        Dernier suivi il y a {days} jours
                      </p>
                    </div>
                    <button
                      onClick={() => openPatient(p.id, 'suivi')}
                      className="text-xs font-medium px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#1D2C28] border border-terracotta-100 dark:border-terracotta-500/30 hover:bg-terracotta-50 flex-shrink-0"
                    >
                      Dossier
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
