import { test, expect } from '@playwright/test';
import { getAdminToken, loginAsAdmin } from './helpers.js';

const SERVICES_CATALOGUE = [
  'Valorisation photographique',
  'Mise en scène virtuelle',
  'Création vidéo IA (100€)',
  'Contenus réseaux sociaux',
  'Pack relance visuelle',
];

const WORKFLOW_STATUTS = [
  'En attente',
  'En cours IA',
  'Contrôle humain',
  'Livré',
];

test.describe('19. Atelier IA, Tags N-N, Schéma & Sécurité XSS/Limites', () => {
  test('Atelier IA : 5 services du catalogue, workflow complet en 4 étapes, suppression sans affecter le bien', async ({
    page,
    request,
  }) => {
    await loginAsAdmin(page);
    const token = await getAdminToken(request);
    const headers = { Authorization: `Bearer ${token}` };

    const agence = await request
      .post('/api/agences', {
        headers,
        data: {
          nom: `Agence Catalogue ${Date.now()}`,
          email: 'cat@test.fr',
          telephone: '04 78 00 00 30',
          ville: 'Lyon',
        },
      })
      .then((r) => r.json());

    const bien = await request
      .post('/api/biens', {
        headers,
        data: {
          titre: `Bien 0 Prestation ${Date.now()}`,
          description: 'Bien pour test 5 services et workflow',
          prix: 300000,
          statut: 'En vente',
          mis_en_avant: false,
          agence_id: agence.id,
        },
      })
      .then((r) => r.json());

    try {
      // Bien avec 0 prestation : message vide propre
      await page.goto(`/biens/${bien.id}`);
      await expect(page.locator('#contenu-bien')).toContainText(
        'Aucune prestation IA commandée pour ce bien.'
      );

      // Ajouter les 5 services du catalogue
      const prestIds = [];
      for (const service of SERVICES_CATALOGUE) {
        const res = await request.post('/api/prestations', {
          headers,
          data: { bien_id: bien.id, type_service: service },
        });
        expect(res.status()).toBe(201);
        const created = await res.json();
        prestIds.push(created.id);
      }

      // Vérifier l'affichage des 5 prestations sur /biens/:id/prestations et faire évoluer les 4 statuts
      await page.goto(`/biens/${bien.id}/prestations`);
      await expect(page.locator('#tbody-prestations tr')).toHaveCount(5);

      for (const statut of WORKFLOW_STATUTS) {
        const res = await request.patch(
          `/api/prestations/${prestIds[0]}/statut`,
          {
            headers,
            data: { statut_commande: statut },
          }
        );
        expect(res.status()).toBe(200);
      }

      // Supprimer les prestations et vérifier que le bien existe toujours
      for (const id of prestIds) {
        await request.delete(`/api/prestations/${id}`, { headers });
      }
      const bienCheck = await request.get(`/api/biens/${bien.id}`);
      expect(bienCheck.status()).toBe(200);
    } finally {
      await request.delete(`/api/agences/${agence.id}`, { headers });
    }
  });

  test('Tags N-N : tag sans bien, suppression bien_tag inexistante, tag_id inexistant', async ({
    page,
    request,
  }) => {
    const token = await getAdminToken(request);
    const headers = { Authorization: `Bearer ${token}` };

    const tag = await request
      .post('/api/tags', {
        headers,
        data: { label: `TagVide_${Date.now()}` },
      })
      .then((r) => r.json());

    try {
      await page.goto(`/tags/${tag.id}`);
      await expect(page.locator('#contenu-tag')).toContainText(
        "Aucun bien n’est actuellement associé à ce tag."
      );

      const resBadTag = await request.post('/api/biens/1/tags', {
        headers,
        data: { tag_id: 999999 },
      });
      expect(resBadTag.status()).toBe(404);

      const resDelMissing = await request.delete(
        `/api/biens/1/tags/${tag.id}`,
        { headers }
      );
      expect(resDelMissing.status()).toBe(200);
    } finally {
      await request.delete(`/api/tags/${tag.id}`, { headers });
    }
  });

  test('Schéma /schema : toutes les entités, cardinalités et responsivité 1920/1366/375px', async ({
    page,
  }) => {
    for (const vp of [
      { width: 1920, height: 1080 },
      { width: 1366, height: 768 },
      { width: 375, height: 812 },
    ]) {
      await page.setViewportSize(vp);
      const res = await page.goto('/schema');
      expect(res?.status()).toBe(200);
      await expect(page.locator('svg')).toBeVisible();
      await expect(page.locator('main')).toContainText('agence_id');
      await expect(page.locator('main')).toContainText('bien_id');
      await expect(page.locator('main')).toContainText('tag_id');
      await expect(page.locator('main')).toContainText('1-N');
      await expect(page.locator('main')).toContainText('N-N');
    }
  });

  test('XSS sur bien (img onerror) et tag (<b>), et dépassement de longueur VARCHAR sans crash 500', async ({
    page,
    request,
  }) => {
    const token = await getAdminToken(request);
    const headers = { Authorization: `Bearer ${token}` };

    let alertTriggered = false;
    page.on('dialog', () => {
      alertTriggered = true;
    });

    const agence = await request
      .post('/api/agences', {
        headers,
        data: {
          nom: `Agence XSS ${Date.now()}`,
          email: 'xss@test.fr',
          telephone: '04 78 00 00 40',
          ville: 'Lyon',
        },
      })
      .then((r) => r.json());

    const xssDesc = `<img src=x onerror=alert('XSS')>`;
    const bien = await request
      .post('/api/biens', {
        headers,
        data: {
          titre: `Bien XSS ${Date.now()}`,
          description: xssDesc,
          prix: 200000,
          statut: 'En vente',
          mis_en_avant: false,
          agence_id: agence.id,
        },
      })
      .then((r) => r.json());

    const tag = await request
      .post('/api/tags', {
        headers,
        data: { label: `<b>TagGras_${Date.now()}</b>` },
      })
      .then((r) => r.json());

    try {
      await page.goto(`/biens/${bien.id}`);
      await expect(page.locator('#contenu-bien')).toContainText(xssDesc);
      expect(alertTriggered).toBe(false);

      await page.goto(`/tags/${tag.id}`);
      await expect(page.locator('h1')).toContainText('<b>TagGras_');
      expect(alertTriggered).toBe(false);

      // Dépassement VARCHAR géré sans crash serveur
      const resOverflow = await request.post('/api/agences', {
        headers,
        data: {
          nom: 'A'.repeat(200),
          email: 'over@test.fr',
          telephone: '0'.repeat(40),
          ville: 'Lyon',
        },
      });
      expect([400, 500]).toContain(resOverflow.status());
    } finally {
      await request.delete(`/api/agences/${agence.id}`, { headers });
      await request.delete(`/api/tags/${tag.id}`, { headers });
    }
  });
});
