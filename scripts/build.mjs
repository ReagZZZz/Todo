/**
 * Fabrique le site en deux moitiés étanches :
 *   dist/   ce que tout le monde peut lire (vitrine, page de connexion) ;
 *   build/  Diétia, transformée en module que le Worker embarque. Ces fichiers n'ont pas
 *           d'adresse publique : seul le Worker peut les servir, après avoir vérifié la session.
 */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = (...parts) => path.join(root, ...parts);

const common = {
  configFile: false,
  root,
  logLevel: 'warn',
  build: { target: 'es2022', modulePreload: false, assetsInlineLimit: 0, emptyOutDir: false, reportCompressedSize: false },
};

/** Compile des points d'entrée et rend, pour chacun, le script et la feuille de style obtenus. */
async function compile(input, options) {
  const result = await build({
    ...common,
    ...options,
    build: {
      ...common.build,
      ...options.build,
      rolldownOptions: {
        input,
        output: {
          entryFileNames: 'assets/[name]-[hash].js',
          chunkFileNames: 'assets/[name]-[hash].js',
          assetFileNames: 'assets/[name]-[hash][extname]',
        },
      },
    },
  });
  const files = result.output;
  const entries = {};
  for (const name of Object.keys(input)) {
    const script = files.find((file) => file.type === 'chunk' && file.isEntry && file.name === name);
    entries[name] = {
      script: options.base + script.fileName,
      styles: [...(script.viteMetadata?.importedCss ?? [])].map((file) => options.base + file),
    };
  }
  return { files, entries };
}

export async function buildAll() {
  await Promise.all([rm(at('dist'), { recursive: true, force: true }), rm(at('build'), { recursive: true, force: true })]);
  await mkdir(at('build'), { recursive: true });

  // 1. Scripts et styles publics.
  const publicSide = await compile(
    { site: at('src/site/client.ts'), access: at('src/access/client.ts') },
    { base: '/', publicDir: at('public'), build: { outDir: at('dist') } }
  );

  // 2. Diétia. Les adresses des fichiers passent toutes par /gestion/app/, donc par le Worker.
  const privateSide = await compile(
    { gestion: at('src/gestion/main.tsx') },
    {
      base: '/gestion/app/',
      publicDir: at('public'),
      build: { outDir: at('build/gestion'), write: false, copyPublicDir: false },
      // Les polices et les motifs sont publics : ils gardent la même adresse que sur la vitrine.
      experimental: { renderBuiltUrl: (file, { type }) => (type === 'public' ? `/${file}` : undefined) },
    }
  );

  // 3. Pages HTML, écrites une fois pour toutes. React ne sert qu'ici : il n'est pas envoyé aux visiteurs.
  await build({
    ...common,
    publicDir: false,
    build: { ...common.build, ssr: at('src/site/render.tsx'), outDir: at('build/render'), rolldownOptions: { output: { entryFileNames: 'render.mjs' } } },
  });
  const { renderSite, renderAccess, renderRefusal, renderGestion } = await import(`${pathToFileURL(at('build/render/render.mjs')).href}?${Date.now()}`);
  for (const [file, html] of Object.entries(renderSite(publicSide.entries.site))) {
    await mkdir(path.dirname(at('dist', file)), { recursive: true });
    await writeFile(at('dist', file), html);
  }

  // 4. Module privé embarqué par le Worker.
  const gestion = privateSide.entries.gestion;
  const files = {};
  for (const file of privateSide.files) {
    const content = Buffer.from(file.type === 'chunk' ? file.code : file.source);
    const text = /\.(js|css|svg|json)$/.test(file.fileName);
    files[file.fileName] = {
      body: content.toString(text ? 'utf8' : 'base64'),
      encoding: text ? 'text' : 'base64',
      etag: `"${createHash('sha256').update(content).digest('base64url').slice(0, 27)}"`,
    };
  }
  const module = [
    '// Fichier écrit par scripts/build.mjs. Ne pas modifier à la main.',
    `export const ACCESS_PAGES = ${JSON.stringify(renderAccess(publicSide.entries.access))};`,
    `export const REFUSAL_PAGE = ${JSON.stringify(renderRefusal(publicSide.entries.site))};`,
    `export const GESTION_PAGE = ${JSON.stringify(renderGestion(gestion))};`,
    `export const PRIVATE_FILES = ${JSON.stringify(files)};`,
    '',
  ].join('\n');
  await writeFile(at('build/private.js'), module);
  await rm(at('build/render'), { recursive: true, force: true });

  const size = (bytes) => `${Math.round(bytes / 1024)} Ko`;
  const total = Object.values(files).reduce((sum, file) => sum + file.body.length, 0);
  console.log(`Vitrine : dist/. Diétia : ${Object.keys(files).length} fichiers privés, ${size(total)}, embarqués dans le Worker.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await readFile(at('package.json')); // échoue clairement si on n'est pas dans le projet
  await buildAll();
}
