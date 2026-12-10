const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const dossierTemporaire = fs.mkdtempSync(path.join(os.tmpdir(), "reservations-"));
for (const fichier of ["rooms.json", "reservations.json"]) {
  fs.copyFileSync(path.join(__dirname, "..", "data", fichier), path.join(dossierTemporaire, fichier));
}
process.env.DATA_DIR = dossierTemporaire;
const server = require("../server");

let adresse;

before(function() {
  return new Promise(function(resolve) {
    server.listen(0, function() {
      adresse = "http://localhost:" + server.address().port;
      resolve();
    });
  });
});

after(function() {
  server.close();
  fs.rmSync(dossierTemporaire, { recursive: true, force: true });
});

function appeler(methode, chemin, corps) {
  return fetch(adresse + chemin, {
    method: methode,
    headers: { "Content-Type": "application/json" },
    body: typeof corps === "string" ? corps : JSON.stringify(corps)
  });
}

const nouvelle = {
  roomId: 1,
  title: "Formation Node",
  date: "2026-11-10",
  start: "13:00",
  end: "15:00",
  contact: "node@example.fr"
};

describe("API des réservations", function() {
  it("garde les routes du projet de départ", async function() {
    assert.equal((await fetch(adresse + "/api/health")).status, 200);
    assert.equal((await fetch(adresse + "/api/rooms")).status, 200);
    assert.equal((await fetch(adresse + "/api/reservations")).status, 200);
  });

  it("POST crée une réservation (201) et l'enregistre", async function() {
    const reponse = await appeler("POST", "/api/reservations", nouvelle);
    assert.equal(reponse.status, 201);
    const creee = await reponse.json();
    assert.equal(creee.id, 4);

    const liste = await (await fetch(adresse + "/api/reservations")).json();
    assert.ok(liste.some(function(r) { return r.id === 4; }));
  });

  it("POST refuse un créneau déjà pris (409)", async function() {
    const reponse = await appeler("POST", "/api/reservations", { ...nouvelle, start: "11:00", end: "12:30" });
    assert.equal(reponse.status, 409);
  });

  it("POST refuse des données invalides (400) en expliquant pourquoi", async function() {
    const reponse = await appeler("POST", "/api/reservations", { ...nouvelle, end: "08:00" });
    assert.equal(reponse.status, 400);
    const corps = await reponse.json();
    assert.deepEqual(corps.details, ["L'heure de fin doit être après l'heure de début"]);
  });

  it("POST refuse un JSON mal formé (400)", async function() {
    const reponse = await appeler("POST", "/api/reservations", "{ pas du json");
    assert.equal(reponse.status, 400);
  });

  it("PUT modifie une réservation (200) et l'enregistre", async function() {
    const reponse = await appeler("PUT", "/api/reservations/4", { ...nouvelle, title: "Node avancé" });
    assert.equal(reponse.status, 200);

    const liste = await (await fetch(adresse + "/api/reservations")).json();
    const modifiee = liste.find(function(r) { return r.id === 4; });
    assert.equal(modifiee.title, "Node avancé");
  });

  it("PUT renvoie 404 pour une réservation inexistante", async function() {
    const reponse = await appeler("PUT", "/api/reservations/999", nouvelle);
    assert.equal(reponse.status, 404);
  });

  it("PUT renvoie 400 pour un identifiant qui n'est pas un nombre", async function() {
    const reponse = await appeler("PUT", "/api/reservations/abc", nouvelle);
    assert.equal(reponse.status, 400);
  });

  it("DELETE annule une réservation, puis renvoie 404 si on recommence", async function() {
    assert.equal((await appeler("DELETE", "/api/reservations/4")).status, 200);

    const liste = await (await fetch(adresse + "/api/reservations")).json();
    assert.ok(!liste.some(function(r) { return r.id === 4; }));

    assert.equal((await appeler("DELETE", "/api/reservations/4")).status, 404);
  });

  it("refuse une méthode non prévue (405)", async function() {
    const reponse = await appeler("PATCH", "/api/reservations/1", nouvelle);
    assert.equal(reponse.status, 405);
  });
});
