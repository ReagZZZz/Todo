import type { ReactNode } from 'react';
import { clockTime } from '../cabinet/hours.ts';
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
        <meta name="theme-color" content="#c8174a" />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/icon-180.png" />
        <link rel="preload" href="/fonts/savate-5.3.1.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/fonts/luciole-2.002-regular.woff2" as="font" type="font/woff2" crossOrigin="" />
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
            <meta property="og:image" content={`${PRACTICE.siteUrl}/partage.png`} />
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

/** « Lyon 6e », avec le e en l'air. */
const ordinal = (text: string) => text.split(/(?<=\d)(e)\b/).map((part, i) => (i % 2 ? <sup key={i}>{part}</sup> : part));

function Header() {
  return (
    <header className="entete page">
      <a className="entete-nom" href="/">
        <strong>{PRACTICE.fullName}</strong>
        <span>
          Diététicienne-nutritionniste, {ordinal(PRACTICE.area)}
        </span>
      </a>
      <nav aria-label="Navigation principale">
        <a href="/#consultation">La consultation</a>
        <a href="/#tarifs">Tarifs</a>
        <a href="/#venir">Venir</a>
      </nav>
      <a className="bouton" href="/#rendez-vous">
        Prendre rendez-vous
      </a>
    </header>
  );
}

function Footer() {
  return (
    <footer className="pied">
      <div className="page">
        <p className="pied-nom">
          {PRACTICE.fullName}, {PRACTICE.street}, {PRACTICE.postalCode} {PRACTICE.city}
        </p>
        <p>
          <a href={PRACTICE.phoneHref}>{PRACTICE.phone}</a> <a href={`mailto:${PRACTICE.email}`}>{PRACTICE.email}</a>
        </p>
        <p>
          <a href="/mentions-legales">Mentions légales</a> <a href="/confidentialite">Confidentialité</a>
        </p>
        <p className="pied-avis">
          RPPS {PRACTICE.rpps}. SIRET {PRACTICE.siret}. Ce site donne des repères, pas un avis médical : en cas de doute, voyez votre médecin.
        </p>
      </div>
    </footer>
  );
}
