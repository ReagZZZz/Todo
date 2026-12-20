import { useEffect, useState, type FormEvent } from 'react';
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
        text: 'Pensez à cocher la case de consentement avant d’envoyer votre message.',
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
          text: data?.error || 'Le message n’a pas pu partir. Vous pouvez m’appeler directement au cabinet.',
        });
      } else {
        setFeedback({
          type: 'success',
          text: data?.summary || 'Merci, votre message est bien arrivé. Je vous réponds sous 24 à 48h.',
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
        text: 'Problème de connexion. Vous pouvez m’appeler ou réserver directement sur Doctolib.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="band">
      <div className="container">
        <div className="contact-grid">
          <div className="contact-details reveal">
            <div>
              <span className="kicker">Contact</span>
              <h2>Me contacter</h2>
              <p className="split-intro">
                Une question avant de vous lancer, ou besoin d’un créneau hors horaires habituels ? Écrivez-moi
                simplement ou passez un coup de fil.
              </p>
            </div>

            <div style={{ marginTop: 4 }}>
              <a
                href={PRACTICE.bookingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
              >
                Prendre rendez-vous sur {PRACTICE.bookingPlatform}
              </a>
            </div>

            <div className="contact-direct-block">
              <a href={PRACTICE.phoneHref}>{PRACTICE.phoneDisplay}</a>
              <p>
                Si je ne décroche pas, c’est que je suis en consultation : laissez-moi un message et je vous
                rappelle dans la journée.
              </p>
            </div>

            <div className="contact-direct-block">
              <a href={`mailto:${PRACTICE.email}`} style={{ fontSize: '1.12rem', wordBreak: 'break-word' }}>
                {PRACTICE.email}
              </a>
              <p>Je réponds en général sous 24 à 48h ouvrées.</p>
            </div>

            <p style={{ margin: 0, fontSize: '0.83rem', color: 'var(--ink-muted)' }}>
              Pour préserver votre secret médical, n’envoyez pas de résultats d’examens ou d’ordonnances par
              formulaire : nous les regarderons ensemble en séance.
            </p>
          </div>

          <form className="contact-form reveal" onSubmit={handleSubmit} noValidate>
            <h3 style={{ marginBottom: 20 }}>M’écrire un message</h3>

            {feedback && (
              <div
                className={`form-feedback ${feedback.type}`}
                role={feedback.type === 'error' ? 'alert' : 'status'}
              >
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
                  placeholder="Votre prénom et nom"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label htmlFor="contact-email">E-mail *</label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="vous@exemple.fr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="contact-phone">Téléphone (facultatif)</label>
                <input
                  id="contact-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="06 ..."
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
              <label htmlFor="contact-motif">Sujet *</label>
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
                <option value="Question sur le tarif étudiant ou la mutuelle">
                  Question sur le tarif étudiant ou la mutuelle
                </option>
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="contact-message">Votre message *</label>
              <textarea
                id="contact-message"
                name="message"
                rows={4}
                required
                placeholder="Expliquez-moi en quelques lignes ce que vous recherchez ou les horaires qui vous arrangent."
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
                ma demande, selon la{' '}
                <button type="button" className="text-link" style={{ fontSize: 'inherit' }} onClick={onOpenPrivacy}>
                  politique de confidentialité
                </button>
                . *
              </span>
            </label>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Envoi en cours…' : 'Envoyer mon message'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
