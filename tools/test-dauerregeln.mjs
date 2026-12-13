// DAUERREGELN – alles, was der Besitzer schon mehrfach beanstanden musste.
// Jede Zeile hier ist ein Rückfall, der nie wieder durchrutschen darf:
//   1. Türchen: freie und gesperrte sehen exakt gleich aus (Suchen bleibt Suchen).
//   2. Umziehen von hinten: Ellbogen zeigen nach außen, springen nicht, liegen nie auf dem Rücken.
//   3. Hunde im Garten: Luni ruft sie und schickt sie hinein – auch nach einem Abbruch oder mitten in der Renovierung.
//   4. Renovierte Wände bleiben nach dem Schließen und Neustart erhalten.
//   5. Der Wächter im HTML zeigt statt eines schwarzen Bildschirms eine Meldung.
// Aufruf: node tools/test-dauerregeln.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { build } from "esbuild";

const b = await build({ stdin: { resolveDir: process.cwd(), contents: `
  export { House } from './src/game/house';
  export { adventTuer } from './src/game/advent';
  export { backArms, luniRigBauen, drawLuni } from './src/game/luni';
` }, bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent" });
const G = await import(`data:text/javascript;base64,${Buffer.from(b.outputFiles[0].text).toString("base64")}`);

const speicher = new Map();
globalThis.localStorage = { getItem: (k) => speicher.get(k) ?? null, setItem: (k, v) => speicher.set(k, v) };
const flaeche = () => ({ width: 960, height: 600, parentElement: { clientWidth: 960, clientHeight: 600 }, style: {}, getContext: () => ({}) });
globalThis.document = { createElement: flaeche, visibilityState: "visible" };
globalThis.window = { devicePixelRatio: 1 };
let n = 0;
function test(name, fn) { fn(); n++; console.log(`OK  ${name}`); }
const TAG = { year: 2026, month: 12, day: 13, hour: 15, min: 0 };
const haus = () => new G.House(flaeche(), { welt: "adventshaus", clock: TAG });

/** Canvas-Ersatz, der jeden Zeichenbefehl samt Zahlen aufschreibt. */
function rekorder() {
  const log = [];
  const verlauf = { addColorStop(...a) { log.push(`stop(${a.join(",")})`); } };
  const ziel = { createLinearGradient: () => verlauf, createRadialGradient: () => verlauf, measureText: (s) => ({ width: s.length * 6 }) };
  const c = new Proxy(ziel, {
    get(o, k) { return k in o ? o[k] : (...a) => { log.push(`${String(k)}(${a.map((v) => (typeof v === "number" ? v.toFixed(5) : typeof v)).join(",")})`); }; },
    set(o, k, v) { o[k] = v; log.push(`${String(k)}=${typeof v === "object" ? "…" : v}`); return true; },
  });
  return { c, log };
}

/* ------------------------------ 1. Türchen ------------------------------ */

test("Türchen: gesperrte und freie sehen exakt gleich aus", () => {
  const r = { x: 100, y: 100, w: 52, h: 52 };
  for (const tag of [1, 7, 13, 14, 20, 24]) {
    const frei = rekorder(), gesperrt = rekorder();
    G.adventTuer(frei.c, r, tag, { offen: false, anim: 0 }, { fokus: false, hover: false, gesperrt: false }, 1.5);
    G.adventTuer(gesperrt.c, r, tag, { offen: false, anim: 0 }, { fokus: false, hover: false, gesperrt: true }, 1.5);
    assert.deepEqual(gesperrt.log, frei.log, `Türchen ${tag}: gesperrt darf nicht anders gezeichnet werden`);
  }
  const advent = readFileSync("src/game/advent.ts", "utf8");
  assert.ok(!advent.includes("rgba(200,222,240"), "kein Frost-Überzug mehr");
  assert.match(readFileSync("src/game/house.ts", "utf8"), /gesperrt: false \}, this\.adventT, kalenderStil\)/, "das Haus reicht keinen Sperrzustand weiter");
});

test("Türchen: beim Öffnen des Kalenders ist keines ausgewählt", () => {
  speicher.clear();
  const h = haus();
  h.adventAuf();
  assert.equal(h.adventFokus, -1);
  assert.equal(h.adventHover, -1);
});

/* ------------------------------ 2. Ellbogen ----------------------------- */

for (const zustand of ["undress", "wrap"]) {
  test(`Umziehen von hinten (${zustand}): Ellbogen immer außen, ohne Sprung, Armlängen exakt`, () => {
    let vorher = null, minAussen = Infinity, maxSprung = 0, maxLaenge = 0;
    for (let p = 0; p <= 1.00001; p += 0.005) {
      const r = G.luniRigBauen(0, 0, { state: zustand, t: 1, walk: 0, phase: p, edit: {} });
      const a = G.backArms(zustand, r, p);
      const sy = r.shoulderY + 2.2;
      minAussen = Math.min(minAussen, a.near.elbow[0] - 6.2, -6.2 - a.far.elbow[0]);
      const e = [...a.near.elbow, ...a.far.elbow];
      if (vorher) maxSprung = Math.max(maxSprung, Math.hypot(e[0] - vorher[0], e[1] - vorher[1]), Math.hypot(e[2] - vorher[2], e[3] - vorher[3]));
      vorher = e;
      maxLaenge = Math.max(maxLaenge,
        Math.abs(Math.hypot(a.near.elbow[0] - 6.2, a.near.elbow[1] - sy) - 8.2),
        Math.abs(Math.hypot(a.near.hand[0] - a.near.elbow[0], a.near.hand[1] - a.near.elbow[1]) - 8.4));
    }
    assert.ok(minAussen >= 1.5, `Ellbogen nach außen, kleinster Abstand ${minAussen.toFixed(2)} (nach innen wäre negativ)`);
    assert.ok(maxSprung <= 1.5, `kein Umspringen: größter Schritt ${maxSprung.toFixed(2)}`);
    assert.ok(maxLaenge < 0.01, `Arme behalten ihre Länge (Abweichung ${maxLaenge.toFixed(4)})`);
  });
}

/* ------------------------------ 3. Hunde -------------------------------- */

/** Odin steht im Garten und läuft aus dem Bild; zählt, ob Luni ruft und er wieder drin liegt. */
function hundeSzene({ renoVorher = false, abbruchBeim = null } = {}) {
  speicher.clear();
  const alt = Math.random; Math.random = () => 0.1;
  try {
    const h = haus();
    h.lf = 1; h.lx = 400;
    if (renoVorher) { h.raumRenoStart("wohnzimmer"); h.raumRenoStart("kueche"); }
    const odin = h.hunde.get("odin");
    h.gardenDoor = 1; h.gardenWant = 1;
    let arbeit = false;
    for (let i = 0; i < 6000 && renoVorher && !arbeit; i++) { h.update(0.05); arbeit = h.renoArbeit?.phase === "arbeit"; }
    const renoVorDemRuf = h.raumReno.wohnzimmer ?? 0;
    odin.floor = 0; odin.x = 890; odin.schritte = []; odin.pose = "stand"; odin.gartenZeit = 40;
    h.hunde.starteWeglaufen(odin);
    let gerufen = false, zurueck = false, abgebrochen = false;
    for (let i = 0; i < 60000 && !zurueck; i++) {
      h.update(0.05);
      const w = h.kAblauf?.schritte[h.kAblauf.i]?.was;
      if (w === "hundeRufenRuf") gerufen = true;
      if (abbruchBeim && w === abbruchBeim && !abgebrochen) {
        abgebrochen = true;
        h.nutzerEingabe = true; h.command("aschenbecher"); h.nutzerEingabe = false; // Spielerklick mitten im Rufen
      }
      if (odin.floor === 1 && odin.pose === "lie") zurueck = true;
    }
    return { h, arbeit, gerufen, zurueck, abgebrochen, renoVorDemRuf };
  } finally { Math.random = alt; }
}

test("Hunde: ein Ausreißer wird gerufen und kommt zurück (Grundfall)", () => {
  const s = hundeSzene();
  assert.ok(s.gerufen && s.zurueck, `gerufen ${s.gerufen}, zurück ${s.zurueck}`);
});

test("Hunde: mitten in der Renovierung ruft Luni zuerst – die Arbeit geht danach weiter", () => {
  const s = hundeSzene({ renoVorher: true });
  assert.ok(s.arbeit, "die Renovierung lief wirklich, als der Hund wegrannte");
  assert.ok(s.gerufen, "Luni rief den Hund trotz Renovierung");
  assert.ok(s.zurueck, "der Hund liegt wieder im Wohnzimmer");
  for (let i = 0; i < 3000; i++) s.h.update(0.05);
  assert.ok((s.h.raumReno.wohnzimmer ?? 0) > s.renoVorDemRuf || s.h.raumRenoAktiv.size === 0 || s.h.raumReno.wohnzimmer === 1,
    "die Renovierung hat danach weitergemacht");
});

test("Hunde: ein Spielerklick mitten im Rufen lässt das Rufen nicht für immer hängen", () => {
  const s = hundeSzene({ abbruchBeim: "zuDenHundenGehen" });
  assert.ok(s.abgebrochen, "der Rufablauf wurde wirklich unterbrochen");
  assert.ok(s.gerufen, "danach rief Luni den Hund doch noch");
  assert.ok(s.zurueck, "und der Hund kam zurück");
  assert.equal(s.h.hundeRufenAktiv, false, "das Flag blieb nicht hängen");
});

/* --------------------------- 4. Renovierte Wände ------------------------- */

test("Renovierung: laufender und fertiger Stand überleben das Schließen und Neustarten", () => {
  speicher.clear();
  const h = haus();
  h.raumRenoStart("wohnzimmer");
  for (let i = 0; i < 20000 && !((h.raumReno.wohnzimmer ?? 0) > 0.3); i++) h.update(0.1);
  assert.ok((h.raumReno.wohnzimmer ?? 0) > 0.3, "Renovierung ist im Gang");
  h.speichern();
  const mitten = haus();
  assert.ok(Math.abs((mitten.raumReno.wohnzimmer ?? -1) - h.raumReno.wohnzimmer) < 0.001, "Fortschritt wurde wiederhergestellt");
  assert.ok(mitten.raumRenoAktiv.has("wohnzimmer"), "die Arbeit läuft nach dem Start weiter");
  for (let i = 0; i < 200000 && h.raumRenoAktiv.size; i++) h.update(0.1);
  assert.equal(h.raumRenoAktiv.size, 0, "Renovierung wurde fertig");
  h.speichern();
  const fertig = haus();
  assert.equal(fertig.raumReno.wohnzimmer, 1, "fertige Wände bleiben fertig");
  assert.equal(fertig.raumRenoAktiv.size, 0, "und es wird nichts doppelt renoviert");
});

test("Renovierung: Einzug von vorn (Tag-1-Stein) beginnt wieder mit unrenovierten Wänden", () => {
  speicher.clear();
  const h = haus();
  h.raumRenoStart("kueche");
  for (let i = 0; i < 400; i++) h.update(0.1);
  h.tag1Start();
  assert.deepEqual(h.raumReno, {});
  assert.equal(h.raumRenoAktiv.size, 0);
  h.speichern();
  assert.equal(haus().raumRenoAktiv.size, 0, "auch gespeichert");
});

test("Renovierung: kaputte oder fremde Speicherstände werden ignoriert", () => {
  speicher.clear();
  const h = haus();
  h.speichern();
  const roh = JSON.parse(speicher.get("lcp1.welt.adventshaus.v1"));
  roh.reno = { stand: { wohnzimmer: 0.5, unbekannt: 3, kueche: "x" }, aktiv: ["keller", "nichts"], gefegt: [7], dreck: { flur: 2 }, rand: "?" };
  speicher.set("lcp1.welt.adventshaus.v1", JSON.stringify(roh));
  const neu = haus();
  assert.deepEqual(neu.raumReno, { wohnzimmer: 0.5 });
  assert.deepEqual([...neu.raumRenoAktiv], ["keller"]);
  assert.equal(neu.raumDreck.flur, 1, "Dreck wird auf 0..1 begrenzt");
  assert.equal(neu.randDreck, 0);
});

/* ------------------------------ 5. Wächter ------------------------------ */

test("Wächter im HTML: Meldung statt Schwarz, auch bei hängender Verbindung und bei totem Bild", () => {
  const html = readFileSync("index.html", "utf8");
  assert.match(html, /setTimeout\(pruefen, 10000\)/, "Uhr startet sofort");
  assert.ok(!/addEventListener\("load"/.test(html), "wartet nicht auf load");
  assert.match(html, /Array\.prototype\.at/, "Ersatz für Array.prototype.at in älteren Browsern");
  assert.match(html, /getImageData/, "erkennt ein schwarz bleibendes Bild");
  assert.match(html, /id = "lcl-waechter"/, "Hinweis liegt über dem Spiel, ohne es zu ersetzen");
});

/* ---------------------- 7. Deko am rechten Treppenhaus ------------------ */

test("Treppengirlande liegt auf dem Handlauf EHRLICH gerechnet", () => {
  const quelle = readFileSync("src/game/deko.ts", "utf8");
  const fn = quelle.slice(quelle.indexOf("function d11treppengirlande"), quelle.indexOf("function d12lichtervorhang"));
  assert.match(fn, /const fuss: Pt = \[818, 421\]/, "Fußpunkt auf dem Handlauf");
  assert.match(fn, /const kopf: Pt = \[694, 297\]/, "Kopfpunkt auf dem Handlauf");
  assert.ok(!fn.includes("bogenPunkte"), "kein Sprung über die falsche Strecke");
  assert.ok(!fn.includes("388") && !fn.includes("264"), "keine alten Punkte tief unter dem Handlauf");
});

/* ------------------------ 8. HTML mit jedem Patch ----------------------- */

test("Verschenk-Datei: wird mit jedem Patch neu gebaut und heißt wie der Patch (Name und Nummer)", () => {
  const w = readFileSync("tools/ufo-bauen.mjs", "utf8");
  assert.match(w, /"export const PATCH_HTML =",\s*'  `LCL-\$\{PATCH_KURZ\}-\$\{String\(PATCH_NUMMER\)\.padStart\(2, "0"\)\}\.html`;',/, "Name und Nummer des Patches");
  assert.ok(!w.includes('PATCH_HTML = "Adventshaus-Datum.html"'), "kein fester Name mehr");
  assert.match(w, /html = geschenkHtmlBauen\(\);/, "bei jedem Lauf neu gebaut");
  assert.ok(!w.includes("public/downloads"), "kein zweiter Ablageort mit anderem Namen");
  const stand = readFileSync("src/game/patch.ts", "utf8");
  const nummer = /export const PATCH_NUMMER = (\d+);/.exec(stand)?.[1];
  const kurz = /export const PATCH_KURZ = "([^"]*)";/.exec(stand)?.[1];
  assert.ok(nummer && kurz, "Patch-Name und -Nummer stehen im Menü-Inhalt");
  // In der Vorschau ist der Inhalt gefüllt: dann muss es eine echte Verschenk-Datei sein.
  const inhalt = /export const PATCH_HTML_INHALT = (".*");\s*$/s.exec(stand)?.[1];
  const html = inhalt ? JSON.parse(inhalt) : "";
  if (html) {
    assert.ok(/^<!doctype html>/i.test(html) && html.length > 500000, "echte, vollständige Datei");
    assert.ok(!html.includes("diff --git a/"), "ohne Patch-Inhalt");
  }
  const pv = readFileSync("src/components/PatchView.tsx", "utf8");
  assert.ok(!pv.includes("downloads/"), "der Download kommt direkt aus dem Menü-Inhalt, nicht von einer zweiten Adresse");
});

/* ---------------------- 9. Kalender: ein Klick pro Türchen -------------- */

test("Kalender: nach dem 24. Türchen öffnet der nächste Klick auf ein Türchen dieses sofort", () => {
  for (const geschenk of [false, true]) {
    speicher.clear();
    const h = new G.House(flaeche(), { welt: "adventshaus", geschenk, clock: TAG });
    h.adventStand.offen = []; h.adventAuf(); h.adventZoomT = 1;
    const tueren = h.adventTuerLayout();
    const mitte = (tag) => { const r = tueren.find((x) => x.tag === tag).r; return [r.x + r.w / 2, r.y + r.h / 2]; };
    for (const tag of [5, 24, 15, 1, 22, 12]) {
      const vorher = h.adventStand.offen.length;
      h.adventKlick(...mitte(tag));
      assert.ok(h.adventStand.offen.length > vorher, `geschenk=${geschenk}: Türchen ${tag} öffnet beim ersten Klick`);
    }
    h.adventKlick(480, 300); // Klick auf das Gruß-Feld schließt den Gruß
    assert.equal(h.adventGruss, false);
  }
});

test("Kalender: ein Klick auf ein Türchen während des Grußes öffnet es und nimmt den Gruß weg", () => {
  speicher.clear();
  const h = new G.House(flaeche(), { welt: "adventshaus", geschenk: false, clock: TAG });
  h.adventStand.offen = Array.from({ length: 23 }, (_v, i) => i + 1); h.adventAuf(); h.adventZoomT = 1;
  h.adventOeffne(h.adventTuerLayout().findIndex((x) => x.tag === 24));
  assert.equal(h.adventGruss, true, "Gruß erscheint");
  const r = h.adventTuerLayout().find((x) => x.tag === 15).r;
  h.adventKlick(r.x + r.w / 2, r.y + r.h / 2);
  assert.equal(h.adventGruss, false, "der Klick nimmt den Gruß weg");
  assert.ok(h.adventStand.offen.includes(15), "und öffnet zugleich Türchen 15");
});

/* ---------------------- 10. Glitzer hinter Luni ------------------------ */

test("Neu-Glitzer wird vor Luni gezeichnet (Luni wird beim Vorbeigehen nicht verdeckt)", () => {
  const quelle = readFileSync("src/game/house.ts", "utf8");
  const glitzer = quelle.indexOf("this.drawNeuGlitzer(ctx);");
  const luni = quelle.indexOf("if (!this.probeFigurAus) this.drawLuniLayered(ctx);");
  assert.ok(glitzer > 0 && luni > 0, "beide Aufrufe vorhanden");
  assert.ok(glitzer < luni, "der Glitzer kommt vor Luni in die Zeichenreihenfolge");
  assert.equal(quelle.split("this.drawNeuGlitzer(ctx);").length - 1, 1, "nur einmal gezeichnet");
});

/* ------------------- 11. Rückansicht: Arme hinter dem Körper ---------- */

test("REGEL Rückansicht: Arme liegen hinter Rumpf und Haaren, nie darüber", () => {
  const quelle = readFileSync("src/game/luni.ts", "utf8");
  assert.ok(!quelle.includes("armeNachHaaren"), "keine Sonderreihenfolge mehr (sonst liegen die Arme beim Umziehen über dem Körper)");
  const back = quelle.slice(quelle.indexOf("  if (back) {"), quelle.indexOf("    drawTorsoBack(ctx, r, oberteil, K, pinsel);"));
  assert.ok(back.includes("if (!schrank) armeVonHinten();"), "Arme vor dem Rumpf gezeichnet");
  const nachTorso = quelle.slice(quelle.indexOf("    drawTorsoBack(ctx, r, oberteil, K, pinsel);"), quelle.indexOf("    if (vampir?.umhang && oberteil"));
  assert.ok(!nachTorso.includes("armeVonHinten()"), "keine Arme nach dem Rumpf");
});

/* ----------------- 13. Telefon in der Kurzversion mind. 30 s ------------- */

test("Kurzversion: der Anruf im Bett dauert mindestens 30 Sekunden", () => {
  const quelle = readFileSync("src/game/abendzeiten.ts", "utf8");
  assert.match(quelle, /anruf: 30 \+ ABEND_EINSCHLAFEN/, "Kurzversion: Gespräch 30 s + Einschlafen");
});

/* ------------------- 14. Gesicht nie vor den Haaren ------------------- */

test("REGEL Gesicht: Beim Vorbeugen liegen die Haare immer vor dem Gesicht (kein Durchblitzen)", () => {
  const quelle = readFileSync("src/game/luni.ts", "utf8");
  const b = quelle.indexOf("    if (bürstet) {");
  const block = quelle.slice(b, b + 700);
  assert.ok(block.indexOf("haare();") > -1 && block.indexOf("drawFace(") > block.indexOf("haare();"), "Haare zuerst, dann Gesicht");
  assert.ok(!/drawFace\(ctx, expr, blink, t, glasses, gaze, sick > 0\.28 \? 1 : 0, singOpen, pinsel\);\s*haare\(\);/.test(quelle), "keine Stelle mehr mit Gesicht vor den Haaren");
});

/* ----------------- 12. Handtuch: Form bleibt, Tuch hängt ----------------- */

/** Canvas-Ersatz, der jede Handtuch-Fläche mit ihren Maßen und ihrer Drehung aufschreibt. */
function tuchRekorder() {
  let m = [1, 0, 0, 1, 0, 0];
  const stapel = [];
  let pfad = [];
  const flaechen = [];
  const mal = (x, y) => [x[0] * y[0] + x[2] * y[1], x[1] * y[0] + x[3] * y[1], x[0] * y[2] + x[2] * y[3], x[1] * y[2] + x[3] * y[3], x[0] * y[4] + x[2] * y[5] + x[4], x[1] * y[4] + x[3] * y[5] + x[5]];
  const TUCH = new Set(["#eaf4f7", "#cfe3ea", "#7fb6d0", "#d9eaef"]);
  const rund = (teil) => teil.map((v) => (typeof v === "number" ? Math.round(v * 1000) / 1000 : v));
  const verlauf = { addColorStop() {} };
  const ziel = {
    fillStyle: "",
    save() { stapel.push(m.slice()); },
    restore() { m = stapel.pop() ?? m; },
    translate(x, y) { m = mal(m, [1, 0, 0, 1, x, y]); },
    rotate(w) { m = mal(m, [Math.cos(w), Math.sin(w), -Math.sin(w), Math.cos(w), 0, 0]); },
    scale(x, y) { m = mal(m, [x, 0, 0, y, 0, 0]); },
    setTransform(a, b2, c2, d, e, f) { m = typeof a === "object" ? [a.a, a.b, a.c, a.d, a.e, a.f] : [a, b2, c2, d, e, f]; },
    getTransform() { return { a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5] }; },
    beginPath() { pfad = []; },
    moveTo(x, y) { pfad.push(["M", x, y]); },
    lineTo(x, y) { pfad.push(["L", x, y]); },
    quadraticCurveTo(a, b2, x, y) { pfad.push(["Q", a, b2, x, y]); },
    arc(x, y, r) { pfad.push(["A", x, y, r]); },
    fill() { merke(pfad.map(rund)); },
    fillRect(x, y, w, h) { merke([rund(["R", x, y, w, h])]); },
    createLinearGradient: () => verlauf, createRadialGradient: () => verlauf, measureText: (s) => ({ width: s.length * 6 }),
  };
  // Drehung der Fläche gegen die Senkrechte (unabhängig von Spiegelung und Größe).
  function merke(form) { if (TUCH.has(String(ziel.fillStyle))) flaechen.push({ farbe: ziel.fillStyle, form, drehung: Math.atan2(-m[2], m[3]) }); }
  const c = new Proxy(ziel, { get(o, k) { return k in o ? o[k] : () => {}; }, set(o, k, v) { o[k] = v; return true; } });
  return { c, flaechen };
}
const tuchFlaechen = (pose) => {
  const { c, flaechen } = tuchRekorder();
  G.drawLuni(c, 0, 0, { t: 1, face: 1, scale: 1, shadow: false, outfit: "towel", glasses: false, ...pose });
  return flaechen;
};
/** Kleinste Höhe (y) einer Fläche in ihrem eigenen Maßsystem. */
const obersteKante = (f) => Math.min(...f.form.map((p) => (p[0] === "Q" ? Math.min(p[2], p[4]) : p[2])));

test("Handtuch: beim Vorbeugen behält es Breite und Länge – jede Fläche hat dieselben Maße wie im Stand", () => {
  const stand = tuchFlaechen({ state: "idle" });
  assert.ok(stand.length >= 5, `Handtuch wird gezeichnet (${stand.length} Flächen)`);
  for (const pose of [{ state: "bend", phase: 0.4 }, { state: "bend", phase: 0.75 }, { state: "bend", phase: 1 }, { state: "brush", phase: 1, buerstenzeit: 3, buerstendauer: 60, buerstensaat: 1 }]) {
    const gebeugt = tuchFlaechen(pose);
    assert.deepEqual(gebeugt.map((f) => [f.farbe, f.form]), stand.map((f) => [f.farbe, f.form]), `gleiche Formen bei ${JSON.stringify(pose)}`);
  }
});

test("Handtuch: der Teil unter der Hüfte hängt senkrecht, der obere folgt dem Rücken, dazwischen ein runder Übergang", () => {
  const gebeugt = tuchFlaechen({ state: "bend", phase: 1 });
  const gelenk = gebeugt.find((f) => f.form.length === 1 && f.form[0][0] === "A");
  assert.ok(gelenk, "runder Übergang am Hüftgelenk vorhanden");
  const [, , huefte, radius] = gelenk.form[0];
  assert.equal(radius, 7.8, "die Rundung hat genau die halbe Tuchbreite (kein Knick, keine Verbreiterung)");
  const unten = gebeugt.filter((f) => obersteKante(f) >= huefte - 0.6);
  const oben = gebeugt.filter((f) => obersteKante(f) < huefte - 0.6);
  assert.ok(unten.length >= 4 && oben.length >= 3, `beide Teile vorhanden (${oben.length} oben, ${unten.length} unten)`);
  for (const f of unten) assert.ok(Math.abs(f.drehung) < 1e-9, "unterer Teil ist nicht gedreht: er hängt gerade herunter");
  for (const f of oben) assert.ok(Math.abs(Math.abs(f.drehung) - 1.62) < 0.01, `oberer Teil folgt dem Rücken (${f.drehung.toFixed(2)})`);
  // Der Saum liegt genau 9 unter der Hüfte – wie im Stand.
  const saum = Math.max(...unten.flatMap((f) => f.form.map((p) => (p[0] === "R" ? p[2] + p[4] : p[0] === "Q" ? Math.max(p[2], p[4]) : p[0] === "A" ? p[2] : p[2]))));
  assert.equal(saum, huefte + 9, "Länge unter der Hüfte bleibt 9");
  const quelle = readFileSync("src/game/luni.ts", "utf8");
  assert.ok(!quelle.includes("towelFalle") && !quelle.includes("6 + 12 * f"), "kein mitwachsender Zusatzlappen mehr");
});

console.log(`\n${n} Dauerregel-Prüfungen bestanden.`);
