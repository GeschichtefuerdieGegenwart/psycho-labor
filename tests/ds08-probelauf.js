/* Prüfskript für Stunde 3, Fassung 2.3 »Probelauf« (ds08-anstrengung.html).
   Aufruf:  node tests/ds08-probelauf.js                 prüft die gebaute Seite im Hauptordner
            node tests/ds08-probelauf.js <Ordner>        prüft eine andere Fassung, z. B. die entpackte Moodle-Datei
            node tests/ds08-probelauf.js <Ordner> <Bilder>   legt zusätzlich Bildschirmfotos ab
   Braucht Playwright mit Chromium. Alle Eingaben sind ausgedacht. */
"use strict";
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const ordner = path.resolve(process.argv[2] || path.join(__dirname, "..")), bilder = process.argv[3];
const URL0 = pathToFileURL(path.join(ordner, "ds08-anstrengung.html")).href, KEY = "psycholabor:motivation:v2";
if (bilder) fs.mkdirSync(bilder, { recursive: true });

let gut = 0; const schlecht = [];
function ok(name, wert, zusatz) { if (wert) gut++; else { schlecht.push(name + (zusatz ? " – " + zusatz : "")); console.log("  FEHLT: " + name + (zusatz ? " – " + zusatz : "")); } }
/* Eine leere Liste besteht nie */
function leerIst(name, geprueft, funde) { ok(name + " (" + geprueft + " geprüft)", geprueft > 0 && !funde.length, geprueft ? [...new Set(funde)].slice(0, 6).join(" | ") : "nichts zu prüfen gefunden"); }

const RUECK = { josef: "Die Belohnung hebt den Wert. Im Modell wird der Wert mit der Erwartung malgenommen.", gleich: "Das käme heraus, wenn man Erwartung und Wert zusammenzählt.", keinem: "Denkst du an den Unterminierungseffekt aus Stunde 2?" };
const HINWEIS = { e: "Das Wort »Erwartung« steht noch nicht da.", w: "Das Wort »Wert« steht noch nicht da.", beide: "Die Wörter »Erwartung« und »Wert« stehen noch nicht da.", nichts: "Beide Fachwörter stehen da." };
const SPROSSEN = ["Bei welcher der zwei Fragen ändert die Belohnung etwas", "Im Modell wird malgenommen. Ist einer der beiden Faktoren fast null", "Stell dir zwei Rechtecke vor.", "Bei Timo. Die Belohnung hebt bei beiden den Wert."];
const IDEEN = ["Die Belohnung hebt bei beiden den Wert: Eine bessere Note", "An der Erwartung ändert die Belohnung nichts.", "Beides wirkt zusammen. Darum bringt derselbe Zuwachs"];
const SCHLEUSE = ["Noch nicht. Zwischen Erwartung und Wert", "Zieh die Breite auf null.", "Null mal zehn ergibt null."];
const GEHEIM = [...Object.values(RUECK), ...Object.values(HINWEIS), ...SPROSSEN, ...IDEEN];
const GUT = "Timo hat eine hohe Erwartung, darum hebt mehr Wert seine Motivation stark.";
const BREITEN = [[1440, 900], [1280, 720], [1180, 820], [820, 1180], [768, 1024], [390, 844]];

(async () => {
  const browser = await chromium.launch();
  const fehler = [];
  async function neu(stand, opt = {}) {
    const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, reducedMotion: opt.bewegung ? "no-preference" : "reduce", offline: true });
    const p = await ctx.newPage(); p.setDefaultTimeout(4000);
    p.on("pageerror", e => fehler.push(String(e))); p.on("console", m => { if (m.type() === "error") fehler.push(m.text()); });
    p.on("request", r => { if (/^https?:/.test(r.url())) fehler.push("Anfrage nach außen: " + r.url()); });
    await p.goto(URL0);
    if (stand || opt.tafel) { await p.evaluate(([k, s, t]) => { if (s) localStorage.setItem(k, JSON.stringify(s)); if (t) sessionStorage.setItem("psycholabor:tafel", "1"); }, [KEY, stand, opt.tafel]); await p.reload(); }
    return p;
  }
  const stand = p => p.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
  const blatt = p => p.locator("#blatt").innerHTML();
  const geh = (p, id) => p.locator(`.k-reg[data-a="${id}"]`).click();
  const foto = async (p, name, voll) => { if (bilder) await p.screenshot({ path: path.join(bilder, name + ".png"), fullPage: !!voll }); };
  const S = (eigen, mehr) => ({ v: 2, st: { ds08: Object.assign({ eigen: eigen || {}, wahl: { fr1: { o: 1, g: "Er hofft nicht mehr." }, fr2: { o: 0, g: "Das passt nicht gut." }, fr3: { o: 0, g: "Er hat es geschafft." } }, verorten: { lage: { anspruch: "ergebnis", leistungsmotiv: "ich", erwartung: "erwartung", wertkomp: "wert" }, geprueft: true, ok: true }, lernspur: "Anstrengen lohnt sich für mich, wenn ich es schaffen kann.", fest: Object.assign({ __lernspur: "Anstrengen lohnt sich für mich, wenn ich es schaffen kann.", linie: "Ich nehme drei Meter, weil es passt." }, (mehr || {}).fest) }, (mehr || {}).rest) } });

  /* ---------- Bausteine spielen ---------- */
  async function wahlen(p, art) {
    const ids = await p.locator("#blatt .k-wahl[data-id]:not([data-zu])").evaluateAll(l => l.map(x => x.dataset.id));
    for (const id of ids) {
      const o = await p.evaluate(([id, art]) => { let r = 0; STUNDE.auftraege.forEach(a => (a.bloecke || []).forEach(b => b.typ === "wahl" && b.items.forEach(z => { if (z.id === id) r = z.opt.findIndex(x => art === "falsch" ? x[1] === "kaum" : x[1] === "zentral"); }))); return r; }, [id, art]);
      const w = p.locator(`#blatt .k-wahl[data-id="${id}"]`);
      if (!(await w.isVisible())) { ok("Wahl " + id + " sichtbar", false); continue; }
      await w.locator(".g-option").nth(o).click(); await w.locator("textarea").fill("Ich wähle das, weil es für mich gut zu dem Fall und zu dem Modell passt."); await w.locator('[data-k="fest"]').click();
    }
  }
  const festlegen = async (p, i, text) => { const f = p.locator("#blatt .k-fest").nth(i); await f.locator("textarea").fill(text); await f.locator("button").click(); };
  async function ansage(p) { await p.click('#blatt [data-k="ansage"]'); await p.click('#blatt [data-k="ansage-ja"]'); }
  async function schleuse(p, art) {
    const o = p.locator('input[name="mal"]');
    if (art === "falsch") { await o.nth(0).check({ force: true }); await p.click("[data-pruef]"); await o.nth(1).check({ force: true }); await p.click("[data-pruef]"); await p.locator("[data-breite]").fill("0"); }
    else { await o.nth(2).check({ force: true }); await p.click("[data-pruef]"); }
  }
  async function versuch(p, wer, text) { await p.check(`input[name="kurz-wer"][value="${wer}"]`, { force: true }); await p.fill('[data-t="feld"] textarea', text); await p.click('[data-tu="pruefen"]'); }
  async function vergleichen(p, j = 0) { for (const i of ["wert", "erwartung", "zusammen"]) await p.locator(`input[data-idee="${i}"]`).nth(j).check({ force: true }); }
  const weiterZu = async p => !(await p.locator("#blatt [data-weiter]").isDisabled());

  async function durchlauf(art) {
    const p = await neu();
    await p.click('#blatt [data-geh="a1"]');
    ok(art + ": Weiter in Auftrag 1 erst gesperrt", !(await weiterZu(p)));
    await p.click('#blatt [data-k="auf"]');
    await festlegen(p, 0, "Ich glaube, bei Josef, weil er mehr Hilfe braucht. Timo macht sowieso, was er will.");
    await p.click("#blatt [data-weiter]"); await ansage(p);
    await festlegen(p, 0, "Ich nehme drei Meter, weil das schwer, aber machbar ist.");
    for (let i = 0; i < 3; i++) { await p.click(`button[data-w="${i}"][data-l="${3 + (i > 0)}"]`); await p.click(`button[data-w="${i}"][data-t="${i ? 0 : 1}"]`); }
    await p.click('#blatt .k-tuer [data-k="auf"]'); await p.click('#blatt .k-tuer [data-k="ja"]');
    await wahlen(p, art); await p.click("#blatt [data-weiter]");
    await wahlen(p, art); await p.click("#blatt [data-weiter]"); await ansage(p);
    const karten = await p.evaluate(() => { let r; STUNDE.auftraege.forEach(a => (a.bloecke || []).forEach(b => { if (b.id === "eccles") r = b.karten.map(k => k[1]); })); return r; });
    const legen = async (i, f) => { await p.click(`.k-stapel .k-chip[data-c="${i}"]`); await p.click(`[data-hier="${f}"]`); };
    if (art === "falsch") { for (let i = 0; i < karten.length; i++) await legen(i, karten[i] === "e" ? "k" : "e"); await p.click('#blatt [data-k="pruefen"]'); await p.click('#blatt [data-k="zurueck"]'); }
    for (let i = 0; i < karten.length; i++) await legen(i, karten[i]);
    await p.click('#blatt [data-k="pruefen"]');
    await p.locator('[data-r="e"]').fill("2"); await p.locator('[data-r="w"]').fill("6");
    await p.fill('[data-b="be"]', "Er sagt, er checke es ohnehin nicht."); await p.fill('[data-b="bw"]', "Er will seinen Vater nicht enttäuschen."); await p.click('.k-werkbank [data-k="fest"]');
    await wahlen(p, art);
    ok(art + ": »Und du?« ist für Schnelle", (await blatt(p)).includes("Für Schnelle · nur für dich · freiwillig"));
    await p.click("#blatt [data-weiter]"); await ansage(p); await wahlen(p, art); await p.click("#blatt [data-weiter]");
    const beg = await p.evaluate(() => Object.keys(EINHEIT.BEGRIFFE).filter(k => EINHEIT.BEGRIFFE[k].ds === "ds08").map(k => [k, EINHEIT.BEGRIFFE[k].z]));
    for (const [b, z] of beg) { await p.click(`.k-chip[data-b="${b}"]`); await p.click(`[data-hierhin="${z}"]`); }
    await p.click('#blatt [data-k="pruefen"]');
    if (await p.locator(".k-verbindung").count()) { for (const s of ["neu", "alt", "art"]) await p.locator(`.k-verbindung [data-k="${s}"]`).selectOption({ index: 1 }); await p.fill('.k-verbindung [data-k="satz"]', "Beides hängt zusammen, weil wer sich kompetent fühlt, auch mehr erwartet."); await p.click('.k-verbindung [data-k="fest"]'); }
    await festlegen(p, 0, "Anstrengen lohnt sich für mich, wenn ich glaube, dass ich es schaffen kann.");
    await p.click("#blatt [data-weiter]");
    if (!(await p.locator('input[name="mal"]').count())) { ok(art + ": Auftrag 7 beginnt mit der Schleuse", false); return { p }; }
    await schleuse(p, art);
    let gelesen = await p.evaluate(() => [...document.querySelectorAll('#blatt [data-block="0"]')].map(x => x.innerText).join(" "));
    await versuch(p, art === "falsch" ? "gleich" : "timo", art === "falsch" ? "Beide wollen die Belohnung doch gleich gern haben." : GUT);
    if (art === "falsch") { for (let i = 0; i < 4; i++) await p.click('[data-tu="hilfe"]'); for (const t of ["rueck", "hilfe", "feld"]) gelesen += " " + await p.locator(`[data-t="${t}"]`).innerText(); await versuch(p, "keinem", "Belohnungen bringen am Ende sowieso niemandem etwas."); gelesen += " " + await p.locator('[data-t="rueck"]').innerText(); }
    else gelesen += " " + await p.locator('[data-t="rueck"]').innerText();
    await p.click('[data-tu="aufdecken"]');
    ok(art + ": Schreibaufgabe wartet auf den Vergleich", !(await p.locator(".k-schreiben").isVisible()));
    await vergleichen(p, art === "falsch" ? 2 : 0);
    await p.click(`[data-weg="${art === "falsch" ? 0 : 2}"]`);
    ok(art + ": Weiche tippt den Zugang an", await p.locator(`.k-schreiben [data-z="${art === "falsch" ? "karte" : "ohne"}"]`).getAttribute("aria-pressed") === "true");
    ok(art + ": »Zur Zusammenfassung« vor dem Text gesperrt", !(await weiterZu(p)));
    await p.click('[data-w="tippen"]');
    await p.fill('.k-schreiben [data-k="tippen"] textarea', Array(12).fill("Josef erwartet nicht mehr, dass er die Aufgaben schafft.").join(" "));
    await p.click('.k-schreiben [data-k="fest"]');
    ok(art + ": nach dem Festlegen steht nur noch der Vorschlag", !(await p.locator("[data-weg]").count()) && (await blatt(p)).includes(art === "falsch" ? "Mit Gerüst: Nimm" : "Weiter: Schreib ohne Hilfe"));
    for (const c of await p.locator(".k-schreiben [data-c]").all()) await c.check({ force: true });
    for (let i = 0; i < 4; i++) await p.locator(`input[name="kann-${i}"]`).nth(0).check({ force: true });
    ok(art + ": Rückblick ist freiwillig", await weiterZu(p) && await p.locator(".k-rueckblick").isVisible());
    await p.click('#blatt [data-weiter]');
    ok(art + ": Zusammenfassung über den Knopf erreicht", await p.locator("#t-z").count() === 1 && new URL(p.url()).hash === "#z");
    return { p, gelesen };
  }

  console.log("2 Keine Sackgasse"); const voll = {};
  for (const art of ["falsch", "richtig"]) { try { voll[art] = await durchlauf(art); } catch (e) { ok("Durchlauf " + art, false, String(e).split("\n")[0]); } }

  /* ---------- 1 Nichts verrät sich ---------- */
  console.log("1 Nichts verrät sich");
  async function frei(p, name, erlaubt) { const h = await blatt(p), alle = [...GEHEIM, ...SCHLEUSE.map(x => x)]; leerIst("nichts verraten: " + name, alle.length, alle.filter(t => h.includes(t) && !erlaubt.includes(t))); for (const t of erlaubt) ok("zu sehen: " + name, h.includes(t), t); }
  async function vomAnfang() {
    let p = await neu(S()); await geh(p, "a7");
    ok("Ansage der Schleuse sagt, wie sie aufgeht", (await blatt(p)).includes("Klappt es zweimal nicht, hilft dir ein Zwischenschritt."));
    ok("Kurzantwort hinter der Schleuse verborgen", !(await p.locator('[data-block="1"]').isVisible()));
    await frei(p, "Schleuse", []); await foto(p, "schleuse-1");
    /* Nur der Knopf zählt, nicht die Pfeiltasten */
    await p.locator('input[name="mal"]').nth(0).focus(); await p.keyboard.press("Space"); await p.keyboard.press("ArrowDown"); await p.keyboard.press("ArrowUp");
    ok("Pfeiltasten zählen keinen Versuch", !((await stand(p)).st.ds08.eigen.mal || {}).v);
    await p.keyboard.press("Tab"); await p.keyboard.press("Enter");
    ok("ein Fehlversuch gezählt", (await stand(p)).st.ds08.eigen.mal.v === 1); await frei(p, "Schleuse, 1. Fehlversuch", [SCHLEUSE[0]]);
    await p.reload(); await frei(p, "Schleuse, 1. Fehlversuch, neu geladen", [SCHLEUSE[0]]);
    await p.locator('input[name="mal"]').nth(1).check({ force: true }); await p.click("[data-pruef]"); await frei(p, "Zwischenschritt", [SCHLEUSE[1]]);
    ok("Frage beim Zwischenschritt gesperrt", await p.locator('input[name="mal"]:not(:disabled)').count() === 0 && await p.locator('input[name="mal"]').count() === 3);
    ok("Regler beginnt bei 4", await p.inputValue("[data-breite]") === "4");
    await p.reload(); await frei(p, "Zwischenschritt, neu geladen", [SCHLEUSE[1]]); await foto(p, "schleuse-3", true);
    await p.focus("[data-breite]"); for (let i = 0; i < 4; i++) await p.keyboard.press("ArrowLeft");
    ok("Breite null öffnet", (await blatt(p)).includes("Breite null, Fläche null: Null mal zehn ergibt null. Der Auftrag ist offen.") && await p.locator('[data-block="1"]').isVisible());
    ok("Fokus steht auf der Meldung", await p.evaluate(() => /Breite null/.test(document.activeElement.innerText)));
    await p.reload(); ok("Schleuse bleibt nach dem Neuladen offen", await p.locator('[data-block="1"]').isVisible());

    for (const [wer, text] of Object.entries(RUECK)) { p = await neu(S({ mal: { v: 0, ok: true } })); await geh(p, "a7"); await frei(p, "Kurzantwort, Schritt 1", [SCHLEUSE[2]]); await versuch(p, wer, "Das ist hier nur eine Vermutung von mir."); await frei(p, "Rückmeldung " + wer, [SCHLEUSE[2], text]); ok(wer + ": noch kein Aufdecken", !(await p.locator('[data-tu="aufdecken"]').count())); }
    for (const [t, h] of [["Er kann das ja und will jetzt auch.", "beide"], ["Seine Erwartung ist viel höher als die andere.", "w"], ["Der Wert steigt ja für ihn stark an.", "e"], ["Die Bewertung ist bei Mathe jetzt sehr wichtig.", "beide"], ["Er erwartet es, darum zählt der WERT viel mehr.", "nichts"]]) { p = await neu(S({ mal: { v: 0, ok: true } })); await geh(p, "a7"); await versuch(p, "timo", t); await frei(p, "Fachwörter " + h, [SCHLEUSE[2], HINWEIS[h]]); ok("Fachwörter " + h + ": Aufdecken nur mit beiden", (await p.locator('[data-tu="aufdecken"]').count() === 1) === (h === "nichts")); }
  }
  try { await vomAnfang(); } catch (e) { ok("Schleuse und Rückmeldung", false, String(e).split("\n")[0]); }

  /* ---------- 4 Neuladen und Tür in jedem Schritt, Löschen ---------- */
  console.log("4 Neuladen, Tür, Löschen");
  async function neuladen() {
    const p = await neu(S({ mal: { v: 0, ok: true } }, { fest: { belohnung: "Ich glaube, bei Josef, weil er es braucht." } }));
    async function tuer(schritt) {
      /* Ein leerer Eintrag der Kurzantwort entsteht schon beim Öffnen – er ist keine Eingabe */
      const eingaben = async () => { const e = (await stand(p)).st.ds08.eigen; if (e.kurz && !e.kurz.p && !e.kurz.w[0] && !e.kurz.t[0]) delete e.kurz; return JSON.stringify(e); };
      const vor = await eingaben();
      const alt = (await stand(p)).st.ds08.verorten;
      await geh(p, "a6"); await p.locator("#blatt .k-chip[data-b]").first().click();
      ok("Tür, " + schritt + ": Auftrag 6 ist wieder offen", (await stand(p)).st.ds08.verorten.ok === false);
      await geh(p, "a7"); ok("Tür, " + schritt + ": Auftrag 7 bleibt offen", !(await p.locator("#blatt .k-tuer").count()));
      await p.reload(); ok("Tür, " + schritt + ": auch nach dem Neuladen", !(await p.locator("#blatt .k-tuer").count()));
      ok("Neuladen, " + schritt + ": Stand unverändert", await eingaben() === vor);
      await p.evaluate(([k, v]) => { const d = JSON.parse(localStorage.getItem(k)); d.st.ds08.verorten = v; localStorage.setItem(k, JSON.stringify(d)); }, [KEY, alt]); await p.reload();
    }
    const feld = '[data-t="feld"] textarea';
    await geh(p, "a7"); await tuer("Schleuse offen");
    await p.check('input[value="gleich"]', { force: true }); await p.fill(feld, "Beide wollen"); await tuer("Schritt 1");
    ok("Schritt 1: halb getippt bleibt", await p.inputValue(feld) === "Beide wollen" && await p.isChecked('input[value="gleich"]') && await p.locator('[data-tu="pruefen"]').isDisabled()); await foto(p, "kurz-1", true);
    await p.fill(feld, "Beide wollen sie <b>gleich</b> gern haben."); await p.click('[data-tu="pruefen"]');
    ok("Schritt 2: Fokus auf der Rückmeldung", await p.evaluate(() => /Das käme heraus/.test(document.activeElement.innerText)));
    ok("Schritt 2: Rückmeldung nicht unter dem Kopf", await p.evaluate(() => { const r = document.activeElement.getBoundingClientRect(), u = document.querySelector(".k-kopf").getBoundingClientRect().bottom; return r.top >= u - 1 && r.top < innerHeight; }));
    ok("Schritt 2: vorbelegt", await p.inputValue(feld) === "Beide wollen sie <b>gleich</b> gern haben." && await p.isChecked('[data-t="feld"] input[value="gleich"]'));
    await p.click('[data-tu="hilfe"]'); await p.click('[data-tu="hilfe"]'); await p.fill(feld, ""); await tuer("Schritt 2");
    ok("Schritt 2: gelöschter Text kommt nicht zurück", await p.inputValue(feld) === ""); ok("Schritt 2: zwei Sprossen stehen noch", await p.locator("[data-sprosse]").count() === 2);
    await p.click('[data-tu="hilfe"]'); ok("vor Sprosse 4 kein Zusatz", !(await p.locator("[data-eigen]").isVisible())); await p.fill(feld, "Timo weiß schon"); await p.click('[data-tu="hilfe"]');
    ok("Sprosse 4: eigener Satz, Text bleibt", await p.locator("[data-eigen]").isVisible() && await p.inputValue(feld) === "Timo weiß schon" && !(await p.locator('[data-tu="hilfe"]').isVisible())); await foto(p, "kurz-2", true);
    await p.fill(feld, GUT); await p.check('[data-t="feld"] input[value="timo"]', { force: true }); await p.click('[data-tu="pruefen"]'); await tuer("Schritt 3");
    const h3 = await blatt(p); ok("Schritt 3: beide Versuche, eine Rückmeldung", h3.includes("Dein erster Versuch: bei beiden") && h3.includes("Dein zweiter Versuch: bei Timo") && h3.includes(HINWEIS.nichts) && !h3.includes(RUECK.gleich) && !(await p.locator("[data-sprosse]").count()));
    ok("Schritt 3: Schülertext ist Text, kein HTML", h3.includes("&lt;b&gt;gleich")); await foto(p, "kurz-3", true);
    await p.click('[data-tu="aufdecken"]'); ok("Schritt 4: drei Ideen", (h => IDEEN.every(t => h.includes(t)))(await blatt(p)) && await p.locator("input[data-idee]").count() === 9);
    await p.locator('input[data-idee="wert"]').nth(1).check({ force: true }); await tuer("Schritt 4");
    const h4 = await p.locator("#blatt").innerText(); ok("Schritt 4: beide Antworten nebeneinander", h4.includes("Ich glaube, bei Josef, weil er es braucht.") && h4.includes(GUT)); ok("Schritt 4: Flächen", h4.includes("5 → 7") && h4.includes("16 → 32"));
    ok("Schritt 4: halber Vergleich sperrt noch", !(await p.locator(".k-schreiben").isVisible()) && await p.isChecked('input[data-idee="wert"][value="1"]')); await foto(p, "kurz-4", true);
    await vergleichen(p); ok("nach drei Vergleichen geht es weiter", await p.locator(".k-schreiben").isVisible()); await p.click('[data-weg="0"]'); await foto(p, "weiche", true);
    await p.reload(); ok("Weiche: Vorschlag nach dem Neuladen", (await blatt(p)).includes("Mit Gerüst: Nimm die Hilfekarte") && await p.locator('[data-weg="0"]').getAttribute("aria-pressed") === "true");
    await p.locator('.k-register [data-k="loeschen-auf"]').click(); await p.locator('.k-register [data-k="loeschen-stunde"]').click(); await p.waitForTimeout(300); await p.reload();
    const d = (await stand(p)).st.ds08 || {}; ok("Eingaben löschen leert alles Neue", !Object.keys(d.eigen || {}).length && !Object.keys(d.fest || {}).length, JSON.stringify(d.eigen));
    /* Freiwilliger zweiter Versuch */
    for (const [name, text, soll] of [["anders", "Timo hat mehr Erwartung, darum zählt der Wert dort mehr.", 2], ["zu kurz", "Timo eben", 1], ["gleich", GUT, 1]]) { const q = await neu(S({ mal: { v: 0, ok: true } })); await geh(q, "a7"); await versuch(q, "timo", GUT); await q.fill(feld, text); await q.click('[data-tu="aufdecken"]'); ok("freiwilliger zweiter Versuch, " + name, (await stand(q)).st.ds08.eigen.kurz.p === soll && (await q.locator("#blatt").innerText()).includes("Am Anfang hast du nichts festgelegt.") && (await blatt(q)).includes(soll === 2 ? text : GUT)); }
    /* Tafelmodus */
    const t = await neu(null, { tafel: true }); await geh(t, "a7"); await t.click('[data-tu="aufdecken"]'); ok("Tafelmodus: sofort aufdecken", (await blatt(t)).includes("Noch nichts geprüft.")); await geh(t, "z"); ok("Tafelmodus: ohne Versuch kein Eintrag", !(await blatt(t)).includes("meine Antwort am Ende"));
  }
  try { await neuladen(); } catch (e) { ok("Neuladen in jedem Schritt", false, String(e).split("\n").slice(0, 4).join(" ")); }

  /* ---------- 3 Alte Arbeit bleibt ---------- */
  console.log("3 Alte Arbeit");
  const altText = "Josef glaubt nicht mehr daran, dass er es schafft.";
  for (const [name, rest, fest] of [["angefangener Text", { schreiben: { "josef-ew": { text: altText, wo: "tippen" } } }, {}], ["festgelegter Text", { schreiben: { "josef-ew": { text: altText, wo: "tippen", fest: true } } }, {}], ["von Hand", { schreiben: { "josef-ew": { text: "", hand: true, wo: "hand", fest: true } } }, {}], ["nur Rückblick", {}, { "linie-jetzt": "Aus drei Würfen kann man nichts ablesen." }]]) {
    try {
      const p = await neu(S({}, { rest: Object.assign({ verbindung: { fest: true, neu: "erwartung", alt: "kompetenz", art: "stärkt", satz: "Ein alter Satz." } }, rest), fest })); await geh(p, "a7");
      const h = await blatt(p); ok("alter Stand, " + name + ": ohne Schleuse", h.includes("Dieser Auftrag ist schon offen. Du hast hier schon gearbeitet.") && !(await p.locator('input[name="mal"]').count()));
      ok("alter Stand, " + name + ": Schreibaufgabe sichtbar", await p.locator(".k-schreiben").isVisible());
      if (rest.schreiben && rest.schreiben["josef-ew"].text) ok("alter Stand, " + name + ": Text da", await p.inputValue('.k-schreiben [data-k="tippen"] textarea') === altText);
      if (fest["linie-jetzt"]) ok("alter Stand: Rückblick da", await p.inputValue(".k-rueckblick textarea") === fest["linie-jetzt"]);
    } catch (e) { ok("alter Stand, " + name, false, String(e).split("\n")[0]); }
  }

  /* ---------- 6 Druck ---------- */
  console.log("6 Druck");
  ok("beide Durchläufe liefern einen vollen Stand für Druck und Zeit", ["falsch", "richtig"].every(a => voll[a] && voll[a].gelesen));
  for (const art of Object.keys(voll)) {
    const p = voll[art].p; if (!p) continue;
    const pdf = await p.pdf({ preferCSSPageSize: true }), seiten = (pdf.toString("latin1").match(/\/Type\s*\/Page\b(?!s)/g) || []).length;
    if (bilder) fs.writeFileSync(path.join(bilder, "lernmappe-" + art + ".pdf"), pdf);
    const t = await p.evaluate(() => document.querySelector("#druck").textContent);
    ok("Lernmappe " + art + ": 4 Seiten", seiten === 4, seiten + " Seiten");
    ok("Lernmappe " + art + ": beide Antworten", t.includes("meine erste Antwort") && t.includes("meine Antwort am Ende") && t.includes(art === "falsch" ? "bei keinem – Belohnungen" : "bei Timo – "));
    const nie = [...GEHEIM, ...SCHLEUSE, "Mit Gerüst: Nimm", "Weiter: Schreib ohne Hilfe", "noch unsicher", "sehr sicher", "hatte ich", "Denkanstoß", "Hilfekarte", "Dein erster Versuch"];
    leerIst("Lernmappe " + art + ": kein Weg, keine Sprosse, kein Vergleich", nie.length, nie.filter(x => t.includes(x)));
  }

  /* ---------- 7 Bild ---------- */
  console.log("7 Bild");
  const kurz = o => Object.assign({ p: 0, w: ["", ""], t: ["", ""], sprosse: 0, auf: false, ab: {} }, o), auf = { mal: { v: 0, ok: true } }, V2 = { p: 2, w: ["gleich", "timo"], t: ["Beide wollen sie gleich gern haben.", GUT] };
  const LAGEN = { a1: [S({}), "a1"], schleuse: [S({ mal: { v: 2, ok: false } }), "a7"], schritt1: [S({ ...auf }), "a7"], schritt2: [S({ ...auf, kurz: kurz({ p: 1, w: ["gleich", "gleich"], t: ["Beide wollen sie gleich gern.", "Beide wollen sie gleich gern."], sprosse: 4 }) }), "a7"], schritt3: [S({ ...auf, kurz: kurz(V2) }), "a7"], schritt4: [S({ ...auf, weiche: 2, kurz: kurz({ ...V2, auf: true, ab: { wert: 0, erwartung: 1, zusammen: 2 } }) }), "a7"], a4: [S({}, { rest: { ansage: { a4: 1 } } }), "a4"], a6: [S({}), "a6"], start: [S({}), "start"] };
  for (const [name, [st, id]] of Object.entries(LAGEN)) for (const [b, h] of BREITEN) {
    const p = await neu(st); await p.setViewportSize({ width: b, height: h }); await geh(p, id);
    const m = await p.evaluate(() => {
      const r = { quer: document.documentElement.scrollWidth - innerWidth, schrift: [], n: 0, ziel: [], z: 0 };
      const sicht = e => e.checkVisibility() && e.getClientRects().length && !e.closest(".k-sr,details:not([open])>:not(summary)");
      const w = document.createTreeWalker(document.querySelector("#blatt"), NodeFilter.SHOW_TEXT);
      while (w.nextNode()) { const e = w.currentNode.parentElement; if (!w.currentNode.textContent.trim() || !sicht(e)) continue; let g = parseFloat(getComputedStyle(e).fontSize); const s = e.closest("svg"); if (s) g *= s.getBoundingClientRect().width / s.viewBox.baseVal.width; r.n++; if (g < 15.95) r.schrift.push(w.currentNode.textContent.trim().slice(0, 30) + " " + g.toFixed(1)); }
      document.querySelectorAll("#blatt button,#blatt input,#blatt textarea,#blatt select,#blatt summary").forEach(e => { if (!sicht(e)) return; const k = (e.type === "radio" || e.type === "checkbox") ? e.closest("label") : e, q = k.getBoundingClientRect(); r.z++; if (q.height < 43.9 || q.width < 43.9) r.ziel.push((e.textContent || e.name || e.type).trim().slice(0, 30) + " " + Math.round(q.width) + "×" + Math.round(q.height)); });
      return r;
    });
    ok(`${name} ${b}: kein seitliches Scrollen`, m.quer <= 0, m.quer + " px"); leerIst(`${name} ${b}: Schrift ab 16 px`, m.n, m.schrift); if (name !== "start" || m.z) leerIst(`${name} ${b}: Ziele ab 44 px`, m.z, m.ziel);
    if ([1280, 1180, 820, 390].includes(b)) await foto(p, `${name}-${b}`, true);
    await p.context().close();
  }
  { const p = await neu(LAGEN.schritt4[0]); await geh(p, "a7"); ok("weniger Bewegung: nichts bewegt sich", await p.evaluate(() => document.getAnimations().filter(a => a.playState === "running").length) === 0); }
  { const p = await neu(); let n = 0; for (let i = 1; i <= 7; i++) { await p.evaluate(() => sessionStorage.setItem("psycholabor:tafel", "1")); await p.reload(); await geh(p, "a" + i); if ((await p.locator("#blatt .k-meta").first().innerText()).includes("ohne KI")) n++; } ok("Marke »ohne KI« in sieben Aufträgen", n === 7, n + " von 7"); await geh(p, "start"); ok("Deckblatt: Satz zur KI", (await blatt(p)).includes("Heute arbeitest du ohne KI.")); }

  /* ---------- 10 Zeit (Formel in docs/motivation-einheit.md) ---------- */
  console.log("10 Zeit am Gerät");
  for (const art of Object.keys(voll)) {
    const { p, gelesen } = voll[art]; if (!p || !gelesen) continue; let summe = 0, plan = 0; const zeilen = [];
    for (let i = 1; i <= 7; i++) {
      await geh(p, "a" + i);
      const m = await p.evaluate(i => {
        /* Zugeklappte Hilfen zählen nicht mit – so sind auch die Werte in der Zeittabelle gemessen */
        const a = STUNDE.auftraege.find(x => x.id === "a" + i), bl = document.querySelectorAll("#blatt [data-block]"); let wo = 0, wahl = 0, fest = 0, karten = 0, schreib = 0;
        a.bloecke.forEach((b, j) => { if (b.optional) return; wo += bl[j].innerText.trim().split(/\s+/).length; if (b.typ === "wahl") wahl += b.items.length; if (["fest", "verbindung", "lernspur"].includes(b.typ)) fest++; if (b.typ === "sortieren") karten += b.karten.length; if (b.typ === "verorten") karten += 4; if (b.typ === "schreiben") schreib += b.mind / 8; });
        return { wo, wahl, fest, karten, schreib, min: a.min };
      }, i);
      if (i === 7) { m.wo += gelesen.trim().split(/\s+/).length; m.wahl += art === "falsch" ? 3 : 2; m.fest += art === "falsch" ? 2 : 1; }
      const min = m.wo / 150 + .75 * m.wahl + 1.5 * m.fest + .2 * m.karten + m.schreib; summe += min; plan += m.min; zeilen.push(`Auftrag ${i}: ${min.toFixed(1)} von ${m.min} Min. (${m.wo} Wörter)`);
      /* Der Weg »alles falsch, alle Hilfen« ist der längste: Er wird gemeldet, nicht als Fehler gezählt */
      if (art === "falsch" && min >= m.min) console.log(`  HINWEIS: Auftrag ${i} dauert auf dem längsten Weg ${min.toFixed(1)} statt ${m.min} Minuten`);
      else ok(`Zeit ${art}, Auftrag ${i}: Gerät unter Plan`, min < m.min, min.toFixed(1) + " von " + m.min);
    }
    console.log("  " + art + "\n    " + zeilen.join("\n    ") + `\n    Summe ${summe.toFixed(1)} von ${plan} Min., mit Start und Zusammenfassung ${plan + 8}`);
    ok("Planzeit unter 90", plan + 8 < 90, String(plan + 8));
  }
  leerIst("Konsole ohne Fehler, keine Anfrage nach außen", 1, fehler);
  await browser.close();
  console.log(`\n${gut} bestanden, ${schlecht.length} nicht bestanden`);
  if (schlecht.length) { console.log(schlecht.map(x => " – " + x).join("\n")); process.exit(1); }
})();
