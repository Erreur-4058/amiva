import { test, expect } from '@playwright/test';

test.describe('13. Authentification, Rôles, Permissions API & Sécurité des sessions', () => {
  test('connexion avec le 2e compte (agence@amiva.fr), espaces autour de l’email et masquage mot de passe', async ({
    page,
  }) => {
    await page.goto('/connexion');
    await expect(page.locator('#mot_de_passe')).toHaveAttribute(
      'type',
      'password'
    );

    // Remplissage rapide du 2e compte + espaces autour de l'email
    await page.click('#fill-agence');
    const emailVal = await page.inputValue('#email');
    await page.fill('#email', `  ${emailVal}  `);
    await page.click('button[type="submit"]');

    await page.waitForURL('/');
    await expect(page.locator('.user-pill')).toContainText('Julien Moreau');

    // Persistance de session sur plusieurs pages
    for (const url of ['/agences', '/biens', '/atelier-ia', '/tags']) {
      await page.goto(url);
      await expect(page.locator('.user-pill')).toContainText('Julien Moreau');
    }

    // Déconnexion
    await page.click('#btn-logout');
    await expect(page).toHaveURL('/login');
    await expect(page.locator('.nav-auth a[href="/login"]')).toBeVisible();
  });

  test('les routes d’écriture API refusent les requêtes non authentifiées (401) et aucun hash bcrypt n’est exposé', async ({
    request,
  }) => {
    const endpointsProteges = [
      { method: 'post', url: '/api/agences', data: { nom: 'Test' } },
      { method: 'post', url: '/api/biens', data: { titre: 'Test' } },
      { method: 'post', url: '/api/tags', data: { label: 'Test' } },
      { method: 'post', url: '/api/prestations', data: { bien_id: 1 } },
      { method: 'patch', url: '/api/biens/1/mise-en-avant', data: {} },
      { method: 'delete', url: '/api/agences/999999' },
    ];

    for (const ep of endpointsProteges) {
      const res = await request[ep.method](ep.url, { data: ep.data });
      expect(res.status()).toBe(401);
    }

    // Vérifier qu'aucun hash bcrypt n'apparaît dans les réponses publiques
    const agencesText = await request.get('/api/agences').then((r) => r.text());
    const biensText = await request.get('/api/biens').then((r) => r.text());
    expect(agencesText).not.toMatch(/\$2[ab]\$/);
    expect(biensText).not.toMatch(/\$2[ab]\$/);
  });
});
