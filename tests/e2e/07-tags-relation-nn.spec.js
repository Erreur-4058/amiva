import { test, expect } from '@playwright/test';
import { loginAsAdmin, getAdminToken } from './helpers.js';

test.describe('7. Relation N-N Tags (F12)', () => {
  test('association bilatérale, prévention des doublons, dissociation et création de tag', async ({
    page,
    request,
  }) => {
    await loginAsAdmin(page);
    const token = await getAdminToken(request);

    const agence = await request
      .post('/api/agences', {
        headers: { Authorization: `Bearer ${token}` },
        data: {
          nom: `Agence Tag ${Date.now()}`,
          email: 'tag@test.fr',
          telephone: '04 78 00 00 03',
          ville: 'Lyon',
        },
      })
      .then((r) => r.json());

    const bien1 = await request
      .post('/api/biens', {
        headers: { Authorization: `Bearer ${token}` },
        data: {
          titre: `Bien Tag 1 ${Date.now()}`,
          description: 'Bien 1 pour test N-N',
          prix: 280000,
          statut: 'En vente',
          mis_en_avant: false,
          agence_id: agence.id,
        },
      })
      .then((r) => r.json());

    const bien2 = await request
      .post('/api/biens', {
        headers: { Authorization: `Bearer ${token}` },
        data: {
          titre: `Bien Tag 2 ${Date.now()}`,
          description: 'Bien 2 pour test N-N',
          prix: 340000,
          statut: 'En vente',
          mis_en_avant: false,
          agence_id: agence.id,
        },
      })
      .then((r) => r.json());

    const labelTag = `TagTest_${Date.now()}`;
    let createdTagId = null;

    try {
      // 1. Créer un nouveau tag depuis /tags
      await page.goto('/tags');
      await page.fill('#label', labelTag);
      await page.click('#form-tag button[type="submit"]');
      await expect(page.locator('#liste-tags')).toContainText(labelTag);

      const tags = await request.get('/api/tags').then((r) => r.json());
      const tag = tags.find((t) => t.label === labelTag);
      createdTagId = tag.id;

      // 2. Associer le tag à bien1 et bien2 depuis /biens/:id
      for (const bien of [bien1, bien2]) {
        await page.goto(`/biens/${bien.id}`);
        await page.selectOption('#select-tag', String(tag.id));
        await page.click('#form-ajout-tag button[type="submit"]');
        await expect(page.locator('#liste-tags-bien')).toContainText(labelTag);

        // Vérifier que le tag est masqué dans le select pour empêcher les doublons
        const optionsRestantes = await page
          .locator('#select-tag option')
          .allTextContents();
        expect(optionsRestantes).not.toContain(labelTag);
      }

      // 3. Visibilité bilatérale sur /tags/:id
      await page.goto(`/tags/${tag.id}`);
      await expect(page.locator('#contenu-tag')).toContainText(bien1.titre);
      await expect(page.locator('#contenu-tag')).toContainText(bien2.titre);

      // 4. Dissocier le tag depuis bien1
      await page.goto(`/biens/${bien1.id}`);
      await page.click(`.tag-remove[data-tag-id="${tag.id}"]`);
      await expect(page.locator('#liste-tags-bien')).not.toContainText(labelTag);

      // 5. Vérifier que bien1 n'apparaît plus sur /tags/:id mais bien2 oui
      await page.goto(`/tags/${tag.id}`);
      await expect(page.locator('#contenu-tag')).not.toContainText(bien1.titre);
      await expect(page.locator('#contenu-tag')).toContainText(bien2.titre);
    } finally {
      await request.delete(`/api/agences/${agence.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (createdTagId) {
        await request.delete(`/api/tags/${createdTagId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
      }
    }
  });
});
