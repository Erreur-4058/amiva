Agis en tant qu'architecte logiciel senior et développeur full-stack expert. Tu dois concevoir et générer le code complet, fonctionnel et commenté de l'application web **AMIVA** (plateforme B2B de valorisation digitale de biens immobiliers par intelligence artificielle pour les agences immobilières), en respectant strictement l'architecture, les entités, les pages et les règles pédagogiques ci-dessous.

---

### 1. Stack Technique et Infrastructure Obligatoires
* **Front-end :** en css et html pour la navigation multi-pages et CSS moderne sobre et professionnel (palette beige/sable, doré/bronze, blanc cassé et gris anthracite inspirée de l'identité AMIVA).
* **Back-end :** Node.js avec Express (API REST complète).
* **Base de données & ORM :** MySQL 8 exécuté via un fichier `docker-compose.yml` à la racine, piloté par **Drizzle ORM** (`drizzle-orm/mysql2` et `mysql2`).
* **Contraintes dépôt & environnement :**
  * Aucun service payant ni clé d'API externe requise (tout tourne en local).
  * Fournir un fichier `.env.example` fonctionnel en local (`PORT=3000`, `DATABASE_URL=mysql://root:root@localhost:3306/amiva`, `JWT_SECRET=...`).
  * Code propre, modulaire et abondamment commenté en français pour être facilement explicable lors d'un oral technique.

---

### 2. Modèle de Données Relationnel (MySQL + Drizzle)
Implémente le schéma relationnel suivant :

1. **Table `agences` (Entité A - principale) :**
   * `id` (INT, PK, Auto-increment)
   * `nom` (VARCHAR, obligatoire)
   * `email` (VARCHAR, obligatoire)
   * `telephone` (VARCHAR, obligatoire)
   * `ville` (VARCHAR, obligatoire)
2. **Table `biens` (Entité B - principale) :**
   * `id` (INT, PK, Auto-increment)
   * `titre` (VARCHAR, obligatoire)
   * `description` (TEXT, obligatoire)
   * `prix` (INT, obligatoire)
   * `statut` (VARCHAR : `'En vente'`, `'Sous compromis'`, `'Vendu'`)
   * `mis_en_avant` (BOOLEAN, défaut `false`)
   * `agence_id` (INT, FK vers `agences.id`, ON DELETE CASCADE) -> **Relation 1-N (Agence -> Biens)**
3. **Table `prestations` (Atelier IA) :**
   * `id` (INT, PK, Auto-increment)
   * `type_service` (VARCHAR : `'Valorisation photographique'`, `'Mise en scène virtuelle'`, `'Création vidéo IA (100€)'`, `'Contenus réseaux sociaux'`, `'Pack relance visuelle'`)
   * `prix` (INT, obligatoire)
   * `statut_commande` (VARCHAR : `'En attente'`, `'En cours IA'`, `'Contrôle humain'`, `'Livré'`)
   * `bien_id` (INT, FK vers `biens.id`, ON DELETE CASCADE) -> **Relation 1-N (Bien -> Prestations)**
4. **Table `tags` :**
   * `id` (INT, PK, Auto-increment)
   * `label` (VARCHAR, unique, obligatoire)
5. **Table de liaison `bien_tag` :**
   * `bien_id` (INT, FK vers `biens.id`, ON DELETE CASCADE)
   * `tag_id` (INT, FK vers `tags.id`, ON DELETE CASCADE)
   * Clé primaire composite `(bien_id, tag_id)` -> **Relation N-N (Biens <-> Tags)**
6. **Table `utilisateurs` (Table technique pour l'authentification) :**
   * `id`, `email`, `mot_de_passe`, `nom`, `role`

---

### 3. Script de Seed Idempotent (Obligatoire au démarrage)
Crée un script `seed.js` exécutable via commande npm (`npm run db:seed`) et/ou vérifié avant le lancement du serveur :
* Il doit **nettoyer ou vérifier l'existant** pour que relancer le seed ou l'application ne crée **jamais de doublons**.
* Il doit insérer **au moins 5 éléments par entité** :
  * **5 Agences** basées à Lyon et sa métropole (ex: *Lyon Presqu'île Immobilier*, *Croix-Rousse Habitat*, *Villeurbanne Transactions*, *Confluence Prestige*, *Brotteaux Conseil*).
  * **6 Biens immobiliers** répartis entre ces agences (appartements vides, maisons à rénover, lofts), dont **3 biens avec `mis_en_avant = true`**.
  * **6 Prestations** liées aux différents biens (avec différents statuts de production et contrôle humain).
  * **6 Tags** (ex: *Lumineux*, *Vide*, *À rénover*, *Balcon*, *Haut potentiel*, *En vitrine depuis +3 mois*) associés aux biens via `bien_tag`.
  * **2 Comptes utilisateurs de test** (`admin@amiva.fr` / `admin123` et `agence@amiva.fr` / `agence123`).

---

### 4. Pages et Fonctionnalités de l'Interface 
Une **barre de navigation principale** doit être présente sur toutes les pages. **Toutes les listes doivent être triées par ordre alphabétique** (ou ordre explicite cohérent). **Chaque élément affiché (agence, bien, tag, prestation) doit être cliquable** et mener vers sa page de détail. Aucune action ne doit provoquer d'erreur serveur ou de page blanche.

1. **Page de Connexion (`/login`) :**
   * Formulaire de connexion fonctionnel relié à la table `utilisateurs` (avec bouton de remplissage rapide pour tester facilement avec le compte démo). L'application reste consultable, et la connexion débloque les actions d'édition/création ou affiche l'utilisateur connecté.
2. **Page d'Accueil (`/`) :**
   * Présentation synthétique d'AMIVA (*"Valoriser sans tromper"*).
   * Section **"Biens mis en avant"** affichant dynamiquement les biens récupérés depuis MySQL où `mis_en_avant === true`, avec un bouton permettant de retirer ou d'ajouter la mise en avant directement depuis l'interface.
3. **Pages Agences - Entité A (`/agences`, `/agences/:id`, `/agences/nouveau`, `/agences/:id/modifier`) :**
   * Liste complète des agences triée par `nom` alphabétique.
   * Création d'une nouvelle agence.
   * Page de détail d'une agence affichant ses informations ET la liste cliquable de tous ses biens liés (avec lien vers la page dédiée aux biens de cette agence `/agences/:id/biens`).
   * Modification complète de tous les champs d'une agence.
   * Suppression d'une agence (avec confirmation).
4. **Pages Biens - Entité B (`/biens`, `/biens/:id`, `/biens/nouveau`, `/biens/:id/modifier`) :**
   * Liste complète des biens triée par `titre` alphabétique.
   * Création d'un nouveau bien (avec sélection de l'agence propriétaire et des tags).
   * Page de détail d'un bien affichant :
     * Ses informations et un bouton pour basculer `mis_en_avant` (true/false).
     * Un lien cliquable vers son **Agence**.
     * La liste de ses **Prestations** (lien vers `/biens/:id/prestations`).
     * La gestion interactive de ses **Tags (Relation N-N)** : possibilité d'ajouter un tag existant ou de retirer un tag associé directement sur la page de détail.
   * Modification complète de tous les champs du bien, de son agence et de ses tags.
   * Suppression d'un bien.
5. **Page Atelier IA / Prestations (`/atelier-ia` et `/biens/:id/prestations`) :**
   * Vue dédiée aux prestations de valorisation IA (Valorisation photo, Home staging virtuel, Vidéo à 100€, Contrôle humain).
   * Liste des prestations commandées avec lien cliquable vers le bien concerné, possibilité de créer une nouvelle commande de prestation pour un bien et de faire évoluer son statut (`En attente` -> `En cours IA` -> `Contrôle humain` -> `Livré`).
6. **Page Tags (`/tags` et `/tags/:id`) :**
   * Liste de tous les tags triés par ordre alphabétique, possibilité de créer un tag.
   * Page de détail d'un tag (`/tags/:id`) affichant tous les biens associés à ce tag (visibilité des deux côtés de la relation N-N).
7. **Page Schéma du Projet (`/schema`) :**
   * Page visuelle et pédagogique présentant l'architecture de l'application AMIVA : schéma entités-associations (MCD/MLD avec `Agences`, `Biens`, `Prestations`, `Tags`, `Bien_Tag`), explication des relations 1-N et N-N, et flux de traitement (*Réception photos -> IA -> Contrôle humain -> Livraison*).

---

### 5. Fichiers Documentation & Lancement Obligatoires
Génère également :
1. **`docker-compose.yml`** : configuration complète du conteneur MySQL avec variables d'environnement et healthcheck.
2. **`README.md`** contenant exactement les sections suivantes :
   * `## Présentation`
   * `## Stack technique`
   * `## Prérequis` (Node.js 22, Docker, Docker Compose)
   * `## Lancement` (commandes exactes étape par étape depuis un clone vierge : `git clone`, `cd`, `cp .env.example .env`, `docker compose up -d`, `npm install`, `npm run db:push`, `npm run db:seed`, `npm run dev` + URL de l'application).
   * `## Comptes de test`
   * `## Correspondance avec le sujet` (tableau complet associant chaque exigence `D1` à `D4`, `F1` à `F14`, `N1` à `N4` aux routes, pages et fichiers exacts du projet, ainsi que le détail du tri alphabétique utilisé).

Commence par proposer l'arborescence complète du projet, puis fournis le code complet de chaque fichier sans aucun raccourci ni `// TODO`.