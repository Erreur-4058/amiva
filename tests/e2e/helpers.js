import { expect } from '@playwright/test';

/**
 * Connecte l'utilisateur admin via /connexion et attend la redirection vers /.
 */
export async function loginAsAdmin(page) {
  await page.goto('/connexion');
  await page.click('#fill-admin');
  await page.click('button[type="submit"]');
  await page.waitForURL('/');
  await expect(page.locator('.user-pill')).toBeVisible();
}

/**
 * Vérifie que la liste de chaînes est triée par ordre alphabétique français.
 */
export function expectSortedFr(items) {
  const sorted = [...items].sort((a, b) => a.localeCompare(b, 'fr'));
  expect(items).toEqual(sorted);
}

/**
 * Récupère un jeton JWT directement via l'API pour les opérations de nettoyage.
 */
export async function getAdminToken(request) {
  const res = await request.post('/api/auth/login', {
    data: { email: 'admin@amiva.fr', mot_de_passe: 'admin123' },
  });
  const body = await res.json();
  return body.token;
}
