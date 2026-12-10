const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  validerReservation,
  creerReservation,
  modifierReservation,
  annulerReservation
} = require("../src/reservations");

const salles = [{ id: 1, name: "Atlas" }, { id: 2, name: "Horizon" }];

// Une réservation correcte, dont on peut changer un champ pour chaque test.
function donnees(modifications) {
  return {
    roomId: 1,
    title: "Formation Node",
    date: "2026-12-15",
    start: "09:00",
    end: "12:00",
    contact: "responsable@example.fr",
    ...modifications
  };
}

// Vérifie que la validation refuse avec un 400 et le message attendu.
function refuse(modifications, message) {
  assert.throws(
    function() { validerReservation(donnees(modifications), salles); },
    { statut: 400, details: [message] }
  );
}

describe("validation d'une réservation", function() {
  it("accepte une réservation correcte et retire les espaces inutiles", function() {
    const resultat = validerReservation(
      donnees({ title: "  Formation Node  ", contact: " responsable@example.fr " }), salles);
    assert.equal(resultat.title, "Formation Node");
    assert.equal(resultat.contact, "responsable@example.fr");
  });

  it("ignore les champs inconnus, comme un id imposé", function() {
    const resultat = validerReservation(donnees({ id: 99, admin: true }), salles);
    assert.equal(resultat.id, undefined);
    assert.equal(resultat.admin, undefined);
  });

  it("refuse des données qui ne sont pas un objet", function() {
    for (const valeur of [null, [], "texte", 42]) {
      assert.throws(function() { validerReservation(valeur, salles); }, { statut: 400 });
    }
  });

  it("refuse chaque champ obligatoire manquant", function() {
    for (const champ of ["roomId", "title", "date", "start", "end", "contact"]) {
      const incomplet = donnees();
      delete incomplet[champ];
      assert.throws(function() { validerReservation(incomplet, salles); }, { statut: 400 },
        "le champ " + champ + " devrait être obligatoire");
    }
  });

  it("refuse une salle qui n'existe pas", function() {
    refuse({ roomId: 99 }, "La salle 99 n'existe pas");
  });

  it("refuse un roomId qui n'est pas un entier", function() {
    refuse({ roomId: "1" }, "roomId doit être un nombre entier");
    refuse({ roomId: 1.5 }, "roomId doit être un nombre entier");
  });

  it("refuse un intitulé vide ou composé d'espaces", function() {
    refuse({ title: "" }, "L'intitulé est obligatoire");
    refuse({ title: "    " }, "L'intitulé est obligatoire");
  });

  it("limite l'intitulé à 100 caractères", function() {
    validerReservation(donnees({ title: "a".repeat(100) }), salles);
    refuse({ title: "a".repeat(101) }, "L'intitulé ne doit pas dépasser 100 caractères");
  });

  it("refuse une date au mauvais format", function() {
    refuse({ date: "15/12/2026" }, "La date doit exister et être au format AAAA-MM-JJ");
    refuse({ date: "2026-12-5" }, "La date doit exister et être au format AAAA-MM-JJ");
  });

  it("refuse une date qui n'existe pas", function() {
    refuse({ date: "2026-02-30" }, "La date doit exister et être au format AAAA-MM-JJ");
    refuse({ date: "2026-13-01" }, "La date doit exister et être au format AAAA-MM-JJ");
    refuse({ date: "2027-02-29" }, "La date doit exister et être au format AAAA-MM-JJ");
  });

  it("accepte le 29 février d'une année bissextile", function() {
    validerReservation(donnees({ date: "2028-02-29" }), salles);
  });

  it("refuse une heure invalide", function() {
    for (const heure of ["25:00", "9:00", "12:60", "12h00"]) {
      refuse({ start: heure }, "L'heure de début doit être au format HH:MM");
    }
  });

  it("refuse une fin égale ou antérieure au début", function() {
    refuse({ start: "10:00", end: "10:00" }, "L'heure de fin doit être après l'heure de début");
    refuse({ start: "14:00", end: "10:00" }, "L'heure de fin doit être après l'heure de début");
  });

  it("refuse un contact qui n'est pas une adresse e-mail", function() {
    for (const contact of ["", "pas-un-email", "nom@domaine", "nom @example.fr"]) {
      refuse({ contact: contact }, "Le contact doit être une adresse e-mail valide");
    }
  });
});

describe("création, modification et annulation", function() {
  // Les identifiants ne se suivent pas : on simule une réservation annulée (id 2).
  const existantes = [
    { id: 1, roomId: 1, title: "Formation Java", date: "2026-12-15",
      start: "09:00", end: "12:00", contact: "java@example.fr" },
    { id: 3, roomId: 2, title: "Atelier", date: "2026-12-15",
      start: "14:00", end: "17:00", contact: "atelier@example.fr" }
  ];

  it("crée une réservation avec l'identifiant max + 1", function() {
    const resultat = creerReservation(existantes, salles, donnees({ start: "13:00", end: "15:00" }));
    assert.equal(resultat.reservation.id, 4);
    assert.equal(resultat.reservations.length, 3);
  });

  it("ne modifie pas le tableau reçu", function() {
    creerReservation(existantes, salles, donnees({ start: "13:00", end: "15:00" }));
    assert.equal(existantes.length, 2);
  });

  it("refuse une réservation qui chevauche une autre dans la même salle le même jour", function() {
    assert.throws(
      function() { creerReservation(existantes, salles, donnees({ start: "11:00", end: "13:00" })); },
      { statut: 409 }
    );
  });

  it("accepte le même créneau dans une autre salle", function() {
    creerReservation(existantes, salles, donnees({ roomId: 2, start: "09:00", end: "12:00" }));
  });

  it("accepte le même créneau un autre jour", function() {
    creerReservation(existantes, salles, donnees({ date: "2026-12-16" }));
  });

  it("accepte un créneau qui commence à la fin d'un autre", function() {
    creerReservation(existantes, salles, donnees({ start: "12:00", end: "14:00" }));
  });

  it("modifie une réservation sans la considérer en conflit avec elle-même", function() {
    const resultat = modifierReservation(existantes, salles, 1,
      donnees({ title: "Formation Java avancée", start: "10:00", end: "12:30" }));
    assert.deepEqual(resultat.reservation, {
      id: 1, roomId: 1, title: "Formation Java avancée", date: "2026-12-15",
      start: "10:00", end: "12:30", contact: "responsable@example.fr"
    });
    assert.equal(resultat.reservations[0].title, "Formation Java avancée");
  });

  it("refuse de déplacer une réservation sur un créneau occupé", function() {
    assert.throws(
      function() { modifierReservation(existantes, salles, 3, donnees({ start: "10:00", end: "11:00" })); },
      { statut: 409 }
    );
  });

  it("refuse de modifier une réservation inexistante", function() {
    assert.throws(
      function() { modifierReservation(existantes, salles, 42, donnees()); },
      { statut: 404 }
    );
  });

  it("annule une réservation", function() {
    const resultat = annulerReservation(existantes, 1);
    assert.deepEqual(resultat.map(function(r) { return r.id; }), [3]);
  });

  it("refuse d'annuler une réservation inexistante", function() {
    assert.throws(function() { annulerReservation(existantes, 42); }, { statut: 404 });
  });

  it("libère le créneau d'une réservation annulée", function() {
    const restantes = annulerReservation(existantes, 1);
    creerReservation(restantes, salles, donnees({ start: "09:00", end: "12:00" }));
  });
});