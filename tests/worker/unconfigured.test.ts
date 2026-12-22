import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { startSite, type Site } from './harness.ts';

/** Déployé sans ses secrets, le site doit rester fermé, pas s'ouvrir. */
let site: Site;
before(async () => {
  site = await startSite({ GESTION_MASTER_KEY: 'trop-court' });
});
after(() => site?.stop());

test('la vitrine fonctionne', async () => {
  assert.equal((await site.call('/')).status, 200);
});

test('/gestion reste fermée et dit pourquoi', async () => {
  const response = await site.call('/gestion');
  assert.equal(response.status, 503);
  assert.match(await response.text(), /data-mode="indisponible"/);
});

test('aucune route ne s’ouvre', async () => {
  for (const path of ['connexion', 'installation', 'installation/preparation', 'securite/codes']) {
    const response = await site.call(`/gestion/api/${path}`, { body: { setupCode: '', password: 'trois petits radis roses', code: '000000' } });
    assert.equal(response.status, 503, path);
  }
  for (const path of ['cle', 'messages', 'securite']) assert.equal((await site.call(`/gestion/api/${path}`)).status, 503, path);
});

test('le formulaire de contact avoue qu’il ne peut pas envoyer', async () => {
  const response = await site.call('/api/contact', {
    body: { name: 'Marie Durand', email: 'marie@exemple.fr', phone: '', subject: '', place: 'visio', message: 'Bonjour, un créneau ?', consent: true },
  });
  assert.equal(response.status, 503);
  assert.match(((await response.json()) as { error: string }).error, /04 72 00 14 82/);
});
