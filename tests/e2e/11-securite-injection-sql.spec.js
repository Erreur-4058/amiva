import { test, expect } from '@playwright/test';
import { getAdminToken } from './helpers.js';

/**
 * 10 chaînes de test d'injection SQL (< 30 caractères pour respecter tous les VARCHAR).
 * Vérifie que Drizzle ORM (requêtes paramétrées) traite chaque saisie comme du texte
 * littéral sans jamais exécuter de SQL ni provoquer d'erreur 500.
 */
const SQLI_PAYLOADS = [
  "' OR '1'='1",
  "' OR 1=1 --",
  "'; DROP TABLE biens;--",
  '" OR "1"="1',
  "admin'--",
  "' UNION SELECT 1,2--",
  "1' AND '1'='2",
  "') OR ('1'='1",
  "\\'; SELECT 1;--",
  '1; SELECT SLEEP(1)--',
];

test.describe('11. Sécurité — Résistance aux injections SQL (10 cas par champ texte)', () => {
  test('Connexion : 10 tentatives sur email et mot_de_passe refusées (401, jamais 500)', async ({
    request,
  }) => {
    for (const payload of SQLI_PAYLOADS) {
      const resEmail = await request.post('/api/auth/login', {
        data: { email: payload, mot_de_passe: 'quelconque' },
      });
      expect(resEmail.status()).toBe(401);

      const resPass = await request.post('/api/auth/login', {
        data: { email: 'admin@amiva.fr', mot_de_passe: payload },
      });
      expect(resPass.status()).toBe(401);
    }
  });

  test('Agences : 10 tentatives par champ texte (nom, email, telephone, ville)', async ({
    page,
    request,
  }) => {
    const token = await getAdminToken(request);

    for (let i = 0; i < SQLI_PAYLOADS.length; i++) {
      const p = SQLI_PAYLOADS[i];
      const suffix = `[${i}]`;
      const res = await request.post('/api/agences', {
        headers: { Authorization: `Bearer ${token}` },
        data: {
          nom: `${p} ${suffix}`,
          email: `${p}@test.fr`,
          telephone: p,
          ville: p,
        },
      });
      expect(res.status()).toBe(201);
      const agence = await res.json();

      try {
        await page.goto(`/agences/${agence.id}`);
        await expect(page.locator('h1')).toContainText(`${p} ${suffix}`);
      } finally {
        await request.delete(`/api/agences/${agence.id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
      }
    }
  });

  test('Biens : 10 tentatives par champ texte (titre, description)', async ({
    page,
    request,
  }) => {
    const token = await getAdminToken(request);
    const agence = await request
      .post('/api/agences', {
        headers: { Authorization: `Bearer ${token}` },
        data: {
          nom: `Agence SQLi ${Date.now()}`,
          email: 'sqli@test.fr',
          telephone: '04 78 00 00 10',
          ville: 'Lyon',
        },
      })
      .then((r) => r.json());

    try {
      for (let i = 0; i < SQLI_PAYLOADS.length; i++) {
        const p = SQLI_PAYLOADS[i];
        const res = await request.post('/api/biens', {
          headers: { Authorization: `Bearer ${token}` },
          data: {
            titre: `${p} #${i}`,
            description: `Desc ${p}`,
            prix: 200000,
            statut: 'En vente',
            mis_en_avant: false,
            agence_id: agence.id,
          },
        });
        expect(res.status()).toBe(201);
        const bien = await res.json();

        await page.goto(`/biens/${bien.id}`);
        await expect(page.locator('h1')).toContainText(`${p} #${i}`);
        await expect(page.locator('#contenu-bien')).toContainText(`Desc ${p}`);

        await request.delete(`/api/biens/${bien.id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
      }
    } finally {
      await request.delete(`/api/agences/${agence.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
    }
  });

  test('Tags : 10 tentatives sur le champ texte label', async ({
    page,
    request,
  }) => {
    const token = await getAdminToken(request);

    for (let i = 0; i < SQLI_PAYLOADS.length; i++) {
      const label = `${SQLI_PAYLOADS[i]}_${Date.now()}_${i}`;
      const res = await request.post('/api/tags', {
        headers: { Authorization: `Bearer ${token}` },
        data: { label },
      });
      expect(res.status()).toBe(201);
      const tag = await res.json();

      try {
        await page.goto(`/tags/${tag.id}`);
        await expect(page.locator('h1')).toContainText(label);
      } finally {
        await request.delete(`/api/tags/${tag.id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
      }
    }

    // Vérifier que les tables seedées sont toujours intactes
    const biens = await request.get('/api/biens').then((r) => r.json());
    expect(biens.length).toBeGreaterThanOrEqual(5);
  });
});
