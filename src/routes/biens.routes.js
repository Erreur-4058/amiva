import { Router } from 'express';
import { and, asc, eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { agences, biens, bienTag, prestations, tags } from '../db/schema.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const STATUTS_VALIDES = ['En vente', 'Sous compromis', 'Vendu'];
const MAX_INT_SQL = 2147483647;

/**
 * Valide les champs principaux d'un bien immobilier selon les contraintes du schéma SQL.
 */
function validerBienPayload(body = {}) {
  const { titre, description, prix, agence_id } = body;
  if (
    typeof titre !== 'string' ||
    typeof description !== 'string' ||
    !titre.trim() ||
    !description.trim() ||
    prix === undefined ||
    !agence_id
  ) {
    return {
      erreur:
        'Les champs titre, description, prix et agence propriétaire sont obligatoires.',
    };
  }

  const titreNettoye = titre.trim();
  if (titreNettoye.length > 200) {
    return {
      erreur: 'Le titre ne doit pas dépasser 200 caractères.',
    };
  }

  const prixInt = Number(prix);
  if (!Number.isInteger(prixInt) || prixInt < 0 || prixInt > MAX_INT_SQL) {
    return {
      erreur: 'Le prix doit être un entier positif valide.',
    };
  }

  const agenceIdInt = Number(agence_id);
  if (!Number.isInteger(agenceIdInt) || agenceIdInt <= 0) {
    return { erreur: 'Identifiant agence invalide.' };
  }

  return {
    valeurs: {
      titre: titreNettoye,
      description: description.trim(),
      prix: prixInt,
      agenceIdInt,
    },
  };
}

/**
 * Helper interne : enrichit une liste de biens avec leur agence, leurs tags
 * (triés alphabétiquement par `label`) et le nombre de prestations.
 */
async function enrichirBiens(listeBiens) {
  if (listeBiens.length === 0) return [];

  const [toutesAgences, tousTags, toutesLiaisons, toutesPrestations] =
    await Promise.all([
      db.select().from(agences),
      db.select().from(tags).orderBy(asc(tags.label)),
      db.select().from(bienTag),
      db.select().from(prestations),
    ]);

  const agenceMap = new Map(toutesAgences.map((a) => [a.id, a]));
  const tagMap = new Map(tousTags.map((t) => [t.id, t]));

  return listeBiens.map((bien) => {
    const tagsDuBien = toutesLiaisons
      .filter((bt) => bt.bien_id === bien.id)
      .map((bt) => tagMap.get(bt.tag_id))
      .filter(Boolean)
      .sort((a, b) => a.label.localeCompare(b.label, 'fr'));

    const prestationsDuBien = toutesPrestations.filter(
      (p) => p.bien_id === bien.id
    );

    return {
      ...bien,
      agence: agenceMap.get(bien.agence_id) || null,
      tags: tagsDuBien,
      nombre_prestations: prestationsDuBien.length,
    };
  });
}

/**
 * GET /api/biens
 * Liste tous les biens triés par ordre alphabétique sur `titre`.
 * Filtre optionnel : `?mis_en_avant=true` pour la page d'accueil.
 */
router.get('/', async (req, res, next) => {
  try {
    const filtreMisEnAvant = req.query.mis_en_avant === 'true';

    const listeBiens = filtreMisEnAvant
      ? await db
          .select()
          .from(biens)
          .where(eq(biens.mis_en_avant, true))
          .orderBy(asc(biens.titre))
      : await db.select().from(biens).orderBy(asc(biens.titre));

    const resultat = await enrichirBiens(listeBiens);
    res.json(resultat);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/biens/:id
 * Retourne le détail complet d'un bien : agence, prestations et tags triés alphabétiquement.
 */
router.get('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ erreur: 'Identifiant bien invalide.' });
    }

    const [bien] = await db.select().from(biens).where(eq(biens.id, id));
    if (!bien) {
      return res.status(404).json({ erreur: 'Bien immobilier introuvable.' });
    }

    const [[agence], liaisons, prestationsDuBien, tousTags] = await Promise.all(
      [
        db.select().from(agences).where(eq(agences.id, bien.agence_id)),
        db.select().from(bienTag).where(eq(bienTag.bien_id, id)),
        db
          .select()
          .from(prestations)
          .where(eq(prestations.bien_id, id))
          .orderBy(asc(prestations.type_service)),
        db.select().from(tags).orderBy(asc(tags.label)),
      ]
    );

    const tagMap = new Map(tousTags.map((t) => [t.id, t]));
    const tagsDuBien = liaisons
      .map((l) => tagMap.get(l.tag_id))
      .filter(Boolean)
      .sort((a, b) => a.label.localeCompare(b.label, 'fr'));

    res.json({
      ...bien,
      agence: agence || null,
      prestations: prestationsDuBien,
      tags: tagsDuBien,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/biens
 * Crée un nouveau bien immobilier et associe ses tags initiaux (table `bien_tag`).
 */
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { statut, mis_en_avant, tagIds } = req.body;
    const { erreur, valeurs } = validerBienPayload(req.body);
    if (erreur) {
      return res.status(400).json({ erreur });
    }

    const { titre, description, prix, agenceIdInt } = valeurs;
    const [agence] = await db
      .select()
      .from(agences)
      .where(eq(agences.id, agenceIdInt));
    if (!agence) {
      return res
        .status(404)
        .json({ erreur: 'Agence propriétaire introuvable.' });
    }

    const statutFinal = STATUTS_VALIDES.includes(statut) ? statut : 'En vente';

    const [result] = await db.insert(biens).values({
      titre,
      description,
      prix,
      statut: statutFinal,
      mis_en_avant: Boolean(mis_en_avant),
      agence_id: agenceIdInt,
    });

    const nouveauBienId = result.insertId;

    // Association N-N avec les tags sélectionnés
    if (Array.isArray(tagIds) && tagIds.length > 0) {
      const idsUniques = [...new Set(tagIds.map(Number).filter((n) => n > 0))];
      for (const tagId of idsUniques) {
        await db
          .insert(bienTag)
          .values({ bien_id: nouveauBienId, tag_id: tagId });
      }
    }

    const [bienCree] = await db
      .select()
      .from(biens)
      .where(eq(biens.id, nouveauBienId));

    res.status(201).json(bienCree);
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/biens/:id
 * Met à jour tous les champs d'un bien, son agence et la liste complète de ses tags.
 */
router.put('/:id', requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ erreur: 'Identifiant bien invalide.' });
    }

    const [existant] = await db.select().from(biens).where(eq(biens.id, id));
    if (!existant) {
      return res.status(404).json({ erreur: 'Bien immobilier introuvable.' });
    }

    const { statut, mis_en_avant, tagIds } = req.body;
    const { erreur, valeurs } = validerBienPayload(req.body);
    if (erreur) {
      return res.status(400).json({ erreur });
    }

    const { titre, description, prix, agenceIdInt } = valeurs;
    const [agence] = await db
      .select()
      .from(agences)
      .where(eq(agences.id, agenceIdInt));
    if (!agence) {
      return res
        .status(404)
        .json({ erreur: 'Agence propriétaire introuvable.' });
    }

    const statutFinal = STATUTS_VALIDES.includes(statut)
      ? statut
      : existant.statut;

    await db
      .update(biens)
      .set({
        titre,
        description,
        prix,
        statut: statutFinal,
        mis_en_avant: Boolean(mis_en_avant),
        agence_id: agenceIdInt,
      })
      .where(eq(biens.id, id));

    // Synchronisation complète des tags associés si `tagIds` est fourni
    if (Array.isArray(tagIds)) {
      await db.delete(bienTag).where(eq(bienTag.bien_id, id));
      const idsUniques = [...new Set(tagIds.map(Number).filter((n) => n > 0))];
      for (const tagId of idsUniques) {
        await db.insert(bienTag).values({ bien_id: id, tag_id: tagId });
      }
    }

    const [bienMaj] = await db.select().from(biens).where(eq(biens.id, id));
    res.json(bienMaj);
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/biens/:id/mise-en-avant
 * Bascule ou définit explicitement le booléen `mis_en_avant` d'un bien.
 */
router.patch('/:id/mise-en-avant', requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ erreur: 'Identifiant bien invalide.' });
    }

    const [existant] = await db.select().from(biens).where(eq(biens.id, id));
    if (!existant) {
      return res.status(404).json({ erreur: 'Bien immobilier introuvable.' });
    }

    const nouvelleValeur =
      typeof req.body?.mis_en_avant === 'boolean'
        ? req.body.mis_en_avant
        : !existant.mis_en_avant;

    await db
      .update(biens)
      .set({ mis_en_avant: nouvelleValeur })
      .where(eq(biens.id, id));

    const [bienMaj] = await db.select().from(biens).where(eq(biens.id, id));
    res.json(bienMaj);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/biens/:id/tags
 * Ajoute un tag existant à un bien (gestion interactive N-N depuis la fiche bien).
 */
router.post('/:id/tags', requireAuth, async (req, res, next) => {
  try {
    const bienId = Number(req.params.id);
    const tagId = Number(req.body?.tag_id);

    if (!Number.isInteger(bienId) || !Number.isInteger(tagId)) {
      return res.status(400).json({ erreur: 'Identifiants invalides.' });
    }

    const [[bien], [tag]] = await Promise.all([
      db.select().from(biens).where(eq(biens.id, bienId)),
      db.select().from(tags).where(eq(tags.id, tagId)),
    ]);

    if (!bien || !tag) {
      return res.status(404).json({ erreur: 'Bien ou tag introuvable.' });
    }

    const existante = await db
      .select()
      .from(bienTag)
      .where(and(eq(bienTag.bien_id, bienId), eq(bienTag.tag_id, tagId)));

    if (existante.length === 0) {
      await db.insert(bienTag).values({ bien_id: bienId, tag_id: tagId });
    }

    res.status(201).json({ message: 'Tag associé au bien.', tag });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/biens/:id/tags/:tagId
 * Retire un tag associé d'un bien (supprime la ligne dans `bien_tag`).
 */
router.delete('/:id/tags/:tagId', requireAuth, async (req, res, next) => {
  try {
    const bienId = Number(req.params.id);
    const tagId = Number(req.params.tagId);

    if (!Number.isInteger(bienId) || !Number.isInteger(tagId)) {
      return res.status(400).json({ erreur: 'Identifiants invalides.' });
    }

    await db
      .delete(bienTag)
      .where(and(eq(bienTag.bien_id, bienId), eq(bienTag.tag_id, tagId)));

    res.json({ message: 'Tag dissocié du bien.' });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/biens/:id
 * Supprime un bien immobilier (et en cascade ses prestations et liaisons tags).
 */
router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ erreur: 'Identifiant bien invalide.' });
    }

    const [existant] = await db.select().from(biens).where(eq(biens.id, id));
    if (!existant) {
      return res.status(404).json({ erreur: 'Bien immobilier introuvable.' });
    }

    await db.delete(biens).where(eq(biens.id, id));
    res.json({ message: 'Bien supprimé avec succès.' });
  } catch (err) {
    next(err);
  }
});

export default router;
