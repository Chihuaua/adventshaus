import assert from "node:assert/strict";
import { build } from "esbuild";

const b = await build({ stdin: { contents: `export { House } from './src/game/house';
  export * from './src/game/zahnpflege'; export * from './src/game/duschprogramm';
  export * from './src/game/abendzeiten'; export { DuschKlang } from './src/game/audio/dusche';
  export { drawLuni, luniRigBauen, LUNI_COLORS } from './src/game/luni'; export { sfx } from './src/game/audio';`, resolveDir: process.cwd() },
  bundle: true, write: false, format: "esm", platform: "node" });
const G = await import(`data:text/javascript;base64,${Buffer.from(b.outputFiles[0].text).toString("base64")}`);
let n = 0;
const test = (name, run) => { run(); n++; console.log(`OK  ${name}`); };
const X = 632, F = 324, SKALA = 1.08, ARM = (8.2 + 8.4) * SKALA;
const STAND = { becken: X + G.ZAHN_STAND.becken, schrank: X + G.ZAHN_STAND.schrank };
const amBecken = ["zPutzen", "zGurgeln", "zSpucken", "zHahnAuf", "zWaschen", "zHahnZu", "zHandWasser", "zMundSpucken"];

function zeichenAufnahme() {
  const formen = [], pfad = [];
  const grund = { fillStyle: "", strokeStyle: "", globalAlpha: 1,
    createLinearGradient() { return { addColorStop() {} }; }, createRadialGradient() { return { addColorStop() {} }; } };
  const c = new Proxy(grund, { get(o, k) {
    if (k in o) return o[k];
    return (...p) => {
      if (k === "beginPath") pfad.length = 0;
      if (["moveTo", "lineTo", "quadraticCurveTo", "bezierCurveTo", "arc", "ellipse", "rect"].includes(k)) pfad.push([k, ...p]);
      if (k === "fill") formen.push({ farbe: o.fillStyle, pfad: pfad.slice() });
      if (k === "fillRect") formen.push({ farbe: o.fillStyle, pfad: [["rect", ...p]] });
    };
  } });
  return { c, formen };
}

test("Zähne: jede Hand erreicht ihr Ziel, ohne quer über den Körper zu greifen", () => {
  for (const [takte, name] of [[G.ZAHN_TAKTE, "Echtzeit"], [G.ZAHN_PROBE, "Probe"]]) {
    for (const ph of Object.keys(takte)) {
      const lx = G.zahnStandX(ph, X);
      // Beim Griff in den Schrank steht sie auf den Zehenspitzen: die Schultern liegen 3 Einheiten höher.
      const hub = ["zNehmen", "zTube", "zPaste", "zTubeZurueck", "zMundNehmen", "zMundZurueck", "zZurueck"].includes(ph) ? 3 : 0;
      for (let t = 0; t <= takte[ph]; t += takte[ph] / 120) {
        const z = G.zahnbild(ph, t, X, F, takte[ph]);
        const nah = [lx + 3.4 * SKALA, F - 34 * SKALA - hub], fern = [lx - 3.4 * SKALA, F - 34 * SKALA - hub];
        const zielNah = z.buersteNah ? z.r : z.l, zielFern = z.buersteNah ? z.l : z.r;
        // Die Bürste bleibt in einer Hand: beim Griff in den Becher streckt sich der Arm auf den Zehenspitzen (kleine Toleranz).
        const tol = hub ? 4 : .6;
        assert.ok(Math.hypot(zielNah[0] - nah[0], zielNah[1] - nah[1]) <= ARM + tol, `${name} ${ph}: vordere Hand erreicht ihr Ziel`);
        assert.ok(Math.hypot(zielFern[0] - fern[0], zielFern[1] - fern[1]) <= ARM + tol, `${name} ${ph}: hintere Hand erreicht ihr Ziel`);
        if (!hub) assert.ok(zielNah[0] >= fern[0], `${name} ${ph}: die vordere Hand greift nie über die andere Schulter hinaus`);
        if (z.frontal) assert.ok(zielFern[0] <= nah[0], `${name} ${ph}: frontal kreuzt die hintere Hand nicht vor dem Körper`);
        if (amBecken.includes(ph)) assert.ok(z.buersteNah, `${name} ${ph}: am Becken ist die Bürste in der vorderen Hand`);
        assert.equal(z.frontal, ph === "zPutzen" && !z.ruecken, "Nur zum Zähneputzen schaut sie in die Kamera");
        if (ph !== "zPutzen") assert.equal(z.ruecken, true, `${name} ${ph}: abgewandt am Spiegelschrank bzw. Wasserhahn`);
      }
    }
  }
  const voll = G.zahnbild("zWaschen", 3.2, X, F, G.ZAHN_TAKTE.zWaschen);
  assert.ok(voll.r[0] > STAND.becken + 8, "Auswaschen mit der Hand auf der Beckenseite unter dem Strahl");
});

test("Rechter Ellbogen bleibt außen; linker Ellbogen greift nicht quer durch den Körper", () => {
  for (const ph of ["zNehmen", "zTube", "zPaste", "zTubeZurueck", "zHahnAuf", "zMundSpuelen", "zMundZurueck", "zZurueck"]) {
    const d = G.ZAHN_TAKTE[ph];
    for (const p of [0, .25, .5, .75, 1]) {
      const z = G.zahnbild(ph, p * d, X, F, d);
      const lx = G.zahnStandX(ph, X);
      const hub = ["zNehmen", "zTube", "zPaste", "zTubeZurueck", "zMundZurueck", "zZurueck"].includes(ph) ? 1 : 0;
      const r = G.luniRigBauen(lx, F, { state: "idle", face: 1, scale: SKALA, handKontakt: true,
        backReach: z.ruecken, handTarget: z.l, handTarget2: z.r, handElbow: z.ellbogenFrei, handElbow2: z.ellbogen, zehen: hub, bedLean: z.neigung });
      assert.ok(r.armNear.elbow[0] > 3, `${ph} ${p}: rechter Ellbogen zeigt nach außen (${r.armNear.elbow[0].toFixed(2)})`);
      if (ph === "zTube" && p === .5) assert.ok(r.armFar.elbow[0] < 0, "linker Ellbogen bleibt auf seiner Seite beim Greifen der Tube");
    }
  }
});

test("Gesicht bleibt vor den Haaren und Kontaktlinsen sind hellviolett", () => {
  const vorn = zeichenAufnahme();
  G.drawLuni(vorn.c, 636, 324, { state: "idle", face: 1, expr: "neutral", t: 2.3, scale: SKALA,
    zahnfrontal: true, mundSchaum: 0, glasses: false, iris: G.LINSEN_VIOLETT, shadow: false });
  const haar = vorn.formen.map((f, i) => f.farbe === G.LUNI_COLORS.hair ? i : -1).filter(i => i >= 0);
  const auge = vorn.formen.findIndex(f => f.farbe === "#faf6ec");
  assert.ok(auge >= 0 && haar.length > 0 && haar.at(-1) < auge, "Haare liegen vor dem Zeichnen der Augen, nicht darüber");
  assert.ok(vorn.formen.some((f, i) => i > haar.at(-1) && i < auge && f.farbe === G.LUNI_COLORS.skin && f.pfad.some(p => p[0] === "ellipse" && p[3] === 7.3 && p[4] === 6.1)), "die freie Gesichtsebene liegt nach den Haaren und vor den Augen");
  const seiten = vorn.formen.filter(f => f.farbe === G.LUNI_COLORS.hair && f.pfad.some(p => p[0] === "moveTo" && Math.abs(p[1]) === 8.6 && p[2] === -4.4));
  assert.equal(seiten.length, 2, "beide Seitensträhnen bleiben vorhanden");
  for (const s of seiten) assert.ok(s.pfad.some(p => p[0] === "quadraticCurveTo" && Math.abs(p[3]) >= 7.4 && p[4] === -3.4), "die innere Haarsträhne bleibt außerhalb des Gesichts");
  assert.ok(vorn.formen.some(f => f.farbe === G.LINSEN_VIOLETT), "die Iris zeigt das hellere Violett");
  const hinten = zeichenAufnahme();
  G.drawLuni(hinten.c, 636, 324, { state: "idle", face: 1, back: true, expr: "neutral", t: 2.3, scale: SKALA, shadow: false });
  assert.equal(hinten.formen.some(f => f.farbe === "#faf6ec"), false, "in der Rückenansicht scheint kein Gesicht durch die Haare");
  const linse = zeichenAufnahme(); G.zeichneLinse(linse.c, 0, 0);
  assert.ok(linse.formen.some(f => f.farbe === "rgba(185,138,240,.92)"), "die Linse selbst ist heller violett");
});

test("Zwischendurch beim Zähneputzen: zum Wasserhahn drehen, Mund ausspülen und weiterputzen; am Spiegelschrank immer Rücken", () => {
  for (const [d, name] of [[G.ZAHN_TAKTE.zPutzen, "Echtzeit"], [G.ZAHN_PROBE.zPutzen, "Probe"]]) {
    let kameraPutz = false, hahnGedreht = false, wasserOffen = false, handGeschopft = false, ausgespuckt = false, weiterKamera = false;
    for (let t = 0; t <= d; t += 0.03) {
      const z = G.zahnbild("zPutzen", t, X, F, d);
      if (z.putzt && z.frontal && !z.ruecken) {
        kameraPutz = true;
        if (ausgespuckt && z.fluss === 0) weiterKamera = true;
      }
      if (z.ruecken && !z.frontal) {
        hahnGedreht = true;
        if (z.fluss > 0.8) wasserOffen = true;
        if (z.handWasser > 0.5) handGeschopft = true;
        if (z.tropfen !== null) ausgespuckt = true;
      }
    }
    assert.ok(kameraPutz, `${name}: beim Zähneputzen schaut sie in die Kamera`);
    assert.ok(hahnGedreht, `${name}: zwischendurch dreht sie sich zum Wasserhahn`);
    assert.ok(wasserOffen, `${name}: dreht zwischendurch den Wasserhahn auf`);
    assert.ok(handGeschopft, `${name}: schöpft zwischendurch Wasser zum Mundausspülen`);
    assert.ok(ausgespuckt, `${name}: spuckt das Spülwasser ins Becken`);
    assert.ok(weiterKamera, `${name}: dreht den Hahn wieder zu und putzt mit Blick in die Kamera weiter`);
  }
});

test("Zähne putzen: links und rechts, kreisen, hinten, zwischendurch ausspucken und weiter", () => {
  const d = G.ZAHN_TAKTE.zPutzen;
  const quer = [], spucken = [];
  let striche = 0, vorher = G.zahnbild("zPutzen", 0, X, F, d), spuckTon = 0, gelehnt = 0, tropfen = 0;
  for (let t = .02; t < d; t += .02) {
    const z = G.zahnbild("zPutzen", t, X, F, d);
    if (z.putzt && z.strich !== vorher.strich) striche++;
    if (z.spuckt !== vorher.spuckt) spuckTon++;
    if (z.neigung > .5) gelehnt += .02;
    if (z.tropfen !== null) tropfen++;
    if (t > 1.2 && t < 8.6) quer.push(z.r);
    vorher = z;
  }
  const xs = quer.map((p) => p[0]), ys = quer.map((p) => p[1]);
  assert.ok(Math.max(...xs) - Math.min(...xs) > 4 * (Math.max(...ys) - Math.min(...ys)), "die Hand bewegt sich links-rechts, nicht hoch-runter");
  assert.ok(striche > 150, "durchgehendes Putzgeräusch im Takt der Striche");
  assert.ok(spuckTon >= 2, "zwischendurch ausspucken, auch in einem langen Putzgang mehrmals");
  assert.ok(gelehnt > 3 && tropfen > 50, "beim Zwischenspucken beugt sie sich über das Becken, es tropft");
  const kurz = G.ZAHN_PROBE.zPutzen; let kurzSpucken = 0, alt = G.zahnbild("zPutzen", 0, X, F, kurz);
  for (let t = .02; t < kurz; t += .02) { const z = G.zahnbild("zPutzen", t, X, F, kurz); if (z.spuckt !== alt.spuckt) kurzSpucken++; alt = z; }
  assert.equal(kurzSpucken, 1, "auch in der kurzen Probe einmal zwischendurch");
  // Kreisen: die Hand umrundet einen Punkt
  const kreis = [...Array(60).keys()].map((i) => G.zahnbild("zPutzen", 9.8 + i * .06, X, F, d).r);
  const bx = kreis.map((p) => p[0]), by = kreis.map((p) => p[1]);
  assert.ok(Math.max(...by) - Math.min(...by) > 1.1 && Math.max(...bx) - Math.min(...bx) > 1.5, "beim Kreisen bewegt sich die Hand rund");
});

test("Duschen: von oben nach unten, alle Bewegungen, Wasser aus zum Einseifen", () => {
  const w = G.ABEND_RICHTWERTE, takte = G.abendTakte(w), gesehen = new Set();
  for (const ph of ["nasswerden", "washHair", "washBody", "rinse"]) {
    let vorher = null, folge = 0;
    for (let t = 0; t < takte[ph]; t += .1) {
      const b = G.duschBild(ph, t, takte[ph]);
      gesehen.add(b.tat);
      // Einseifen nur bei abgedrehtem Wasser, Abspülen nur bei laufendem
      if (["haare", "haareHinten", "haareSeiten", "koerper", "armLinks", "armRechts", "armLinksHoch", "armRechtsHoch", "knieNah", "knieFern", "greifen", "auftragen", "abstellen"].includes(b.tat))
        assert.equal(b.wasser, false, `${ph}/${b.tat}: Wasser aus zum Einseifen`);
      if (["kopfAbspuelen", "abspuelen", "armeHoch"].includes(b.tat))
        assert.equal(b.wasser, true, `${ph}/${b.tat}: Wasser an zum Abspülen`);
      if (b.tat === "auftragen") assert.ok(b.flascheInHand && b.flasche, "Flasche in der Hand beim Auftragen");
      if (b.tat !== vorher) { folge = 0; vorher = b.tat; }
    }
  }
  assert.deepEqual([...gesehen].sort(), Object.keys(G.DUSCH_CODES).sort(), "alle Bewegungen kommen vor");
  // Haare zuerst mit Shampoo, dann der Körper mit Duschgel
  assert.equal(G.duschBild("washHair", 3, takte.washHair).flasche, "shampoo");
  assert.equal(G.duschBild("washBody", 3, takte.washBody).flasche, "gel");
  // Kurze Probe: ein Durchgang, trotzdem jede wichtige Bewegung
  const kurz = new Set();
  for (const ph of ["nasswerden", "washHair", "washBody", "rinse"]) {
    const d = G.duschProbeDauer(ph);
    assert.ok(d > 4 && d < 30, `${ph}: Probe dauert ${d} s`);
    for (let t = 0; t < d; t += .05) kurz.add(G.duschBild(ph, t, d).tat);
  }
  for (const tat of ["haare", "nacken", "gesicht", "streifen", "armLinks", "armRechts", "koerper", "knieNah", "knieFern", "abspuelen", "greifen", "auftragen", "abstellen", "hahn", "kopfAbspuelen", "armeHoch", "beine"])
    assert.ok(kurz.has(tat), `auch in der kurzen Probe: ${tat}`);
});

test("Duschen: nie dieselbe Bewegung zweimal hintereinander, je Baustein höchstens vier Striche", () => {
  const takte = G.abendTakte(G.abendWerte(() => 1));
  for (const ph of ["nasswerden", "washHair", "washBody", "rinse"]) {
    const bloecke = [];
    for (let t = 0; t < takte[ph]; t += .05) {
      const tat = G.duschBild(ph, t, takte[ph]).tat;
      if (bloecke.at(-1)?.tat === tat) bloecke.at(-1).dauer += .05; else bloecke.push({ tat, dauer: .05 });
    }
    // Ein Block = ein Baustein (sonst wären zwei gleiche direkt hintereinander)
    for (const b of bloecke) assert.ok(b.dauer < 6, `${ph}/${b.tat}: ${b.dauer.toFixed(1)} s am Stück – zu oft wiederholt`);
  }
});

test("Duschen: jede Bewegung hat eine eigene Haltung und geht weich in die nächste über", () => {
  const haende = new Set();
  for (const code of Object.values(G.DUSCH_CODES)) {
    const r = G.luniRigBauen(0, 0, { state: "wash", phase: code + .3, t: 1.3 });
    haende.add([...r.armNear.hand, ...r.armFar.hand, ...r.legNear.hand].map((v) => v.toFixed(1)).join());
    // Kopf bleibt in der Dusche: kein Schritt weiter als bis zur Ablage bzw. zurück
    assert.ok(r.rootX >= -8 && r.rootX <= 10, `Code ${code}: Schritt ${r.rootX}`);
    assert.ok((r.bend ?? 0) <= .52, `Code ${code}: nicht zu weit vorgebeugt`);
  }
  // Greifen und Zurückstellen sind derselbe Weg (einmal mit, einmal ohne Flasche)
  assert.ok(haende.size >= Object.keys(G.DUSCH_CODES).length - 1, `${haende.size} verschiedene Haltungen`);
  const d = G.abendTakte(G.ABEND_RICHTWERTE).washBody;
  let vorher = null;
  for (let t = 0; t < d; t += 1 / 60) {
    const bild = G.duschBild("washBody", t, d);
    const r = G.luniRigBauen(0, 0, { state: "wash", phase: bild.code, t, blendPhase: bild.von ?? undefined, blendK: bild.von === null ? undefined : bild.k });
    const h = r.armNear.hand;
    if (vorher) assert.ok(Math.hypot(h[0] - vorher[0], h[1] - vorher[1]) < 1.6, "kein Sprung beim Wechsel der Bewegung");
    vorher = h;
  }
});

test("Duschgeräusch: genau eine Quelle, hörbar während das Wasser läuft, sauber beendet", () => {
  let gestartet = 0, gestoppt = 0, getrennt = 0, ziel = 0;
  const leitung = () => ({ connect() {}, disconnect() { getrennt++; } });
  const ctx = { currentTime: 0, sampleRate: 8000, createBuffer: (_, len) => ({ getChannelData: () => new Float32Array(len) }),
    createBufferSource: () => ({ ...leitung(), start() { gestartet++; }, stop() { gestoppt++; } }),
    createBiquadFilter: () => ({ ...leitung(), frequency: {}, Q: {} }),
    createGain: () => ({ ...leitung(), gain: { value: 0, setTargetAtTime(v) { ziel = v; } } }) };
  const klang = new G.DuschKlang(), audio = { ctx, master: leitung() };
  klang.fluss(1, audio); klang.fluss(1, audio);
  assert.equal(gestartet, 1); assert.ok(ziel > .05, "deutlich hörbar");
  klang.fluss(0, audio); assert.equal(gestoppt, 1);
  klang.fluss(1, null); klang.stop(); assert.equal(gestoppt, 1, "ohne Ton kein zweiter Start");
});

const canvas = () => ({ width: 960, height: 600, parentElement: { clientWidth: 960, clientHeight: 600 }, style: {}, getContext: () => ({}) });
globalThis.document = { createElement: canvas, visibilityState: "visible" };
globalThis.window = { devicePixelRatio: 1 };
const haus = (welt) => new G.House(canvas(), { welt, clock: { year: 2026, month: 11, day: 22, hour: 11, min: 12 } });

test("Bett-Stein = kurze Probe, EZ-Bett-Stein = voller Echtzeitablauf", () => {
  for (const welt of ["normal", "weihnacht"]) {
    const probe = haus(welt); probe.command("stein_bett");
    assert.ok(probe.abendAktiv && probe.abendProbe, `${welt}: Bett-Stein startet die Probe`);
    assert.equal(probe.shDauer("washHair"), G.duschProbeDauer("washHair")); assert.equal(probe.shDauer("zPutzen"), G.ZAHN_PROBE.zPutzen);
    assert.equal(probe.bettTakte().umschlagen, 2.2);
    assert.equal(probe.abendMerken(), undefined, "eine Probe wird nicht als Abend gespeichert");
    const echt = haus(welt); echt.command("stein_ezbett");
    assert.ok(echt.abendAktiv && !echt.abendProbe, `${welt}: EZ-Bett-Stein startet in Echtzeit`);
    assert.equal(echt.shDauer("washHair"), echt.abendPlan.takte.washHair);
    assert.ok(echt.shDauer("zPutzen") >= 60 && echt.shDauer("bBrush") >= 52 && echt.shDauer("bBrush") <= 72);
    assert.ok(echt.abendMerken(), "ein Echtzeitabend wird gespeichert und nach dem Laden fortgesetzt");
  }
  const grusel = haus("gruesel"); grusel.command("stein_ezbett"); assert.ok(!grusel.abendAktiv, "nicht im Gruselhaus");
});

test("Haare bürsten in Echtzeit 60–80 s, einschließlich Zurücklegen und Schließen", () => {
  assert.deepEqual([...G.ABEND_SPANNEN.haare], [60, 80, 80]);
  for (const w of [G.abendWerte(() => 0), G.abendWerte(() => 1)]) {
    const t = G.abendTakte(w);
    assert.equal(t.bTake + t.bBend + t.bBrush + t.bUp + t.bPut + t.kClose, w.haare);
  }
});

test("Spiegelschrank-Griffe im Bad: immer Rücken zum Spieler, Kamera-Blick ausschließlich beim Zähneputzen", () => {
  const h = haus("normal");
  h.command("stein_zaehne");
  const schrankSchritte = ["spiegelAuf", "linsenDoseNehmen", "linsenOeffnen", "linsenTropfen", "linsenDoseZurueck",
    "kaemmenNehmen", "spiegelZuMitBuerste", "kaemmenSchrankAuf", "kaemmenZurueck", "spiegelZu"];
  const gesehenBack = new Set();
  for (let i = 0; i < 20000 && h.kAblauf; i++) {
    h.update(0.05);
    const w = h.kAblauf?.schritte[h.kAblauf.i]?.was ?? "";
    if (schrankSchritte.includes(w) && h.kAblauf?.gestartet && h.kPose) {
      assert.equal(h.kPose.back, true, `${w}: Rücken zum Spieler am Spiegelschrank`);
      gesehenBack.add(w);
    }
    if (h.zahnMorgen && h.kAblauf?.gestartet) {
      const ph = h.zahnMorgen.ph;
      assert.ok(Math.abs(h.lx - G.zahnStandX(ph, X)) < .8, `${ph}: Luni steht wirklich am passenden Griff (${h.lx})`);
    }
    if (h.kPose?.frontal) assert.fail(`Unerwarteter Kamera-Blick in Schritt ${w}`);
  }
  for (const s of schrankSchritte) assert.ok(gesehenBack.has(s), `Spiegelschrank-Schritt ${s} wurde geprüft`);
  assert.equal(h.linsenIn, true, "Lila Kontaktlinsen sind eingesetzt");
});

console.log(`\n${n} Bad-Tests bestanden.`);
