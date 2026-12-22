import { duration, openingLines, QUARTER_MINUTES } from '../cabinet/hours.ts';
import { CREDENTIALS, PRACTICE, TARIFFS } from '../cabinet/practice.ts';
import { ContactForm } from './ContactForm.tsx';
import { Plan } from './Plan.tsx';
import { Quarter } from './Quarter.tsx';
import { Week } from './Week.tsx';

export function Home() {
  return (
    <>
      <div className="accueil page">
        <h1>
          Vous mangez 21 fois par semaine. <span>On commence par en changer deux ou trois.</span>
        </h1>
      </div>
      <Week />
      <Quarter />
      <Claire />
      <Tariffs />
      <Access />
      <Appointment />
    </>
  );
}

function Claire() {
  return (
    <section className="claire" aria-labelledby="claire-titre">
      <div className="page">
        <h2 id="claire-titre">On ne vous pèsera pas si vous n’en avez pas envie.</h2>
        <div className="claire-texte">
          <p>
            Je m’appelle {PRACTICE.fullName}. Je suis diététicienne-nutritionniste, et je ne donne pas de liste d’aliments interdits. Je
            regarde avec vous ce qui marche déjà, vos horaires, votre budget, ce que vous aimez manger, et on construit à partir de là.
          </p>
          <ul>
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
    <section className="tarifs" id="tarifs" aria-labelledby="tarifs-titre">
      <div className="page">
        <h2 id="tarifs-titre">Tarifs</h2>
        <table>
          <thead>
            <tr>
              <th scope="col">Séance</th>
              <th scope="col">Durée</th>
              <th scope="col">Plein tarif</th>
              <th scope="col">Étudiants, demandeurs d’emploi</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Bilan</th>
              <td>{duration(first.minutes)}</td>
              <td className="tarifs-prix">{first.euros} €</td>
              <td>{first.studentEuros} €</td>
            </tr>
            <tr>
              <th scope="row">Suivi</th>
              <td>{duration(followUp.minutes)}</td>
              <td className="tarifs-prix">{followUp.euros} €</td>
              <td>{followUp.studentEuros} €</td>
            </tr>
            <tr>
              <th scope="row">
                Trois mois <small>Un bilan et trois suivis</small>
              </th>
              <td>{duration(QUARTER_MINUTES)}</td>
              <td className="tarifs-prix">
                {quarter.euros} € <small>au lieu de {separate} €, en deux fois si vous préférez</small>
              </td>
              <td>
                <span className="lecteur">Pas de tarif réduit</span>
              </td>
            </tr>
          </tbody>
        </table>
        <div className="tarifs-notes">
          <p>
            Les tarifs sont les mêmes au cabinet et en visio. Pas besoin d’ordonnance. Vous réglez par carte, chèque ou espèces, ou par
            virement pour la visio.
          </p>
          <p>
            La Sécurité sociale ne rembourse pas les consultations de diététique, mais beaucoup de mutuelles prévoient un forfait, souvent
            entre 30 et 200 € par an. Je vous remets une facture avec mon numéro RPPS à chaque séance.
          </p>
        </div>
      </div>
    </section>
  );
}

function Access() {
  return (
    <section className="venir" id="venir" aria-labelledby="venir-titre">
      <Plan />
      <div className="venir-texte">
        <h2 id="venir-titre">Même le quartier est à carreaux.</h2>
        <address>
          {PRACTICE.street}
          <br />
          {PRACTICE.postalCode} {PRACTICE.city}
        </address>
        <p>
          Métro A, arrêt Foch, puis deux minutes tout droit. Bus C6 et 27. Arceaux à vélos devant l’immeuble, parking Morand à cinq ou six
          minutes à pied.
        </p>
        <p>Le cabinet est de plain-pied sur cour : on y entre en fauteuil comme en poussette.</p>
        <table>
          <caption className="lecteur">Horaires, sur rendez-vous</caption>
          <tbody>
            {openingLines().map(([days, hours]) => (
              <tr key={days}>
                <th scope="row">{days}</th>
                <td>{hours}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="venir-source">
          Plan : ©{' '}
          <a href="https://www.openstreetmap.org/copyright" rel="noreferrer">
            contributeurs d’OpenStreetMap
          </a>
        </p>
      </div>
    </section>
  );
}

function Appointment() {
  return (
    <section className="rdv page" id="rendez-vous" aria-labelledby="rdv-titre">
      <div className="rdv-direct">
        <h2 id="rdv-titre">Prendre rendez-vous</h2>
        <a className="rdv-telephone" href={PRACTICE.phoneHref}>
          {PRACTICE.phone}
        </a>
        <p>Si je ne décroche pas, je suis en consultation. Laissez un message, je vous rappelle dans la journée.</p>
        {PRACTICE.bookingUrl && (
          <a className="bouton" href={PRACTICE.bookingUrl} rel="noreferrer">
            Réserver en ligne
          </a>
        )}
        <p>
          Vous pouvez aussi m’écrire, ici ou à{' '}
          <span className="bloc">
            <a href={`mailto:${PRACTICE.email}`}>{PRACTICE.email}</a>.
          </span>{' '}
          Je réponds sous 24 à 48 heures, les jours ouvrés.
        </p>
        <p>Aucun horaire ne vous va ? Je peux recevoir tôt le matin, entre midi et deux, ou plus tard le soir. Demandez-moi.</p>
      </div>
      <ContactForm />
    </section>
  );
}
