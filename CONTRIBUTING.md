# Guide de contribution

## 1. Gestion des versions : Git + GitHub

- Le code source est versionné avec Git, le dépôt de référence est hébergé sur GitHub.
- Chaque développeur travaille sur un clone local et pousse ses branches sur ce dépôt.
- `main` est la version principale : elle doit toujours être fonctionnelle et livrable.

## 2. Organisation des branches (GitHub Flow)

| Branche | Rôle | Durée de vie |
|---|---|---|
| `main` | Version stable, seule source des livraisons (tags `vX.Y.Z`) | Permanente |
| `feature/<sujet>` | Nouvelle fonctionnalité (ex. `feature/recherche-disponibilites`) | Jusqu'à la fusion |
| `fix/<sujet>` | Correction d'anomalie | Jusqu'à la fusion |
| `docs/<sujet>`, `chore/<sujet>`, `ci/<sujet>` | Documentation, outillage, intégration continue | Jusqu'à la fusion |

Règles :

1. **Personne ne commite ni ne pousse directement sur `main`.**
2. Chaque travail part d'un `main` à jour :
   ```bash
   git switch main
   git pull
   git switch -c feature/mon-sujet
   ```
3. Une branche = un sujet. On la garde courte (quelques jours au plus) pour limiter les conflits.
4. Avant d'ouvrir ou de mettre à jour une Pull Request, on récupère les derniers changements de `main` :
   ```bash
   git fetch origin
   git merge origin/main
   ```
5. Après fusion, la branche est supprimée (sur GitHub et en local).

## 3. Identification des contributions

Chaque membre configure son identité avant son premier commit, avec l'adresse e-mail
liée à son compte GitHub (sinon les commits ne sont pas rattachés à son profil) :

```bash
git config --global user.name "Prénom Nom"
git config --global user.email "adresse-du-compte-github@exemple.fr"
```

### Convention de messages de commit (Conventional Commits)

```
<type>(<portée optionnelle>): <résumé à l'impératif, en minuscules>
```

| Type | Usage |
|---|---|
| `feat` | Nouvelle fonctionnalité |
| `fix` | Correction d'anomalie |
| `test` | Ajout ou modification de tests |
| `docs` | Documentation |
| `refactor` | Réorganisation du code sans changement de comportement |
| `ci` | Intégration continue |
| `chore` | Outillage, configuration |

## 4. Validation des modifications : Pull Requests

Toute modification arrive dans `main` uniquement par une Pull Request :

1. Pousser la branche : `git push -u origin feature/mon-sujet`.
2. Ouvrir une PR vers `main` sur GitHub et remplir le modèle proposé.
3. Demander la revue au bînome.
4. Le relecteur examine le code et répond par :
   - **Comment** : remarque ou question ;
   - **Request changes** : corrections exigées avant fusion ;
   - **Approve** : modification validée.
5. L'auteur corrige en ajoutant des commits sur la même branche (la PR se met à jour) et répond aux commentaires.
6. Fusion possible seulement si :
   - au moins une approbation du partenaire ;
   - les contrôles automatiques sont au vert ;
   - la branche est à jour avec `main` et sans conflit ;
   - toutes les conversations sont résolues.
7. Fusion par « Create a merge commit » pour garder dans l'historique la trace de la PR et des commits de chaque auteur.

Un relecteur peut refuser une intégration en fermant la PR avec un commentaire expliquant pourquoi.

## 5. Prévention des intégrations non maîtrisées

Ces règles sont imposées techniquement par GitHub (*Settings → Branches / Rules*) sur `main` :

- PR obligatoire avant fusion, avec au moins une approbation ;
- approbation invalidée si de nouveaux commits sont poussés ;
- contrôles CI obligatoires et réussis ;
- branche à jour avec `main` obligatoire ;
- push forcé et suppression de `main` interdits.

Les contrôles sont aussi lancés en local avant chaque push, avec les mêmes commandes que la CI :

```bash
npm run check
npm test
```

La CI (`.github/workflows/ci.yml`) les relance automatiquement à chaque push et à chaque Pull Request vers `main`, sous Node 20 et Node 22.