// Haarschwung (Trägheit der Haarspitzen) und Standard der Arbeitsansicht.
// Aufruf: node tools/test-haarschwung.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { build } from "esbuild";

const b = await build({ stdin: { resolveDir: process.cwd(), contents: `
  export { Haarschwung, HAARSCHWUNG_MAX } from './src/game/haarschwung';
  export { drawLuni } from './src/game/luni';
  export { House, bettGesicht, bettSchlaeft, bettAugenOffen } from './src/game/house';
  export { EINZUG_SCHLUESSEL } from './src/game/einzug';
  export * as Licht from './src/game/licht';
  export { adventTuer } from './src/game/advent';
  export { ufoZeileBei, UFO_MENUE } from './src/game/ufo';
  export { PATCH_EINTRAEGE, PATCH_HTML, PATCH_HTML_INHALT, PATCH_TXT, PATCH_VORSCHAU, PATCH_ZIP } from './src/game/patch';
` }, bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent" });
const G = await import(`data:text/javascript;base64,${Buffer.from(b.outputFiles[0].text).toString("base64")}`);
const speicher = new Map();
globalThis.localStorage = { getItem: (k) => speicher.get(k) ?? null, setItem: (k, v) => speicher.set(k, v) };
const flaeche = () => ({ width: 960, height: 600, parentElement: { clientWidth: 960, clientHeight: 600 }, style: {}, getContext: () => ({}) });
globalThis.document = { createElement: flaeche, visibilityState: "visible" };
globalThis.window = { devicePixelRatio: 1 };
let n = 0;
function test(name, fn) { fn(); n++; console.log(`OK  ${name}`); }

/**
 * Spielt Abschnitte [Sekunden, Tempo in Bühnenpunkten je Sekunde, Blick, Neigung]
 * ab und liefert den Schwung je Bild. Neigung darf eine Funktion von 0..1 sein.
 */
function spiele(abschnitte, fps = 60, h = new G.Haarschwung()) {
  let t = 0, x = 400; const werte = [];
  for (const [sek, tempo, blick = 1, neigung = 0] of abschnitte) {
    const bilder = Math.round(sek * fps);
    for (let i = 0; i < bilder; i++) {
      t += 1 / fps; x += tempo / fps;
      h.neigung = typeof neigung === "function" ? neigung((i + 1) / bilder) : neigung;
      werte.push(h.schritt(t, x, 448, blick));
    }
  }
  return werte;
}
const max = (w) => Math.max(...w), min = (w) => Math.min(...w);

/* ------------------------------ Rechnung ------------------------------ */

test("Im Stand hängt das Haar genau ruhig", () => {
  assert.ok(spiele([[3, 0]]).every((v) => v === 0));
});

test("Losgehen: die Spitzen bleiben zurück und pendeln dann aus", () => {
  const w = spiele([[0.5, 0], [3, 80]]).slice(30);
  assert.ok(min(w) < -1.8 && min(w) > -3.2, `zurück um ${min(w).toFixed(2)}`);
  assert.ok(w.indexOf(min(w)) < 20, "der Ausschlag kommt in der ersten Drittelsekunde");
  assert.ok(max(w) > 0.4, "einmal sichtbar durchschwingen");
  assert.ok(Math.abs(w[w.length - 1]) < 0.02, "im gleichmäßigen Gang wieder ruhig");
});

test("Anhalten: die Spitzen schwingen nach vorn durch und kommen genau zur Ruhe", () => {
  const w = spiele([[0.5, 0], [3, 80], [5, 0]]).slice(210);
  assert.ok(max(w) > 1.8 && max(w) < 3.2, `nach vorn um ${max(w).toFixed(2)}`);
  assert.ok(min(w) < -0.4, "einmal zurückpendeln");
  assert.ok(w.slice(90).every((v) => Math.abs(v) < 0.25), "nach anderthalb Sekunden ist es ruhig");
  assert.ok(w.slice(-60).every((v) => v === 0), "am Ende genau null – das ruhende Bild bleibt unverändert");
});

test("Nach links wie nach rechts: derselbe Schwung in Blickrichtung", () => {
  const rechts = spiele([[0.5, 0, 1], [2, 80, 1], [2, 0, 1]]);
  const links = spiele([[0.5, 0, -1], [2, -80, -1], [2, 0, -1]]);
  assert.deepEqual(links.map((v) => v.toFixed(6)), rechts.map((v) => v.toFixed(6)));
});

test("Unabhängig von der Bildrate (60, 30 und 20 Bilder je Sekunde)", () => {
  const spitze = (fps) => min(spiele([[0.5, 0], [2, 80]], fps));
  assert.ok(Math.abs(spitze(60) - spitze(30)) < 0.08, `${spitze(60).toFixed(2)} / ${spitze(30).toFixed(2)}`);
  assert.ok(Math.abs(spitze(60) - spitze(20)) < 0.15, `${spitze(60).toFixed(2)} / ${spitze(20).toFixed(2)}`);
});

test("Bücken und Aufrichten: das Haar folgt mit Verzögerung", () => {
  const w = spiele([[0.2, 0], [0.4, 0, 1, (p) => 1.3 * p], [2, 0, 1, 1.3], [0.4, 0, 1, (p) => 1.3 * (1 - p)], [2, 0, 1, 0]]);
  const runter = w.slice(12, 156), hoch = w.slice(156);
  assert.ok(min(runter) < -0.8, `beim Bücken zurück um ${min(runter).toFixed(2)}`);
  assert.ok(max(hoch) > 0.8, `beim Aufrichten nach vorn um ${max(hoch).toFixed(2)}`);
  assert.ok(Math.abs(w[w.length - 1]) < 0.1);
});

test("Umdrehen: die Spitzen hängen einen Moment auf der alten Seite nach", () => {
  const w = spiele([[0.3, 0, 1], [3, 0, -1]]).slice(18);
  assert.ok(w[0] > 1 && w[0] < 2, `gleich nach dem Umdrehen ${w[0].toFixed(2)}`);
  assert.ok(min(w) < -0.2, "und pendeln zurück");
  assert.ok(w.slice(-30).every((v) => Math.abs(v) < 0.02));
});

test("Hinsetzen ist ein Ruck, kein Ortswechsel: das Nachschwingen bleibt", () => {
  const h = new G.Haarschwung(); let t = 0, x = 400; const w = [];
  for (let i = 0; i < 120; i++) { t += 1 / 60; x += 80 / 60; h.schritt(t, x, 448, 1); }
  for (let i = 0; i < 120; i++) { t += 1 / 60; w.push(h.schritt(t, x, 436, 1)); } // 12 Punkte tiefer: hingesetzt
  assert.ok(max(w) > 1.8, `nach dem Hinsetzen schwingt es um ${max(w).toFixed(2)} nach vorn`);
});

test("Ortswechsel und lange Pause: das Haar hängt sofort ruhig", () => {
  const h = new G.Haarschwung(); let t = 0, x = 400;
  for (let i = 0; i < 20; i++) { t += 1 / 60; x += 80 / 60; h.schritt(t, x, 448, 1); }
  assert.ok(h.schwung < -1, "vorher in Bewegung");
  t += 1 / 60; assert.equal(h.schritt(t, x + 300, 448, 1), 0, "anderes Zimmer");
  for (let i = 0; i < 20; i++) { t += 1 / 60; x += 80 / 60; h.schritt(t, x + 300, 448, 1); }
  t += 1 / 60; assert.equal(h.schritt(t, x + 300, 324, 1), 0, "andere Ebene");
  for (let i = 0; i < 20; i++) { t += 1 / 60; x += 80 / 60; h.schritt(t, x + 300, 324, 1); }
  t += 2; assert.equal(h.schritt(t, x + 300, 324, 1), 0, "Pause");
  const vorher = h.schritt(t + 1 / 60, x + 300, 324, 1);
  assert.equal(h.schritt(t + 1 / 60, x + 320, 324, 1), vorher, "dasselbe Bild zweimal rechnet nicht doppelt");
});

test("Obergrenze: auch bei wildem Hin und Her bleibt der Schwung klein", () => {
  const folge = []; for (let i = 0; i < 40; i++) folge.push([0.12, i % 2 ? 300 : -300, i % 3 ? 1 : -1, (i % 4) * 0.5]);
  const w = spiele(folge);
  assert.ok(w.every((v) => Math.abs(v) < G.HAARSCHWUNG_MAX), `größter Wert ${max(w.map(Math.abs)).toFixed(2)}`);
});

/* ----------------------------- Zeichnung ------------------------------ */

/** Canvas-Ersatz, der jeden Zeichenbefehl mit seinen Zahlen aufschreibt. */
function rekorder() {
  const log = [];
  // Farbstopps mitschreiben: das Flackern steckt in den Deckkräften der Verläufe.
  const verlauf = { addColorStop(...a) { log.push(`stop(${a.map((v) => (typeof v === "number" ? v.toFixed(5) : v)).join(",")})`); } };
  const ziel = { createLinearGradient: () => verlauf, createRadialGradient: () => verlauf, measureText: (s) => ({ width: s.length * 6 }) };
  const c = new Proxy(ziel, {
    get(o, k) { return k in o ? o[k] : (...a) => { log.push(`${String(k)}(${a.map((v) => (typeof v === "number" ? v.toFixed(5) : typeof v)).join(",")})`); }; },
    set(o, k, v) { o[k] = v; log.push(`${String(k)}=${typeof v === "object" ? "…" : v}`); return true; },
  });
  return { c, log };
}
const POSEN = [
  { state: "idle" }, { state: "walk", walk: 0.3 }, { state: "bend", phase: 1 }, { state: "idle", back: true }, { state: "sit" },
];
function zeichne(pose, haar, extra = {}) {
  const { c, log } = rekorder();
  G.drawLuni(c, 100, 200, { t: 1.25, face: 1, scale: 1.08, ...pose, ...extra, ...(haar ? { haar } : {}) });
  return log;
}

test("Ohne Schwung ist jede Zeichnung Befehl für Befehl dieselbe wie zuvor", () => {
  for (const pose of POSEN) {
    assert.deepEqual(zeichne(pose, { schwung: 0, neigung: 0 }), zeichne(pose, null), JSON.stringify(pose));
  }
});

test("Mit Schwung bewegen sich die Haarspitzen – in jeder Haltung", () => {
  for (const pose of POSEN) {
    const ruhig = zeichne(pose, null), bewegt = zeichne(pose, { schwung: 2, neigung: 0 });
    assert.equal(bewegt.length, ruhig.length, "gleich viele Befehle – nur Zahlen ändern sich");
    assert.notDeepEqual(bewegt, ruhig, JSON.stringify(pose));
  }
});

test("drawLuni meldet die Vorbeuge zurück (Bücken deutlich, Stand null)", () => {
  const gebueckt = { schwung: 0, neigung: 0 }, stand = { schwung: 0, neigung: 9 };
  zeichne({ state: "bend", phase: 1 }, gebueckt); zeichne({ state: "idle" }, stand);
  assert.ok(gebueckt.neigung > 0.7, `Bücken ${gebueckt.neigung.toFixed(2)}`);
  assert.equal(stand.neigung, 0);
});

/* -------------------------- Arbeitsansicht ---------------------------- */

const arbeit = (clock) => new G.House(flaeche(), { welt: "adventshaus", geschenk: false, ...(clock ? { clock } : {}) });

test("Arbeitsansicht: frischer Speicher beginnt eingerichtet – Kranz auf dem Tisch, Kalender an der Wand", () => {
  speicher.clear();
  const h = arbeit();
  assert.equal(h.einzug.phase, "fertig"); assert.equal(h.einzugLeer, false);
  assert.equal(h.kranzAufTisch, true); assert.equal(h.kalenderGeliefert, true); assert.equal(h.kalenderUnterwegs, false);
  const stand = JSON.parse(speicher.get(G.EINZUG_SCHLUESSEL));
  assert.equal(stand.phase, "fertig"); assert.equal(stand.kranz, true);
  const wieder = arbeit();
  assert.equal(wieder.einzug.phase, "fertig"); assert.equal(wieder.kranzAufTisch, true); assert.equal(wieder.kalenderGeliefert, true);
});

test("Verschenk-Version: frischer Speicher beginnt weiterhin mit dem Einzug", () => {
  speicher.clear();
  const h = new G.House(flaeche(), { welt: "adventshaus", geschenk: true });
  assert.equal(h.einzug.phase, "lauf"); assert.equal(h.einzugLeer, true);
  assert.equal(h.kranzAufTisch, false); assert.equal(h.kalenderGeliefert, false);
});

test("Arbeitsansicht: ein über den Stein gestarteter Einzug läuft nach dem Neuladen weiter", () => {
  speicher.clear();
  speicher.set(G.EINZUG_SCHLUESSEL, JSON.stringify({ v: 1, phase: "lauf", t: 20, kranz: false }));
  const h = arbeit();
  assert.equal(h.einzug.phase, "lauf"); assert.equal(h.kalenderGeliefert, false);
});

test("Arbeitsansicht: die Türchen sind nicht an den Tag gebunden", () => {
  speicher.clear(); arbeit();
  const h = arbeit({ year: 2026, month: 11, day: 30, hour: 15, min: 0 }); // noch vor dem 1. Dezember
  assert.equal(h.kalenderGeliefert, true, "der Kalender hängt");
  const tueren = h.adventTuerLayout();
  for (const tag of [1, 12, 24]) {
    h.adventOeffne(tueren.findIndex((t) => t.tag === tag));
    assert.ok(h.adventStand.offen.includes(tag), `Türchen ${tag} lässt sich am 30. November öffnen`);
  }
});

/* ------------------------ Datumsregel getrennt ------------------------ */

test("Die Datumsbindung gilt nur für die Verschenk-Version, die Arbeitsansicht bleibt offen", () => {
  speicher.clear();
  // Türchen-Öffnung ist nur über das Haus erreichbar; hier zählt die Regel im Code.
  const quelle = readFileSync("src/game/house.ts", "utf8");
  assert.match(quelle, /!this\.geschenkModus \|\| !ADVENT_TUERCHEN_DATUM \? true : adventTuerchenFrei/);
});

/* ---------------------------- Licht-Probe ----------------------------- */

const zeichneLicht = (fn) => { const { c, log } = rekorder(); fn(c); return log; };
const L = G.Licht;

test("Licht-Probe: Kerzenglimmen zeichnet nur, wenn es hell genug ist", () => {
  const nacht = zeichneLicht((c) => L.kranzLicht(c, 357, 430, 3.2, 1));
  assert.ok(nacht.length > 10, "nachts zeichnet der Kranz Licht");
  assert.equal(zeichneLicht((c) => L.kranzLicht(c, 357, 430, 3.2, 0)).length, 0, "aus bleibt aus");
    // Gleiches Bild zur gleichen Zeit: reine Rechnung, kein Zufall.
  assert.deepEqual(zeichneLicht((c) => L.kranzLicht(c, 357, 430, 3.2, 1)), nacht);
  const anders = zeichneLicht((c) => L.kranzLicht(c, 357, 430, 4.1, 1));
  assert.notDeepEqual(anders, nacht, "das Flackern bewegt sich");
});

test("Licht-Probe: Lampenlicht und Fenster mit Staub sind reine Zeichenbefehle", () => {
  assert.ok(zeichneLicht((c) => L.lampenLichtteppich(c, 302, 448, 70, 18, 0.1)).length > 5);
  const f = zeichneFenster(3.7);
  assert.ok(f.length > 8, "Strahl und Körnchen werden gezeichnet");
  assert.deepEqual(zeichneFenster(3.7), f);
});

function zeichneFenster(t) {
  return zeichneLicht((c) => L.fensterLicht(c, { x: 330, y: 358, w: 64, h: 38 }, 448, t, 0.4));
}

test("Licht-Probe ist auf das Wohnzimmer beschränkt und nur im Adventshaus aktiv", () => {
  const quelle = readFileSync("src/game/house.ts", "utf8");
  assert.match(quelle, /this\.welt === "adventshaus" && !this\.einzugLeer && this\.kranzAufTisch/);
  assert.match(quelle, /a\.rect\(250, eg, 310, FE - eg \+ 5\); a\.clip\(\)/);
});

/* --------------------------- TV-Trefferfläche -------------------------- */

test("Fernseher im Erdgeschoss: Die Trefferfläche ist auf den Bildschirm begrenzt", () => {
  speicher.clear();
  const h = arbeit({ year: 2026, month: 12, day: 2, hour: 15, min: 0 });
  const sofa = h.stations.find((s) => s.id === "sofa");
  const tv = sofa.hits[1];
  assert.deepEqual(tv, [443, 393, 44, 30]);
  assert.ok(tv[2] >= 24 && tv[3] >= 24, "fernsehtaugliches Ziel");
  assert.ok(tv[1] + tv[3] <= 430, `endet über dem Fußboden (${tv[1] + tv[3]})`);
  assert.equal(h.pick(465, 405)?.id, "sofa", "der Bildschirm schaltet den Fernseher weiter ein");
});

test("Hund vor dem Fernseher: Er lässt sich anklicken, nicht der Fernseher dahinter", () => {
  speicher.clear();
  const h = arbeit({ year: 2026, month: 12, day: 2, hour: 15, min: 0 });
  const apollo = h.hunde.get("apollo");
  apollo.floor = 1; apollo.x = 462; apollo.schritte = []; apollo.liegend = true;
  h.stations.find((s) => s.id === "apollo").hits = [h.hunde.hitBox("apollo")];
  const boden = 448;
  const treffer = h.pick(462, boden - 6);
  assert.equal(treffer?.id, "apollo", `gewählt: ${treffer?.id ?? "nichts"}`);
  for (const dx of [-16, 16]) assert.equal(h.pick(462 + dx, boden - 10)?.id, "apollo", `Rand ${dx}`);
});

/* ------------------------- Augen ohne Brille -------------------------- */

const AUGE = { state: "idle", expr: "neutral" };
const zeichneAuge = (glasses) => zeichne(AUGE, null, { glasses });

test("Ohne Brille: sichtbares Augenweiß statt einer großen Pupille", () => {
  const ohne = zeichneAuge(false);
  assert.equal(ohne.filter((z) => z.startsWith("fillStyle=#faf6ec")).length, 2, "beide Augen haben Weiß");
  const alle = ohne.join(" | ");
  // Weiß (ellipse) ist breiter als die dunkle Iris (Kreis): 2,11/2,42 gegen 1,18/1,35.
  assert.ok(alle.includes("ellipse(-2.60000,0.40000,2.11456"), "linkes Augenweiß");
  assert.ok(alle.includes("ellipse(3.60000,0.40000,2.41664"), "rechtes Augenweiß");
  assert.ok(alle.includes("arc(-2.60000,0.40000,1.18272,0.00000,6.28319)"), "kleine linke Iris");
  assert.ok(alle.includes("arc(3.60000,0.40000,1.35168,0.00000,6.28319)"), "kleine rechte Iris");
});

test("Mit Brille bleibt das Auge wie bisher (kein Augenweiß)", () => {
  const mit = zeichneAuge(true);
  assert.equal(mit.filter((z) => z.startsWith("fillStyle=#faf6ec")).length, 0);
});

test("Geschlossene Augen, Herz-Augen und Strichaugen bleiben ohne Brille unverändert", () => {
  const ohne = (expr) => zeichne({ state: "idle", expr }, null, { glasses: false }).join(" | ");
  assert.ok(ohne("happy").includes("arc("), "fröhliche Augen bleiben Bögen");
  assert.equal((ohne("love").match(/fillStyle=#ff5d8f/g) ?? []).length, 2, "zwei Herzaugen");
  assert.equal((ohne("muede").match(/lineTo\(/g) ?? []).length >= 4, true, "Strichaugen");
  assert.ok(!ohne("neutral").includes("fillStyle=#15151b"), "ohne Brille kein Brillenrahmen");
});

/* ------------------------- TV-Trefferfläche --------------------------- */

test("Fernseher im Erdgeschoss: Die Trefferfläche ist auf den Bildschirm begrenzt", () => {
  speicher.clear();
  const h = arbeit({ year: 2026, month: 12, day: 2, hour: 15, min: 0 });
  const sofa = h.stations.find((s) => s.id === "sofa");
  const tv = sofa.hits[1];
  assert.deepEqual(tv, [443, 393, 44, 30]);
  assert.ok(tv[2] >= 24 && tv[3] >= 24, "fernsehtaugliches Ziel");
  assert.ok(tv[1] + tv[3] <= 430, `endet über dem Fußboden (${tv[1] + tv[3]})`);
  assert.equal(h.pick(465, 405)?.id, "sofa", "der Bildschirm schaltet den Fernseher weiter ein");
});

test("Hund vor dem Fernseher: Er lässt sich anklicken, nicht der Fernseher dahinter", () => {
  speicher.clear();
  const h = arbeit({ year: 2026, month: 12, day: 2, hour: 15, min: 0 });
  const apollo = h.hunde.get("apollo");
  apollo.floor = 1; apollo.x = 462; apollo.schritte = []; apollo.liegend = true;
  h.stations.find((s) => s.id === "apollo").hits = [h.hunde.hitBox("apollo")];
  const boden = 448;
  const treffer = h.pick(462, boden - 6);
  assert.equal(treffer?.id, "apollo", `gewählt: ${treffer?.id ?? "nichts"}`);
  for (const dx of [-16, 16]) assert.equal(h.pick(462 + dx, boden - 10)?.id, "apollo", `Rand ${dx}`);
});

/* --------------------- Adventskalender: keine Vorauswahl -------------- */

const kalender = () => {
  speicher.clear();
  const h = arbeit({ year: 2026, month: 12, day: 2, hour: 15, min: 0 });
  return h;
};

test("Adventskalender: Beim Öffnen ist kein Türchen vorausgewählt", () => {
  for (const offen of [[], [1], [1, 5, 9], Array.from({ length: 23 }, (_v, i) => i + 1)]) {
    const h = kalender();
    h.adventStand.offen = [...offen];
    h.adventAuf();
    assert.equal(h.adventFokus, -1, `offen: ${offen.join(",")}`);
    assert.equal(h.adventHover, -1);
    assert.equal(h.adventFullscreen, true);
  }
});

test("Der Fokus entsteht erst durch die eigene Tastaturauswahl", () => {
  const h = kalender();
  h.adventAuf();
  assert.equal(h.adventFokus, -1, "nichts vorausgewählt");
  h.onKey({ code: "ArrowRight", preventDefault() {} });
  assert.equal(h.adventFokus, 0, "erster Tastendruck wählt Türchen 1");
  h.onKey({ code: "ArrowDown", preventDefault() {} });
  assert.equal(h.adventFokus, 6);
  h.onKey({ code: "ArrowLeft", preventDefault() {} });
  assert.equal(h.adventFokus, 5);
  h.onKey({ code: "Escape", preventDefault() {} });
  assert.equal(h.adventFokus, -1, "beim Schließen wird die Auswahl vergessen");
});

test("Ohne Auswahl zeichnet kein Türchen einen goldenen Fokus-Ring", () => {
  const r = { x: 100, y: 100, w: 40, h: 40 };
  const stand = { offen: false, anim: 0 };
  const ohne = rekorder();
  G.adventTuer(ohne.c, r, 3, stand, { fokus: false, hover: false, gesperrt: false }, 1);
  const ohneText = ohne.log.join(" | ");
  assert.ok(!ohneText.includes("#ffd166"), "kein Goldring");
  assert.ok(!ohneText.includes("rgba(255,209,102"), "kein Hover-Ring");
  const mit = rekorder();
  G.adventTuer(mit.c, r, 3, stand, { fokus: true, hover: false, gesperrt: false }, 1);
  assert.ok(mit.log.join(" | ").includes("#ffd166"), "nur die eigene Auswahl zeigt den Ring");
});

/* ------------------------- Schlafen im Bett --------------------------- */

test("Schlafen: Die Augen bleiben zu, auch wenn das Handy am Kissen liegt", () => {
  // Ein Gespräch würde „sprechend“ bedeuten – im Schlaf darf es den Blick nicht öffnen.
  assert.equal(G.bettGesicht(true, { spricht: true }), null);
  assert.equal(G.bettGesicht(true, { spricht: false }), null);
  assert.equal(G.bettGesicht(true, null), null);
});

test("Einschlafen zählt zum Schlafen: Augen zu, sobald die letzte Ruhepose beginnt", () => {
  assert.equal(G.bettSchlaeft(false, "settle"), true);
  assert.equal(G.bettSchlaeft(true, null), true);
  assert.equal(G.bettSchlaeft(false, "turn"), false);
  assert.equal(G.bettSchlaeft(false, null), false);
});

test("Wachen: Das Handy bestimmt den Blick weiterhin", () => {
  assert.equal(G.bettGesicht(false, { spricht: true }), "talk");
  assert.equal(G.bettGesicht(false, { spricht: false }), "happy", "entspannt zuhörend, nicht starr");
  assert.equal(G.bettGesicht(false, null), null);
});

test("Die Bett-Zeichnung fragt die Schlafregel ab und schläft mit geschlossenen Augen", () => {
  const quelle = readFileSync("src/game/house.ts", "utf8");
  assert.match(quelle, /bettGesicht\(bettSchlaeft\(this\.asleep, this\.sleepPhase\), handyImBett\)/);
  assert.ok(!/handyImBett\.spricht \? "talk" : "neutral"\) : null, handyImBett\)/.test(quelle), "keine Augen auf im Schlaf");
});

/* ------------------- Lesbarer Fehler statt Schwarz -------------------- */

test("Startseite: Ein Zeichenfehler wirft die Seite nicht um", () => {
  const quelle = readFileSync("src/components/StartScene.tsx", "utf8");
  assert.match(quelle, /const zeichnen = \(\) => \{\s*try \{/);
  assert.match(quelle, /catch \{/);
});

test("Fehleranzeige liegt außerhalb der Spielbühne und nennt einen Ausweg", () => {
  const quelle = readFileSync("src/components/Fehleranzeige.tsx", "utf8");
  assert.match(quelle, /NEU LADEN/);
  assert.match(quelle, /getDerivedStateFromError/);
  assert.ok(!/className="[^"]*bezel/.test(quelle), "kein Eingriff in den Monitorrahmen");
  assert.match(readFileSync("src/main.tsx", "utf8"), /<FehlerGrenze>/);
});

test("Wächter im HTML erscheint nur, wenn das Spiel nicht startet, und verschwindet sonst", () => {
  const html = readFileSync("index.html", "utf8");
  assert.match(html, /konnte auf diesem Gerät nicht starten/);
  assert.match(html, /if \(!wurzel \|\| wurzel\.childElementCount > 0\) return;/);
  assert.match(html, /Bitte diese Angabe an den Absender weitergeben/);
});

test("Schriften blockieren den Start nicht (kein schwarzer Bildschirm bei hängender Verbindung)", () => {
  const html = readFileSync("index.html", "utf8");
  const link = /<link[^>]*fonts\.googleapis\.com\/css2[^>]*>/s.exec(html)?.[0] ?? "";
  assert.ok(link, "Schrift-Link vorhanden");
  assert.match(link, /media="print"/, "wartet nicht im Weg, bis geantwortet wird");
  assert.match(link, /onload="this\.media='all'"/, "wird nach der Antwort aktiviert");
  const blockierend = [...html.matchAll(/<link[^>]*rel="stylesheet"[^>]*>/gs)].filter((m) => !/media="print"/.test(m[0]) && /https?:\/\//.test(m[0]));
  assert.equal(blockierend.length, 0, "kein blockierendes Stylesheet von außen");
  assert.ok(!/addEventListener\("load"/.test(html), "der Wächter wartet nicht auf load (das käme bei hängender Anfrage nie)");
});

/* ------------- Verschenk-Datei im UFO- und Schlitten-Menü -------------- */

test("UFO und Weihnachtsschlitten bieten die Verschenk-Datei an (ZIP, TXT, HTML, Vorschau)", () => {
  assert.deepEqual([...G.PATCH_EINTRAEGE], [G.PATCH_ZIP, G.PATCH_TXT, G.PATCH_HTML, G.PATCH_VORSCHAU]);
  assert.equal(G.PATCH_HTML, G.PATCH_ZIP.replace(/\.zip$/, ".html"), "die HTML-Datei heißt wie der Patch – mit derselben Nummer");
  assert.match(G.PATCH_HTML, /^LCL-.+-\d{2,}\.html$/);
  const mitte = (i) => G.UFO_MENUE.y + i * G.UFO_MENUE.hoehe + G.UFO_MENUE.hoehe / 2;
  const x = G.UFO_MENUE.x + 40;
  for (let i = 0; i < 4; i++) assert.equal(G.ufoZeileBei(x, mitte(i), G.PATCH_EINTRAEGE.length), i, `Zeile ${i}`);
  assert.equal(G.ufoZeileBei(x, mitte(4), G.PATCH_EINTRAEGE.length), -1, "keine fünfte Zeile");
  assert.ok(G.UFO_MENUE.hoehe >= 24, "Klickziel mindestens 24 hoch");
});

test("Ein Klick auf die HTML-Zeile lädt die Datei herunter", () => {
  const quelle = readFileSync("src/components/HouseView.tsx", "utf8");
  assert.match(quelle, /eintrag === PATCH_HTML \|\| eintrag\.endsWith\("\.html"\)\) \{\s*patchHtmlHerunterladen\(eintrag\)/);
  const pv = readFileSync("src/components/PatchView.tsx", "utf8");
  assert.match(pv, /text\/html;charset=utf-8/);
  assert.match(pv, /if \(!PATCH_HTML_INHALT\) return;/);
});

test("Das Werkzeug baut die Verschenk-Datei: Geschenkform an, Datumsbindung an, ohne Patch-Inhalt", () => {
  const w = readFileSync("tools/ufo-bauen.mjs", "utf8");
  assert.match(w, /GESCHENK_FORM = false", "GESCHENK_FORM = true"/);
  assert.match(w, /ADVENT_TUERCHEN_DATUM = false", "ADVENT_TUERCHEN_DATUM = true"/);
  assert.match(w, /PATCH_EINTRAEGE: readonly string\[\] = \[PATCH_ZIP, PATCH_TXT, PATCH_HTML, PATCH_VORSCHAU\]/);
  // In der Vorschau gefüllt: Die Datei muss eine echte, schlanke Verschenk-Datei sein.
  const inhalt = G.PATCH_HTML_INHALT;
  if (inhalt) {
    assert.match(inhalt, /^<!doctype html>/i);
    assert.ok(inhalt.length < 2_000_000, `schlank (${inhalt.length} Zeichen) – ohne eingebetteten Patch und ohne die Datei selbst`);
    assert.ok(!inhalt.includes("diff --git a/"), "enthält keinen Patch-Inhalt");
    assert.match(inhalt, /media="print"[\s\S]{0,40}onload="this\.media='all'"/, "Schriften blockieren den Start nicht");
  }
});

/* ------------------- Telefonieren: gemütliche Augen -------------------- */

test("Augen beim Telefonieren: langsamer Zyklus, zu – halb offen – zu, immer wieder", () => {
  assert.equal(G.bettAugenOffen(0), 0, "am Anfang zu");
  assert.equal(G.bettAugenOffen(5), 0, "vor dem Öffnen zu");
  assert.equal(G.bettAugenOffen(8.5), 1, "in der Mitte halb offen gehalten");
  assert.equal(G.bettAugenOffen(11.9), 0, "am Ende wieder zu");
  for (const s of [0.5, 3.2, 7.0, 8.9, 10.4]) assert.equal(G.bettAugenOffen(s + 12), G.bettAugenOffen(s), `periodisch bei ${s}`);
  const werte = []; for (let s = 0; s < 12; s += 0.1) werte.push(G.bettAugenOffen(s));
  assert.ok(werte.every((v) => v >= 0 && v <= 1));
  // Langsam: von zu bis halb offen in über einer Sekunde, keine Sprünge.
  let groesster = 0; for (let i = 1; i < werte.length; i++) groesster = Math.max(groesster, Math.abs(werte[i] - werte[i - 1]));
  assert.ok(groesster < 0.2, `kein Sprung (größte Änderung je 0,1 s: ${groesster.toFixed(2)})`);
});

test("Augen: zu = geschlossen, halb offen = Lid bedeckt die Hälfte, unabhängig vom Ausdruck", () => {
  const zu = zeichne({ state: "lie", expr: "talk" }, null, { augen: 0 });
  const halb = zeichne({ state: "lie", expr: "talk" }, null, { augen: 1 });
  const ohneAugen = zeichne({ state: "lie", expr: "talk" }, null, {});
  assert.notDeepEqual(halb, zu, "halb offen zeichnet anders als zu");
  assert.deepEqual(ohneAugen, zeichne({ state: "lie", expr: "talk" }, null, { augen: null }), "ohne Wert bleibt alles wie bisher");
  // Der Mund kommt aus dem Ausdruck: Sprechen (talk) und Lächeln (happy) unterscheiden sich weiter.
  assert.notDeepEqual(zeichne({ state: "lie", expr: "talk" }, null, { augen: 1 }), zeichne({ state: "lie", expr: "happy" }, null, { augen: 1 }), "Mund folgt dem Ausdruck");
  // Die Augen hängen nicht am Sprechen: gleicher Öffnungswert, anderer Mund – gleiche Augenzüge.
  const augenDes = (log) => log.filter((z) => z.startsWith("fillRect(") || z.startsWith("ellipse(")).slice(0, 12).join("|");
  assert.equal(augenDes(zeichne({ state: "lie", expr: "talk" }, null, { augen: 1 })), augenDes(zeichne({ state: "lie", expr: "happy" }, null, { augen: 1 })), "Augen gleich, egal ob sie sprechen");
  // Halb offen: jedes Lid deckt nur ein Viertel ab – die Pupille bleibt sichtbar.
  const halbLog = zeichne({ state: "lie", expr: "happy" }, null, { augen: 1, glasses: false });
  assert.ok(halbLog.some((z) => z.startsWith("fillRect(") && z.includes("#f4c9a0") === false), "Lid-Flächen vorhanden");
});

test("Telefon im Bett: die Augen werden an die Zeichnung übergeben (nicht während des Schlafens)", () => {
  const quelle = readFileSync("src/game/house.ts", "utf8");
  assert.match(quelle, /handyImBett && !bettSchlaeft\(this\.asleep, this\.sleepPhase\) \? bettAugenOffen\(this\.elapsed\) : null/);
  assert.match(quelle, /    augen,\n  \}\);/, "drawBedScene reicht die Augen an drawLuni weiter");
});

console.log("\n" + n + " Prüfungen bestanden.");
