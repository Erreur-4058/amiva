# Rapport des résultats de tests — AMIVA

Ce document synthétise les résultats des tests de charge **K6** issus de [tests/k6/rapport.html](file:///home/jeremi/Bureau/Documents/cour/dev%20web/projet/amiva/tests/k6/rapport.html) et des tests E2E **Playwright** issus de [playwright-report/index.html](file:///home/jeremi/Bureau/Documents/cour/dev%20web/projet/amiva/playwright-report/index.html).

***

## 1. Tests de charge K6

* **Source** : [tests/k6/summary.json](file:///home/jeremi/Bureau/Documents/cour/dev%20web/projet/amiva/tests/k6/summary.json)
* **Script exécuté** : [tests/k6/amiva-load-test.js](file:///home/jeremi/Bureau/Documents/cour/dev%20web/projet/amiva/tests/k6/amiva-load-test.js)

### Vue d'ensemble

| Indicateur                                    | Valeur mesurée                                    |
| --------------------------------------------- | ------------------------------------------------- |
| Utilisateurs virtuels max (`vus` / `vus_max`) | **226** actifs (236 alloués)                      |
| Requêtes HTTP totales (`http_reqs`)           | **7 692** (`153.74 req/s`)                        |
| Itérations complètes (`iterations`)           | **1 523** (`30.44 it/s`)                          |
| Itérations abandonnées (`dropped_iterations`) | **564** (`11.27 /s`)                              |
| Vérifications (`checks`)                      | **7 807 / 7 807** réussies (**100 %**, `0` échec) |
| Taux d'erreurs HTTP (`http_req_failed`)       | **0.00 %** (`0` échec sur `7 692` requêtes)       |
| Données reçues (`data_received`)              | **52.02 Mo** (`54 549 484` octets, `1.09 Mo/s`)   |
| Données envoyées (`data_sent`)                | **877.45 Ko** (`898 505` octets, `17.96 Ko/s`)    |

### Seuils (`thresholds`)

| Seuil configuré                  | Résultat              | Statut                          |
| -------------------------------- | --------------------- | ------------------------------- |
| `http_req_failed: rate < 0.01`   | `0.00 %` (`0` erreur) | **Réussi**                      |
| `http_req_duration: p(95) < 800` | `3 462.96 ms`         | **Dépassé** (sous pic à 226 VU) |

### Latences détaillées (en ms)

| Métrique                  |    Min |  Médiane |  Moyenne |     p(90) |     p(95) |       Max |
| ------------------------- | -----: | -------: | -------: | --------: | --------: | --------: |
| `http_req_duration`       |  55.82 |   193.13 |   886.39 |  2 795.44 |  3 462.96 |  6 696.33 |
| `http_req_waiting` (TTFB) |  54.60 |   172.41 |   867.67 |  2 754.37 |  3 431.94 |  6 696.22 |
| `http_req_receiving`      |   0.03 |     0.75 |    18.69 |     51.58 |     79.06 |    645.56 |
| `http_req_sending`        |   0.01 |     0.02 |     0.02 |      0.03 |      0.04 |      2.01 |
| `http_req_connecting`     |   0.00 |     0.00 |     5.94 |      0.00 |      0.00 |    445.59 |
| `iteration_duration`      | 653.12 | 3 140.85 | 4 506.58 |  8 303.22 | 11 650.54 | 27 137.02 |
| `group_duration`          | 803.50 | 1 690.82 | 3 783.91 | 11 081.86 | 14 497.43 | 26 135.70 |

### Groupes fonctionnels couverts (`checks`)

* `setup` : 4 checks (0 échec)
* `Visiteur - Pages publiques et assets` : 10 checks (0 échec)
* `Prospect - Parcours découverte` : 9 checks (0 échec)
* `Conseiller Agence - Cycle complet Bien` : 9 checks (0 échec)
* `Opérateur Atelier IA - Production prestation` : 6 checks (0 échec)
* `Admin - CRUD Agences` : 5 checks (0 échec)
* `Admin - CRUD Tags` : 4 checks (0 échec)
* Vérifications racine (scénarios sans `group`) : 59 checks (0 échec)

> **Analyse rapide** : L'application encaisse **7 692 requêtes sans aucune erreur HTTP (0 %)** et **100 % des 7 807 checks fonctionnels passent** jusqu'à **226 VU simultanés**. En revanche, la saturation apparaît sur les temps de réponse (`p(95) = 3.46 s` pour un seuil à `800 ms`, et `564` itérations abandonnées sur les scénarios `arrival-rate` par manque de capacité serveur/VU sous forte concurrence).

***

## 2. Tests E2E Playwright

* **Source** : [playwright-report/index.html](file:///home/jeremi/Bureau/Documents/cour/dev%20web/projet/amiva/playwright-report/index.html)
* **Dossier de tests exécuté** : [tests/e2e/](file:///home/jeremi/Bureau/Documents/cour/dev%20web/projet/amiva/tests/e2e/) (21 fichiers `.spec.js`)

### Résumé d'exécution

| Indicateur             | Valeur                           |
| ---------------------- | -------------------------------- |
| Statut global          | **Réussi** (`ok: true`)          |
| Total de tests         | **613**                          |
| Réussis (`expected`)   | **613** (**100 %**)              |
| Échoués (`unexpected`) | **0**                            |
| Instables (`flaky`)    | **0**                            |
| Ignorés (`skipped`)    | **0**                            |
| Durée totale           | **172 887.35 ms** (\~2 min 53 s) |

### Résultats par fichier de test (21 fichiers)

| #  | Fichier                                                                                                                                                             | Tests | Réussis | Échoués | Statut |
| -- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----: | ------: | ------: | ------ |
| 1  | [01-demarrage-donnees.spec.js](file:///home/jeremi/Bureau/Documents/cour/dev%20web/projet/amiva/tests/e2e/01-demarrage-donnees.spec.js)                             |     3 |       3 |       0 | Réussi |
| 2  | [02-navigation-liens.spec.js](file:///home/jeremi/Bureau/Documents/cour/dev%20web/projet/amiva/tests/e2e/02-navigation-liens.spec.js)                               |     2 |       2 |       0 | Réussi |
| 3  | [03-tris-coherence.spec.js](file:///home/jeremi/Bureau/Documents/cour/dev%20web/projet/amiva/tests/e2e/03-tris-coherence.spec.js)                                   |     2 |       2 |       0 | Réussi |
| 4  | [04-agences-crud.spec.js](file:///home/jeremi/Bureau/Documents/cour/dev%20web/projet/amiva/tests/e2e/04-agences-crud.spec.js)                                       |     1 |       1 |       0 | Réussi |
| 5  | [05-biens-crud.spec.js](file:///home/jeremi/Bureau/Documents/cour/dev%20web/projet/amiva/tests/e2e/05-biens-crud.spec.js)                                           |     1 |       1 |       0 | Réussi |
| 6  | [06-atelier-ia-prestations.spec.js](file:///home/jeremi/Bureau/Documents/cour/dev%20web/projet/amiva/tests/e2e/06-atelier-ia-prestations.spec.js)                   |     1 |       1 |       0 | Réussi |
| 7  | [07-tags-relation-nn.spec.js](file:///home/jeremi/Bureau/Documents/cour/dev%20web/projet/amiva/tests/e2e/07-tags-relation-nn.spec.js)                               |     1 |       1 |       0 | Réussi |
| 8  | [08-mise-en-avant.spec.js](file:///home/jeremi/Bureau/Documents/cour/dev%20web/projet/amiva/tests/e2e/08-mise-en-avant.spec.js)                                     |     1 |       1 |       0 | Réussi |
| 9  | [09-connexion-schema.spec.js](file:///home/jeremi/Bureau/Documents/cour/dev%20web/projet/amiva/tests/e2e/09-connexion-schema.spec.js)                               |     1 |       1 |       0 | Réussi |
| 10 | [10-robustesse-erreurs.spec.js](file:///home/jeremi/Bureau/Documents/cour/dev%20web/projet/amiva/tests/e2e/10-robustesse-erreurs.spec.js)                           |     2 |       2 |       0 | Réussi |
| 11 | [11-securite-injection-sql.spec.js](file:///home/jeremi/Bureau/Documents/cour/dev%20web/projet/amiva/tests/e2e/11-securite-injection-sql.spec.js)                   |     4 |       4 |       0 | Réussi |
| 12 | [12-ui-ux-responsive-perf.spec.js](file:///home/jeremi/Bureau/Documents/cour/dev%20web/projet/amiva/tests/e2e/12-ui-ux-responsive-perf.spec.js)                     |     3 |       3 |       0 | Réussi |
| 13 | [13-auth-permissions-api.spec.js](file:///home/jeremi/Bureau/Documents/cour/dev%20web/projet/amiva/tests/e2e/13-auth-permissions-api.spec.js)                       |     2 |       2 |       0 | Réussi |
| 14 | [14-cas-limites-validations.spec.js](file:///home/jeremi/Bureau/Documents/cour/dev%20web/projet/amiva/tests/e2e/14-cas-limites-validations.spec.js)                 |     2 |       2 |       0 | Réussi |
| 15 | [15-inventaire-complet-seed.spec.js](file:///home/jeremi/Bureau/Documents/cour/dev%20web/projet/amiva/tests/e2e/15-inventaire-complet-seed.spec.js)                 |   102 |     102 |       0 | Réussi |
| 16 | [16-navigation-exhaustive.spec.js](file:///home/jeremi/Bureau/Documents/cour/dev%20web/projet/amiva/tests/e2e/16-navigation-exhaustive.spec.js)                     |    20 |      20 |       0 | Réussi |
| 17 | [17-agences-validations-detaillees.spec.js](file:///home/jeremi/Bureau/Documents/cour/dev%20web/projet/amiva/tests/e2e/17-agences-validations-detaillees.spec.js)   |     8 |       8 |       0 | Réussi |
| 18 | [18-biens-validations-detaillees.spec.js](file:///home/jeremi/Bureau/Documents/cour/dev%20web/projet/amiva/tests/e2e/18-biens-validations-detaillees.spec.js)       |    10 |      10 |       0 | Réussi |
| 19 | [19-atelier-tags-schema-erreurs.spec.js](file:///home/jeremi/Bureau/Documents/cour/dev%20web/projet/amiva/tests/e2e/19-atelier-tags-schema-erreurs.spec.js)         |     4 |       4 |       0 | Réussi |
| 20 | [20-couverture-api-et-pages.spec.js](file:///home/jeremi/Bureau/Documents/cour/dev%20web/projet/amiva/tests/e2e/20-couverture-api-et-pages.spec.js)                 |   261 |     261 |       0 | Réussi |
| 21 | [21-couverture-securite-nav-matrice.spec.js](file:///home/jeremi/Bureau/Documents/cour/dev%20web/projet/amiva/tests/e2e/21-couverture-securite-nav-matrice.spec.js) |   182 |     182 |       0 | Réussi |

