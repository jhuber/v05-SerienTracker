// Beschriftung und Farbklasse für jeden Status
const status = { merken: ["MÖCHTE ICH SEHEN", "symbol-violett"], aktuell: ["SCHAUE ICH GERADE", "symbol-orange"], gesehen: ["SCHON GESEHEN", "symbol-blau"] };
// Array laden: gespeicherten JSON-Text in Objekte umwandeln, sonst leeres Array
let serien = JSON.parse(localStorage.getItem("watchlist")) || [];
// Elemente aus der HTML-Seite holen
const liste = document.querySelector(".liste"), anzahl = document.querySelector(".anzahl"), form = document.querySelector("#formular");
// Macht Sonderzeichen harmlos, damit Eingaben kein HTML einschleusen
function sicher(text) {
  const div = document.createElement("div"); // Hilfs-Element erzeugen
  div.textContent = text; // Text als reinen Text setzen
  return div.innerHTML; // Entschärften Text zurückgeben
}
// READ: zeigt alle Einträge als Karten an
function zeigeSerien() {
  // Aus jedem Objekt einen HTML-Text bauen und alles zusammenfügen (Zeilen im Backtick-Text sind HTML)
  liste.innerHTML = serien.map(s => `
    <article class="karte">
      <div class="kartenkopf">
        <div class="symbol ${status[s.status][1]}">${sicher(s.titel[0].toUpperCase())}</div>
        <span class="status ${s.status}">${status[s.status][0]}</span>
      </div>
      <p class="genre">${sicher(s.genre.toUpperCase())}</p>
      <h2>${sicher(s.titel)}</h2>
      ${s.bild ? `<img class="serienbild" src="${sicher(s.bild).replace(/"/g, "&quot;")}" alt="">` : ""}
      ${s.summary ? `<p>${sicher(s.summary)}</p>` : ""}
      <div class="kartenfuss">
        <p class="info">${sicher(s.info)}${s.rating != null ? `${s.info ? "<br>" : ""}Rating: ${sicher(s.rating)}` : ""}</p>
        <p class="aktionen"><button data-aktion="edit" data-id="${s.nr}">Ändern</button> <button data-aktion="delete" data-id="${s.nr}">Löschen</button></p>
      </div>
    </article>`).join("");
  anzahl.textContent = serien.length + " SERIEN"; // Anzahl aktualisieren
  localStorage.setItem("watchlist", JSON.stringify(serien)); // Array als JSON-Text speichern
}
// CREATE und UPDATE: Formular wurde abgeschickt
form.addEventListener("submit", async function (event) {
  event.preventDefault(); // Seite nicht neu laden
  const daten = { titel: form.titel.value.trim(), genre: form.genre.value.trim(), info: form.info.value.trim(), status: form.status.value }; // Eingaben als Objekt
  const knopf = form.querySelector("button[type=submit]");
  knopf.disabled = true;
  try {
    const gefunden = await ladeSerie(daten.titel);
    if (gefunden) {
      const beschreibung = document.createElement("div");
      beschreibung.innerHTML = gefunden.summary || "";
      daten.titel = gefunden.name;
      if (!daten.genre) daten.genre = gefunden.genres.join(", ");
      const staffeln = gefunden._embedded?.seasons?.length;
      if (!daten.info && staffeln) daten.info = staffeln + (staffeln === 1 ? " Staffel" : " Staffeln");
      daten.summary = beschreibung.textContent;
      daten.rating = gefunden.rating.average;
      daten.bild = gefunden.image ? gefunden.image.medium : "";
    } else {
      daten.summary = "";
      daten.rating = null;
      daten.bild = "";
    }
  } catch (fehler) {
    console.error(fehler);
    alert("Die Serie konnte nicht geladen werden.");
    return;
  } finally {
    knopf.disabled = false;
  }
  if (form.nr.value) { // Versteckte ID gefüllt? Dann ändern wir
    const serie = serien.find(s => s.nr == form.nr.value); // Passenden Eintrag suchen
    Object.assign(serie, daten); // Neue Werte in den Eintrag kopieren
  } else { // Sonst legen wir neu an
    serien.push({ nr: Date.now(), ...daten }); // Neuer Eintrag mit eindeutiger ID
  }
  form.reset(); // Felder leeren (auch die versteckte ID)
  form.querySelector("button[type=submit]").textContent = "Hinzufügen"; // Button-Text zurücksetzen
  zeigeSerien(); // Karten neu zeichnen und speichern
});
// Klicks auf "Ändern" und "Löschen" in der Kartenliste abfangen
liste.addEventListener("click", function (event) {
  const knopf = event.target.closest("button"); // Angeklickten Button finden
  if (!knopf) return; // Kein Button getroffen: nichts tun
  const serie = serien.find(s => s.nr == knopf.dataset.id); // Zugehörigen Eintrag suchen
  if (knopf.dataset.aktion === "delete") { // DELETE: Eintrag entfernen
    serien = serien.filter(s => s !== serie); // Alle außer diesem behalten
    zeigeSerien(); // Neu zeichnen und speichern
  } else { // UPDATE vorbereiten: Werte ins Formular laden
    ["nr", "titel", "genre", "info", "status"].forEach(k => form[k].value = serie[k]); // Formularfelder füllen
    form.querySelector("button[type=submit]").textContent = "Speichern"; // Button-Text anpassen
    form.titel.focus(); // Cursor ins erste Feld setzen
  }
});
zeigeSerien(); // Beim Start einmal alle Karten anzeigen


const url = "https://api.tvmaze.com/singlesearch/shows?q=";
async function ladeSerie(titel) {
  const res = await fetch(url + encodeURIComponent(titel) + "&embed=seasons"); // auf Antwort warten
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("TVmaze: " + res.status);
  return await res.json(); // auf JSON warten
}

async function ladeText() {
  const res = await fetch("input.txt");
  const text = await res.text();
  //alert(text);
}

ladeText();
