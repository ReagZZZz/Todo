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
  HeartHandshake,
  Leaf,
  MapPin,
  Menu,
  Phone,
  ShieldCheck,
  Sparkles,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  CONSULTATION_MOTIFS,
  CREDENTIALS,
  METHOD_STEPS,
  PATIENT_REVIEWS,
  PRACTICE,
  PRICING_FORMULAS,
} from './data/practice';
import { OrientationWidget } from './components/OrientationWidget';
import { ResourcesSection } from './components/ResourcesSection';
import { FaqAccordion } from './components/FaqAccordion';
import { CabinetMap } from './components/CabinetMap';
import { ContactSection } from './components/ContactSection';
import { LegalModal, type LegalTab } from './components/LegalModal';

const MOTIF_ICONS: Record<string, typeof Leaf> = {
  poids: Leaf,
  digestion: Sparkles,
  grossesse: HeartHandshake,
  sport: Dumbbell,
  metabolique: Activity,
  famille: Baby,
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

  // Apparition douce au scroll (respectueuse de prefers-reduced-motion)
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
        Aller directement au contenu principal
      </a>

      {/* Header sticky sobre */}
      <header className="site-header">
        <div className="container header-inner">
          <a href="#top" className="brand-link" aria-label={`${PRACTICE.fullName} — Accueil`}>
            <span className="brand-name">{PRACTICE.fullName}</span>
            <span className="brand-sub">Diététicienne-Nutritionniste · {PRACTICE.district} &amp; Visio</span>
          </a>

          <nav className="desktop-nav" aria-label="Navigation principale">
            <a href="#pour-qui">Pour qui ?</a>
            <a href="#methode">Méthode</a>
            <a href="#a-propos">À propos</a>
            <a href="#tarifs">Tarifs</a>
            <a href="#ressources">Ressources</a>
            <a href="#faq">FAQ</a>
            <a href="#acces">Accès</a>
          </nav>

          <div className="header-actions">
            <a
              href={PRACTICE.bookingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary btn-sm header-cta-desktop"
            >
              <Calendar size={16} aria-hidden="true" />
              Prendre rendez-vous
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
            ['#methode', 'Ma méthode'],
            ['#a-propos', 'À propos'],
            ['#tarifs', 'Consultations & Tarifs'],
            ['#ressources', 'Ressources & Recettes'],
            ['#faq', 'Questions fréquentes'],
            ['#acces', 'Cabinet & Accès'],
            ['#contact', 'Contact'],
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
                Diététicienne-Nutritionniste D.E. · {PRACTICE.district} &amp; Téléconsultation
              </p>
              <h1>
                Retrouvez une relation <span className="serif-italic">sereine</span> et durable avec votre
                alimentation
              </h1>
              <p className="hero-subtitle">
                Un accompagnement nutritionnel fondé sur la science, personnalisé et profondément bienveillant —
                sans régime restrictif ni culpabilisation. Au cabinet à <strong>{PRACTICE.district}</strong> ou
                en visio partout en France.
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
                <a href="#methode" className="btn btn-secondary">
                  Découvrir mon approche
                </a>
              </div>

              <div className="hero-trust-strip" aria-label="Repères de confiance">
                <div className="trust-item">
                  <strong>Diplômée d’État</strong>
                  <span>N° RPPS {PRACTICE.rpps}</span>
                </div>
                <div className="trust-item">
                  <strong>Prise en charge mutuelles</strong>
                  <span>Facture nominative fournie</span>
                </div>
                <div className="trust-item">
                  <strong>Cabinet &amp; Visio</strong>
                  <span>{PRACTICE.district} · Toute la France</span>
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
                <span>Diététicienne-Nutritionniste · Approche clinique &amp; psycho-comportementale</span>
              </div>
            </div>
          </div>
        </section>

        {/* 2. MINI-SIMULATEUR / ORIENTATION RAPIDE WEB 5.0 */}
        <OrientationWidget
          onSelectRecommendation={(motifLabel, modalityLabel) =>
            jumpToContactWithMotif(motifLabel, modalityLabel)
          }
        />

        {/* 3. POUR QUI ? (PROBLÉMATIQUES TRAITÉES) */}
        <section id="pour-qui" className="section section-surface">
          <div className="container">
            <div className="section-header reveal">
              <span className="eyebrow">Motifs de consultation</span>
              <h2>Pour qui ? Des accompagnements adaptés à chaque étape de vie</h2>
              <p>
                Cliquez sur la thématique qui vous concerne pour découvrir comment se construit votre suivi
                diététique au cabinet à {PRACTICE.city} ou en téléconsultation.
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
                          {isExpanded ? 'Réduire' : 'Détail'}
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
                          En parler lors d’un bilan
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. MA MÉTHODE EN 3 ÉTAPES */}
        <section id="methode" className="section">
          <div className="container">
            <div className="section-header reveal">
              <span className="eyebrow">Ma méthode</span>
              <h2>Un chemin clair, progressif et respectueux de votre rythme</h2>
              <p>
                Pas de menu rigide imposé ni d’aliments diabolisés : nous construisons ensemble une organisation
                alimentaire tenable sur le long terme, appuyée sur les recommandations scientifiques actuelles.
              </p>
            </div>

            <div className="steps-grid">
              {METHOD_STEPS.map((step) => (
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

        {/* 5. PREUVE SOCIALE, CRÉDIBILITÉ & MUTUELLES */}
        <section className="section section-sand" aria-labelledby="credibilite-heading">
          <div className="container">
            <div className="section-header reveal">
              <span className="eyebrow">Crédibilité &amp; Retours patients</span>
              <h2 id="credibilite-heading">Rigueur scientifique, formation continue et écoute humaine</h2>
            </div>

            <div className="proof-grid">
              <div>
                <h3 style={{ marginBottom: 18 }}>Diplômes &amp; certifications</h3>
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
                <h3 style={{ marginBottom: 18 }}>Avis de patients accompagnés</h3>
                <div
                  className="reviews-carousel reveal"
                  role="region"
                  aria-roledescription="carrousel"
                  aria-label="Avis patients vérifiés"
                >
                  <span className="eyebrow" style={{ marginBottom: 4 }}>
                    Témoignage vérifié · {currentReview.modality}
                  </span>
                  <blockquote className="review-quote">« {currentReview.quote} »</blockquote>

                  <div className="review-meta">
                    <div className="review-author">
                      <strong>{currentReview.author}</strong>
                      <span>Suivi : {currentReview.context}</span>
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

                  <div className="carousel-dots" role="tablist" aria-label="Choisir un témoignage">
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
                <h3>Remboursement par les mutuelles complémentaires</h3>
                <p>
                  Les consultations de diététique en libéral ne sont <strong>pas remboursées par la Sécurité sociale</strong>{' '}
                  (Assurance Maladie). Toutefois, la grande majorité des mutuelles proposent aujourd’hui un{' '}
                  <strong>forfait diététique annuel ou par séance</strong> (souvent de 30 € à 200 €/an). Une facture
                  nominative portant mon numéro RPPS ({PRACTICE.rpps}) vous est remise à la fin de chaque consultation
                  pour une demande de remboursement en quelques clics.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 6. À PROPOS */}
        <section id="a-propos" className="section section-surface">
          <div className="container about-grid">
            <figure className="about-photo-frame reveal" style={{ margin: 0 }}>
              <img
                src="/images/cabinet-consultation.jpg"
                alt={`Intérieur lumineux du cabinet de diététique de ${PRACTICE.fullName} à ${PRACTICE.district}`}
                loading="lazy"
                decoding="async"
                width={800}
                height={600}
              />
              <figcaption className="about-photo-caption">
                Le cabinet de consultation, {PRACTICE.streetAddress} ({PRACTICE.district}) — un lieu calme et
                lumineux pensé pour échanger sereinement.
              </figcaption>
            </figure>

            <div className="about-copy reveal">
              <span className="eyebrow">À propos</span>
              <h2>Une vision apaisée de la nutrition, loin des injonctions</h2>
              <p>
                Diététicienne-nutritionniste diplômée d’État, j’ai d’abord exercé en milieu hospitalier en
                endocrinologie et gastro-entérologie avant d’ouvrir mon cabinet libéral à {PRACTICE.district}. Ces
                années de pratique clinique m’ont convaincue d’une évidence : la nutrition ne fonctionne jamais dans
                la contrainte ni la culpabilité.
              </p>
              <p>
                Chaque personne arrive avec son histoire, sa culture culinaire, sa charge mentale et son budget.
                Mon rôle consiste à traduire les données scientifiques les plus récentes en repères simples,
                concrets et vivables au quotidien — afin que l’alimentation redevienne une source d’énergie et de
                plaisir partagé.
              </p>

              <div className="values-row">
                <div className="value-pillar">
                  <strong>Science à jour</strong>
                  <span>Recommandations HAS, ANSES et formation continue annuelle.</span>
                </div>
                <div className="value-pillar">
                  <strong>Zéro jugement</strong>
                  <span>Un espace confidentiel, bienveillant et respectueux de votre corps.</span>
                </div>
                <div className="value-pillar">
                  <strong>Plaisir intact</strong>
                  <span>Des repas savoureux compatibles avec vos sorties et votre famille.</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 7. CONSULTATIONS & TARIFS */}
        <section id="tarifs" className="section">
          <div className="container">
            <div className="section-header reveal">
              <span className="eyebrow">Consultations &amp; Tarifs</span>
              <h2>Des honoraires transparents, au cabinet à {PRACTICE.city} comme en visio</h2>
              <p>
                Les tarifs et durées sont identiques au cabinet et en téléconsultation sécurisée. Aucune avance de
                frais cachée : la facture nominative RPPS est remise à chaque séance.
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
                    Choisir cette formule
                  </a>
                </article>
              ))}
            </div>

            <div className="pricing-footnote reveal">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Video size={17} color="var(--sage-deep)" aria-hidden="true" />
                <strong>Téléconsultation partout en France :</strong> lien visio sécurisé envoyé par e-mail avant la
                séance, sans logiciel à installer.
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Users size={17} color="var(--sage-deep)" aria-hidden="true" />
                Tarif réduit étudiants &amp; demandeurs d’emploi (-15 % sur justificatif).
              </span>
            </div>
          </div>
        </section>

        {/* 8. ESPACE RESSOURCES & RECETTES */}
        <ResourcesSection />

        {/* 9. FAQ INTERACTIVE */}
        <section id="faq" className="section section-surface">
          <div className="container">
            <div className="section-header reveal">
              <span className="eyebrow">Questions fréquentes</span>
              <h2>Tout savoir avant votre première consultation</h2>
              <p>
                Ordonnance, mutuelle, déroulement du bilan ou gestion d’un imprévu : retrouvez les réponses aux
                questions les plus posées.
              </p>
            </div>

            <FaqAccordion />
          </div>
        </section>

        {/* 10. ACCÈS RAPIDE CABINET & HORAIRES + CARTE INTERACTIVE */}
        <section id="acces" className="section section-sand">
          <div className="container">
            <div className="section-header reveal">
              <span className="eyebrow">Accès cabinet &amp; horaires</span>
              <h2>Consulter au cabinet à {PRACTICE.district}</h2>
              <p>
                Facile d’accès en métro, bus ou vélo, le cabinet accueille les personnes à mobilité réduite
                (accès PMR de plain-pied) ainsi que les poussettes.
              </p>
            </div>

            <div className="access-grid">
              <div className="access-info-card reveal">
                <div>
                  <span className="eyebrow" style={{ marginBottom: 6 }}>
                    Adresse du cabinet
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
                </div>
              </div>

              <CabinetMap />
            </div>
          </div>
        </section>

        {/* 11. CONTACT & PRISE DE RDV */}
        <ContactSection
          preselectedMotif={preselectedMotif}
          preselectedModality={preselectedModality}
          onOpenPrivacy={() => setLegalTab('confidentialite')}
        />
      </main>

      {/* FOOTER COMPLET CONFORME LÉGISLATION FRANÇAISE */}
      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <div className="footer-brand">{PRACTICE.fullName}</div>
              <p style={{ margin: '0 0 12px', fontSize: '0.9rem', maxWidth: 380 }}>
                {PRACTICE.title} à {PRACTICE.district} et en téléconsultation partout en France. Accompagnement
                nutritionnel scientifique, bienveillant et durable.
              </p>
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--sand-accent)' }}>
                N° RPPS / ADELI : {PRACTICE.rpps} · SIRET : {PRACTICE.siret}
              </p>
            </div>

            <div>
              <h4>Navigation</h4>
              <ul className="footer-links">
                <li><a href="#pour-qui">Motifs de consultation</a></li>
                <li><a href="#methode">Ma méthode en 3 étapes</a></li>
                <li><a href="#tarifs">Consultations &amp; Tarifs</a></li>
                <li><a href="#ressources">Recettes &amp; Ressources</a></li>
                <li><a href="#faq">Questions fréquentes</a></li>
                <li><a href="#contact">Contact &amp; RDV</a></li>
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
              Tous droits réservés.
            </span>
            <span>Les conseils délivrés sur ce site ne remplacent pas une consultation médicale.</span>
          </div>
        </div>
      </footer>

      {/* BARRE DE RDV FLOTTANTE SUR MOBILE */}
      <div className="mobile-floating-bar" role="region" aria-label="Actions rapides de rendez-vous">
        <a
          href={PRACTICE.bookingUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-primary"
        >
          <Calendar size={17} aria-hidden="true" />
          Prendre RDV
        </a>
        <a href={PRACTICE.phoneHref} className="btn-call" aria-label={`Appeler le ${PRACTICE.phoneDisplay}`}>
          <Phone size={16} aria-hidden="true" />
          Appeler
        </a>
      </div>

      {/* BANDEAU COOKIES DISCRET */}
      {cookieChoice === null && (
        <aside className="cookie-banner" role="region" aria-label="Préférences de cookies">
          <h4>Respect de votre vie privée</h4>
          <p>
            Ce site n’utilise aucun cookie publicitaire. Seuls les cookies essentiels (et le plan d’accès Google
            Maps si vous l’autorisez) sont utilisés.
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
