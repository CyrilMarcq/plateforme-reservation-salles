# Plateforme de reservation de salles

[![CI](https://github.com/romdx59/plateforme-reservation-salles/actions/workflows/ci.yml/badge.svg)](https://github.com/romdx59/plateforme-reservation-salles/actions/workflows/ci.yml)

Application pedagogique de gestion des salles d'un centre de formation.

## Environnement

- Node.js 20 ou superieur
- Aucun paquet externe necessaire

## Lancement

Depuis le dossier du projet :

```bash
npm start
```

Ouvrir ensuite http://localhost:3000

## Controles

```bash
npm run check
npm test
```

- `npm run check` verifie la syntaxe de tous les fichiers JavaScript et la coherence des donnees (JSON valide, identifiants uniques, reservations valides et sans chevauchement).
- `npm test` lance les tests automatises (`node:test`).

Ces controles sont relances par GitHub Actions a chaque push et a chaque Pull Request vers `main`.

## API disponible

- GET /api/health
- GET /api/rooms
- GET /api/reservations
- GET /api/rooms/available : recherche des salles disponibles
- POST /api/reservations : creer une reservation (201, 400 donnees invalides, 409 creneau deja pris)
- PUT /api/reservations/:id : modifier une reservation (200, 400, 404, 409)
- DELETE /api/reservations/:id : annuler une reservation (200, 404)

### Recherche de disponibilites

`GET /api/rooms/available?date=AAAA-MM-JJ&start=HH:MM&end=HH:MM&capacity=N`

Tous les parametres sont facultatifs et peuvent etre combines :

| Parametre | Role |
|---|---|
| `date` | Jour souhaite. Seul, il retient les salles libres toute la journee. |
| `start` | Heure de debut. Sans `end`, la salle doit etre libre jusqu'a la fin de la journee. |
| `end` | Heure de fin, posterieure a `start`. Sans `start`, la salle doit etre libre depuis le debut de la journee. |
| `capacity` | Nombre de personnes : seules les salles d'au moins cette capacite sont retenues. |

- Une salle est exclue si une reservation chevauche le creneau demande. Deux creneaux qui se touchent (09:00-12:00 et 12:00-14:00) ne se chevauchent pas.
- Sans date, le creneau horaire est verifie sur tous les jours.
- Sans parametre, toutes les salles sont renvoyees.
- Les salles sont triees par capacite croissante : la plus adaptee apparait en premier.
- Reponse `200` : liste des salles. Reponse `400` : `{ "error", "details" }` si un parametre est invalide (date inexistante, heure mal formee, fin avant le debut, capacite non entiere ou inferieure a 1).

Exemple : `GET /api/rooms/available?date=2026-11-10&start=10:00&end=11:00&capacity=10`
renvoie Horizon et Agora (Atlas est reservee de 09:00 a 12:00).

La page `/recherche.html`, accessible depuis l'accueil, utilise cette route.

### Gestion des reservations

Une reservation contient : roomId, title, date (AAAA-MM-JJ), start et end (HH:MM), contact (e-mail).

## Donnees

Les donnees de demonstration sont stockees dans le dossier data.

## Evolutions attendues

Le projet constitue une base de travail. Les evolutions fonctionnelles
sont a definir et a realiser dans le cadre du sujet d'evaluation.
