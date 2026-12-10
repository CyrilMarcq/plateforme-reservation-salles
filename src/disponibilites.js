const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const HEURE_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

function estDateValide(valeur) {
  if (typeof valeur !== "string" || !DATE_REGEX.test(valeur)) {
    return false;
  }
  const [annee, mois, jour] = valeur.split("-").map(Number);
  const date = new Date(Date.UTC(annee, mois - 1, jour));
  return date.getUTCFullYear() === annee
    && date.getUTCMonth() === mois - 1
    && date.getUTCDate() === jour;
}

function estHeureValide(valeur) {
  return typeof valeur === "string" && HEURE_REGEX.test(valeur);
}

function validerRecherche(criteres) {
  const erreurs = [];
  const { date, start, end, capacity } = criteres;

  if (!date) {
    erreurs.push("La date est obligatoire.");
  } else if (!estDateValide(date)) {
    erreurs.push("La date doit être une date valide au format AAAA-MM-JJ.");
  }

  if (!start) {
    erreurs.push("L'heure de début est obligatoire.");
  } else if (!estHeureValide(start)) {
    erreurs.push("L'heure de début doit être au format HH:MM.");
  }

  if (!end) {
    erreurs.push("L'heure de fin est obligatoire.");
  } else if (!estHeureValide(end)) {
    erreurs.push("L'heure de fin doit être au format HH:MM.");
  }

  if (estHeureValide(start) && estHeureValide(end) && end <= start) {
    erreurs.push("L'heure de fin doit être postérieure à l'heure de début.");
  }

  if (capacity !== undefined && capacity !== null && capacity !== "") {
    const nombre = Number(capacity);
    if (!Number.isInteger(nombre) || nombre < 1) {
      erreurs.push("La capacité doit être un nombre entier supérieur ou égal à 1.");
    }
  }

  return erreurs;
}

function creneauxSeChevauchent(debutA, finA, debutB, finB) {
  return debutA < finB && debutB < finA;
}

function salleEstLibre(roomId, reservations, date, start, end) {
  return !reservations.some(function(reservation) {
    return reservation.roomId === roomId
      && reservation.date === date
      && creneauxSeChevauchent(start, end, reservation.start, reservation.end);
  });
}

function rechercherSallesDisponibles(rooms, reservations, criteres) {
  const erreurs = validerRecherche(criteres);
  if (erreurs.length > 0) {
    const erreur = new Error("Critères de recherche invalides");
    erreur.details = erreurs;
    throw erreur;
  }

  const { date, start, end, capacity } = criteres;
  const capaciteMinimale = capacity === undefined || capacity === null || capacity === ""
    ? 1
    : Number(capacity);

  return rooms
    .filter(function(room) {
      return room.capacity >= capaciteMinimale
        && salleEstLibre(room.id, reservations, date, start, end);
    })
    .sort(function(a, b) {
      return a.capacity - b.capacity || a.name.localeCompare(b.name);
    });
}

module.exports = {
  estDateValide,
  estHeureValide,
  validerRecherche,
  creneauxSeChevauchent,
  salleEstLibre,
  rechercherSallesDisponibles
};
