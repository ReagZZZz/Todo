import { spokenDuration } from '../cabinet/hours.ts';
import { TARIFFS } from '../cabinet/practice.ts';
import { DAYS, MEALS, type Reason, REASONS, WEEK } from '../cabinet/week.ts';

/**
 * Une semaine de repas posée sur une nappe à carreaux. Choisir un motif change deux ou trois
 * repas : tout se joue en CSS (`:has`), donc sans JavaScript aussi.
 */
export function Week() {
  return (
    <section className="semaine" id="semaine" aria-labelledby="semaine-titre">
      <div className="page">
        <p className="semaine-intro" id="semaine-titre">
          Voici une semaine ordinaire. Dites-moi ce qui vous amène, et regardez ce qu’on changerait.
        </p>
        <fieldset className="motifs">
          <legend className="lecteur">Ce qui vous amène</legend>
          {REASONS.map((reason, index) => (
            <span key={reason.id}>
              <input type="radio" name="motif" id={`pour-${reason.id}`} value={reason.id} defaultChecked={index === 0} className="lecteur" />
              <label htmlFor={`pour-${reason.id}`}>{reason.tab}</label>
            </span>
          ))}
        </fieldset>
      </div>

      <div className="nappe">
        {/* Dessiné en grille, un tableau perd son sens pour les lecteurs d'écran : ces rôles le lui rendent. */}
        <table role="table">
          <caption className="lecteur">Exemple de semaine : sept jours, trois repas par jour</caption>
          <thead role="rowgroup">
            <tr role="row">
              <td role="cell" />
              {DAYS.map((day) => (
                <th key={day} scope="col" role="columnheader">
                  <span>{day}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody role="rowgroup">
            {MEALS.map((meal, m) => (
              <tr key={meal} role="row">
                <th scope="row" role="rowheader">
                  <span>{meal}</span>
                </th>
                {DAYS.map((day, d) => (
                  <td key={day} role="cell">
                    <span className="repas">{WEEK[m][d]}</span>
                    {REASONS.map((reason) => {
                      const change = reason.changes.find((c) => c.day === d && c.meal === m);
                      return (
                        change && (
                          <ins key={reason.id} data-pour={reason.id}>
                            <span className="lecteur">devient : </span>
                            {change.after}
                          </ins>
                        )
                      );
                    })}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="page">
        {REASONS.map((reason) => (
          <ReasonNotes key={reason.id} reason={reason} />
        ))}
        <p className="semaine-note">
          Cette semaine est inventée. La vôtre sera différente, et c’est d’elle qu’on partira.
        </p>
      </div>
    </section>
  );
}

function ReasonNotes({ reason }: { reason: Reason }) {
  return (
    <article className="motif" data-pour={reason.id}>
      <div className="motif-approche">
        <h2>{reason.title}</h2>
        <p>{reason.approach}</p>
        <p>{reason.alsoAbout}</p>
        <p>
          On commence par un bilan : {spokenDuration(TARIFFS.first.minutes)}, {TARIFFS.first.euros} €.
          {reason.bring && ` Apportez ${reason.bring}.`}
        </p>
        <a className="bouton" href="#rendez-vous" data-sujet={reason.id}>
          Prendre rendez-vous
        </a>
      </div>
      <dl className="motif-raisons">
        {reason.changes.map((change) => (
          <div key={`${change.day}-${change.meal}`}>
            <dt>
              {DAYS[change.day]} {MEALS[change.meal].toLowerCase()}
            </dt>
            <dd>{change.why}</dd>
          </div>
        ))}
        <div>
          <dt>Et le reste</dt>
          <dd>{reason.kept}</dd>
        </div>
      </dl>
    </article>
  );
}
