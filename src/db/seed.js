import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { and, eq } from 'drizzle-orm';
import { db, pool } from './index.js';
import {
  agences,
  biens,
  prestations,
  tags,
  bienTag,
  utilisateurs,
} from './schema.js';

/**
 * ============================================================================
 * SCRIPT DE SEED IDEMPOTENT - PLATEFORME AMIVA
 * ============================================================================
 * Ce module remplit la base MySQL avec un jeu de données réaliste pour Lyon :
 *  - 5 Agences immobilières lyonnaises
 *  - 6 Biens immobiliers (dont 3 mis en avant)
 *  - 6 Prestations de l'Atelier IA (différents statuts)
 *  - 6 Tags métier associés aux biens via `bien_tag`
 *  - 2 Comptes utilisateurs de test (admin@amiva.fr & agence@amiva.fr)
 *
 * Idempotence : avant chaque insertion, on vérifie si l'enregistrement existe
 * déjà (par nom, titre, label, email ou clé composite). Relancer ce script ou
 * redémarrer le serveur ne crée donc JAMAIS de doublons.
 */
export async function seedDatabase() {
  console.log('[SEED] Vérification et initialisation des données AMIVA...');

  // --------------------------------------------------------------------------
  // 1. Comptes utilisateurs de test (hashage bcrypt)
  // --------------------------------------------------------------------------
  const utilisateursInit = [
    {
      email: 'admin@amiva.fr',
      mot_de_passe: await bcrypt.hash('admin123', 10),
      nom: 'Camille Laurent (Admin AMIVA)',
      role: 'admin',
    },
    {
      email: 'agence@amiva.fr',
      mot_de_passe: await bcrypt.hash('agence123', 10),
      nom: 'Julien Moreau (Conseiller Lyon)',
      role: 'agence',
    },
  ];

  for (const user of utilisateursInit) {
    const existant = await db
      .select()
      .from(utilisateurs)
      .where(eq(utilisateurs.email, user.email));
    if (existant.length === 0) {
      await db.insert(utilisateurs).values(user);
    }
  }

  // --------------------------------------------------------------------------
  // 2. Agences immobilières (5 agences à Lyon et métropole)
  // --------------------------------------------------------------------------
  const agencesInit = [
    {
      nom: 'Brotteaux Conseil',
      email: 'contact@brotteaux-conseil.fr',
      telephone: '04 78 24 11 20',
      ville: 'Lyon 6e',
    },
    {
      nom: 'Confluence Prestige',
      email: 'equipe@confluence-prestige.fr',
      telephone: '04 78 38 45 90',
      ville: 'Lyon 2e',
    },
    {
      nom: 'Croix-Rousse Habitat',
      email: 'bonjour@croixrousse-habitat.fr',
      telephone: '04 72 07 62 15',
      ville: 'Lyon 4e',
    },
    {
      nom: "Lyon Presqu'île Immobilier",
      email: 'contact@presquile-immo.fr',
      telephone: '04 78 42 19 88',
      ville: 'Lyon 2e',
    },
    {
      nom: 'Villeurbanne Transactions',
      email: 'accueil@villeurbanne-transac.fr',
      telephone: '04 78 84 53 10',
      ville: 'Villeurbanne',
    },
  ];

  const agencesMap = new Map();
  for (const ag of agencesInit) {
    const existante = await db
      .select()
      .from(agences)
      .where(eq(agences.nom, ag.nom));
    if (existante.length === 0) {
      const [res] = await db.insert(agences).values(ag);
      agencesMap.set(ag.nom, res.insertId);
    } else {
      agencesMap.set(ag.nom, existante[0].id);
    }
  }

  // --------------------------------------------------------------------------
  // 3. Biens immobiliers (6 biens répartis entre les agences, 3 mis en avant)
  // --------------------------------------------------------------------------
  const biensInit = [
    {
      titre: 'Appartement Haussmannien Bellecour',
      description:
        'Grand T4 vide de 115 m² avec parquet chevron et moulures d’époque. Fort potentiel de mise en scène virtuelle pour révéler le volume du séjour.',
      prix: 645000,
      statut: 'En vente',
      mis_en_avant: true,
      agenceNom: "Lyon Presqu'île Immobilier",
    },
    {
      titre: 'Canut Traversant Pentes Croix-Rousse',
      description:
        'Authentique canut de 78 m² à rénover avec belle hauteur sous plafond et poutres apparentes. Idéal pour un avant/après réaliste sans tromper.',
      prix: 389000,
      statut: 'En vente',
      mis_en_avant: true,
      agenceNom: 'Croix-Rousse Habitat',
    },
    {
      titre: 'Duplex Contemporain Quais de Saône',
      description:
        'Duplex lumineux de 96 m² avec balcon filant sur la Saône. Photos brutes prises par temps couvert nécessitant une valorisation chromatique.',
      prix: 560000,
      statut: 'Sous compromis',
      mis_en_avant: true,
      agenceNom: 'Confluence Prestige',
    },
    {
      titre: 'Loft Industriel Gratte-Ciel',
      description:
        'Ancien atelier réhabilité de 130 m², plateau entièrement vide. Parfait pour une vidéo IA immersive et un aménagement virtuel sobre.',
      prix: 495000,
      statut: 'En vente',
      mis_en_avant: false,
      agenceNom: 'Villeurbanne Transactions',
    },
    {
      titre: 'Maison de Ville Monplaisir à Rénover',
      description:
        'Maison mitoyenne de 105 m² avec jardinet clos. En vitrine depuis plus de 3 mois, besoin d’un pack relance visuelle complet.',
      prix: 520000,
      statut: 'En vente',
      mis_en_avant: false,
      agenceNom: 'Brotteaux Conseil',
    },
    {
      titre: 'Studio Étudiant Parc Tête d’Or',
      description:
        'Studio de 26 m² au dernier étage avec balcon dégagé. Vendu rapidement après valorisation photographique et publication réseaux sociaux.',
      prix: 185000,
      statut: 'Vendu',
      mis_en_avant: false,
      agenceNom: 'Brotteaux Conseil',
    },
  ];

  const biensMap = new Map();
  for (const b of biensInit) {
    const existant = await db
      .select()
      .from(biens)
      .where(eq(biens.titre, b.titre));
    if (existant.length === 0) {
      const agence_id = agencesMap.get(b.agenceNom);
      const [res] = await db.insert(biens).values({
        titre: b.titre,
        description: b.description,
        prix: b.prix,
        statut: b.statut,
        mis_en_avant: b.mis_en_avant,
        agence_id,
      });
      biensMap.set(b.titre, res.insertId);
    } else {
      biensMap.set(b.titre, existant[0].id);
    }
  }

  // --------------------------------------------------------------------------
  // 4. Prestations Atelier IA (6 commandes avec statuts variés)
  // --------------------------------------------------------------------------
  const prestationsInit = [
    {
      bienTitre: 'Appartement Haussmannien Bellecour',
      type_service: 'Mise en scène virtuelle',
      prix: 140,
      statut_commande: 'Livré',
    },
    {
      bienTitre: 'Appartement Haussmannien Bellecour',
      type_service: 'Création vidéo IA (100€)',
      prix: 100,
      statut_commande: 'Contrôle humain',
    },
    {
      bienTitre: 'Canut Traversant Pentes Croix-Rousse',
      type_service: 'Valorisation photographique',
      prix: 80,
      statut_commande: 'En cours IA',
    },
    {
      bienTitre: 'Duplex Contemporain Quais de Saône',
      type_service: 'Valorisation photographique',
      prix: 80,
      statut_commande: 'Livré',
    },
    {
      bienTitre: 'Loft Industriel Gratte-Ciel',
      type_service: 'Création vidéo IA (100€)',
      prix: 100,
      statut_commande: 'En attente',
    },
    {
      bienTitre: 'Maison de Ville Monplaisir à Rénover',
      type_service: 'Pack relance visuelle',
      prix: 220,
      statut_commande: 'Contrôle humain',
    },
  ];

  for (const p of prestationsInit) {
    const bien_id = biensMap.get(p.bienTitre);
    const existante = await db
      .select()
      .from(prestations)
      .where(
        and(
          eq(prestations.bien_id, bien_id),
          eq(prestations.type_service, p.type_service)
        )
      );
    if (existante.length === 0) {
      await db.insert(prestations).values({
        type_service: p.type_service,
        prix: p.prix,
        statut_commande: p.statut_commande,
        bien_id,
      });
    }
  }

  // --------------------------------------------------------------------------
  // 5. Tags métier (6 tags) et liaisons N-N `bien_tag`
  // --------------------------------------------------------------------------
  const tagsInit = [
    'À rénover',
    'Balcon',
    'En vitrine depuis +3 mois',
    'Haut potentiel',
    'Lumineux',
    'Vide',
  ];

  const tagsMap = new Map();
  for (const label of tagsInit) {
    const existant = await db.select().from(tags).where(eq(tags.label, label));
    if (existant.length === 0) {
      const [res] = await db.insert(tags).values({ label });
      tagsMap.set(label, res.insertId);
    } else {
      tagsMap.set(label, existant[0].id);
    }
  }

  const associationsInit = [
    { bienTitre: 'Appartement Haussmannien Bellecour', tagLabel: 'Vide' },
    { bienTitre: 'Appartement Haussmannien Bellecour', tagLabel: 'Lumineux' },
    { bienTitre: 'Appartement Haussmannien Bellecour', tagLabel: 'Haut potentiel' },
    { bienTitre: 'Canut Traversant Pentes Croix-Rousse', tagLabel: 'À rénover' },
    { bienTitre: 'Canut Traversant Pentes Croix-Rousse', tagLabel: 'Haut potentiel' },
    { bienTitre: 'Duplex Contemporain Quais de Saône', tagLabel: 'Lumineux' },
    { bienTitre: 'Duplex Contemporain Quais de Saône', tagLabel: 'Balcon' },
    { bienTitre: 'Loft Industriel Gratte-Ciel', tagLabel: 'Vide' },
    { bienTitre: 'Maison de Ville Monplaisir à Rénover', tagLabel: 'À rénover' },
    {
      bienTitre: 'Maison de Ville Monplaisir à Rénover',
      tagLabel: 'En vitrine depuis +3 mois',
    },
    { bienTitre: 'Studio Étudiant Parc Tête d’Or', tagLabel: 'Balcon' },
    { bienTitre: 'Studio Étudiant Parc Tête d’Or', tagLabel: 'Lumineux' },
  ];

  for (const assoc of associationsInit) {
    const bien_id = biensMap.get(assoc.bienTitre);
    const tag_id = tagsMap.get(assoc.tagLabel);
    const existante = await db
      .select()
      .from(bienTag)
      .where(and(eq(bienTag.bien_id, bien_id), eq(bienTag.tag_id, tag_id)));
    if (existante.length === 0) {
      await db.insert(bienTag).values({ bien_id, tag_id });
    }
  }

  console.log('[SEED] Données AMIVA prêtes (aucun doublon créé).');
}

// Exécution directe via `npm run db:seed` (`node src/db/seed.js`)
const isDirectRun =
  process.argv[1] && process.argv[1].endsWith('src/db/seed.js');

if (isDirectRun) {
  seedDatabase()
    .then(async () => {
      await pool.end();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('[SEED] Erreur lors du peuplement :', err);
      await pool.end();
      process.exit(1);
    });
}
