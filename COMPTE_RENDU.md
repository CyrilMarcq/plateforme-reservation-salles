# Compte rendu – Plateforme de réservation de salles

**Binôme :** Romain Desreumaux (`@romdx59`) · Lohan Poulain (`@LohanCode`)
**Dépôt :** https://github.com/romdx59/plateforme-reservation-salles
**Projet de départ :** https://github.com/CyrilMarcq/plateforme-reservation-salles

| Évolution | Responsable | Branche |
|---|---|---|
| 1 – Recherche de disponibilités | Romain | `feature/recherche-disponibilites` |
| 2 – Gestion des réservations | Lohan | `feature/gestion-reservations` |

---

## Mission 1 – Organisation du développement

Les règles détaillées sont dans [`CONTRIBUTING.md`](CONTRIBUTING.md). Résumé des choix et de leurs raisons :

| Besoin | Choix | Pourquoi |
|---|---|---|
| Gestion des versions du code | Git, dépôt de référence sur GitHub | Historique complet, travail hors ligne, PR, Actions et Releases intégrées au même outil. |
| Identification des contributions | `user.name` / `user.email` liés au compte GitHub de chacun ; messages au format *Conventional Commits* | `git log`, `git blame` et l'onglet *Contributors* attribuent chaque ligne à son auteur ; le préfixe (`feat`, `fix`, `test`…) indique la nature du changement. |
| Coexistence de plusieurs développements | **GitHub Flow** : `main` + une branche courte par sujet (`feature/…`, `fix/…`, `docs/…`) | Chaque évolution avance isolément ; modèle simple adapté à 2 développeurs et à une seule version en production (Git Flow, avec `develop` / `release` / `hotfix`, serait surdimensionné). |
| Validation des modifications | Pull Request obligatoire avec revue du partenaire et modèle de PR | Chaque changement est relu, commenté, corrigé puis approuvé ou refusé ; la discussion reste tracée sur GitHub. |
| Prévention des intégrations non maîtrisées | Protection de `main` (PR + 1 approbation + CI verte + branche à jour, pas de push forcé), `npm test` avant chaque push | La règle n'est plus seulement une convention : GitHub bloque techniquement la fusion d'un code non relu ou en échec (détaillé en mission 5). |
| Fusion | *Merge commit* (pas de squash) | Conserve les commits individuels de chaque auteur et le numéro de la PR dans l'historique. |
| Fins de ligne | `.gitattributes` (`eol=lf`) | L'équipe travaille sous Windows : on évite des diffs et conflits dus uniquement aux CRLF. |

### Mise en place réalisée

1. Fork du projet enseignant vers `romdx59/plateforme-reservation-salles`, partenaire ajouté comme *collaborator*.
2. Configuration de l'identité Git de chaque membre.
3. Ajout de `CONTRIBUTING.md`, du modèle `.github/pull_request_template.md` et de `.gitattributes` via une première Pull Request relue par le partenaire.
4. Protection de la branche `main` (captures/paramètres : voir mission 5).

---

## Mission 2 – Évolution de l'application

### Évolution 1 – Recherche de disponibilités (Romain)

_À compléter._

### Évolution 2 – Gestion des réservations (Lohan)

Depuis la page d'accueil, un formulaire permet de créer une réservation. Chaque réservation de la liste peut être modifiée (le formulaire se remplit avec ses valeurs) ou annulée (après confirmation). Les erreurs renvoyées par l'API sont affichées sous le formulaire.

| Route | Rôle | Réponses |
|---|---|---|
| `POST /api/reservations` | Créer | 201, 400, 409 |
| `PUT /api/reservations/:id` | Modifier | 200, 400, 404, 409 |
| `DELETE /api/reservations/:id` | Annuler | 200, 404 |

400 : données invalides, JSON mal formé ou identifiant non numérique · 404 : réservation inconnue · 405 : méthode non prévue · 409 : créneau déjà pris.

**Règles métier et cas limites**

- Tous les champs sont obligatoires ; un intitulé composé uniquement d'espaces est refusé ; l'intitulé fait 100 caractères au plus.
- La salle (`roomId`, entier) doit exister.
- La date doit exister : `2026-02-30` est refusée, le 29 février n'est accepté que les années bissextiles.
- Les heures sont au format `HH:MM` et la fin est strictement après le début.
- Le contact doit être une adresse e-mail.
- Une salle ne peut pas avoir deux réservations qui se chevauchent le même jour. Deux créneaux qui se suivent (09:00-12:00 puis 12:00-14:00) sont acceptés.
- Lors d'une modification, la réservation n'est pas considérée en conflit avec elle-même.
- Les champs inconnus sont ignorés : impossible d'imposer un `id`.

**Choix techniques**

| Choix | Raison |
|---|---|
| Règles métier dans `src/reservations.js`, sous forme de fonctions qui renvoient un nouveau tableau | Testables sans serveur ni fichier ; `data/reservations.json` n'est réécrit que si toutes les vérifications passent. |
| Routes dans `src/api-reservations.js` | `server.js` ne contient qu'un appel, ce qui limite les zones modifiées en commun avec la recherche. |
| Réutilisation de `estDateValide`, `estHeureValide` et `creneauxSeChevauchent` de `src/disponibilites.js` | Une seule définition du chevauchement pour la recherche et la réservation : les deux évolutions ne peuvent pas diverger. |
| Nouvel identifiant = plus grand identifiant + 1 | Le nombre de réservations + 1 donnerait un doublon après une annulation. |
| Annulation = suppression | Le créneau redevient immédiatement disponible dans la recherche. |
| Dossier de données configurable (`DATA_DIR`) | Les tests travaillent sur une copie temporaire et ne modifient jamais `data/`. |
| Interface dans `public/reservations.js` | Le code de la page d'accueil et celui de la recherche ne sont pas modifiés. |

**Vérifications automatisées** (`npm test`)

- `test/reservations.test.js` : 26 tests sur les règles métier et les cas limites.
- `test/api.test.js` : 10 tests sur les routes (codes de réponse, enregistrement, routes du projet de départ toujours disponibles), sur une copie temporaire des données.

Avec les tests de la recherche, `npm test` exécute 73 tests.

**Traçabilité** : commits `feat`, `test`, `refactor` et `docs` de Lohan sur `feature/gestion-reservations` (`git log --author="Lohan"`).

## Mission 3 – Collaboration et intégration

### Revue de la PR #3 (recherche de disponibilités)

Lohan a relu la PR #3 et demandé deux corrections (*Request changes*) :

- la route `GET /api/rooms/available` n'était pas documentée dans le README ;
- la recherche ne retenait que les salles de capacité exactement égale à la demande : pour 10 personnes, aucune salle n'était proposée alors qu'Atlas en accueille 12.

Romain a corrigé (`3114ceb`, `af8db8e`), puis la PR a été approuvée et fusionnée par un *merge commit* (`0d7dded`).

### Gestion d'un conflit

Les deux évolutions ont été développées en parallèle à partir du même `main`. Elles modifiaient toutes les deux :

- le début de `server.js` : import de la recherche, `PUBLIC_DIR` et `CONTENT_TYPES` pour servir les fichiers statiques (Romain) ; import de l'API des réservations et `DATA_DIR` (Lohan) ;
- la liste « API disponible » du `README.md`.

Après la fusion de la PR #3, l'intégration de `main` dans `feature/gestion-reservations` (`git merge origin/main`) a provoqué un conflit dans ces deux fichiers.

**Résolution :** les modifications étaient complémentaires, pas contradictoires. Dans `server.js`, les deux imports et toutes les constantes ont été conservés. Dans le README, la liste contient les routes des deux évolutions, suivie de la section détaillée de la recherche et d'une section sur la gestion des réservations. `npm test` a ensuite été relancé : 73 tests réussis.

**Trace :** commit de fusion `90c464c` (« merge: intégrer la recherche de disponibilités et résoudre les conflits dans server.js et README.md »), visible avec `git log --graph`.

### Revue de la PR de gestion des réservations

_À compléter._

## Mission 4 – Automatisation des contrôles

_À compléter (workflow GitHub Actions, run en échec, run réussi)._

## Mission 5 – Sécurisation du processus

_À compléter (règles de protection de `main` et leurs limites)._

## Mission 6 – Livraison d'une version

_À compléter (tag, Release GitHub, stratégie SemVer)._

---

## Difficultés rencontrées

_À compléter._

## Analyse et justification

1. **Avantages et limites de l'organisation de branches retenue**
   _À compléter._
2. **Pourquoi une revue de code reste nécessaire malgré les tests automatisés**
   _À compléter._
3. **Causes possibles d'un conflit Git et précautions**
   _À compléter._
4. **Contrôles sur le poste du développeur vs contrôles en CI**
   _À compléter._
5. **Risques d'une CI fonctionnelle sans protection de la branche principale**
   _À compléter._
6. **Retrouver l'origine d'une modification et identifier les versions livrées**
   _À compléter._
7. **Améliorations pour une équipe plus importante**
   _À compléter._
