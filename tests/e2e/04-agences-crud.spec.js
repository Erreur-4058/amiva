import { test, expect } from '@playwright/test';
import { loginAsAdmin, getAdminToken } from './helpers.js';

test.describe('4. Gestion complète des Agences — Entité A (F1 à F5, F11)', () => {
  test('cycle complet CRUD Agence et relation 1-N avec les biens', async ({
    page,
    request,
  }) => {
    await loginAsAdmin(page);

    // 1. Création d'une agence
    await page.goto('/agences');
    await page.click('a[href="/agences/nouveau"]');
    await expect(page).toHaveURL('/agences/nouveau');

    const nomInitial = `Test Agence ${Date.now()}`;
    await page.fill('#nom', nomInitial);
    await page.fill('#email', 'contact@test-agence.fr');
    await page.fill('#telephone', '04 78 10 20 30');
    await page.fill('#ville', 'Lyon 3e');
    await page.click('#btn-submit');

    await expect(page).toHaveURL(/\/agences\/\d+/);
    const agenceUrl = page.url();
    await expect(page.locator('h1')).toContainText(nomInitial);
    await expect(page.locator('#contenu-agence')).toContainText(
      'Aucun bien rattaché à cette agence.'
    );

    // 2. Modification simultanée de tous les champs
    await page.click('a[href$="/modifier"]');
    const nomModifie = `${nomInitial} Modifiée`;
    await page.fill('#nom', nomModifie);
    await page.fill('#email', 'maj@test-agence.fr');
    await page.fill('#telephone', '04 78 99 88 77');
    await page.fill('#ville', 'Villeurbanne');
    await page.click('#btn-submit');

    await expect(page).toHaveURL(agenceUrl);
    await page.reload();
    await expect(page.locator('h1')).toContainText(nomModifie);
    await expect(page.locator('.page-subtitle')).toContainText('Villeurbanne');
    await expect(page.locator('.page-subtitle')).toContainText('maj@test-agence.fr');

    // 3. Suppression de l'agence sans bien
    page.once('dialog', (dialog) => dialog.accept());
    await page.click('#btn-supprimer');
    await expect(page).toHaveURL('/agences');
    await expect(page.locator('#liste-agences')).not.toContainText(nomModifie);

    // 4. Suppression d'une agence qui possède encore des biens (cascade propre, pas de crash)
    const token = await getAdminToken(request);
    const agRes = await request.post('/api/agences', {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        nom: 'Agence Cascade Test',
        email: 'cascade@test.fr',
        telephone: '04 78 00 00 01',
        ville: 'Lyon 1er',
      },
    });
    const ag = await agRes.json();

    await request.post('/api/biens', {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        titre: 'Bien Enfant Cascade',
        description: 'Bien de test pour cascade',
        prix: 250000,
        statut: 'En vente',
        mis_en_avant: false,
        agence_id: ag.id,
      },
    });

    await page.goto(`/agences/${ag.id}`);
    await expect(page.locator('#contenu-agence')).toContainText('Bien Enfant Cascade');
    page.once('dialog', (dialog) => dialog.accept());
    await page.click('#btn-supprimer');
    await expect(page).toHaveURL('/agences');
  });
});
