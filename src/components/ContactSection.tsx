import { useEffect, useState, type FormEvent } from 'react';
import { Calendar, CheckCircle2, Mail, Phone, Send, ShieldCheck } from 'lucide-react';
import { CONSULTATION_MOTIFS, PRACTICE } from '../data/practice';

interface ContactSectionProps {
  preselectedMotif: string;
  preselectedModality: string;
  onOpenPrivacy: () => void;
}

export function ContactSection({
  preselectedMotif,
  preselectedModality,
  onOpenPrivacy,
}: ContactSectionProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [motif, setMotif] = useState(CONSULTATION_MOTIFS[0].bookingMotif);
  const [modality, setModality] = useState(`Au cabinet (${PRACTICE.district})`);
  const [message, setMessage] = useState('');
  const [rgpdConsent, setRgpdConsent] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (preselectedMotif) setMotif(preselectedMotif);
  }, [preselectedMotif]);

  useEffect(() => {
    if (preselectedModality) setModality(preselectedModality);
  }, [preselectedModality]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!rgpdConsent) {
      setFeedback({
        type: 'error',
        text: 'Merci de cocher la case de consentement RGPD avant d’envoyer votre message.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          email,
          phone,
          motif,
          modality,
          message,
          rgpdConsent,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: data?.error || 'Une erreur est survenue lors de l’envoi. Vous pouvez aussi me joindre par téléphone.',
        });
      } else {
        setFeedback({
          type: 'success',
          text: data?.summary || 'Votre demande a bien été transmise. Je vous répondrai sous 24 à 48h ouvrées.',
        });
        setFullName('');
        setEmail('');
        setPhone('');
        setMessage('');
        setRgpdConsent(false);
      }
    } catch {
      setFeedback({
        type: 'error',
        text: 'Connexion momentanément indisponible. Vous pouvez appeler directement le cabinet ou réserver sur Doctolib.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="section">
      <div className="container">
        <div className="section-header reveal">
          <span className="eyebrow">Contact &amp; Prise de rendez-vous</span>
          <h2>Prenons le temps d’échanger sur vos besoins</h2>
          <p>
            Réservez directement votre créneau en ligne en 1 minute, ou envoyez-moi une question préalable
            sur le déroulement d’un bilan.
          </p>
        </div>

        <div className="contact-grid">
          <aside className="contact-direct-card reveal">
            <div>
              <h3>Réservation rapide en ligne</h3>
              <p style={{ marginTop: 8 }}>
                Accédez aux disponibilités en temps réel au cabinet ({PRACTICE.district}) ou en téléconsultation
                partout en France.
              </p>
            </div>

            <a
              href={PRACTICE.bookingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-terracotta"
              style={{ width: '100%' }}
            >
              <Calendar size={18} aria-hidden="true" />
              Prendre rendez-vous sur {PRACTICE.bookingPlatform}
            </a>

            <div className="direct-links">
              <a href={PRACTICE.phoneHref} className="direct-link-row">
                <Phone size={18} aria-hidden="true" />
                <span>
                  <strong style={{ display: 'block' }}>{PRACTICE.phoneDisplay}</strong>
                  <small style={{ opacity: 0.8 }}>Ligne directe du cabinet (appel cliquable)</small>
                </span>
              </a>
              <a href={`mailto:${PRACTICE.email}`} className="direct-link-row">
                <Mail size={18} aria-hidden="true" />
                <span style={{ wordBreak: 'break-word' }}>
                  <strong style={{ display: 'block' }}>{PRACTICE.email}</strong>
                  <small style={{ opacity: 0.8 }}>Réponse sous 24 à 48h ouvrées</small>
                </span>
              </a>
            </div>

            <p style={{ fontSize: '0.82rem', opacity: 0.82, display: 'flex', gap: 8, alignItems: 'flex-start' }}>
              <ShieldCheck size={16} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
              <span>
                Confidentialité médicale : merci de ne pas transmettre de résultats d’examens ou de données médicales
                sensibles par formulaire ou e-mail non chiffré.
              </span>
            </p>
          </aside>

          <form className="contact-form-card reveal" onSubmit={handleSubmit} noValidate>
            <h3 style={{ marginBottom: 18 }}>Envoyer un message au cabinet</h3>

            {feedback && (
              <div
                className={`form-feedback ${feedback.type}`}
                role={feedback.type === 'error' ? 'alert' : 'status'}
              >
                {feedback.type === 'success' && (
                  <CheckCircle2 size={16} style={{ display: 'inline', verticalAlign: '-3px', marginRight: 6 }} aria-hidden="true" />
                )}
                {feedback.text}
              </div>
            )}

            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="contact-name">Prénom et nom *</label>
                <input
                  id="contact-name"
                  name="fullName"
                  type="text"
                  required
                  autoComplete="name"
                  placeholder="Ex. Camille Laurent"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label htmlFor="contact-email">Adresse e-mail *</label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="camille@exemple.fr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="contact-phone">Téléphone (optionnel)</label>
                <input
                  id="contact-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="06 12 34 56 78"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label htmlFor="contact-modality">Format souhaité</label>
                <select
                  id="contact-modality"
                  name="modality"
                  value={modality}
                  onChange={(e) => setModality(e.target.value)}
                >
                  <option value={`Au cabinet (${PRACTICE.district})`}>Au cabinet ({PRACTICE.district})</option>
                  <option value="En téléconsultation (visio)">En téléconsultation (visio)</option>
                  <option value="Peu m’importe / mixte">Peu m’importe / mixte</option>
                </select>
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="contact-motif">Motif de votre demande *</label>
              <select
                id="contact-motif"
                name="motif"
                value={motif}
                onChange={(e) => setMotif(e.target.value)}
              >
                {CONSULTATION_MOTIFS.map((m) => (
                  <option key={m.id} value={m.bookingMotif}>
                    {m.bookingMotif}
                  </option>
                ))}
                <option value="Question générale / Mutuelle">Question générale / Mutuelle</option>
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="contact-message">Votre message *</label>
              <textarea
                id="contact-message"
                name="message"
                rows={4}
                required
                placeholder="Précisez en quelques lignes votre objectif ou vos disponibilités souhaitées (sans données médicales détaillées)."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>

            <label className="form-checkbox" htmlFor="contact-rgpd">
              <input
                id="contact-rgpd"
                type="checkbox"
                checked={rgpdConsent}
                onChange={(e) => setRgpdConsent(e.target.checked)}
                required
              />
              <span>
                J’accepte que les informations saisies soient utilisées uniquement par {PRACTICE.fullName} pour
                répondre à ma demande de contact, conformément à la{' '}
                <button
                  type="button"
                  onClick={onOpenPrivacy}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    color: 'var(--sage-deep)',
                    textDecoration: 'underline',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  politique de confidentialité (RGPD)
                </button>
                . *
              </span>
            </label>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <Send size={16} aria-hidden="true" />
              {submitting ? 'Envoi en cours…' : 'Envoyer ma demande'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
