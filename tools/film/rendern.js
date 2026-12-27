/* Rendert die beiden Filme aus ihren Bühnen (jede Bewegung ist eine Funktion der Filmzeit: seek(t)).
   Aufruf aus dem Hauptordner, ein HTTP-Server muss dort laufen (python3 -m http.server 8123):
     node tools/film/rendern.js zielspiel 36 bilder/     → 30 Bilder je Sekunde als JPEG
     ffmpeg -framerate 30 -i bilder/f%04d.jpg -c:v libx264 -pix_fmt yuv420p -crf 23 -movflags +faststart assets/film/zielspiel.mp4
   unfallfilm (6.3 Sekunden) braucht zusätzlich three@0.170.0: npm install three@0.170.0 in tools/film/. */
const { chromium } = require("playwright"), fs = require("fs");
(async () => {
  const [name, dauer, ziel] = process.argv.slice(2);
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await p.goto("http://localhost:8123/tools/film/" + name + ".html"); await p.waitForFunction("window.bereit");
  fs.mkdirSync(ziel, { recursive: true });
  for (let i = 0; i < Math.round(dauer * 30); i++) {
    await p.evaluate(t => seek(t), i / 30);
    await p.screenshot({ path: ziel + "/f" + String(i).padStart(4, "0") + ".jpg", type: "jpeg", quality: 94 });
  }
  await b.close();
})();
