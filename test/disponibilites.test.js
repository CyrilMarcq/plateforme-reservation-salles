const test = require("node:test");
const assert = require("node:assert/strict");
const {
  estDateValide,
  estHeureValide,
  validerRecherche,
  creneauxSeChevauchent,
  rechercherSallesDisponibles
} = require("../src/disponibilites");

const rooms = [
  { id: 1, name: "Atlas", capacity: 12 },
  { id: 2, name: "Horizon", capacity: 24 },
  { id: 3, name: "Pixel", capacity: 8 }
];

const reservations = [
  { id: 1, roomId: 1, date: "2026-11-10", start: "09:00", end: "12:00" },
  { id: 2, roomId: 2, date: "2026-11-10", start: "14:00", end: "17:00" }
];

function noms(salles) {
  return salles.map(function(salle) {
    return salle.name;
  });
}

test("estDateValide accepte une date réelle au format AAAA-MM-JJ", function() {
  assert.equal(estDateValide("2026-11-10"), true);
  assert.equal(estDateValide("2028-02-29"), true);
});

test("estDateValide refuse les dates inexistantes ou mal formées", function() {
  assert.equal(estDateValide("2026-02-30"), false);
  assert.equal(estDateValide("2026-13-01"), false);
  assert.equal(estDateValide("10/11/2026"), false);
  assert.equal(estDateValide(""), false);
  assert.equal(estDateValide(undefined), false);
});

test("estHeureValide contrôle le format HH:MM", function() {
  assert.equal(estHeureValide("09:00"), true);
  assert.equal(estHeureValide("23:59"), true);
  assert.equal(estHeureValide("24:00"), false);
  assert.equal(estHeureValide("9:00"), false);
  assert.equal(estHeureValide("09:60"), false);
});

test("validerRecherche accepte n'importe quelle combinaison de filtres facultatifs", function() {
  assert.deepEqual(validerRecherche({}), []);
  assert.deepEqual(validerRecherche(undefined), []);
  assert.deepEqual(validerRecherche({ date: "2026-11-10" }), []);
  assert.deepEqual(validerRecherche({ start: "10:00" }), []);
  assert.deepEqual(validerRecherche({ end: "10:00" }), []);
  assert.deepEqual(validerRecherche({ capacity: "5" }), []);
  assert.deepEqual(validerRecherche({ date: null, start: "", end: "  ", capacity: undefined }), []);
});

test("validerRecherche contrôle aussi un filtre saisi seul", function() {
  assert.equal(validerRecherche({ date: "2026-02-30" }).length, 1);
  assert.equal(validerRecherche({ start: "25:00" }).length, 1);
  assert.equal(validerRecherche({ capacity: "0" }).length, 1);
});

test("validerRecherche refuse une heure de fin antérieure ou égale au début", function() {
  assert.equal(validerRecherche({ date: "2026-11-10", start: "10:00", end: "09:00" }).length, 1);
  assert.equal(validerRecherche({ date: "2026-11-10", start: "10:00", end: "10:00" }).length, 1);
});

test("validerRecherche refuse une capacité nulle, négative, décimale ou non numérique", function() {
  const base = { date: "2026-11-10", start: "09:00", end: "10:00" };
  for (const capacity of ["0", "-3", "2.5", "abc"]) {
    assert.equal(validerRecherche({ ...base, capacity }).length, 1, "capacité " + capacity);
  }
});

test("validerRecherche refuse les écritures numériques détournées", function() {
  const base = { date: "2026-11-10", start: "09:00", end: "10:00" };
  for (const capacity of ["0x10", "1e1", "+5", "12abc", "1 2", "99999999999999999999"]) {
    assert.equal(validerRecherche({ ...base, capacity }).length, 1, "capacité " + capacity);
  }
});

test("validerRecherche accepte une capacité absente, vide ou entourée d'espaces", function() {
  const base = { date: "2026-11-10", start: "09:00", end: "10:00" };
  assert.deepEqual(validerRecherche(base), []);
  assert.deepEqual(validerRecherche({ ...base, capacity: "" }), []);
  assert.deepEqual(validerRecherche({ ...base, capacity: "   " }), []);
  assert.deepEqual(validerRecherche({ ...base, capacity: " 12 " }), []);
  assert.deepEqual(validerRecherche({ ...base, capacity: 12 }), []);
});

test("creneauxSeChevauchent détecte un recouvrement partiel ou total", function() {
  assert.equal(creneauxSeChevauchent("10:00", "11:00", "09:00", "12:00"), true);
  assert.equal(creneauxSeChevauchent("08:00", "10:00", "09:00", "12:00"), true);
  assert.equal(creneauxSeChevauchent("11:00", "13:00", "09:00", "12:00"), true);
  assert.equal(creneauxSeChevauchent("08:00", "13:00", "09:00", "12:00"), true);
});

test("creneauxSeChevauchent autorise deux créneaux qui se touchent", function() {
  assert.equal(creneauxSeChevauchent("12:00", "14:00", "09:00", "12:00"), false);
  assert.equal(creneauxSeChevauchent("07:00", "09:00", "09:00", "12:00"), false);
});

test("une salle réservée sur le créneau n'est pas proposée", function() {
  const salles = rechercherSallesDisponibles(rooms, reservations, {
    date: "2026-11-10", start: "10:00", end: "11:00"
  });
  assert.deepEqual(noms(salles), ["Pixel", "Horizon"]);
});

test("une salle réservée un autre jour reste disponible", function() {
  const salles = rechercherSallesDisponibles(rooms, reservations, {
    date: "2026-11-11", start: "10:00", end: "11:00"
  });
  assert.deepEqual(noms(salles), ["Pixel", "Atlas", "Horizon"]);
});

test("une salle libérée juste avant le créneau est disponible", function() {
  const salles = rechercherSallesDisponibles(rooms, reservations, {
    date: "2026-11-10", start: "12:00", end: "14:00"
  });
  assert.deepEqual(noms(salles), ["Pixel", "Atlas", "Horizon"]);
});

test("la capacité demandée est un minimum", function() {
  const salles = rechercherSallesDisponibles(rooms, reservations, {
    date: "2026-11-11", start: "10:00", end: "11:00", capacity: "12"
  });
  assert.deepEqual(noms(salles), ["Atlas", "Horizon"]);
});

test("une capacité sans salle de taille exacte propose les salles plus grandes, la plus petite en premier", function() {
  const salles = rechercherSallesDisponibles(rooms, reservations, {
    date: "2026-11-11", start: "10:00", end: "11:00", capacity: "10"
  });
  assert.deepEqual(noms(salles), ["Atlas", "Horizon"]);
});

test("la capacité est appliquée exactement à la limite", function() {
  const criteres = { date: "2026-11-11", start: "10:00", end: "11:00" };
  assert.deepEqual(noms(rechercherSallesDisponibles(rooms, reservations, { ...criteres, capacity: "24" })), ["Horizon"]);
  assert.deepEqual(noms(rechercherSallesDisponibles(rooms, reservations, { ...criteres, capacity: "23" })), ["Horizon"]);
  assert.deepEqual(noms(rechercherSallesDisponibles(rooms, reservations, { ...criteres, capacity: "25" })), []);
  assert.deepEqual(noms(rechercherSallesDisponibles(rooms, reservations, { ...criteres, capacity: " 12 " })), ["Atlas", "Horizon"]);
});

test("une capacité stockée en texte est comparée comme un nombre", function() {
  const sallesTexte = [{ id: 1, name: "Atlas", capacity: "12" }];
  assert.deepEqual(noms(rechercherSallesDisponibles(sallesTexte, [], { capacity: "12" })), ["Atlas"]);
});

test("aucune salle ne correspond si la capacité est trop grande", function() {
  const salles = rechercherSallesDisponibles(rooms, reservations, {
    date: "2026-11-11", start: "10:00", end: "11:00", capacity: "100"
  });
  assert.deepEqual(salles, []);
});

test("sans aucun filtre, toutes les salles sont proposées", function() {
  assert.deepEqual(noms(rechercherSallesDisponibles(rooms, reservations, {})), ["Pixel", "Atlas", "Horizon"]);
});

test("la capacité seule filtre sans tenir compte des réservations", function() {
  assert.deepEqual(noms(rechercherSallesDisponibles(rooms, reservations, { capacity: "12" })), ["Atlas", "Horizon"]);
  assert.deepEqual(noms(rechercherSallesDisponibles(rooms, reservations, { capacity: "13" })), ["Horizon"]);
});

test("la date seule ne garde que les salles libres toute la journée", function() {
  assert.deepEqual(noms(rechercherSallesDisponibles(rooms, reservations, { date: "2026-11-10" })), ["Pixel"]);
});

test("une heure de début seule cherche jusqu'à la fin de la journée", function() {
  const criteres = { date: "2026-11-10", start: "12:00" };
  assert.deepEqual(noms(rechercherSallesDisponibles(rooms, reservations, criteres)), ["Pixel", "Atlas"]);
});

test("une heure de fin seule cherche depuis le début de la journée", function() {
  const criteres = { date: "2026-11-10", end: "09:00" };
  assert.deepEqual(noms(rechercherSallesDisponibles(rooms, reservations, criteres)), ["Pixel", "Atlas", "Horizon"]);
});

test("un créneau sans date exclut les salles réservées à cette heure un jour quelconque", function() {
  const criteres = { start: "10:00", end: "11:00" };
  assert.deepEqual(noms(rechercherSallesDisponibles(rooms, reservations, criteres)), ["Pixel", "Horizon"]);
});

test("un identifiant de salle stocké en texte bloque quand même la salle", function() {
  const donnees = [{ id: 9, roomId: "1", date: "2026-11-12", start: "09:00", end: "12:00" }];
  const criteres = { date: "2026-11-12", start: "10:00", end: "11:00" };
  assert.deepEqual(noms(rechercherSallesDisponibles(rooms, donnees, criteres)), ["Pixel", "Horizon"]);
});

test("une heure de réservation stockée sans zéro initial est comparée correctement", function() {
  const donnees = [{ id: 9, roomId: 3, date: "2026-11-12", start: "9:00", end: "11:00" }];
  const criteres = { date: "2026-11-12", start: "10:00", end: "10:30" };
  assert.deepEqual(noms(rechercherSallesDisponibles(rooms, donnees, criteres)), ["Atlas", "Horizon"]);
});

test("des critères invalides lèvent une erreur détaillée", function() {
  assert.throws(
    function() {
      rechercherSallesDisponibles(rooms, reservations, { date: "2026-11-10", start: "12:00", end: "09:00" });
    },
    function(erreur) {
      return Array.isArray(erreur.details) && erreur.details.length === 1;
    }
  );
});
