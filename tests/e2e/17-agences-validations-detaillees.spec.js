import { test, expect } from '@playwright/test';
import { getAdminToken, loginAsAdmin } from './helpers.js';

test.describe('17. Agences — Validations détaillées, tri dynamique et cas spéciaux', () => {
  const champsObligatoires = [
    { nom: '', email: 'a@a.fr', telephone: '0478000000', ville: 'Lyon', label: 'nom vide' },
    { nom: 'Agence Test', email: '', telephone: '0478000000', ville: 'Lyon', label: 'email vide' },
    { nom: 'Agence Test', email: 'a@a.fr', telephone: '', ville: 'Lyon', label: 'telephone vide' },
    { nom: 'Agence Test', email: 'a@a.fr', telephone: '0478000000', ville: '', label: 'ville vide' },
    { nom: '   ', email: 'a@a.fr', telephone: '0478000000', ville: 'Lyon', label: 'espaces seuls' },
    { nom: 'A'.repeat(200), email: 'over@test.fr', telephone: '0'.repeat(40), ville: 'Lyon', label: 'champs trop longs' },
    { nom: 'Agence Test', email: 'a@a.fr', telephone: '0'.repeat(31), ville: 'Lyon', label: 'telephone trop long' },
  ];

  for (const cas of champsObligatoires) {
    test(`rejet création agence si ${cas.label}`, async ({ request }) => {
      const token = await getAdminToken(request);
      const res = await request.post('/api/agences', {
        headers: { Authorization: `Bearer ${token}` },
        data: cas,
      });
      expect(res.status()).toBe(400);
    });
  }

  test('tri alphabétique AAA -> BBB -> ZZZ, édition partielle et suppression 404', async ({
    page,
    request,
  }) => {
    await loginAsAdmin(page);
    const token = await getAdminToken(request);
    const headers = { Authorization: `Bearer ${token}` };

    const agA = await request
      .post('/api/agences', {
        headers,
        data: {
          nom: 'AAA Alpha Lyon Immo',
          email: 'alpha@lyon.fr',
          telephone: '04 78 00 00 01',
          ville: 'Lyon 1er',
        },
      })
      .then((r) => r.json());

    const agZ = await request
      .post('/api/agences', {
        headers,
        data: {
          nom: 'ZZZ Zénith Métropole',
          email: 'zenith@lyon.fr',
          telephone: '04 78 00 00 02',
          ville: 'Vaulx-en-Velin',
        },
      })
      .then((r) => r.json());

    try {
      await page.goto('/agences');
      await expect(page.locator('#liste-agences article.card h2 a').first()).toBeVisible();
      const noms = await page
        .locator('#liste-agences article.card h2 a')
        .allTextContents();
      expect(noms.indexOf('AAA Alpha Lyon Immo')).toBeLessThan(
        noms.indexOf('Brotteaux Conseil')
      );
      expect(noms.indexOf('ZZZ Zénith Métropole')).toBeGreaterThan(
        noms.indexOf('Villeurbanne Transactions')
      );

      // Édition partielle : modifier uniquement le nom en BBB Bêta Lyon Immo
      await page.goto(`/agences/${agA.id}/modifier`);
      await expect(page.locator('#nom')).toHaveValue('AAA Alpha Lyon Immo');
      await page.fill('#nom', 'BBB Bêta Lyon Immo');
      await page.click('#btn-submit');
      await expect(page).toHaveURL(`/agences/${agA.id}`);
      await expect(page.locator('.page-subtitle')).toContainText('alpha@lyon.fr');
      await expect(page.locator('.page-subtitle')).toContainText('04 78 00 00 01');

      // Vérifier la route dédiée /agences/:id/biens
      await page.goto(`/agences/${agA.id}/biens`);
      await expect(page.locator('h1')).toContainText('BBB Bêta Lyon Immo');

      // Suppression puis vérification 404
      await request.delete(`/api/agences/${agA.id}`, { headers });
      await page.goto(`/agences/${agA.id}`);
      await expect(page.locator('#contenu-agence .alert-erreur')).toBeVisible();
    } finally {
      await request.delete(`/api/agences/${agA.id}`, { headers });
      await request.delete(`/api/agences/${agZ.id}`, { headers });
    }
  });
});
