import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { base32Decode, type Bytes, totpAt } from '../../src/worker/crypto.ts';
import { cookiesOf, filesUnder, MASTER_KEY, projectPath, SETUP_CODE, startSite, vaultFiles, type Site } from './harness.ts';

const PASSWORD = 'trois petits radis roses';
const step = () => Math.floor(Date.now() / 30_000);

let site: Site;
let privateFiles: string[];
let session = '';
let totpSecret: Bytes;
let recovery: string[] = [];
let lastStep = 0;

/** Un code encore jamais utilisé : le serveur refuse qu'un même code serve deux fois. */
async function freshCode(): Promise<string> {
  for (;;) {
    const next = Math.max(lastStep + 1, step() - 1);
    // Le plus ancien code admis se périme au changement de demi-minute : pas dans les cinq dernières secondes.
    const expiring = next < step() && Date.now() % 30_000 > 25_000;
    if (next <= step() + 1 && !expiring) {
      lastStep = next;
      return totpAt(totpSecret, next);
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
}

before(async () => {
  const built = await import(pathToFileURL(projectPath('build/private.js')).href);
  privateFiles = Object.keys(built.PRIVATE_FILES);
  site = await startSite({ GESTION_MASTER_KEY: MASTER_KEY, GESTION_SETUP_CODE: SETUP_CODE });
});
after(() => site?.stop());

describe('avant l’installation', () => {
  test('la vitrine répond à la racine avec ses en-têtes de sécurité', async () => {
    const response = await site.call('/');
    assert.equal(response.status, 200);
    assert.match(await response.text(), /<title>.*(Vitrine|Delacroix)/);
    const csp = response.headers.get('content-security-policy') ?? '';
    assert.match(csp, /default-src 'none'/);
    assert.match(csp, /frame-ancestors 'none'/);
    assert.doesNotMatch(csp, /unsafe|https?:|\*/);
    assert.match(response.headers.get('strict-transport-security') ?? '', /max-age=63072000/);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    assert.match(response.headers.get('permissions-policy') ?? '', /camera=\(\)/);
  });

  test('/gestion propose l’installation, sans rien montrer de l’application', async () => {
    const response = await site.call('/gestion');
    const html = await response.text();
    assert.equal(response.status, 200);
    assert.match(html, /data-mode="installation"/);
    assert.doesNotMatch(html, /\/gestion\/app\//);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.match(response.headers.get('content-security-policy') ?? '', /default-src 'none'/);
    assert.match(response.headers.get('x-robots-tag') ?? '', /noindex/);
    assert.equal(response.headers.get('x-frame-options'), 'DENY');
  });

  test('sans le bon code d’installation, personne ne prend possession de l’espace', async () => {
    const attempt = await site.call('/gestion/api/installation/preparation', { body: { setupCode: 'au-hasard' }, ip: '198.51.100.1' });
    assert.equal(attempt.status, 401);
    assert.doesNotMatch(await attempt.text(), /secret|otpauth/i);
    const direct = await site.call('/gestion/api/installation', {
      body: { setupCode: 'au-hasard', password: PASSWORD, code: '000000' },
      ip: '198.51.100.1',
    });
    assert.equal(direct.status, 401);
    assert.equal(direct.headers.getSetCookie().length, 0);
  });

  test('un mot de passe trop faible est refusé à l’installation', async () => {
    const response = await site.call('/gestion/api/installation', { body: { setupCode: SETUP_CODE, password: 'motdepasse123', code: '000000' } });
    assert.equal(response.status, 422);
  });

  test('l’installation crée l’accès et remet huit codes de secours', async () => {
    const prepared = await site.call('/gestion/api/installation/preparation', { body: { setupCode: SETUP_CODE } });
    assert.equal(prepared.status, 200);
    const { secret, uri } = (await prepared.json()) as { secret: string; uri: string };
    assert.match(uri, /^otpauth:\/\/totp\//);
    assert.ok(uri.includes(secret));
    totpSecret = base32Decode(secret);
    assert.equal(totpSecret.length, 20);

    const wrong = await site.call('/gestion/api/installation', { body: { setupCode: SETUP_CODE, password: PASSWORD, code: '000000' } });
    assert.equal(wrong.status, 422);

    const response = await site.call('/gestion/api/installation', { body: { setupCode: SETUP_CODE, password: PASSWORD, code: await freshCode() } });
    assert.equal(response.status, 201, await response.clone().text());
    recovery = ((await response.json()) as { recoveryCodes: string[] }).recoveryCodes;
    assert.equal(recovery.length, 8);
    for (const line of response.headers.getSetCookie()) {
      assert.match(line, /^__Host-/);
      for (const attribute of ['HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/']) assert.ok(line.includes(attribute), line);
      assert.doesNotMatch(line, /Domain=/i);
    }
    session = cookiesOf(response);
  });

  test('l’installation ne peut pas être refaite par-dessus un accès existant', async () => {
    for (const path of ['/gestion/api/installation/preparation', '/gestion/api/installation']) {
      const response = await site.call(path, { body: { setupCode: SETUP_CODE, password: PASSWORD, code: '123456' } });
      assert.equal(response.status, 409, path);
    }
  });
});

describe('sans session', () => {
  test('/gestion montre la connexion, et rien d’autre', async () => {
    for (const cookie of [undefined, '__Host-gestion=', '__Host-gestion=faux', `__Host-gestion=${'A'.repeat(43)}`, '__Host-gestion=\' OR 1=1 --']) {
      const response = await site.call('/gestion', { cookie });
      const html = await response.text();
      assert.match(html, /data-mode="connexion"/, cookie);
      assert.doesNotMatch(html, /\/gestion\/app\//, cookie);
    }
  });

  test('aucun fichier privé n’est lisible, même en rusant sur l’adresse', async () => {
    assert.ok(privateFiles.length > 0);
    for (const file of privateFiles) {
      const variants = [
        `/gestion/app/${file}`, `/gestion/app/${file}?x=1`, `/gestion/app//${file}`, `/gestion/app/./${file}`,
        `/gestion/app/%2e/${file}`, `/gestion/app/x/../${file}`, `/gestion%2Fapp%2F${encodeURIComponent(file)}`, `//gestion/app/${file}`,
        `/GESTION/app/${file}`, `/${file}`, `/build/gestion/${file}`, `/assets/../gestion/app/${file}`,
      ];
      for (const path of variants) {
        const response = await site.call(path);
        assert.ok([401, 404, 307, 308].includes(response.status), `${path} -> ${response.status}`);
      }
    }
  });

  test('aucune route de données ne répond', async () => {
    for (const path of ['cle', 'messages', 'securite']) {
      const response = await site.call(`/gestion/api/${path}`);
      assert.equal(response.status, 401, path);
      assert.doesNotMatch(await response.text(), /[A-Za-z0-9_-]{40,}/, path);
    }
    for (const path of ['messages/lu', 'messages/suppression', 'securite/fermer-sessions', 'securite/mot-de-passe', 'securite/codes']) {
      assert.equal((await site.call(`/gestion/api/${path}`, { body: {} })).status, 401, path);
    }
  });

  test('le dossier public ne contient ni l’application ni un dossier de patient', async () => {
    const files = await filesUnder(projectPath('dist'));
    assert.ok(files.length > 3);
    for (const { name, content } of files) {
      for (const file of privateFiles) assert.ok(!name.endsWith(file), name);
      const text = content.toString('utf8');
      assert.doesNotMatch(text, /camille\.laurent|dietia_webapp|\/gestion\/app\//, name);
    }
  });
});

describe('avec une session', () => {
  test('/gestion ouvre l’application, et ses fichiers se chargent', async () => {
    const response = await site.call('/gestion', { cookie: session });
    const html = await response.text();
    assert.match(html, /\/gestion\/app\/assets\//);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.match(response.headers.get('content-security-policy') ?? '', /require-trusted-types-for 'script'/);
    for (const file of privateFiles) {
      const asset = await site.call(`/gestion/app/${file}`, { cookie: session });
      assert.equal(asset.status, 200, file);
      assert.match(asset.headers.get('content-type') ?? '', /javascript|css|font|image/);
      assert.match(asset.headers.get('cache-control') ?? '', /private/);
      const again = await site.call(`/gestion/app/${file}`, { cookie: session, headers: { 'if-none-match': asset.headers.get('etag')! } });
      assert.equal(again.status, 304);
    }
  });

  test('un fichier inconnu donne une erreur 404', async () => {
    for (const file of ['assets/inconnu.js', '__proto__', 'constructor', '']) {
      assert.equal((await site.call(`/gestion/app/${file}`, { cookie: session })).status, 404, file);
    }
  });

  test('la clé des dossiers est remise, toujours la même', async () => {
    const read = async () => ((await (await site.call('/gestion/api/cle', { cookie: session })).json()) as { key: string }).key;
    const key = await read();
    assert.equal(Buffer.from(key, 'base64url').length, 32);
    assert.equal(await read(), key);
  });

  test('la clé ne se lit que depuis Diétia, pas en tapant son adresse ni depuis un site voisin', async () => {
    for (const from of ['none', 'same-site', 'cross-site']) {
      const response = await site.call('/gestion/api/cle', { cookie: session, headers: { 'sec-fetch-site': from } });
      assert.equal(response.status, 401, from);
      assert.doesNotMatch(await response.text(), /"key"/);
    }
    assert.equal((await site.call('/gestion/api/cle', { cookie: session, headers: { 'sec-fetch-site': 'same-origin' } })).status, 200);
  });

  test('un autre site ne peut rien déclencher, même avec le cookie', async () => {
    const attack = (headers: Record<string, string>) =>
      site.call('/gestion/api/deconnexion', { method: 'POST', body: '{}', raw: true, cookie: session, headers });
    const json = { 'content-type': 'application/json' };
    assert.equal((await attack({ ...json, origin: 'https://attaquant.exemple' })).status, 403);
    assert.equal((await attack(json)).status, 403);
    assert.equal((await attack({ ...json, origin: site.url, 'sec-fetch-site': 'cross-site' })).status, 403);
    assert.equal((await attack({ 'content-type': 'text/plain', origin: site.url })).status, 415);
    assert.equal((await site.call('/gestion/api/cle', { cookie: session })).status, 200, 'la session est toujours ouverte');
  });

  test('un corps démesuré est coupé', async () => {
    const response = await site.call('/gestion/api/securite/codes', { body: { password: 'x'.repeat(40_000) }, cookie: session });
    assert.equal(response.status, 413);
  });

  test('les routes et méthodes inconnues sont refusées', async () => {
    assert.equal((await site.call('/gestion/api/inconnue', { cookie: session })).status, 404);
    assert.equal((await site.call('/gestion/api/cle', { method: 'POST', body: {}, cookie: session })).status, 405);
    assert.equal((await site.call('/gestion/api/deconnexion', { cookie: session })).status, 405);
    assert.equal((await site.call('/gestion/nimporte', { cookie: session })).status, 404);
    assert.equal((await site.call('/api')).status, 404);
    assert.equal((await site.call('/api/health')).status, 404);
  });
});

describe('connexion', () => {
  const signIn = (password: string, code: string, extra = {}) => site.call('/gestion/api/connexion', { body: { password, code }, ...extra });

  test('mauvais mot de passe et mauvais code donnent exactement la même réponse', async () => {
    const badPassword = await signIn('un autre mot de passe', await freshCode(), { ip: '198.51.100.10' });
    const badCode = await signIn(PASSWORD, '000000', { ip: '198.51.100.11' });
    assert.equal(badPassword.status, 401);
    assert.equal(badCode.status, 401);
    assert.equal(await badPassword.text(), await badCode.text());
  });

  test('un code déjà utilisé ne sert pas deux fois', async () => {
    const code = await freshCode();
    const first = await signIn(PASSWORD, code, { ip: '198.51.100.12' });
    assert.equal(first.status, 200);
    assert.equal((await signIn(PASSWORD, code, { ip: '198.51.100.12' })).status, 401);
    await site.call('/gestion/api/deconnexion', { body: {}, cookie: cookiesOf(first) });
  });

  test('un code de secours fonctionne une fois, puis plus jamais', async () => {
    const first = await signIn(PASSWORD, recovery[0].toLowerCase(), { ip: '198.51.100.13' });
    assert.equal(first.status, 200);
    const cookie = cookiesOf(first);
    const state = (await (await site.call('/gestion/api/securite', { cookie })).json()) as { recoveryCodesLeft: number; sessions: unknown[] };
    assert.equal(state.recoveryCodesLeft, 7);
    assert.equal(state.sessions.length, 2);
    assert.equal((await signIn(PASSWORD, recovery[0], { ip: '198.51.100.13' })).status, 401);

    const out = await site.call('/gestion/api/deconnexion', { body: {}, cookie });
    assert.equal(out.status, 200);
    assert.match(out.headers.getSetCookie().find((c) => c.startsWith('__Host-gestion='))!, /Max-Age=0/);
    const dead = await site.call('/gestion/api/cle', { cookie });
    assert.equal(dead.status, 401, 'la session est morte côté serveur');
    assert.equal(((await dead.json()) as { closed?: boolean }).closed, true, 'Diétia doit savoir qu’il faut se reconnecter');
    assert.equal((await site.call('/gestion/api/cle', { cookie: session })).status, 200, 'l’autre session reste ouverte');
  });

  test('cinq échecs bloquent l’adresse, même avec le bon mot de passe ensuite', async () => {
    const ip = '198.51.100.20';
    for (let i = 0; i < 5; i++) assert.equal((await signIn('mauvais mot de passe', '000000', { ip })).status, 401);
    const blocked = await signIn(PASSWORD, recovery[1], { ip });
    assert.equal(blocked.status, 429);
    assert.ok(Number(blocked.headers.get('retry-after')) > 800);
  });

  test('des essais lancés en même temps ne passent pas entre les mailles', async () => {
    const ip = '198.51.100.30';
    const statuses = await Promise.all(Array.from({ length: 9 }, () => signIn('mauvais mot de passe', '000000', { ip }).then((r) => r.status)));
    assert.ok(statuses.filter((s) => s === 401).length <= 5, statuses.join(' '));
    assert.ok(statuses.includes(429), statuses.join(' '));
  });
});

describe('gestion de l’accès', () => {
  test('changer le mot de passe exige l’ancien et ferme les autres sessions', async () => {
    const other = await site.call('/gestion/api/connexion', { body: { password: PASSWORD, code: recovery[2] }, ip: '198.51.100.40' });
    assert.equal(other.status, 200);
    const next = 'quatre navets violets ronds';
    const change = (body: object) => site.call('/gestion/api/securite/mot-de-passe', { body, cookie: session });
    const mistaken = await change({ password: 'pas le bon mot', code: recovery[3], newPassword: next });
    assert.equal(mistaken.status, 401);
    assert.equal(((await mistaken.json()) as { closed?: boolean }).closed, undefined, 'une faute de frappe ne ferme pas la session');
    assert.equal((await change({ password: PASSWORD, code: recovery[3], newPassword: 'faible' })).status, 422);
    assert.equal((await change({ password: PASSWORD, code: recovery[3], newPassword: next })).status, 200);
    assert.equal((await site.call('/gestion/api/cle', { cookie: cookiesOf(other) })).status, 401);
    assert.equal((await site.call('/gestion/api/cle', { cookie: session })).status, 200);
    const old = await site.call('/gestion/api/connexion', { body: { password: PASSWORD, code: recovery[4] }, ip: '198.51.100.41' });
    assert.equal(old.status, 401);
    const renewed = await site.call('/gestion/api/securite/codes', { body: { password: next, code: recovery[5] }, cookie: session });
    assert.equal(renewed.status, 200);
    const fresh = ((await renewed.json()) as { recoveryCodes: string[] }).recoveryCodes;
    assert.equal(fresh.length, 8);
    assert.ok(!fresh.includes(recovery[6]));
  });

  test('le journal raconte ce qui s’est passé, sans adresse IP', async () => {
    const state = (await (await site.call('/gestion/api/securite', { cookie: session })).json()) as { journal: { kind: string }[] };
    const kinds = new Set(state.journal.map((entry) => entry.kind));
    for (const kind of ['installation', 'connexion', 'echec', 'blocage', 'code-de-secours', 'mot-de-passe', 'codes']) assert.ok(kinds.has(kind), kind);
    assert.doesNotMatch(JSON.stringify(state), /198\.51\.100/);
  });

  test('rien de secret n’est écrit en clair dans la base', async () => {
    const database = await vaultFiles(site);
    assert.ok(database.length > 0);
    const token = /__Host-gestion=([^;]+)/.exec(session)![1];
    for (const { name, content } of database) {
      for (const secret of [PASSWORD, 'quatre navets violets ronds', recovery[6].replace('-', ''), recovery[6], token, '198.51.100', MASTER_KEY]) {
        assert.ok(!content.includes(secret), `${name} contient ${secret}`);
      }
      assert.ok(!content.includes(Buffer.from(totpSecret)), `${name} contient le secret TOTP`);
    }
  });
});
