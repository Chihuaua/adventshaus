// Prüfungen für den Tagesplan (Zeitfenster mit Aktionen und Ruhefenstern):
//   • Die Fenster decken 24 Stunden lückenlos und ohne Überschneidung ab.
//   • Aktionen und Ruhefenster wechseln sich ab; Ruhefenster sind mindestens eine Minute lang.
//   • Keine Rauchpause fällt in das Mittagessen, das Füttern oder den Auslass.
//   • Der Tagesplan ist für ein Datum fest (gleicher Tag, gleicher Plan).
//   • Datumsangaben werden geprüft; ungültige Eingaben werden abgelehnt.
import assert from "node:assert/strict";
import { build } from "esbuild";
import { writeFileSync, unlinkSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const bundle = await build({
  stdin: { contents: 'export * from "./src/game/tagesplan";', resolveDir: process.cwd(), loader: "ts" },
  bundle: true, write: false, format: "esm", platform: "node",
});
const datei = path.resolve(".test-tagesplan-bundle.mjs");
writeFileSync(datei, bundle.outputFiles[0].text);
const P = await import(`${pathToFileURL(datei).href}?${Date.now()}`);

let bestanden = 0;
const test = (name, fn) => { fn(); bestanden++; console.log(`  ok ${name}`); };

const TAGE = [
  { year: 2026, month: 12, day: 1 },
  { year: 2026, month: 12, day: 2 },
  { year: 2026, month: 12, day: 6 },
  { year: 2026, month: 11, day: 29 },
  { year: 2027, month: 1, day: 15 },
];

test("Der Tagesplan deckt 24 Stunden lückenlos ab", () => {
  for (const d of TAGE) {
    const p = P.tagesplan(d);
    assert.equal(p.fenster[0].von, 0, "beginnt um Mitternacht");
    assert.equal(p.fenster.at(-1).bis, 86400, "endet um 24:00");
    for (let i = 1; i < p.fenster.length; i++) {
      assert.equal(p.fenster[i].von, p.fenster[i - 1].bis, `lückenlos bei Fenster ${i} am ${d.day}.${d.month}.`);
    }
  }
});

test("Aktionen und Ruhefenster wechseln sich ab, Ruhe mindestens eine Minute", () => {
  for (const d of TAGE) {
    const p = P.tagesplan(d);
    for (const f of p.fenster) {
      assert.ok(f.bis > f.von, "Fenster hat positive Länge");
      if (f.typ === "ruhe") assert.ok(f.bis - f.von >= 60, `Ruhefenster ${f.titel} ist mindestens 1 Min.`);
    }
    for (let i = 1; i < p.fenster.length; i++) {
      assert.notEqual(p.fenster[i].typ === "ruhe" && p.fenster[i - 1].typ === "ruhe", true, "zwei Ruhefenster nie direkt hintereinander");
    }
  }
});

test("Chronologisch: Anfangszeiten steigen", () => {
  const p = P.tagesplan(TAGE[0]);
  for (let i = 1; i < p.fenster.length; i++) assert.ok(p.fenster[i].von > p.fenster[i - 1].von);
});

test("Keine Rauchpause während Essen, Füttern oder Auslass", () => {
  for (const d of TAGE) {
    const p = P.tagesplan(d);
    const essen = p.fenster.find((f) => f.titel === "Mittagessen vor dem Fernseher");
    const fuettern = p.fenster.find((f) => f.titel === "Hunde füttern");
    const auslass = p.fenster.find((f) => f.titel === "Hundeauslass und Rauchpause");
    assert.ok(essen && fuettern && auslass, "Termine vorhanden");
    for (const r of p.fenster.filter((f) => f.titel === "Rauchpause")) {
      for (const t of [essen, fuettern, auslass]) {
        const ueberlappt = r.von < t.bis && r.bis > t.von;
        assert.equal(ueberlappt, false, `Rauchpause ${r.von} liegt in ${t.titel}`);
      }
    }
  }
});

test("Essen zwischen 12 und 13 Uhr, Füttern um 17 Uhr, Auslass ab 18:30", () => {
  for (const d of TAGE) {
    const p = P.tagesplan(d);
    const essen = p.fenster.find((f) => f.titel === "Mittagessen vor dem Fernseher");
    assert.ok(essen.von >= 12 * 3600 && essen.von < 13 * 3600, "Essen im Fenster 12–13 Uhr");
    const fuettern = p.fenster.find((f) => f.titel === "Hunde füttern");
    assert.equal(fuettern.von, 17 * 3600, "Füttern um 17:00");
    const auslass = p.fenster.find((f) => f.titel === "Hundeauslass und Rauchpause");
    assert.ok(auslass.von >= 18 * 3600 + 30 * 60 && auslass.von < 18 * 3600 + 36 * 60, "Auslass zwischen 18:30 und 18:36");
  }
});

test("Abend: Bett um 21:15, danach Ruhe bis Mitternacht (Schlaf)", () => {
  const p = P.tagesplan(TAGE[0]);
  const bett = p.fenster.find((f) => f.titel.startsWith("Im Bett"));
  assert.equal(bett.von, 21 * 3600 + 15 * 60, "Bett beginnt um 21:15");
  const letztes = p.fenster.at(-1);
  assert.equal(letztes.typ, "ruhe");
  assert.equal(letztes.titel, "Schlaf");
});

test("Dienstag bekommt den Mülltag-Hinweis, am 6. Dezember den Nikolaus", () => {
  const dienstag = P.tagesplan({ year: 2026, month: 12, day: 1 });
  assert.ok(dienstag.hinweise.some((h) => h.startsWith("Dienstag")), "Dienstag-Hinweis");
  const nikolaus = P.tagesplan({ year: 2026, month: 12, day: 6 });
  assert.ok(nikolaus.hinweise.some((h) => h.startsWith("6. Dezember")), "Nikolaus-Hinweis");
  const montag = P.tagesplan({ year: 2026, month: 11, day: 30 });
  assert.equal(montag.hinweise.some((h) => h.startsWith("Dienstag")), false, "kein Dienstag-Hinweis am Montag");
});

test("Gleicher Tag liefert immer denselben Plan", () => {
  const a = P.tagesplanAlsText(TAGE[1]);
  const b = P.tagesplanAlsText(TAGE[1]);
  assert.equal(a, b);
});

test("Kopierbarer Text enthält Aktionen, Ruhe und Hinweise", () => {
  const text = P.tagesplanAlsText(TAGE[0]);
  assert.ok(text.startsWith("TAGESPLAN · "), "Kopfzeile");
  assert.ok(text.includes("AKTION"), "Aktionszeilen");
  assert.ok(text.includes("RUHE"), "Ruhezeilen");
  assert.ok(text.includes("HINWEISE"), "Hinweisabschnitt");
});

test("Datumsangaben: gültig akzeptiert, ungültig abgelehnt", () => {
  assert.deepEqual(P.datumAusText("2026-12-01"), { year: 2026, month: 12, day: 1 });
  assert.equal(P.datumAusText("2026-02-30"), null, "30. Februar gibt es nicht");
  assert.equal(P.datumAusText("01.12.2026"), null, "falsches Format");
  assert.equal(P.datumAlsIso({ year: 2026, month: 3, day: 9 }), "2026-03-09");
});

console.log(`\n${bestanden} Tagesplan-Tests bestanden.`);
try { unlinkSync(datei); } catch { /* egal */ }
