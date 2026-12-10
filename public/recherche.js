const formulaire = document.getElementById("recherche");
const message = document.getElementById("message");
const resultats = document.getElementById("resultats");

function afficherSalle(room) {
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
  resultats.appendChild(card);
}

async function rechercher(event) {
  event.preventDefault();
  resultats.innerHTML = "";
  message.textContent = "Recherche en cours...";

  const params = new URLSearchParams();
  new FormData(formulaire).forEach(function(valeur, cle) {
    if (valeur !== "") {
      params.append(cle, valeur);
    }
  });

  try {
    const response = await fetch("/api/rooms/available?" + params.toString());
    const data = await response.json();

    if (!response.ok) {
      message.textContent = (data.details || [data.error]).join(" ");
      return;
    }

    if (data.length === 0) {
      message.textContent = "Aucune salle disponible pour ces criteres.";
      return;
    }

    message.textContent = data.length + " salle(s) disponible(s).";
    data.forEach(afficherSalle);
  } catch (error) {
    message.textContent = "Impossible de contacter le serveur.";
  }
}

formulaire.addEventListener("submit", rechercher);
