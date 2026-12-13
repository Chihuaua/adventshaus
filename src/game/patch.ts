/* =======================================================================
   Patch-Dateien der aktuellen Sitzung (Inhalt der UFO-/Schlitten-Station)

   Dieses Modul wird von tools/ufo-bauen.mjs erzeugt. Das Menü oben rechts
   bietet LCL-Basis-2f2bf28-218.zip, die TXT-Datei, die fertige Verschenk-Datei (HTML) und die Code-Vorschau an.
   ======================================================================= */

export interface PatchDatei {
  name: string;
  /** Klartext der Datei im Archiv. */
  inhalt: string;
}

export const PATCH_KURZ = "Basis-2f2bf28";
export const PATCH_NUMMER = 218;
export const PATCH_ZIP =
  `LCL-${PATCH_KURZ}-${String(PATCH_NUMMER).padStart(2, "0")}.zip`;
export const PATCH_TXT =
  `LCL-${PATCH_KURZ}-${String(PATCH_NUMMER).padStart(2, "0")}.txt`;
export const PATCH_VORSCHAU = "Patch-Code anzeigen / kopieren";
/** Verschenk-Datei mit Datumsbindung: trägt denselben Namen und dieselbe Nummer wie der Patch. */
export const PATCH_HTML =
  `LCL-${PATCH_KURZ}-${String(PATCH_NUMMER).padStart(2, "0")}.html`;

/** Zeilen im UFO-/Weihnachtsschlitten-Menü. */
export const PATCH_EINTRAEGE: readonly string[] = [PATCH_ZIP, PATCH_TXT, PATCH_HTML, PATCH_VORSCHAU];

export const PATCH_DATEIEN: readonly PatchDatei[] = [
  {
    name: "aktuell.patch",
    inhalt: "",
  },
  {
    name: "aktuell.json",
    inhalt: "",
  },
];

/** Fertig gebaute Verschenk-Datei (GESCHENK_FORM und Datumsbindung an). */
export const PATCH_HTML_INHALT = "";
