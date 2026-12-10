# Plateforme de reservation de salles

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

## API disponible

- GET /api/health
- GET /api/rooms
- GET /api/reservations
- POST /api/reservations : creer une reservation (201, 400 donnees invalides, 409 creneau deja pris)
- PUT /api/reservations/:id : modifier une reservation (200, 400, 404, 409)
- DELETE /api/reservations/:id : annuler une reservation (200, 404)

Une reservation contient : roomId, title, date (AAAA-MM-JJ), start et end (HH:MM), contact (e-mail).

## Donnees

Les donnees de demonstration sont stockees dans le dossier data.

## Evolutions attendues

Le projet constitue une base de travail. Les evolutions fonctionnelles
sont a definir et a realiser dans le cadre du sujet d'evaluation.
