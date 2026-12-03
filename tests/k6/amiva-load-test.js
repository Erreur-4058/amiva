import http from 'k6/http';
import { check, group, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://10.10.10.3:3000';

const SERVICES_IA = [
  'Valorisation photographique',
  'Mise en scène virtuelle',
  'Création vidéo IA (100€)',
  'Contenus réseaux sociaux',
  'Pack relance visuelle',
];

const STATUTS_BIEN = ['En vente', 'Sous compromis', 'Vendu'];

export const options = {
  scenarios: {
    // 1. Visiteur anonyme : navigation complète (pages HTML + assets statiques)
    visiteur_anonyme_navigation: {
      executor: 'ramping-vus',
      exec: 'scenarioVisiteurAnonyme',
      startVUs: 2,
      stages: [
        { duration: '10s', target: 15 },
        { duration: '25s', target: 25 },
        { duration: '10s', target: 0 },
      ],
    },

    // 2. Prospect acheteur : recherche intensive de biens, agences et tags
    prospect_acheteur_recherche: {
      executor: 'ramping-vus',
      exec: 'scenarioProspectAcheteur',
      startVUs: 2,
      stages: [
        { duration: '10s', target: 12 },
        { duration: '25s', target: 20 },
        { duration: '10s', target: 0 },
      ],
    },

    // 3. Pic de trafic (campagne marketing / newsletter)
    pic_trafic_campagne: {
      executor: 'ramping-vus',
      exec: 'scenarioPicCampagne',
      startVUs: 0,
      stages: [
        { duration: '10s', target: 5 },
        { duration: '10s', target: 35 }, // Pic soudain
        { duration: '10s', target: 35 },
        { duration: '10s', target: 5 },
        { duration: '5s', target: 0 },
      ],
    },

    // 4. Client API rapide (lecteur haute fréquence sur les endpoints JSON)
    client_api_lecture_rapide: {
      executor: 'constant-arrival-rate',
      exec: 'scenarioClientApiRapide',
      rate: 15, // 15 itérations par seconde
      timeUnit: '1s',
      duration: '35s',
      preAllocatedVUs: 10,
      maxVUs: 25,
    },

    // 5. Conseiller d'agence (agence@amiva.fr) : gestion complète des biens + tags + prestation
    conseiller_agence_biens: {
      executor: 'ramping-vus',
      exec: 'scenarioConseillerAgence',
      startVUs: 1,
      stages: [
        { duration: '10s', target: 6 },
        { duration: '20s', target: 8 },
        { duration: '10s', target: 0 },
      ],
    },

    // 6. Opérateur Atelier IA (agence@amiva.fr) : cycle complet des 4 statuts de prestation
    operateur_atelier_ia: {
      executor: 'constant-vus',
      exec: 'scenarioOperateurAtelierIA',
      vus: 5,
      duration: '35s',
    },

    // 7. Administrateur AMIVA (admin@amiva.fr) : CRUD complet sur les agences
    admin_gestion_agences: {
      executor: 'per-vu-iterations',
      exec: 'scenarioAdminAgences',
      vus: 4,
      iterations: 6,
    },

    // 8. Administrateur Catalogue (admin@amiva.fr) : CRUD complet sur les tags N-N
    admin_gestion_tags: {
      executor: 'per-vu-iterations',
      exec: 'scenarioAdminTags',
      vus: 3,
      iterations: 6,
    },

    // 9. Connexions multiples (admin@amiva.fr & agence@amiva.fr)
    multi_utilisateurs_auth: {
      executor: 'ramping-vus',
      exec: 'scenarioMultiAuth',
      startVUs: 1,
      stages: [
        { duration: '10s', target: 6 },
        { duration: '15s', target: 6 },
        { duration: '10s', target: 0 },
      ],
    },

    // 10. Utilisateur non autorisé / Trafic erroné (contrôles 401, 400, 404)
    utilisateur_erreurs_securite: {
      executor: 'constant-vus',
      exec: 'scenarioSecuriteEtErreurs',
      vus: 4,
      duration: '30s',
    },

    // 11. Lecteur page d'accueil et biens mis en avant
    lecteur_accueil_featured: {
      executor: 'constant-vus',
      exec: 'scenarioLecteurAccueil',
      vus: 8,
      duration: '30s',
    },

    // 12. Consultant Atelier IA (suivi des commandes et prestations)
    consultant_suivi_atelier_ia: {
      executor: 'ramping-vus',
      exec: 'scenarioConsultantAtelierIA',
      startVUs: 1,
      stages: [
        { duration: '10s', target: 10 },
        { duration: '15s', target: 10 },
        { duration: '10s', target: 0 },
      ],
    },

    // 13. Agent immobilier en édition de fiche bien (agence@amiva.fr)
    agent_edition_fiche_bien: {
      executor: 'per-vu-iterations',
      exec: 'scenarioAgentEditionBien',
      vus: 3,
      iterations: 5,
    },

    // 14. Gestionnaire multi-tags sur un bien (relations N-N multiples)
    gestionnaire_multi_tags_bien: {
      executor: 'per-vu-iterations',
      exec: 'scenarioGestionnaireMultiTags',
      vus: 3,
      iterations: 4,
    },

    // 15. Client curieux des agences locales (navigation multi-agences)
    curieux_agences_locales: {
      executor: 'ramping-vus',
      exec: 'scenarioCurieuxAgences',
      startVUs: 1,
      stages: [
        { duration: '10s', target: 12 },
        { duration: '15s', target: 12 },
        { duration: '10s', target: 0 },
      ],
    },

    // 16. Explorateur du schéma pédagogique et architecture
    explorateur_schema_pedagogique: {
      executor: 'constant-vus',
      exec: 'scenarioExplorateurSchema',
      vus: 4,
      duration: '25s',
    },

    // 17. Commanditaire Pack Relance Visuelle + suppression en cascade
    commanditaire_pack_relance: {
      executor: 'per-vu-iterations',
      exec: 'scenarioCommanditairePackRelance',
      vus: 3,
      iterations: 5,
    },

    // 18. Testeur de validations métier (erreurs 400 / 404 attendues)
    testeur_validations_metier: {
      executor: 'constant-vus',
      exec: 'scenarioValidationsMetier',
      vus: 3,
      duration: '25s',
    },

    // 19. Rafale de requêtes API (stress court par taux d'arrivée)
    rafale_stress_api: {
      executor: 'ramping-arrival-rate',
      exec: 'scenarioRafaleStressApi',
      startRate: 5,
      timeUnit: '1s',
      preAllocatedVUs: 15,
      maxVUs: 40,
      stages: [
        { duration: '10s', target: 15 },
        { duration: '10s', target: 30 },
        { duration: '10s', target: 5 },
      ],
    },

    // 20. Visiteur mobile (chargement parallèle léger via http.batch)
    visiteur_mobile_leger: {
      executor: 'ramping-vus',
      exec: 'scenarioVisiteurMobile',
      startVUs: 2,
      stages: [
        { duration: '10s', target: 15 },
        { duration: '15s', target: 15 },
        { duration: '10s', target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],   // Moins de 1 % d'erreurs inattendues
    http_req_duration: ['p(95)<800'], // 95 % des requêtes sous 800 ms sous forte charge
  },
};

function loginUser(email, password) {
  const res = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify({ email, mot_de_passe: password }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  return res;
}

function getAuthHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

function randomItem(arr) {
  if (!Array.isArray(arr) || arr.length === 0) return null;
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Initialisation globale : authentification des 2 profils (admin + agence)
 * et récupération des IDs existants en base.
 */
export function setup() {
  const adminLogin = loginUser(
    __ENV.ADMIN_EMAIL || 'admin@amiva.fr',
    __ENV.ADMIN_PASSWORD || 'admin123'
  );
  check(adminLogin, {
    'setup login admin 200': (r) => r.status === 200,
    'setup token admin présent': (r) => Boolean(r.json('token')),
  });

  const agenceLogin = loginUser(
    __ENV.AGENCE_EMAIL || 'agence@amiva.fr',
    __ENV.AGENCE_PASSWORD || 'agence123'
  );
  check(agenceLogin, {
    'setup login agence 200': (r) => r.status === 200,
    'setup token agence présent': (r) => Boolean(r.json('token')),
  });

  const agencesRes = http.get(`${BASE_URL}/api/agences`);
  const biensRes = http.get(`${BASE_URL}/api/biens`);
  const tagsRes = http.get(`${BASE_URL}/api/tags`);

  const agences = agencesRes.status === 200 ? agencesRes.json() : [];
  const biens = biensRes.status === 200 ? biensRes.json() : [];
  const tags = tagsRes.status === 200 ? tagsRes.json() : [];

  return {
    adminToken: adminLogin.json('token'),
    agenceToken: agenceLogin.json('token'),
    agenceIds: Array.isArray(agences) ? agences.map((a) => a.id) : [],
    bienIds: Array.isArray(biens) ? biens.map((b) => b.id) : [],
    tagIds: Array.isArray(tags) ? tags.map((t) => t.id) : [],
  };
}

// ============================================================================
// SCÉNARIO 1 : Visiteur anonyme (pages HTML + ressources CSS/JS)
// ============================================================================
export function scenarioVisiteurAnonyme(data) {
  group('Visiteur - Pages publiques et assets', () => {
    const pages = ['/', '/agences', '/biens', '/atelier-ia', '/tags', '/schema', '/login'];
    for (const page of pages) {
      const res = http.get(`${BASE_URL}${page}`);
      check(res, { [`GET ${page} -> 200`]: (r) => r.status === 200 });
    }

    const cssRes = http.get(`${BASE_URL}/css/style.css`);
    check(cssRes, { 'GET /css/style.css -> 200': (r) => r.status === 200 });

    const jsRes = http.get(`${BASE_URL}/js/common.js`);
    check(jsRes, { 'GET /js/common.js -> 200': (r) => r.status === 200 });

    const bienId = randomItem(data.bienIds);
    if (bienId) {
      const detailPage = http.get(`${BASE_URL}/biens/${bienId}`);
      check(detailPage, { 'GET /biens/:id -> 200': (r) => r.status === 200 });
    }
  });
  sleep(1);
}

// ============================================================================
// SCÉNARIO 2 : Prospect acheteur (parcours recherche biens, agences et tags)
// ============================================================================
export function scenarioProspectAcheteur(data) {
  group('Prospect - Parcours découverte', () => {
    const featured = http.get(`${BASE_URL}/api/biens?mis_en_avant=true`);
    check(featured, { 'GET /api/biens?mis_en_avant=true -> 200': (r) => r.status === 200 });

    const allBiens = http.get(`${BASE_URL}/api/biens`);
    check(allBiens, { 'GET /api/biens -> 200': (r) => r.status === 200 });

    const bienId = randomItem(data.bienIds);
    if (bienId) {
      const detailBien = http.get(`${BASE_URL}/api/biens/${bienId}`);
      check(detailBien, { 'GET /api/biens/:id -> 200': (r) => r.status === 200 });

      const pagePrest = http.get(`${BASE_URL}/biens/${bienId}/prestations`);
      check(pagePrest, { 'GET /biens/:id/prestations -> 200': (r) => r.status === 200 });
    }

    const agenceId = randomItem(data.agenceIds);
    if (agenceId) {
      const pageAgence = http.get(`${BASE_URL}/agences/${agenceId}`);
      check(pageAgence, { 'GET /agences/:id (HTML) -> 200': (r) => r.status === 200 });

      const pageAgenceBiens = http.get(`${BASE_URL}/agences/${agenceId}/biens`);
      check(pageAgenceBiens, { 'GET /agences/:id/biens -> 200': (r) => r.status === 200 });

      const apiAgence = http.get(`${BASE_URL}/api/agences/${agenceId}`);
      check(apiAgence, { 'GET /api/agences/:id -> 200': (r) => r.status === 200 });
    }

    const tagId = randomItem(data.tagIds);
    if (tagId) {
      const pageTag = http.get(`${BASE_URL}/tags/${tagId}`);
      check(pageTag, { 'GET /tags/:id (HTML) -> 200': (r) => r.status === 200 });

      const apiTag = http.get(`${BASE_URL}/api/tags/${tagId}`);
      check(apiTag, { 'GET /api/tags/:id -> 200': (r) => r.status === 200 });
    }
  });
  sleep(0.8);
}

// ============================================================================
// SCÉNARIO 3 : Pic de trafic campagne marketing
// ============================================================================
export function scenarioPicCampagne(data) {
  const home = http.get(`${BASE_URL}/`);
  check(home, { 'Campagne GET / -> 200': (r) => r.status === 200 });

  const featured = http.get(`${BASE_URL}/api/biens?mis_en_avant=true`);
  check(featured, { 'Campagne GET mis_en_avant -> 200': (r) => r.status === 200 });

  const bienId = randomItem(data.bienIds);
  if (bienId) {
    const detail = http.get(`${BASE_URL}/api/biens/${bienId}`);
    check(detail, { 'Campagne GET /api/biens/:id -> 200': (r) => r.status === 200 });
  }
  sleep(0.5);
}

// ============================================================================
// SCÉNARIO 4 : Client API lecture rapide (haute fréquence)
// ============================================================================
export function scenarioClientApiRapide() {
  const resAgences = http.get(`${BASE_URL}/api/agences`);
  const resBiens = http.get(`${BASE_URL}/api/biens`);
  const resPrestations = http.get(`${BASE_URL}/api/prestations`);
  const resTags = http.get(`${BASE_URL}/api/tags`);

  check(resAgences, { 'API rapide agences 200': (r) => r.status === 200 });
  check(resBiens, { 'API rapide biens 200': (r) => r.status === 200 });
  check(resPrestations, { 'API rapide prestations 200': (r) => r.status === 200 });
  check(resTags, { 'API rapide tags 200': (r) => r.status === 200 });
}

// ============================================================================
// SCÉNARIO 5 : Conseiller d'agence (agence@amiva.fr) - Gestion biens & tags
// ============================================================================
export function scenarioConseillerAgence(data) {
  const agenceId = randomItem(data.agenceIds);
  const tagId = randomItem(data.tagIds);
  if (!data.agenceToken || !agenceId) return;

  const headers = getAuthHeaders(data.agenceToken);
  const suffix = `${__VU}-${__ITER}-${Date.now()}`;

  group('Conseiller Agence - Cycle complet Bien', () => {
    const meRes = http.get(`${BASE_URL}/api/auth/me`, { headers });
    check(meRes, { 'Conseiller GET /api/auth/me -> 200': (r) => r.status === 200 });

    const formRes = http.get(`${BASE_URL}/biens/nouveau`);
    check(formRes, { 'GET /biens/nouveau -> 200': (r) => r.status === 200 });

    const createRes = http.post(
      `${BASE_URL}/api/biens`,
      JSON.stringify({
        titre: `Bien Conseiller K6 ${suffix}`,
        description: 'Bien créé par un conseiller agence pendant le test K6.',
        prix: 295000 + (__VU * 1000),
        statut: 'En vente',
        mis_en_avant: false,
        agence_id: agenceId,
      }),
      { headers }
    );
    const created = check(createRes, {
      'Conseiller POST /api/biens -> 201': (r) => r.status === 201,
    });
    const bienId = created ? createRes.json('id') : null;
    if (!bienId) return;

    const getRes = http.get(`${BASE_URL}/api/biens/${bienId}`);
    check(getRes, { 'Conseiller GET /api/biens/:id -> 200': (r) => r.status === 200 });

    const putRes = http.put(
      `${BASE_URL}/api/biens/${bienId}`,
      JSON.stringify({
        titre: `Bien Conseiller MAJ ${suffix}`,
        description: 'Description enrichie après visite.',
        prix: 310000,
        statut: randomItem(STATUTS_BIEN) || 'Sous compromis',
        mis_en_avant: false,
        agence_id: agenceId,
      }),
      { headers }
    );
    check(putRes, { 'Conseiller PUT /api/biens/:id -> 200': (r) => r.status === 200 });

    const patchRes = http.patch(
      `${BASE_URL}/api/biens/${bienId}/mise-en-avant`,
      JSON.stringify({ mis_en_avant: true }),
      { headers }
    );
    check(patchRes, {
      'Conseiller PATCH mise-en-avant -> 200': (r) => r.status === 200,
    });

    if (tagId) {
      const addTag = http.post(
        `${BASE_URL}/api/biens/${bienId}/tags`,
        JSON.stringify({ tag_id: tagId }),
        { headers }
      );
      check(addTag, { 'Conseiller POST tag sur bien -> 201': (r) => r.status === 201 });

      const delTag = http.del(
        `${BASE_URL}/api/biens/${bienId}/tags/${tagId}`,
        null,
        { headers }
      );
      check(delTag, { 'Conseiller DELETE tag du bien -> 200': (r) => r.status === 200 });
    }

    const delRes = http.del(`${BASE_URL}/api/biens/${bienId}`, null, { headers });
    check(delRes, { 'Conseiller DELETE /api/biens/:id -> 200': (r) => r.status === 200 });
  });
  sleep(1);
}

// ============================================================================
// SCÉNARIO 6 : Opérateur Atelier IA - Workflow complet des 4 statuts
// ============================================================================
export function scenarioOperateurAtelierIA(data) {
  const bienId = randomItem(data.bienIds);
  const token = data.agenceToken || data.adminToken;
  if (!token || !bienId) return;

  const headers = getAuthHeaders(token);

  group('Opérateur Atelier IA - Production prestation', () => {
    const listRes = http.get(`${BASE_URL}/api/prestations?bien_id=${bienId}`);
    check(listRes, {
      'Atelier IA GET prestations filtrées -> 200': (r) => r.status === 200,
    });

    const createRes = http.post(
      `${BASE_URL}/api/prestations`,
      JSON.stringify({
        bien_id: bienId,
        type_service: randomItem(SERVICES_IA) || 'Valorisation photographique',
        statut_commande: 'En attente',
      }),
      { headers }
    );
    const created = check(createRes, {
      'Atelier IA POST /api/prestations -> 201': (r) => r.status === 201,
    });
    const id = created ? createRes.json('id') : null;
    if (!id) return;

    for (const statut of ['En cours IA', 'Contrôle humain', 'Livré']) {
      const patchRes = http.patch(
        `${BASE_URL}/api/prestations/${id}/statut`,
        JSON.stringify({ statut_commande: statut }),
        { headers }
      );
      check(patchRes, {
        [`PATCH prestation -> ${statut} (200)`]: (r) => r.status === 200,
      });
    }

    const delRes = http.del(`${BASE_URL}/api/prestations/${id}`, null, { headers });
    check(delRes, {
      'Atelier IA DELETE /api/prestations/:id -> 200': (r) => r.status === 200,
    });
  });
  sleep(1);
}

// ============================================================================
// SCÉNARIO 7 : Administrateur AMIVA (admin@amiva.fr) - CRUD Agences
// ============================================================================
export function scenarioAdminAgences(data) {
  if (!data.adminToken) return;
  const headers = getAuthHeaders(data.adminToken);
  const suffix = `${__VU}-${__ITER}-${Date.now()}`;

  group('Admin - CRUD Agences', () => {
    const newPage = http.get(`${BASE_URL}/agences/nouveau`);
    check(newPage, { 'Admin GET /agences/nouveau -> 200': (r) => r.status === 200 });

    const createRes = http.post(
      `${BASE_URL}/api/agences`,
      JSON.stringify({
        nom: `Agence Admin K6 ${suffix}`,
        email: `admin-k6-${suffix}@amiva.fr`,
        telephone: '0478990011',
        ville: 'Lyon',
      }),
      { headers }
    );
    const created = check(createRes, {
      'Admin POST /api/agences -> 201': (r) => r.status === 201,
    });
    const id = created ? createRes.json('id') : null;
    if (!id) return;

    const editPage = http.get(`${BASE_URL}/agences/${id}/modifier`);
    check(editPage, { 'Admin GET /agences/:id/modifier -> 200': (r) => r.status === 200 });

    const putRes = http.put(
      `${BASE_URL}/api/agences/${id}`,
      JSON.stringify({
        nom: `Agence Admin MAJ ${suffix}`,
        email: `admin-k6-${suffix}@amiva.fr`,
        telephone: '0478990022',
        ville: 'Villeurbanne',
      }),
      { headers }
    );
    check(putRes, { 'Admin PUT /api/agences/:id -> 200': (r) => r.status === 200 });

    const delRes = http.del(`${BASE_URL}/api/agences/${id}`, null, { headers });
    check(delRes, { 'Admin DELETE /api/agences/:id -> 200': (r) => r.status === 200 });
  });
  sleep(1);
}

// ============================================================================
// SCÉNARIO 8 : Administrateur Catalogue (admin@amiva.fr) - CRUD Tags N-N
// ============================================================================
export function scenarioAdminTags(data) {
  if (!data.adminToken) return;
  const headers = getAuthHeaders(data.adminToken);
  const label = `Tag-K6-${__VU}-${__ITER}-${Date.now()}`;

  group('Admin - CRUD Tags', () => {
    const createRes = http.post(
      `${BASE_URL}/api/tags`,
      JSON.stringify({ label }),
      { headers }
    );
    const created = check(createRes, {
      'Admin POST /api/tags -> 201': (r) => r.status === 201,
    });
    const tagId = created ? createRes.json('id') : null;
    if (!tagId) return;

    const detailRes = http.get(`${BASE_URL}/api/tags/${tagId}`);
    check(detailRes, { 'Admin GET /api/tags/:id -> 200': (r) => r.status === 200 });

    const bienId = randomItem(data.bienIds);
    if (bienId) {
      const linkRes = http.post(
        `${BASE_URL}/api/biens/${bienId}/tags`,
        JSON.stringify({ tag_id: tagId }),
        { headers }
      );
      check(linkRes, { 'Admin associe nouveau tag -> 201': (r) => r.status === 201 });
    }

    const delRes = http.del(`${BASE_URL}/api/tags/${tagId}`, null, { headers });
    check(delRes, { 'Admin DELETE /api/tags/:id -> 200': (r) => r.status === 200 });
  });
  sleep(1);
}

// ============================================================================
// SCÉNARIO 9 : Connexions multi-profils (alternance admin & conseiller agence)
// ============================================================================
export function scenarioMultiAuth() {
  const isAgence = __VU % 2 === 0;
  const email = isAgence
    ? __ENV.AGENCE_EMAIL || 'agence@amiva.fr'
    : __ENV.ADMIN_EMAIL || 'admin@amiva.fr';
  const password = isAgence
    ? __ENV.AGENCE_PASSWORD || 'agence123'
    : __ENV.ADMIN_PASSWORD || 'admin123';

  const loginRes = loginUser(email, password);
  const ok = check(loginRes, {
    [`Login ${isAgence ? 'agence' : 'admin'} -> 200`]: (r) => r.status === 200,
    'JWT retourné': (r) => Boolean(r.json('token')),
  });

  if (ok) {
    const meRes = http.get(`${BASE_URL}/api/auth/me`, {
      headers: getAuthHeaders(loginRes.json('token')),
    });
    check(meRes, {
      'GET /api/auth/me -> 200': (r) => r.status === 200,
      'Rôle utilisateur cohérent': (r) =>
        r.json('utilisateur.role') === (isAgence ? 'agence' : 'admin'),
    });
  }
  sleep(1);
}

// ============================================================================
// SCÉNARIO 10 : Contrôles de sécurité et erreurs HTTP attendues
// ============================================================================
export function scenarioSecuriteEtErreurs() {
  const unauthBien = http.post(
    `${BASE_URL}/api/biens`,
    JSON.stringify({ titre: 'Non autorisé' }),
    {
      headers: { 'Content-Type': 'application/json' },
      responseCallback: http.expectedStatuses(401),
    }
  );
  check(unauthBien, { 'POST /api/biens sans JWT -> 401': (r) => r.status === 401 });

  const unauthTag = http.post(
    `${BASE_URL}/api/tags`,
    JSON.stringify({ label: 'Interdit' }),
    {
      headers: { 'Content-Type': 'application/json' },
      responseCallback: http.expectedStatuses(401),
    }
  );
  check(unauthTag, { 'POST /api/tags sans JWT -> 401': (r) => r.status === 401 });

  const badLogin = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify({ email: 'admin@amiva.fr', mot_de_passe: 'mauvais_mdp' }),
    {
      headers: { 'Content-Type': 'application/json' },
      responseCallback: http.expectedStatuses(401),
    }
  );
  check(badLogin, { 'Login mauvais mot de passe -> 401': (r) => r.status === 401 });

  const badId = http.get(`${BASE_URL}/api/biens/abc`, {
    responseCallback: http.expectedStatuses(400),
  });
  check(badId, { 'GET /api/biens/abc -> 400': (r) => r.status === 400 });

  const notFoundApi = http.get(`${BASE_URL}/api/route-inexistante`, {
    responseCallback: http.expectedStatuses(404),
  });
  check(notFoundApi, { 'GET /api/route-inexistante -> 404': (r) => r.status === 404 });

  const notFoundHtml = http.get(`${BASE_URL}/page-qui-nexiste-pas`, {
    responseCallback: http.expectedStatuses(404),
  });
  check(notFoundHtml, { 'GET /page-qui-nexiste-pas -> 404': (r) => r.status === 404 });

  sleep(0.5);
}

// ============================================================================
// SCÉNARIO 11 : Lecteur page d'accueil et biens mis en avant
// ============================================================================
export function scenarioLecteurAccueil() {
  const home = http.get(`${BASE_URL}/`);
  check(home, { 'Accueil HTML -> 200': (r) => r.status === 200 });

  const featured = http.get(`${BASE_URL}/api/biens?mis_en_avant=true`);
  check(featured, { 'Accueil biens mis en avant -> 200': (r) => r.status === 200 });

  const tags = http.get(`${BASE_URL}/api/tags`);
  check(tags, { 'Accueil tags -> 200': (r) => r.status === 200 });

  sleep(1);
}

// ============================================================================
// SCÉNARIO 12 : Consultant Atelier IA (suivi des prestations)
// ============================================================================
export function scenarioConsultantAtelierIA(data) {
  const page = http.get(`${BASE_URL}/atelier-ia`);
  check(page, { 'GET /atelier-ia -> 200': (r) => r.status === 200 });

  const all = http.get(`${BASE_URL}/api/prestations`);
  check(all, { 'Consultant GET /api/prestations -> 200': (r) => r.status === 200 });

  const bienId = randomItem(data.bienIds);
  if (bienId) {
    const pageBien = http.get(`${BASE_URL}/biens/${bienId}/prestations`);
    check(pageBien, { 'Consultant GET /biens/:id/prestations -> 200': (r) => r.status === 200 });

    const apiBien = http.get(`${BASE_URL}/api/prestations?bien_id=${bienId}`);
    check(apiBien, { 'Consultant GET /api/prestations?bien_id -> 200': (r) => r.status === 200 });
  }
  sleep(1);
}

// ============================================================================
// SCÉNARIO 13 : Agent immobilier en édition de fiche bien
// ============================================================================
export function scenarioAgentEditionBien(data) {
  const agenceId = randomItem(data.agenceIds);
  if (!data.agenceToken || !agenceId) return;

  const headers = getAuthHeaders(data.agenceToken);
  const suffix = `${__VU}-${__ITER}-${Date.now()}`;

  const createRes = http.post(
    `${BASE_URL}/api/biens`,
    JSON.stringify({
      titre: `Bien Édition K6 ${suffix}`,
      description: 'Bien créé pour simuler des éditions successives.',
      prix: 420000,
      statut: 'En vente',
      mis_en_avant: false,
      agence_id: agenceId,
    }),
    { headers }
  );
  const created = check(createRes, { 'Édition POST /api/biens -> 201': (r) => r.status === 201 });
  const bienId = created ? createRes.json('id') : null;
  if (!bienId) return;

  const editPage = http.get(`${BASE_URL}/biens/${bienId}/modifier`);
  check(editPage, { 'GET /biens/:id/modifier -> 200': (r) => r.status === 200 });

  for (const statut of ['Sous compromis', 'Vendu']) {
    const putRes = http.put(
      `${BASE_URL}/api/biens/${bienId}`,
      JSON.stringify({
        titre: `Bien Édition K6 ${suffix}`,
        description: `Statut passé à ${statut}.`,
        prix: 415000,
        statut,
        mis_en_avant: false,
        agence_id: agenceId,
      }),
      { headers }
    );
    check(putRes, { [`Édition PUT statut ${statut} -> 200`]: (r) => r.status === 200 });
  }

  const delRes = http.del(`${BASE_URL}/api/biens/${bienId}`, null, { headers });
  check(delRes, { 'Édition DELETE /api/biens/:id -> 200': (r) => r.status === 200 });

  sleep(0.8);
}

// ============================================================================
// SCÉNARIO 14 : Gestionnaire multi-tags sur un bien (relations N-N multiples)
// ============================================================================
export function scenarioGestionnaireMultiTags(data) {
  const agenceId = randomItem(data.agenceIds);
  if (!data.adminToken || !agenceId || data.tagIds.length === 0) return;

  const headers = getAuthHeaders(data.adminToken);
  const suffix = `${__VU}-${__ITER}-${Date.now()}`;

  const createRes = http.post(
    `${BASE_URL}/api/biens`,
    JSON.stringify({
      titre: `Bien MultiTags K6 ${suffix}`,
      description: 'Test association et dissociation multiple de tags.',
      prix: 510000,
      statut: 'En vente',
      mis_en_avant: false,
      agence_id: agenceId,
    }),
    { headers }
  );
  const bienId = createRes.status === 201 ? createRes.json('id') : null;
  if (!bienId) return;

  const tagsCibles = data.tagIds.slice(0, 3);
  for (const tagId of tagsCibles) {
    const addRes = http.post(
      `${BASE_URL}/api/biens/${bienId}/tags`,
      JSON.stringify({ tag_id: tagId }),
      { headers }
    );
    check(addRes, { 'MultiTags POST association -> 201': (r) => r.status === 201 });
  }

  const detailRes = http.get(`${BASE_URL}/api/biens/${bienId}`);
  check(detailRes, {
    'MultiTags GET bien -> 200': (r) => r.status === 200,
    'MultiTags présents sur le bien': (r) => Array.isArray(r.json('tags')) && r.json('tags').length >= 1,
  });

  for (const tagId of tagsCibles) {
    const delTagRes = http.del(`${BASE_URL}/api/biens/${bienId}/tags/${tagId}`, null, { headers });
    check(delTagRes, { 'MultiTags DELETE dissociation -> 200': (r) => r.status === 200 });
  }

  http.del(`${BASE_URL}/api/biens/${bienId}`, null, { headers });
  sleep(1);
}

// ============================================================================
// SCÉNARIO 15 : Client curieux des agences locales
// ============================================================================
export function scenarioCurieuxAgences(data) {
  const page = http.get(`${BASE_URL}/agences`);
  check(page, { 'Curieux GET /agences -> 200': (r) => r.status === 200 });

  const list = http.get(`${BASE_URL}/api/agences`);
  check(list, { 'Curieux GET /api/agences -> 200': (r) => r.status === 200 });

  for (let i = 0; i < 2; i++) {
    const agenceId = randomItem(data.agenceIds);
    if (agenceId) {
      const detail = http.get(`${BASE_URL}/agences/${agenceId}`);
      check(detail, { 'Curieux GET /agences/:id -> 200': (r) => r.status === 200 });

      const biensAgence = http.get(`${BASE_URL}/agences/${agenceId}/biens`);
      check(biensAgence, { 'Curieux GET /agences/:id/biens -> 200': (r) => r.status === 200 });
    }
  }
  sleep(1);
}

// ============================================================================
// SCÉNARIO 16 : Explorateur du schéma pédagogique
// ============================================================================
export function scenarioExplorateurSchema() {
  const schema = http.get(`${BASE_URL}/schema`);
  check(schema, { 'GET /schema -> 200': (r) => r.status === 200 });

  const tagsPage = http.get(`${BASE_URL}/tags`);
  check(tagsPage, { 'Explorateur GET /tags -> 200': (r) => r.status === 200 });

  const tagsApi = http.get(`${BASE_URL}/api/tags`);
  check(tagsApi, { 'Explorateur GET /api/tags -> 200': (r) => r.status === 200 });

  const agencesApi = http.get(`${BASE_URL}/api/agences`);
  check(agencesApi, { 'Explorateur GET /api/agences -> 200': (r) => r.status === 200 });

  sleep(1.5);
}

// ============================================================================
// SCÉNARIO 17 : Commanditaire Pack Relance Visuelle + cascade delete
// ============================================================================
export function scenarioCommanditairePackRelance(data) {
  const agenceId = randomItem(data.agenceIds);
  if (!data.agenceToken || !agenceId) return;

  const headers = getAuthHeaders(data.agenceToken);
  const suffix = `${__VU}-${__ITER}-${Date.now()}`;

  const bienRes = http.post(
    `${BASE_URL}/api/biens`,
    JSON.stringify({
      titre: `Bien Relance IA ${suffix}`,
      description: 'Bien testant la commande multiple de prestations et la suppression cascade.',
      prix: 640000,
      statut: 'En vente',
      mis_en_avant: true,
      agence_id: agenceId,
    }),
    { headers }
  );
  const bienId = bienRes.status === 201 ? bienRes.json('id') : null;
  if (!bienId) return;

  const services = ['Pack relance visuelle', 'Création vidéo IA (100€)'];
  for (const type_service of services) {
    const pRes = http.post(
      `${BASE_URL}/api/prestations`,
      JSON.stringify({ bien_id: bienId, type_service, statut_commande: 'En attente' }),
      { headers }
    );
    check(pRes, { [`Commande ${type_service} -> 201`]: (r) => r.status === 201 });
  }

  const listRes = http.get(`${BASE_URL}/api/prestations?bien_id=${bienId}`);
  check(listRes, {
    'Pack Relance GET prestations du bien -> 200': (r) => r.status === 200,
    '2 prestations associées': (r) => Array.isArray(r.json()) && r.json().length === 2,
  });

  // La suppression du bien supprime ses prestations en cascade
  const delRes = http.del(`${BASE_URL}/api/biens/${bienId}`, null, { headers });
  check(delRes, { 'Suppression cascade bien -> 200': (r) => r.status === 200 });

  sleep(1);
}

// ============================================================================
// SCÉNARIO 18 : Testeur de validations métier (400 / 404 attendus)
// ============================================================================
export function scenarioValidationsMetier(data) {
  if (!data.adminToken) return;
  const headers = getAuthHeaders(data.adminToken);
  const opts400 = { headers, responseCallback: http.expectedStatuses(400) };
  const opts404 = { responseCallback: http.expectedStatuses(404) };

  const badAgence = http.post(`${BASE_URL}/api/agences`, JSON.stringify({ nom: 'Incomplète' }), opts400);
  check(badAgence, { 'Validation agence incomplète -> 400': (r) => r.status === 400 });

  const badPrix = http.post(
    `${BASE_URL}/api/biens`,
    JSON.stringify({ titre: 'Test', description: 'Test', prix: -100, agence_id: 1 }),
    opts400
  );
  check(badPrix, { 'Validation prix négatif -> 400': (r) => r.status === 400 });

  const badService = http.post(
    `${BASE_URL}/api/prestations`,
    JSON.stringify({ bien_id: 1, type_service: 'Service Inexistant' }),
    opts400
  );
  check(badService, { 'Validation service inconnu -> 400': (r) => r.status === 400 });

  const badTag = http.post(`${BASE_URL}/api/tags`, JSON.stringify({ label: '   ' }), opts400);
  check(badTag, { 'Validation tag vide -> 400': (r) => r.status === 400 });

  const notFoundAgence = http.get(`${BASE_URL}/api/agences/999999`, opts404);
  check(notFoundAgence, { 'GET agence 999999 -> 404': (r) => r.status === 404 });

  const notFoundTag = http.get(`${BASE_URL}/api/tags/999999`, opts404);
  check(notFoundTag, { 'GET tag 999999 -> 404': (r) => r.status === 404 });

  sleep(0.5);
}

// ============================================================================
// SCÉNARIO 19 : Rafale de requêtes API (stress court via http.batch)
// ============================================================================
export function scenarioRafaleStressApi() {
  const responses = http.batch([
    ['GET', `${BASE_URL}/api/biens`],
    ['GET', `${BASE_URL}/api/agences`],
  ]);
  check(responses[0], { 'Rafale GET /api/biens -> 200': (r) => r.status === 200 });
  check(responses[1], { 'Rafale GET /api/agences -> 200': (r) => r.status === 200 });
}

// ============================================================================
// SCÉNARIO 20 : Visiteur mobile (chargement parallèle léger)
// ============================================================================
export function scenarioVisiteurMobile(data) {
  const responses = http.batch([
    ['GET', `${BASE_URL}/`],
    ['GET', `${BASE_URL}/css/style.css`],
    ['GET', `${BASE_URL}/api/biens?mis_en_avant=true`],
  ]);

  check(responses[0], { 'Mobile GET / -> 200': (r) => r.status === 200 });
  check(responses[1], { 'Mobile GET CSS -> 200': (r) => r.status === 200 });
  check(responses[2], { 'Mobile GET featured -> 200': (r) => r.status === 200 });

  const bienId = randomItem(data.bienIds);
  if (bienId) {
    const detail = http.get(`${BASE_URL}/api/biens/${bienId}`);
    check(detail, { 'Mobile GET /api/biens/:id -> 200': (r) => r.status === 200 });
  }
  sleep(0.8);
}
