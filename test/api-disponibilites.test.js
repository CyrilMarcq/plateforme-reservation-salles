const test = require("node:test");
const assert = require("node:assert/strict");
const server = require("../server");

let baseUrl;

test.before(function() {
  return new Promise(function(resolve) {
    server.listen(0, function() {
      baseUrl = "http://localhost:" + server.address().port;
      resolve();
    });
  });
});

test.after(function() {
  server.close();
});

test("GET /api/rooms/available renvoie les salles libres", async function() {
  const response = await fetch(baseUrl + "/api/rooms/available?date=2026-11-10&start=10:00&end=11:00&capacity=10");
  assert.equal(response.status, 200);
  const salles = await response.json();
  assert.deepEqual(salles.map(function(salle) { return salle.name; }), ["Horizon", "Agora"]);
});

test("GET /api/rooms/available renvoie 400 si les critères sont invalides", async function() {
  const response = await fetch(baseUrl + "/api/rooms/available?date=2026-11-10&start=11:00&end=10:00");
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.ok(body.details.length > 0);
});

test("GET /api/rooms/available refuse une capacité en hexadécimal ou en notation scientifique", async function() {
  for (const capacity of ["0x10", "1e1"]) {
    const response = await fetch(baseUrl + "/api/rooms/available?date=2026-11-10&start=10:00&end=11:00&capacity=" + capacity);
    assert.equal(response.status, 400, "capacité " + capacity);
  }
});

test("GET /api/rooms/available accepte un seul filtre", async function() {
  const response = await fetch(baseUrl + "/api/rooms/available?capacity=25");
  assert.equal(response.status, 200);
  const salles = await response.json();
  assert.deepEqual(salles.map(function(salle) { return salle.name; }), ["Agora"]);
});

test("GET /api/rooms/available sans filtre renvoie toutes les salles", async function() {
  const response = await fetch(baseUrl + "/api/rooms/available");
  assert.equal(response.status, 200);
  assert.equal((await response.json()).length, 4);
});

test("la page de recherche et ses fichiers sont servis", async function() {
  for (const [chemin, type] of [["/recherche.html", "text/html"], ["/recherche.js", "text/javascript"], ["/style.css", "text/css"]]) {
    const response = await fetch(baseUrl + chemin);
    assert.equal(response.status, 200, chemin);
    assert.ok(response.headers.get("content-type").startsWith(type), chemin);
  }
});

test("la page d'accueil donne accès à la recherche", async function() {
  const response = await fetch(baseUrl + "/");
  const html = await response.text();
  assert.ok(html.includes('href="/recherche.html"'));
});

test("les fichiers hors du dossier public ne sont pas servis", async function() {
  const response = await fetch(baseUrl + "/../server.js");
  assert.equal(response.status, 404);
});
