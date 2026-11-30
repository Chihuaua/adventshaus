import { readFileSync as readFileSync_ } from "node:fs";
const GESCHENK = /GESCHENK_FORM = true/.test(readFileSync_("src/game/geschenk.ts"));
import assert from "node:assert/strict";
import { build } from "esbuild";

const b = await build({ stdin: { resolveDir: process.cwd(), contents: `
  export * from './src/game/einzug';
  export { House } from './src/game/house';
  export { steinSlots, steinAn, drawStein, TAG1_STEIN, EINZUG_STEIN } from './src/game/steine';
  export { sfx } from './src/game/audio';
` }, bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent" });
const G = await import(`data:text/javascript;base64,${Buffer.from(b.outputFiles[0].text).toString("base64")}`);
const speicher = new Map();
globalThis.localStorage = { getItem: (k) => speicher.get(k) ?? null, setItem: (k, v) => speicher.set(k, v) };
const flaeche = () => ({ width: 960, height: 600, parentElement: { clientWidth: 960, clientHeight: 600 }, style: {}, getContext: () => ({}) });
globalThis.document = { createElement: flaeche, visibilityState: "visible" };
globalThis.window = { devicePixelRatio: 1 };
let n = 0;
function test(name, fn) { fn(); n++; console.log(`OK  ${name}`); }
const haus = () => new G.House(flaeche(), { welt: "adventshaus", clock: { year: 2026, month: 12, day: 1, hour: 15, min: 0 } });

function canvas() {
  const c = { fillStyle: "", strokeStyle: "", globalAlpha: 1, lineWidth: 1,
    createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }),
    drawImage() {}, setTransform() {}, clearRect() {}, measureText: (t) => ({ width: t.length * 6 }),
  };
  return new Proxy(c, { get(o, k) { return k in o ? o[k] : () => {}; } });
}

test("Einzug · Tag 1: eigener violetter Stein, sichtbar und ohne Überlappung", () => {
  if (GESCHENK) return; // Geschenkform: Entwicklungsprüfung nicht anwendbar
  for (const w of ["normal", "traum", "gruesel", "weihnacht"]) assert.equal(G.steinSlots(w).some(s => s.aktion === "tag1"), false, w);
  const slots = G.steinSlots("adventshaus"), s = slots.find(s => s.aktion === "tag1");
  assert.equal(s.label, "Einzug · Tag 1"); assert.equal(s.art, "tag1"); assert.deepEqual(s.hit, G.TAG1_STEIN.hit);
  assert.deepEqual(G.EINZUG_STEIN, G.TAG1_STEIN); assert.deepEqual([s.x, s.y], [318, 550]);
  assert.ok(s.hit[2] >= 24 && s.hit[3] >= 24 && s.hit[1] + s.hit[3] <= 570, "Sicherheitsbereich auch am unteren Rand");
  assert.equal(G.steinAn(slots.filter(x => x !== s), s.x, s.y), null, "kein anderer Stein verdeckt das Ziel");
  const h = haus(); const st = h.steinUnter(s.x, s.y);
  assert.equal(st.id, "stein_tag1"); assert.equal(st.label, "Einzug · Tag 1");
  assert.ok(h.steinStationen.includes(st), "per Tastatur benannt und erreichbar");
  const zeichnungen = [], ziel = { fillStyle: "", strokeStyle: "", globalAlpha: 1, lineWidth: 1,
    createRadialGradient: () => ({ addColorStop() {} }),
    roundRect(x, y, w, h) { zeichnungen.push(["round", this.fillStyle, x, y, w, h]); },
    fill() { zeichnungen.push(["fill", this.fillStyle]); },
  };
  const c = new Proxy(ziel, { get(o, k) { return k in o ? o[k] : () => {}; } });
  G.drawStein(c, "tag1", 0, s.x, s.y);
  assert.ok(zeichnungen.some(z => z[0] === "round" && z[1] === "#7042aa" && z[2] === 305.5 && z[3] === 537.5 && z[4] === 25), "violetter, großer Stein an der sichtbaren Position");
  assert.ok(zeichnungen.some(z => z[0] === "fill" && z[1] === "#fff2ff"), "große helle 1 ist vorhanden");
});

test("Einzug und Tag 1 starten denselben Ablauf; der Stein ist auch in der vorderen Ebene", () => {
  if (GESCHENK) return; // Geschenkform: Entwicklungsprüfung nicht anwendbar
  speicher.clear(); const h = haus(); h.einzug.fertig();
  h.command("stein_einzug"); assert.equal(h.einzug.aktiv, true); assert.equal(h.einzug.t, 0);
  h.einzug.fertig(); h.probeEreignis("einzug"); assert.equal(h.einzug.aktiv, true); assert.equal(h.einzug.t, 0);
  const c = canvas(), st = h.steinUnter(G.TAG1_STEIN.x, G.TAG1_STEIN.y);
  assert.equal(st.id, "stein_tag1"); h.steinWechsel(st); assert.equal(h.einzug.aktiv, true);
  h.dirty = false; h.ctx = c; h.draw();
  assert.ok(h.steine.some(s => s.art === "tag1"), "der Einzug bleibt während der Szene erreichbar");
});

test("15 Sekunden leeres Haus und 30 Sekunden Plane; keine vorgezogenen Türchen", () => {
  const e = new G.Einzug(); e.start();
  assert.equal(G.EINZUG_LEER_DAUER, 15); assert.equal(G.EINZUG_DAUER, 30);
  assert.equal(e.leer, true);
  e.tick(9); assert.equal(e.plane, 0); assert.equal(e.seite, 0);
  e.tick(6); assert.equal(e.plane, 0); assert.equal(e.t, 15); assert.equal(e.leer, true);
  e.tick(2); assert.equal(e.plane, 1); assert.equal(e.t, 17);
  e.tick(25.9); assert.equal(e.moebelDa, false); assert.equal(e.leer, true);
  e.tick(0.1); assert.equal(e.plane, 1); assert.equal(e.t, 43); assert.equal(e.moebelDa, true); assert.equal(e.leer, false);
  e.tick(1); assert.equal(e.plane, .5); assert.equal(e.planeUnterkante, 297); assert.equal(e.phase, "lauf");
  e.tick(1); assert.equal(e.plane, 0); assert.equal(e.phase, "geschenk"); assert.equal(e.leer, false);
  assert.equal(e.t, 45); assert.equal(e.kranz, false);
  e.geschenkFertig(); assert.equal(e.phase, "fertig"); assert.equal(e.kranz, true);
});

test("Luni schaut sich um und läuft genau halb so schnell wie normal", () => {
  assert.deepEqual(G.einzugRundgang(0, 80), { x: 220, face: -1, moving: false, raum: "Flur" });
  assert.equal(G.einzugRundgang(1, 80).moving, true);
  const a = G.einzugRundgang(1.2, 80), b = G.einzugRundgang(2.2, 80);
  assert.ok(Math.abs((b.x - a.x) - 40) < 1e-6, "40 statt 80 Einheiten pro Sekunde");
  const z = G.einzugRundgang(15, 80);
  assert.equal(z.x, 720); assert.equal(z.raum, "Treppenhaus"); assert.equal(z.moving, false);
  assert.equal(G.einzugRundgang(4.3, 80).moving, false); assert.equal(G.einzugRundgang(7, 80).raum, "Wohnzimmer");
  assert.equal(G.einzugRundgang(12, 80).raum, "Küche");
});

test("Neun identische Helfer plus Bote; schnelle Gänge und unterschiedliche Werkzeuge", () => {
  assert.equal(G.EINZUG_RAEUME.length, 9);
  assert.equal(new Set(G.EINZUG_RAEUME.map(r => r.id)).size, 9);
  assert.equal(G.EINZUG_RAEUME.filter(r => r.id === "treppenhaus").length, 1);
  assert.ok(G.EINZUG_RAEUME.some(r => r.werkzeug === "pressluft"));
  assert.ok(G.EINZUG_RAEUME.some(r => r.werkzeug === "kettensaege"));
  assert.ok(G.EINZUG_RAEUME.some(r => r.werkzeug === "schweiss"));
  assert.ok(G.EINZUG_FROSCH_GANG <= 0.8);
  const e = new G.Einzug(); e.start();
  const a = e.hilfeWeg(0, 7.3 + G.EINZUG_FROSCH_GANG / 2);
  const b = e.hilfeWeg(0, 7.3 + G.EINZUG_FROSCH_GANG);
  assert.equal(a.x, 95); assert.equal(b, null);
  assert.equal(e.hilfeWeg(8, 30.8 + 8 * 0.18 + G.EINZUG_FROSCH_GANG / 2).face, -1);
});

test("Plane verdeckt die Zimmer, die Frösche und Werkzeuge zeichnen ohne Fehler", () => {
  const e = new G.Einzug(); e.start(); e.tick(22);
  assert.equal(e.plane, 1); e.drawPlane(canvas()); e.drawAussen(canvas(), {}, false);
  const z = e.stand(); const f = new G.Einzug(); assert.equal(f.wiederherstellen(z), true); assert.equal(f.t, z.t);
});

test("Beim Hochziehen ist das Haus schon eingerichtet und der Saum wandert nach oben", () => {
  const e = new G.Einzug(); e.start(); e.tick(42.95);
  assert.equal(e.moebelDa, false); assert.equal(e.plane, 1);
  e.tick(.05); assert.equal(e.moebelDa, true); assert.equal(e.plane, 1); assert.equal(e.phase, "lauf");
  e.tick(.5); assert.ok(e.plane > .75 && e.plane < 1); assert.ok(e.planeUnterkante < 586 && e.planeUnterkante > 400);
  e.tick(.5); assert.equal(e.plane, .5); assert.equal(e.planeUnterkante, 297);
  e.tick(.5); assert.ok(e.plane < .25); assert.ok(e.planeUnterkante < 150);
  e.tick(.5); assert.equal(e.plane, 0); assert.equal(e.planeUnterkante, 8); assert.equal(e.moebelDa, true);
  const h = haus(); h.tag1Start(); h.einzug.t = 42.95; h.dirty = false; h.step(.1);
  assert.equal(h.einzugLeer, false); assert.equal(h.dirty, true, "der eingerichtete Hintergrund wird sofort neu gezeichnet");
});

test("Werkzeuggeräusche setzen schon beim Herunterrollen ein und bleiben dicht", () => {
  const e = new G.Einzug(); e.start();
  assert.deepEqual(e.tick(G.EINZUG_LEER_DAUER - .1), [], "während des leeren Rundgangs noch keine Werkzeuge");
  const anfang = [];
  for (let i = 0; i < 30; i++) anfang.push(...e.tick(.05));
  assert.ok(anfang.includes("plane")); assert.ok(anfang.includes("hochdruck")); assert.ok(anfang.includes("hammer")); assert.ok(anfang.includes("saege")); assert.ok(anfang.includes("pressluft")); assert.ok(anfang.includes("bohrer"));
  const mehr = [];
  for (let i = 0; i < 20; i++) mehr.push(...e.tick(.05));
  const werkzeuge = [...anfang, ...mehr].filter(x => x !== "plane");
  assert.ok(werkzeuge.length >= 12, `schon nach 2,5 s: ${werkzeuge.length} Werkzeuggeräusche`);
  assert.ok(new Set(werkzeuge).size >= 7, "mehrere verschiedene Werkzeuge beginnen sofort");
});

test("Klick startet den Rundgang und die Frösche kommen sichtbar durch die Türen", () => {
  if (GESCHENK) return; // Geschenkform: Entwicklungsprüfung nicht anwendbar
  speicher.clear(); const h = haus(); h.canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 960, height: 600 });
  h.einzug.fertig(); h.onDown({ clientX: 318, clientY: 550, pointerType: "mouse", preventDefault() {} });
  assert.equal(h.einzug.aktiv, true); assert.equal(h.einzug.t, 0);
  h.einzug.fertig(); h.einzugKlickAt = -Infinity; h.onEinzugClick({ clientX: 318, clientY: 550, preventDefault() {} });
  assert.equal(h.einzug.aktiv, true); assert.equal(h.einzug.t, 0);
  for (let i = 0; i < G.EINZUG_RAEUME.length; i++) {
    const weg = G.EINZUG_WEGE[i]; assert.equal(weg[0].tuer, "haus"); assert.equal(weg[0].x, 161); assert.equal(weg[0].y, 448);
    const p = G.einzugWeg(i, 6.35 + i * .12 + .01); assert.ok(p); assert.ok(p.x >= 161 && p.x < 200, `Helfer ${i} läuft wirklich von der Haustür los`);
  }
  assert.ok(G.EINZUG_WEGE[8].some(p => p.tuer === "keller")); assert.ok(G.EINZUG_WEGE[8].some(p => p.tuer === "schleuse"));
  assert.ok(G.EINZUG_WEGE[6].some(p => p.tuer === "raum"));
});

test("Mehr Gewusel: Helfer laufen, wechseln Richtung, tragen und der Bote nutzt die Treppen", () => {
  const positionen = [];
  for (let t = 8; t < 12; t += .25) positionen.push(G.einzugHelfer(1, t).x);
  assert.ok(Math.max(...positionen) - Math.min(...positionen) > 35, "sichtbar weite, schnelle Bewegung");
  const richtungen = new Set(); let transport = false;
  for (let t = 8; t < 18; t += .2) { const h = G.einzugHelfer(1, t); richtungen.add(h.face); transport ||= h.traegt; }
  assert.equal(richtungen.size, 2); assert.equal(transport, true);
  const ebenen = new Set();
  for (let t = 8; t < 31; t += .25) { const b = G.einzugBote(t); if (b) ebenen.add(b.y); }
  assert.ok(ebenen.has(448) && ebenen.has(324) && ebenen.has(200), "der Bote besucht Erdgeschoss, Obergeschoss und Dach");
});

test("Tag-1-Start setzt Luni im leeren Haus an; Rundgang läuft automatisch", () => {
  speicher.clear(); const h = haus(); h.tag1Start();
  assert.equal(h.einzug.aktiv, true); assert.equal(h.einzugLeer, true); assert.equal(h.lx, 220); assert.equal(h.lf, 1);
  assert.equal(h.stationFrei("sofa"), false); assert.equal(h.stationFrei("bett"), false); assert.equal(h.stationFrei("haustuer"), true);
  for (let i = 0; i < 300; i++) h.step(.05);
  assert.ok(Math.abs(h.einzug.t - 15) < 1e-6); assert.equal(h.lx, 720); assert.equal(h.einzugTour.moving, false);
  assert.equal(h.einzug.plane, 0); assert.equal(h.einzugLeer, true);
});

test("Vorhandene Advent-Spielstände bleiben eingerichtet; Geschenk kommt nach dem Einzug", () => {
  speicher.clear(); const h = haus(); h.tag1Start();
  for (let i = 0; i < 900; i++) h.step(.05);
  assert.equal(h.einzug.phase, "geschenk"); assert.equal(h.einzugLeer, false); assert.equal(h.post.aktiv, true);
  for (let i = 0; i < 1500 && !h.kranzAufTisch; i++) h.step(.05);
  assert.equal(h.kranzAufTisch, true, "die vorhandene Kranz-Übergabe läuft vollständig"); assert.equal(h.einzug.phase, "fertig");
  const gespeichert = JSON.parse(speicher.get(G.EINZUG_SCHLUESSEL)); assert.equal(gespeichert.kranz, true);
  const neu = haus(); assert.equal(neu.einzug.phase, "fertig"); assert.equal(neu.einzugLeer, false);
  speicher.clear(); const alt = haus(); alt.speichern(); const wieder = haus(); assert.equal(wieder.einzug.phase, "fertig"); assert.equal(wieder.einzugLeer, false);
});

console.log(`\n${n} Einzug-Tests bestanden.`);
