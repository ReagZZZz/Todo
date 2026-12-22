import type { ReactNode } from 'react';
import { PRACTICE } from '../cabinet/practice.ts';
import type { Entry } from '../site/Shell.tsx';

/**
 * Les trois pages devant Diétia : connexion, installation, et « pas encore ouverte ».
 * Elles sont publiques, donc ne disent rien de ce qu'il y a derrière.
 */

interface Props {
  entry: Entry;
  mode: 'connexion' | 'installation' | 'indisponible';
  title: string;
  children: ReactNode;
}

function AccessPage({ entry, mode, title, children }: Props) {
  return (
    <html lang="fr">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{title}</title>
        <meta name="robots" content="noindex" />
        <meta name="theme-color" content="#143b59" />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="preload" href="/fonts/source-sans-3-5.3.2.woff2" as="font" type="font/woff2" crossOrigin="" />
        {entry.styles.map((href) => (
          <link key={href} rel="stylesheet" href={href} />
        ))}
        <script type="module" src={entry.script} />
      </head>
      <body data-mode={mode}>
        <main className="porte">
          <p className="porte-nom">
            <strong>Diétia</strong> Espace praticien
          </p>
          {children}
          <p className="porte-pied">
            <a href="/">Retour au site du cabinet</a>
          </p>
        </main>
      </body>
    </html>
  );
}

const NeedsScript = () => (
  <noscript>
    <p className="erreur">Diétia a besoin de JavaScript. Activez-le pour ce site, puis rechargez la page.</p>
  </noscript>
);

const Step = ({ number }: { number: 1 | 2 | 3 }) => <p className="porte-etape">Étape {number} sur 3</p>;

/** Aide les gestionnaires de mots de passe à ranger l'accès sous un nom. */
const HiddenUser = () => <input className="lecteur" type="text" name="username" autoComplete="username" defaultValue={PRACTICE.fullName} readOnly tabIndex={-1} aria-hidden="true" />;

export function SignIn({ entry }: { entry: Entry }) {
  return (
    <AccessPage entry={entry} mode="connexion" title="Connexion à Diétia">
      <h1>Connexion</h1>
      <p>Cet espace est réservé à la praticienne du cabinet.</p>
      <NeedsScript />
      <form id="connexion" action="/gestion/api/connexion" method="post">
        <HiddenUser />
        <p className="champ">
          <label htmlFor="password">Mot de passe</label>
          <input id="password" name="password" type="password" required maxLength={512} autoComplete="current-password" />
        </p>
        <p className="champ" id="champ-code">
          <label htmlFor="code">Code à six chiffres</label>
          <input id="code" name="code" className="chiffres" required maxLength={12} inputMode="numeric" autoComplete="one-time-code" aria-describedby="code-aide" />
          <span className="aide" id="code-aide">
            Affiché par l’application d’authentification de votre téléphone.
          </span>
        </p>
        <p className="porte-erreur erreur" role="alert" />
        <button className="bouton" type="submit">
          Se connecter
        </button>
        <button className="lien" type="button" id="secours">
          Utiliser un code de secours
        </button>
      </form>
    </AccessPage>
  );
}

export function Installation({ entry }: { entry: Entry }) {
  return (
    <AccessPage entry={entry} mode="installation" title="Installer Diétia">
      <NeedsScript />

      <form id="etape-code" action="/gestion/api/installation/preparation" method="post">
        <Step number={1} />
        <h1>Installation de votre accès</h1>
        <p>Comptez cinq minutes, et gardez votre téléphone à portée de main.</p>
        <p className="champ">
          <label htmlFor="setupCode">Code d’installation</label>
          <input id="setupCode" name="setupCode" className="chiffres" required maxLength={200} autoComplete="off" autoCapitalize="none" spellCheck={false} aria-describedby="setup-aide" />
          <span className="aide" id="setup-aide">
            Affiché par la commande <code>npm run secrets</code>.
          </span>
        </p>
        <p className="porte-erreur erreur" role="alert" />
        <button className="bouton" type="submit">
          Continuer
        </button>
      </form>

      <form id="etape-acces" action="/gestion/api/installation" method="post" hidden>
        <Step number={2} />
        <h1>Associer votre téléphone</h1>
        <p>
          Scannez ce code avec une application d’authentification : Aegis, 2FAS, Google Authenticator, ou celle de votre gestionnaire de mots de
          passe. Elle affichera un code à six chiffres, renouvelé toutes les trente secondes.
        </p>
        <div id="qr" />
        <p className="porte-cle">
          Pas d’appareil photo ? Saisissez cette clé dans l’application : <code id="cle" />
        </p>
        <HiddenUser />
        <p className="champ">
          <label htmlFor="code">Code affiché par l’application</label>
          <input id="code" name="code" className="chiffres" required maxLength={7} inputMode="numeric" autoComplete="one-time-code" />
        </p>
        <p className="champ">
          <label htmlFor="password">Choisissez un mot de passe</label>
          <input id="password" name="password" type="password" required minLength={12} maxLength={128} autoComplete="new-password" aria-describedby="password-aide" />
          <span className="aide" id="password-aide">
            Douze caractères au moins. Quatre mots sans rapport entre eux font un bon mot de passe.
          </span>
        </p>
        <p className="champ champ-accord">
          <input id="voir" type="checkbox" />
          <label htmlFor="voir">Afficher le mot de passe</label>
        </p>
        <p className="porte-erreur erreur" role="alert" />
        <button className="bouton" type="submit">
          Créer mon accès
        </button>
      </form>

      <section id="etape-secours" hidden>
        <Step number={3} />
        <h1 tabIndex={-1}>Vos codes de secours</h1>
        <p>
          Si vous perdez votre téléphone, un de ces huit codes permet de vous connecter. Chacun sert une seule fois. Ils ne seront plus affichés :
          imprimez-les, ou recopiez-les dans un endroit sûr.
        </p>
        <ol id="codes" />
        <p className="porte-actions">
          <button className="lien" type="button" id="copier">
            Copier les codes
          </button>
          <button className="lien" type="button" id="imprimer">
            Imprimer
          </button>
        </p>
        <p className="champ champ-accord">
          <input id="ranges" type="checkbox" />
          <label htmlFor="ranges">J’ai conservé mes codes de secours</label>
        </p>
        <button className="bouton" type="button" id="entrer" disabled>
          Ouvrir Diétia
        </button>
      </section>
    </AccessPage>
  );
}

export function Unavailable({ entry }: { entry: Entry }) {
  return (
    <AccessPage entry={entry} mode="indisponible" title="Espace fermé">
      <h1>Espace fermé</h1>
      <p>Cet espace n’est pas accessible pour le moment. Ses clés de sécurité manquent, ou ne correspondent plus à celles de l’installation.</p>
      <p>
        Si vous administrez ce site, la marche à suivre est dans <code>ARCHITECTURE.md</code>, au chapitre « Mettre en service ».
      </p>
    </AccessPage>
  );
}
