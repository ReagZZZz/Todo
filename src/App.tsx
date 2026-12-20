import { useEffect, useState } from 'react';
import {
  CONSULTATION_MOTIFS,
  CREDENTIALS,
  DEROULEMENT_STEPS,
  PATIENT_REVIEWS,
  PRACTICE,
  PRICING_FORMULAS,
} from './data/practice';
import { CabinetMap } from './components/CabinetMap';
import { ContactSection } from './components/ContactSection';
import { LegalModal, type LegalTab } from './components/LegalModal';

export function App() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [expandedMotifId, setExpandedMotifId] = useState<string | null>(CONSULTATION_MOTIFS[0].id);
  const [helperMotifId, setHelperMotifId] = useState<string | null>(null);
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
      { threshold: 0.1 }
    );
    nodes.forEach((n) => observer.observe(n));
    return () => observer.disconnect();
  }, []);

  const handleSaveCookieChoice = (choice: 'all' | 'essential') => {
    setCookieChoice(choice);
    try {
      window.localStorage.setItem('cabinet_cookie_pref', choice);
    } catch {
      // Ignore storage errors
    }
  };

  const jumpToContact = (motifLabel?: string, modalityLabel?: string) => {
    if (motifLabel) setPreselectedMotif(motifLabel);
    if (modalityLabel) setPreselectedModality(modalityLabel);
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
  };

  const helperMotif = CONSULTATION_MOTIFS.find((m) => m.id === helperMotifId) || null;

  return (
    <>
      <a className="skip-link" href="#main-content">
        Aller au contenu principal
      </a>

      {/* En-tête sobre */}
      <header className="site-header">
        <div className="container header-inner">
          <a href="#top" className="brand-link">
            {PRACTICE.fullName}
          </a>

          <nav className="desktop-nav" aria-label="Navigation principale">
            <a href="#pour-qui">Pour qui ?</a>
            <a href="#deroulement">Déroulement</a>
            <a href="#tarifs">Tarifs</a>
            <a href="#acces">Accès</a>
          </nav>

          <div className="header-actions">
            <a href="#contact" className="header-contact-link header-desktop-only">
              Me contacter
            </a>
            <a
              href={PRACTICE.bookingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary btn-sm header-desktop-only"
            >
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
              {mobileMenuOpen ? '✕' : '☰'}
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
            ['#tarifs', 'Tarifs'],
            ['#acces', 'Accès & horaires'],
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
            Prendre rendez-vous
          </a>
        </nav>
      </header>

      <main id="main-content">
        {/* 1. ACCUEIL */}
        <section id="top" className="hero">
          <div className="container hero-grid">
            <div>
              <p className="hero-place">
                Diététicienne-nutritionniste · {PRACTICE.district} &amp; téléconsultation
              </p>
              <h1>Retrouver un équilibre alimentaire simple, sans régime et sans pression.</h1>
              <p className="hero-text">
                Je suis {PRACTICE.fullName}, diététicienne-nutritionniste diplômée d’État. Je vous reçois au cabinet
                à {PRACTICE.district} ou en visio pour faire le point sur votre alimentation, sans interdits et en
                partant de votre quotidien.
              </p>

              <div className="hero-actions">
                <a
                  href={PRACTICE.bookingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary"
                >
                  Prendre rendez-vous
                </a>
                <a href="#contact" className="btn btn-outline">
                  Me contacter
                </a>
              </div>

              <div className="hero-footnote">
                <span>N° RPPS {PRACTICE.rpps}</span>
                <span>·</span>
                <span>Sans ordonnance</span>
                <span>·</span>
                <span>Facture mutuelle fournie</span>
              </div>
            </div>

            <figure className="hero-figure">
              <div className="hero-photo">
                <img
                  src="/images/portrait-dieteticienne.jpg"
                  alt={`Portrait de ${PRACTICE.fullName}, diététicienne-nutritionniste à ${PRACTICE.district}`}
                  fetchPriority="high"
                  width={600}
                  height={750}
                />
              </div>
              <figcaption className="hero-caption">
                <span>{PRACTICE.fullName}</span>
                <span>{PRACTICE.streetAddress}, {PRACTICE.district}</span>
              </figcaption>
            </figure>
          </div>
        </section>

        {/* 2. POUR QUI ? (Liste éditoriale + aide discrète) */}
        <section id="pour-qui" className="band band-white">
          <div className="container split-layout">
            <div className="split-sticky reveal">
              <span className="kicker">Pour qui ?</span>
              <h2>Quand venir consulter ?</h2>
              <p className="split-intro">
                Il n’y a pas besoin d’attendre un gros souci de santé pour faire le point. On peut se voir pour un
                objectif précis comme pour poser quelques questions sur vos repas.
              </p>

              <div className="helper-box">
                <span className="helper-label">Quel est votre besoin principal ?</span>
                <div className="helper-chips" role="group" aria-label="Choisir un besoin pour voir la consultation conseillée">
                  {CONSULTATION_MOTIFS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      className={`helper-chip ${helperMotifId === m.id ? 'active' : ''}`}
                      aria-pressed={helperMotifId === m.id}
                      onClick={() => setHelperMotifId(helperMotifId === m.id ? null : m.id)}
                    >
                      {m.shortTitle}
                    </button>
                  ))}
                </div>
                {helperMotif && (
                  <div className="helper-answer" aria-live="polite">
                    {helperMotif.recommendedFormula}{' '}
                    <button
                      type="button"
                      className="text-link"
                      style={{ fontSize: 'inherit' }}
                      onClick={() => jumpToContact(helperMotif.bookingMotif)}
                    >
                      Me contacter à ce sujet →
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="editorial-list reveal">
              {CONSULTATION_MOTIFS.map((motif) => {
                const isOpen = expandedMotifId === motif.id;
                return (
                  <article key={motif.id} className="editorial-row">
                    <button
                      type="button"
                      className="editorial-row-btn"
                      aria-expanded={isOpen}
                      aria-controls={`motif-${motif.id}`}
                      onClick={() => setExpandedMotifId(isOpen ? null : motif.id)}
                    >
                      <span>
                        <span className="editorial-row-title">{motif.title}</span>
                        <span className="editorial-row-sub">{motif.tagline}</span>
                      </span>
                      <span className="editorial-row-toggle" aria-hidden="true">
                        {isOpen ? '−' : '+'}
                      </span>
                    </button>

                    {isOpen && (
                      <div id={`motif-${motif.id}`} className="editorial-row-body">
                        <p>{motif.detail}</p>
                        <ul className="editorial-row-points">
                          {motif.highlights.map((h) => (
                            <li key={h}>{h}</li>
                          ))}
                        </ul>
                        <button
                          type="button"
                          className="text-link"
                          onClick={() => jumpToContact(motif.bookingMotif)}
                        >
                          Me contacter pour en discuter →
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. DÉROULEMENT */}
        <section id="deroulement" className="band">
          <div className="container">
            <div className="reveal" style={{ maxWidth: 600 }}>
              <span className="kicker">Déroulement</span>
              <h2>Comment se passent les consultations ?</h2>
              <p className="split-intro" style={{ maxWidth: 560 }}>
                Chaque suivi est différent, mais on garde toujours la même base : de l’écoute, des explications
                claires et des changements progressifs.
              </p>
            </div>

            <div className="steps-row">
              {DEROULEMENT_STEPS.map((step) => (
                <article key={step.number} className="step-col reveal">
                  <span className="step-col-num" aria-hidden="true">
                    {step.number}
                  </span>
                  <h3>{step.title}</h3>
                  <span className="step-col-meta">{step.duration}</span>
                  <p>{step.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 4. PARCOURS & MOTS DE PATIENTS */}
        <section className="band band-alt" aria-labelledby="parcours-heading">
          <div className="container split-layout">
            <div className="reveal">
              <span className="kicker">Formations &amp; mutuelles</span>
              <h2 id="parcours-heading">Diplômes et remboursement</h2>

              <ul className="credentials-plain">
                {CREDENTIALS.map((cred) => (
                  <li key={cred.title}>
                    <strong>{cred.title}</strong>
                    <span>{cred.detail}</span>
                  </li>
                ))}
              </ul>

              <p className="mutuelle-note">
                <strong>Remboursement mutuelles :</strong> les séances de diététique ne sont pas remboursées par la
                Sécurité sociale, mais la majorité des mutuelles proposent un forfait annuel (souvent entre 30 € et
                200 €/an). Une facture nominative avec mon n° RPPS vous est remise à chaque séance.
              </p>
            </div>

            <div className="quotes-stack reveal">
              <span className="kicker" style={{ marginBottom: -8 }}>
                Quelques retours de patients
              </span>
              {PATIENT_REVIEWS.map((rev) => (
                <figure key={rev.id} className="quote-entry" style={{ margin: 0 }}>
                  <blockquote>« {rev.quote} »</blockquote>
                  <figcaption>
                    {rev.author} — {rev.context}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* 5. TARIFS (Grille éditoriale sobre, avec Tarif étudiant, sans Duo) */}
        <section id="tarifs" className="band band-white">
          <div className="container split-layout">
            <div className="split-sticky reveal">
              <span className="kicker">Honoraires</span>
              <h2>Tarifs des consultations</h2>
              <p className="split-intro">
                Les durées et tarifs sont les mêmes au cabinet à {PRACTICE.district} et en visio. Aucune ordonnance
                n’est nécessaire pour prendre rendez-vous.
              </p>
              <div style={{ marginTop: 24, display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <a
                  href={PRACTICE.bookingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary btn-sm"
                >
                  Prendre rendez-vous
                </a>
                <a href="#contact" className="btn btn-outline btn-sm">
                  Me contacter
                </a>
              </div>
            </div>

            <div className="reveal">
              <div className="tariff-table">
                {PRICING_FORMULAS.map((formula) => (
                  <div
                    key={formula.id}
                    className={`tariff-row ${formula.isStudent ? 'is-student' : ''}`}
                  >
                    <div>
                      <div className="tariff-name-line">
                        <h3>{formula.name}</h3>
                        <span className="tariff-duration">· {formula.duration}</span>
                      </div>
                      <p className="tariff-desc">{formula.description}</p>
                    </div>
                    <div className="tariff-price">
                      <strong>{formula.price}</strong>
                      {formula.unit && <span>{formula.unit}</span>}
                    </div>
                  </div>
                ))}
              </div>

              <div className="tariff-footer">
                <span>Règlement par carte bancaire, chèque, espèces ou virement (visio).</span>
                <span>Facture RPPS remise à chaque séance.</span>
              </div>
            </div>
          </div>
        </section>

        {/* 6. ACCÈS & HORAIRES */}
        <section id="acces" className="band band-alt">
          <div className="container">
            <div className="reveal" style={{ marginBottom: 38 }}>
              <span className="kicker">Accès &amp; horaires</span>
              <h2>Venir au cabinet à {PRACTICE.district}</h2>
            </div>

            <div className="access-grid">
              <div className="reveal">
                <p className="access-address">
                  {PRACTICE.streetAddress}
                  <br />
                  {PRACTICE.postalCode} {PRACTICE.city}
                </p>

                <ul className="access-plain-list">
                  {PRACTICE.accessNotes.map((note) => (
                    <li key={note}>— {note}</li>
                  ))}
                </ul>

                <span className="kicker" style={{ marginBottom: 8 }}>
                  Horaires habituels (sur rendez-vous)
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
                  <strong>Mes horaires sont modulables sur demande :</strong>{' '}
                  {PRACTICE.hoursFlexibilityNote.replace(/^Mes horaires sont modulables sur demande\s*:\s*/i, '')}
                </p>
              </div>

              <CabinetMap />
            </div>
          </div>
        </section>

        {/* 7. CONTACT */}
        <ContactSection
          preselectedMotif={preselectedMotif}
          preselectedModality={preselectedModality}
          onOpenPrivacy={() => setLegalTab('confidentialite')}
        />
      </main>

      {/* PIED DE PAGE */}
      <footer className="site-footer">
        <div className="container">
          <div className="footer-top">
            <div>
              <div className="footer-name">{PRACTICE.fullName}</div>
              <p style={{ margin: '0 0 8px', maxWidth: 340 }}>
                {PRACTICE.title} à {PRACTICE.district} et en visio partout en France.
              </p>
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                N° RPPS : {PRACTICE.rpps} · SIRET : {PRACTICE.siret}
              </p>
            </div>

            <div>
              <p className="footer-col-title">Sur le site</p>
              <ul className="footer-links">
                <li><a href="#pour-qui">Pour qui ?</a></li>
                <li><a href="#deroulement">Déroulement</a></li>
                <li><a href="#tarifs">Tarifs</a></li>
                <li><a href="#acces">Accès &amp; horaires</a></li>
                <li><a href="#contact">Me contacter</a></li>
              </ul>
            </div>

            <div>
              <p className="footer-col-title">Informations légales</p>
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
                <li><a href={PRACTICE.phoneHref}>{PRACTICE.phoneDisplay}</a></li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} {PRACTICE.fullName} — {PRACTICE.district}</span>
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
          Prendre RDV
        </a>
        <a href="#contact" className="btn btn-outline">
          Me contacter
        </a>
      </div>

      {/* BANDEAU COOKIES */}
      {cookieChoice === null && (
        <aside className="cookie-banner" role="region" aria-label="Préférences de cookies">
          <h4>Cookies</h4>
          <p>
            Aucun cookie publicitaire ici. Seuls les cookies essentiels et le plan Google Maps (si vous l’acceptez)
            sont utilisés.
          </p>
          <div className="cookie-actions">
            <button type="button" className="btn btn-primary btn-sm" onClick={() => handleSaveCookieChoice('all')}>
              Accepter
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => handleSaveCookieChoice('essential')}>
              Essentiels seuls
            </button>
            <button type="button" className="text-link" style={{ fontSize: '0.84rem', marginLeft: 4 }} onClick={() => setLegalTab('cookies')}>
              En savoir plus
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
