import { PLACES, PRACTICE, SUBJECTS } from '../cabinet/practice.ts';

/** Fonctionne sans JavaScript ; client.ts ne fait qu'éviter le changement de page. */
export function ContactForm() {
  return (
    <form className="formulaire" id="formulaire" aria-label="Demande de rendez-vous" action="/api/contact" method="post">
      <p className="champ">
        <label htmlFor="f-name">Prénom et nom</label>
        <input id="f-name" name="name" required minLength={2} maxLength={120} autoComplete="name" />
      </p>
      <p className="champ">
        <label htmlFor="f-email">E-mail</label>
        <input id="f-email" name="email" type="email" required maxLength={160} autoComplete="email" />
      </p>
      <p className="champ">
        <label htmlFor="f-phone">
          Téléphone <span className="facultatif">facultatif</span>
        </label>
        <input id="f-phone" name="phone" type="tel" maxLength={24} autoComplete="tel" />
      </p>
      <p className="champ">
        <label htmlFor="f-subject">
          Sujet <span className="facultatif">facultatif</span>
        </label>
        <select id="f-subject" name="subject" defaultValue="">
          <option value="">À préciser au rendez-vous</option>
          {Object.entries(SUBJECTS).map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </p>
      <fieldset className="champ champ-large champ-lieu">
        <legend>Lieu de la consultation</legend>
        {Object.entries(PLACES).map(([id, label]) => (
          <label key={id}>
            <input type="radio" name="place" value={id} defaultChecked={id === 'cabinet'} /> {label}
          </label>
        ))}
      </fieldset>
      <p className="champ champ-large">
        <label htmlFor="f-message">Votre message</label>
        <textarea id="f-message" name="message" rows={6} required minLength={10} maxLength={2000} aria-describedby="f-message-aide" />
        <span className="aide" id="f-message-aide">
          N’envoyez ni ordonnance ni résultats d’analyses : nous les regarderons ensemble en consultation.
        </span>
      </p>
      {/* Piège à robots : invisible, et ignoré par les lecteurs d'écran comme par la touche Tab. */}
      <p className="lecteur" aria-hidden="true">
        <label htmlFor="f-complement">Laissez ce champ vide</label>
        <input id="f-complement" name="complement" tabIndex={-1} autoComplete="off" />
      </p>
      <p className="champ champ-large champ-accord">
        <input id="f-consent" name="consent" type="checkbox" required />
        <label htmlFor="f-consent">
          J’accepte que {PRACTICE.fullName} conserve ces informations pour me répondre. <a href="/confidentialite">Politique de confidentialité</a>
        </label>
      </p>
      <p className="champ-large formulaire-envoi">
        <button className="bouton" type="submit">
          Envoyer
        </button>
        <span className="formulaire-etat" id="formulaire-etat" role="status" />
      </p>
    </form>
  );
}
