import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
try {
  process.loadEnvFile?.(path.join(__dirname, '.env'));
} catch (err) {
  if (err?.code !== 'ENOENT') throw err;
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '16kb' }));

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[0-9+\s().-]{0,24}$/;

// Health check endpoint
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'cabinet-dietetique' });
});

// RGPD-compliant contact request endpoint
app.post('/api/contact', (req, res) => {
  const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
  const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
  const motif = typeof req.body?.motif === 'string' ? req.body.motif.trim() : '';
  const modality = typeof req.body?.modality === 'string' ? req.body.modality.trim() : 'Indifférent';
  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  const rgpdConsent = req.body?.rgpdConsent === true;

  if (fullName.length < 2 || fullName.length > 120) {
    return res.status(400).json({ error: 'Merci d’indiquer votre prénom et votre nom (2 à 120 caractères).' });
  }
  if (!EMAIL_RE.test(email) || email.length > 160) {
    return res.status(400).json({ error: 'Merci de saisir une adresse e-mail valide.' });
  }
  if (phone && !PHONE_RE.test(phone)) {
    return res.status(400).json({ error: 'Le format du numéro de téléphone semble invalide.' });
  }
  if (motif.length < 2 || motif.length > 120) {
    return res.status(400).json({ error: 'Merci de sélectionner un motif de consultation.' });
  }
  if (message.length < 10 || message.length > 2000) {
    return res.status(400).json({ error: 'Merci de préciser votre demande (entre 10 et 2000 caractères).' });
  }
  if (!rgpdConsent) {
    return res.status(400).json({ error: 'Votre consentement RGPD est indispensable pour traiter votre demande.' });
  }

  const reference = `DEM-${Date.now().toString(36).toUpperCase().slice(-6)}`;
  console.info(`[contact] Nouvelle demande reçue (${reference}) — motif="${motif}", modalité="${modality}"`);

  return res.status(201).json({
    ok: true,
    reference,
    receivedAt: new Date().toISOString(),
    summary: `Votre message a bien été transmis (réf. ${reference}). Une réponse vous sera apportée sous 24 à 48h ouvrées.`,
  });
});

// Serve built Vite SPA
const distDir = path.join(__dirname, 'dist');
app.use(express.static(distDir, {
  maxAge: '7d',
  setHeaders(res, filePath) {
    if (filePath.endsWith('index.html')) {
      res.setHeader('Cache-Control', 'no-cache');
    }
  },
}));

app.use((req, res, next) => {
  if (req.method !== 'GET' || req.path.startsWith('/api/')) return next();
  return res.sendFile(path.join(distDir, 'index.html'), (err) => {
    if (err) next(err);
  });
});

const portArg = process.argv.find((arg) => arg.startsWith('--port='))?.split('=')[1];
const port = Number(process.env.PORT || portArg) || 8080;
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.listen(port, host, () => {
  console.log(`Server ready at http://localhost:${port}`);
});
