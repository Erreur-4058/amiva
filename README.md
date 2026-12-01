# AMIVA — Plateforme B2B de Valorisation Digitale Immobilière

## Présentation

**AMIVA** (*« Valoriser sans tromper »*) est une application web B2B dédiée aux agences immobilières (notamment à Lyon et sa métropole) permettant de gérer leur portefeuille de biens et de commander des prestations de valorisation digitale par intelligence artificielle avec contrôle humain systématique (valorisation photographique, mise en scène virtuelle, vidéo IA à 100 €, contenus réseaux sociaux, pack relance visuelle).

L'application repose sur une architecture modulaire multi-pages en HTML/CSS/JS adossée à une API REST Express, une base MySQL 8 et Drizzle ORM.

***

## Stack technique

* **Front-end :** HTML5 multi-pages, CSS3 moderne (palette AMIVA : blanc cassé, beige/sable, doré/bronze, gris anthracite), JavaScript natif (ES Modules + `fetch`).
* **Back-end :** Node.js 22 avec Express (`src/server.js`, routes REST `/api/*`).
* **Authentification :** JWT (`jsonwebtoken`) + hachage `bcryptjs`.
* **Base de données & ORM :** MySQL 8 (conteneur Docker via `docker-compose.yml`) piloté par **Drizzle ORM** (`drizzle-orm/mysql2` et `mysql2`).
* **Outillage :** `drizzle-kit` pour la synchronisation du schéma (`npm run db:push`) et script de seed idempotent (`npm run db:seed`).

***

## Prérequis

* **Node.js 22** (et `npm`)
* **Docker**
* **Docker Compose** (`docker compose`)

***

## Lancement

Depuis un clone vierge du dépôt, exécutez les commandes suivantes étape par étape :

```Shell
git clone https://github.com/Erreur-4058/amiva.git
cd amiva
cp .env.example .env
docker compose up -d
npm install
npm run db:push
npm run db:seed
npm run dev
```

Une fois le serveur démarré, ouvrez l'application dans votre navigateur :

* **URL de l'application :** `http://localhost:3000`

***

## Comptes de test

Deux comptes pré-enregistrés par `src/db/seed.js` permettent de tester l'authentification (des boutons de remplissage rapide sont disponibles sur `/login`) :

| Rôle                 | Email             | Mot de passe |
| :------------------- | :---------------- | :----------- |
| Administrateur AMIVA | `admin@amiva.fr`  | `admin123`   |
| Conseiller Agence    | `agence@amiva.fr` | `agence123`  |

*Note :* Toute la plateforme reste consultable sans connexion ; la connexion débloque les opérations d'écriture (`POST`, `PUT`, `PATCH`, `DELETE`).

***

## Correspondance avec le sujet

### Exigences Données (`D1` à `D4`)

| Code   | Exigence                                                                                | Implémentation exacte (Fichiers & Tables)                                                                |
| :----- | :-------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------- |
| **D1** | Modèle relationnel MySQL 8 + Drizzle ORM                                                | `src/db/schema.js`, `src/db/index.js`, `drizzle.config.js`, `docker-compose.yml`                         |
| **D2** | Entité A (`agences`) & Entité B (`biens`) en relation 1-N (`ON DELETE CASCADE`)         | Tables `agences` et `biens` (`biens.agence_id` -> `agences.id`) dans `src/db/schema.js`                  |
| **D3** | Entité `prestations` (Atelier IA) en relation 1-N avec `biens` + table `utilisateurs`   | Tables `prestations` (`bien_id` -> `biens.id`) et `utilisateurs` dans `src/db/schema.js`                 |
| **D4** | Relation N-N `biens` <-> `tags` via `bien_tag` + seed idempotent (>= 5 éléments/entité) | Tables `tags` et `bien_tag` (PK composite `bien_id, tag_id`) dans `src/db/schema.js` et `src/db/seed.js` |

### Exigences Fonctionnelles (`F1` à `F14`)

| Code    | Fonctionnalité                                                            | Route Front / Page HTML                                                                             | Route API & Fichier Back-end                                                                                              |
| :------ | :------------------------------------------------------------------------ | :-------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------ |
| **F1**  | Authentification utilisateur (table `utilisateurs`) + remplissage rapide  | `/login` (`public/login.html`)                                                                      | `POST /api/auth/login`, `GET /api/auth/me` (`src/routes/auth.routes.js`)                                                  |
| **F2**  | Accueil AMIVA + biens mis en avant dynamiques (`mis_en_avant = true`)     | `/` (`public/index.html`)                                                                           | `GET /api/biens?mis_en_avant=true` (`src/routes/biens.routes.js`)                                                         |
| **F3**  | Basculer `mis_en_avant` depuis l'accueil, la liste ou le détail           | `/`, `/biens`, `/biens/:id`                                                                         | `PATCH /api/biens/:id/mise-en-avant` (`src/routes/biens.routes.js`)                                                       |
| **F4**  | Liste des agences (Entité A)                                              | `/agences` (`public/agences.html`)                                                                  | `GET /api/agences` (`src/routes/agences.routes.js`)                                                                       |
| **F5**  | Création d'une agence                                                     | `/agences/nouveau` (`public/agence-form.html`)                                                      | `POST /api/agences` (`src/routes/agences.routes.js`)                                                                      |
| **F6**  | Détail d'une agence + liste cliquable de ses biens + page dédiée          | `/agences/:id` (`public/agence-detail.html`), `/agences/:id/biens` (`public/agence-biens.html`)     | `GET /api/agences/:id` (`src/routes/agences.routes.js`)                                                                   |
| **F7**  | Modification et suppression d'une agence (avec confirmation)              | `/agences/:id/modifier` (`public/agence-form.html`), `/agences/:id`                                 | `PUT /api/agences/:id`, `DELETE /api/agences/:id` (`src/routes/agences.routes.js`)                                        |
| **F8**  | Liste des biens (Entité B)                                                | `/biens` (`public/biens.html`)                                                                      | `GET /api/biens` (`src/routes/biens.routes.js`)                                                                           |
| **F9**  | Création d'un bien avec sélection d'agence et de tags                     | `/biens/nouveau` (`public/bien-form.html`)                                                          | `POST /api/biens` (`src/routes/biens.routes.js`)                                                                          |
| **F10** | Détail d'un bien (agence cliquable, prestations, tags)                    | `/biens/:id` (`public/bien-detail.html`)                                                            | `GET /api/biens/:id` (`src/routes/biens.routes.js`)                                                                       |
| **F11** | Modification complète et suppression d'un bien                            | `/biens/:id/modifier` (`public/bien-form.html`), `/biens/:id`                                       | `PUT /api/biens/:id`, `DELETE /api/biens/:id` (`src/routes/biens.routes.js`)                                              |
| **F12** | Gestion interactive des tags sur un bien (N-N)                            | `/biens/:id` (`public/bien-detail.html`)                                                            | `POST /api/biens/:id/tags`, `DELETE /api/biens/:id/tags/:tagId` (`src/routes/biens.routes.js`)                            |
| **F13** | Atelier IA : liste, commande et évolution du statut des prestations       | `/atelier-ia` (`public/atelier-ia.html`), `/biens/:id/prestations` (`public/bien-prestations.html`) | `GET /api/prestations`, `POST /api/prestations`, `PATCH /api/prestations/:id/statut` (`src/routes/prestations.routes.js`) |
| **F14** | Liste des tags, création de tag et vue des biens associés (N-N bilatéral) | `/tags` (`public/tags.html`), `/tags/:id` (`public/tag-detail.html`)                                | `GET /api/tags`, `GET /api/tags/:id`, `POST /api/tags` (`src/routes/tags.routes.js`)                                      |

### Exigences Navigation & Pédagogie (`N1` à `N4`)

| Code   | Exigence                                                               | Implémentation exacte                                                                                                 |
| :----- | :--------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------- |
| **N1** | Barre de navigation principale présente sur toutes les pages           | `initLayout()` dans `public/js/common.js` injectée dans chaque page HTML                                              |
| **N2** | Tri alphabétique cohérent de toutes les listes                         | Détail ci-dessous                                                                                                     |
| **N3** | Navigabilité complète (chaque agence, bien, tag, prestation cliquable) | Liens `<a href="/agences/:id">`, `<a href="/biens/:id">`, `<a href="/tags/:id">`, `<a href="/biens/:id/prestations">` |
| **N4** | Page visuelle et pédagogique Schéma du Projet (MCD/MLD + flux IA)      | `/schema` (`public/schema.html`)                                                                                      |

### Détail du tri alphabétique utilisé

* **Agences (`GET /api/agences`) :** tri SQL `ORDER BY nom ASC` (`asc(agences.nom)`).
* **Biens (`GET /api/biens`,** **`GET /api/agences/:id`,** **`GET /api/tags/:id`) :** tri SQL `ORDER BY titre ASC` (`asc(biens.titre)`).
* **Tags (`GET /api/tags`,** **`GET /api/biens/:id`) :** tri SQL `ORDER BY label ASC` (`asc(tags.label)`) et tri JavaScript `localeCompare(..., 'fr')` sur les tags associés d'un bien.
* **Prestations (`GET /api/prestations`,** **`GET /api/biens/:id`) :** tri par titre du bien alphabétique (`localeCompare(..., 'fr')`) puis par `type_service` alphabétique (`asc(prestations.type_service)`).

