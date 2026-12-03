import { test, expect } from '@playwright/test';
import { loginAsAdmin, getAdminToken } from './helpers.js';

test.describe('10. Robustesse, Cas limites & Gestion des erreurs (N4)', () => {
  test('pages 404 et identifiants inexistants ou non numériques', async ({
    page,
  }) => {
    const res404 = await page.goto('/page-qui-nexiste-pas');
    expect(res404?.status()).toBe(404);
    await expect(page.locator('header.navbar')).toBeVisible();
    await expect(page.locator('main')).toContainText('404');

    await page.goto('/agences/999999');
    await expect(page.locator('#contenu-agence .alert-erreur')).toBeVisible();

    await page.goto('/biens/999999');
    await expect(page.locator('#contenu-bien .alert-erreur')).toBeVisible();

    await page.goto('/tags/999999');
    await expect(page.locator('#contenu-tag .alert-erreur')).toBeVisible();

    await page.goto('/biens/abc');
    await expect(page.locator('#contenu-bien .alert-erreur')).toBeVisible();
  });

  test('rejet des saisies invalides API et échappement XSS à l’affichage', async ({
    page,
    request,
  }) => {
    await loginAsAdmin(page);
    const token = await getAdminToken(request);

    // Rejet côté API d'une agence vide ou d'un bien avec prix négatif
    const resAgenceVide = await request.post('/api/agences', {
      headers: { Authorization: `Bearer ${token}` },
      data: { nom: '', email: '', telephone: '', ville: '' },
    });
    expect(resAgenceVide.status()).toBe(400);

    const agences = await request.get('/api/agences').then((r) => r.json());
    const resPrixNegatif = await request.post('/api/biens', {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        titre: 'Bien invalide',
        description: 'Test',
        prix: -500,
        agence_id: agences[0].id,
      },
    });
    expect(resPrixNegatif.status()).toBe(400);

    // Test XSS & caractères spéciaux (aucune alerte JS exécutée)
    let dialogTriggered = false;
    page.on('dialog', () => {
      dialogTriggered = true;
    });

    const xssNom = `Agence "L'Or" <script>alert(1)</script> 🏡`;
    const createdAg = await request
      .post('/api/agences', {
        headers: { Authorization: `Bearer ${token}` },
        data: {
          nom: xssNom,
          email: 'xss@test.fr',
          telephone: '04 78 00 00 00',
          ville: 'Lyon',
        },
      })
      .then((r) => r.json());

    try {
      await page.goto(`/agences/${createdAg.id}`);
      await expect(page.locator('h1')).toContainText(xssNom);
      expect(dialogTriggered).toBe(false);

      // Navigation Précédent / Suivant sans erreur
      await page.goto('/agences');
      await page.goBack();
      await expect(page).toHaveURL(`/agences/${createdAg.id}`);
      await page.goForward();
      await expect(page).toHaveURL('/agences');
    } finally {
      await request.delete(`/api/agences/${createdAg.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
    }
  });
});
