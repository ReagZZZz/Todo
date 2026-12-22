import { MESSAGE_RETENTION_MONTHS, PRACTICE } from '../cabinet/practice.ts';

const place = `${PRACTICE.street}, ${PRACTICE.postalCode} ${PRACTICE.city}`;

export function LegalNotice() {
  return (
    <article className="document page">
      <h1>Mentions légales</h1>

      <h2>Qui publie ce site</h2>
      <p>
        {PRACTICE.fullName}, {PRACTICE.title}, entreprise individuelle, {PRACTICE.registration}. Elle est aussi directrice de la
        publication.
      </p>
      <p>
        RPPS {PRACTICE.rpps}. SIRET {PRACTICE.siret}. Cabinet : {place}. Téléphone : {PRACTICE.phone}. E-mail :{' '}
        <a href={`mailto:${PRACTICE.email}`}>{PRACTICE.email}</a>.
      </p>

      <h2>Qui l’héberge</h2>
      <p>Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, États-Unis. Téléphone : +1 650 319 8930.</p>

      <h2>La profession</h2>
      <p>
        Le titre de diététicien est protégé par les articles L. 4371-1 et suivants du Code de la santé publique. Une consultation de
        diététique ne remplace pas un suivi médical.
      </p>

      <h2>En cas de désaccord</h2>
      <p>
        Parlons-en d’abord. Si nous n’y arrivons pas, vous pouvez saisir gratuitement un médiateur de la consommation (articles L. 611-1 et
        suivants du Code de la consommation).{' '}
        {PRACTICE.mediator || `Pour connaître celui dont relève le cabinet, écrivez à ${PRACTICE.email}.`}
      </p>

      <h2>Textes, dessins et caractères</h2>
      <p>Les textes et les dessins de ce site appartiennent à {PRACTICE.fullName}. Demandez-lui avant de les réutiliser. Le reste a ses auteurs :</p>
      <ul>
        <li>
          Le plan est tracé à partir des données d’<a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, © ses contributeurs,
          licence ODbL.
        </li>
        <li>
          Le texte courant est composé en <a href="https://luciole-vision.com">Luciole</a>, © Laurent Bourcellier et Jonathan Fabreguettes,{' '}
          <a href="/fonts/luciole-licence.txt">licence CC BY 4.0</a>. Ce caractère a été dessiné à Villeurbanne pour les personnes
          malvoyantes.
        </li>
        <li>
          Les titres sont composés en Savate, de Max Esnée, <a href="/fonts/savate-licence.txt">licence SIL OFL 1.1</a>.
        </li>
      </ul>
    </article>
  );
}

export function Privacy() {
  return (
    <article className="document page">
      <h1>Confidentialité</h1>

      <h2>Quand vous visitez le site</h2>
      <p>
        Rien n’est enregistré sur vous. Pas de cookie, pas de mesure d’audience, pas de service extérieur : même le plan et les caractères
        viennent de ce site. L’hébergeur, Cloudflare, traite votre adresse IP le temps de vous envoyer la page et de bloquer les attaques.
      </p>

      <h2>Quand vous écrivez par le formulaire</h2>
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

      <h2>Quand vous devenez patient</h2>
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
      <h1>Votre message est arrivé.</h1>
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
      <h1>Votre message n’est pas parti.</h1>
      <p>{reason}</p>
      <p>Revenez en arrière avec votre navigateur : ce que vous avez écrit est toujours là.</p>
    </article>
  );
}

export function NotFound() {
  return (
    <article className="document page">
      <h1>Cette table a été débarrassée.</h1>
      <p>Il n’y a rien à cette adresse : la page a changé de place, ou n’a jamais existé.</p>
      <p>
        <a href="/">Revenir à l’accueil</a>
      </p>
    </article>
  );
}
