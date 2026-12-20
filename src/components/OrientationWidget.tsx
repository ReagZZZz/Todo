import { useState } from 'react';
import { ArrowRight, Calendar, CheckCircle2, Mail, RotateCcw } from 'lucide-react';
import { CONSULTATION_MOTIFS, PRACTICE, type ConsultationMotif } from '../data/practice';

interface OrientationWidgetProps {
  onSelectRecommendation: (motifLabel: string, modality: string) => void;
}

const MODALITIES = [
  { id: 'cabinet', label: `Au cabinet (${PRACTICE.district})` },
  { id: 'visio', label: 'En visio' },
  { id: 'indifferent', label: 'Peu importe' },
];

export function OrientationWidget({ onSelectRecommendation }: OrientationWidgetProps) {
  const [selectedMotif, setSelectedMotif] = useState<ConsultationMotif | null>(null);
  const [selectedModality, setSelectedModality] = useState<string | null>(null);

  const stepNumber = !selectedMotif ? 1 : !selectedModality ? 2 : 3;

  const handleReset = () => {
    setSelectedMotif(null);
    setSelectedModality(null);
  };

  return (
    <section className="orientation-wrap" aria-labelledby="orientation-heading">
      <div className="container">
        <div className="orientation-card">
          <div className="orientation-head">
            <div>
              <span className="eyebrow" style={{ marginBottom: 4 }}>
                Trouver la bonne consultation
              </span>
              <h2 id="orientation-heading" style={{ fontSize: 'clamp(1.35rem, 2.2vw, 1.75rem)' }}>
                {stepNumber === 1 && 'Qu’est-ce qui vous amène aujourd’hui ?'}
                {stepNumber === 2 && 'Vous préférez consulter comment ?'}
                {stepNumber === 3 && 'Voici ce que je vous conseille'}
              </h2>
            </div>
            <span className="orientation-step-indicator" aria-live="polite">
              {stepNumber === 1 && '1 / 2'}
              {stepNumber === 2 && '2 / 2'}
              {stepNumber === 3 && 'C’est noté'}
            </span>
          </div>

          {stepNumber === 1 && (
            <div className="orientation-options" role="group" aria-label="Motifs de consultation">
              {CONSULTATION_MOTIFS.map((motif) => (
                <button
                  key={motif.id}
                  type="button"
                  className="orientation-choice"
                  aria-pressed={false}
                  onClick={() => setSelectedMotif(motif)}
                >
                  <span>{motif.shortTitle}</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              ))}
            </div>
          )}

          {stepNumber === 2 && selectedMotif && (
            <div>
              <p style={{ margin: '0 0 16px', fontSize: '0.92rem', color: 'var(--ink-secondary)' }}>
                Sujet sélectionné : <strong style={{ color: 'var(--ink-primary)' }}>{selectedMotif.shortTitle}</strong>
              </p>
              <div className="orientation-options" role="group" aria-label="Format de consultation">
                {MODALITIES.map((mod) => (
                  <button
                    key={mod.id}
                    type="button"
                    className="orientation-choice"
                    aria-pressed={false}
                    onClick={() => setSelectedModality(mod.label)}
                  >
                    <span>{mod.label}</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                ))}
              </div>
              <button type="button" className="orientation-reset" style={{ marginTop: 14 }} onClick={handleReset}>
                ← Revenir au choix précédent
              </button>
            </div>
          )}

          {stepNumber === 3 && selectedMotif && selectedModality && (
            <div className="orientation-result" aria-live="polite">
              <div>
                <span className="orientation-result-label">
                  <CheckCircle2 size={14} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 5 }} aria-hidden="true" />
                  {selectedModality}
                </span>
                <h3>{selectedMotif.recommendedFormula}</h3>
                <p>
                  Motif à choisir sur l’agenda : <strong>{selectedMotif.bookingMotif}</strong> ({selectedMotif.recommendedPrice}).
                </p>
                <p className="orientation-result-meta">{selectedMotif.mutuelleTip}</p>
                <button type="button" className="orientation-reset" style={{ marginTop: 10 }} onClick={handleReset}>
                  <RotateCcw size={13} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 5 }} aria-hidden="true" />
                  Changer mon choix
                </button>
              </div>
              <div className="orientation-result-actions">
                <a
                  href={PRACTICE.bookingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary"
                >
                  <Calendar size={17} aria-hidden="true" />
                  Prendre RDV sur {PRACTICE.bookingPlatform}
                </a>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onSelectRecommendation(selectedMotif.bookingMotif, selectedModality)}
                >
                  <Mail size={15} aria-hidden="true" />
                  Me contacter d’abord
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
