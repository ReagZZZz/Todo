import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Installation, SignIn, Unavailable } from '../access/Access.tsx';
import { PRACTICE, TARIFFS } from '../cabinet/practice.ts';
import { Home } from './Home.tsx';
import { LegalNotice, MessageReceived, MessageRefused, NotFound, Privacy } from './Legal.tsx';
import { type Entry, Page } from './Shell.tsx';
import { frenchPage } from './typography.ts';

/** Emplacement que le Worker remplace par la raison du refus. */
const REASON_SLOT = '%RAISON%';

const html = (page: ReactElement) => `<!doctype html>${frenchPage(renderToStaticMarkup(page))}\n`;

export function renderSite(entry: Entry): Record<string, string> {
  const expires = new Date();
  expires.setMonth(expires.getMonth() + 11);
  return {
    'index.html': html(
      <Page
        entry={entry}
        home
        path="/"
        title={`${PRACTICE.fullName}, diététicienne-nutritionniste à ${PRACTICE.area} et en visio`}
        description={`Vous mangez 21 fois par semaine, on commence par en changer deux ou trois. Consultations de diététique au cabinet à ${PRACTICE.area} ou en visio, sans régime. Bilan ${TARIFFS.first.euros} €, suivi ${TARIFFS.followUp.euros} €, tarif étudiant.`}
      >
        <Home />
      </Page>
    ),
    'mentions-legales.html': html(
      <Page entry={entry} path="/mentions-legales" title={`Mentions légales, ${PRACTICE.fullName}`}>
        <LegalNotice />
      </Page>
    ),
    'confidentialite.html': html(
      <Page entry={entry} path="/confidentialite" title={`Confidentialité, ${PRACTICE.fullName}`}>
        <Privacy />
      </Page>
    ),
    'message-recu.html': html(
      <Page entry={entry} title={`Message reçu, ${PRACTICE.fullName}`}>
        <MessageReceived />
      </Page>
    ),
    '404.html': html(
      <Page entry={entry} title={`Page introuvable, ${PRACTICE.fullName}`}>
        <NotFound />
      </Page>
    ),
    'robots.txt': `User-agent: *\nAllow: /\n\nSitemap: ${PRACTICE.siteUrl}/sitemap.xml\n`,
    'sitemap.xml': `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', '/mentions-legales', '/confidentialite']
      .map((path) => `<url><loc>${PRACTICE.siteUrl}${path}</loc></url>`)
      .join('')}</urlset>\n`,
    '.well-known/security.txt': `Contact: mailto:${PRACTICE.email}\nExpires: ${expires.toISOString()}\nPreferred-Languages: fr, en\nCanonical: ${PRACTICE.siteUrl}/.well-known/security.txt\n`,
  };
}

export const renderAccess = (entry: Entry) => ({
  connexion: html(<SignIn entry={entry} />),
  installation: html(<Installation entry={entry} />),
  indisponible: html(<Unavailable entry={entry} />),
});

/** La page qui répond à un envoi du formulaire sans JavaScript, quand le message est refusé. */
export const renderRefusal = (entry: Entry) =>
  html(
    <Page entry={entry} title={`Message non envoyé, ${PRACTICE.fullName}`}>
      <MessageRefused reason={REASON_SLOT} />
    </Page>
  );

/** Diétia se dessine dans le navigateur : la page n'apporte que ses fichiers, servis par le Worker. */
export const renderGestion = (entry: Entry) =>
  html(
    <html lang="fr">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Diétia</title>
        <meta name="robots" content="noindex" />
        <meta name="theme-color" content="#c8174a" />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        {entry.styles.map((href) => (
          <link key={href} rel="stylesheet" href={href} />
        ))}
        <script type="module" src={entry.script} />
      </head>
      <body>
        <div id="dietia" />
        {/* Ce qui s’imprime, à part de l’écran. */}
        <div id="papier" />
        <noscript>Diétia a besoin de JavaScript. Activez-le pour ce site, puis rechargez la page.</noscript>
      </body>
    </html>
  );
