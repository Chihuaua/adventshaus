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

  console.log(`\n${n} Neuigkeiten-Tests bestanden.`);
} finally {
  try { unlinkSync(ziel); } catch { /* egal */ }
}
