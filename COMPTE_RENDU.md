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

Chaque évolution est développée par un seul membre, sur sa propre branche, et intégrée par Pull Request. L'historique de chaque branche permet de retrouver le travail de son auteur :

```bash
git log --oneline --author="Romain Desreumaux"
git log --oneline --author="LohanCode"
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

`npm test` exécute **37 tests** (`node:test`, sans dépendance externe) :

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

**Branche :** `feature/gestion-reservations` · **Pull Request :** _#… (à compléter)_

_À compléter par Lohan : routes réalisées (création, modification, annulation), règles métier (refus des chevauchements, validation des champs, salle existante, réservation introuvable…), cas limites, tests et liste des commits._

Point de cohérence entre les deux évolutions : la recherche relit `data/reservations.json` à chaque appel, donc une réservation créée, modifiée ou annulée est immédiatement prise en compte. _Préciser si l'annulation supprime la réservation ou la marque comme annulée, et si la fonction `creneauxSeChevauchent` de `src/disponibilites.js` est réutilisée pour refuser les chevauchements._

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

Chaque membre relit le travail de l'autre : Lohan relit les PR de Romain, Romain relit celles de Lohan.

### Traces des revues et des intégrations

| PR | Auteur | Relecteur | Déroulé | Résultat |
|---|---|---|---|---|
| [#1](https://github.com/romdx59/plateforme-reservation-salles/pull/1) – organisation du développement | Romain | Lohan | _à compléter (commentaires éventuels)_ | Fusionnée : [`459f72e`](https://github.com/romdx59/plateforme-reservation-salles/commit/459f72e) |
| [#2](https://github.com/romdx59/plateforme-reservation-salles/pull/2) – version de Node dans `engines` | Romain | Lohan | _à compléter_ | Fusionnée : [`5c39fec`](https://github.com/romdx59/plateforme-reservation-salles/commit/5c39fec) |
| [#3](https://github.com/romdx59/plateforme-reservation-salles/pull/3) – recherche de disponibilités | Romain | Lohan | 2 observations de Lohan sur des lignes du diff, corrigées par 2 commits (détail ci-dessous) | Fusionnée : [`0d7dded`](https://github.com/romdx59/plateforme-reservation-salles/commit/0d7dded) |
| _#…_ – gestion des réservations | Lohan | Romain | _à compléter_ | _à compléter_ |
| _#…_ – contribution refusée | _…_ | _…_ | _à compléter : motif du refus_ | Fermée sans fusion |

#### Exemple détaillé : revue de la PR #3

| Observation de Lohan | Correction | Commit |
|---|---|---|
| Sur `server.js` : la route `/api/rooms/available` n'est pas documentée dans la section « API disponible » du README. | Ajout de la route et d'une section décrivant paramètres, règles, réponses et exemple. | [`af8db8e`](https://github.com/romdx59/plateforme-reservation-salles/commit/af8db8e) |
| Sur `src/disponibilites.js` : seules les salles de capacité **exactement** égale sont proposées ; pour 10 personnes, aucune salle n'est trouvée alors qu'Atlas (12 places) convient. Il faudrait une capacité au moins égale. | La capacité devient un minimum ; les résultats restent triés par capacité croissante. Test ajouté pour le cas « 10 personnes ». | [`3114ceb`](https://github.com/romdx59/plateforme-reservation-salles/commit/3114ceb) |

Cette revue a modifié une règle métier : la règle « capacité exacte », couverte par des tests qui passaient, a été jugée incorrecte du point de vue de l'utilisateur. Les tests vérifient que le code fait ce qui a été décidé ; la revue vérifie que ce qui a été décidé est juste.

_À compléter : capture ou lien de la revue « Request changes » si elle a été utilisée, puis de l'approbation._

### Gestion d'un conflit

_Section à compléter après la démonstration. Déroulé prévu :_

- **Origine :** les deux évolutions sont développées en parallèle à partir du même état de `main` et modifient les mêmes zones : le bloc qui renvoyait `501` dans `server.js`, le haut de `<main>` dans `public/index.html` et la section « API disponible » du `README.md`.
- **Détection :** la PR [#3](https://github.com/romdx59/plateforme-reservation-salles/pull/3) (recherche) est fusionnée en premier ; GitHub signale alors sur la PR _#…_ (gestion des réservations) : *This branch has conflicts that must be resolved*.
- **Résolution :** en local, sur `feature/gestion-reservations`, par `git merge origin/main`. Résolution en local plutôt que dans l'éditeur web de GitHub, pour pouvoir lancer `npm test` avant de valider.
- **Choix de résolution :** les deux contributions sont complémentaires, aucune ne remplace l'autre. Les deux sont donc conservées : les routes de réservation remplacent la réponse `501`, la route de recherche est gardée ; les deux blocs sont présents sur l'accueil ; les deux routes figurent dans le README. `npm test` est relancé pour vérifier que la recherche et la gestion fonctionnent ensemble.
- **Trace dans l'historique :** commit de fusion _`…` (lien à compléter)_, dont le message liste les fichiers en conflit et justifie la résolution. Pas de *rebase*, de *squash* ni de *push --force*, qui auraient effacé cette trace.

Visualisation : `git log --oneline --graph --all`

## Mission 4 – Automatisation des contrôles

_À compléter (workflow GitHub Actions, run en échec, run réussi)._

## Mission 5 – Sécurisation du processus

_À compléter (règles de protection de `main` et leurs limites)._

## Mission 6 – Livraison d'une version

_À compléter (tag, Release GitHub, stratégie SemVer)._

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
