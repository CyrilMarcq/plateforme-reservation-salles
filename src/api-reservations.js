const {
  ErreurReservation,
  creerReservation,
  modifierReservation,
  annulerReservation
} = require("./reservations");

function lireCorpsJson(req) {
  return new Promise(function(resolve, reject) {
    let corps = "";
    req.setEncoding("utf8");
    req.on("data", function(morceau) {
      corps += morceau;
    });
    req.on("end", function() {
      try {
        resolve(JSON.parse(corps));
      } catch (erreur) {
        reject(new ErreurReservation(400, "Le corps de la requête doit être du JSON valide"));
      }
    });
    req.on("error", reject);
  });
}

function lireIdentifiant(pathname) {
  const morceaux = pathname.match(/^\/api\/reservations\/([^/]+)$/);
  if (!morceaux) {
    throw new ErreurReservation(404, "Route inconnue");
  }
  if (!/^\d+$/.test(morceaux[1])) {
    throw new ErreurReservation(400, "L'identifiant doit être un nombre entier");
  }
  return Number(morceaux[1]);
}

async function traiterReservations(req, url, stockage) {
  try {
    if (url.pathname === "/api/reservations" && req.method === "POST") {
      const donnees = await lireCorpsJson(req);
      const resultat = creerReservation(
        stockage.lire("reservations.json"), stockage.lire("rooms.json"), donnees);
      stockage.ecrire("reservations.json", resultat.reservations);
      return { statut: 201, corps: resultat.reservation };
    }

    if (url.pathname === "/api/reservations") {
      throw new ErreurReservation(405, "Méthode non autorisée");
    }

    const id = lireIdentifiant(url.pathname);

    if (req.method === "PUT") {
      const donnees = await lireCorpsJson(req);
      const resultat = modifierReservation(
        stockage.lire("reservations.json"), stockage.lire("rooms.json"), id, donnees);
      stockage.ecrire("reservations.json", resultat.reservations);
      return { statut: 200, corps: resultat.reservation };
    }

    if (req.method === "DELETE") {
      const reservations = annulerReservation(stockage.lire("reservations.json"), id);
      stockage.ecrire("reservations.json", reservations);
      return { statut: 200, corps: { message: "Réservation " + id + " annulée" } };
    }

    throw new ErreurReservation(405, "Méthode non autorisée");
  } catch (erreur) {
    if (erreur instanceof ErreurReservation) {
      return { statut: erreur.statut, corps: { error: erreur.message, details: erreur.details } };
    }
    throw erreur;
  }
}

module.exports = { traiterReservations };
