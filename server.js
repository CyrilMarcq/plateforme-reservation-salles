const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { rechercherSallesDisponibles } = require("./src/disponibilites");
const { traiterReservations } = require("./src/api-reservations");

const PORT = 3000;
const ROOT = __dirname;
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, "data");
const PUBLIC_DIR = path.join(ROOT, "public");

const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8"
};

function readData(filename) {
  const file = path.join(DATA_DIR, filename);
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function writeData(filename, data) {
  const file = path.join(DATA_DIR, filename);
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
}

function sendJson(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data, null, 2));
}

function serveHome(res) {
  const file = path.join(ROOT, "public", "index.html");
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(fs.readFileSync(file));
}

function servePublicFile(res, pathname) {
  const file = path.normalize(path.join(PUBLIC_DIR, pathname));
  const type = CONTENT_TYPES[path.extname(file)];
  if (!file.startsWith(PUBLIC_DIR + path.sep) || !type || !fs.existsSync(file)) {
    return false;
  }
  res.writeHead(200, { "Content-Type": type });
  res.end(fs.readFileSync(file));
  return true;
}

function searchAvailableRooms(res, params) {
  const criteres = {
    date: params.get("date"),
    start: params.get("start"),
    end: params.get("end"),
    capacity: params.get("capacity")
  };
  try {
    const salles = rechercherSallesDisponibles(
      readData("rooms.json"),
      readData("reservations.json"),
      criteres
    );
    return sendJson(res, 200, salles);
  } catch (erreur) {
    if (erreur.details) {
      return sendJson(res, 400, { error: erreur.message, details: erreur.details });
    }
    throw erreur;
  }
}

const server = http.createServer(function(req, res) {
  const url = new URL(req.url, "http://localhost");

  if (req.method === "GET" && url.pathname === "/") {
    return serveHome(res);
  }

  if (req.method === "GET" && url.pathname === "/api/health") {
    return sendJson(res, 200, { status: "ok" });
  }

  if (req.method === "GET" && url.pathname === "/api/rooms") {
    return sendJson(res, 200, readData("rooms.json"));
  }

  if (req.method === "GET" && url.pathname === "/api/rooms/available") {
    return searchAvailableRooms(res, url.searchParams);
  }

  if (req.method === "GET" && url.pathname === "/api/reservations") {
    return sendJson(res, 200, readData("reservations.json"));
  }

  if (url.pathname.startsWith("/api/reservations")) {
    return traiterReservations(req, url, { lire: readData, ecrire: writeData })
      .then(function(reponse) {
        sendJson(res, reponse.statut, reponse.corps);
      })
      .catch(function(erreur) {
        console.error(erreur);
        sendJson(res, 500, { error: "Erreur interne du serveur" });
      });
  }

  if (req.method === "GET" && !url.pathname.startsWith("/api/") && servePublicFile(res, url.pathname)) {
    return;
  }

  return sendJson(res, 404, { error: "Route inconnue" });
});

if (require.main === module) {
  server.listen(PORT, function() {
    console.log("Application disponible sur http://localhost:" + PORT);
  });
}

module.exports = server;
