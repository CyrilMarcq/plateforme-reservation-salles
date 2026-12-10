const formulaire = document.getElementById("recherche");
const message = document.getElementById("message");
const resultats = document.getElementById("resultats");

const DELAI_SAISIE_MS = 300;
let numeroRecherche = 0;
let controleurEnCours = null;
let minuteur = null;

function creerCarteSalle(room) {
  const card = document.createElement("article");
  card.className = "room";
  const title = document.createElement("h3");
  title.textContent = room.name;
  const capacity = document.createElement("p");
  capacity.textContent = "Capacite : " + room.capacity + " personnes";
  const location = document.createElement("p");
  location.textContent = room.location;
  const description = document.createElement("p");
  description.textContent = room.description;
  card.append(title, capacity, location, description);
  return card;
}

function afficher(texte, salles) {
  message.textContent = texte;
  resultats.replaceChildren(...(salles || []).map(creerCarteSalle));
}

function lireCriteres() {
  const params = new URLSearchParams();
  new FormData(formulaire).forEach(function(valeur, cle) {
    if (valeur !== "") {
      params.append(cle, valeur);
    }
  });
  return params;
}

async function rechercher() {
  clearTimeout(minuteur);
  numeroRecherche += 1;
  const numero = numeroRecherche;

  if (controleurEnCours) {
    controleurEnCours.abort();
  }

  if (!formulaire.checkValidity()) {
    controleurEnCours = null;
    afficher("Un filtre est incomplet ou invalide : verifiez la date, les heures et la capacite.");
    return;
  }

  controleurEnCours = new AbortController();
  afficher("Recherche en cours...");

  try {
    const response = await fetch("/api/rooms/available?" + lireCriteres().toString(), {
      signal: controleurEnCours.signal
    });
    const data = await response.json();

    if (numero !== numeroRecherche) {
      return;
    }

    if (!response.ok) {
      afficher((data.details || [data.error]).join(" "));
    } else if (data.length === 0) {
      afficher("Aucune salle disponible pour ces criteres.");
    } else {
      afficher(data.length + " salle(s) disponible(s).", data);
    }
  } catch (error) {
    if (error.name !== "AbortError" && numero === numeroRecherche) {
      afficher("Impossible de contacter le serveur.");
    }
  }
}

function programmerRecherche() {
  numeroRecherche += 1;
  afficher("Recherche en cours...");
  clearTimeout(minuteur);
  minuteur = setTimeout(rechercher, DELAI_SAISIE_MS);
}

formulaire.addEventListener("submit", function(event) {
  event.preventDefault();
  rechercher();
});

formulaire.addEventListener("input", programmerRecherche);
formulaire.addEventListener("change", programmerRecherche);
formulaire.addEventListener("reset", programmerRecherche);

rechercher();
