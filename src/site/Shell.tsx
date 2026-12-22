import type { ReactNode } from 'react';
import { clockTime } from '../cabinet/hours.ts';
import { OPENING_HOURS, PRACTICE, TARIFFS } from '../cabinet/practice.ts';
import { BookingLink } from './Home.tsx';

export interface Entry {
  script: string;
  styles: string[];
}

interface PageProps {
  entry: Entry;
  title: string;
  description?: string;
  /** Chemin de la page ; absent pour les pages qui n'ont pas à être trouvées par un moteur de recherche. */
  path?: string;
  home?: boolean;
  children: ReactNode;
}

const DAY_IDS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const { first, followUp, quarter } = TARIFFS;
const offer = (name: string, price: number) => ({ '@type': 'Offer', name, price: String(price), priceCurrency: 'EUR' });

const structuredData = {
  '@context': 'https://schema.org',
  '@type': ['MedicalBusiness', 'LocalBusiness'],
  name: `Cabinet de Diététique ${PRACTICE.fullName} — ${PRACTICE.area}`,
  description: `Consultations de diététique et nutrition à ${PRACTICE.area} et en visio partout en France. Suivi individualisé, sans régime restrictif.`,
  url: PRACTICE.siteUrl,
  telephone: PRACTICE.phoneHref.replace('tel:', ''),
  email: PRACTICE.email,
  medicalSpecialty: 'DietNutrition',
  priceRange: `${followUp.studentEuros}€ - ${quarter.euros}€`,
  currenciesAccepted: 'EUR',
  paymentAccepted: 'Carte bancaire, Espèces, Chèque, Virement',
  areaServed: [
    { '@type': 'City', name: PRACTICE.city },
    { '@type': 'Country', name: 'France' },
  ],
  address: {
    '@type': 'PostalAddress',
    streetAddress: PRACTICE.street,
    postalCode: PRACTICE.postalCode,
    addressLocality: PRACTICE.city,
    addressCountry: 'FR',
  },
  geo: { '@type': 'GeoCoordinates', latitude: PRACTICE.coordinates.lat, longitude: PRACTICE.coordinates.lng },
  openingHoursSpecification: OPENING_HOURS.flatMap(({ open }, day) =>
    open ? [{ '@type': 'OpeningHoursSpecification', dayOfWeek: DAY_IDS[day], opens: clockTime(open[0]), closes: clockTime(open[1]) }] : []
  ),
  hasOfferCatalog: {
    '@type': 'OfferCatalog',
    name: 'Consultations de diététique',
    itemListElement: [
      offer(`Bilan initial (${first.minutes} min)`, first.euros),
      offer(`Consultation de suivi (${followUp.minutes} min)`, followUp.euros),
      offer(`Forfait 3 mois (1 bilan + ${quarter.followUps} suivis)`, quarter.euros),
      offer(`Tarif étudiant — Bilan initial (${first.minutes} min)`, first.studentEuros),
      offer(`Tarif étudiant — Consultation de suivi (${followUp.minutes} min)`, followUp.studentEuros),
    ],
  },
  founder: {
    '@type': 'Person',
    name: PRACTICE.fullName,
    jobTitle: PRACTICE.title,
    identifier: `RPPS ${PRACTICE.rpps}`,
  },
};

export function Page({ entry, title, description, path, home, children }: PageProps) {
  const url = path === undefined ? null : PRACTICE.siteUrl + path;
  return (
    <html lang="fr">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{title}</title>
        {description && <meta name="description" content={description} />}
        {url ? <link rel="canonical" href={url} /> : <meta name="robots" content="noindex" />}
        <meta name="theme-color" content="#334e3f" />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/icon-180.png" />
        <link rel="preload" href="/fonts/newsreader-5.3.1-fr.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/fonts/plus-jakarta-sans-5.3.1-fr.woff2" as="font" type="font/woff2" crossOrigin="" />
        {entry.styles.map((href) => (
          <link key={href} rel="stylesheet" href={href} />
        ))}
        <script type="module" src={entry.script} />
        {url && (
          <>
            <meta property="og:type" content="website" />
            <meta property="og:locale" content="fr_FR" />
            <meta property="og:url" content={url} />
            <meta property="og:title" content={title} />
            {description && <meta property="og:description" content={description} />}
            <meta property="og:image" content={`${PRACTICE.siteUrl}/images/portrait-dieteticienne.jpg`} />
          </>
        )}
        {home && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />}
      </head>
      <body>
        <a className="skip-link" href="#main-content">
          Aller au contenu principal
        </a>
        <Header />
        <main id="main-content">{children}</main>
        <Footer />
        {home && (
          <div className="mobile-floating-bar" role="region" aria-label="Actions rapides">
            <BookingLink>Prendre RDV</BookingLink>
            <a href="#contact" className="btn btn-outline">
              Me contacter
            </a>
          </div>
        )}
      </body>
    </html>
  );
}

function Header() {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <a href="/#top" className="brand-link">
          {PRACTICE.fullName}
        </a>

        <nav className="desktop-nav" aria-label="Navigation principale">
          <a href="/#pour-qui">Pour qui ?</a>
          <a href="/#deroulement">Déroulement</a>
          <a href="/#tarifs">Tarifs</a>
          <a href="/#acces">Accès</a>
        </nav>

        <div className="header-actions">
          <a href="/#contact" className="header-contact-link header-desktop-only">
            Me contacter
          </a>
          <BookingLink className="btn-sm header-desktop-only" />

          {/* Le menu du téléphone s'ouvre sans JavaScript. */}
          <details className="mobile-menu" id="menu">
            <summary className="mobile-menu-btn">
              <span className="visually-hidden">Menu</span>
              <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
                <path className="menu-bars" d="M3 5h14M3 10h14M3 15h14" />
                <path className="menu-cross" d="M4.5 4.5l11 11M15.5 4.5l-11 11" />
              </svg>
            </summary>
            <nav className="mobile-drawer" aria-label="Navigation mobile">
              <a href="/#pour-qui">Pour qui ?</a>
              <a href="/#deroulement">Déroulement</a>
              <a href="/#tarifs">Tarifs</a>
              <a href="/#acces">Accès &amp; horaires</a>
              <a href="/#contact">Me contacter</a>
              <BookingLink />
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-top">
          <div>
            <p className="footer-name">{PRACTICE.fullName}</p>
            <p className="footer-role">
              Diététicienne-nutritionniste diplômée d’État à {PRACTICE.area} et en visio partout en France.
            </p>
            <p className="footer-ids">
              N° RPPS : {PRACTICE.rpps} · SIRET : {PRACTICE.siret}
            </p>
          </div>

          <div>
            <p className="footer-col-title">Sur le site</p>
            <ul className="footer-links">
              <li>
                <a href="/#pour-qui">Pour qui ?</a>
              </li>
              <li>
                <a href="/#deroulement">Déroulement</a>
              </li>
              <li>
                <a href="/#tarifs">Tarifs</a>
              </li>
              <li>
                <a href="/#acces">Accès &amp; horaires</a>
              </li>
              <li>
                <a href="/#contact">Me contacter</a>
              </li>
            </ul>
          </div>

          <div>
            <p className="footer-col-title">Informations légales</p>
            <ul className="footer-links">
              <li>
                <a href="/mentions-legales">Mentions légales</a>
              </li>
              <li>
                <a href="/confidentialite">Politique de confidentialité (RGPD)</a>
              </li>
              <li>
                <a href={PRACTICE.phoneHref}>{PRACTICE.phone}</a>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} {PRACTICE.fullName} — {PRACTICE.area}
          </span>
          <span>Les informations présentes sur ce site ne remplacent pas un avis médical.</span>
        </div>
      </div>
    </footer>
  );
}
