// Prüfungen für Arbeitsansicht und Verschenk-Version in einer Datei:
//   • Arbeitsansicht (GESCHENK_FORM = false): alle Steine inklusive Startseite-Stein, UFO und Studio.
//   • Verschenk-Version (#geschenk, geschenk = true): kein UFO, kein Probestein, keine Kies-Mulden,
//     nur der Stein ins Gruselhaus (Beta) und dort nur zurück.
//   • Welt-Wechsel speichert erst den Stand der alten Welt, dann wechselt er.
//   • Jede Welt hat ihren eigenen Speicherschlüssel (kein Zurücksetzen).
//   • Adventskalender bleibt ungebunden an Datum (ADVENT_TUERCHEN_DATUM = false).
import assert from "node:assert/strict";
import { build } from "esbuild";
import { readFileSync, writeFileSync, unlinkSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const bundle = await build({
  stdin: {
    contents: 'export * from "./src/game/steine"; export { GESCHENK_FORM } from "./src/game/geschenk"; export { House, zeichneAdventshausStartbild } from "./src/game/house"; export { ADVENT_TUERCHEN_DATUM } from "./src/game/adventshaus-ausbau";',
    resolveDir: process.cwd(), loader: "ts",
  },
  bundle: true, write: false, format: "esm", platform: "node",
});
const datei = path.resolve(".test-geschenk-bundle.mjs");
writeFileSync(datei, bundle.outputFiles[0].text);
const G = await import(`${pathToFileURL(datei).href}?${Date.now()}`);

let n = 0;
const test = (name, fn) => { fn(); n++; console.log(`  ok ${name}`); };

test("Arbeitsansicht ist der Grundmodus, Verschenk-Version steckt in derselben Datei", () => {
  assert.equal(G.GESCHENK_FORM, false, "Standard: alle Steine, UFO und Studios aktiv");
  const app = readFileSync("src/App.tsx", "utf8");
  assert.ok(app.includes('"#adventshaus"') && app.includes('"#geschenk"') && app.includes('"#geschenk-gruselhaus"'));
  assert.ok(app.includes('if (hash === "#start") return <StartScreen />;'), "nur #start öffnet die Startseite");
  assert.ok(!app.includes('hash === "" || hash === "#" || hash === "#start"'), "leerer Aufruf öffnet direkt das Adventshaus");
  assert.ok(app.includes('return <HouseView key="adventshaus" welt="adventshaus" geschenk={false} />;'), "Standardansicht ist die Adventshaus-Arbeitsansicht");
});

test("Arbeitsansicht: unten gibt es den Stein zur Startseite plus alle Steine", () => {
  const s = G.steinSlots("adventshaus", false);
  const start = s.find((x) => x.aktion === "start");
  assert.ok(start, "Startseite-Stein vorhanden");
  assert.equal(start.label, "Startseite");
  assert.ok(s.length > 35, "alle Routine-, TV-, Raum- und Idle-Steine da");
  const reihe = [];
  const h = Object.create(G.House.prototype);
  Object.assign(h, {
    welt: "adventshaus",
    steine: s,
    steinStationen: s.map((_, i) => ({ id: `stein_${i}`, hits: [] })),
    speichern() { reihe.push("speichern"); },
    onStart() { reihe.push("startseite"); },
  });
  h.steinWechsel(h.steinStationen[s.indexOf(start)]);
  assert.deepEqual(reihe, ["speichern", "startseite"], "Klick auf Startseite-Stein speichert und öffnet Startseite");
});

test("Verschenk-Version (#geschenk): genau ein Stein ins Gruselhaus (Beta)", () => {
  const s = G.steinSlots("adventshaus", true);
  assert.equal(s.length, 1, "keine Probe- oder Routinesteine");
  assert.equal(s[0].ziel, "gruesel");
  assert.equal(s[0].label, "Gruselhaus (Beta)");
  assert.ok(s[0].hit[2] >= 24 && s[0].hit[3] >= 24, "fernsehtauglich groß genug");
});

test("Verschenk-Version Gruselhaus (Beta): nur der Stein zurück ins Adventshaus", () => {
  const s = G.steinSlots("gruesel", true);
  const ins = s.find((x) => x.ziel === "adventshaus");
  assert.ok(ins, "Adventshaus-Stein fehlt");
  assert.equal(ins.label, "Adventshaus");
  assert.equal(s.length, 1, "im Gruselhaus nur der Stein zurück");
  assert.equal(s.some((x) => ["normal", "traum", "weihnacht"].includes(x.ziel)), false, "keine Verweise auf ausgeblendete Welten");
});

test("Startseite: Knöpfe zur Arbeitsansicht und Verschenk-Version, setzt nichts zurück", () => {
  const quell = readFileSync("src/components/StartScreen.tsx", "utf8");
  assert.ok(/href="#adventshaus"/.test(quell), "Knopf zur Adventshaus Arbeitsansicht");
  assert.ok(/href="#geschenk"/.test(quell), "Knopf zur aktuellen Verschenk-Version");
  assert.ok(!/localStorage|saveJson|speichereAdvent|ladeAdvent|Teststand|UNFERTIG/.test(quell), "keine Speicher- oder Werkstatt-Texte");
});

test("Startbild: Haus ohne Schrift im Bild, ohne Luni", () => {
  const texte = [];
  const zaehler = { n: 0 };
  const ziel = new Proxy({ fillStyle: "", strokeStyle: "", globalAlpha: 1, font: "", textAlign: "left", textBaseline: "alphabetic", lineWidth: 1, lineCap: "butt", lineJoin: "miter", globalCompositeOperation: "source-over" }, {
    get(o, k) {
      if (k in o) return o[k];
      if (k === "fillText" || k === "strokeText") return (t) => { texte.push(String(t)); };
      if (k === "createLinearGradient" || k === "createRadialGradient" || k === "createPattern") return () => ({ addColorStop() {} });
      if (k === "measureText") return (t) => ({ width: String(t).length * 6 });
      if (k === "getImageData") return () => ({ data: new Uint8ClampedArray(4) });
      if (k === "getTransform") return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
      return () => { zaehler.n++; };
    },
    set(o, k, v) { o[k] = v; return true; },
  });
  const himmel = new Proxy({}, { get(o, k) { if (k === "getContext") return () => ziel; if (k === "width" || k === "height") return 960; return o[k]; }, set(o, k, v) { o[k] = v; return true; } });
  G.zeichneAdventshausStartbild(ziel, himmel, 14);
  assert.ok(zaehler.n > 100, "das Haus wird gezeichnet");
  assert.deepEqual(texte, [], `keine Schrift im Bild, gefunden: ${texte.join(", ")}`);
});

test("Welt-Wechsel: alter Stand wird zuerst gespeichert, dann gewechselt", () => {
  const reihe = [];
  const s = G.steinSlots("adventshaus", true);
  const h = Object.create(G.House.prototype);
  Object.assign(h, {
    welt: "adventshaus",
    steine: s,
    steinStationen: s.map((_, i) => ({ id: `stein_${i}`, hits: [] })),
    speichern() { reihe.push("speichern"); },
    onWelt(ziel) { reihe.push(`wechsel:${ziel}`); },
  });
  h.steinWechsel(h.steinStationen[0]);
  assert.deepEqual(reihe, ["speichern", "wechsel:gruesel"], "erst sichern, dann wechseln");
});

test("Speicher je Welt getrennt (kein Zurücksetzen beim Wechsel)", () => {
  const quell = readFileSync("src/game/welten.ts", "utf8");
  assert.ok(/lcp1\.welt\.\$\{welt\}\.v1/.test(quell), "Schlüssel enthält die Welt");
  const adv = readFileSync("src/game/adventshaus-ausbau.ts", "utf8");
  assert.ok(/ADVENT_TUERCHEN_DATUM = false/.test(adv), "Türchen noch nicht an Datum gebunden");
});

test("Arbeitsansicht vs. Verschenk-Version: UFO und Probestein schalten pro Modus", () => {
  const arbeit = Object.create(G.House.prototype);
  arbeit.welt = "adventshaus";
  arbeit.geschenkModus = false;
  assert.equal(arbeit.ufoAktiv, true, "Arbeitsansicht hat UFO/Schlitten");
  assert.equal(arbeit.tag1Aktiv, true, "Arbeitsansicht hat Einzug-Stein");

  const geschenk = Object.create(G.House.prototype);
  geschenk.welt = "adventshaus";
  geschenk.geschenkModus = true;
  assert.equal(geschenk.ufoAktiv, false, "Verschenk-Version hat kein UFO");
  assert.equal(geschenk.tag1Aktiv, false, "Verschenk-Version hat keinen Probestein");
});

test("Verschenk-Version: keine Kiesfeld-Umrandungen der entfernten Steine in der Erde", () => {
  for (const welt of ["adventshaus", "gruesel"]) {
    const slots = G.steinSlots(welt, true);
    assert.equal(slots.some((s) => s.kies), false, `${welt}: keine Kiesplatz-Steine`);
  }
  assert.equal(G.steinSlots("adventshaus", false).some((s) => s.kies), true, "Arbeitsansicht behält das Kiesfeld");
  const quell = readFileSync("src/game/house.ts", "utf8");
  assert.ok(quell.includes("if (this.steine.some((sl) => sl.kies)) drawKiesFeld(this.bgc);"), "Kiesfeld nur mit vorhandenen Steinen");
});

console.log(`\n${n} Geschenk-Tests bestanden.`);
try { unlinkSync(datei); } catch { /* egal */ }
