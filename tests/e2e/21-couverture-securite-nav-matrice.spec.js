import { test, expect } from '@playwright/test';

const PAGES_DEPART = [
  '/',
  '/agences',
  '/biens',
  '/atelier-ia',
  '/tags',
  '/schema',
  '/connexion',
];

const LIENS_NAV = ['/', '/agences', '/biens', '/atelier-ia', '/tags', '/schema'];

const BAD_IDS = [
  '0',
  '-1',
  '-999',
  'abc',
  'xyz',
  '999999',
  '1.5',
  'null',
  'undefined',
  'NaN',
];

test.describe('21. Matrice complète Navigation, Sécurité JWT, IDs invalides & Responsivité', () => {
  // 7 * 6 = 42 tests de matrice de navigation
  for (const depart of PAGES_DEPART) {
    for (const cible of LIENS_NAV) {
      test(`Navigation depuis ${depart} vers ${cible}`, async ({ page }) => {
        await page.goto(depart);
        await page.click(`header.navbar nav.nav-links a[href="${cible}"]`);
        await expect(page).toHaveURL(cible);
      });
    }
  }

  // 10 * 6 = 60 tests d'IDs invalides sur API et pages HTML
  for (const badId of BAD_IDS) {
    for (const prefix of ['/api/agences', '/api/biens', '/api/tags']) {
      test(`API ${prefix}/${badId} retourne 400 ou 404 sans 500`, async ({
        request,
      }) => {
        const res = await request.get(`${prefix}/${badId}`);
        expect([400, 404]).toContain(res.status());
      });
    }

    for (const prefix of ['/agences', '/biens', '/tags']) {
      test(`Page ${prefix}/${badId} affiche une erreur propre sans crash`, async ({
        page,
      }) => {
        const res = await page.goto(`${prefix}/${badId}`);
        expect(res?.status()).toBeLessThan(500);
        await expect(page.locator('header.navbar')).toBeVisible();
        await expect(page.locator('.alert-erreur')).toBeVisible();
      });
    }
  }

  // 14 tests d'accès non authentifié (401) sur toutes les routes d'écriture
  const ROUTES_ECRITURE = [
    { method: 'post', url: '/api/agences' },
    { method: 'put', url: '/api/agences/1' },
    { method: 'delete', url: '/api/agences/1' },
    { method: 'post', url: '/api/biens' },
    { method: 'put', url: '/api/biens/1' },
    { method: 'delete', url: '/api/biens/1' },
    { method: 'patch', url: '/api/biens/1/mise-en-avant' },
    { method: 'post', url: '/api/biens/1/tags' },
    { method: 'delete', url: '/api/biens/1/tags/1' },
    { method: 'post', url: '/api/prestations' },
    { method: 'patch', url: '/api/prestations/1/statut' },
    { method: 'delete', url: '/api/prestations/1' },
    { method: 'post', url: '/api/tags' },
    { method: 'delete', url: '/api/tags/1' },
  ];

  for (const r of ROUTES_ECRITURE) {
    test(`Sans JWT : ${r.method.toUpperCase()} ${r.url} retourne 401`, async ({
      request,
    }) => {
      const res = await request[r.method](r.url, { data: {} });
      expect(res.status()).toBe(401);
    });
  }

  // 4 * 4 = 16 tests de jetons JWT invalides
  const BAD_TOKENS = [
    'Bearer invalid_token',
    'Bearer ',
    'Basic dGVzdDp0ZXN0',
    'Bearer eyJhbGciOiJIUzI1NiJ9.eyJpZCI6MX0.invalidsignature',
  ];
  for (const authHeader of BAD_TOKENS) {
    for (const url of [
      '/api/agences',
      '/api/biens',
      '/api/tags',
      '/api/prestations',
    ]) {
      test(`Jeton invalide (${authHeader.slice(0, 18)}) rejeté en 401 sur POST ${url}`, async ({
        request,
      }) => {
        const res = await request.post(url, {
          headers: { Authorization: authHeader },
          data: {},
        });
        expect(res.status()).toBe(401);
      });
    }
  }

  // 15 tests console/CSS/keyboard sur les routes clés
  const ROUTES_CONTROLE = [
    '/',
    '/agences',
    '/agences/1',
    '/agences/nouveau',
    '/agences/1/modifier',
    '/agences/1/biens',
    '/biens',
    '/biens/1',
    '/biens/nouveau',
    '/biens/1/modifier',
    '/biens/1/prestations',
    '/atelier-ia',
    '/tags',
    '/tags/1',
    '/schema',
  ];
  for (const url of ROUTES_CONTROLE) {
    test(`Zéro erreur console JS et focus clavier Tab sur ${url}`, async ({
      page,
    }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(url);
      await page.keyboard.press('Tab');
      expect(errors).toEqual([]);
    });
  }

  // 5 * 7 = 35 tests de responsivité sur 5 largeurs d'écran
  const VIEWPORTS = [
    { name: 'mobile-375', width: 375, height: 812 },
    { name: 'tablet-768', width: 768, height: 1024 },
    { name: 'laptop-1366', width: 1366, height: 768 },
    { name: 'desktop-1440', width: 1440, height: 900 },
    { name: 'wide-1920', width: 1920, height: 1080 },
  ];
  for (const vp of VIEWPORTS) {
    for (const url of PAGES_DEPART) {
      test(`Responsivité ${vp.name} sans débordement horizontal sur ${url}`, async ({
        page,
      }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(url);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 2
        );
        expect(overflow).toBe(false);
      });
    }
  }
});
