import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'amiva_secret_key_dev_local_2026';

/**
 * Middleware d'authentification obligatoire pour les routes d'écriture (POST, PUT, PATCH, DELETE).
 * Vérifie la présence et la validité du jeton JWT dans l'en-tête Authorization (`Bearer <token>`).
 */
export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      erreur:
        'Authentification requise. Veuillez vous connecter pour effectuer cette action.',
    });
  }

  const token = authHeader.slice(7);
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    return next();
  } catch {
    return res.status(401).json({
      erreur: 'Session expirée ou jeton invalide. Veuillez vous reconnecter.',
    });
  }
}

/**
 * Génère un jeton JWT signé pour un utilisateur authentifié.
 */
export function generateToken(utilisateur) {
  return jwt.sign(
    {
      id: utilisateur.id,
      email: utilisateur.email,
      nom: utilisateur.nom,
      role: utilisateur.role,
    },
    JWT_SECRET,
    { expiresIn: '8h' }
  );
}
