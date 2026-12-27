/* Fassung 2.4: Fisch, Grund, Rubikon, Film, Stimmkarten, Zählen am Board, Unfallfilm.
   Aufruf: NODE_PATH=… node tests/bewegung.js [Ordner] [Bilderordner] */
const { chromium } = require("playwright"), path = require("path"), fs = require("fs");
const W = path.resolve(process.argv[2] || path.join(__dirname, "..")), BILD = process.argv[3], EINZELN = fs.existsSync(W + "/entwurf") ;
let gut = 0, schlecht = 0; const ok = (n, w) => { w ? gut++ : (schlecht++, console.log("FEHLT", n)); };
(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  async function seite(f, speicher, opt) {
    const c = await b.newContext(Object.assign({ viewport: { width: 1180, height: 820 }, offline: true }, opt)), p = await c.newPage(); p.setDefaultTimeout(6000);
    p.on("pageerror", e => ok("Skriptfehler " + f + ": " + e, false));
    p.on("request", r => { if (/^https?:/.test(r.url())) ok("fremder Server " + r.url(), false); });
    await p.goto("file://" + W + "/" + f);
    if (speicher) { await p.evaluate(s => { for (const k in s) localStorage.setItem("psycholabor:" + k, JSON.stringify(s[k])); }, speicher); await p.goto("about:blank"); await p.goto("file://" + W + "/" + f + (speicher["#"] || "")); }
    return p;
  }
  const quer = p => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  async function motiv(f, a, opt) { const p = await seite(f, null, opt); await p.evaluate(() => sessionStorage.setItem("psycholabor:tafel", "1")); await p.reload(); await p.locator(`.k-reg[data-a="${a}"]`).click(); return p; }
  const breit = [1440, 1280, 1180, 820, 768, 390];

  // Fisch
  let p = await motiv("ds10-vergleich.html", "a4"), k = p.locator(".k-werkbank", { hasText: "Fisch im Teich" });
  const rot = () => k.locator("path.f-oxid").evaluate(e => e.getBoundingClientRect().width), gruen = () => k.locator("path.f-petrol").first().evaluate(e => e.getBoundingClientRect().width);
  await k.locator("input").fill("0"); const r0 = await rot(), g0 = await gruen(); await k.locator("input").focus(); for (let i = 0; i < 9; i++) await p.keyboard.press("ArrowRight");
  ok("eigener Fisch bleibt gleich groß", Math.abs(await rot() - r0) < .5); ok("andere werden größer", await gruen() > g0 * 2);
  ok("Text folgt", /niedrig/.test(await k.innerText())); for (const w of breit) { await p.setViewportSize({ width: w, height: 820 }); ok("Fisch " + w, await quer(p) <= 0); }
  await p.reload(); ok("Fisch gespeichert", await p.locator(".k-werkbank", { hasText: "Fisch im Teich" }).locator("input").inputValue() === "9");
  // Grund
  p = await motiv("ds07-wollen.html", "a6"); k = p.locator(".k-werkbank", { hasText: "Grund wandert" });
  for (const [i, w] of ["external", "introjiziert", "identifiziert", "integriert"].entries()) { await k.locator("input").fill(String(i)); ok(w, (await k.locator("output").innerText()) === w); }
  ok("intrinsisch ist kein Schritt", await k.locator("input").getAttribute("max") === "3" && /noch nicht intrinsisch/.test(await k.innerText()));
  for (const w of breit) { await p.setViewportSize({ width: w, height: 820 }); ok("Grund " + w, await quer(p) <= 0); }
  // Rubikon
  p = await motiv("ds11-lesen.html", "a2"); k = p.locator(".k-werkbank", { hasText: "Führe Josef" }); const vor = k.locator('[data-geht="1"]');
  ok("erst schreiben, dann gehen", await vor.isDisabled()); ok("verrät kein Danach", !/Wie fange|Wann, wo/.test(await k.innerText()));
  await k.locator("textarea").fill("Lohnt sich <b>das</b> für mich?"); await vor.click(); ok("Ort angesagt und Fokus", await p.evaluate(() => /^planen/.test(document.activeElement.textContent)));
  await k.locator("textarea").fill("Wann rufe ich dort an?"); await vor.click(); await vor.click();
  ok("beide Sätze nebeneinander, als Text", (await k.locator("blockquote").allInnerTexts()).join("|") === "Lohnt sich <b>das</b> für mich?|Wann rufe ich dort an?");
  for (const w of breit) { await p.setViewportSize({ width: w, height: 820 }); ok("Rubikon " + w, await quer(p) <= 0); }
  await p.reload(); ok("Rubikon gespeichert", await p.locator(".k-werkbank", { hasText: "Führe Josef" }).locator("blockquote").count() === 2);
  // Film Zielspiel
  p = await motiv("ds08-anstrengung.html", "a2"); k = p.locator("video");
  ok("Film startet nicht von selbst", await k.evaluate(v => v.paused && !v.autoplay && v.controls)); ok("Filmdatei da", fs.existsSync(W + "/assets/film/zielspiel.mp4"));
  ok("Film als Text", await p.locator("details", { hasText: "Der Film als Text" }).last().locator("li").count() === 5);

  // Stimmkarten
  async function karte(p, n, re) {
    const t = await p.locator("[id^=karten]:visible").innerText(); ok(n + ": " + t.replace(/\s+/g, " "), re.test(t));
    await p.locator("[data-karte]:visible").first().click(); const d = p.locator("[aria-label=Stimmkarte]"); ok(n + " Karte", await d.count() === 1);
    if (BILD) await p.screenshot({ path: BILD + "/karte-" + n + ".png" });
    await p.keyboard.press("Escape"); ok(n + " Fokus zurück", await d.count() === 0 && await p.evaluate(() => document.activeElement.hasAttribute("data-karte")));
  }
  const s4 = { antw: Array(10).fill({ r: "7", s: "x" }), wordsDone: true, e: "f", p0: 6, L: "A", id: "x" };
  const s5 = { G: "G", id: "x", schaetz: [{ e: 200, s: 2 }, { e: 200, s: 2 }, { e: 200, s: 2 }], wahl: ["A", "B", "C"], fot: [4, 4, 3, 4, 4], vh: { halo: { o: 0, s: "x" } } };
  p = await seite("ds04-erwartungen.html", { ds04b: s4, "#": "#s-5" }); ok("DS 4 wartet ohne Verrat", !/Trick|Liste/.test(await p.locator(".step.active").innerText()));
  p = await seite("ds04-erwartungen.html", { ds04b: s4, "#": "#s-6" }); await karte(p, "ds04-1", /von 3/);
  p = await seite("ds04-erwartungen.html", { ds04b: s4, "#": "#s-7" }); await karte(p, "ds04-2", /Liste A: sympathisch/);
  p = await seite("ds05-andere.html", { ds05b: s5, "#": "#s-5" }); ok("DS 5 wartet ohne Verrat", !/erfunden|Fassung/.test(await p.locator(".step.active").innerText()));
  p = await seite("ds05-andere.html", { ds05b: s5, "#": "#s-6" }); await karte(p, "ds05-1", /mit: zu hoch/);
  p = await seite("ds05-andere.html", { ds05b: s5, "#": "#s-halo" }); await karte(p, "ds05-2", /lächelnd: eher positiv/);
  p = await seite("ds03-gestalten.html", { ds03: { group: "buchstaben", answer: "b", tn: 12, ts: 14, kipp: 1.2, id: "x" } }); await p.locator("#btn-kipp").evaluate(e => e.click());
  await karte(p, "ds03", /● B/); ok("DS 3 verrät die Fassung nicht", !/zwischen/.test(await p.locator("#s-kurs").innerText()));
  p = await seite("ds02-veraenderungsblindheit.html"); const t = await p.evaluate(() => Object.fromEntries(SZENEN_DS02.map(s => [s.id, s.type === "mitte" ? 8 : 18])));
  p = await seite("ds02-veraenderungsblindheit.html", { ds02: { done: true, times: t, found: {}, pred: 5, hyp: "mitte", id: "x" } }); await p.click("#btn-alt"); await p.locator(".step.active [data-next]").click(); await karte(p, "ds02", /Mittelpunkt/);
  for (const f of ["ds02-veraenderungsblindheit", "ds03-gestalten", "ds04-erwartungen", "ds05-andere", "auswertung"]) ok(f + " ohne QR-Vergleich", !/id="qr"|resultURL\(p/.test(fs.readFileSync(W + "/" + f + ".html", "utf8").replace(/eingebettet: lab\.js[\s\S]*?<\/script>/, "")));
  // Board
  p = await seite("auswertung.html");
  for (const d of ["ds02", "ds03", "ds04", "ds05"]) { await p.click(`#tabs [data-k=${d}]`); const pl = p.locator('#view [data-d="1"]'); await pl.first().click(); await pl.first().click(); ok(d + " zählt", await p.locator("#view output").first().innerText() === "2"); await p.locator('#view [data-d="-1"]').first().click(); ok(d + " minus, Fokus bleibt", await p.evaluate(() => document.activeElement.getAttribute("data-d") === "-1") && await p.locator("#view output").first().innerText() === "1"); for (const w of breit) { await p.setViewportSize({ width: w, height: 820 }); ok("Board " + d + " " + w, await quer(p) <= 0); } }
  if (BILD) { await p.setViewportSize({ width: 1280, height: 720 }); await p.click("#tabs [data-k=ds03]"); await p.screenshot({ path: BILD + "/board.png" }); }
  await p.reload(); await p.click("#btn-clear"); await p.click("#btn-ja"); ok("löschen", await p.locator("#view output").first().innerText() === "0");

  // Unfallfilm
  if (EINZELN) for (const g of ["1", "2"]) {
    p = await seite("entwurf/unfallfilm/index.html"); const aktiv = () => p.locator(".step.active").innerText();
    ok("Ankündigung", /Nicht alle bekommen genau dasselbe/.test(await aktiv())); await p.click(`[data-wahl=g] [data-v="${g}"]`); await p.click("#w1");
    ok("Film wartet auf den Knopf", await p.locator("#film").evaluate(v => v.paused)); 
    if (await p.locator("#film").evaluate(v => v.canPlayType('video/mp4; codecs="avc1.64001F"')) === "") console.log("Hinweis: Dieser Browser spielt kein H.264, Film-Ende wird gestellt.");
    await p.locator("#film").evaluate(v => v.dispatchEvent(new Event("ended"))); ok("nur einmal", await p.locator("#start").isHidden()); await p.click("#w2");
    const wort = g === "1" ? /zusammenkrachten/ : /sich berührten/; ok("Wort Gruppe " + g, wort.test(await aktiv()) && !(g === "1" ? /berührten/ : /krachten/).test(await aktiv()));
    ok("leer gesperrt", await p.locator("#w3").isDisabled()); await p.fill("#tempo", g === "1" ? "50" : "35"); await p.reload(); ok("Stand bleibt", await p.inputValue("#tempo") === (g === "1" ? "50" : "35")); await p.click("#w3");
    for (const f of ["farbe", "baum", "glas", "ampel"]) await p.locator(`[data-wahl="a.${f}"] .choice`).first().click(); await p.click("#w4"); ok("wartet ohne Verrat", !/Wort|Glas/.test(await aktiv())); await p.click("#w5");
    await karte(p, "unfall" + g, new RegExp("Gruppe " + g + ": " + (g === "1" ? 50 : 35)));
    await p.click("#board summary"); await p.fill("#b0", "50 60, 40"); await p.fill("#b1", "30 40"); ok("Mittelwerte", /50 km\/h \(3 .*35 km\/h \(2/s.test(await p.innerText("#board-text"))); await p.locator('[data-z="2"][data-d="1"]').click(); ok("Glas zählt", (await p.locator("#board output").allInnerTexts()).join() === "0,0,1,0");
    if (BILD) await p.screenshot({ path: BILD + "/unfall-aufl.png", fullPage: true });
    await p.locator(".step.active [data-next]").click(); for (const w of breit) { await p.setViewportSize({ width: w, height: 820 }); ok("Unfall " + w, await quer(p) <= 0); } await p.locator(".step.active [data-next]").click();
    ok("Deutung erst nach Begründung", (await p.innerText("#deutung")) === ""); await p.click("[data-wahl=e] .choice"); await p.fill("#grund", "Weil das Glas erst später auftaucht"); ok("Deutung da", /Beide Erklärungen/.test(await p.innerText("#deutung")));
    await p.click("#weg"); await p.click("#ja"); await p.waitForTimeout(300); ok("alles gelöscht", /Was hast du gesehen/.test(await aktiv()) && await p.locator("#w1").isDisabled());
  }
  console.log(gut + " von " + (gut + schlecht) + " bestanden"); await b.close(); process.exit(schlecht ? 1 : 0);
})();
