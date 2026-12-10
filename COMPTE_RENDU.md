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
3. Ajout de `CONTRIBUTING.md`, du modèle `.github/pull_request_template.md` et de `.gitattributes` via une première Pull Request ([#1](https://github.com/romdx59/plateforme-reservation-salles/pull/1)), fusionnée par le partenaire.
4. Protection de la branche `main` par une règle GitHub (*ruleset* `protection-main`), active depuis le 10/12/2026 : voir mission 5.

---

## Mission 2 – Évolution de l'application

Chaque évolution est développée par un seul membre, sur sa propre branche, et intégrée par Pull Request. L'historique de chaque branche permet de retrouver le travail de son auteur :

```bash
git log --oneline --author="Romain Desreumaux"
git log --oneline --author="Lohan Poulain"
```

### Évolution 1 – Recherche de disponibilités (Romain)

**Branche :** `feature/recherche-disponibilites` · **Pull Request :** [#3](https://github.com/romdx59/plateforme-reservation-salles/pull/3) · **Fusion :** [`0d7dded`](https://github.com/romdx59/plateforme-reservation-salles/commit/0d7dded)

#### Ce qui a été réalisé

| Élément | Fichier | Rôle |
|---|---|---|
| Logique métier | `src/disponibilites.js` | Validation des critères, détection des chevauchements, filtrage et tri des salles. Module indépendant de HTTP pour pouvoir être testé seul. |
| Route API | `server.js` | `GET /api/rooms/available?date=&start=&end=&capacity=` : `200` avec la liste des salles, `400` avec le détail des erreurs. |
| Interface | `public/recherche.html`, `public/recherche.js` | Formulaire de recherche, accessible depuis l'accueil par le bloc « Rechercher une salle ». Réutilise `style.css` sans le modifier. |
| Tests | `test/disponibilites.test.js`, `test/api-disponibilites.test.js`, `test/disponibilites-reference.test.js` | Règles métier, route HTTP et comparaison avec un calcul de référence. |
| Documentation | `README.md` | Paramètres, règles, codes de réponse et exemple de la route. |

`server.js` a aussi été corrigé pour servir les fichiers de `public/` : dans le projet de départ, `app.js` et `style.css` renvoyaient une erreur 404 et la page d'accueil restait bloquée sur « Chargement… ». Le serveur n'écoute le port que s'il est lancé directement (`require.main === module`), ce qui permet aux tests de le démarrer sur un port libre.

#### Règles métier retenues

- **Chevauchement :** deux créneaux se chevauchent si l'un commence avant que l'autre se termine (`debutA < finB && debutB < finA`). Deux créneaux qui se touchent (09:00–12:00 puis 12:00–14:00) **ne se chevauchent pas** : une salle libérée à midi peut être réservée à midi.
- **Filtres facultatifs et combinables :**

| Filtres renseignés | Salles retenues |
|---|---|
| Aucun | Toutes les salles |
| Date seule | Salles sans aucune réservation ce jour-là |
| Date + heure de début | Salles libres de cette heure à la fin de la journée |
| Date + heure de fin | Salles libres du début de la journée à cette heure |
| Heures sans date | Salles libres sur ce créneau, quel que soit le jour |
| Capacité | Salles d'**au moins** cette capacité |

- **Tri :** par capacité croissante, pour proposer d'abord la salle la plus adaptée et éviter de bloquer une grande salle pour un petit groupe.

#### Cas limites traités

| Cas | Comportement |
|---|---|
| Date inexistante (`2026-02-30`) ou mal formée (`10/11/2026`) | Refus `400` |
| Heure hors format (`24:00`, `9:00`, `09:60`) | Refus `400` |
| Heure de fin égale ou antérieure à l'heure de début | Refus `400` |
| Capacité `0`, négative, décimale, non numérique | Refus `400` |
| Capacité écrite `0x10` ou `1e1` (acceptée à tort par `Number()`, qui la lit comme 16 ou 10) | Refus `400` : seuls les chiffres sont acceptés |
| Heure de réservation stockée sans zéro initial (`9:00`) | Les heures sont converties en minutes avant comparaison, au lieu d'être comparées comme du texte (`"9:00" > "10:00"`) |
| Identifiant de salle stocké en texte (`"1"`) | Comparé comme un nombre, la salle reste bloquée |
| Réponses du serveur arrivant dans le désordre, double clic | La page annule la recherche précédente et ignore les réponses obsolètes |

#### Vérifications automatisées

La recherche est couverte par **37 tests** (`node:test`, sans dépendance externe), exécutés par `npm test` :

- **Règles métier :** validation de chaque filtre, chevauchement partiel, total ou bord à bord, filtres seuls ou combinés, capacité à la limite (23, 24, 25 pour une salle de 24 places), données mal formées.
- **Route HTTP :** le serveur est démarré sur un port libre, puis on vérifie les réponses `200` et `400`, les fichiers statiques servis et le refus d'un chemin hors du dossier `public/`.
- **Test de référence :** la recherche est comparée, sur plus de 1 000 combinaisons de filtres et les données réelles du dossier `data/`, à un calcul indépendant qui marque minute par minute les périodes occupées. Ce test sert à détecter les faux résultats que des exemples choisis à la main auraient pu manquer.

Limite connue : le comportement de la page (actualisation à la saisie, réponses obsolètes ignorées) a été vérifié manuellement dans le navigateur mais n'est pas couvert par `npm test`, qui nécessiterait un outil de test de navigateur.

#### Historique de la branche

| Commit | Message |
|---|---|
| [`bcb89db`](https://github.com/romdx59/plateforme-reservation-salles/commit/bcb89db) | feat(recherche): ajouter la recherche de salles disponibles avec ses tests |
| [`d4ae96b`](https://github.com/romdx59/plateforme-reservation-salles/commit/d4ae96b) | feat(recherche): exposer la route GET /api/rooms/available et servir les fichiers statiques |
| [`8dadb45`](https://github.com/romdx59/plateforme-reservation-salles/commit/8dadb45) | feat(recherche): ajouter la page de recherche de disponibilites |
| [`7869e30`](https://github.com/romdx59/plateforme-reservation-salles/commit/7869e30) | feat(recherche): ajouter un lien vers la recherche depuis l'accueil |
| [`5c31fb7`](https://github.com/romdx59/plateforme-reservation-salles/commit/5c31fb7) | fix(recherche): filtres facultatifs, capacite exacte et comparaison fiable des creneaux |
| [`8b5e7d8`](https://github.com/romdx59/plateforme-reservation-salles/commit/8b5e7d8) | fix(recherche): actualiser les resultats a la saisie et ignorer les reponses obsoletes |
| [`3114ceb`](https://github.com/romdx59/plateforme-reservation-salles/commit/3114ceb) | fix(recherche): retenir les salles d'une capacite au moins egale a la demande *(suite à la revue)* |
| [`af8db8e`](https://github.com/romdx59/plateforme-reservation-salles/commit/af8db8e) | docs(recherche): documenter la route GET /api/rooms/available *(suite à la revue)* |

### Évolution 2 – Gestion des réservations (Lohan)

**Branche :** `feature/gestion-reservations` · **Pull Request :** [#5](https://github.com/romdx59/plateforme-reservation-salles/pull/5) · **Fusion :** [`61018bd`](https://github.com/romdx59/plateforme-reservation-salles/commit/61018bd)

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

### Processus de proposition et de revue

Aucune modification n'est poussée directement sur `main`. Le cycle suivi pour chaque contribution est décrit dans `CONTRIBUTING.md` :

1. L'auteur développe sur une branche dédiée, lance `npm test`, puis pousse la branche.
2. Il ouvre une **Pull Request** vers `main` à partir du modèle `.github/pull_request_template.md` (objet, comment tester, points d'attention) et désigne son partenaire comme *reviewer*.
3. Le relecteur **examine** le diff (onglet *Files changed*) et **formule des observations** directement sur les lignes concernées.
4. Il conclut sa revue par **Request changes** (corrections exigées), **Comment** ou **Approve**.
5. L'auteur **corrige** par de nouveaux commits sur la même branche ; la PR se met à jour. Il répond à chaque commentaire en citant le commit de correction, puis la conversation est marquée comme résolue.
6. Après approbation, la PR est fusionnée par *merge commit*, avec le titre généré par GitHub (`Merge pull request #N from …`), qui conserve le numéro de la PR dans `git log`.
7. Une contribution jugée non conforme est **refusée** : la PR est fermée sans fusion, avec un commentaire qui explique pourquoi.

Règle retenue : chaque membre relit le travail de l'autre (Lohan les PR de Romain, Romain celles de Lohan). Le tableau ci-dessous montre dans quelle mesure elle a été appliquée.

### Traces des revues et des intégrations

| PR | Auteur | Relecteur | Déroulé | Résultat |
|---|---|---|---|---|
| [#1](https://github.com/romdx59/plateforme-reservation-salles/pull/1) – organisation du développement | Romain | — | Fusionnée par Lohan, sans revue enregistrée sur GitHub | Fusionnée : [`459f72e`](https://github.com/romdx59/plateforme-reservation-salles/commit/459f72e) |
| [#2](https://github.com/romdx59/plateforme-reservation-salles/pull/2) – version de Node dans `engines` | Romain | — | Fusionnée par Lohan, sans revue enregistrée sur GitHub | Fusionnée : [`5c39fec`](https://github.com/romdx59/plateforme-reservation-salles/commit/5c39fec) |
| [#3](https://github.com/romdx59/plateforme-reservation-salles/pull/3) – recherche de disponibilités | Romain | Lohan | Revue envoyée avec l'option *Comment* : 2 observations sur des lignes du diff, corrigées par 2 commits (détail ci-dessous) ; pas d'approbation enregistrée | Fusionnée par Lohan : [`0d7dded`](https://github.com/romdx59/plateforme-reservation-salles/commit/0d7dded) |
| [#4](https://github.com/romdx59/plateforme-reservation-salles/pull/4) – compte rendu des missions 2 et 3 | Romain | — | Fusionnée par Lohan, sans revue enregistrée sur GitHub | Fusionnée : [`f1c0360`](https://github.com/romdx59/plateforme-reservation-salles/commit/f1c0360) |
| [#5](https://github.com/romdx59/plateforme-reservation-salles/pull/5) – gestion des réservations | Lohan | — | Deux conflits résolus sur la branche (voir « Gestion des conflits ») ; fusionnée par Romain, sans revue humaine (voir ci-dessous) | Fusionnée : [`61018bd`](https://github.com/romdx59/plateforme-reservation-salles/commit/61018bd) |
| [#6](https://github.com/romdx59/plateforme-reservation-salles/pull/6) – corrections du compte rendu | Lohan | — | Fusionnée par Romain, sans *Approve* enregistré | Fusionnée : [`bb50666`](https://github.com/romdx59/plateforme-reservation-salles/commit/bb50666) |
| [#7](https://github.com/romdx59/plateforme-reservation-salles/pull/7) – intégration continue | Romain | — | Fusionnée par Lohan, sans revue enregistrée sur GitHub | Fusionnée : [`8056f94`](https://github.com/romdx59/plateforme-reservation-salles/commit/8056f94) |
| [#8](https://github.com/romdx59/plateforme-reservation-salles/pull/8) – intégration continue (seconde version) | Lohan | Romain | **Contribution refusée** : doublon de la PR #7, déjà fusionnée, dont les contrôles étaient plus complets (`npm run check` vérifie aussi les données). Fermée par Romain, sans commentaire explicatif sur GitHub. | Fermée sans fusion |
| [#9](https://github.com/romdx59/plateforme-reservation-salles/pull/9), [#10](https://github.com/romdx59/plateforme-reservation-salles/pull/10), [#11](https://github.com/romdx59/plateforme-reservation-salles/pull/11) – démonstration de la CI | Romain | — | Anomalie volontaire, correction incomplète, puis correction complète (voir mission 4) | Fermées sans fusion : aucune modification à intégrer |
| [#12](https://github.com/romdx59/plateforme-reservation-salles/pull/12) – compte rendu de la mission 4 | Romain | — | Fusionnée par Lohan, sans revue enregistrée, quelques minutes avant l'activation de la protection de `main` | Fusionnée : [`70cd5f5`](https://github.com/romdx59/plateforme-reservation-salles/commit/70cd5f5) |

**Constat :** toutes les modifications de `main` sont bien passées par une Pull Request (`git log --first-parent main` ne contient que des fusions de PR, après le commit initial de l'enseignant). En revanche, seule la PR #3 porte une revue sur GitHub, sans approbation. Les PR #1, #2, #4, #5, #6, #7 et #12 ont été fusionnées sans approbation enregistrée : sans protection de `main`, GitHub ne l'empêchait pas. La règle « une approbation avant la fusion » n'était donc qu'une convention. Depuis l'activation de la protection (mission 5), elle est imposée techniquement.

#### Exemple détaillé : revue de la PR #3

Lohan a formulé deux observations sur des lignes du diff, dans une revue envoyée avec l'option *Comment* ([voir la revue](https://github.com/romdx59/plateforme-reservation-salles/pull/3#pullrequestreview-6286803951)) :

| Observation de Lohan | Correction | Commit |
|---|---|---|
| Sur `server.js` : la route `/api/rooms/available` n'est pas documentée dans la section « API disponible » du README. | Ajout de la route et d'une section décrivant paramètres, règles, réponses et exemple. | [`af8db8e`](https://github.com/romdx59/plateforme-reservation-salles/commit/af8db8e) |
| Sur `src/disponibilites.js` : seules les salles de capacité **exactement** égale sont proposées ; pour 10 personnes, aucune salle n'est trouvée alors qu'Atlas (12 places) convient. Il faudrait une capacité au moins égale. | La capacité devient un minimum ; les résultats restent triés par capacité croissante. Test ajouté pour le cas « 10 personnes ». | [`3114ceb`](https://github.com/romdx59/plateforme-reservation-salles/commit/3114ceb) |

Cette revue a modifié une règle métier : la règle « capacité exacte », couverte par des tests qui passaient, a été jugée incorrecte du point de vue de l'utilisateur. Les tests vérifient que le code fait ce qui a été décidé ; la revue vérifie que ce qui a été décidé est juste.

Romain a corrigé par deux commits, sans répondre aux commentaires sur GitHub. Lohan a ensuite fusionné la PR par un *merge commit* ([`0d7dded`](https://github.com/romdx59/plateforme-reservation-salles/commit/0d7dded)), sans approbation formelle (*Approve*). Pour une trace complète, il aurait fallu conclure la revue par *Request changes*, répondre à chaque commentaire en citant le commit de correction, puis approuver avant de fusionner, comme le prévoit le processus ci-dessus.

### Gestion des conflits

#### Conflit 1 : code de la recherche et des réservations

Les deux évolutions ont été développées en parallèle à partir du même `main`. Elles modifiaient toutes les deux :

- le début de `server.js` : import de la recherche, `PUBLIC_DIR` et `CONTENT_TYPES` pour servir les fichiers statiques (Romain) ; import de l'API des réservations et `DATA_DIR` (Lohan) ;
- la liste « API disponible » du `README.md`.

Après la fusion de la PR #3, l'intégration de `main` dans `feature/gestion-reservations` (`git merge origin/main`) a provoqué un conflit dans ces deux fichiers.

**Résolution :** les modifications étaient complémentaires, pas contradictoires. Dans `server.js`, les deux imports et toutes les constantes ont été conservés. Dans le README, la liste contient les routes des deux évolutions, suivie de la section détaillée de la recherche et d'une section sur la gestion des réservations. `npm test` a ensuite été relancé : 73 tests réussis.

**Trace :** commit de fusion [`90c464c`](https://github.com/romdx59/plateforme-reservation-salles/commit/90c464c) (« merge: intégrer la recherche de disponibilités et résoudre les conflits dans server.js et README.md »), visible avec `git log --graph`.

#### Conflit 2 : compte rendu rédigé en parallèle

Alors que la PR #5 était ouverte, la PR #4 (compte rendu des missions 2 et 3, rédigé par Romain) a été fusionnée dans `main`. Les deux branches avaient rempli les mêmes sections de `COMPTE_RENDU.md` : GitHub a refusé la fusion de la PR #5 (*We couldn't merge this pull request*).

**Résolution :** par Romain, avec `git merge origin/main` sur `feature/gestion-reservations`. Les deux versions étaient complémentaires : chacun avait détaillé sa propre évolution et laissé l'autre « à compléter ». Ont été conservés : la description de l'évolution 1 et le processus de revue venant de `main`, la description de l'évolution 2 et le récit du premier conflit venant de la branche de Lohan. Les passages « à compléter » devenus obsolètes ont été supprimés. `npm test` a été relancé avant de valider.

**Trace :** commit de fusion [`b12d493`](https://github.com/romdx59/plateforme-reservation-salles/commit/b12d493) (« merge: integrer main dans gestion-reservations et resoudre le conflit du compte rendu »), puis fusion de la PR #5 ([`61018bd`](https://github.com/romdx59/plateforme-reservation-salles/commit/61018bd)).

Au même moment, Lohan avait résolu ce conflit de son côté. Son `git push` a été refusé (*fetch first*), car la branche distante contenait déjà la résolution de Romain. Sa version a été abandonnée au lieu d'être imposée par un `git push --force`, qui aurait effacé le travail de Romain. Deux personnes qui travaillent sur la même branche sans se prévenir font le travail en double.

Visualisation : `git log --oneline --graph --all`

### Revue de la PR de gestion des réservations

La PR #5 a été fusionnée par Romain sans revue humaine. Seule la revue automatique de Copilot avait été déclenchée, par un réglage du dépôt, et elle a échoué faute de quota. L'évolution 2 n'a donc été vérifiée que par ses 36 tests et par les essais manuels de son auteur. Comme pour les PR #1, #2 et #4, la protection de `main` (mission 5) aurait bloqué cette fusion tant qu'une approbation manquait.

## Mission 4 – Automatisation des contrôles

**Mise en place :** PR [#7](https://github.com/romdx59/plateforme-reservation-salles/pull/7), fusionnée en [`8056f94`](https://github.com/romdx59/plateforme-reservation-salles/commit/8056f94) · **Workflow :** [`.github/workflows/ci.yml`](.github/workflows/ci.yml) · **Historique des exécutions :** [onglet Actions](https://github.com/romdx59/plateforme-reservation-salles/actions/workflows/ci.yml)

### Contrôles retenus

L'application est en Node.js et **n'a aucune dépendance externe**. Les contrôles n'utilisent donc que ce que fournit Node, sans outil supplémentaire à installer ni à maintenir.

| Étape du workflow | Commande | Ce qui est vérifié | Pourquoi ce contrôle |
|---|---|---|---|
| Syntaxe | `npm run check` ([`scripts/verifier.js`](scripts/verifier.js)) | `node --check` sur **tous** les fichiers `.js` du dépôt | Les fichiers de `public/` (`app.js`, `recherche.js`, `reservations.js`) ne sont chargés par aucun test : une erreur de syntaxe y casserait l'interface sans être détectée autrement. |
| Cohérence des données | `npm run check` | `data/*.json` est un JSON valide, identifiants uniques, capacités entières positives, chaque réservation valide (salle existante, date réelle, heures, e-mail), **aucune réservation en chevauchement** | L'API écrit dans `data/reservations.json` : un fichier abîmé ou une réservation de test commitée par erreur casserait l'application. Le script réutilise les règles de `src/reservations.js` et `src/disponibilites.js` au lieu d'en écrire d'autres. |
| Tests automatisés | `npm test` | 73 tests `node:test` : règles métier de la recherche et des réservations, routes HTTP, comparaison avec un calcul de référence | Détecter les régressions sur les règles métier, au cœur du sujet. |
| Versions de Node | matrice `20` et `22` | Les contrôles sont exécutés sur les deux versions | Le `package.json` annonce `"node": ">=20"` : on vérifie la version minimale et une version plus récente. |

La syntaxe est vérifiée **avant** de charger le code : une erreur de syntaxe produit un message clair (« Syntaxe invalide dans src/disponibilites.js ») au lieu d'un plantage du script.

**Contrôles écartés :**
- **ESLint** ajouterait une dépendance et une configuration à maintenir, pour un gain limité sur un projet de cette taille.
- **Une mesure de couverture** n'est pas fiable sur la partie navigateur, qui n'est pas testée automatiquement.

### Déclenchement

```yaml
on:
  push:
    branches: ["**"]
  pull_request:
    branches: [main]
  workflow_dispatch:
```

- **À chaque push, sur toutes les branches :** le développeur est prévenu dès qu'il pousse, avant même d'ouvrir une Pull Request.
- **À chaque Pull Request vers `main` :** le résultat s'affiche dans la PR, à côté du bouton de fusion. C'est ce résultat que la protection de `main` exige (mission 5).
- **Manuellement** (`workflow_dispatch`) : depuis l'onglet Actions, pour relancer les contrôles sans nouveau commit.

`permissions: contents: read` limite les droits du workflow à la lecture du code. `concurrency` annule un run devenu inutile quand un nouveau commit est poussé sur la même branche.

Les mêmes commandes sont lancées en local avant chaque push (`npm run check` puis `npm test`), comme le prévoient `CONTRIBUTING.md` et le modèle de PR.

### Démonstration : anomalie détectée, échec, puis retour à un état valide

La démonstration a été faite sur une branche dédiée, `demo/anomalie-ci`, avec successivement les PR [#9](https://github.com/romdx59/plateforme-reservation-salles/pull/9), [#10](https://github.com/romdx59/plateforme-reservation-salles/pull/10) et [#11](https://github.com/romdx59/plateforme-reservation-salles/pull/11). Chaque ligne du tableau renvoie à l'exécution déclenchée par le push du commit.

| Étape | Commit | Résultat de la CI |
|---|---|---|
| 1. Anomalie volontaire : dans `creneauxSeChevauchent`, les deux `<` remplacés par `<=` (deux créneaux qui se touchent sont alors considérés en conflit) | [`43fe415`](https://github.com/romdx59/plateforme-reservation-salles/commit/43fe415) | ❌ **Échec** : [exécution 48640939916](https://github.com/romdx59/plateforme-reservation-salles/actions/runs/48640939916) |
| 2. Correction **incomplète** : seule la première comparaison est rétablie, `debutB <= finA` reste | [`16a2c48`](https://github.com/romdx59/plateforme-reservation-salles/commit/16a2c48) | ❌ **Échec** : [exécution 48641376943](https://github.com/romdx59/plateforme-reservation-salles/actions/runs/48641376943) |
| 3. Commit erroné : le compte rendu est ajouté sur la branche de démo, la ligne fautive n'est pas modifiée | [`18b9bc0`](https://github.com/romdx59/plateforme-reservation-salles/commit/18b9bc0) | ❌ **Échec** : [exécution 48642553934](https://github.com/romdx59/plateforme-reservation-salles/actions/runs/48642553934) |
| 4. Correction complète : `return debutA < finB && debutB < finA;` (le compte rendu est aussi retiré de la branche) | [`87a97df`](https://github.com/romdx59/plateforme-reservation-salles/commit/87a97df) | ✅ **Succès** : [exécution 48645063046](https://github.com/romdx59/plateforme-reservation-salles/actions/runs/48645063046) |

**Déclenchement automatique :** chaque run a été lancé par le simple `git push`, sans action manuelle.

**Détection de l'anomalie :** `npm run check` passe (la syntaxe et les données sont correctes), mais `npm test` signale **6 tests en échec sur 73** :

- `creneauxSeChevauchent autorise deux créneaux qui se touchent`
- `une salle libérée juste avant le créneau est disponible`
- `une heure de début seule cherche jusqu'à la fin de la journée`
- `une heure de fin seule cherche depuis le début de la journée`
- `la recherche donne le même résultat qu'un calcul minute par minute, quels que soient les filtres renseignés`
- `accepte un créneau qui commence à la fin d'un autre` (tests de la gestion des réservations)

Comme la gestion des réservations réutilise la règle de chevauchement de la recherche, une seule ligne modifiée casse **les deux évolutions**, et les tests des deux côtés le détectent.

**Échec du processus :** l'étape « Lancer les tests » se termine avec un code d'erreur, le run est marqué en échec sous Node 20 et Node 22, et la PR #9 affiche une croix rouge à côté du bouton de fusion.

**Une correction incomplète est refusée :** la première correction (`16a2c48`) ne rétablissait qu'une des deux comparaisons. Elle semblait suffisante à la relecture rapide du diff, mais la CI est restée en échec : `debutB <= finA` suffit encore à considérer comme conflictuels deux créneaux qui se suivent. C'est précisément le rôle d'un contrôle automatique : ne pas se fier à l'impression que le problème est réglé.

**Retour à un état valide :** après la correction complète (`87a97df`), un nouveau run se lance automatiquement et réussit (73 tests sur 73). La branche `demo/anomalie-ci` est alors identique à `main`. Les PR #9, #10 et #11 ont été fermées sans fusion : elles ne servaient qu'à la démonstration et n'apportaient aucune modification à intégrer.

### Limites

- La CI **signale** un échec, mais ne **bloque** pas la fusion à elle seule : c'est la protection de `main` qui rend le succès obligatoire (mission 5).
- Le comportement de l'interface (actualisation de la recherche à la saisie, formulaires de réservation) n'est pas testé automatiquement : il faudrait un outil de test de navigateur (Playwright, par exemple).
- Les tests vérifient les règles telles qu'elles ont été décidées. Une règle mal choisie passe la CI, comme la capacité « exacte » corrigée lors de la revue de la PR #3.

## Mission 5 – Sécurisation du processus

**Mécanisme :** une règle de dépôt GitHub (*ruleset*) nommée `protection-main`, active depuis le 10/12/2026 et appliquée à la branche par défaut `main`. Elle est consultable par toute personne qui lit le dépôt : [règles appliquées à `main`](https://github.com/romdx59/plateforme-reservation-salles/rules?ref=refs%2Fheads%2Fmain), ou `GET https://api.github.com/repos/romdx59/plateforme-reservation-salles/rules/branches/main`.

Une règle de dépôt a été préférée à l'ancienne « protection de branche » parce qu'elle est visible par tous les lecteurs du dépôt (donc vérifiable sans accès administrateur) et que ses exceptions sont déclarées explicitement.

### Protections mises en place

| Règle | Paramètre | Ce qu'elle empêche |
|---|---|---|
| Pull Request obligatoire | Toute modification de `main` passe par une PR | Le push direct sur la version principale, premier problème cité par l'entreprise |
| Approbation | 1 approbation ; l'auteur ne peut pas approuver sa propre PR | Une fusion sans revue du partenaire, comme les PR #1, #2, #4 à #7 et #12 avant la règle |
| Approbation périmée | Annulée si un nouveau commit est poussé | Faire approuver une version, puis pousser autre chose avant la fusion |
| Conversations | Toutes les conversations de revue doivent être résolues | Fusionner en ignorant une observation du relecteur |
| Méthode de fusion | *Merge commit* uniquement | Un *squash* ou un *rebase* qui ferait perdre les commits de chaque auteur et le numéro de la PR (choix de la mission 1) |
| Contrôles obligatoires | `Controles (Node 20)` et `Controles (Node 22)`, fournis par GitHub Actions | La fusion d'un code dont la CI échoue. Avant la règle, la PR #11 affichait un bouton de fusion actif malgré 4 contrôles en échec |
| Branche à jour | La branche doit contenir le dernier état de `main` | Des contrôles réussis sur une version ancienne de `main`, alors que le code fusionné serait différent |
| Push forcé | Interdit | La réécriture de l'historique de `main`, qui effacerait les traces des revues et des conflits |
| Suppression | Interdite | La suppression de `main` |

Seuls les contrôles envoyés par GitHub Actions sont acceptés : un statut « réussi » publié par un autre outil ne suffit pas à débloquer la fusion. Aucune exception n'est déclarée : la règle s'applique aussi au propriétaire du dépôt.

### Vérifications

**Push direct refusé.** Un commit vide, créé sur une branche jetable puis supprimée, a été poussé directement vers `main` :

```text
$ git push origin test/push-direct:main
remote: error: GH013: Repository rule violations found for refs/heads/main.
remote: - Changes must be made through a pull request.
remote: - 2 of 2 required status checks are expected.
 ! [remote rejected] test/push-direct -> main (push declined due to repository rule violations)
```

GitHub refuse le push pour deux raisons à la fois : il ne passe pas par une PR, et les deux contrôles obligatoires n'ont pas été exécutés.

**Fusion bloquée sans approbation.** La PR [#13](https://github.com/romdx59/plateforme-reservation-salles/pull/13), qui ajoute cette section, est la première soumise à la règle. À son ouverture, GitHub affichait « Review required : At least 1 approving review is required by reviewers with write access » et « Merging is blocked », avec le bouton de fusion désactivé. Juste avant l'activation de la règle, la PR #12 avait pu être fusionnée sans aucune revue. La PR #13 n'a pu être fusionnée qu'après l'approbation de Romain (voir l'onglet *Conversation* de la PR).

### Limites

- **L'administrateur garde la main.** Le propriétaire du dépôt peut modifier ou désactiver la règle, ou s'ajouter comme exception. La protection repose donc sur la confiance envers lui ; dans une équipe plus grande, les droits d'administration seraient réservés à peu de personnes.
- **À deux, l'approbation dépend d'une seule personne.** Si le partenaire est absent, rien ne peut être fusionné. Et la règle vérifie qu'une approbation existe, pas que la revue a été sérieuse.
- **Les contrôles ne valent que ce que valent les tests.** L'interface n'est pas testée automatiquement, et une règle métier mal choisie passe la CI (voir les limites de la mission 4).
- **Les contrôles obligatoires sont désignés par leur nom.** Renommer le job ou changer les versions de Node (par exemple ajouter Node 24, ou retirer Node 20, qui n'est plus maintenu) oblige à modifier la règle en même temps. Sinon, les PR restent bloquées en attendant un contrôle qui n'arrive jamais, ou la nouvelle version n'est pas exigée.
- **Le workflow peut être modifié dans une PR.** Une PR qui retire l'étape de tests de `.github/workflows/ci.yml` passerait ses propres contrôles : le relecteur doit surveiller ces fichiers. Dans une équipe plus grande, un fichier `CODEOWNERS` réserverait leur validation à des personnes désignées.
- **Seule `main` est protégée.** Sur les branches de travail, le push forcé reste possible et deux personnes peuvent pousser sur la même branche sans se prévenir, comme lors du conflit 2.
- **La branche à jour ralentit un peu les fusions.** Il faut réintégrer `main` avant chaque fusion ; c'est acceptable à deux, plus contraignant dans une grande équipe.

## Mission 6 – Livraison d'une version

**Version livrée :** [`v1.1.0`](https://github.com/romdx59/plateforme-reservation-salles/releases/tag/v1.1.0) · **Version de départ :** [`v1.0.0`](https://github.com/romdx59/plateforme-reservation-salles/tree/v1.0.0) · **Toutes les différences :** [comparaison `v1.0.0...v1.1.0`](https://github.com/romdx59/plateforme-reservation-salles/compare/v1.0.0...v1.1.0) · **Notes de version :** [`CHANGELOG.md`](CHANGELOG.md)

### Stratégie de versionnage : Semantic Versioning

Le numéro de version a la forme `MAJEUR.MINEUR.CORRECTIF`. Il indique à l'utilisateur, sans lire le code, ce qu'il risque en passant d'une version à l'autre.

| Partie | On l'augmente quand… | Exemple dans ce projet |
|---|---|---|
| MAJEUR | un changement casse la compatibilité | Changer le format de `data/*.json` ou la réponse d'une route existante, exiger Node 24 au minimum |
| MINEUR | on ajoute une fonctionnalité sans casser l'existant | Les deux évolutions : `1.0.0` → `1.1.0` |
| CORRECTIF | on corrige un défaut sans rien ajouter | Corriger une erreur dans la règle de chevauchement : `1.1.0` → `1.1.1` |

**Pourquoi `1.1.0` :**

- **Des fonctionnalités sont ajoutées :** recherche de disponibilités, gestion des réservations, nouvelles routes et nouvelle page. Un simple correctif (`1.0.1`) ne conviendrait pas.
- **Rien n'est cassé**, donc il ne s'agit pas d'une `2.0.0` :
  - les routes du projet de départ répondent comme avant ; le test « garde les routes du projet de départ » le vérifie à chaque exécution de la CI ;
  - le format des fichiers de `data/` est inchangé (`git diff v1.0.0 v1.1.0 -- data/` est vide) ;
  - la commande de démarrage reste `npm start`, et Node 20 reste le minimum : `engines` passe de `^20.0.0` à `>=20`, ce qui accepte plus de versions de Node, pas moins.

**Pourquoi un tag `v1.0.0` :** le `package.json` de l'enseignant annonçait déjà la version `1.0.0`. Le tag `v1.0.0`, posé sur son commit `4c811d1`, marque ce point de départ. Il donne une base de comparaison à la Release et au lien `v1.0.0...v1.1.0`.

### Retrouver précisément le code livré

- Le **tag annoté `v1.1.0`** est posé sur le commit de fusion de la PR de version dans `main`, une fois la CI verte. Il enregistre son auteur, sa date et un message, et désigne un commit unique : `git checkout v1.1.0` redonne exactement le code livré.
- Le champ `"version"` du `package.json` vaut `1.1.0` dans ce commit : le code se présente lui-même avec le numéro du tag.
- Le tag est posé sur `main`, qui est protégée (mission 5) : le code livré est passé par une Pull Request, une revue et les contrôles automatiques.
- La Release GitHub fournit aussi une archive du code source à ce tag.

### Comprendre les évolutions apportées

- **`CHANGELOG.md`** décrit chaque version pour un lecteur humain, en trois rubriques (*Ajouté*, *Modifié*, *Corrigé*) et une note de compatibilité. Chaque ligne renvoie à sa Pull Request.
- **La Release GitHub** reprend ces notes et ajoute la liste des Pull Requests fusionnées depuis `v1.0.0`, générée par GitHub. Chaque PR mène à sa revue, à ses commits et à leurs auteurs.
- **Le lien de comparaison** `v1.0.0...v1.1.0` montre toutes les lignes modifiées.

### Procédure suivie

1. PR de version (`chore/version-1.1.0`) : numéro dans `package.json`, `CHANGELOG.md` et cette section. Elle est fusionnée après une CI verte et l'approbation du partenaire.
2. Sur `main` à jour : `npm run check`, `npm test`, puis vérification du numéro avec `node -p "require('./package.json').version"`.
3. Création et envoi des tags :
   ```bash
   git tag -a v1.0.0 4c811d1 -m "Version de départ fournie par l'enseignant"
   git tag -a v1.1.0 -m "Version 1.1.0 : recherche de disponibilités et gestion des réservations"
   git push origin v1.0.0 v1.1.0
   ```
4. Publication de la Release `v1.1.0` sur GitHub, avec `v1.0.0` comme version précédente, les notes générées et le contenu du `CHANGELOG.md`.

### Limites

- **Un tag n'est pas protégé par défaut.** Un membre ayant les droits d'écriture peut le supprimer ou le déplacer. Une règle de dépôt sur les tags `v*` (suppression et modification interdites) rendrait les versions publiées immuables.
- **La cohérence est vérifiée à la main.** Rien ne contrôle automatiquement que le `package.json`, le `CHANGELOG.md` et le tag indiquent le même numéro : un workflow déclenché à la création d'un tag pourrait le faire.
- **Il n'y a pas d'artefact construit.** Le projet n'a pas d'étape de compilation : la Release fournit le code source, et l'application se lance avec `npm start`.

---

## Difficultés rencontrées

| Difficulté | Cause | Solution |
|---|---|---|
| `npm start` échouait avec `unknown alias: ^20.0.0` | Le gestionnaire de versions Node installé sur le poste lit le champ `engines` du `package.json` et ne comprend pas la notation `^20.0.0`. | `engines.node` passé à `>=20`, ce qui correspond aussi au README (« Node.js 20 ou supérieur »). |
| La page d'accueil restait sur « Chargement… », sans mise en forme | Le serveur de départ ne servait que `index.html` : `app.js` et `style.css` renvoyaient une erreur 404. | Le serveur sert désormais les fichiers du dossier `public/`, en refusant les chemins qui en sortent. |
| Les modifications de l'API ne semblaient pas prises en compte | Node charge le code serveur une seule fois au démarrage, alors que les pages HTML et JS sont relues à chaque requête : la page était à jour, mais pas l'API. | Relancer `npm start` après chaque modification du code serveur. |
| La recherche affichait parfois de faux résultats alors que tous les tests de l'API passaient | Résultats non rafraîchis après modification d'un filtre, réponses arrivant dans le désordre, capacités comme `0x10` acceptées. | Actualisation automatique, réponses obsolètes ignorées, lecture stricte de la capacité, test de comparaison avec un calcul de référence. |
| Règle de capacité changée deux fois | Passage à une capacité exacte, puis retour à une capacité minimale à la demande du relecteur (PR #3). | Règle finale : capacité minimale, salles triées de la plus petite à la plus grande. |
| Les deux premières fusions n'indiquent pas le numéro de leur PR dans `git log` | Le titre par défaut de GitHub a été remplacé par « approuve : Modification validée ». | Ces commits correspondent aux PR #1 et #2. Ensuite, le titre par défaut est conservé (voir la fusion de la PR #3). |
| Le compte rendu de la mission 4 s'est retrouvé sur la branche de démonstration de la CI | Un `git commit -am` sur `demo/anomalie-ci` a inclus `COMPTE_RENDU.md`, modifié mais pas encore commité sur une autre branche (les modifications non commitées suivent le changement de branche). | Fichier retiré de la branche de démo par un nouveau commit (`87a97df`), puis récupéré sur `docs/compte-rendu-mission-4` avec `git checkout 18b9bc0 -- COMPTE_RENDU.md`. Depuis : `git status` avant de changer de branche, et `git add` fichier par fichier plutôt que `-a`. |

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
