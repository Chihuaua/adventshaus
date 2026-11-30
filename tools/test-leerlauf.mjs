import { readFileSync as readFileSync_ } from "node:fs";
const GESCHENK = /GESCHENK_FORM = true/.test(readFileSync_("src/game/geschenk.ts"));
// Prüfungen für Leerlauf und Idle-Animationen:
//   • Drei Idle-Aktionen mit eigenem Stein (24×24, im 4:3-Bereich, ohne Überlappung).
//   • Idle-Pose läuft ihre Dauer, Umschauen dreht Luni in der Mitte einmal um.
//   • Leerlauf wählt Idle oder eine Interaktion aus dem Pool; Spielerbefehl pausiert ihn.
//   • Die neuen Posen und der kauende Mund zeichnen ohne Fehler.
import assert from "node:assert/strict";
import { build } from "esbuild";
import { readFileSync, writeFileSync, unlinkSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const source = readFileSync("src/game/house.ts", "utf8");
const bundle = await build({
  stdin: {
    contents: source + '\nexport * from "./leerlauf";\nexport { steinSlots, IDLE_STEINE, IDLE_PLAETZE, drawStein } from "./steine";\nexport { drawLuni } from "./luni";',
    resolveDir: path.resolve("src/game"), loader: "ts",
  },
  bundle: true, write: false, format: "esm", platform: "node",
});
const datei = path.resolve(".test-leerlauf-bundle.mjs");
writeFileSync(datei, bundle.outputFiles[0].text);
const G = await import(`${pathToFileURL(datei).href}?${Date.now()}`);

let n = 0;
const test = (name, fn) => { fn(); n++; console.log(`OK  ${name}`); };

/** Zeichenfläche, die alles schluckt und Aufrufe zählt. */
function canvas() {
  const z = { aufrufe: 0 };
  const grad = { addColorStop() {} };
  const basis = {
    fillStyle: "#000", strokeStyle: "#000", lineWidth: 1, lineCap: "butt", lineJoin: "miter", globalAlpha: 1,
    font: "", textAlign: "left", textBaseline: "alphabetic", globalCompositeOperation: "source-over",
    createLinearGradient: () => grad, createRadialGradient: () => grad,
    measureText: (t) => ({ width: t.length * 6 }),
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
  };
  const c = new Proxy(basis, {
    get(o, k) { if (k in o) return o[k]; return () => { z.aufrufe++; }; },
    set(o, k, v) { o[k] = v; return true; },
  });
  return { c, z };
}

/** Haus ohne Browser: genau die Felder, die Leerlauf und Idle anfassen. */
function haus() {
  const h = Object.create(G.House.prototype);
  Object.assign(h, {
    welt: "adventshaus", lf: 1, lx: 380, lface: 1, dirty: false,
    einzug: { phase: "fertig", leer: false, aktiv: false },
    tvZoom: null, adventFullscreen: false, ufoOffen: false,
    asleep: false, sleepPhase: null, lieDown: false, bedWach: null, bedEinstieg: null, wakeT: 0,
    abendAktiv: false, abendWartet: false, tagAktiv: false, kAblauf: null, shPhase: null, zahnMorgen: null,
    nikolaus: { aktiv: false }, post: { anDerTuer: false, aktiv: false }, luniTraegtPaket: false, kranzJob: null,
    raumRenoAktiv: new Set(), muellArbeit: null, renoWarteschlange: [],
    cur: null, pending: null, path: [], chain: [], target: null,
    handy: null, holding: false, smoking: false, standing: false, ashMove: null, lightT: null,
    golPhase: null, flauschiPhase: null, saxPhase: null, plattenPhase: null, singPhase: null, klavierOutro: null, klavierSitzt: false,
    petHund: null, rufHund: null, activity: null, postPause: 0, sargPhase: null, wcInside: false,
    tagEssen: false, idleAnim: null, leerlauf: null, leerlaufWarte: 999, leerlaufPause: 0,
    stations: G.STATIONS ? [...G.STATIONS] : [],
    hunde: { get: () => ({ weggelaufen: false, renntWeg: false }), istImGarten: () => false },
    musikzimmer: null,
    befehle: [],
  });
  h.command = (req) => { h.befehle.push(typeof req === "string" ? req : req.id); h.pending = typeof req === "string" ? { id: req } : req; };
  h.finishActivity = () => { h.activity = null; h.target = null; };
  h.stationFrei = () => true;
  h.laufendesBeenden = () => { h.leerlauf = null; h.idleAnim = null; h.activity = null; };
  h.aufwachen = () => { h.asleep = false; };
  return h;
}

test("Drei Idle-Aktionen mit Namen, Text und Dauer", () => {
  assert.equal(G.IDLE_AKTIONEN.length, 3);
  assert.deepEqual(G.IDLE_AKTIONEN.map((a) => a.art), ["uhrBlick", "umschauen", "gaehnen"]);
  for (const a of G.IDLE_AKTIONEN) {
    assert.ok(a.name.length > 3 && a.text.length > 10, a.art);
    assert.ok(a.dauer >= 3 && a.dauer <= 6, "kurze Idle-Dauer");
  }
});

test("Leerlauf-Pool: Spaziergang, Stationen und eigene Abläufe mit Gewichten", () => {
  assert.ok(G.LEERLAUF_AKTIONEN.length >= 12);
  assert.ok(G.LEERLAUF_AKTIONEN.some((a) => a.id === "spaziergang"));
  for (const a of G.LEERLAUF_AKTIONEN) {
    assert.ok(a.gewicht > 0, a.id);
    assert.ok(a.id === "spaziergang" || a.eigen || (a.dauer && a.dauer[0] <= a.dauer[1]), a.id);
  }
  const geschuetzt = ["dusche", "herd", "esstisch", "bett", "tee", "kaffee", "tabak", "wc", "adventskalender", "kerzen", "lavalampe", "aussentuer", "kellertuer"];
  for (const g of geschuetzt) assert.ok(!G.LEERLAUF_AKTIONEN.some((a) => a.id === g), `${g} gehört nicht in den Leerlauf`);
  const text = G.leerlaufAlsText();
  assert.ok(text.includes("IDLE-AKTIONEN") && text.includes("LEERLAUF-AKTIONEN") && text.includes("REGELN"));
});

test("Jede Idle-Aktion hat einen eigenen Stein unter dem Haus (24×24, 4:3-sicher, ohne Überlappung)", () => {
  if (GESCHENK) return; // Geschenkform: Entwicklungsprüfung nicht anwendbar
  assert.equal(G.IDLE_STEINE.length, 3);
  const slots = G.steinSlots("adventshaus");
  const idle = slots.filter((s) => String(s.art).startsWith("idle_"));
  assert.equal(idle.length, 3, "drei Idle-Steine in der Reihe");
  for (const s of idle) {
    const [x, y, w, h] = s.hit;
    assert.ok(w >= 24 && h >= 24, `${s.art} ist fernsehtauglich`);
    assert.ok(x >= 96 && x + w <= 864 && y + h <= 570, `${s.art} liegt im sicheren Bereich`);
    assert.ok(s.label.startsWith("Idle: "), "Hovertext beginnt mit Idle:");
  }
  const schneidet = (a, b) => a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1];
  for (const s of idle) for (const o of slots) if (o !== s) assert.ok(!schneidet(s.hit, o.hit), `${s.art} überlappt ${o.art}`);
  for (const welt of ["normal", "weihnacht", "adventshaus"]) {
    assert.equal(G.steinSlots(welt).filter((s) => String(s.art).startsWith("idle_")).length, 3, welt);
  }
});

test("Idle-Pose läuft ihre Dauer; Umschauen dreht in der Mitte einmal um", () => {
  const h = haus();
  h.idleStart("umschauen", false);
  assert.ok(h.idleAnim && h.idleAnim.art === "umschauen");
  const dauer = h.idleAnim.dauer;
  const vorher = h.lface;
  for (let t = 0; t < dauer * 0.55; t += 1 / 60) h.updateLeerlauf(1 / 60);
  assert.equal(h.lface, -vorher, "in der Mitte umgedreht");
  for (let t = 0; t < dauer; t += 1 / 60) h.updateLeerlauf(1 / 60);
  assert.equal(h.idleAnim, null, "Pose beendet");
  assert.equal(h.lface, -vorher, "nur einmal gedreht");
});

test("Idle-Stein: die Pose startet sofort, auch wenn sie gerade sitzt", () => {
  const h = haus();
  h.activity = { id: "sofa", state: "sit" };
  h.idleStart("uhrBlick", true);
  assert.equal(h.activity, null, "sie steht dafür auf");
  assert.equal(h.idleAnim.art, "uhrBlick");
});

test("Leerlauf-Entscheidung: Idle oder Interaktion, Spaziergang in anderem Stockwerk", () => {
  const h = haus();
  const alt = Math.random;
  try {
    Math.random = () => 0.1; // unter idleAnteil → Idle
    h.leerlaufEntscheiden();
    assert.ok(h.idleAnim, "Idle gewählt");
    assert.equal(h.befehle.length, 0, "kein Weg");
    h.idleAnim = null;
    Math.random = () => 0.99; // über idleAnteil → Interaktion (letzter Eintrag mit Gewicht)
    h.leerlaufEntscheiden();
    assert.ok(h.leerlauf, "Leerlauf-Aktion gewählt");
    assert.equal(h.befehle.length, 1, "ein Befehl");
  } finally { Math.random = alt; }
  const ziel = h.spaziergangZiel();
  assert.equal(ziel.id, "laufziel");
  assert.notEqual(ziel.floor, h.lf, "anderes Stockwerk");
});

test("Spielerbefehl hält den Leerlauf an; Termine beenden ihn", () => {
  const h = haus();
  h.leerlauf = { phase: "aktion", id: "buecher", t: 0, dauer: 10, eigen: false };
  h.leerlaufPause = G.LEERLAUF_ZEITEN.pauseNachEingabe;
  h.updateLeerlauf(1 / 60);
  assert.equal(h.leerlauf, null, "Spielerpause beendet den Leerlauf");
  h.leerlaufPause = 0;
  h.leerlauf = { phase: "aktion", id: "buecher", t: 0, dauer: 10, eigen: false };
  h.tagAktiv = true;
  h.updateLeerlauf(1 / 60);
  assert.equal(h.leerlauf, null, "Termin beendet den Leerlauf");
  h.tagAktiv = false;
  // Aufenthalt endet nach seiner Dauer: Luni steht auf.
  h.activity = { id: "buecher", state: "act" };
  h.leerlauf = { phase: "aktion", id: "buecher", t: 0, dauer: 1, eigen: false };
  for (let i = 0; i < 70; i++) h.updateLeerlauf(1 / 60);
  assert.equal(h.leerlauf, null);
  assert.equal(h.activity, null, "nach dem Aufenthalt steht sie auf");
});

test("Neue Posen und kauender Mund zeichnen ohne Fehler", () => {
  for (const state of ["uhrBlick", "umschauen", "gaehnen"]) {
    for (const phase of [0, 0.3, 0.6, 0.95]) {
      const { c, z } = canvas();
      G.drawLuni(c, 200, 300, { t: 1.2, state, phase, expr: "neutral", scale: 1.08 });
      assert.ok(z.aufrufe > 40, `${state} @${phase} zeichnet`);
    }
  }
  const { c, z } = canvas();
  G.drawLuni(c, 200, 300, { t: 0.7, state: "sit", expr: "essen", scale: 1.08, handTarget: [215, 262] });
  assert.ok(z.aufrufe > 40, "Essen-Ausdruck zeichnet");
  for (const art of ["idle_uhr", "idle_umschauen", "idle_gaehnen"]) {
    const s = canvas();
    G.drawStein(s.c, art, 2.5, 200, 550);
    assert.ok(s.z.aufrufe > 10, `${art} zeichnet`);
  }
});

console.log(`\n${n} Leerlauf-Tests bestanden.`);
try { unlinkSync(datei); } catch { /* egal */ }
