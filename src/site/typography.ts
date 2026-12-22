const NARROW = '\u202F';
const WIDE = '\u00A0';
const MONTHS = 'janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre|janv\\.|févr\\.|avr\\.|juil\\.|sept\\.|oct\\.|nov\\.|déc\\.';
const DATE = new RegExp(`(\\d|1er) (?=${MONTHS})`, 'g');
const LINKS = 'et|ou|de|du|des|en|au|aux|par|pour|sur|avec|sans|dans|puis|le|la|les';
const COUNT = new RegExp(`(?<![\\d.,/${WIDE}-])(\\d{1,3}) (?=[a-zà-ÿœ]{2})(?!(?:${LINKS}) )`, 'g');

/** Espaces insécables du français, pour qu'un signe double, une unité, un mois ou « 1 / pot » ne se sépare jamais en fin de ligne. */
export const frenchSpaces = (text: string): string =>
  text
    .replace(/ ([;!?])/g, `${NARROW}$1`)
    .replace(/ :/g, `${WIDE}:`)
    .replace(/« /g, `«${WIDE}`)
    .replace(/ »/g, `${WIDE}»`)
    .replace(/(\d) (€|h\b|j\b|%|ans\b|mois\b|jours?\b|heures?\b|minutes?\b|min\b|mètres?\b|k?g\b|[mµ]g\b|cm\b|kcal\b|ml\b)/g, `$1${WIDE}$2`)
    .replace(/(\bh) (\d)/g, `$1${WIDE}$2`)
    .replace(/> (?=\d)/g, `>${WIDE}`)
    .replace(/(\d) (?=\d{2,5}\b)/g, `$1${WIDE}`)
    .replace(DATE, `$1${WIDE}`)
    .replace(COUNT, `$1${WIDE}`)
    .replace(/(\d )?\bc\. à ([sc])\./g, (_, count: string | undefined, spoon: string) => `${count ? count[0] + WIDE : ''}c.${WIDE}à${WIDE}${spoon}.`)
    .replace(/(^|[\s(])-(?=\d)/g, '$1−')
    .replace(/© /g, `©${WIDE}`);

/** Applique les espaces au texte visible d'une page, sans toucher aux balises ni aux scripts. */
export const frenchPage = (html: string): string =>
  html.replace(/(<script[\s\S]*?<\/script>)|>([^<]+)</g, (whole, script?: string, text?: string) => (script ? whole : `>${frenchSpaces(text!)}<`));
