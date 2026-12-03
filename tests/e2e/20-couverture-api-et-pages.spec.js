import { test, expect } from '@playwright/test';

test.describe('20. Couverture exhaustive API & sous-pages (Agences 1-25, Biens 1-56, Tags 1-18)', () => {
  for (let id = 1; id <= 25; id++) {
    test(`API GET /api/agences/${id} retourne les données et biens triés`, async ({
      request,
    }) => {
      const res = await request.get(`/api/agences/${id}`);
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.id).toBe(id);
      expect(typeof body.nom).toBe('string');
      expect(typeof body.email).toBe('string');
      expect(typeof body.telephone).toBe('string');
      expect(typeof body.ville).toBe('string');
      expect(Array.isArray(body.biens)).toBe(true);
      const titres = body.biens.map((b) => b.titre);
      expect(titres).toEqual([...titres].sort((a, b) => a.localeCompare(b, 'fr')));
    });

    test(`Page /agences/${id}/biens répond en 200 avec navbar`, async ({
      page,
    }) => {
      const res = await page.goto(`/agences/${id}/biens`);
      expect(res?.status()).toBe(200);
      await expect(page.locator('header.navbar')).toBeVisible();
      await expect(page.locator('#contenu h1')).toBeVisible();
    });

    test(`Formulaire /agences/${id}/modifier pré-rempli`, async ({ page }) => {
      const res = await page.goto(`/agences/${id}/modifier`);
      expect(res?.status()).toBe(200);
      await expect(page.locator('#nom')).not.toHaveValue('');
      await expect(page.locator('#email')).not.toHaveValue('');
      await expect(page.locator('#telephone')).not.toHaveValue('');
      await expect(page.locator('#ville')).not.toHaveValue('');
    });
  }

  for (let id = 1; id <= 56; id++) {
    test(`API GET /api/biens/${id} retourne agence, prestations et tags triés`, async ({
      request,
    }) => {
      const res = await request.get(`/api/biens/${id}`);
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.id).toBe(id);
      expect(typeof body.titre).toBe('string');
      expect(typeof body.description).toBe('string');
      expect(typeof body.prix).toBe('number');
      expect(body.agence).toBeTruthy();
      expect(Array.isArray(body.prestations)).toBe(true);
      expect(Array.isArray(body.tags)).toBe(true);
      const labels = body.tags.map((t) => t.label);
      expect(labels).toEqual([...labels].sort((a, b) => a.localeCompare(b, 'fr')));
    });

    test(`Formulaire /biens/${id}/modifier pré-rempli`, async ({ page }) => {
      const res = await page.goto(`/biens/${id}/modifier`);
      expect(res?.status()).toBe(200);
      await expect(page.locator('#titre')).not.toHaveValue('');
      await expect(page.locator('#description')).not.toHaveValue('');
      await expect(page.locator('#prix')).not.toHaveValue('');
    });

    test(`Page /biens/${id}/prestations répond en 200 avec navbar`, async ({
      page,
    }) => {
      const res = await page.goto(`/biens/${id}/prestations`);
      expect(res?.status()).toBe(200);
      await expect(page.locator('header.navbar')).toBeVisible();
      await expect(page.locator('#entete-bien h1')).toBeVisible();
    });
  }

  for (let id = 1; id <= 18; id++) {
    test(`API GET /api/tags/${id} retourne le tag et ses biens triés`, async ({
      request,
    }) => {
      const res = await request.get(`/api/tags/${id}`);
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.id).toBe(id);
      expect(typeof body.label).toBe('string');
      expect(Array.isArray(body.biens)).toBe(true);
      const titres = body.biens.map((b) => b.titre);
      expect(titres).toEqual([...titres].sort((a, b) => a.localeCompare(b, 'fr')));
    });
  }
});
