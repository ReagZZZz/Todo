import type { ReactNode } from 'react';
import { duration, openingLines } from '../cabinet/hours.ts';
import { CREDENTIALS, PRACTICE, TARIFFS } from '../cabinet/practice.ts';
import { REASONS } from '../cabinet/reasons.ts';
import { ContactForm } from './ContactForm.tsx';
import { Plan } from './Plan.tsx';

/** « reveal » : ces blocs apparaissent en douceur quand on descend dans la page (client.ts). */
export function Home() {
  return (
    <>
      <Hero />
      <ForWhom />
      <Steps />
      <Credentials />
      <Tariffs />
      <Access />
      <Contact />
    </>
  );
}

/** La réservation s'ouvre dans un nouvel onglet, sans rien dire du site d'où l'on vient. */
export function BookingLink({ className = '', children = 'Prendre rendez-vous' }: { className?: string; children?: ReactNode }) {
  return (
    <a href={PRACTICE.bookingUrl} target="_blank" rel="noopener noreferrer" className={`btn btn-primary ${className}`.trim()}>
      {children}
    </a>
  );
}

function Hero() {
  return (
    <section id="top" className="hero" aria-labelledby="accueil-titre">
      <div className="container hero-grid">
        <div>
          <p className="hero-place">Diététicienne-nutritionniste · {PRACTICE.area} &amp; téléconsultation</p>
          <h1 id="accueil-titre">Retrouver un équilibre alimentaire simple, sans régime et sans pression.</h1>
          <p className="hero-text">
            Je suis {PRACTICE.fullName}, {PRACTICE.title}. Je vous reçois au cabinet à {PRACTICE.area} ou en visio pour faire le point sur votre
            alimentation, sans interdits et en partant de votre quotidien.
          </p>
          <div className="hero-actions">
            <BookingLink />
            <a href="#contact" className="btn btn-outline">
              Me contacter
            </a>
          </div>
          <p className="hero-footnote">
            <span>N° RPPS {PRACTICE.rpps}</span>
            <span aria-hidden="true">·</span>
            <span>Sans ordonnance</span>
            <span aria-hidden="true">·</span>
            <span>Facture mutuelle fournie</span>
          </p>
        </div>

        <figure className="hero-figure">
          <div className="hero-photo">
            <img
              src="/images/portrait-dieteticienne.jpg"
              alt={`Portrait de ${PRACTICE.fullName}, diététicienne-nutritionniste à ${PRACTICE.area}`}
              fetchPriority="high"
              width="810"
              height="1080"
            />
          </div>
          <figcaption className="hero-caption">
            <span>{PRACTICE.fullName}</span>
            <span>
              {PRACTICE.street}, {PRACTICE.area}
            </span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}

function ForWhom() {
  return (
    <section id="pour-qui" className="band band-white" aria-labelledby="pour-qui-titre">
      <div className="container split-layout">
        <div className="split-sticky reveal">
          <span className="kicker">Pour qui ?</span>
          <h2 id="pour-qui-titre">Quand venir consulter ?</h2>
          <p className="split-intro">
            Il n’y a pas besoin d’attendre un gros souci de santé pour faire le point. On peut se voir pour un objectif précis comme pour poser
            quelques questions sur vos repas.
          </p>

          {/* Chaque pastille est suivie de sa réponse, que la feuille de style montre quand elle est choisie. */}
          <fieldset className="helper-box">
            <legend className="helper-label">Quel est votre besoin principal ?</legend>
            {REASONS.map(({ id, short, advice }) => [
              <label key={id} className="helper-chip">
                <input type="radio" name="besoin" value={id} aria-describedby={`conseil-${id}`} />
                {short}
              </label>,
              <p key={`conseil-${id}`} id={`conseil-${id}`} className="helper-answer">
                {advice}{' '}
                <a href="#contact" className="text-link" data-sujet={id}>
                  Me contacter à ce sujet →
                </a>
              </p>,
            ])}
          </fieldset>
        </div>

        <div className="editorial-list reveal">
          {REASONS.map(({ id, title, tagline, detail, points }, index) => (
            <details key={id} className="editorial-row" name="motif" open={index === 0}>
              <summary className="editorial-row-btn">
                <span>
                  <span className="editorial-row-title">{title}</span>
                  <span className="editorial-row-sub">{tagline}</span>
                </span>
              </summary>
              <div className="editorial-row-body">
                <p>{detail}</p>
                <ul className="editorial-row-points">
                  {points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
                <a href="#contact" className="text-link" data-sujet={id}>
                  Me contacter pour en discuter →
                </a>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function Steps() {
  const { first, followUp } = TARIFFS;
  const steps = [
    {
      title: 'Le premier bilan',
      meta: `${duration(first.minutes)} · Cabinet ou visio`,
      text: 'On prend une heure pour discuter tranquillement : vos journées, ce que vous aimez manger, vos contraintes, votre santé et ce que vous attendez du suivi. Pas besoin de monter sur la balance si vous ne voulez pas. On pose déjà deux ou trois pistes concrètes ensemble.',
    },
    {
      title: 'Vos repères par écrit',
      meta: 'Dans les 48 heures',
      text: 'Je vous envoie par mail un récapitulatif personnalisé : pas un régime strict à suivre au gramme près, mais des idées de repas simples et des repères qui collent à votre budget, votre temps de cuisine et vos habitudes.',
    },
    {
      title: 'Les séances de suivi',
      meta: `${duration(followUp.minutes)} · À votre rythme`,
      text: 'On se revoit 3 à 5 semaines plus tard pour débriefer ce qui a bien marché et ce qui a été moins évident. On ajuste au fur et à mesure, puis on espace les séances jusqu’à ce que vous soyez à l’aise en autonomie.',
    },
  ];
  return (
    <section id="deroulement" className="band" aria-labelledby="deroulement-titre">
      <div className="container">
        <div className="section-head reveal">
          <span className="kicker">Déroulement</span>
          <h2 id="deroulement-titre">Comment se passent les consultations ?</h2>
          <p className="split-intro">
            Chaque suivi est différent, mais on garde toujours la même base : de l’écoute, des explications claires et des changements
            progressifs.
          </p>
        </div>
        <ol className="steps-row">
          {steps.map(({ title, meta, text }, index) => (
            <li key={title} className="step-col reveal">
              <span className="step-col-num" aria-hidden="true">
                {index + 1}.
              </span>
              <h3>{title}</h3>
              <span className="step-col-meta">{meta}</span>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Credentials() {
  return (
    <section className="band band-alt" aria-labelledby="parcours-titre">
      <div className="container split-layout">
        <div className="reveal">
          <span className="kicker">Formations &amp; mutuelles</span>
          <h2 id="parcours-titre">Diplômes et remboursement</h2>
          <p className="mutuelle-note">
            <strong>Remboursement mutuelles :</strong> les séances de diététique ne sont pas remboursées par la Sécurité sociale, mais la majorité
            des mutuelles proposent un forfait annuel (souvent entre 30 € et 200 €/an). Une facture nominative avec mon n° RPPS vous est remise à
            chaque séance.
          </p>
        </div>
        <ul className="credentials-plain reveal">
          {CREDENTIALS.map(({ title, detail }) => (
            <li key={title}>
              <strong>{title}</strong>
              <span>{detail}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Tariffs() {
  const { first, followUp, quarter } = TARIFFS;
  const separate = first.euros + quarter.followUps * followUp.euros;
  const rows = [
    {
      name: 'Bilan initial',
      length: duration(first.minutes),
      price: `${first.euros} €`,
      text: 'Point complet sur vos habitudes, vos objectifs et votre santé. Récapitulatif écrit envoyé sous 48h.',
    },
    {
      name: 'Consultation de suivi',
      length: duration(followUp.minutes),
      price: `${followUp.euros} €`,
      text: 'On fait le point sur les dernières semaines, on ajuste ensemble et je reste joignable par message entre deux rendez-vous.',
    },
    {
      name: 'Forfait 3 mois',
      length: `1 bilan + ${quarter.followUps} suivis`,
      price: `${quarter.euros} €`,
      unit: `au lieu de ${separate} € · réglable en 2 fois`,
      text: 'Pour être accompagné(e) sur un trimestre complet, avec la même souplesse sur le rythme des séances.',
    },
    {
      name: 'Tarif étudiant',
      length: 'Sur carte étudiante · Cabinet ou visio',
      price: `${first.studentEuros} € / ${followUp.studentEuros} €`,
      unit: `${first.studentEuros} € le bilan (1h) · ${followUp.studentEuros} € le suivi (${followUp.minutes} min)`,
      text: 'Tarif réduit pour les étudiants (et demandeurs d’emploi), avec des conseils pensés pour les petits budgets et peu d’équipement.',
      student: true,
    },
  ];
  return (
    <section id="tarifs" className="band band-white" aria-labelledby="tarifs-titre">
      <div className="container split-layout">
        <div className="split-sticky reveal">
          <span className="kicker">Honoraires</span>
          <h2 id="tarifs-titre">Tarifs des consultations</h2>
          <p className="split-intro">
            Les durées et tarifs sont les mêmes au cabinet à {PRACTICE.area} et en visio. Aucune ordonnance n’est nécessaire pour prendre
            rendez-vous.
          </p>
          <div className="split-actions">
            <BookingLink className="btn-sm" />
            <a href="#contact" className="btn btn-outline btn-sm">
              Me contacter
            </a>
          </div>
        </div>

        <div className="reveal">
          <div className="tariff-table">
            {rows.map(({ name, length, price, unit, text, student }) => (
              <div key={name} className={student ? 'tariff-row is-student' : 'tariff-row'}>
                <div>
                  <div className="tariff-name-line">
                    <h3>{name}</h3>
                    <span className="tariff-duration">· {length}</span>
                  </div>
                  <p className="tariff-desc">{text}</p>
                </div>
                <p className="tariff-price">
                  <strong>{price}</strong>
                  {unit && <span>{unit}</span>}
                </p>
              </div>
            ))}
          </div>
          <p className="tariff-footer">
            <span>Règlement par carte bancaire, chèque, espèces ou virement (visio).</span>
            <span>Facture RPPS remise à chaque séance.</span>
          </p>
        </div>
      </div>
    </section>
  );
}

function Access() {
  const address = `${PRACTICE.street}, ${PRACTICE.postalCode} ${PRACTICE.city}`;
  return (
    <section id="acces" className="band band-alt" aria-labelledby="acces-titre">
      <div className="container">
        <div className="access-head reveal">
          <span className="kicker">Accès &amp; horaires</span>
          <h2 id="acces-titre">Venir au cabinet à {PRACTICE.area}</h2>
        </div>

        <div className="access-grid">
          <div className="reveal">
            <p className="access-address">
              {PRACTICE.street}
              <br />
              {PRACTICE.postalCode} {PRACTICE.city}
            </p>
            <ul className="access-plain-list">
              <li>— Métro A, arrêt Foch (2 minutes à pied), bus C6 et 27.</li>
              <li>— Cabinet de plain-pied sur cour (accessible PMR et poussettes).</li>
              <li>— Parking Morand à 5 ou 6 minutes à pied, et arceaux vélos devant l’immeuble.</li>
              <li>— Consultations également possibles en visio, où que vous soyez en France.</li>
            </ul>

            <table className="hours-table">
              <caption className="kicker">Horaires habituels (sur rendez-vous)</caption>
              <tbody>
                {openingLines().map(([days, hours]) => (
                  <tr key={days}>
                    <th scope="row">{days}</th>
                    <td>{hours}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="hours-flex-note">
              <strong>Mes horaires sont modulables sur demande :</strong> si aucun créneau en ligne ne colle à votre emploi du temps (tôt le matin,
              sur la pause de midi ou plus tard en soirée), appelez-moi ou envoyez-moi un message.
            </p>
          </div>

          <div className="map-container-box">
            <Plan />
            <div className="map-caption">
              <p className="map-address">{address}</p>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${address}, France`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline btn-sm"
              >
                Ouvrir l’itinéraire sur Google Maps ↗
              </a>
              <p className="map-credit">
                Plan : ©{' '}
                <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
                  contributeurs d’OpenStreetMap
                </a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Contact() {
  return (
    <section id="contact" className="band" aria-labelledby="contact-titre">
      <div className="container contact-grid">
        <div className="contact-details reveal">
          <div>
            <span className="kicker">Contact</span>
            <h2 id="contact-titre">Me contacter</h2>
            <p className="split-intro">
              Une question avant de vous lancer, ou besoin d’un créneau hors horaires habituels ? Écrivez-moi simplement ou passez un coup de fil.
            </p>
          </div>
          <div>
            <BookingLink>Prendre rendez-vous sur {PRACTICE.bookingPlatform}</BookingLink>
          </div>
          <div className="contact-direct-block">
            <a href={PRACTICE.phoneHref}>{PRACTICE.phone}</a>
            <p>
              Si je ne décroche pas, c’est que je suis en consultation : laissez-moi un message et je vous rappelle dans la journée.
            </p>
          </div>
          <div className="contact-direct-block">
            <a href={`mailto:${PRACTICE.email}`} className="contact-email">
              {PRACTICE.email}
            </a>
            <p>Je réponds en général sous 24 à 48h ouvrées.</p>
          </div>
          <p className="contact-secret">
            Pour préserver votre secret médical, n’envoyez pas de résultats d’examens ou d’ordonnances par formulaire : nous les regarderons
            ensemble en séance.
          </p>
        </div>
        <ContactForm />
      </div>
    </section>
  );
}
