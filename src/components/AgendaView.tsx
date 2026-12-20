'use client';

import React, { useState } from 'react';
import {
  Bell,
  Calendar,
  CheckCircle2,
  MapPin,
  Plus,
  UserX,
  Video,
  XCircle,
} from 'lucide-react';
import { useDietia } from '@/context/DietiaContext';
import { AppointmentStatus } from '@/types/dietia';

export function AgendaView() {
  const {
    appointments,
    patients,
    addAppointment,
    updateAppointmentStatus,
    sendAppointmentReminder,
    openPatient,
  } = useDietia();

  const [showNew, setShowNew] = useState(false);
  const [patientId, setPatientId] = useState(patients[0]?.id || '');
  const [date, setDate] = useState('2026-12-21');
  const [startTime, setStartTime] = useState('14:00');
  const [channel, setChannel] = useState<'IN_PERSON' | 'VIDEO'>('VIDEO');
  const [type, setType] = useState<'Bilan initial' | 'Suivi' | 'Téléconsultation' | 'Couple / Famille'>('Suivi');
  const [notes, setNotes] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId) return;
    const [hh, mm] = startTime.split(':').map(Number);
    const totalEnd = hh * 60 + mm + 45;
    const endTime = `${String(Math.floor(totalEnd / 60)).padStart(2, '0')}:${String(totalEnd % 60).padStart(2, '0')}`;
    addAppointment({
      patientId,
      date,
      startTime,
      endTime,
      channel,
      type,
      status: 'CONFIRMED',
      reminderEmailSent: true,
      reminderSmsSent: false,
      notes,
    });
    setShowNew(false);
    setNotes('');
  };

  const statusBadge: Record<AppointmentStatus, { label: string; cls: string }> = {
    CONFIRMED: { label: 'Confirmé', cls: 'bg-sage-50 text-sage-700 dark:bg-sage-900/40 dark:text-sage-300' },
    COMPLETED: { label: 'Réalisé', cls: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300' },
    CANCELLED: { label: 'Annulé', cls: 'bg-sand-100 text-[#6B7C75] dark:bg-[#1D2C28] dark:text-[#9FB2AA]' },
    NO_SHOW: { label: 'Absence (No-show)', cls: 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300' },
  };

  const dates = Array.from(new Set(appointments.map((a) => a.date))).sort();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold">Agenda & Téléconsultations</h1>
          <p className="text-sm text-[#6B7C75] dark:text-[#9FB2AA]">
            Gestion des créneaux cabinet/visio, rappels automatiques Email & SMS, suivi des absences
          </p>
        </div>
        <button onClick={() => setShowNew((v) => !v)} className="clinical-btn-primary">
          <Plus className="w-4 h-4" /> Nouveau rendez-vous
        </button>
      </div>

      {showNew && (
        <form onSubmit={handleAdd} className="clinical-card p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
          <div className="lg:col-span-2">
            <label className="block text-xs font-medium mb-1">Patient</label>
            <select value={patientId} onChange={(e) => setPatientId(e.target.value)} className="clinical-input">
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.firstName} {p.lastName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Date</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="clinical-input" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Heure</label>
            <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="clinical-input" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Canal</label>
            <select value={channel} onChange={(e) => setChannel(e.target.value as 'IN_PERSON' | 'VIDEO')} className="clinical-input">
              <option value="IN_PERSON">Présentiel (Cabinet)</option>
              <option value="VIDEO">Téléconsultation (Visio)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Type</label>
            <select value={type} onChange={(e) => setType(e.target.value as typeof type)} className="clinical-input">
              <option value="Suivi">Suivi (45 min)</option>
              <option value="Bilan initial">Bilan initial (60 min)</option>
              <option value="Téléconsultation">Téléconsultation</option>
              <option value="Couple / Famille">Couple / Famille</option>
            </select>
          </div>
          <div className="sm:col-span-2 lg:col-span-4">
            <label className="block text-xs font-medium mb-1">Note de préparation (optionnel)</label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: Revoir le bilan biologique + ajuster les collations"
              className="clinical-input"
            />
          </div>
          <div className="lg:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setShowNew(false)} className="clinical-btn-secondary">
              Annuler
            </button>
            <button type="submit" className="clinical-btn-primary">
              Planifier
            </button>
          </div>
        </form>
      )}

      {/* Grouped by Date */}
      <div className="space-y-5">
        {dates.map((d) => {
          const dayApts = appointments.filter((a) => a.date === d);
          const formattedDate = new Date(d).toLocaleDateString('fr-FR', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          });
          return (
            <section key={d} className="clinical-card p-5">
              <h2 className="text-sm font-semibold capitalize flex items-center gap-2 mb-4 text-sage-800 dark:text-sage-200">
                <Calendar className="w-4 h-4 text-sage-600" />
                {formattedDate}
                {d === '2026-12-20' && (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-sage-600 text-white">Aujourd’hui</span>
                )}
              </h2>

              <div className="space-y-3">
                {dayApts.map((apt) => {
                  const patient = patients.find((p) => p.id === apt.patientId);
                  if (!patient) return null;
                  const badge = statusBadge[apt.status];
                  return (
                    <div
                      key={apt.id}
                      className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-4 rounded-xl bg-sand-50/70 dark:bg-[#1A2824] border border-[#EAE5DA] dark:border-[#263933]"
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="font-mono text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#131E1B] border border-[#E5E0D5] dark:border-[#283B36]">
                          {apt.startTime} – {apt.endTime}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              onClick={() => openPatient(patient.id, 'suivi')}
                              className="font-semibold text-sm hover:text-sage-700"
                            >
                              {patient.firstName} {patient.lastName}
                            </button>
                            <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${badge.cls}`}>{badge.label}</span>
                            <span className="inline-flex items-center gap-1 text-xs text-[#4D5E57] dark:text-[#9FB2AA]">
                              {apt.channel === 'VIDEO' ? <Video className="w-3.5 h-3.5 text-sky-600" /> : <MapPin className="w-3.5 h-3.5 text-sage-600" />}
                              {apt.channel === 'VIDEO' ? 'Visio sécurisée' : 'Cabinet Lyon 6e'}
                            </span>
                          </div>
                          {apt.notes && <p className="text-xs text-[#6B7C75] dark:text-[#9FB2AA] mt-1">{apt.notes}</p>}
                          <div className="flex items-center gap-3 mt-1.5 text-[11px] text-[#6B7C75]">
                            <span>Rappel Email : {apt.reminderEmailSent ? '✓ Envoyé' : 'En attente'}</span>
                            <span>Rappel SMS : {apt.reminderSmsSent ? '✓ Envoyé' : 'En attente'}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {apt.status === 'CONFIRMED' && (
                          <>
                            <button
                              onClick={() => sendAppointmentReminder(apt.id)}
                              className="clinical-btn-secondary !py-1.5 !px-2.5 !text-xs"
                              title="Envoyer un rappel SMS/Email"
                            >
                              <Bell className="w-3.5 h-3.5" /> Rappel
                            </button>
                            <button
                              onClick={() => updateAppointmentStatus(apt.id, 'COMPLETED')}
                              className="clinical-btn-secondary !py-1.5 !px-2.5 !text-xs text-sage-700"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Réalisé
                            </button>
                            <button
                              onClick={() => updateAppointmentStatus(apt.id, 'NO_SHOW')}
                              className="clinical-btn-secondary !py-1.5 !px-2.5 !text-xs text-red-600"
                            >
                              <UserX className="w-3.5 h-3.5" /> Absent
                            </button>
                            <button
                              onClick={() => updateAppointmentStatus(apt.id, 'CANCELLED')}
                              className="clinical-btn-secondary !py-1.5 !px-2.5 !text-xs"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Annuler
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
