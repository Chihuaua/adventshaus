#!/usr/bin/env node
// ============================================================
//  Adventshaus · UFO-/Schlitten-Inhalt erzeugen
//
//  Schreibt src/game/patch.ts sowie aktuell.patch.txt (ungetrackt):
//    aktuell.patch  – vollständiger Patch gegen origin/main
//                     (erste Zeile beginnt mit "diff --git")
//    aktuell.json   – {"datei":"aktuell.patch","sha256":"…","titel":"…","basis":"…"}
//                     sha256 = erste 16 Hex-Zeichen von SHA-256(aktuell.patch)
//                     basis  = 7-stelliger Kurz-Hash von origin/main
// ============================================================
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { writeFileSync, readFileSync, existsSync, cpSync, mkdtempSync, symlinkSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const ziel = path.resolve("src/game/patch.ts");
const txtZiel = path.resolve("aktuell.patch.txt");
const original = existsSync(ziel) ? readFileSync(ziel, "utf8") : null;

function git(...args) {
  return execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }).trim();
}

/** SHA-256 als Kleinbuchstaben-Hex (64 Zeichen). */
function sha256Voll(text) {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

/** Kurzname und laufende Nummer aus dem letzten Stand lesen. */
function letzterStand(text) {
  if (!text) return { kurz: null, nummer: null };
  const k = text.match(/export const PATCH_KURZ = "([^"]*)"/);
  const n = text.match(/export const PATCH_NUMMER = (\d+)/);
  return { kurz: k ? k[1] : null, nummer: n ? Number(n[1]) : null };
}

const vorher = letzterStand(original);
const kurz = (process.argv[2] || vorher.kurz || "fix")
  .replace(/[^A-Za-z0-9-]/g, "-")
  .replace(/-+/g, "-")
  .replace(/^-|-$/g, "") || "fix";
const naechsteNummer = vorher.nummer === null ? 22 : vorher.nummer + 1;

function kopf(nummer, name) {
  return [
    "/* =======================================================================",
    "   Patch-Dateien der aktuellen Sitzung (Inhalt der UFO-/Schlitten-Station)",
    "",
    "   Dieses Modul wird von tools/ufo-bauen.mjs erzeugt. Das Menü oben rechts",
    `   bietet ${name}, die TXT-Datei, die fertige Verschenk-Datei (HTML) und die Code-Vorschau an.`,
    "   ======================================================================= */",
    "",
    "export interface PatchDatei {",
    "  name: string;",
    "  /** Klartext der Datei im Archiv. */",
    "  inhalt: string;",
    "}",
    "",
    `export const PATCH_KURZ = ${JSON.stringify(kurz)};`,
    `export const PATCH_NUMMER = ${nummer};`,
    "export const PATCH_ZIP =",
    '  `LCL-${PATCH_KURZ}-${String(PATCH_NUMMER).padStart(2, "0")}.zip`;',
    "export const PATCH_TXT =",
    '  `LCL-${PATCH_KURZ}-${String(PATCH_NUMMER).padStart(2, "0")}.txt`;',
    'export const PATCH_VORSCHAU = "Patch-Code anzeigen / kopieren";',
    "/** Verschenk-Datei mit Datumsbindung: trägt denselben Namen und dieselbe Nummer wie der Patch. */",
    "export const PATCH_HTML =",
    '  `LCL-${PATCH_KURZ}-${String(PATCH_NUMMER).padStart(2, "0")}.html`;',
    "",
    "/** Zeilen im UFO-/Weihnachtsschlitten-Menü. */",
    "export const PATCH_EINTRAEGE: readonly string[] = [PATCH_ZIP, PATCH_TXT, PATCH_HTML, PATCH_VORSCHAU];",
    "",
  ].join("\n");
}

function schreibe(nummer, name, dateien, html = "") {
  const blocke = dateien
    .map((d) => "  {\n    name: " + JSON.stringify(d.name) + ",\n    inhalt: " + JSON.stringify(d.inhalt) + ",\n  },")
    .join("\n");
  writeFileSync(
    ziel,
    kopf(nummer, name) +
      "\nexport const PATCH_DATEIEN: readonly PatchDatei[] = [\n" + blocke + "\n];\n" +
      "\n/** Fertig gebaute Verschenk-Datei (GESCHENK_FORM und Datumsbindung an). */\n" +
      "export const PATCH_HTML_INHALT = " + JSON.stringify(html) + ";\n",
    "utf8",
  );
}

/**
 * Baut die Verschenk-Datei (Datumsbindung aktiv) in einer Kopie des Projekts.
 * Das Projekt selbst bleibt unberührt. Die Kopie enthält die leere Vorlage von
 * patch.ts (ohne Patch und ohne HTML), genau wie der eingespielte Stand.
 */
function geschenkHtmlBauen() {
  const quelle = process.cwd();
  const tmp = mkdtempSync(path.join(os.tmpdir(), "lcl-geschenk-"));
  try {
    cpSync(quelle, tmp, {
      recursive: true,
      filter: (src) => {
        const rel = path.relative(quelle, src).split(path.sep).join("/");
        return !/^(node_modules|dist|\.git)(\/|$)/.test(rel) && rel !== "aktuell.patch.txt";
      },
    });
    symlinkSync(path.join(quelle, "node_modules"), path.join(tmp, "node_modules"), "dir");
    const setze = (datei, alt, neu) => {
      const p = path.join(tmp, datei);
      const text = readFileSync(p, "utf8");
      if (!text.includes(alt)) throw new Error(`${datei}: „${alt}“ nicht gefunden`);
      writeFileSync(p, text.replace(alt, neu), "utf8");
    };
    setze("src/game/geschenk.ts", "GESCHENK_FORM = false", "GESCHENK_FORM = true");
    setze("src/game/adventshaus-ausbau.ts", "ADVENT_TUERCHEN_DATUM = false", "ADVENT_TUERCHEN_DATUM = true");
    execFileSync("npm", ["run", "build"], { cwd: tmp, stdio: "pipe", maxBuffer: 64 * 1024 * 1024 });
    const html = readFileSync(path.join(tmp, "dist", "index.html"), "utf8");
    if (!/^<!doctype html>/i.test(html)) throw new Error("dist/index.html sieht nicht wie eine HTML-Datei aus");
    return html;
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

try {
  const nummer = naechsteNummer;
  const titel = `LCL-${kurz}-${String(nummer).padStart(2, "0")}`;
  const zipName = `${titel}.zip`;

  // 1) Leere Vorlage mit Ziel-Struktur schreiben, damit der Diff selbst kompilierbar ist.
  schreibe(nummer, zipName, [
    { name: "aktuell.patch", inhalt: "" },
    { name: "aktuell.json", inhalt: "" },
  ]);

  // 2) Stand gegen origin/main aufnehmen.
  const basisVoll = git("rev-parse", "origin/main");
  const basis = basisVoll.slice(0, 7);
  const basisZeile = git("log", "--oneline", "-1", "origin/main");
  const neu = git("status", "--porcelain", "--", "src", "tools")
    .split("\n")
    .filter((z) => z.startsWith("??"))
    .map((z) => z.slice(3).trim());
  if (neu.length) execFileSync("git", ["add", "-N", ...neu]);

  // Diff direkt gegen origin/main, erste Zeile beginnt exakt mit "diff --git"
  // Der Patch braucht auch eine leere letzte Kontextzeile mitsamt ihrem Leerzeichen.
  const patchInhalt = execFileSync("git", ["diff", "--no-color", "origin/main"], {
    encoding: "utf8", maxBuffer: 64 * 1024 * 1024,
  });
  const statistik = git("diff", "--stat", "--no-color", "origin/main");

  if (!patchInhalt.startsWith("diff --git ")) {
    throw new Error("aktuell.patch ist leer oder beginnt nicht mit 'diff --git '");
  }
  // Vollständigkeit: Kopf, Dateien und ein letzter Zeilenumbruch.
  if (!patchInhalt.includes("\n--- a/") || !patchInhalt.includes("\n+++ b/")) {
    throw new Error("aktuell.patch enthält keine vollständigen Datei-Köpfe");
  }
  if (!patchInhalt.endsWith("\n")) throw new Error("aktuell.patch endet ohne Zeilenumbruch");

  // 2b) Anwendbarkeit gegen die Basis: Der Patch muss auf den Index (= origin/main) passen.
  //     Das fängt eine veraltete oder beschädigte Basis ab, bevor der Patch ausgeliefert wird.
  const probe = path.resolve(".pruef-aktuell.patch");
  writeFileSync(probe, patchInhalt, "utf8");
  try {
    execFileSync("git", ["apply", "--check", "--cached", probe], { stdio: "pipe" });
  } catch (fehler) {
    const meldung = fehler instanceof Error && "stderr" in fehler ? String(fehler.stderr) : String(fehler);
    throw new Error("Der Patch lässt sich nicht auf origin/main anwenden:\n" + meldung.slice(0, 800));
  } finally {
    rmSync(probe, { force: true });
  }

  // 3) Prüfsumme: erste 16 Hex-Zeichen der SHA-256-Prüfsumme des Patch-Textes.
  const shaVoll = sha256Voll(patchInhalt);
  const sha16 = shaVoll.slice(0, 16);

  const json = {
    datei: "aktuell.patch",
    sha256: sha16,
    titel,
    basis,
  };
  const jsonInhalt = JSON.stringify(json) + "\n";

  // 3b) Verschenk-Datei bauen (ohne Patch-Inhalt, wie der eingespielte Stand).
  let html = "";
  try {
    html = geschenkHtmlBauen();
  } catch (fehler) {
    console.error("WARNUNG: Verschenk-Datei konnte nicht gebaut werden – der Menüeintrag bleibt leer:");
    console.error(fehler instanceof Error ? fehler.message : String(fehler));
  }

  // 4) Echten Inhalt in src/game/patch.ts und ungetrackte TXT-Datei schreiben.
  schreibe(nummer, zipName, [
    { name: "aktuell.patch", inhalt: patchInhalt },
    { name: "aktuell.json", inhalt: jsonInhalt },
  ], html);
  writeFileSync(txtZiel, patchInhalt, "utf8");

  console.log(`UFO-Inhalt geschrieben: ${ziel}`);
  console.log(`TXT-Datei geschrieben:  ${txtZiel}`);
  console.log(`Archiv: ${zipName}  |  Titel: ${titel}  |  Basis: ${basis} (${basisZeile})`);
  console.log(`sha256 (16 Hex): ${sha16}  (voll: ${shaVoll})`);
  console.log(`aktuell.json:    ${jsonInhalt.trim()}`);
  console.log(`Patch-Größe:     ${Buffer.byteLength(patchInhalt, "utf8")} Bytes`);
  console.log(`Patch-Kopf:      ${patchInhalt.slice(0, patchInhalt.indexOf("\n"))}`);
  console.log(`Anwendbar auf:   ${basis} (geprüft mit git apply --check --cached)`);
  // Die Verschenk-Datei steckt im UFO-/Schlitten-Menü der Vorschau (in src/game/patch.ts eingebettet).
  // Sie ist NICHT Teil von aktuell.patch: dort bleibt der Eintrag leer, wie der Patch-Inhalt selbst.
  console.log(
    html
      ? `Verschenk-Datei: ${titel}.html, ${Buffer.byteLength(html, "utf8")} Bytes, sha256 ${sha256Voll(html).slice(0, 16)} – im UFO- und Schlitten-Menü der Vorschau`
      : "Verschenk-Datei: NICHT gebaut",
  );
  console.log(statistik);
} catch (fehler) {
  if (original !== null) writeFileSync(ziel, original, "utf8");
  console.error("Fehler beim Erzeugen des UFO-Inhalts (Original wiederhergestellt):");
  console.error(fehler instanceof Error ? fehler.message : String(fehler));
  process.exit(1);
}
