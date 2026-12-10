(function() {
  const formulaire = document.getElementById("formulaire-reservation");
  const titreFormulaire = document.getElementById("titre-formulaire");
  const message = document.getElementById("message-reservation");
  const boutonAbandon = document.getElementById("abandonner-modification");
  const CHAMPS = ["roomId", "title", "date", "start", "end", "contact"];

  let salles = [];
  let idEnModification = null;

  function afficherMessage(texte, estUneErreur) {
    message.textContent = texte;
    message.className = estUneErreur ? "erreur" : "succes";
  }

  async function appelerApi(methode, url, donnees) {
    const reponse = await fetch(url, {
      method: methode,
      headers: { "Content-Type": "application/json" },
      body: donnees ? JSON.stringify(donnees) : undefined
    });
    const resultat = await reponse.json();
    if (!reponse.ok) {
      const details = resultat.details && resultat.details.length
        ? " : " + resultat.details.join(" ; ")
        : "";
      throw new Error(resultat.error + details);
    }
    return resultat;
  }

  async function chargerSalles() {
    salles = await (await fetch("/api/rooms")).json();
    const liste = formulaire.elements.roomId;
    salles.forEach(function(salle) {
      const option = document.createElement("option");
      option.value = salle.id;
      option.textContent = salle.name + " (" + salle.capacity + " places)";
      liste.appendChild(option);
    });
  }

  function nomDeLaSalle(roomId) {
    const salle = salles.find(function(s) { return s.id === roomId; });
    return salle ? salle.name : "Salle inconnue";
  }

  async function afficherReservations() {
    const reservations = await (await fetch("/api/reservations")).json();
    const conteneur = document.getElementById("reservations");
    conteneur.innerHTML = "";
    if (reservations.length === 0) {
      conteneur.textContent = "Aucune réservation.";
    }
    reservations.forEach(function(reservation) {
      const ligne = document.createElement("article");
      ligne.className = "reservation";

      const texte = document.createElement("span");
      texte.textContent = reservation.title + " - " + nomDeLaSalle(reservation.roomId)
        + " - " + reservation.date + " de " + reservation.start + " à " + reservation.end
        + " (" + reservation.contact + ")";

      const boutonModifier = document.createElement("button");
      boutonModifier.textContent = "Modifier";
      boutonModifier.addEventListener("click", function() {
        commencerModification(reservation);
      });

      const boutonAnnuler = document.createElement("button");
      boutonAnnuler.textContent = "Annuler la réservation";
      boutonAnnuler.addEventListener("click", function() {
        annuler(reservation);
      });

      ligne.append(texte, boutonModifier, boutonAnnuler);
      conteneur.appendChild(ligne);
    });
  }

  function commencerModification(reservation) {
    idEnModification = reservation.id;
    CHAMPS.forEach(function(champ) {
      formulaire.elements[champ].value = reservation[champ];
    });
    titreFormulaire.textContent = "Modifier « " + reservation.title + " »";
    boutonAbandon.hidden = false;
    formulaire.scrollIntoView({ behavior: "smooth" });
  }

  function terminerModification() {
    idEnModification = null;
    formulaire.reset();
    titreFormulaire.textContent = "Nouvelle réservation";
    boutonAbandon.hidden = true;
  }

  async function annuler(reservation) {
    if (!confirm("Annuler la réservation « " + reservation.title + " » ?")) {
      return;
    }
    try {
      await appelerApi("DELETE", "/api/reservations/" + reservation.id);
      if (idEnModification === reservation.id) {
        terminerModification();
      }
      afficherMessage("Réservation annulée.", false);
      await afficherReservations();
    } catch (erreur) {
      afficherMessage(erreur.message, true);
    }
  }

  formulaire.addEventListener("submit", async function(evenement) {
    evenement.preventDefault();
    const champs = formulaire.elements;
    const donnees = {
      roomId: Number(champs.roomId.value),
      title: champs.title.value,
      date: champs.date.value,
      start: champs.start.value,
      end: champs.end.value,
      contact: champs.contact.value
    };
    try {
      if (idEnModification === null) {
        await appelerApi("POST", "/api/reservations", donnees);
        afficherMessage("Réservation créée.", false);
      } else {
        await appelerApi("PUT", "/api/reservations/" + idEnModification, donnees);
        afficherMessage("Réservation modifiée.", false);
      }
      terminerModification();
      await afficherReservations();
    } catch (erreur) {
      afficherMessage(erreur.message, true);
    }
  });

  boutonAbandon.addEventListener("click", terminerModification);

  chargerSalles()
    .then(afficherReservations)
    .catch(function(erreur) {
      console.error(erreur);
      afficherMessage("Impossible de charger les réservations.", true);
    });
})();
