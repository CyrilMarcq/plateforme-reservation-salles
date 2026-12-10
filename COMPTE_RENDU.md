# Compte rendu – Plateforme de réservation de salles

**Binôme :** Romain Desreumaux (`@romdx59`) · _Prénom Nom du partenaire_ (`@pseudo-github`)
**Dépôt :** https://github.com/romdx59/plateforme-reservation-salles
**Projet de départ :** https://github.com/CyrilMarcq/plateforme-reservation-salles

| Évolution | Responsable | Branche |
|---|---|---|
| 1 – Recherche de disponibilités | _à compléter_ | `feature/recherche-disponibilites` |
| 2 – Gestion des réservations | _à compléter_ | `feature/gestion-reservations` |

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

_À compléter._

## Mission 3 – Collaboration et intégration

_À compléter (liens vers les PR, revue, démonstration du conflit)._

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
