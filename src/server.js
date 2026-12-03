import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';

import authRoutes from './routes/auth.routes.js';
import agencesRoutes from './routes/agences.routes.js';
import biensRoutes from './routes/biens.routes.js';
import prestationsRoutes from './routes/prestations.routes.js';
import tagsRoutes from './routes/tags.routes.js';
import { seedDatabase } from './db/seed.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.join(__dirname, '..', 'public');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// ============================================================================
// MIDDLEWARES GLOBAUX
// ============================================================================
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(publicDir));

// ============================================================================
// ROUTES API REST (/api/...)
// ============================================================================
app.use('/api/auth', authRoutes);
app.use('/api/agences', agencesRoutes);
app.use('/api/biens', biensRoutes);
app.use('/api/prestations', prestationsRoutes);
app.use('/api/tags', tagsRoutes);

// ============================================================================
// ROUTES FRONT-END MULTI-PAGES (HTML)
// Chaque route sert la page HTML dédiée pour une navigation multi-pages propre.
// ============================================================================
const sendPage = (fichier) => (_req, res) => {
  res.sendFile(path.join(publicDir, fichier));
};

app.get('/', sendPage('index.html'));
app.get('/login', sendPage('login.html'));
app.get('/connexion', sendPage('login.html'));

// Entité A : Agences
app.get('/agences', sendPage('agences.html'));
app.get('/agences/nouveau', sendPage('agence-form.html'));
app.get('/agences/:id/modifier', sendPage('agence-form.html'));
app.get('/agences/:id/biens', sendPage('agence-biens.html'));
app.get('/agences/:id', sendPage('agence-detail.html'));

// Entité B : Biens
app.get('/biens', sendPage('biens.html'));
app.get('/biens/nouveau', sendPage('bien-form.html'));
app.get('/biens/:id/modifier', sendPage('bien-form.html'));
app.get('/biens/:id/prestations', sendPage('bien-prestations.html'));
app.get('/biens/:id', sendPage('bien-detail.html'));

// Atelier IA / Prestations
app.get('/atelier-ia', sendPage('atelier-ia.html'));

// Tags (Relation N-N)
app.get('/tags', sendPage('tags.html'));
app.get('/tags/:id', sendPage('tag-detail.html'));

// Schéma pédagogique du projet
app.get('/schema', sendPage('schema.html'));

// Gestion des routes API non trouvées
app.use('/api/*', (_req, res) => {
  res.status(404).json({ erreur: 'Route API introuvable.' });
});

// Page 404 propre avec barre de navigation (évite les pages blanches)
app.use((_req, res) => {
  res.status(404).sendFile(path.join(publicDir, '404.html'));
});

// Middleware global de gestion d'erreurs Express
app.use((err, _req, res, _next) => {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ erreur: 'Corps de requête JSON invalide.' });
  }

  const sqlCode = err?.code || err?.cause?.code;
  if (sqlCode === 'ER_DATA_TOO_LONG' || sqlCode === 'ER_WARN_DATA_OUT_OF_RANGE') {
    return res.status(400).json({
      erreur: 'Une ou plusieurs valeurs dépassent la taille maximale autorisée.',
    });
  }

  console.error('[ERREUR SERVEUR]', err);
  res.status(500).json({
    erreur: 'Une erreur interne est survenue sur le serveur.',
  });
});

// ============================================================================
// DÉMARRAGE DU SERVEUR + VÉRIFICATION IDEMPOTENTE DU SEED
// ============================================================================
async function demarrerServeur() {
  try {
    await seedDatabase();
  } catch (err) {
    console.warn(
      '[SERVEUR] Impossible de vérifier le seed au démarrage (base non prête ou tables non poussées) :',
      err.message
    );
  }

  app.listen(PORT, () => {
    console.log(`[AMIVA] Serveur démarré sur http://localhost:${PORT}`);
  });
}

demarrerServeur();
