// Startseite: vereinbarte Texte, ruhige Anordnung und unveraenderte Hausvorschau.
import assert from "node:assert/strict";
import { build } from "esbuild";
import { readFileSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const datei = path.resolve(".test-startseite-bundle.mjs");
const quell = readFileSync("src/components/StartScreen.tsx", "utf8");
const bundle = await build({
  stdin: {
    contents: [
      'import React from "react";',
      'import { renderToStaticMarkup } from "react-dom/server";',
      'import StartScreen from "@/components/StartScreen";',
      'export const html = renderToStaticMarkup(React.createElement(StartScreen));',
    ].join("\n"),
    resolveDir: process.cwd(),
    loader: "tsx",
  },
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
  packages: "external",
  alias: { "@": path.resolve("src") },
});

writeFileSync(datei, bundle.outputFiles[0].text);
let n = 0;
const test = async (name, run) => { await run(); n++; console.log(`OK  ${name}`); };

try {
  const { html } = await import(`${pathToFileURL(datei).href}?${Date.now()}`);

  test("Systemzeile, Kalenderdatum und Startbildschirm-Unterzeile fehlen", () => {
    for (const text of ["SYSTEM START", "STARTBILDSCHIRM", "uhr.datum"]) {
      assert.ok(!quell.includes(text), `${text} entfernt`);
    }
    assert.ok(!html.includes("SYSTEM START") && !html.includes("STARTBILDSCHIRM"));
    assert.ok(!/Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag/.test(html));
    assert.match(html, /Berlin/);
  });

  test("Titel DAS ADVENTSHAUS und LITTLE / COMPUTER / LUNI bleiben erhalten", () => {
    assert.match(html, /DAS ADVENTSHAUS/);
    const titel = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? "";
    assert.match(titel.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(), /^LITTLE COMPUTER LUNI$/);
    assert.equal((titel.match(/<br\s*\/?\s*>/g) ?? []).length, 2, "drei Titelzeilen");
  });

  test("Vorhandene Texte, Bedienung und Hausknopf bleiben erhalten", () => {
    for (const text of [
      "Luni wohnt in einem Haus mit vier Etagen",
      "Keine Punkte, kein Zeitlimit, kein Verlieren.",
      "Luni führt ihren Tag selbst:",
      "Mauszeiger / Finger",
      "ADVENTSHAUS · ARBEIT",
      "VERSCHENK-VERSION",
      "Vier Etagen",
      "Echte Uhrzeit",
      "Kein Punktestand",
    ]) assert.ok(html.includes(text), text);
    assert.match(html, /href="#adventshaus"/);
    assert.match(html, /href="#geschenk"/);
    assert.ok(!/BETAVERSION|UNFERTIGE VERSION|gespeicherter Stand wird geladen/.test(html));
    assert.ok(!/speichereAdvent|saveJson|localStorage/.test(quell), "kein Speicherzugriff");
  });

  test("Informationen nutzen zwei Spalten, Tastatur und Erklaerung sind ausgerichtet", () => {
    assert.ok(!quell.includes("md:grid-cols-3"), "keine leere dritte Spalte");
    assert.ok(quell.includes("md:grid-cols-[0.85fr_1.15fr]"));
    assert.ok(quell.includes("grid-cols-[7.25rem_minmax(0,1fr)]"));
    assert.ok(!quell.includes("bg-white/[0.035]"), "Stichworte ohne zusaetzliche Kaesten");
  });

  test("Steuerung: vier Symbolzeilen, Enter-Zeile und Hinweis entfernt", () => {
    const steuerung = html.match(/<section\b[^>]*aria-labelledby="start-steuerung"[\s\S]*?<\/section>/)?.[0] ?? "";
    assert.ok(steuerung.includes("STEUERUNG"));
    assert.equal((steuerung.match(/<dt>/g) ?? []).length, 4);
    assert.equal((steuerung.match(/<dd\b/g) ?? []).length, 4);
    // Mauszeiger, Finger und Pfeile links, Lautsprecher rechts; Esc und M sind Tasten.
    assert.equal((steuerung.match(/<svg\b/g) ?? []).length, 4);
    assert.equal((steuerung.match(/<kbd\b/g) ?? []).length, 2);
    for (const text of ["Objekt berühren", "Ziele wechseln", "Zurück oder schließen", "Ton an / aus"]) {
      assert.ok(steuerung.includes(text), text);
    }
    for (const text of ["Auswahl bestätigen", "Enter", "Leertaste", "Gilt auch im Fernsehen", "Teleflauschi", "Benannte Stationen durchschalten."]) {
      assert.ok(!steuerung.includes(text), `${text} entfernt`);
    }
  });

  test("Esc und Ton bilden einen eigenen Block rechts neben der Bewegung", () => {
    const steuerung = html.match(/<section\b[^>]*aria-labelledby="start-steuerung"[\s\S]*?<\/section>/)?.[0] ?? "";
    const bloecke = steuerung.match(/<dl\b[^>]*>[\s\S]*?<\/dl>/g) ?? [];
    assert.equal(bloecke.length, 2, "zwei Gruppen unter einer Überschrift");
    assert.ok(bloecke[0].includes("Objekt berühren") && bloecke[0].includes("Ziele wechseln"));
    assert.ok(bloecke[1].includes("Zurück oder schließen") && bloecke[1].includes("Ton an / aus"));
    assert.ok(bloecke[1].includes("sm:border-l"), "rechte Gruppe ist abgesetzt");
    assert.ok(steuerung.includes("sm:flex-row") && steuerung.includes("sm:gap-5"));
    assert.ok(steuerung.indexOf("Ziele wechseln") < steuerung.indexOf("Zurück oder schließen"));
  });

  test("Überschrift sitzt ueber dem Trennstrich, Esc-Rahmen bduendig mit der M-Taste", () => {
    const ueberschrift = html.match(/<h2\b[^>]*id="start-steuerung"[^>]*>/)?.[0] ?? "";
    // Breit: Der Trennstrich links neben Esc und M liegt bei 50 % + halbem Zwischenraum (0.625rem).
    // Die Überschrift passt sich ihrer Wortbreite an (w-fit) und wird um 50 % nach links verschoben: ihre Mitte liegt exakt auf dem Strich.
    assert.ok(ueberschrift.includes("sm:ml-[calc(50%+0.625rem)]"), "Anker auf dem Trennstrich (50 % + 0.625rem)");
    assert.ok(ueberschrift.includes("sm:w-fit"), "Wortbreite als Bezugspunkt");
    assert.ok(ueberschrift.includes("sm:-translate-x-1/2"), "genau auf dem Trennstrich zentriert");
    // Jede Zeile: Symbolrahmen (justify-…) und Beschreibungstext stehen in derselben Zeile.
    const zeilen = [...html.matchAll(/<span aria-hidden="true" class="flex h-7 items-center gap-1\.5 text-teal ([^"]*)"><[\s\S]*?<\/span><\/dt>\s*<dd[^>]*>([^<]*)<\/dd>/g)];
    assert.equal(zeilen.length, 4);
    const ausrichtung = Object.fromEntries(zeilen.map((m) => [m[2], m[1]]));
    assert.equal(ausrichtung["Zurück oder schließen"], "justify-start", "Esc-Rahmen beginnt links");
    assert.equal(ausrichtung["Ton an / aus"], "justify-start", "M-Taste beginnt am gleichen linken Rand");
    assert.equal(ausrichtung["Objekt berühren"], "justify-center");
    assert.equal(ausrichtung["Ziele wechseln"], "justify-center");
  });

  test("Textblock und DAS SPIEL fluchten links mit LITTLE COMPUTER LUNI", () => {
    // Kopf: px-0.5 + LCL-Kästchen h-8/w-8 + gap-2.5 = 2.75rem; Rahmen bezel p-1.5 / sm:p-3.
    assert.ok(quell.includes('className="flex items-center gap-2.5"'));
    assert.ok(quell.includes("grid h-8 w-8"));
    const text = quell.match(/order-1 flex flex-col justify-center [^"]*/)?.[0] ?? "";
    const spiel = quell.match(/aria-labelledby="start-spiel" className="[^"]*/)?.[0] ?? "";
    for (const k of [text, spiel]) {
      assert.ok(k.includes("pl-[2.375rem]") && k.includes("sm:pl-8"), k);
      assert.ok(!/\b(lg:)?p-\d/.test(k.replace(/p[xytrbl]-/g, "")), "kein Rundum-Abstand überschreibt die Kante");
    }
  });

  test("DAS ADVENTSHAUS fluchtet optisch mit dem Titel, der übrige Block bleibt unverändert", () => {
    // Gemessene Schriftdaten: Silkscreen L/C/D 0.125 em, Space Grotesk 500 D 0.047 em (x 10 px = 0.47 px).
    const titel = quell.match(/<h1\b[^>]*className="[^"]*text-\[(clamp\([^\]]+\))\][^"]*"/)?.[1] ?? "";
    assert.ok(titel.includes("clamp(2rem,5.2vw,3.5rem)"), "Titelgröße gelesen");
    const zeile = quell.match(/<p\s+className="text-\[10px\] font-medium tracking-\[0\.3em\] text-amber-glow\/90"\s+style=\{\{ marginLeft: "([^"]+)" \}\}\s*>\s*DAS ADVENTSHAUS/)?.[1] ?? "";
    assert.equal(zeile, "calc(clamp(2rem, 5.2vw, 3.5rem) * 0.125 - 0.47px)", "Versatz = 0.125 em Titelrand minus 0.47 px Eigenrand");
    assert.equal(titel.replace(/\s/g, ""), zeile.match(/clamp\([^)]+\)/)[0].replace(/\s/g, ""), "gleiche Größenformel wie die Titelzeilen");
    assert.match(html, /<p[^>]*style="margin-left:calc\(clamp\(2rem, 5\.2vw, 3\.5rem\) \* 0\.125 - 0\.47px\)"[^>]*>DAS ADVENTSHAUS<\/p>/);
    // Unverändert: Kante des Blocks, Titel, Fließtext, Stichworte und Knopf.
    assert.ok(quell.includes('className="order-1 flex flex-col justify-center py-5 pr-5 pl-[2.375rem] sm:py-7 sm:pr-7 sm:pl-8 lg:py-9 lg:pr-9"'));
    assert.ok(quell.includes('className="mt-3 font-display text-[clamp(2rem,5.2vw,3.5rem)] leading-[1.02] tracking-[-0.02em] text-mint-50 text-shadow-hard"'));
    assert.ok(quell.includes('className="mt-5 max-w-[43ch] text-[13px] leading-[1.75] text-mint-200 sm:text-sm"'));
    assert.ok(quell.includes('className="mt-7 flex flex-wrap items-center gap-3"'));
  });

  test("Symbol-Steuerung bleibt fuer Vorleseprogramme eindeutig beschriftet", () => {
    const steuerung = html.match(/<section\b[^>]*aria-labelledby="start-steuerung"[\s\S]*?<\/section>/)?.[0] ?? "";
    const namen = [...steuerung.matchAll(/<span class="sr-only">([^<]+)<\/span>/g)].map((m) => m[1]);
    assert.deepEqual(namen, ["Mauszeiger / Finger", "Pfeiltasten", "Esc", "M"]);
    const symbole = steuerung.match(/<svg\b[^>]*>/g) ?? [];
    for (const symbol of symbole) assert.ok(symbol.includes('aria-hidden="true"'));
    for (const taste of ["Esc", "M"]) assert.match(steuerung, new RegExp(`<kbd\\b[^>]*>[\\s\\S]*?${taste}[\\s\\S]*?<\\/kbd>`));
  });

  test("Originalrahmen und genau eine textfreie Hausvorschau bleiben erhalten", () => {
    assert.equal((html.match(/<canvas\b/g) ?? []).length, 1);
    assert.ok(quell.includes("<StartScene />"));
    assert.ok(quell.includes('className="bezel rounded-[18px] p-1.5 sm:rounded-[22px] sm:p-3"'));
    assert.ok(quell.includes('className="screen-glass relative overflow-hidden rounded-[10px] bg-[#04121a] sm:rounded-[13px]"'));
    assert.ok(!quell.includes("LIVE"));
  });

  await test("Download-Link: nur mit gefuelltem Patch sichtbar, im Download/Main nicht", async () => {
    const leerBundle = await build({
      stdin: {
        contents: [
          'import React from "react";',
          'import { renderToStaticMarkup } from "react-dom/server";',
          'import StartScreen from "@/components/StartScreen";',
          'export const html = renderToStaticMarkup(React.createElement(StartScreen));',
        ].join("\n"),
        resolveDir: process.cwd(),
        loader: "tsx",
      },
      bundle: true,
      write: false,
      format: "esm",
      platform: "node",
      packages: "external",
      plugins: [{
        name: "patch-leer-und-voll",
        setup(b) {
          b.onResolve({ filter: /@\/game\/patch$/ }, () => ({ path: "patch-mock", namespace: "mock" }));
          b.onLoad({ filter: /.*/, namespace: "mock" }, () => ({
            contents: `
              export const PATCH_ZIP = "LCL-Probe-01.zip";
              export const PATCH_TXT = "LCL-Probe-01.txt";
              export const PATCH_HTML = "Adventshaus-Datum.html";
              export const PATCH_HTML_INHALT = "";
              export const PATCH_DATEIEN = [{ name: "aktuell.patch", inhalt: "" }, { name: "aktuell.json", inhalt: "" }];
            `,
            loader: "ts",
          }));
        },
      }],
      alias: { "@": path.resolve("src") },
    });
    const leerDatei = path.resolve(".test-startseite-leer.mjs");
    const vollBundle = await build({
      stdin: {
        contents: [
          'import React from "react";',
          'import { renderToStaticMarkup } from "react-dom/server";',
          'import StartScreen from "@/components/StartScreen";',
          'export const html = renderToStaticMarkup(React.createElement(StartScreen));',
        ].join("\n"),
        resolveDir: process.cwd(),
        loader: "tsx",
      },
      bundle: true,
      write: false,
      format: "esm",
      platform: "node",
      packages: "external",
      plugins: [{
        name: "patch-voll",
        setup(b) {
          b.onResolve({ filter: /@\/game\/patch$/ }, () => ({ path: "patch-mock", namespace: "mock" }));
          b.onLoad({ filter: /.*/, namespace: "mock" }, () => ({
            contents: `
              export const PATCH_ZIP = "LCL-Probe-01.zip";
              export const PATCH_TXT = "LCL-Probe-01.txt";
              export const PATCH_HTML = "Adventshaus-Datum.html";
              export const PATCH_HTML_INHALT = "";
              export const PATCH_DATEIEN = [{ name: "aktuell.patch", inhalt: "diff --git a/x b/x\\n" }, { name: "aktuell.json", inhalt: "{}" }];
            `,
            loader: "ts",
          }));
        },
      }],
      alias: { "@": path.resolve("src") },
    });
    const vollDatei = path.resolve(".test-startseite-voll.mjs");
    try {
      writeFileSync(leerDatei, leerBundle.outputFiles[0].text);
      writeFileSync(vollDatei, vollBundle.outputFiles[0].text);
      const { html: htmlLeer } = await import(`${pathToFileURL(leerDatei).href}?${Date.now()}`);
      const { html: htmlVoll } = await import(`${pathToFileURL(vollDatei).href}?${Date.now()}`);
      assert.ok(!htmlLeer.includes("download="), "ohne Patch-Inhalt (Geschenk/Download) kein Download-Link");
      assert.ok(!htmlLeer.includes("LCL-Probe-01.zip"));
      assert.ok(!htmlLeer.includes("Adventshaus-Arbeitsansicht.html"));
      assert.ok(!htmlLeer.includes("Adventshaus.html"));
      assert.ok(!htmlLeer.includes("Adventshaus-Datum.html"));
      assert.ok(htmlVoll.includes('download="LCL-Probe-01.zip"'), "mit aktivem Patch erscheint der Patch-Download-Link");
      assert.ok(htmlVoll.includes('download="Adventshaus-Arbeitsansicht.html"'), "mit aktivem Patch erscheint die Arbeitsansicht-Datei");
      assert.ok(htmlVoll.includes('download="Adventshaus.html"'), "mit aktivem Patch erscheint der Geschenk-Download-Link");
      assert.ok(htmlVoll.includes('download="Adventshaus-Datum.html"'), "mit aktivem Patch erscheint der Echtzeit-Download-Link");
      assert.ok(htmlVoll.includes("LCL-Probe-01.zip"));
    } finally {
      try { unlinkSync(leerDatei); } catch { /* egal */ }
      try { unlinkSync(vollDatei); } catch { /* egal */ }
    }
  });

  console.log(`\n${n} Startseiten-Tests bestanden.`);
} finally {
  unlinkSync(datei);
}