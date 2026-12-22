import { PLACES, PRACTICE, SUBJECTS } from '../cabinet/practice.ts';

/** Fonctionne sans JavaScript ; client.ts ne fait qu'éviter le changement de page. */
export function ContactForm() {
  return (
    <form className="contact-form reveal" id="formulaire" aria-labelledby="formulaire-titre" action="/api/contact" method="post">
      <h3 id="formulaire-titre">M’écrire un message</h3>
      <div className="form-grid">
        <p className="form-field">
          <label htmlFor="f-name">Prénom et nom *</label>
          <input id="f-name" name="name" required minLength={2} maxLength={120} autoComplete="name" placeholder="Votre prénom et nom" />
        </p>
        <p className="form-field">
          <label htmlFor="f-email">E-mail *</label>
          <input id="f-email" name="email" type="email" required maxLength={160} autoComplete="email" placeholder="vous@exemple.fr" />
        </p>
        <p className="form-field">
          <label htmlFor="f-phone">Téléphone (facultatif)</label>
          <input id="f-phone" name="phone" type="tel" maxLength={24} autoComplete="tel" placeholder="06 ..." />
        </p>
        <p className="form-field">
          <label htmlFor="f-place">Format souhaité</label>
          <select id="f-place" name="place" defaultValue="cabinet">
            {Object.entries(PLACES).map(([id, label]) => (
              <option key={id} value={id}>
                {id === 'cabinet' ? `${label} (${PRACTICE.area})` : label}
              </option>
            ))}
          </select>
        </p>
      </div>
      <p className="form-field">
        <label htmlFor="f-subject">Sujet (facultatif)</label>
        <select id="f-subject" name="subject" defaultValue="">
          <option value="">À préciser au rendez-vous</option>
          {Object.entries(SUBJECTS).map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </p>
      <p className="form-field">
        <label htmlFor="f-message">Votre message *</label>
        <textarea
          id="f-message"
          name="message"
          rows={4}
          required
          minLength={10}
          maxLength={2000}
          placeholder="Expliquez-moi en quelques lignes ce que vous recherchez ou les horaires qui vous arrangent."
        />
      </p>
      {/* Piège à robots : invisible, et ignoré par les lecteurs d'écran comme par la touche Tab. */}
      <p className="visually-hidden" aria-hidden="true">
        <label htmlFor="f-complement">Laissez ce champ vide</label>
        <input id="f-complement" name="complement" tabIndex={-1} autoComplete="off" />
      </p>
      <label className="form-checkbox" htmlFor="f-consent">
        <input id="f-consent" name="consent" type="checkbox" required />
        <span>
          J’accepte que mes coordonnées soient utilisées uniquement par {PRACTICE.fullName} pour répondre à ma demande, selon la{' '}
          <a href="/confidentialite" className="text-link">
            politique de confidentialité
          </a>
          .&nbsp;*
        </span>
      </label>
      <p className="form-feedback" id="formulaire-etat" role="status" tabIndex={-1} />
      <button type="submit" className="btn btn-primary">
        Envoyer mon message
      </button>
    </form>
  );
}
