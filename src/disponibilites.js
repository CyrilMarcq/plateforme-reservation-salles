const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const HEURE_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
const HEURE_SOUPLE_REGEX = /^(\d{1,2}):(\d{2})$/;
const DEBUT_JOURNEE = 0;
const FIN_JOURNEE = 24 * 60;

function estAbsent(valeur) {
  return valeur === undefined || valeur === null || String(valeur).trim() === "";
}

function nettoyer(valeur) {
  return estAbsent(valeur) ? "" : String(valeur).trim();
}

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

function enMinutes(heure) {
  const morceaux = HEURE_SOUPLE_REGEX.exec(String(heure).trim());
  if (!morceaux) {
    return NaN;
  }
  const heures = Number(morceaux[1]);
  const minutes = Number(morceaux[2]);
  if (heures > 23 || minutes > 59) {
    return NaN;
  }
  return heures * 60 + minutes;
}

function lireCapacite(valeur) {
  const texte = String(valeur).trim();
  if (!/^\d+$/.test(texte)) {
    return NaN;
  }
  return Number(texte);
}

function normaliserCriteres(criteres) {
  const source = criteres || {};
  return {
    date: nettoyer(source.date),
    start: nettoyer(source.start),
    end: nettoyer(source.end),
    capacity: nettoyer(source.capacity)
  };
}

function validerRecherche(criteres) {
  const erreurs = [];
  const { date, start, end, capacity } = normaliserCriteres(criteres);

  if (date && !estDateValide(date)) {
    erreurs.push("La date doit être une date valide au format AAAA-MM-JJ.");
  }

  if (start && !estHeureValide(start)) {
    erreurs.push("L'heure de début doit être au format HH:MM.");
  }

  if (end && !estHeureValide(end)) {
    erreurs.push("L'heure de fin doit être au format HH:MM.");
  }

  if (estHeureValide(start) && estHeureValide(end) && end <= start) {
    erreurs.push("L'heure de fin doit être postérieure à l'heure de début.");
  }

  if (capacity) {
    const nombre = lireCapacite(capacity);
    if (!Number.isSafeInteger(nombre) || nombre < 1) {
      erreurs.push("La capacité doit être un nombre entier supérieur ou égal à 1.");
    }
  }

  return erreurs;
}

function creneauxSeChevauchent(debutA, finA, debutB, finB) {
  return debutA < finB && debutB < finA;
}

function reservationBloque(reservation, roomId, date, debut, fin) {
  if (Number(reservation.roomId) !== Number(roomId)) {
    return false;
  }
  if (date && nettoyer(reservation.date) !== date) {
    return false;
  }
  const debutReservation = enMinutes(reservation.start);
  const finReservation = enMinutes(reservation.end);
  if (Number.isNaN(debutReservation) || Number.isNaN(finReservation)) {
    return true;
  }
  return creneauxSeChevauchent(debut, fin, debutReservation, finReservation);
}

function salleEstLibre(roomId, reservations, date, debut, fin) {
  return !reservations.some(function(reservation) {
    return reservationBloque(reservation, roomId, date, debut, fin);
  });
}

function rechercherSallesDisponibles(rooms, reservations, criteres) {
  const erreurs = validerRecherche(criteres);
  if (erreurs.length > 0) {
    const erreur = new Error("Critères de recherche invalides");
    erreur.details = erreurs;
    throw erreur;
  }

  const { date, start, end, capacity } = normaliserCriteres(criteres);
  const capaciteDemandee = capacity ? lireCapacite(capacity) : null;
  const filtreSurCreneau = Boolean(date || start || end);
  const debut = start ? enMinutes(start) : DEBUT_JOURNEE;
  const fin = end ? enMinutes(end) : FIN_JOURNEE;

  return rooms
    .filter(function(room) {
      if (capaciteDemandee !== null && Number(room.capacity) !== capaciteDemandee) {
        return false;
      }
      return !filtreSurCreneau || salleEstLibre(room.id, reservations, date, debut, fin);
    })
    .sort(function(a, b) {
      return Number(a.capacity) - Number(b.capacity) || String(a.name).localeCompare(String(b.name));
    });
}

module.exports = {
  estDateValide,
  estHeureValide,
  enMinutes,
  validerRecherche,
  creneauxSeChevauchent,
  salleEstLibre,
  rechercherSallesDisponibles
};
