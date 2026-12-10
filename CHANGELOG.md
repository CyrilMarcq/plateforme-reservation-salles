# Journal des modifications

Toutes les évolutions notables du projet sont décrites ici.
Le format s'inspire de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et les numéros de version suivent le [Semantic Versioning](https://semver.org/lang/fr/).

## [1.1.0] – 2026-12-10

### Ajouté

- **Recherche de disponibilités** : recherche des salles libres par date, créneau horaire et capacité minimale, avec la route `GET /api/rooms/available` et la page `/recherche.html`, accessible depuis l'accueil ([#3](https://github.com/romdx59/plateforme-reservation-salles/pull/3), Romain).
- **Gestion des réservations** : création (`POST /api/reservations`), modification (`PUT /api/reservations/:id`) et annulation (`DELETE /api/reservations/:id`), avec un formulaire sur la page d'accueil. Une salle ne peut pas recevoir deux réservations qui se chevauchent ([#5](https://github.com/romdx59/plateforme-reservation-salles/pull/5), Lohan).
- **Tests automatisés** : 73 tests (`npm test`) sur les règles métier, les cas limites et les routes HTTP ([#3](https://github.com/romdx59/plateforme-reservation-salles/pull/3), [#5](https://github.com/romdx59/plateforme-reservation-salles/pull/5)).
- **`npm run check`** : vérification de la syntaxe de tous les fichiers JavaScript et de la cohérence des données ([#7](https://github.com/romdx59/plateforme-reservation-salles/pull/7)).
- **Intégration continue** : GitHub Actions lance les contrôles à chaque push et à chaque Pull Request, sous Node 20 et Node 22 ([#7](https://github.com/romdx59/plateforme-reservation-salles/pull/7)).
- **Organisation du travail** : `CONTRIBUTING.md`, modèle de Pull Request, `.gitattributes` et `COMPTE_RENDU.md` ([#1](https://github.com/romdx59/plateforme-reservation-salles/pull/1), [#4](https://github.com/romdx59/plateforme-reservation-salles/pull/4), [#6](https://github.com/romdx59/plateforme-reservation-salles/pull/6), [#12](https://github.com/romdx59/plateforme-reservation-salles/pull/12), [#13](https://github.com/romdx59/plateforme-reservation-salles/pull/13)).

### Modifié

- `engines.node` passe de `^20.0.0` à `>=20` : Node 20 et toutes les versions suivantes sont acceptées ([#2](https://github.com/romdx59/plateforme-reservation-salles/pull/2)).
- Le serveur sert les fichiers du dossier `public/` et n'écoute le port que s'il est lancé directement, ce qui permet de le démarrer dans les tests ([#3](https://github.com/romdx59/plateforme-reservation-salles/pull/3)). Le dossier des données peut être changé avec la variable d'environnement `DATA_DIR` ([#5](https://github.com/romdx59/plateforme-reservation-salles/pull/5)).
- La liste des réservations de l'accueil propose les boutons « Modifier » et « Annuler la réservation » ([#5](https://github.com/romdx59/plateforme-reservation-salles/pull/5)).

### Corrigé

- La page d'accueil restait bloquée sur « Chargement… », car `app.js` et `style.css` renvoyaient une erreur 404 ([#3](https://github.com/romdx59/plateforme-reservation-salles/pull/3)).

### Compatibilité

- Les routes du projet de départ (`GET /api/health`, `GET /api/rooms`, `GET /api/reservations`) répondent comme avant, et le format des fichiers de `data/` est inchangé.
- La commande de démarrage reste `npm start`.

## [1.0.0]

- Version de départ fournie par l'enseignant (commit `4c811d1`).

[1.1.0]: https://github.com/romdx59/plateforme-reservation-salles/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/romdx59/plateforme-reservation-salles/tree/v1.0.0
