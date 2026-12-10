const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const RACINE = path.join(__dirname, "..");
const DOSSIERS_IGNORES = new Set([".git", "node_modules"]);
const erreurs = [];

function listerFichiersJs(dossier) {
  return fs.readdirSync(dossier, { withFileTypes: true }).flatMap(function(entree) {
    const chemin = path.join(dossier, entree.name);
    if (entree.isDirectory()) {
      return DOSSIERS_IGNORES.has(entree.name) ? [] : listerFichiersJs(chemin);
    }
    return entree.name.endsWith(".js") ? [chemin] : [];
  });
}

function verifierSyntaxe() {
  const fichiers = listerFichiersJs(RACINE);
  for (const fichier of fichiers) {
    const resultat = spawnSync(process.execPath, ["--check", fichier], { encoding: "utf8" });
    if (resultat.status !== 0) {
      erreurs.push("Syntaxe invalide dans " + path.relative(RACINE, fichier) + "\n" + resultat.stderr.trim());
    }
  }
  return fichiers.length;
}

function lireJson(nom) {
  const chemin = path.join(RACINE, "data", nom);
  try {
    const contenu = JSON.parse(fs.readFileSync(chemin, "utf8"));
    if (!Array.isArray(contenu)) {
      erreurs.push("data/" + nom + " doit contenir un tableau");
      return [];
    }
    return contenu;
  } catch (erreur) {
    erreurs.push("data/" + nom + " n'est pas un JSON valide : " + erreur.message);
    return [];
  }
}

function signalerDoublons(elements, nom) {
  const vus = new Set();
  for (const element of elements) {
    if (vus.has(element.id)) {
      erreurs.push("Identifiant " + element.id + " en double dans data/" + nom);
    }
    vus.add(element.id);
  }
}

function verifierSalles(salles) {
  signalerDoublons(salles, "rooms.json");
  for (const salle of salles) {
    if (!Number.isInteger(salle.id) || typeof salle.name !== "string" || salle.name.trim() === "") {
      erreurs.push("Salle invalide dans data/rooms.json : " + JSON.stringify(salle));
    }
    if (!Number.isInteger(salle.capacity) || salle.capacity < 1) {
      erreurs.push("Capacité invalide pour la salle " + salle.id + " : " + salle.capacity);
    }
  }
}

function verifierReservations(reservations, salles) {
  const { validerReservation } = require("../src/reservations");
  const { creneauxSeChevauchent } = require("../src/disponibilites");
  signalerDoublons(reservations, "reservations.json");
  for (const reservation of reservations) {
    if (!Number.isInteger(reservation.id)) {
      erreurs.push("Réservation sans identifiant entier : " + JSON.stringify(reservation));
    }
    try {
      validerReservation(reservation, salles);
    } catch (erreur) {
      erreurs.push("Réservation " + reservation.id + " invalide : " + (erreur.details || []).concat(erreur.message).join(" ; "));
    }
  }
  reservations.forEach(function(a, index) {
    reservations.slice(index + 1).forEach(function(b) {
      if (a.roomId === b.roomId && a.date === b.date && creneauxSeChevauchent(a.start, a.end, b.start, b.end)) {
        erreurs.push("Réservations " + a.id + " et " + b.id + " en conflit sur la salle " + a.roomId + " le " + a.date);
      }
    });
  });
}

function terminerSiErreurs() {
  if (erreurs.length === 0) {
    return;
  }
  console.error("Vérification échouée (" + erreurs.length + " erreur(s)) :");
  for (const erreur of erreurs) {
    console.error("- " + erreur);
  }
  process.exit(1);
}

const nombreFichiers = verifierSyntaxe();
terminerSiErreurs();
const salles = lireJson("rooms.json");
const reservations = lireJson("reservations.json");
verifierSalles(salles);
verifierReservations(reservations, salles);

terminerSiErreurs();

console.log("Syntaxe : " + nombreFichiers + " fichiers JavaScript valides.");
console.log("Données : " + salles.length + " salles et " + reservations.length + " réservations cohérentes, sans conflit.");
