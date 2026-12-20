const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[0-9+\s().-]{0,24}$/;

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/health' && request.method === 'GET') {
      return jsonResponse({ status: 'ok', service: 'dieteticienne-vitrine', runtime: 'cloudflare-workers' });
    }

    if (url.pathname === '/api/contact' && request.method === 'POST') {
      let body;
      try {
        body = await request.json();
      } catch {
        return jsonResponse({ error: 'Requête JSON invalide.' }, 400);
      }

      const fullName = typeof body?.fullName === 'string' ? body.fullName.trim() : '';
      const email = typeof body?.email === 'string' ? body.email.trim() : '';
      const phone = typeof body?.phone === 'string' ? body.phone.trim() : '';
      const motif = typeof body?.motif === 'string' ? body.motif.trim() : '';
      const modality = typeof body?.modality === 'string' ? body.modality.trim() : 'Indifférent';
      const message = typeof body?.message === 'string' ? body.message.trim() : '';
      const rgpdConsent = body?.rgpdConsent === true;

      if (fullName.length < 2 || fullName.length > 120) {
        return jsonResponse({ error: 'Merci d’indiquer votre prénom et votre nom (2 à 120 caractères).' }, 400);
      }
      if (!EMAIL_RE.test(email) || email.length > 160) {
        return jsonResponse({ error: 'Merci de saisir une adresse e-mail valide.' }, 400);
      }
      if (phone && !PHONE_RE.test(phone)) {
        return jsonResponse({ error: 'Le format du numéro de téléphone semble invalide.' }, 400);
      }
      if (motif.length < 2 || motif.length > 120) {
        return jsonResponse({ error: 'Merci de sélectionner un motif de consultation.' }, 400);
      }
      if (message.length < 10 || message.length > 2000) {
        return jsonResponse({ error: 'Merci de préciser votre demande (entre 10 et 2000 caractères).' }, 400);
      }
      if (!rgpdConsent) {
        return jsonResponse({ error: 'Votre consentement RGPD est indispensable pour traiter votre demande.' }, 400);
      }

      const reference = `DEM-${Date.now().toString(36).toUpperCase().slice(-6)}`;
      console.log(
        JSON.stringify({
          event: 'contact_request_received',
          reference,
          motif,
          modality,
          receivedAt: new Date().toISOString(),
        })
      );

      return jsonResponse(
        {
          ok: true,
          reference,
          receivedAt: new Date().toISOString(),
          summary: `Votre message a bien été transmis (réf. ${reference}). Une réponse vous sera apportée sous 24 à 48h ouvrées.`,
        },
        201
      );
    }

    if (url.pathname.startsWith('/api/')) {
      return jsonResponse({ error: 'Route API introuvable.' }, 404);
    }

    return env.ASSETS.fetch(request);
  },
};
