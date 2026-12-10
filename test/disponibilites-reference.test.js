const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const { rechercherSallesDisponibles } = require("../src/disponibilites");

function lire(fichier) {
  return JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", fichier), "utf8"));
}

function minutes(heure) {
  const [h, m] = heure.split(":").map(Number);
  return h * 60 + m;
}

function minutesOccupees(reservation) {
  const occupees = new Set();
  for (let minute = minutes(reservation.start); minute < minutes(reservation.end); minute += 1) {
    occupees.add(minute);
  }
  return occupees;
}

function reference(rooms, reservations, criteres) {
  const aucunCreneau = !criteres.date && !criteres.start && !criteres.end;
  const debut = criteres.start ? minutes(criteres.start) : 0;
  const fin = criteres.end ? minutes(criteres.end) : 24 * 60;
  const capacite = criteres.capacity ? Number(criteres.capacity) : null;

  return rooms
    .filter(function(room) {
      if (capacite !== null && room.capacity !== capacite) {
        return false;
      }
      if (aucunCreneau) {
        return true;
      }
      return reservations
        .filter(function(r) {
          return r.roomId === room.id && (!criteres.date || r.date === criteres.date);
        })
        .every(function(r) {
          const occupees = minutesOccupees(r);
          for (let minute = debut; minute < fin; minute += 1) {
            if (occupees.has(minute)) {
              return false;
            }
          }
          return true;
        });
    })
    .map(function(room) {
      return room.id;
    })
    .sort(function(a, b) {
      return a - b;
    });
}

function ids(salles) {
  return salles
    .map(function(salle) {
      return salle.id;
    })
    .sort(function(a, b) {
      return a - b;
    });
}

const dates = ["", "2026-11-10", "2026-11-11", "2026-11-12"];
const heures = ["", "08:00", "09:00", "10:00", "10:30", "11:00", "11:30", "12:00", "14:00", "16:59", "17:00", "18:00"];
const capacites = ["", "1", "8", "9", "12", "13", "24", "25", "30", "31"];

function combinaisons() {
  const liste = [];
  for (const date of dates) {
    for (const start of heures) {
      for (const end of heures) {
        if (start && end && end <= start) {
          continue;
        }
        for (const capacity of capacites) {
          liste.push({ date, start, end, capacity });
        }
      }
    }
  }
  return liste;
}

test("la recherche donne le même résultat qu'un calcul minute par minute, quels que soient les filtres renseignés", function() {
  const rooms = lire("rooms.json");
  const reservations = lire("reservations.json");
  const cas = combinaisons();
  assert.ok(cas.length > 1000);

  for (const criteres of cas) {
    assert.deepEqual(
      ids(rechercherSallesDisponibles(rooms, reservations, criteres)),
      reference(rooms, reservations, criteres),
      JSON.stringify(criteres)
    );
  }
});
