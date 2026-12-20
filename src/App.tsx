import { useEffect, useState } from 'react';
import {
  Activity,
  Award,
  Baby,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Dumbbell,
  GraduationCap,
  HeartHandshake,
  Leaf,
  Mail,
  MapPin,
  Menu,
  ShieldCheck,
  Sparkles,
  Video,
  X,
} from 'lucide-react';
import {
  CONSULTATION_MOTIFS,
  CREDENTIALS,
  DEROULEMENT_STEPS,
  PATIENT_REVIEWS,
  PRACTICE,
  PRICING_FORMULAS,
} from './data/practice';
import { OrientationWidget } from './components/OrientationWidget';
import { CabinetMap } from './components/CabinetMap';
import { ContactSection } from './components/ContactSection';
import { LegalModal, type LegalTab } from './components/LegalModal';

const MOTIF_ICONS: Record<string, typeof Leaf> = {
  poids: Leaf,
  digestion: Sparkles,
  grossesse: HeartHandshake,
  sport: Dumbbell,
  metabolique: Activity,
  pediatrie: Baby,
};

export function App() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [expandedMotifId, setExpandedMotifId] = useState<string | null>(CONSULTATION_MOTIFS[0].id);
  const [reviewIndex, setReviewIndex] = useState(0);
  const [preselectedMotif, setPreselectedMotif] = useState(CONSULTATION_MOTIFS[0].bookingMotif);
  const [preselectedModality, setPreselectedModality] = useState(`Au cabinet (${PRACTICE.district})`);
  const [legalTab, setLegalTab] = useState<LegalTab>(null);
  const [cookieChoice, setCookieChoice] = useState<'all' | 'essential' | null>(() => {
    try {
      const saved = window.localStorage.getItem('cabinet_cookie_pref');
      return saved === 'all' || saved === 'essential' ? saved : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const nodes = document.querySelectorAll('.reveal');
    if (typeof IntersectionObserver === 'undefined') {
      nodes.forEach((n) => n.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );
    nodes.forEach((n) => observer.observe(n));
    return () => observer.disconnect();
  }, []);

  const handleSaveCookieChoice = (choice: 'all' | 'essential') => {
    setCookieChoice(choice);
    try {
      window.localStorage.setItem('cabinet_cookie_pref', choice);
    } catch {
      // Ignore storage errors in restricted browsing contexts
    }
  };

  const jumpToContactWithMotif = (motifLabel: string, modalityLabel?: string) => {
    setPreselectedMotif(motifLabel);
    if (modalityLabel) setPreselectedModality(modalityLabel);
    const el = document.getElementById('contact');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const currentReview = PATIENT_REVIEWS[reviewIndex];

  return (
    <>
      <a className="skip-link" href="#main-content">
        Aller au contenu principal
      </a>

      {/* Header sticky */}
      <header className="site-header">
        <div className="container header-inner">
          <a href="#top" className="brand-link" aria-label={`${PRACTICE.fullName} — Accueil`}>
            <span className="brand-name">{PRACTICE.fullName}</span>
            <span className="brand-sub">Diététicienne-Nutritionniste · {PRACTICE.district} &amp; Visio</span>
          </a>

          <nav className="desktop-nav" aria-label="Navigation principale">
            <a href="#pour-qui">Pour qui ?</a>
            <a href="#deroulement">Déroulement</a>
            <a href="#tarifs">Tarifs</a>
            <a href="#acces">Accès</a>
          </nav>

          <div className="header-actions">
            <a href="#contact" className="btn btn-secondary btn-sm header-cta-desktop">
              <Mail size={15} aria-hidden="true" />
              Me contacter
            </a>
            <a
              href={PRACTICE.bookingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary btn-sm header-cta-desktop"
            >
              <Calendar size={15} aria-hidden="true" />
              Prendre RDV
            </a>
            <button
              type="button"
              className="mobile-menu-btn"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
              onClick={() => setMobileMenuOpen((v) => !v)}
            >
              {mobileMenuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            </button>
          </div>
        </div>

        <nav
          id="mobile-nav-drawer"
          className={`mobile-drawer ${mobileMenuOpen ? 'open' : ''}`}
          aria-label="Navigation mobile"
        >
          {[
            ['#pour-qui', 'Pour qui ?'],
            ['#deroulement', 'Déroulement'],
            ['#tarifs', 'Consultations & Tarifs'],
            ['#acces', 'Cabinet & Horaires'],
            ['#contact', 'Me contacter'],
          ].map(([href, label]) => (
            <a key={href} href={href} onClick={() => setMobileMenuOpen(false)}>
              {label}
            </a>
          ))}
          <a
            href={PRACTICE.bookingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary"
            style={{ marginTop: 8, textAlign: 'center', borderBottom: 'none' }}
          >
            <Calendar size={17} aria-hidden="true" />
            Prendre rendez-vous ({PRACTICE.bookingPlatform})
          </a>
        </nav>
      </header>

      <main id="main-content">
        {/* 1. HERO SECTION */}
        <section id="top" className="hero">
          <div className="container hero-grid">
            <div>
              <p className="hero-kicker">
                Diététicienne-Nutritionniste D.E. · {PRACTICE.district} &amp; Visio
              </p>
              <h1>
                Manger équilibré, <span className="serif-italic">sans régime</span> et sans culpabilité
              </h1>
              <p className="hero-subtitle">
                Je vous reçois au cabinet à <strong>{PRACTICE.district}</strong> ou en visio partout en France pour
                faire le point sur votre alimentation. Un suivi concret, basé sur la science et adapté à votre vrai
                quotidien.
              </p>

              <div className="hero-actions">
                <a
                  href={PRACTICE.bookingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary"
                >
                  <Calendar size={18} aria-hidden="true" />
                  Prendre rendez-vous
                </a>
                <a href="#contact" className="btn btn-secondary">
                  <Mail size={17} aria-hidden="true" />
                  Me contacter
                </a>
              </div>

              <div className="hero-trust-strip" aria-label="Informations clés">
                <div className="trust-item">
                  <strong>Diplômée d’État</strong>
                  <span>N° RPPS {PRACTICE.rpps}</span>
                </div>
                <div className="trust-item">
                  <strong>Remboursement mutuelles</strong>
                  <span>Facture remise après chaque séance</span>
                </div>
                <div className="trust-item">
                  <strong>Cabinet &amp; Visio</strong>
                  <span>{PRACTICE.district} · Horaires modulables</span>
                </div>
              </div>
            </div>

            <div className="hero-media">
              <div className="hero-portrait-frame">
                <img
                  src="/images/portrait-dieteticienne.jpg"
                  alt={`Portrait de ${PRACTICE.fullName}, diététicienne-nutritionniste à ${PRACTICE.district}`}
                  fetchPriority="high"
                  width={600}
                  height={800}
                />
              </div>
              <div className="hero-caption-card">
                <strong>{PRACTICE.fullName}</strong>
                <span>Diététicienne-Nutritionniste · {PRACTICE.district}</span>
              </div>
            </div>
          </div>
        </section>

        {/* 2. ORIENTATION RAPIDE EN 2 CLICS */}
        <OrientationWidget
          onSelectRecommendation={(motifLabel, modalityLabel) =>
            jumpToContactWithMotif(motifLabel, modalityLabel)
          }
        />

        {/* 3. POUR QUI ? */}
        <section id="pour-qui" className="section section-surface">
          <div className="container">
            <div className="section-header reveal">
              <span className="eyebrow">Pour qui ?</span>
              <h2>Les motifs de consultation au cabinet et en visio</h2>
              <p>
                Cliquez sur ce qui correspond à votre situation pour voir comment on travaille ensemble.
              </p>
            </div>

            <div className="motifs-grid">
              {CONSULTATION_MOTIFS.map((motif) => {
                const Icon = MOTIF_ICONS[motif.id] || Leaf;
                const isExpanded = expandedMotifId === motif.id;
                return (
                  <article
                    key={motif.id}
                    className={`motif-card reveal ${isExpanded ? 'is-expanded' : ''}`}
                  >
                    <button
                      type="button"
                      className="motif-trigger"
                      aria-expanded={isExpanded}
                      aria-controls={`motif-panel-${motif.id}`}
                      onClick={() => setExpandedMotifId(isExpanded ? null : motif.id)}
                    >
                      <div className="motif-top">
                        <span className="motif-icon" aria-hidden="true">
                          <Icon size={19} />
                        </span>
                        <span className="motif-toggle-label">
                          {isExpanded ? 'Fermer' : 'Voir plus'}
                          {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                        </span>
                      </div>
                      <h3>{motif.title}</h3>
                      <p className="motif-tagline">{motif.tagline}</p>
                    </button>

                    {isExpanded && (
                      <div id={`motif-panel-${motif.id}`} className="motif-panel">
                        <p>{motif.detail}</p>
                        <ul>
                          {motif.highlights.map((h) => (
                            <li key={h}>{h}</li>
                          ))}
                        </ul>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => jumpToContactWithMotif(motif.bookingMotif)}
                        >
                          Me contacter à ce sujet
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. DÉROULEMENT */}
        <section id="deroulement" className="section">
          <div className="container">
            <div className="section-header reveal">
              <span className="eyebrow">Déroulement</span>
              <h2>Comment se passent les consultations ?</h2>
              <p>
                Pas de feuille de régime toute faite ni d’interdits. On avance étape par étape, à partir de votre
                rythme et de ce que vous aimez manger.
              </p>
            </div>

            <div className="steps-grid">
              {DEROULEMENT_STEPS.map((step) => (
                <article key={step.number} className="step-card reveal">
                  <span className="step-number" aria-hidden="true">
                    {step.number}
                  </span>
                  <h3>{step.title}</h3>
                  <span className="step-duration">{step.duration}</span>
                  <p>{step.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 5. FORMATIONS, AVIS PATIENTS & MUTUELLES */}
        <section className="section section-sand" aria-labelledby="credibilite-heading">
          <div className="container">
            <div className="section-header reveal">
              <span className="eyebrow">Parcours &amp; retours patients</span>
              <h2 id="credibilite-heading">Diplômes, formations et avis de patients</h2>
            </div>

            <div className="proof-grid">
              <div>
                <h3 style={{ marginBottom: 18 }}>Diplômes et formations</h3>
                <ul className="credentials-list">
                  {CREDENTIALS.map((cred) => (
                    <li key={cred.title} className="credential-item reveal">
                      <Award size={20} className="credential-icon" aria-hidden="true" />
                      <div>
                        <strong>{cred.title}</strong>
                        <span>{cred.detail}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 style={{ marginBottom: 18 }}>Avis patients</h3>
                <div
                  className="reviews-carousel reveal"
                  role="region"
                  aria-roledescription="carrousel"
                  aria-label="Avis patients"
                >
                  <span className="eyebrow" style={{ marginBottom: 4 }}>
                    {currentReview.modality}
                  </span>
                  <blockquote className="review-quote">« {currentReview.quote} »</blockquote>

                  <div className="review-meta">
                    <div className="review-author">
                      <strong>{currentReview.author}</strong>
                      <span>{currentReview.context}</span>
                    </div>
                    <div className="carousel-controls">
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label="Avis précédent"
                        onClick={() =>
                          setReviewIndex((i) => (i === 0 ? PATIENT_REVIEWS.length - 1 : i - 1))
                        }
                      >
                        <ChevronLeft size={18} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label="Avis suivant"
                        onClick={() => setReviewIndex((i) => (i + 1) % PATIENT_REVIEWS.length)}
                      >
                        <ChevronRight size={18} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div className="carousel-dots" role="tablist" aria-label="Choisir un avis">
                    {PATIENT_REVIEWS.map((rev, idx) => (
                      <button
                        key={rev.id}
                        type="button"
                        role="tab"
                        aria-selected={idx === reviewIndex}
                        aria-label={`Afficher l’avis de ${rev.author}`}
                        className={`carousel-dot ${idx === reviewIndex ? 'active' : ''}`}
                        onClick={() => setReviewIndex(idx)}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="mutuelle-banner reveal">
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  background: 'var(--sage-deep)',
                  color: '#ffffff',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                aria-hidden="true"
              >
                <ShieldCheck size={24} />
              </div>
              <div>
                <h3>Remboursement par les mutuelles</h3>
                <p>
                  Les consultations de diététique ne sont <strong>pas remboursées par la Sécurité sociale</strong>,
                  mais la plupart des mutuelles proposent un forfait annuel ou par séance (souvent entre 30 € et
                  200 €/an). Je vous remets une facture avec mon numéro RPPS ({PRACTICE.rpps}) après chaque
                  consultation pour l’envoyer facilement à votre mutuelle.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 6. CONSULTATIONS & TARIFS (avec Tarif étudiant, sans Duo) */}
        <section id="tarifs" className="section section-surface">
          <div className="container">
            <div className="section-header reveal">
              <span className="eyebrow">Consultations &amp; Tarifs</span>
              <h2>Tarifs au cabinet à {PRACTICE.city} et en visio</h2>
              <p>
                Les durées et tarifs sont les mêmes au cabinet et en téléconsultation. Aucune ordonnance n’est
                demandée pour consulter.
              </p>
            </div>

            <div className="pricing-grid">
              {PRICING_FORMULAS.map((formula) => (
                <article
                  key={formula.id}
                  className={`pricing-card reveal ${formula.highlighted ? 'is-highlighted' : ''}`}
                >
                  {formula.badge && <span className="pricing-badge">{formula.badge}</span>}
                  <span className="pricing-duration">{formula.duration}</span>
                  <h3>{formula.name}</h3>
                  <div className="price-row">
                    <span className="price-amount">{formula.price}</span>
                    {formula.unit && <span className="price-unit">{formula.unit}</span>}
                  </div>
                  <p className="pricing-desc">{formula.description}</p>
                  <ul className="pricing-includes">
                    {formula.includes.map((inc) => (
                      <li key={inc}>
                        <Check size={16} style={{ flexShrink: 0, marginTop: 3 }} aria-hidden="true" />
                        <span>{inc}</span>
                      </li>
                    ))}
                  </ul>
                  <a
                    href={PRACTICE.bookingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`btn ${formula.highlighted ? 'btn-secondary' : 'btn-primary'} btn-sm`}
                    style={{ width: '100%' }}
                  >
                    Prendre rendez-vous
                  </a>
                </article>
              ))}
            </div>

            <div className="pricing-footnote reveal">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Video size={17} color="var(--sage-deep)" aria-hidden="true" />
                <strong>Téléconsultation :</strong> lien visio envoyé par e-mail avant la séance, rien à installer.
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <GraduationCap size={17} color="var(--sage-deep)" aria-hidden="true" />
                Le tarif étudiant s’applique sur simple présentation de la carte étudiante en cours de validité.
              </span>
            </div>
          </div>
        </section>

        {/* 7. ACCÈS CABINET & HORAIRES + CARTE INTERACTIVE */}
        <section id="acces" className="section section-sand">
          <div className="container">
            <div className="section-header reveal">
              <span className="eyebrow">Accès &amp; horaires</span>
              <h2>Venir au cabinet à {PRACTICE.district}</h2>
              <p>
                Accessible facilement en métro, bus ou vélo, avec une entrée de plain-pied (normes PMR).
              </p>
            </div>

            <div className="access-grid">
              <div className="access-info-card reveal">
                <div>
                  <span className="eyebrow" style={{ marginBottom: 6 }}>
                    Adresse
                  </span>
                  <p className="access-address">
                    {PRACTICE.streetAddress}
                    <br />
                    {PRACTICE.postalCode} {PRACTICE.city}
                  </p>
                </div>

                <ul className="access-list">
                  {PRACTICE.accessNotes.map((note) => (
                    <li key={note}>
                      <MapPin size={17} color="var(--terracotta-dark)" style={{ flexShrink: 0, marginTop: 3 }} aria-hidden="true" />
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>

                <div>
                  <span
                    className="eyebrow"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 8 }}
                  >
                    <Clock size={14} aria-hidden="true" />
                    Horaires d’ouverture (sur rendez-vous)
                  </span>
                  <table className="hours-table">
                    <tbody>
                      {PRACTICE.openingHours.map((row) => (
                        <tr key={row.days}>
                          <td>{row.days}</td>
                          <td>{row.hours}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="hours-flex-note">
                    <strong>Horaires modulables sur demande :</strong> {PRACTICE.hoursFlexibilityNote.replace(/^Mes horaires sont modulables sur demande\s*:\s*/i, '')}
                  </p>
                </div>
              </div>

              <CabinetMap />
            </div>
          </div>
        </section>

        {/* 8. CONTACT & PRISE DE RDV */}
        <ContactSection
          preselectedMotif={preselectedMotif}
          preselectedModality={preselectedModality}
          onOpenPrivacy={() => setLegalTab('confidentialite')}
        />
      </main>

      {/* FOOTER CONFORME LÉGISLATION FRANÇAISE */}
      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <div className="footer-brand">{PRACTICE.fullName}</div>
              <p style={{ margin: '0 0 12px', fontSize: '0.9rem', maxWidth: 380 }}>
                {PRACTICE.title} à {PRACTICE.district} et en visio partout en France.
              </p>
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--sand-accent)' }}>
                N° RPPS / ADELI : {PRACTICE.rpps} · SIRET : {PRACTICE.siret}
              </p>
            </div>

            <div>
              <h4>Navigation</h4>
              <ul className="footer-links">
                <li><a href="#pour-qui">Pour qui ?</a></li>
                <li><a href="#deroulement">Déroulement</a></li>
                <li><a href="#tarifs">Consultations &amp; Tarifs</a></li>
                <li><a href="#acces">Accès &amp; Horaires</a></li>
                <li><a href="#contact">Me contacter</a></li>
              </ul>
            </div>

            <div>
              <h4>Informations légales</h4>
              <ul className="footer-links">
                <li>
                  <button type="button" className="footer-link-btn" onClick={() => setLegalTab('mentions')}>
                    Mentions légales
                  </button>
                </li>
                <li>
                  <button type="button" className="footer-link-btn" onClick={() => setLegalTab('confidentialite')}>
                    Politique de confidentialité (RGPD)
                  </button>
                </li>
                <li>
                  <button type="button" className="footer-link-btn" onClick={() => setLegalTab('cookies')}>
                    Gestion des cookies
                  </button>
                </li>
                <li>
                  <a href={PRACTICE.phoneHref}>{PRACTICE.phoneDisplay}</a>
                </li>
                <li>
                  <a href={`mailto:${PRACTICE.email}`}>{PRACTICE.email}</a>
                </li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            <span>
              © {new Date().getFullYear()} {PRACTICE.fullName} — Diététicienne-Nutritionniste à {PRACTICE.district}.
            </span>
            <span>Les informations présentes sur ce site ne remplacent pas un avis médical.</span>
          </div>
        </div>
      </footer>

      {/* BARRE FLOTTANTE MOBILE */}
      <div className="mobile-floating-bar" role="region" aria-label="Actions rapides">
        <a
          href={PRACTICE.bookingUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-primary"
        >
          <Calendar size={17} aria-hidden="true" />
          Prendre RDV
        </a>
        <a href="#contact" className="btn-call">
          <Mail size={16} aria-hidden="true" />
          Me contacter
        </a>
      </div>

      {/* BANDEAU COOKIES */}
      {cookieChoice === null && (
        <aside className="cookie-banner" role="region" aria-label="Préférences de cookies">
          <h4>Cookies et vie privée</h4>
          <p>
            Aucun cookie publicitaire sur ce site. Seuls les cookies essentiels (et le plan d’accès Google Maps si
            vous l’acceptez) sont utilisés.
          </p>
          <div className="cookie-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => handleSaveCookieChoice('all')}
            >
              Accepter
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => handleSaveCookieChoice('essential')}
            >
              Essentiels seuls
            </button>
            <button
              type="button"
              className="footer-link-btn"
              style={{ color: 'var(--ink-secondary)', fontSize: '0.84rem', padding: '0 6px' }}
              onClick={() => setLegalTab('cookies')}
            >
              Personnaliser
            </button>
          </div>
        </aside>
      )}

      <LegalModal
        activeTab={legalTab}
        onClose={() => setLegalTab(null)}
        cookieChoice={cookieChoice}
        onSaveCookieChoice={handleSaveCookieChoice}
      />
    </>
  );
}

export default App;
