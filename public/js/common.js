/**
 * ============================================================================
 * AMIVA - Utilitaires Front-end partagés
 * ============================================================================
 * Gère la barre de navigation commune, l'état de connexion JWT,
 * les appels à l'API REST Express et le formatage des données.
 */

const TOKEN_KEY = 'amiva_jwt_token';
const USER_KEY = 'amiva_utilisateur';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getUtilisateur() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function estConnecte() {
  return Boolean(getToken() && getUtilisateur());
}

export function enregistrerSession(token, utilisateur) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(utilisateur));
}

export function deconnecter() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  window.location.href = '/login';
}

/**
 * Effectue un appel fetch vers l'API REST avec injection automatique du JWT.
 */
export async function apiFetch(url, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const msg =
      data.erreur || `Erreur HTTP ${response.status} lors de l'appel à ${url}`;
    throw new Error(msg);
  }
  return data;
}

/**
 * Protège contre les injections XSS lors de l'affichage de texte dynamique.
 */
export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function formatPrix(montant) {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(Number(montant) || 0);
}

export function badgeStatutBien(statut) {
  if (statut === 'En vente') return 'badge-succes';
  if (statut === 'Sous compromis') return 'badge-attention';
  if (statut === 'Vendu') return 'badge-neutre';
  return 'badge-info';
}

export function badgeStatutCommande(statut) {
  if (statut === 'Livré') return 'badge-succes';
  if (statut === 'Contrôle humain') return 'badge-or';
  if (statut === 'En cours IA') return 'badge-info';
  return 'badge-attention';
}

/**
 * Extrait un identifiant numérique depuis le chemin d'URL (ex: /agences/3/modifier -> 3).
 */
export function getIdFromPath(segmentIndex = 2) {
  const parts = window.location.pathname.split('/').filter(Boolean);
  const val = Number(parts[segmentIndex - 1]);
  return Number.isInteger(val) && val > 0 ? val : null;
}

/**
 * Affiche un message d'information, de succès ou d'erreur dans un conteneur `#feedback`.
 */
export function afficherMessage(texte, type = 'info') {
  const zone = document.getElementById('feedback');
  if (!zone) return;
  const classe =
    type === 'succes'
      ? 'alert-succes'
      : type === 'erreur'
        ? 'alert-erreur'
        : 'alert-info';
  zone.innerHTML = `<div class="alert ${classe}">${escapeHtml(texte)}</div>`;
}

/**
 * Affiche un bandeau rappelant que la connexion débloque les actions d'édition/création.
 */
export function afficherBandeauLectureSeule(conteneurId = 'auth-notice') {
  const el = document.getElementById(conteneurId);
  if (!el) return;
  if (estConnecte()) {
    el.innerHTML = '';
    return;
  }
  el.innerHTML = `
    <div class="alert alert-info">
      <strong>Mode consultation :</strong> vous pouvez naviguer librement sur toute la plateforme.
      <a href="/login"><strong>Connectez-vous</strong></a> pour créer, modifier ou supprimer des éléments.
    </div>
  `;
}

/**
 * Injecte la barre de navigation principale et le pied de page sur toutes les pages.
 */
export function initLayout(pageActive) {
  const navContainer = document.getElementById('navbar');
  const utilisateur = getUtilisateur();

  const liens = [
    { href: '/', label: 'Accueil', id: 'accueil' },
    { href: '/agences', label: 'Agences', id: 'agences' },
    { href: '/biens', label: 'Biens', id: 'biens' },
    { href: '/atelier-ia', label: 'Atelier IA', id: 'atelier-ia' },
    { href: '/tags', label: 'Tags', id: 'tags' },
    { href: '/schema', label: 'Schéma', id: 'schema' },
  ];

  const liensHtml = liens
    .map(
      (l) =>
        `<a href="${l.href}" class="${l.id === pageActive ? 'active' : ''}">${l.label}</a>`
    )
    .join('');

  const authHtml = utilisateur
    ? `
      <span class="user-pill">${escapeHtml(utilisateur.nom)}</span>
      <button type="button" id="btn-logout" class="btn btn-outline-light btn-sm">Déconnexion</button>
    `
    : `<a href="/login" class="btn btn-primary btn-sm">Connexion</a>`;

  if (navContainer) {
    navContainer.innerHTML = `
      <header class="navbar">
        <div class="navbar-inner">
          <a href="/" class="brand">
            AMIVA
            <span class="brand-sub">Valoriser sans tromper</span>
          </a>
          <nav class="nav-links" aria-label="Navigation principale">
            ${liensHtml}
          </nav>
          <div class="nav-auth">
            ${authHtml}
          </div>
        </div>
      </header>
    `;

    const btnLogout = document.getElementById('btn-logout');
    if (btnLogout) {
      btnLogout.addEventListener('click', deconnecter);
    }
  }

  const footerContainer = document.getElementById('footer');
  if (footerContainer) {
    footerContainer.innerHTML = `
      <footer class="footer">
        AMIVA — Plateforme B2B de valorisation digitale immobilière par IA &amp; Contrôle Humain (Lyon)
      </footer>
    `;
  }
}
