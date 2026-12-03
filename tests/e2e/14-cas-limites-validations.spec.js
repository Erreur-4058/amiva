import { test, expect } from '@playwright/test';
import { getAdminToken } from './helpers.js';

test.describe('14. Cas limites, Validations strictes & Charge concurrente', () => {
  test('validations agences, biens, prestations et tags (espaces, doublons, FK inexistantes)', async ({
    request,
  }) => {
    const token = await getAdminToken(request);
    const headers = { Authorization: `Bearer ${token}` };

    // 1. Agence avec espaces uniquement
    const resAgEspaces = await request.post('/api/agences', {
      headers,
      data: { nom: '   ', email: 'a@a.fr', telephone: '0478', ville: 'Lyon' },
    });
    expect(resAgEspaces.status()).toBe(400);

    // 2. Bien avec titre vide, prix non numérique, prix négatif ou agence_id inexistant
    const resBienTitreVide = await request.post('/api/biens', {
      headers,
      data: {
        titre: '   ',
        description: 'Desc',
        prix: 100000,
        agence_id: 1,
      },
    });
    expect(resBienTitreVide.status()).toBe(400);

    const resBienPrixTexte = await request.post('/api/biens', {
      headers,
      data: {
        titre: 'Test prix texte',
        description: 'Desc',
        prix: 'cent mille',
        agence_id: 1,
      },
    });
    expect(resBienPrixTexte.status()).toBe(400);

    const resBienAgenceInexistante = await request.post('/api/biens', {
      headers,
      data: {
        titre: 'Test agence inexistante',
        description: 'Desc',
        prix: 100000,
        agence_id: 999999,
      },
    });
    expect(resBienAgenceInexistante.status()).toBe(404);

    // 3. Prestation avec bien_id inexistant ou service inconnu
    const resPrestInconnue = await request.post('/api/prestations', {
      headers,
      data: { bien_id: 1, type_service: 'Service Inexistant' },
    });
    expect(resPrestInconnue.status()).toBe(400);

    const resPrestBienInexistant = await request.post('/api/prestations', {
      headers,
      data: {
        bien_id: 999999,
        type_service: 'Valorisation photographique',
      },
    });
    expect(resPrestBienInexistant.status()).toBe(404);

    // 4. Tag vide et doublon sur tag existant (UNIQUE)
    const resTagVide = await request.post('/api/tags', {
      headers,
      data: { label: '   ' },
    });
    expect(resTagVide.status()).toBe(400);

    const resTagDoublon = await request.post('/api/tags', {
      headers,
      data: { label: 'Lumineux' },
    });
    expect(resTagDoublon.status()).toBe(409);

    // 5. Doublon d'association bien_tag (idempotent sans erreur SQL ER_DUP_ENTRY)
    const biens = await request.get('/api/biens').then((r) => r.json());
    const tags = await request.get('/api/tags').then((r) => r.json());
    const resAssoc1 = await request.post(`/api/biens/${biens[0].id}/tags`, {
      headers,
      data: { tag_id: tags[0].id },
    });
    expect([200, 201]).toContain(resAssoc1.status());

    const resAssoc2 = await request.post(`/api/biens/${biens[0].id}/tags`, {
      headers,
      data: { tag_id: tags[0].id },
    });
    expect([200, 201]).toContain(resAssoc2.status());
  });

  test('IDs invalides (0, -1, abc), slash final, query params inattendus et charge concurrente', async ({
    page,
    request,
  }) => {
    for (const badUrl of [
      '/agences/0',
      '/biens/-1',
      '/agences/abc',
      '/tags/abc',
      '/agences/999999/modifier',
      '/biens/999999/modifier',
    ]) {
      const res = await page.goto(badUrl);
      expect(res?.status()).toBeLessThan(500);
      await expect(page.locator('header.navbar')).toBeVisible();
      const bodyText = await page.locator('body').innerText();
      expect(bodyText).not.toContain('Error: ');
    }

    // Slash final et paramètres inattendus
    for (const okUrl of [
      '/agences/',
      '/biens/',
      '/tags/',
      '/biens?foo=bar&test=1',
    ]) {
      const res = await page.goto(okUrl);
      expect(res?.status()).toBe(200);
    }

    // 10 requêtes simultanées sur les routes principales (aucune saturation du pool MySQL)
    const concurrentReqs = Array.from({ length: 10 }, (_, i) => {
      const target =
        i % 3 === 0 ? '/api/biens' : i % 3 === 1 ? '/api/agences' : '/api/prestations';
      return request.get(target);
    });
    const responses = await Promise.all(concurrentReqs);
    for (const r of responses) {
      expect(r.status()).toBe(200);
    }
  });
});
