const FORMAT_DATE = /^\d{4}-\d{2}-\d{2}$/;
const FORMAT_HEURE = /^([01]\d|2[0-3]):[0-5]\d$/;
const FORMAT_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TITRE_MAX = 100;

class ErreurReservation extends Error {
  constructor(statut, message, details) {
    super(message);
    this.statut = statut;
    this.details = details || [];
  }
}

function estDateValide(texte) {
  if (typeof texte !== "string" || !FORMAT_DATE.test(texte)) {
    return false;
  }
  const [annee, mois, jour] = texte.split("-").map(Number);
  const date = new Date(Date.UTC(annee, mois - 1, jour));
  // JavaScript transforme le 30/02 en 02/03 : on vérifie que rien n'a bougé.
  return date.getUTCFullYear() === annee
    && date.getUTCMonth() === mois - 1
    && date.getUTCDate() === jour;
}

function estHeureValide(texte) {
  return typeof texte === "string" && FORMAT_HEURE.test(texte);
}

function seChevauchent(debutA, finA, debutB, finB) {
  return debutA < finB && debutB < finA;
}

function estTexteRempli(texte) {
  return typeof texte === "string" && texte.trim() !== "";
}

function validerReservation(donnees, salles) {
  if (donnees === null || typeof donnees !== "object" || Array.isArray(donnees)) {
    throw new ErreurReservation(400, "Les données doivent être un objet JSON");
  }

  const erreurs = [];

  if (!Number.isInteger(donnees.roomId)) {
    erreurs.push("roomId doit être un nombre entier");
  } else if (!salles.some(function(salle) { return salle.id === donnees.roomId; })) {
    erreurs.push("La salle " + donnees.roomId + " n'existe pas");
  }

  if (!estTexteRempli(donnees.title)) {
    erreurs.push("L'intitulé est obligatoire");
  } else if (donnees.title.trim().length > TITRE_MAX) {
    erreurs.push("L'intitulé ne doit pas dépasser " + TITRE_MAX + " caractères");
  }

  if (!estDateValide(donnees.date)) {
    erreurs.push("La date doit exister et être au format AAAA-MM-JJ");
  }

  if (!estHeureValide(donnees.start)) {
    erreurs.push("L'heure de début doit être au format HH:MM");
  }
  if (!estHeureValide(donnees.end)) {
    erreurs.push("L'heure de fin doit être au format HH:MM");
  }
  if (estHeureValide(donnees.start) && estHeureValide(donnees.end)
    && donnees.start >= donnees.end) {
    erreurs.push("L'heure de fin doit être après l'heure de début");
  }

  if (!estTexteRempli(donnees.contact) || !FORMAT_EMAIL.test(donnees.contact.trim())) {
    erreurs.push("Le contact doit être une adresse e-mail valide");
  }

  if (erreurs.length > 0) {
    throw new ErreurReservation(400, "Réservation invalide", erreurs);
  }

  // On ne garde que les champs connus : impossible d'imposer un "id" par exemple.
  return {
    roomId: donnees.roomId,
    title: donnees.title.trim(),
    date: donnees.date,
    start: donnees.start,
    end: donnees.end,
    contact: donnees.contact.trim()
  };
}

function verifierDisponibilite(reservation, reservations, idIgnore) {
  const conflit = reservations.find(function(autre) {
    return autre.id !== idIgnore
      && autre.roomId === reservation.roomId
      && autre.date === reservation.date
      && seChevauchent(reservation.start, reservation.end, autre.start, autre.end);
  });
  if (conflit) {
    throw new ErreurReservation(409, "La salle est déjà réservée sur ce créneau", [
      "Conflit avec « " + conflit.title + " » de " + conflit.start + " à " + conflit.end
    ]);
  }
}

function prochainId(reservations) {
  // max + 1 et pas length + 1 : après une annulation, length + 1 réutiliserait un id existant.
  return reservations.reduce(function(max, r) { return Math.max(max, r.id); }, 0) + 1;
}

function trouverIndex(reservations, id) {
  const index = reservations.findIndex(function(r) { return r.id === id; });
  if (index === -1) {
    throw new ErreurReservation(404, "Réservation introuvable");
  }
  return index;
}

function creerReservation(reservations, salles, donnees) {
  const valeurs = validerReservation(donnees, salles);
  verifierDisponibilite(valeurs, reservations);
  const reservation = { id: prochainId(reservations), ...valeurs };
  return { reservation: reservation, reservations: [...reservations, reservation] };
}

function modifierReservation(reservations, salles, id, donnees) {
  const index = trouverIndex(reservations, id);
  const valeurs = validerReservation(donnees, salles);
  verifierDisponibilite(valeurs, reservations, id);
  const reservation = { id: id, ...valeurs };
  const resultat = [...reservations];
  resultat[index] = reservation;
  return { reservation: reservation, reservations: resultat };
}

function annulerReservation(reservations, id) {
  trouverIndex(reservations, id);
  return reservations.filter(function(r) { return r.id !== id; });
}

module.exports = {
  ErreurReservation,
  validerReservation,
  creerReservation,
  modifierReservation,
  annulerReservation
};