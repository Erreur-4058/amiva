import { Router } from 'express';
import { asc, eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { agences, biens } from '../db/schema.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const LIMITES_AGENCE = [
  { champ: 'nom', label: 'Le nom', max: 150 },
  { champ: 'email', label: "L'email", max: 150 },
  { champ: 'telephone', label: 'Le téléphone', max: 30 },
  { champ: 'ville', label: 'La ville', max: 100 },
];

/**
 * Valide et nettoie les champs d'une agence selon les contraintes du schéma SQL.
 */
function validerAgencePayload(body = {}) {
  const { nom, email, telephone, ville } = body;
  if (
    typeof nom !== 'string' ||
    typeof email !== 'string' ||
    typeof telephone !== 'string' ||
    typeof ville !== 'string' ||
    !nom.trim() ||
    !email.trim() ||
    !telephone.trim() ||
    !ville.trim()
  ) {
    return {
      erreur:
        'Tous les champs (nom, email, téléphone, ville) sont obligatoires.',
    };
  }

  const valeurs = {
    nom: nom.trim(),
    email: email.trim(),
    telephone: telephone.trim(),
    ville: ville.trim(),
  };

  for (const { champ, label, max } of LIMITES_AGENCE) {
    if (valeurs[champ].length > max) {
      return {
        erreur: `${label} ne doit pas dépasser ${max} caractères.`,
      };
    }
  }

  return { valeurs };
}

/**
 * GET /api/agences
 * Liste toutes les agences triées par ordre alphabétique sur `nom`,
 * accompagnées du nombre de biens rattachés.
 */
router.get('/', async (_req, res, next) => {
  try {
    const listeAgences = await db
      .select()
      .from(agences)
      .orderBy(asc(agences.nom));

    const listeBiens = await db.select().from(biens);
    const compteurBiens = new Map();
    for (const bien of listeBiens) {
      compteurBiens.set(
        bien.agence_id,
        (compteurBiens.get(bien.agence_id) || 0) + 1
      );
    }

    const resultat = listeAgences.map((agence) => ({
      ...agence,
      nombre_biens: compteurBiens.get(agence.id) || 0,
    }));

    res.json(resultat);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/agences/:id
 * Retourne le détail d'une agence et la liste de ses biens (triés par `titre` alphabétique).
 */
router.get('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ erreur: 'Identifiant agence invalide.' });
    }

    const [agence] = await db.select().from(agences).where(eq(agences.id, id));
    if (!agence) {
      return res.status(404).json({ erreur: 'Agence introuvable.' });
    }

    const biensAgence = await db
      .select()
      .from(biens)
      .where(eq(biens.agence_id, id))
      .orderBy(asc(biens.titre));

    res.json({
      ...agence,
      biens: biensAgence,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/agences
 * Crée une nouvelle agence immobilière (authentification requise).
 */
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { erreur, valeurs } = validerAgencePayload(req.body);
    if (erreur) {
      return res.status(400).json({ erreur });
    }

    const [result] = await db.insert(agences).values(valeurs);

    const [nouvelleAgence] = await db
      .select()
      .from(agences)
      .where(eq(agences.id, result.insertId));

    res.status(201).json(nouvelleAgence);
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/agences/:id
 * Met à jour tous les champs d'une agence existante (authentification requise).
 */
router.put('/:id', requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ erreur: 'Identifiant agence invalide.' });
    }

    const { erreur, valeurs } = validerAgencePayload(req.body);
    if (erreur) {
      return res.status(400).json({ erreur });
    }

    const [existante] = await db
      .select()
      .from(agences)
      .where(eq(agences.id, id));
    if (!existante) {
      return res.status(404).json({ erreur: 'Agence introuvable.' });
    }

    await db
      .update(agences)
      .set(valeurs)
      .where(eq(agences.id, id));

    const [agenceMaj] = await db
      .select()
      .from(agences)
      .where(eq(agences.id, id));

    res.json(agenceMaj);
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/agences/:id
 * Supprime une agence (et en cascade ses biens associés).
 */
router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ erreur: 'Identifiant agence invalide.' });
    }

    const [existante] = await db
      .select()
      .from(agences)
      .where(eq(agences.id, id));
    if (!existante) {
      return res.status(404).json({ erreur: 'Agence introuvable.' });
    }

    await db.delete(agences).where(eq(agences.id, id));
    res.json({ message: 'Agence supprimée avec succès.' });
  } catch (err) {
    next(err);
  }
});

export default router;
