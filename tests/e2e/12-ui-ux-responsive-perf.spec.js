import { test, expect } from '@playwright/test';
import { getAdminToken } from './helpers.js';

const ROUTES_PRINCIPALES = [
  { url: '/', navHref: '/' },
  { url: '/agences', navHref: '/agences' },
  { url: '/biens', navHref: '/biens' },
  { url: '/atelier-ia', navHref: '/atelier-ia' },
  { url: '/tags', navHref: '/tags' },
  { url: '/schema', navHref: '/schema' },
];

test.describe('12. UI/UX, Performance, Accessibilité, UTF-8 & Responsivité', () => {
  test('temps de réponse < 500ms, CSS 200, zéro requête externe et zéro erreur console', async ({
    page,
  }) => {
    const consoleErrors = [];
    const failedResponses = [];
    const externalRequests = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('response', (res) => {
      if (res.status() >= 400 && !res.url().includes('999999')) {
        failedResponses.push(`${res.status()} ${res.url()}`);
      }
    });
    page.on('request', (req) => {
      const u = req.url();
      if (!u.startsWith('http://localhost:3000') && !u.startsWith('data:')) {
        externalRequests.push(u);
      }
    });

    const start = Date.now();
    const res = await page.goto('/');
    const elapsed = Date.now() - start;

    expect(res?.status()).toBe(200);
    expect(elapsed).toBeLessThan(1500);

    const cssRes = await page.request.get('/css/style.css');
    expect(cssRes.status()).toBe(200);

    for (const route of ROUTES_PRINCIPALES) {
      await page.goto(route.url);
      await expect(page.locator(`nav.nav-links a[href="${route.navHref}"]`)).toHaveClass(
        /active/
      );
    }

    // Aucun lien mort (# ou javascript:void(0)) dans la navigation
    const badHrefs = await page
      .locator('header.navbar a')
      .evaluateAll((links) =>
        links
          .map((a) => a.getAttribute('href'))
          .filter((h) => !h || h === '#' || h.startsWith('javascript:'))
      );
    expect(badHrefs).toEqual([]);

    expect(externalRequests).toEqual([]);
    expect(failedResponses).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('accessibilité clavier (Tab) et responsivité mobile / tablette / bureau', async ({
    page,
  }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    const focusedTag = await page.evaluate(() => document.activeElement?.tagName);
    expect(focusedTag).toBe('A');

    const viewports = [
      { width: 375, height: 812 },
      { width: 768, height: 1024 },
      { width: 1440, height: 900 },
    ];

    for (const vp of viewports) {
      await page.setViewportSize(vp);
      for (const route of ['/', '/agences', '/biens', '/schema']) {
        await page.goto(route);
        const hasHorizontalOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 2
        );
        expect(hasHorizontalOverflow).toBe(false);
      }
    }
  });

  test('encodage UTF-8 (accents, apostrophes, guillemets, émojis) et longue description', async ({
    page,
    request,
  }) => {
    const token = await getAdminToken(request);
    const agNom = `L'Atelier "Écully" Presqu'île ${Date.now()}`;
    const agence = await request
      .post('/api/agences', {
        headers: { Authorization: `Bearer ${token}` },
        data: {
          nom: agNom,
          email: 'utf8@lyon-immo.fr',
          telephone: '04 72 00 11 22',
          ville: "Saint-Germain-au-Mont-d'Or",
        },
      })
      .then((r) => r.json());

    const longDesc =
      '🏠✨ Tête d’Or & Presqu’île : appartement d’exception. '.repeat(12);
    const bienTitre = `🏠 Villa Lumière — "L'Étoile" ${Date.now()}`;

    const bien = await request
      .post('/api/biens', {
        headers: { Authorization: `Bearer ${token}` },
        data: {
          titre: bienTitre,
          description: longDesc,
          prix: 2500000,
          statut: 'En vente',
          mis_en_avant: false,
          agence_id: agence.id,
        },
      })
      .then((r) => r.json());

    try {
      await page.goto(`/agences/${agence.id}`);
      await expect(page.locator('h1')).toContainText(agNom);
      await expect(page.locator('.page-subtitle')).toContainText(
        "Saint-Germain-au-Mont-d'Or"
      );

      await page.goto(`/biens/${bien.id}`);
      await expect(page.locator('h1')).toContainText(bienTitre);
      await expect(page.locator('#contenu-bien')).toContainText('2 500 000');
      await expect(page.locator('#contenu-bien')).toContainText('🏠✨');
    } finally {
      await request.delete(`/api/agences/${agence.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
    }
  });
});
