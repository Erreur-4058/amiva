import { Router } from 'express';
import { asc, eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { agences, biens, bienTag, tags } from '../db/schema.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

/**
 * GET /api/tags
 * Liste tous les tags triés par ordre alphabétique sur `label`,
 * avec le nombre de biens associés à chacun.
 */
router.get('/', async (_req, res, next) => {
  try {
    const [tousTags, toutesLiaisons] = await Promise.all([
      db.select().from(tags).orderBy(asc(tags.label)),
      db.select().from(bienTag),
    ]);

    const compteur = new Map();
    for (const l of toutesLiaisons) {
      compteur.set(l.tag_id, (compteur.get(l.tag_id) || 0) + 1);
    }

    const resultat = tousTags.map((t) => ({
      ...t,
      nombre_biens: compteur.get(t.id) || 0,
    }));

    res.json(resultat);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/tags/:id
 * Retourne le détail d'un tag et tous les biens associés (triés par `titre` alphabétique),
 * démontrant la navigabilité bilatérale de la relation N-N.
 */
router.get('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ erreur: 'Identifiant tag invalide.' });
    }

    const [tag] = await db.select().from(tags).where(eq(tags.id, id));
    if (!tag) {
      return res.status(404).json({ erreur: 'Tag introuvable.' });
    }

    const [liaisons, tousBiens, toutesAgences] = await Promise.all([
      db.select().from(bienTag).where(eq(bienTag.tag_id, id)),
      db.select().from(biens).orderBy(asc(biens.titre)),
      db.select().from(agences),
    ]);

    const bienIds = new Set(liaisons.map((l) => l.bien_id));
    const agenceMap = new Map(toutesAgences.map((a) => [a.id, a]));

    const biensAssocies = tousBiens
      .filter((b) => bienIds.has(b.id))
      .map((b) => ({
        ...b,
        agence: agenceMap.get(b.agence_id) || null,
      }));

    res.json({
      ...tag,
      biens: biensAssocies,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/tags
 * Crée un nouveau tag unique.
 */
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const rawLabel = req.body?.label;
    const label = typeof rawLabel === 'string' ? rawLabel.trim() : '';
    if (!label) {
      return res
        .status(400)
        .json({ erreur: 'Le libellé du tag est obligatoire.' });
    }
    if (label.length > 80) {
      return res
        .status(400)
        .json({ erreur: 'Le libellé du tag ne doit pas dépasser 80 caractères.' });
    }

    const existant = await db.select().from(tags).where(eq(tags.label, label));
    if (existant.length > 0) {
      return res.status(409).json({ erreur: 'Ce tag existe déjà.' });
    }

    const [result] = await db.insert(tags).values({ label });
    const [nouveauTag] = await db
      .select()
      .from(tags)
      .where(eq(tags.id, result.insertId));

    res.status(201).json(nouveauTag);
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/tags/:id
 * Supprime un tag et ses liaisons dans `bien_tag`.
 */
router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ erreur: 'Identifiant tag invalide.' });
    }

    await db.delete(tags).where(eq(tags.id, id));
    res.json({ message: 'Tag supprimé avec succès.' });
  } catch (err) {
    next(err);
  }
});

export default router;
