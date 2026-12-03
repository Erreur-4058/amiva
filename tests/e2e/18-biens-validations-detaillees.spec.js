import { test, expect } from '@playwright/test';
import { getAdminToken, loginAsAdmin } from './helpers.js';

test.describe('18. Biens — Validations détaillées, statuts, relations conservées et PRG', () => {
  const casInvalides = [
    { titre: '', description: 'Desc', prix: 100000, agence_id: 1, expected: 400, label: 'titre vide' },
    { titre: 'Titre', description: '', prix: 100000, agence_id: 1, expected: 400, label: 'description vide' },
    { titre: 'Titre', description: 'Desc', prix: -50000, agence_id: 1, expected: 400, label: 'prix négatif' },
    { titre: 'Titre', description: 'Desc', prix: 'abc', agence_id: 1, expected: 400, label: 'prix texte' },
    { titre: 'Titre', description: 'Desc', prix: 100000, agence_id: 999999, expected: 404, label: 'agence_id inexistant' },
  ];

  for (const cas of casInvalides) {
    test(`rejet création bien si ${cas.label}`, async ({ request }) => {
      const token = await getAdminToken(request);
      const res = await request.post('/api/biens', {
        headers: { Authorization: `Bearer ${token}` },
        data: cas,
      });
      expect(res.status()).toBe(cas.expected);
    });
  }

  for (const id of [6, 15, 29, 46]) {
    test(`bien vendu #${id} reste consultable et affiche son statut`, async ({
      page,
    }) => {
      await page.goto(`/biens/${id}`);
      await expect(page.locator('#contenu-bien')).toContainText('Vendu');
    });
  }

  test('édition du titre conserve tags & prestations, transitions de statut et pas de doublon au F5', async ({
    page,
    request,
  }) => {
    await loginAsAdmin(page);
    const token = await getAdminToken(request);
    const headers = { Authorization: `Bearer ${token}` };

    const agence = await request
      .post('/api/agences', {
        headers,
        data: {
          nom: `Agence Bien Detail ${Date.now()}`,
          email: 'bien@test.fr',
          telephone: '04 78 00 00 20',
          ville: 'Lyon',
        },
      })
      .then((r) => r.json());

    const tags = await request.get('/api/tags').then((r) => r.json());
    const bien = await request
      .post('/api/biens', {
        headers,
        data: {
          titre: `Loft "Atelier" de l'Opéra ${Date.now()}`,
          description: 'Description initiale.',
          prix: 420000,
          statut: 'En vente',
          mis_en_avant: false,
          agence_id: agence.id,
          tagIds: [tags[0].id],
        },
      })
      .then((r) => r.json());

    await request.post('/api/prestations', {
      headers,
      data: { bien_id: bien.id, type_service: 'Valorisation photographique' },
    });

    try {
      await page.goto(`/biens/${bien.id}/modifier`);
      await expect(page.locator('#titre')).toHaveValue(bien.titre);
      const nouveauTitre = `Loft "Atelier" Modifié ${Date.now()}`;
      await page.fill('#titre', nouveauTitre);
      await page.selectOption('#statut', 'Sous compromis');
      await page.click('#btn-submit');

      await expect(page).toHaveURL(`/biens/${bien.id}`);
      await page.reload(); // F5 : pas de doublon
      await expect(page.locator('h1')).toContainText(nouveauTitre);
      await expect(page.locator('#contenu-bien')).toContainText('Sous compromis');
      await expect(page.locator('#liste-tags-bien')).toContainText(tags[0].label);
      await expect(page.locator('#contenu-bien')).toContainText(
        'Valorisation photographique'
      );
    } finally {
      await request.delete(`/api/agences/${agence.id}`, { headers });
    }
  });
});
