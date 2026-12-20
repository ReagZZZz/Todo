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
        text: 'Merci de cocher la case de consentement avant d’envoyer votre message.',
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
          text: data?.error || 'Impossible d’envoyer le message pour le moment. Vous pouvez aussi m’appeler directement.',
        });
      } else {
        setFeedback({
          type: 'success',
          text: data?.summary || 'Message bien reçu. Je vous réponds sous 24 à 48h ouvrées.',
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
        text: 'Connexion indisponible. Vous pouvez appeler le cabinet ou réserver directement sur Doctolib.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="section">
      <div className="container">
        <div className="section-header reveal">
          <span className="eyebrow">Contact</span>
          <h2>Me contacter ou prendre rendez-vous</h2>
          <p>
            Une question avant de réserver, ou besoin d’un créneau en dehors des horaires affichés ? Écrivez-moi
            ici ou appelez directement le cabinet.
          </p>
        </div>

        <div className="contact-grid">
          <aside className="contact-direct-card reveal">
            <div>
              <h3>Prendre rendez-vous en ligne</h3>
              <p style={{ marginTop: 8 }}>
                Les créneaux au cabinet ({PRACTICE.district}) et en visio sont mis à jour en temps réel sur{' '}
                {PRACTICE.bookingPlatform}.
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
              Réserver sur {PRACTICE.bookingPlatform}
            </a>

            <div className="direct-links">
              <a href={PRACTICE.phoneHref} className="direct-link-row">
                <Phone size={18} aria-hidden="true" />
                <span>
                  <strong style={{ display: 'block' }}>{PRACTICE.phoneDisplay}</strong>
                  <small style={{ opacity: 0.8 }}>Laissez un message si je suis en consultation</small>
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
                Merci de ne pas envoyer de résultats médicaux ou d’ordonnances par formulaire : nous les regarderons
                ensemble en consultation.
              </span>
            </p>
          </aside>

          <form className="contact-form-card reveal" onSubmit={handleSubmit} noValidate>
            <h3 style={{ marginBottom: 18 }}>M’écrire un message</h3>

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
                  <option value="En visio">En visio</option>
                  <option value="Peu importe">Peu importe</option>
                </select>
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="contact-motif">Sujet de votre demande *</label>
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
                <option value="Demande de créneau sur mesure">Demande de créneau sur mesure</option>
                <option value="Question sur le tarif étudiant / mutuelle">Question sur le tarif étudiant / mutuelle</option>
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="contact-message">Votre message *</label>
              <textarea
                id="contact-message"
                name="message"
                rows={4}
                required
                placeholder="Dites-moi en quelques mots ce que vous recherchez ou les créneaux qui vous arrangent."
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
                J’accepte que mes coordonnées soient utilisées uniquement par {PRACTICE.fullName} pour répondre à
                ma demande, conformément à la{' '}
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
              {submitting ? 'Envoi en cours…' : 'Envoyer mon message'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
