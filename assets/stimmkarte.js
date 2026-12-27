/* Stimmkarten für den Block Wahrnehmung: Ergebnis groß zeigen, Tablet hochhalten, vorne wird gezählt (auswertung.html).
   Löst den QR-Vergleich ab – er hat im Unterricht nicht funktioniert. Es wird nichts übertragen. */
(function () {
  "use strict";
  var Lab = window.Lab;
  function knopf(art) { return 'style="font:700 19px var(--font);min-height:52px;padding:10px 20px;border-radius:12px;border:2px solid ' + (art ? "#fff" : "var(--accent)") + ";background:" + (art ? "#fff" : "var(--paper)") + ";color:" + (art ? "#1d2230" : "var(--accent)") + ';cursor:pointer"'; }
  function zeigen(k, zurueck) {
    var o = document.createElement("div");
    o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "Stimmkarte");
    o.style.cssText = "position:fixed;inset:0;z-index:90;background:#1d2230;color:#fff;display:grid;place-content:center;justify-items:center;gap:22px;padding:24px;text-align:center";
    o.innerHTML = '<p data-f style="margin:0;font-size:22px;max-width:34ch"></p><strong data-a style="font:700 clamp(44px,9vw,104px)/1.05 var(--font-display);max-width:12ch"></strong><p style="margin:0;font-size:19px">Halte das Tablet hoch, damit vorne gezählt werden kann.</p><button type="button" ' + knopf(1) + ">Schließen</button>";
    o.querySelector("[data-f]").textContent = k.frage; o.querySelector("[data-a]").textContent = k.antwort;
    function zu() { o.remove(); document.removeEventListener("keydown", taste); if (zurueck) zurueck.focus(); }
    function taste(e) { if (e.key === "Escape") zu(); if (e.key === "Tab") { e.preventDefault(); o.querySelector("button").focus(); } }
    o.querySelector("button").addEventListener("click", zu); document.addEventListener("keydown", taste);
    document.body.appendChild(o); o.querySelector("button").focus();
  }
  /* karten: [{ frage, antwort }] – ohne Antwort erscheint ein Hinweis statt eines Knopfs */
  Lab.stimmkarten = function (el, karten) {
    el.innerHTML = '<div class="card accent"><h3>Für das Zählen vorne</h3>' + karten.map(function (k, i) {
      return '<div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;margin:10px 0"><span style="flex:1;min-width:210px">' + Lab.esc(k.frage) + " <strong>" + Lab.esc(k.antwort || "Hier fehlt noch dein Ergebnis.") + "</strong></span>" + (k.antwort ? '<button type="button" data-karte="' + i + '" ' + knopf(0) + ">Stimmkarte zeigen</button>" : "") + "</div>";
    }).join("") + '<p class="small" style="margin:0">Gezählt werden Antworten, keine Namen. Es wird nichts übertragen.</p></div>';
    el.querySelectorAll("[data-karte]").forEach(function (b) { b.addEventListener("click", function () { zeigen(karten[+b.getAttribute("data-karte")], b); }); });
  };
})();
