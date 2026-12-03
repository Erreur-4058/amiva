import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { utilisateurs } from '../db/schema.js';
import { generateToken, requireAuth } from '../middleware/auth.js';

const router = Router();

/**
 * POST /api/auth/login
 * Authentifie un utilisateur via email et mot de passe, et retourne un jeton JWT.
 */
router.post('/login', async (req, res, next) => {
  try {
    const { email, mot_de_passe } = req.body;
    if (
      typeof email !== 'string' ||
      typeof mot_de_passe !== 'string' ||
      !email.trim() ||
      !mot_de_passe
    ) {
      return res.status(400).json({
        erreur: 'Veuillez renseigner votre adresse email et votre mot de passe.',
      });
    }

    const [utilisateur] = await db
      .select()
      .from(utilisateurs)
      .where(eq(utilisateurs.email, email.trim().toLowerCase()));

    if (!utilisateur) {
      return res
        .status(401)
        .json({ erreur: 'Identifiants incorrects (email ou mot de passe).' });
    }

    const motDePasseValide = await bcrypt.compare(
      mot_de_passe,
      utilisateur.mot_de_passe
    );
    if (!motDePasseValide) {
      return res
        .status(401)
        .json({ erreur: 'Identifiants incorrects (email ou mot de passe).' });
    }

    const token = generateToken(utilisateur);
    return res.json({
      token,
      utilisateur: {
        id: utilisateur.id,
        email: utilisateur.email,
        nom: utilisateur.nom,
        role: utilisateur.role,
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/auth/me
 * Retourne les informations de l'utilisateur actuellement connecté.
 */
router.get('/me', requireAuth, (req, res) => {
  res.json({ utilisateur: req.user });
});

export default router;
