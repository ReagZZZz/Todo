import type { ReactNode } from 'react';
import { clockTime, openingSentence } from '../cabinet/hours.ts';
import { OPENING_HOURS, PRACTICE, TARIFFS } from '../cabinet/practice.ts';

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

const structuredData = {
  '@context': 'https://schema.org',
  '@type': ['MedicalBusiness', 'LocalBusiness'],
  name: `${PRACTICE.fullName}, diététicienne-nutritionniste`,
  url: PRACTICE.siteUrl,
  telephone: PRACTICE.phoneHref.replace('tel:', ''),
  email: PRACTICE.email,
  medicalSpecialty: 'DietNutrition',
  priceRange: `${TARIFFS.followUp.studentEuros} € - ${TARIFFS.quarter.euros} €`,
  paymentAccepted: 'Carte bancaire, chèque, espèces, virement',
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
        <meta name="theme-color" content="#143b59" />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/icon-180.png" />
        <link rel="preload" href="/fonts/source-serif-4-5.3.2.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/fonts/source-sans-3-5.3.2.woff2" as="font" type="font/woff2" crossOrigin="" />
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
            <meta property="og:image" content={`${PRACTICE.siteUrl}/partage.jpg`} />
            <meta name="twitter:card" content="summary_large_image" />
          </>
        )}
        {home && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />}
      </head>
      <body>
        <a className="evitement" href="#contenu">
          Aller au contenu
        </a>
        <Header />
        <main id="contenu">{children}</main>
        <Footer />
      </body>
    </html>
  );
}

function Header() {
  return (
    <header>
      <div className="bandeau">
        <div className="page">
          <p>
            {PRACTICE.street}
            <span>
              , {PRACTICE.postalCode} {PRACTICE.city}
            </span>
          </p>
          <p>{openingSentence()}</p>
          <a href={PRACTICE.phoneHref}>{PRACTICE.phone}</a>
        </div>
      </div>
      <div className="entete">
        <div className="page">
          <a className="entete-nom" href="/">
            <strong>{PRACTICE.fullName}</strong>
            <span>Diététicienne-nutritionniste</span>
          </a>
          <nav aria-label="Navigation principale">
            <a href="/#consultations">Consultations</a>
            <a href="/#deroulement">Déroulement</a>
            <a href="/#tarifs">Tarifs</a>
            <a href="/#acces">Accès</a>
          </nav>
          <a className="bouton" href="/#rendez-vous">
            Prendre rendez-vous
          </a>
        </div>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="pied">
      <div className="page">
        <div>
          <p className="pied-nom">{PRACTICE.fullName}</p>
          <p>
            Diététicienne-nutritionniste
            <br />
            RPPS {PRACTICE.rpps}
            <br />
            SIRET {PRACTICE.siret}
          </p>
        </div>
        <div>
          <p>
            {PRACTICE.street}
            <br />
            {PRACTICE.postalCode} {PRACTICE.city}
          </p>
          <p>
            <a href={PRACTICE.phoneHref}>{PRACTICE.phone}</a>
            <br />
            <a href={`mailto:${PRACTICE.email}`}>{PRACTICE.email}</a>
          </p>
        </div>
        <div>
          <p>
            <a href="/mentions-legales">Mentions légales</a>
            <br />
            <a href="/confidentialite">Confidentialité</a>
          </p>
          <p>Les informations de ce site ne remplacent pas un avis médical.</p>
        </div>
      </div>
    </footer>
  );
}
