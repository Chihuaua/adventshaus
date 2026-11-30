// Prüfungen für das Hundebellen:
//   • Odin und Apollo haben zwei verschiedene Bellstimmen.
//   • Jeder Bell fällt auf das Öffnen des Maules (gleiche Zeit wie die Zeichnung).
//   • Tür-Bellen (Pose bark) folgt demselben Maul-Takt.
import assert from "node:assert/strict";
import { build } from "esbuild";
import { readFileSync, writeFileSync, unlinkSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const hundeBundle = await build({
  entryPoints: ["src/game/hunde.ts"], bundle: true, write: false, format: "esm", platform: "node",
});
const hundeDatei = path.resolve(".test-hundebellen-hunde.mjs");
writeFileSync(hundeDatei, hundeBundle.outputFiles[0].text);
const H = await import(`${pathToFileURL(hundeDatei).href}?${Date.now()}`);

const bellBundle = await build({
  stdin: { contents: 'export { HUNDEBELL } from "./src/game/audio/hundebell";', resolveDir: process.cwd(), loader: "ts" },
  bundle: true, write: false, format: "esm", platform: "node",
});
const bellDatei = path.resolve(".test-hundebellen-profil.mjs");
writeFileSync(bellDatei, bellBundle.outputFiles[0].text);
const B = await import(`${pathToFileURL(bellDatei).href}?${Date.now()}`);

let bestanden = 0;
const test = (name, fn) => { fn(); bestanden++; console.log(`  ok ${name}`); };

/** Gemeinsame Umgebung: ruhiges Haus, Luni im Wohnzimmer. */
function umgebung(welt, ereignisse) {
  return {
    hour: 12, luniFloor: 1, luniX: 380, luniSchlaeft: false, gardenDoor: 0, gardenWant: 0,
    cellarDoor: 0, stairDoor: 0, smoke: 0, schlechtesWetter: false, luniRauchen: false, rauchNeu: false,
    onWuff: () => {},
    onBellen: (id) => {
      const h = welt.hunde.find((x) => x.id === id);
      ereignisse.push({ id, s: Math.sin(h.t * (h.pose === "bark" ? 14 : 16)) });
    },
    automatAn: false, automatOrt: null,
  };
}

test("Odin und Apollo haben verschiedene Bellstimmen", () => {
  const o = B.HUNDEBELL.odin, a = B.HUNDEBELL.apollo;
  assert.ok(o && a, "beide Profile vorhanden");
  assert.notDeepEqual(o, a, "unterschiedliche Stimmen");
  assert.ok(a.tief < o.tief, "Apollo tiefer als Odin");
  assert.ok(a.dauer > o.dauer, "Apollo bellt etwas länger");
  assert.notEqual(o.welle, a.welle, "andere Klangquelle");
});

test("Bell-Fenster: jeder Bell fällt auf das Öffnen des Maules", () => {
  const welt = new H.HundeWelt(() => 0.5);
  const ereignisse = [];
  const u = umgebung(welt, ereignisse);
  // Zehn Sekunden lang bellen: das Bell-Fenster bleibt offen.
  for (let i = 0; i < 600; i++) {
    for (const h of welt.hunde) h.bellMund = 0.36;
    welt.update(1 / 60, u);
  }
  const odin = ereignisse.filter((e) => e.id === "odin").length;
  const apollo = ereignisse.filter((e) => e.id === "apollo").length;
  assert.ok(odin >= 5 && apollo >= 5, `beide Hunde bellen, waren Odin ${odin}, Apollo ${apollo}`);
  for (const e of ereignisse) assert.ok(e.s > 0, "Bell nur bei geöffnetem Maul");
});

test("Tür-Bellen (Pose bark) folgt demselben Maul-Takt", () => {
  const welt = new H.HundeWelt(() => 0.5);
  const ereignisse = [];
  const u = umgebung(welt, ereignisse);
  const h = welt.hunde[1];
  for (let i = 0; i < 240; i++) {
    h.pose = "bark";
    welt.update(1 / 60, u);
  }
  const apollo = ereignisse.filter((e) => e.id === h.id).length;
  assert.ok(apollo >= 2, `Apollo bellt mehrfach, waren ${apollo}`);
  for (const e of ereignisse) assert.ok(e.s > 0, "Bell nur bei geöffnetem Maul");
});

test("Die Zeichnung und der Bell-Takt nutzen dieselbe Zeit", () => {
  const quell = readFileSync("src/game/hunde.ts", "utf8");
  assert.ok(/this\.maulTakt\(h, env\);/.test(quell), "maulTakt läuft im Hunde-Update");
  assert.ok(/Math\.sin\(h\.t \* \(h\.pose === "bark" \? 14 : 16\)\)/.test(quell), "Bell-Schwingung nutzt h.t wie die Zeichnung");
  assert.ok(!/h\.bellMund = 0\.36;\s*\n\s*env\.onWuff/.test(quell), "kein Ton mehr beim Timer-Start");
});

console.log(`\n${bestanden} Hundebell-Tests bestanden.`);
for (const f of [hundeDatei, bellDatei]) { try { unlinkSync(f); } catch { /* egal */ } }
