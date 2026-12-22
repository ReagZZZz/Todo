import { duration, openingLines, QUARTER_MINUTES } from '../cabinet/hours.ts';
import { CREDENTIALS, PRACTICE, TARIFFS } from '../cabinet/practice.ts';
import { REASONS } from '../cabinet/reasons.ts';
import { ContactForm } from './ContactForm.tsx';
import { Plan } from './Plan.tsx';

export function Home() {
  return (
    <>
      <Welcome />
      <Practical />
      <Consultations />
      <FollowUp />
      <Practitioner />
      <Tariffs />
      <Access />
      <Appointment />
    </>
  );
}

/** « Lyon 6e », avec le « e » en exposant. */
function Area() {
  const [, place, ordinal] = /^(.*\d)(er?)$/.exec(PRACTICE.area) ?? ['', PRACTICE.area];
  return (
    <>
      {place}
      {ordinal && <sup>{ordinal}</sup>}
    </>
  );
}

function Welcome() {
  return (
    <section className="accueil" aria-labelledby="accueil-titre">
      <div className="page">
        <div className="accueil-texte">
          <h1 id="accueil-titre">
            Diététicienne-nutritionniste à <Area />
          </h1>
          <p>
            Je vous reçois au cabinet ou en visio pour un bilan, puis un suivi adapté à votre santé, à vos habitudes et à votre budget. Sans
            régime restrictif, et sans ordonnance.
          </p>
          <p className="accueil-actions">
            <a className="bouton" href="#rendez-vous">
              Prendre rendez-vous
            </a>
            <a className="bouton secondaire" href={PRACTICE.phoneHref}>
              <span className="lecteur">Appeler le </span>
              {PRACTICE.phone}
            </a>
          </p>
        </div>
        <img
          src="/images/legumes-1200.webp"
          srcSet="/images/legumes-720.webp 720w, /images/legumes-1200.webp 1200w"
          sizes="(min-width: 60rem) 34rem, 100vw"
          width="1200"
          height="900"
          alt=""
        />
      </div>
    </section>
  );
}

function OpeningHours() {
  return (
    <table className="horaires">
      <caption className="lecteur">Horaires d’ouverture</caption>
      <tbody>
        {openingLines().map(([days, hours]) => (
          <tr key={days}>
            <th scope="row">{days}</th>
            <td>{hours}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Ce que l'on vient chercher le plus souvent, sans avoir à descendre dans la page. */
function Practical() {
  const { first, followUp } = TARIFFS;
  return (
    <section className="pratique page" aria-label="Informations pratiques">
      <div>
        <h2>Adresse</h2>
        <p>
          {PRACTICE.street}
          <br />
          {PRACTICE.postalCode} {PRACTICE.city}
        </p>
        <p>
          <a href="#acces">Plan et accès</a>
        </p>
      </div>
      <div>
        <h2>Horaires</h2>
        <OpeningHours />
        <p>Sur rendez-vous</p>
      </div>
      <div>
        <h2>Tarifs</h2>
        <table className="horaires">
          <caption className="lecteur">Tarifs principaux</caption>
          <tbody>
            {[first, followUp].map(({ label, minutes, euros }) => (
              <tr key={label}>
                <th scope="row">
                  {label}, {duration(minutes)}
                </th>
                <td>{euros} €</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          <a href="#tarifs">Tarifs et remboursement</a>
        </p>
      </div>
    </section>
  );
}

function Consultations() {
  return (
    <section className="partie" id="consultations" aria-labelledby="consultations-titre">
      <div className="page">
        <h2 id="consultations-titre">Motifs de consultation</h2>
        <div className="motifs">
          {REASONS.map(({ id, title, text, bring }) => (
            <article key={id}>
              <h3>{title}</h3>
              <p>{text}</p>
              {bring && <p className="motifs-apporter">À apporter : {bring}.</p>}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function FollowUp() {
  const { first, followUp } = TARIFFS;
  const steps = [
    {
      title: 'Le bilan',
      detail: `${duration(first.minutes)}, ${first.euros} €`,
      text: 'Nous faisons le point sur votre santé, vos journées, vos goûts et ce que vous attendez de la consultation.',
    },
    {
      title: 'Le compte rendu',
      detail: 'Sous 48 heures',
      text: 'Vous recevez par écrit deux ou trois premières pistes, choisies ensemble et réalistes au quotidien.',
    },
    {
      title: 'Les suivis',
      detail: `${duration(followUp.minutes)}, ${followUp.euros} €`,
      text: 'Toutes les trois à cinq semaines, nous regardons ce qui a fonctionné et nous ajustons le reste.',
    },
    {
      title: 'La fin du suivi',
      detail: 'À votre rythme',
      text: 'Les séances s’espacent peu à peu, jusqu’à ce que vous n’en ayez plus besoin.',
    },
  ];
  return (
    <section className="partie teintee" id="deroulement" aria-labelledby="deroulement-titre">
      <div className="page">
        <h2 id="deroulement-titre">Déroulement du suivi</h2>
        <ol className="etapes">
          {steps.map(({ title, detail, text }) => (
            <li key={title}>
              <h3>{title}</h3>
              <p className="etapes-detail">{detail}</p>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Practitioner() {
  return (
    <section className="partie" id="praticienne" aria-labelledby="praticienne-titre">
      <div className="page deux">
        <div>
          <h2 id="praticienne-titre">{PRACTICE.fullName}</h2>
          <p className="chapeau">
            Je suis {PRACTICE.title}. Je ne donne pas de liste d’aliments interdits : je regarde avec vous ce qui fonctionne déjà, vos
            horaires, votre budget et ce que vous aimez manger, et nous construisons à partir de là.
          </p>
          <p>
            Une consultation de diététique complète le suivi de votre médecin, elle ne le remplace pas. Avec votre accord, je peux échanger
            avec les professionnels de santé qui vous accompagnent.
          </p>
        </div>
        <div>
          <h3>Formation et spécialités</h3>
          <ul className="diplomes">
            {CREDENTIALS.map(({ title, detail }) => (
              <li key={title}>
                <strong>{title}</strong>
                <span>{detail}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Tariffs() {
  const { first, followUp, quarter } = TARIFFS;
  const separate = first.euros + quarter.followUps * followUp.euros;
  return (
    <section className="partie teintee" id="tarifs" aria-labelledby="tarifs-titre">
      <div className="page">
        <h2 id="tarifs-titre">Tarifs et remboursement</h2>
        <table className="tarifs">
          <thead>
            <tr>
              <th scope="col">Consultation</th>
              <th scope="col">Durée</th>
              <th scope="col">Tarif</th>
              <th scope="col">Tarif réduit</th>
            </tr>
          </thead>
          <tbody>
            {[first, followUp].map(({ label, minutes, euros, studentEuros }) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td>{duration(minutes)}</td>
                <td className="tarifs-prix">{euros} €</td>
                <td data-reduit>{studentEuros} €</td>
              </tr>
            ))}
            <tr>
              <th scope="row">
                Forfait trois mois <small>Un bilan et trois suivis. Payable en deux fois.</small>
              </th>
              <td>{duration(QUARTER_MINUTES)}</td>
              <td className="tarifs-prix">
                {quarter.euros} € <small>au lieu de {separate} €</small>
              </td>
              <td>
                <span className="lecteur">Pas de tarif réduit</span>
              </td>
            </tr>
          </tbody>
        </table>
        <div className="tarifs-notes">
          <div>
            <h3>Règlement</h3>
            <p>
              Les tarifs sont les mêmes au cabinet et en visio. Vous réglez par carte, chèque ou espèces, ou par virement pour la visio. Le
              tarif réduit s’adresse aux étudiants et aux demandeurs d’emploi.
            </p>
          </div>
          <div>
            <h3>Remboursement</h3>
            <p>
              La Sécurité sociale ne rembourse pas les consultations de diététique. Beaucoup de mutuelles prévoient un forfait, souvent entre
              30 et 200 € par an. Une facture avec mon numéro RPPS vous est remise à chaque séance.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Access() {
  return (
    <section className="partie" id="acces" aria-labelledby="acces-titre">
      <div className="page">
        <h2 id="acces-titre">Accès au cabinet</h2>
        <div className="acces">
          <figure>
            <Plan />
            <figcaption>
              Plan : ©{' '}
              <a href="https://www.openstreetmap.org/copyright" rel="noreferrer">
                contributeurs d’OpenStreetMap
              </a>
            </figcaption>
          </figure>
          <dl>
            <div>
              <dt>Adresse</dt>
              <dd>
                {PRACTICE.street}
                <br />
                {PRACTICE.postalCode} {PRACTICE.city}
              </dd>
            </div>
            <div>
              <dt>Transports</dt>
              <dd>Métro A, arrêt Foch, à deux minutes à pied. Bus C6 et 27.</dd>
            </div>
            <div>
              <dt>Stationnement</dt>
              <dd>Parking Morand, à cinq ou six minutes à pied. Arceaux à vélos devant l’immeuble.</dd>
            </div>
            <div>
              <dt>Accessibilité</dt>
              <dd>Cabinet de plain-pied sur cour, accessible en fauteuil roulant et avec une poussette.</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}

function Appointment() {
  return (
    <section className="partie teintee" id="rendez-vous" aria-labelledby="rdv-titre">
      <div className="page rdv">
        <div>
          <h2 id="rdv-titre">Prendre rendez-vous</h2>
          <h3>Par téléphone</h3>
          <p>
            <a className="rdv-telephone" href={PRACTICE.phoneHref}>
              {PRACTICE.phone}
            </a>
          </p>
          <p>Si je suis en consultation, laissez un message : je vous rappelle dans la journée.</p>
          {PRACTICE.bookingUrl && (
            <>
              <h3>En ligne</h3>
              <p>
                <a className="bouton" href={PRACTICE.bookingUrl} rel="noreferrer">
                  Réserver un créneau
                </a>
              </p>
            </>
          )}
          <h3>Par écrit</h3>
          <p>
            Avec ce formulaire, ou à{' '}
            <span className="bloc">
              <a href={`mailto:${PRACTICE.email}`}>{PRACTICE.email}</a>.
            </span>{' '}
            Je réponds sous 24 à 48 heures, les jours ouvrés.
          </p>
          <h3>Horaires</h3>
          <OpeningHours />
          <p>D’autres horaires sont possibles sur demande, tôt le matin, à midi ou en soirée.</p>
        </div>
        <ContactForm />
      </div>
    </section>
  );
}
