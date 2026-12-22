import { MESSAGE_RETENTION_MONTHS, PRACTICE } from '../cabinet/practice.ts';

const place = `${PRACTICE.street}, ${PRACTICE.postalCode} ${PRACTICE.city}`;

export function LegalNotice() {
  return (
    <article className="document page">
      <h1>Mentions légales</h1>

      <h2>Éditeur du site</h2>
      <p>
        {PRACTICE.fullName}, {PRACTICE.title}, entreprise individuelle, {PRACTICE.registration}. Elle est aussi directrice de la
        publication.
      </p>
      <p>
        RPPS {PRACTICE.rpps}. SIRET {PRACTICE.siret}. Cabinet : {place}. Téléphone : {PRACTICE.phone}. E-mail :{' '}
        <a href={`mailto:${PRACTICE.email}`}>{PRACTICE.email}</a>.
      </p>

      <h2>Hébergeur</h2>
      <p>Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, États-Unis. Téléphone : +1 650 319 8930.</p>

      <h2>Profession réglementée</h2>
      <p>
        Le titre de diététicien est protégé par les articles L. 4371-1 et suivants du Code de la santé publique. Une consultation de
        diététique ne remplace pas un suivi médical.
      </p>

      <h2>Médiation de la consommation</h2>
      <p>
        En cas de désaccord, contactez d’abord le cabinet. Si aucune solution n’est trouvée, vous pouvez saisir gratuitement un médiateur de la consommation (articles L. 611-1 et
        suivants du Code de la consommation).{' '}
        {PRACTICE.mediator || `Pour connaître celui dont relève le cabinet, écrivez à ${PRACTICE.email}.`}
      </p>

      <h2>Propriété intellectuelle et crédits</h2>
      <p>Les textes de ce site appartiennent à {PRACTICE.fullName}. Toute reprise demande son accord. Les autres éléments ont leurs auteurs :</p>
      <ul>
        <li>
          Plan : données d’<a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, © ses contributeurs, licence ODbL.
        </li>
        <li>
          Photographie de l’accueil : <a href="https://commons.wikimedia.org/wiki/File:Vegetables(byWebvilla).jpg">Webvilla</a>, domaine public
          (CC0).
        </li>
        <li>
          Caractères : <a href="/fonts/source-serif-4-licence.txt">Source Serif 4</a> et{' '}
          <a href="/fonts/source-sans-3-licence.txt">Source Sans 3</a>, d’Adobe, licence SIL OFL 1.1.
        </li>
      </ul>
    </article>
  );
}

export function Privacy() {
  return (
    <article className="document page">
      <h1>Confidentialité</h1>

      <h2>Visite du site</h2>
      <p>
        Rien n’est enregistré sur vous. Pas de cookie, pas de mesure d’audience, pas de service extérieur : même le plan et les caractères
        viennent de ce site. L’hébergeur, Cloudflare, traite votre adresse IP le temps de vous envoyer la page et de bloquer les attaques.
      </p>

      <h2>Formulaire de contact</h2>
      <p>
        {PRACTICE.fullName} ({place}) est responsable de ce que vous envoyez : votre nom, votre e-mail, votre message, et si vous les donnez,
        votre téléphone et le sujet. Cela sert à vous répondre et à fixer un rendez-vous, avec votre accord (article 6.1.a du RGPD). Vous
        pouvez le retirer à tout moment.
      </p>
      <p>
        Votre message est chiffré, puis gardé par l’hébergeur du site, Cloudflare, sur des serveurs de l’Union européenne.{' '}
        {PRACTICE.firstName} le lit dans un espace fermé par un mot de passe et par un code sur son téléphone. Il est effacé automatiquement au
        bout de {MESSAGE_RETENTION_MONTHS} mois, plus tôt si vous le demandez. Il n’est ni vendu, ni transmis à quelqu’un d’autre.
      </p>
      <p>N’y mettez pas d’ordonnance ni de résultat d’analyse. Ce formulaire sert à prendre contact, pas à transmettre un dossier médical.</p>

      <h2>Dossier de suivi</h2>
      <p>
        Votre dossier de suivi n’est pas conservé par ce site. Il est tenu par le cabinet, sur son propre ordinateur, où il est chiffré.
      </p>

      <h2>Vos droits</h2>
      <p>
        Vous pouvez demander à voir vos données, à les récupérer, à les corriger, à en limiter l’usage ou à les faire effacer, en écrivant à{' '}
        <a href={`mailto:${PRACTICE.email}`}>{PRACTICE.email}</a>. Si la réponse ne vous convient pas, vous pouvez vous adresser à la{' '}
        <a href="https://www.cnil.fr/fr/plaintes" rel="noreferrer">
          CNIL
        </a>
        .
      </p>
    </article>
  );
}

export function MessageReceived() {
  return (
    <article className="document page">
      <h1>Votre message a bien été envoyé</h1>
      <p>Je vous réponds sous 24 à 48 heures, les jours ouvrés.</p>
      <p>
        <a href="/">Revenir à l’accueil</a>
      </p>
    </article>
  );
}

export function MessageRefused({ reason }: { reason: string }) {
  return (
    <article className="document page">
      <h1>Votre message n’a pas été envoyé</h1>
      <p>{reason}</p>
      <p>Revenez en arrière avec votre navigateur : ce que vous avez écrit est toujours là.</p>
    </article>
  );
}

export function NotFound() {
  return (
    <article className="document page">
      <h1>Page introuvable</h1>
      <p>Cette page n’existe pas ou n’existe plus.</p>
      <p>
        <a href="/">Revenir à l’accueil</a>
      </p>
    </article>
  );
}
