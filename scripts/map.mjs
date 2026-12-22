/**
 * Dessine le plan du quartier à partir d'OpenStreetMap (licence ODbL, attribution sur la page).
 * À relancer seulement si le cabinet déménage : npm run map
 *
 * Tout est en mètres autour du cabinet, x vers l'est, y vers le sud. Aucune carte n'est
 * chargée chez un tiers quand un visiteur ouvre le site.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { PRACTICE } from '../src/cabinet/practice.ts';

/** Le cabinet est à gauche du centre : sur grand écran, l'adresse et les horaires couvrent la droite du plan. */
const VIEW = { left: -400, right: 500, top: -240, bottom: 250 };
const WIDTHS = { primary: 22, secondary: 20, tertiary: 16, unclassified: 12, residential: 11, living_street: 10, pedestrian: 10 };

const { lat, lng } = PRACTICE.coordinates;
const perLng = 111_320 * Math.cos((lat * Math.PI) / 180);
const project = (p) => [(p.lon - lng) * perLng, (lat - p.lat) * 111_320];

async function load() {
  if (process.argv[2]) return JSON.parse(await readFile(process.argv[2], 'utf8'));
  const box = [lng + (VIEW.left - 40) / perLng, lat - (VIEW.bottom + 40) / 111_320, lng + (VIEW.right + 40) / perLng, lat - (VIEW.top - 40) / 111_320];
  const url = `https://api.openstreetmap.org/api/0.6/map.json?bbox=${box.map((n) => n.toFixed(5)).join(',')}`;
  const response = await fetch(url, { headers: { 'user-agent': 'static-map-builder/1.0' }, signal: AbortSignal.timeout(50_000) });
  if (!response.ok) throw new Error(`OpenStreetMap a répondu ${response.status}.`);
  return response.json();
}

/** Douglas-Peucker : retire les points qui ne changent rien au tracé. */
function simplify(points, tolerance) {
  if (points.length < 3) return points;
  const [a, b] = [points[0], points.at(-1)];
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let worst = 0;
  let index = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i];
    const d = length === 0 ? Math.hypot(p[0] - a[0], p[1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / length;
    if (d > worst) [worst, index] = [d, i];
  }
  if (worst <= tolerance) return [a, b];
  return [...simplify(points.slice(0, index + 1), tolerance).slice(0, -1), ...simplify(points.slice(index), tolerance)];
}

/** Ne garde d'une surface que ce qui se voit (Sutherland-Hodgman) : le Rhône descend jusqu'à la mer. */
function clip(points, margin = 40) {
  const sides = [
    [0, VIEW.left - margin, 1], [0, VIEW.right + margin, -1],
    [1, VIEW.top - margin, 1], [1, VIEW.bottom + margin, -1],
  ];
  return sides.reduce((ring, [axis, limit, sign]) => {
    const inside = (p) => (p[axis] - limit) * sign >= 0;
    return ring.flatMap((p, i) => {
      const q = ring[(i + ring.length - 1) % ring.length];
      const t = (limit - q[axis]) / (p[axis] - q[axis] || 1);
      const cut = [q[0] + (p[0] - q[0]) * t, q[1] + (p[1] - q[1]) * t];
      return inside(p) ? (inside(q) ? [p] : [cut, p]) : inside(q) ? [cut] : [];
    });
  }, points);
}
const surface = (points) => {
  const visible = clip(points);
  return visible.length > 2 ? path(simplify(visible, 1.5), true) : '';
};

const inView = (points, margin = 60) =>
  points.some(([x, y]) => x > VIEW.left - margin && x < VIEW.right + margin && y > VIEW.top - margin && y < VIEW.bottom + margin);
const path = (points, close = false) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${Math.round(x)} ${Math.round(y)}`).join('') + (close ? 'Z' : '');

/** Met bout à bout les tronçons d'une même rue, pour écrire son nom d'un seul tenant. */
function chain(segments) {
  const left = segments.map((s) => [...s]);
  const chains = [];
  const same = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1;
  while (left.length) {
    let line = left.pop();
    for (let grown = true; grown; ) {
      grown = false;
      for (let i = 0; i < left.length; i++) {
        const s = left[i];
        if (same(line.at(-1), s[0])) line = [...line, ...s.slice(1)];
        else if (same(line.at(-1), s.at(-1))) line = [...line, ...s.reverse().slice(1)];
        else if (same(line[0], s.at(-1))) line = [...s, ...line.slice(1)];
        else if (same(line[0], s[0])) line = [...s.reverse(), ...line.slice(1)];
        else continue;
        left.splice(i, 1);
        grown = true;
        break;
      }
    }
    chains.push(line);
  }
  return chains;
}

const { elements } = await load();
const nodes = new Map(elements.filter((e) => e.type === 'node').map((e) => [e.id, project(e)]));
const ways = new Map(elements.filter((e) => e.type === 'way').map((e) => [e.id, e]));
const line = (way) => way.nodes.map((id) => nodes.get(id)).filter(Boolean);

const streets = {};
const byName = new Map();
const greens = [];
const waters = [];
for (const way of ways.values()) {
  const { highway, name, leisure, natural, area } = way.tags ?? {};
  const points = line(way);
  if (points.length < 2) continue;
  if (highway in WIDTHS && area !== 'yes') {
    if (name) byName.set(name, [...(byName.get(name) ?? []), points]);
    if (inView(points)) (streets[highway] ??= []).push(path(simplify(points, 1.5)));
  }
  if (inView(points) && (leisure === 'park' || leisure === 'garden')) greens.push(surface(points));
  if (inView(points) && natural === 'water' && points.length > 8) waters.push(surface(points));
}
for (const relation of elements.filter((e) => e.type === 'relation')) {
  const { leisure, natural } = relation.tags ?? {};
  if (leisure !== 'park' && natural !== 'water') continue;
  const outer = relation.members.filter((m) => m.type === 'way' && m.role === 'outer' && ways.has(m.ref)).map((m) => line(ways.get(m.ref)));
  for (const ring of chain(outer.filter((s) => s.length > 1))) {
    (leisure ? greens : waters).push(surface(ring));
  }
}

/** Le plus long tronçon visible d'une rue, orienté pour que son nom se lise à l'endroit. */
function label(name) {
  const visible = chain(byName.get(name) ?? [])
    .map((points) => points.filter((p) => inView([p], 0)))
    .filter((points) => points.length > 1)
    .sort((a, b) => b.length - a.length)
    .sort((a, b) => Math.hypot(b.at(-1)[0] - b[0][0], b.at(-1)[1] - b[0][1]) - Math.hypot(a.at(-1)[0] - a[0][0], a.at(-1)[1] - a[0][1]))[0];
  if (!visible) return null;
  const [a, b] = [visible[0], visible.at(-1)];
  const flat = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]);
  const readable = flat ? b[0] >= a[0] : b[1] <= a[1];
  return { name, d: path(simplify(readable ? visible : visible.reverse(), 3)) };
}

const station = elements.find((e) => e.type === 'node' && e.tags?.railway === 'station' && e.tags?.station === 'subway' && inView([nodes.get(e.id)], 0));
const [mx, my] = nodes.get(station.id);

/** Le trajet depuis le métro suit la rue du cabinet, pas une ligne droite imaginaire. */
const home = chain(byName.get(PRACTICE.street.replace(/^\d+\s+/, '')) ?? []);
const near = (points, [x, y]) => points.reduce((best, p, i) => (Math.hypot(p[0] - x, p[1] - y) < Math.hypot(points[best][0] - x, points[best][1] - y) ? i : best), 0);
/** Coupe chaque segment tous les 10 m, pour s'arrêter juste devant la porte. */
const dense = (points) =>
  points.slice(1).flatMap((p, i) => {
    const q = points[i];
    const n = Math.max(1, Math.round(Math.hypot(p[0] - q[0], p[1] - q[1]) / 10));
    return Array.from({ length: n }, (_, k) => [q[0] + ((p[0] - q[0]) * (k + 1)) / n, q[1] + ((p[1] - q[1]) * (k + 1)) / n]);
  });
const street = dense(home.sort((a, b) => Math.hypot(...a[near(a, [0, 0])]) - Math.hypot(...b[near(b, [0, 0])]))[0]);
const [from, to] = [near(street, [mx, my]), near(street, [0, 0])];
const walk = from < to ? street.slice(from, to + 1) : street.slice(to, from + 1).reverse();
const door = walk.at(-1);

const data = {
  source: 'OpenStreetMap',
  date: new Date().toISOString().slice(0, 10),
  view: [VIEW.left, VIEW.top, VIEW.right - VIEW.left, VIEW.bottom - VIEW.top],
  streets: Object.entries(streets).map(([kind, paths]) => ({ width: WIDTHS[kind], d: paths.join('') })),
  greens: greens.join(''),
  waters: waters.join(''),
  labels: ['Cours Franklin Roosevelt', 'Avenue Maréchal Foch', 'Rue Garibaldi', 'Rue Duquesne', 'Rue de Créqui', 'Rue Vendôme', 'Cours Vitton', 'Rue Tronchet', 'Rue Bugeaud', 'Rue de Sèze', 'Rue Boileau', 'Rue Molière', 'Rue Duguesclin'].map(label).filter(Boolean),
  metro: { name: station.tags.name, x: Math.round(mx), y: Math.round(my) },
  door: { x: Math.round(door[0]), y: Math.round(door[1]) },
  walk: { d: path(simplify(walk, 1.5)), meters: Math.round(walk.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - walk[i][0], p[1] - walk[i][1]), 0)) },
};
await writeFile(new URL('../src/site/map-data.json', import.meta.url), JSON.stringify(data, null, 1) + '\n');
console.log(`Plan écrit : ${data.streets.length} largeurs de rues, ${data.labels.length} noms, ${data.walk.meters} m à pied depuis ${data.metro.name}.`);
