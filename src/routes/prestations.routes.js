import { Router } from 'express';
import { asc, eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { biens, prestations } from '../db/schema.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

/**
 * Grille tarifaire officielle AMIVA pour les services de l'Atelier IA.
 */
export const TARIFS_SERVICES = {
  'Valorisation photographique': 80,
  'Mise en scène virtuelle': 140,
  'Création vidéo IA (100€)': 100,
  'Contenus réseaux sociaux': 90,
  'Pack relance visuelle': 220,
};

const STATUTS_COMMANDE = [
  'En attente',
  'En cours IA',
  'Contrôle humain',
  'Livré',
];

/**
 * GET /api/prestations
 * Liste toutes les prestations commandées avec leur bien associé,
 * triées par ordre alphabétique sur le titre du bien puis le type de service.
 * Filtre optionnel : `?bien_id=...`
 */
router.get('/', async (req, res, next) => {
  try {
    const bienIdFiltre = req.query.bien_id ? Number(req.query.bien_id) : null;

    const listePrestations = bienIdFiltre
      ? await db
          .select()
          .from(prestations)
          .where(eq(prestations.bien_id, bienIdFiltre))
          .orderBy(asc(prestations.type_service))
      : await db
          .select()
          .from(prestations)
          .orderBy(asc(prestations.type_service));

    const tousBiens = await db.select().from(biens);
    const bienMap = new Map(tousBiens.map((b) => [b.id, b]));

    const resultat = listePrestations
      .map((p) => ({
        ...p,
        bien: bienMap.get(p.bien_id) || null,
      }))
      .sort((a, b) => {
        const titreA = a.bien?.titre || '';
        const titreB = b.bien?.titre || '';
        const cmpTitre = titreA.localeCompare(titreB, 'fr');
        if (cmpTitre !== 0) return cmpTitre;
        return a.type_service.localeCompare(b.type_service, 'fr');
      });

    res.json(resultat);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/prestations
 * Crée une nouvelle commande de prestation IA pour un bien donné.
 */
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { bien_id, type_service, prix, statut_commande } = req.body;

    const bienIdInt = Number(bien_id);
    if (!Number.isInteger(bienIdInt) || bienIdInt <= 0 || !type_service) {
      return res.status(400).json({
        erreur: 'Veuillez sélectionner un bien et un type de service.',
      });
    }

    if (!Object.keys(TARIFS_SERVICES).includes(type_service)) {
      return res.status(400).json({ erreur: 'Type de service non reconnu.' });
    }

    const [bien] = await db
      .select()
      .from(biens)
      .where(eq(biens.id, bienIdInt));
    if (!bien) {
      return res.status(404).json({ erreur: 'Bien immobilier introuvable.' });
    }

    const prixFinal =
      prix !== undefined && Number(prix) > 0
        ? Number(prix)
        : TARIFS_SERVICES[type_service];

    const statutFinal = STATUTS_COMMANDE.includes(statut_commande)
      ? statut_commande
      : 'En attente';

    const [result] = await db.insert(prestations).values({
      bien_id: bienIdInt,
      type_service,
      prix: Math.round(prixFinal),
      statut_commande: statutFinal,
    });

    const [nouvellePrestation] = await db
      .select()
      .from(prestations)
      .where(eq(prestations.id, result.insertId));

    res.status(201).json(nouvellePrestation);
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/prestations/:id/statut
 * Fait évoluer le statut de production (`En attente` -> `En cours IA` -> `Contrôle humain` -> `Livré`).
 */
router.patch('/:id/statut', requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { statut_commande } = req.body;

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ erreur: 'Identifiant prestation invalide.' });
    }

    if (!STATUTS_COMMANDE.includes(statut_commande)) {
      return res.status(400).json({ erreur: 'Statut de commande invalide.' });
    }

    const [existante] = await db
      .select()
      .from(prestations)
      .where(eq(prestations.id, id));
    if (!existante) {
      return res.status(404).json({ erreur: 'Prestation introuvable.' });
    }

    await db
      .update(prestations)
      .set({ statut_commande })
      .where(eq(prestations.id, id));

    const [prestationMaj] = await db
      .select()
      .from(prestations)
      .where(eq(prestations.id, id));

    res.json(prestationMaj);
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/prestations/:id
 * Supprime une prestation.
 */
router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ erreur: 'Identifiant prestation invalide.' });
    }

    await db.delete(prestations).where(eq(prestations.id, id));
    res.json({ message: 'Prestation supprimée.' });
  } catch (err) {
    next(err);
  }
});

export default router;
