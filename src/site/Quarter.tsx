import { QUARTER_MINUTES, spokenDuration } from '../cabinet/hours.ts';
import { TARIFFS } from '../cabinet/practice.ts';

/** Un trimestre à l'échelle : 13 semaines de 21 repas, et les quatre rendez-vous au milieu. */

const SQUARE = 14;
const STEP = 17;
const DAY = STEP * 3 + 5;
const ROW = 20;
const WEEKS = 13;
const WIDTH = DAY * 7 - 5 - (STEP - SQUARE);
const HEIGHT = ROW * WEEKS - (ROW - SQUARE);
/** Le rendez-vous tombe un mercredi après-midi, entre midi et soir. */
const VISIT = DAY * 2 + STEP * 2 - (STEP - SQUARE) / 2;

const VISITS = [
  {
    week: 1,
    title: `Le bilan, ${spokenDuration(TARIFFS.first.minutes)}`,
    text: 'On parle de vos journées, de vos goûts, de votre santé. On pose deux ou trois pistes, que vous recevez par écrit sous 48 heures.',
  },
  { week: 5, title: `Premier suivi, ${spokenDuration(TARIFFS.followUp.minutes)}`, text: 'Ce qui a tenu, ce qui a coincé. On garde l’un, on ajuste l’autre.' },
  { week: 9, title: 'Deuxième suivi', text: 'Les imprévus sont passés par là : un déplacement, des invités, une semaine sans courage. On compose avec.' },
  { week: 13, title: 'Troisième suivi', text: 'On espace les séances, jusqu’à ce que vous n’ayez plus besoin de moi.' },
];

export function Quarter() {
  return (
    <section className="trimestre page" id="consultation" aria-labelledby="consultation-titre">
      <header>
        <h2 id="consultation-titre">Trois mois, 273 repas, quatre rendez-vous.</h2>
        <p>
          Au total, on passe {spokenDuration(QUARTER_MINUTES)} ensemble. Le reste se joue chez vous, au bureau, au restaurant. C’est pour ça que je cherche avec
          vous des changements qui tiennent sans moi.
        </p>
      </header>
      <div className="trimestre-frise">
        <svg viewBox={`-4 -4 ${WIDTH + 8} ${HEIGHT + 8}`} role="img" aria-label="Treize lignes de vingt-et-un carrés, un par repas. Quatre rendez-vous sont marqués, semaines 1, 5, 9 et 13.">
          <defs>
            <pattern id="jour" width={DAY} height={ROW} patternUnits="userSpaceOnUse">
              {[0, 1, 2].map((meal) => (
                <rect key={meal} x={meal * STEP} width={SQUARE} height={SQUARE} />
              ))}
            </pattern>
          </defs>
          <rect className="trimestre-repas" width={WIDTH} height={HEIGHT} fill="url(#jour)" />
          {VISITS.map(({ week }) => (
            <g key={week} className="trimestre-rdv" transform={`translate(${VISIT} ${(week - 1) * ROW + SQUARE / 2})`}>
              <rect className="trimestre-blanc" x="-12" y="-12" width="24" height="24" />
              <rect x="-8" y="-8" width="16" height="16" />
            </g>
          ))}
        </svg>
        <ol>
          {VISITS.map(({ week, title, text }) => (
            <li key={week}>
              <span className="trimestre-semaine">Semaine {week}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </div>
      <p className="trimestre-note">Ici, un suivi toutes les quatre semaines. Pour vous, ce sera peut-être trois, peut-être cinq.</p>
    </section>
  );
}
