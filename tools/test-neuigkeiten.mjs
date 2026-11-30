// Prüfungen für die neuen Freigabe-Hinweise im Adventshaus:
//   • Hausdeko erscheint erst nach dem Schließen der großen Kalenderansicht.
//   • Mehrere Türchen werden nacheinander eingeblendet.
//   • Frisch freigeschaltete Interaktionsgegenstände glitzern bis zum ersten Klick.
import assert from "node:assert/strict";
import { build } from "esbuild";
import { writeFileSync, unlinkSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const bundle = await build({
  stdin: {
    contents: 'export { House } from "./src/game/house"; export * from "./src/game/deko";',
    resolveDir: process.cwd(),
    loader: "ts",
  },
  bundle: true, write: false, platform: "node", format: "esm",
});
const ziel = path.resolve(".test-neuigkeiten-bundle.mjs");
writeFileSync(ziel, bundle.outputFiles[0].text);
const G = await import(`${pathToFileURL(ziel).href}?${Date.now()}`);

let n = 0;
const test = (name, run) => { run(); n++; console.log(`OK  ${name}`); };

/** Haus ohne Browser: nur die Felder, die Deko, Glitzer und Einblendung anfassen. */
function haus() {
  const h = Object.create(G.House.prototype);
  h.welt = "adventshaus";
  h.ausbauVorschau = null;
  h.adventStand = { jahr: 2026, offen: [], reihenfolge: [] };
  h.ausbauSet = new Set();
  h.dekoMaske = new Array(24).fill(false);
  h.dekoZielMaske = [];
  h.dekoWartend = [];
  h.dekoWartezeit = 0;
  h.dekoLaeuft = false;
  h.neuGlitzer = new Set();
  h.freiPending = [];
  h.freiBanner = null;
  h.freiBannerT = 0;
  h.dirty = false;
  h.adventFullscreen = false;
  h.adventZoomT = 0;
  return h;
}

function oeffne(h, tag) {
  h.adventStand.offen.push(tag);
  h.ausbauNachTuerchen(tag);
}

try {
  test("Hausdeko bleibt bis zum Schließen der Kalenderansicht unsichtbar", () => {
    const h = haus();
    oeffne(h, 14);
    assert.equal(h.dekoMaske.some(Boolean), false, "vor dem Schließen keine neue Deko");
    assert.equal(h.dekoWartend.length, 1, "Deko-Gruppe vorgemerkt");
  });

  test("Mehrere Türchen erscheinen nacheinander", () => {
    const h = haus();
    oeffne(h, 14);
    oeffne(h, 15);
    assert.equal(h.dekoMaske.some(Boolean), false, "während der Kalenderansicht keine Deko");
    assert.equal(h.dekoWartend.length, 2, "zwei Deko-Gruppen warten");

    h.dekoWarteschlangeStarten();
    h.dekoWartezeit = 0;
    h.updateDekoEinblendung(0.016);
    assert.equal(h.dekoMaske.filter(Boolean).length, 3, "Türchen 14 zeigt seine drei Stücke zusammen");
    assert.equal(h.dekoWartend.length, 1, "Türchen 15 wartet noch");
    assert.equal(h.dekoMaske[1], false, "noch kein Stück von Türchen 15");

    h.dekoWartezeit = 0;
    h.updateDekoEinblendung(0.016);
    assert.equal(h.dekoMaske[1], true, "Türchen 15 erscheint danach");
    assert.equal(h.dekoWartend.length, 0, "Warteschlange ist leer");
  });

  test("Eine erneut geöffnete Tafel pausiert die Einblendung", () => {
    const h = haus();
    oeffne(h, 14);
    h.dekoWarteschlangeStarten();
    h.adventFullscreen = true;
    h.dekoWartezeit = 0;
    h.updateDekoEinblendung(5);
    assert.equal(h.dekoMaske.some(Boolean), false, "offene Tafel pausiert");
    h.adventFullscreen = false;
    h.updateDekoEinblendung(0.016);
    assert.equal(h.dekoMaske.some(Boolean), true, "nach dem Schließen kommt die Deko");
  });

  test("Frisch freigeschaltete Interaktionsgegenstände werden vorgemerkt", () => {
    const h = haus();
    oeffne(h, 8);
    assert.ok(h.neuGlitzer.has("klavier"), "Klavier glitzert");
    oeffne(h, 14);
    assert.ok(h.neuGlitzer.has("platten"), "Plattenspieler glitzert");
    oeffne(h, 4);
    assert.ok(h.neuGlitzer.has("mikrofon"), "Mikrofon glitzert");
    oeffne(h, 15);
    assert.ok(h.neuGlitzer.has("wetterstation"), "Wetterstation glitzert");
    oeffne(h, 18);
    assert.ok(h.neuGlitzer.has("kerzen"), "Klavierkerzen glitzern");
    oeffne(h, 20);
    assert.ok(h.neuGlitzer.has("xmaskiste"), "Weihnachtskiste glitzert");
    oeffne(h, 22);
    assert.ok(h.neuGlitzer.has("lavalampe"), "Lavalampe glitzert");
    oeffne(h, 11);
    assert.equal(h.neuGlitzer.size, 7, "TV-Programme sind kein neuer Gegenstand");
  });

  test("Der erste Klick beendet das Glitzern dauerhaft", () => {
    const h = haus();
    oeffne(h, 8);
    assert.ok(h.neuGlitzer.has("klavier"));
    let ops = 0;
    const c = {
      save() { ops++; }, restore() { ops++; }, beginPath() {}, moveTo() {}, lineTo() {},
      closePath() {}, fill() { ops++; }, arc() {}, translate() {}, rotate() {},
      globalAlpha: 1, globalCompositeOperation: "source-over", fillStyle: "#000",
    };
    h.einzug = { leer: false };
    h.tvZoom = null;
    h.stations = [{ id: "klavier", hits: [[545, 142, 46, 58]] }];
    h.drawNeuGlitzer(c);
    assert.ok(ops > 10, "Glitzer wird gezeichnet");
    h.neuGlitzerErledigt("klavier");
    assert.equal(h.neuGlitzer.has("klavier"), false, "erster Klick beendet den Glitzer");
    ops = 0;
    h.drawNeuGlitzer(c);
    assert.equal(ops, 0, "danach wird nichts mehr gezeichnet");
  });

  test("Nach dem Schließen der Großansicht: nur Teleflauschi-Gegenstände in der Mitte", () => {
    const h = haus();
    oeffne(h, 8);
    oeffne(h, 14);
    oeffne(h, 17); // hat keinen Teleflauschi-Gegenstand
    assert.equal(h.freiBanner, null, "während der Großansicht keine Anzeige");
    // Schließen simulieren: Die Ansicht läuft auf null, dann greift die Schlusslogik.
    h.adventFullscreen = true;
    h.adventSchliessen = true;
    h.adventZoomT = 0.01;
    h.adventWarteT = 0;
    h.adventAnims = new Map();
    h.adventSternT = 0;
    h.activity = null;
    h.renoWarteschlangeStarten = () => {};
    h.dekoWarteschlangeStarten = () => {};
    h.adventAktualisieren(0.05);
    assert.deepEqual(h.freiBanner, ["Nussknacker", "Eisenbahn"], "nur Teleflauschi-Gegenstände, nicht Klavier oder Plattenspieler");
    assert.equal(h.freiBannerT, 7, "Anzeige läuft 7 Sekunden");
    assert.equal(h.freiPending.length, 0, "Vormerkung ist verbraucht");
  });

  test("Türchen ohne Teleflauschi-Gegenstand zeigen keinen Text in der Mitte", () => {
    const h = haus();
    for (const tag of [6, 17, 18, 19, 20, 21, 22, 23]) oeffne(h, tag);
    assert.equal(h.freiPending.length, 0, "keine Teleflauschi-Gegenstände vorgemerkt");
    h.adventFullscreen = true;
    h.adventSchliessen = true;
    h.adventZoomT = 0.01;
    h.adventWarteT = 0;
    h.adventAnims = new Map();
    h.adventSternT = 0;
    h.activity = null;
    h.renoWarteschlangeStarten = () => {};
    h.dekoWarteschlangeStarten = () => {};
    h.adventAktualisieren(0.05);
    assert.equal(h.freiBanner, null, "kein Banner ohne Teleflauschi-Gegenstand");
  });

  test("Die Anzeige verschwindet nach 7 Sekunden automatisch oder sofort beim Anklicken", () => {
    const h = haus();
    h.freiBanner = ["Futternapf"];
    h.freiBannerT = 7;
    h.dirty = false;
    h.adventFullscreen = false;
    const c = {
      save() {}, restore() {}, beginPath() {}, roundRect() {}, fill() {}, stroke() {},
      fillText() {}, measureText: (t) => ({ width: t.length * 6 }), globalAlpha: 1,
      fillStyle: "", textAlign: "", textBaseline: "", font: "",
    };
    h.welt = "adventshaus";
    h.drawFreiBanner(c);
    assert.deepEqual(h.freiBanner, ["Futternapf"], "Zeichnen entfernt sie nicht");
    // Nach 6.9 Sekunden noch sichtbar:
    h.updateFreiBanner(6.9);
    assert.deepEqual(h.freiBanner, ["Futternapf"], "vor Ablauf der 7 Sekunden noch sichtbar");
    // Nach insgesamt >= 7 Sekunden verschwunden:
    h.updateFreiBanner(0.2);
    assert.equal(h.freiBanner, null, "nach 7 Sekunden automatisch verschwunden");
    assert.equal(h.freiBannerT, 0);

    // Vorheriges Wegklicken entfernt die Anzeige sofort:
    h.freiBanner = ["Futternapf"];
    h.freiBannerT = 7;
    assert.equal(h.freiBannerWeg(), true, "Klick entfernt sie");
    assert.equal(h.freiBanner, null);
    assert.equal(h.freiBannerT, 0);
    assert.equal(h.freiBannerWeg(), false, "zweiter Klick ohne Anzeige ist ein normaler Klick");
  });

  test("Anzeige: Schrift, Hintergrund, Boxhöhe und Umbruch bei vielen Gegenständen", () => {
    const h = haus();
    h.welt = "adventshaus";
    h.freiBanner = ["Eisenbahn"];
    const aufrufe = [];
    const c = {
      save() {}, restore() {}, beginPath() {}, stroke() {},
      roundRect(x, y, w, hh, r) { aufrufe.push(["box", x, y, w, hh, r]); },
      fill() { aufrufe.push(["fill", this.fillStyle]); },
      fillText(t) { aufrufe.push(["text", t]); },
      measureText: (t) => ({ width: t.length * 6.5 }), globalAlpha: 1, fillStyle: "", font: "",
      textAlign: "", textBaseline: "",
    };
    h.drawFreiBanner(c);
    assert.ok(aufrufe.some((a) => a[0] === "box" && a[4] === 20 && a[5] === 5), "Boxhöhe 20, Radius 5");
    assert.ok(aufrufe.some((a) => a[0] === "text" && a[1] === "Eisenbahn"), "nur der Name steht da");
    assert.equal(c.font, '600 11px "Space Grotesk", sans-serif');

    // Bei vielen Gegenständen bleibt jede Box innerhalb des sicheren 720-px-Bereichs.
    aufrufe.length = 0;
    h.freiBanner = Array.from({ length: 16 }, (_, i) => `Gegenstand ${i + 1}`);
    h.drawFreiBanner(c);
    const boxen = aufrufe.filter((a) => a[0] === "box");
    assert.ok(boxen.length >= 2, "bricht bei vielen Gegenständen um");
    for (const [, bx, , bw, bh] of boxen) {
      assert.equal(bh, 20);
      assert.ok(bx >= 96 && bx + bw <= 864 && bw <= 720, `Box im sicheren Bereich: x=${bx} w=${bw}`);
    }
  });

  test("Der Wandkalender glitzert, sobald er geliefert ist – bis zum ersten Klick", () => {
    const h = haus();
    h.neuGlitzer = new Set(["adventskalender"]);
    h.stations = [{ id: "adventskalender", hits: [[438, 336, 54, 56]] }];
    h.einzug = { leer: false };
    h.tvZoom = null;
    let ops = 0;
    const c = { save() { ops++; }, restore() { ops++; }, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {},
      fill() { ops++; }, arc() {}, translate() {}, rotate() {}, globalAlpha: 1, globalCompositeOperation: "source-over", fillStyle: "#000" };
    h.drawNeuGlitzer(c);
    assert.ok(ops > 10, "Glitzer am Kalender");
    h.neuGlitzerErledigt("adventskalender");
    assert.equal(h.neuGlitzer.has("adventskalender"), false, "erster Klick beendet es");
  });

  console.log(`\n${n} Neuigkeiten-Tests bestanden.`);
} finally {
  try { unlinkSync(ziel); } catch { /* egal */ }
}
