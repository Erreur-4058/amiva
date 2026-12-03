import { test, expect } from '@playwright/test';
import { loginAsAdmin } from './helpers.js';

test.describe('5. Gestion complète des Biens — Entité B (F6 à F10, F11)', () => {
  test('cycle complet CRUD Bien, changement d’agence propriétaire et suppression', async ({
    page,
  }) => {
    await loginAsAdmin(page);

    // 1. Création d'un bien
    await page.goto('/biens');
    await page.click('a[href="/biens/nouveau"]');
    await expect(page).toHaveURL('/biens/nouveau');

    const titreInitial = `Bien Test E2E ${Date.now()}`;
    await page.fill('#titre', titreInitial);
    await page.fill('#description', 'Description complète de test E2E.');
    await page.fill('#prix', '420000');
    await page.selectOption('#statut', 'En vente');

    await expect(page.locator('#agence_id option').first()).toBeAttached();
    const optionsAgences = await page
      .locator('#agence_id option')
      .evaluateAll((opts) => opts.map((o) => ({ value: o.value, text: o.textContent })));
    expect(optionsAgences.length).toBeGreaterThanOrEqual(2);

    const agence1 = optionsAgences[0];
    const agence2 = optionsAgences[1];

    await page.selectOption('#agence_id', agence1.value);
    await page.click('#btn-submit');

    await expect(page).toHaveURL(/\/biens\/\d+/);
    const bienUrl = page.url();
    await expect(page.locator('h1')).toContainText(titreInitial);
    await expect(page.locator('#contenu-bien')).toContainText('420');

    // 2. Modification du bien et changement d'agence propriétaire (Agence 1 -> Agence 2)
    await page.click('a[href$="/modifier"]');
    await expect(page.locator('#titre')).toHaveValue(titreInitial);
    const titreModifie = `${titreInitial} Modifié`;
    await page.fill('#titre', titreModifie);
    await page.fill('#description', 'Description mise à jour.');
    await page.fill('#prix', '465000');
    await page.selectOption('#statut', 'Sous compromis');
    await page.selectOption('#agence_id', agence2.value);
    await page.click('#btn-submit');

    await expect(page).toHaveURL(bienUrl);
    await expect(page.locator('h1')).toContainText(titreModifie);

    // Vérifier que le bien a disparu de Agence 1 et apparaît dans Agence 2
    await page.goto(`/agences/${agence1.value}`);
    await expect(page.locator('#contenu-agence')).not.toContainText(titreModifie);

    await page.goto(`/agences/${agence2.value}`);
    await expect(page.locator('#contenu-agence')).toContainText(titreModifie);

    // 3. Suppression du bien de test
    await page.goto(bienUrl);
    page.once('dialog', (dialog) => dialog.accept());
    await page.click('#btn-supprimer');
    await expect(page).toHaveURL('/biens');
    await expect(page.locator('#liste-biens')).not.toContainText(titreModifie);
  });
});
