/**
 * Fabrique les deux secrets de Diétia.
 *
 *   npm run secrets                  les pose sur le Worker en ligne (après `npx wrangler login --device`)
 *   npm run secrets -- --afficher    les montre seulement, à coller dans le tableau de bord Cloudflare
 *   npm run secrets -- --local       les écrit dans .dev.vars, pour `npm run dev`
 *
 * La clé maîtresse chiffre tout : une fois posée, ce script n'y touche plus. Relancé, il change
 * seulement le code d'installation, ce qui rouvre l'installation (mot de passe ou téléphone perdus).
 */
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const newKey = () => randomBytes(32).toString('base64url');
/** Vingt signes sans i, l, o ni u : cent bits, et rien à confondre en recopiant. */
const newCode = () => Array.from(randomBytes(20), (byte) => '0123456789abcdefghjkmnpqrstvwxyz'[byte & 31]).join('').replace(/.{5}(?!$)/g, '$&-');

function wrangler(args, input = '') {
  const { status, stdout, stderr } = spawnSync(process.execPath, [path.join(root, 'node_modules/wrangler/bin/wrangler.js'), ...args], { cwd: root, input, encoding: 'utf8' });
  if (status === 0) return stdout;
  console.error(`${(stderr || stdout).trim()}\n
Rien n’a été changé. Le site doit déjà être en ligne, et cette commande connectée à Cloudflare :
  npx wrangler login --device
Sans terminal connecté : npm run secrets -- --afficher, puis collez les valeurs dans le tableau de bord.`);
  process.exit(1);
}

const showKey = (key) => `Clé maîtresse (GESTION_MASTER_KEY)
  ${key}
  Rangez-la maintenant dans votre gestionnaire de mots de passe : elle ne sera plus jamais affichée,
  et sans elle ni les dossiers ni leurs sauvegardes ne se rouvrent.
`;
const showCode = (code) => `Code d’installation (GESTION_SETUP_CODE)
  ${code}
  À saisir sur la page /gestion, pour choisir le mot de passe et relier le téléphone.
`;

function local() {
  const file = path.join(root, '.dev.vars');
  const lines = existsSync(file) ? readFileSync(file, 'utf8').trimEnd().split('\n') : [`GESTION_MASTER_KEY=${newKey()}`, 'DATA_JURISDICTION='];
  const code = newCode();
  writeFileSync(file, [...lines.filter((line) => !line.startsWith('GESTION_SETUP_CODE=')), `GESTION_SETUP_CODE=${code}`, ''].join('\n'), { mode: 0o600 });
  console.log(showCode(code));
}

function online() {
  const existing = JSON.parse(wrangler(['secret', 'list'])).map(({ name }) => name);
  const secrets = { GESTION_SETUP_CODE: newCode() };
  if (!existing.includes('GESTION_MASTER_KEY')) secrets.GESTION_MASTER_KEY = newKey();
  wrangler(['secret', 'bulk'], JSON.stringify(secrets));
  if (secrets.GESTION_MASTER_KEY) console.log(showKey(secrets.GESTION_MASTER_KEY));
  console.log(showCode(secrets.GESTION_SETUP_CODE));
}

const mode = process.argv[2];
if (mode === '--local') local();
else if (mode === '--afficher') console.log(`${showKey(newKey())}  Si GESTION_MASTER_KEY existe déjà sur Cloudflare, ne la remplacez pas.\n\n${showCode(newCode())}`);
else online();
