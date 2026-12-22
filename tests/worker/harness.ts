/** Démarre le vrai Worker (wrangler, workerd) avec sa vraie configuration, sur une base vide. */
import { spawn } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { type AddressInfo, createServer } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

export const MASTER_KEY = 'cle-maitresse-de-test-0123456789-abcdefghij';
export const SETUP_CODE = 'code-installation-de-test-42';

export interface Site {
  url: string;
  state: string;
  /** `keep` garde la base, pour repartir dessus avec d'autres secrets. */
  stop(keep?: boolean): Promise<void>;
  call(path: string, options?: CallOptions): Promise<Response>;
}

export interface CallOptions {
  method?: string;
  body?: unknown;
  cookie?: string;
  ip?: string;
  headers?: Record<string, string>;
  /** Envoie le corps tel quel, sans en-têtes ajoutés. */
  raw?: boolean;
}

const freePort = () =>
  new Promise<number>((resolve) => {
    const server = createServer().listen(0, '127.0.0.1', () => {
      const { port } = server.address() as AddressInfo;
      server.close(() => resolve(port));
    });
  });

export async function startSite(secrets: Record<string, string>, base?: string): Promise<Site> {
  const port = await freePort();
  const state = base ?? (await mkdtemp(path.join(tmpdir(), 'dietia-test-')));
  const envFile = path.join(state, 'secrets.env');
  await writeFile(envFile, Object.entries({ DATA_JURISDICTION: '', ...secrets }).map(([k, v]) => `${k}=${v}`).join('\n') + '\n');
  const child = spawn(
    process.execPath,
    [
      path.join(root, 'node_modules/wrangler/bin/wrangler.js'), 'dev',
      '--port', String(port), '--ip', '127.0.0.1', '--inspector-port', '0',
      '--persist-to', state, '--env-file', envFile,
      '--log-level', 'warn', '--show-interactive-dev-session=false',
    ],
    { cwd: root, env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' }, stdio: ['ignore', 'pipe', 'pipe'], detached: true }
  );
  let output = '';
  child.stdout.on('data', (chunk) => (output += chunk));
  child.stderr.on('data', (chunk) => (output += chunk));

  const url = `http://127.0.0.1:${port}`;
  const stop = async (keep = false) => {
    if (child.exitCode === null) {
      const closed = new Promise((resolve) => child.once('exit', resolve));
      process.kill(-child.pid!, 'SIGTERM');
      await Promise.race([closed, new Promise((resolve) => setTimeout(resolve, 4000))]);
      if (child.exitCode === null) process.kill(-child.pid!, 'SIGKILL');
    }
    if (!keep) await rm(state, { recursive: true, force: true });
  };

  const deadline = Date.now() + 45_000;
  for (;;) {
    if (child.exitCode !== null || Date.now() > deadline) {
      await stop();
      throw new Error(`Le Worker n'a pas démarré :\n${output.slice(-3000)}`);
    }
    const ready = await fetch(`${url}/`).then((r) => r.ok, () => false);
    if (ready) break;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  return {
    url,
    state,
    stop,
    call(target, { method, body, cookie, ip, headers = {}, raw } = {}) {
      const send: Record<string, string> = {
        ...(cookie ? { cookie } : {}),
        ...(ip ? { 'cf-connecting-ip': ip } : {}),
        ...(body !== undefined && !raw ? { 'content-type': 'application/json', origin: url } : {}),
        ...headers,
      };
      return fetch(url + target, {
        method: method ?? (body === undefined ? 'GET' : 'POST'),
        headers: send,
        body: body === undefined ? undefined : raw ? (body as BodyInit) : JSON.stringify(body),
        redirect: 'manual',
      });
    },
  };
}

/** Les cookies posés par une réponse, sous la forme attendue par l'en-tête Cookie. */
export const cookiesOf = (response: Response): string =>
  response.headers
    .getSetCookie()
    .map((line) => line.split(';')[0])
    .join('; ');

export async function filesUnder(dir: string): Promise<{ name: string; content: Buffer }[]> {
  const out: { name: string; content: Buffer }[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true, recursive: true })) {
    if (!entry.isFile()) continue;
    const name = path.join(entry.parentPath, entry.name);
    out.push({ name, content: await readFile(name) });
  }
  return out;
}

/** La base du coffre, telle qu'elle est écrite sur le disque (et elle seule, pas celle du simulateur). */
export const vaultFiles = async (site: Site) => (await filesUnder(site.state)).filter((f) => /Vault.*sqlite/.test(f.name));

export const projectPath = (...parts: string[]): string => path.join(root, ...parts);
