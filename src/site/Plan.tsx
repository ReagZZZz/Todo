import data from './map-data.json';

/** Où écrire chaque nom, en part de la longueur de la rue. Sur grand écran, l'encart couvre tout ce qui est à droite. */
const LABELS: Record<string, { at: string; shift?: string; minor?: boolean }> = {
  'Cours Franklin Roosevelt': { at: '33%', shift: '2.1em' },
  'Avenue Maréchal Foch': { at: '57%' },
  'Rue Garibaldi': { at: '38%' },
  'Rue de Créqui': { at: '27%' },
  'Rue Duguesclin': { at: '27%' },
  'Rue Vendôme': { at: '76%', minor: true },
  'Rue Tronchet': { at: '55%' },
  'Rue de Sèze': { at: '26%', minor: true },
};

/** Le plan du quartier, tracé à partir des vraies rues (scripts/map.mjs). Rien n'est chargé chez un tiers. */
export function Plan() {
  return (
    <svg className="plan" viewBox={data.view.join(' ')} preserveAspectRatio="xMidYMid slice" role="img" aria-label={`Plan : le cabinet est à ${data.walk.meters} mètres du métro ${data.metro.name}, tout droit sur le cours Franklin Roosevelt.`}>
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
        <circle className="plan-metro" r="13" />
        <text className="plan-metro-lettre" textAnchor="middle" dy="5.5">
          A
        </text>
        <text className="plan-repere" textAnchor="middle" dy="-20">
          Métro {data.metro.name}
        </text>
      </g>
      <g transform={`translate(${data.door.x} ${data.door.y})`}>
        <rect className="plan-porte" x="-13" y="-13" width="26" height="26" />
        <text className="plan-repere" textAnchor="middle" dy="-22">
          Le cabinet
        </text>
      </g>
    </svg>
  );
}
