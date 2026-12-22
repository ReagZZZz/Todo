import data from './map-data.json';

/** Où écrire chaque nom, en part de la longueur de la rue visible. */
const LABELS: Record<string, { at: string; shift?: string; minor?: boolean }> = {
  'Cours Franklin Roosevelt': { at: '32%', shift: '1.75em' },
  'Avenue Maréchal Foch': { at: '58%', minor: true },
  'Rue Garibaldi': { at: '38%' },
  'Rue de Créqui': { at: '22%' },
  'Rue Duguesclin': { at: '30%', minor: true },
  'Rue Vendôme': { at: '78%' },
  'Rue Tronchet': { at: '34%' },
  'Rue de Sèze': { at: '18%', minor: true },
};

/** Le trajet du métro au cabinet, avec le quartier autour. */
const WIDTH = 520;
const HEIGHT = 360;
const LEFT = Math.round((data.metro.x + data.door.x) / 2 - WIDTH / 2);
const TOP = Math.round((data.metro.y + data.door.y) / 2 - HEIGHT / 2);

/** Le plan du quartier, tracé à partir des vraies rues (scripts/map.mjs). Rien n'est chargé chez un tiers. */
export function Plan() {
  return (
    <svg className="plan" viewBox={`${LEFT} ${TOP} ${WIDTH} ${HEIGHT}`} preserveAspectRatio="xMidYMid slice" role="img" aria-label={`Plan : le cabinet est à ${data.walk.meters} mètres du métro ${data.metro.name}, tout droit sur le cours Franklin Roosevelt.`}>
      <path className="plan-eau" d={data.waters} />
      <path className="plan-parc" d={data.greens} />
      {data.streets.map((street) => (
        <path key={street.d} className="plan-rue" d={street.d} strokeWidth={street.width} />
      ))}
      {data.labels
        .filter(({ name }) => name in LABELS)
        .map(({ name, d }) => (
          <g key={name}>
            <path id={`rue-${name.replaceAll(/\W/g, '')}`} d={d} fill="none" />
            <text className={LABELS[name].minor ? 'plan-nom plan-secondaire' : 'plan-nom'} dy={LABELS[name].shift ?? '0.36em'}>
              <textPath href={`#rue-${name.replaceAll(/\W/g, '')}`} startOffset={LABELS[name].at} textAnchor="middle">
                {name}
              </textPath>
            </text>
          </g>
        ))}
      <path className="plan-trajet" d={data.walk.d} />
      <g transform={`translate(${data.metro.x} ${data.metro.y})`}>
        <circle className="plan-metro" r="11" />
        <text className="plan-metro-lettre" textAnchor="middle" dy="5">
          A
        </text>
        <text className="plan-repere" textAnchor="middle" dy="-18">
          Métro {data.metro.name}
        </text>
      </g>
      <g transform={`translate(${data.door.x} ${data.door.y})`}>
        <path className="plan-epingle" d="M0 0C-3-9-13-15-13-26a13 13 0 1 1 26 0C13-15 3-9 0 0Z" />
        <circle className="plan-epingle-coeur" cy="-26" r="5" />
        <text className="plan-repere" textAnchor="middle" dy="-46">
          Le cabinet
        </text>
      </g>
    </svg>
  );
}
