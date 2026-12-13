/* =======================================================================
   ADVENTSHAUS — AUSBAULOGIK

   Das Adventshaus ist ein Klon des Traumhauses: ein normales, kuscheliges
   Haus ohne Weihnachtsdeko. Es ist die Zielwelt des Projekts (alle anderen
   Häuser sind Entwicklungshäuser).

   Der Ausbau passiert Stück für Stück über den Adventskalender:
   Jedes geöffnete Türchen (1–24) schaltet genau eine Stufe frei. Eine Stufe
   ist ein Deko-Stück, ein Gegenstand, ein Bewohner, ein Ablauf oder ein
   Ereignis. Vor Türchen 1 ist das Haus leer und still, nach Türchen 24
   steht es in voller Pracht — und ist dann die optimierte Fassung des
   Weihnachtshauses.

   Grundsätze (KI-START):
     • Echtzeit: Türchen folgen dem echten Datum (Europe/Berlin),
       sie sind nachholbar, aber nie vorziehbar.
     • Zuschauen statt gewinnen: keine Punkte, keine Balken. Der Ausbau
       wird nur sichtbar, nie bewertet.
     • Reine Schlüssel/Wert-Speicherung, keine Browser-Spezialitäten:
       diese Datei rechnet nur mit Zahlen und Listen.

   Entwicklungs-Schalter: AUSBAU_VORSCHAU_TUERCHEN gilt zusätzlich zu den
   echt geöffneten Türchen (0 = aus). Für die Abnahme im Browser kann die
   Stufe auch über den Hash gesetzt werden: "#adventshaus/12".
   ======================================================================= */

/** Weltkennung des Adventshauses (URL-Hash "#adventshaus"). */
export const ADVENTSHAUS_HASH = "#adventshaus";

/** Zusätzliche Türchen für Vorschau/Abnahme. 0 = echter Stand. */
export const AUSBAU_VORSCHAU_TUERCHEN = 0;

/**
 * Datumsbindung der Türchen – gilt ausschließlich für die Verschenk-Version.
 * Die Arbeitsansicht (#adventshaus) ist dauerhaft nicht an den Tag gebunden,
 * damit jede Stufe jederzeit geprüft werden kann.
 * Teststand false: In der Verschenk-Version lassen sich ebenfalls alle 24
 * Türchen sofort öffnen. Erst nach der Fertigstellung auf true setzen; dann
 * gilt dort wieder tuerchenFrei().
 */
export const ADVENT_TUERCHEN_DATUM = false;

/** So viele Türchen hat der Advent. */
export const AUSBAU_TUERCHEN = 24;

import type { RenoRaumId } from "./renovierung";

export type AusbauArt = "deko" | "gegenstand" | "bewohner" | "ablauf" | "ereignis";

export interface AusbauStufe {
  /** Türchen 1–24, das diese Stufe freischaltet. */
  tuer: number;
  /** Raum, der mit diesem Türchen renoviert wird (kein Eintrag = keine Renovierung). */
  reno?: RenoRaumId;
  /** Schaltername für das Haus (siehe hat() in house.ts); fehlt = reine Deko. */
  schalter?: string;
  titel: string;
  art: AusbauArt;
  ort: string;
  /** Ein Satz dazu, was sich im Haus ändert. */
  text: string;
}

/**
 * Der Ausbauplan: 24 Stufen in fester Reihenfolge. Die Deko-Stücke stammen
 * aus deko.ts (ein Stück pro Türchen), die Schalter verdrahtet house.ts.
 */
export const AUSBAU_STUFEN: readonly AusbauStufe[] = [
  { tuer: 1, titel: "Gaming-Zimmer renovieren", art: "ablauf", ort: "Gaming-Zimmer", reno: "gaming",
    text: "Das Gaming-Zimmer wird renoviert – die Bahn für Bahn, sobald der Kalender zugeklappt ist." },
  { tuer: 2, schalter: "gol", titel: "Spiel des Lebens", art: "gegenstand", ort: "Spieleregal",
    text: "Das Spiel des Lebens steht im Regal und kann gespielt werden." },
  { tuer: 3, titel: "Musikzimmer renovieren", art: "ablauf", ort: "Musikzimmer", reno: "musik",
    text: "Das Musikzimmer wird renoviert." },
  { tuer: 4, schalter: "mikrofon", titel: "Mikrofongesang", art: "gegenstand", ort: "Musikzimmer",
    text: "Luni singt ins Mikrofon." },
  { tuer: 5, titel: "Schlafzimmer renovieren", art: "ablauf", ort: "Schlafzimmer", reno: "schlafzimmer",
    text: "Das Schlafzimmer wird renoviert." },
  { tuer: 6, schalter: "flauschi", titel: "Teleflauschi", art: "gegenstand", ort: "Wohnzimmer",
    text: "Der Nikolaus bringt das Teleflauschi-Spiel und es wird freigeschaltet." },
  { tuer: 7, titel: "Schlafzimmer: zweiter Durchgang", art: "ablauf", ort: "Schlafzimmer", reno: "schlafzimmer",
    text: "Das Schlafzimmer bekommt seinen zweiten Renovierungsdurchgang." },
  { tuer: 8, schalter: "klavier", titel: "Klavier spielen", art: "gegenstand", ort: "Musikzimmer",
    text: "Luni spielt Klavier." },
  { tuer: 9, titel: "Bad renovieren", art: "ablauf", ort: "Badezimmer", reno: "badezimmer",
    text: "Das Badezimmer wird renoviert." },
  { tuer: 10, titel: "Wohnzimmer renovieren", art: "ablauf", ort: "Wohnzimmer", reno: "wohnzimmer",
    text: "Wohnzimmer und Flur werden renoviert." },
  { tuer: 11, schalter: "tv", titel: "TV-Programme", art: "gegenstand", ort: "Wohnzimmer",
    text: "Die übrigen Fernsehprogramme sind freigeschaltet – das Musikvideo läuft schon ab der Einrichtung." },
  { tuer: 12, titel: "Küche renovieren", art: "ablauf", ort: "Küche", reno: "kueche",
    text: "Die Küche wird renoviert." },
  { tuer: 13, titel: "Keller renovieren", art: "ablauf", ort: "Keller", reno: "keller",
    text: "Der Keller wird renoviert." },
  { tuer: 14, schalter: "platten", titel: "Plattenspieler", art: "gegenstand", ort: "Musikzimmer",
    text: "Der Plattenspieler läuft. Mit diesem Türchen beginnen die weihnachtlichen Hausdekorationen." },
  { tuer: 15, schalter: "wetter", titel: "Wetterstation", art: "gegenstand", ort: "Garten", text: "Schnee, Regen und Frost richten sich nach der echten Lage." },
  { tuer: 16, titel: "Herrnhuter Stern", art: "deko", ort: "Flur", text: "Der Stern hängt in der Flurmitte und leuchtet warm." },
  { tuer: 17, schalter: "weihnachtsdeko", titel: "Kaffeeküche", art: "gegenstand", ort: "Küche", text: "Die Senseo ersetzt den alten Kaffeeautomaten; Tassen und der Kranz auf dem Couchtisch sind da." },
  { tuer: 18, schalter: "kerzen", titel: "Klavierkerzen", art: "gegenstand", ort: "Musikzimmer", text: "Zwei Kerzen am Klavier, Luni schaltet sie um." },
  { tuer: 19, schalter: "adventskranz", titel: "Adventskranz", art: "deko", ort: "Esstisch", text: "Vier Kerzen, eine pro Adventssonntag." },
  { tuer: 20, schalter: "xmaskiste", titel: "Weihnachtskiste", art: "gegenstand", ort: "Keller", text: "Die Kiste lässt sich öffnen; darin liegt der Schmuck." },
  { tuer: 21, schalter: "kaffee", titel: "Morgenkaffee", art: "ablauf", ort: "Küche", text: "Zwei Tassen am Morgen, danach die Zigarette auf dem Balkon." },
  { tuer: 22, schalter: "lavalampe", titel: "Lavalampe", art: "gegenstand", ort: "Spieleregal", text: "Die 90er-Lampe wärmt sich auf und wirft Blasen." },
  { tuer: 23, schalter: "festlich", titel: "Festliche Fassung", art: "deko", ort: "ganzes Haus", text: "Kalender im Weltraum, Schlitten statt UFO, warme Bettdecke." },
  { tuer: 24, schalter: "baum", titel: "Weihnachtsbaum", art: "ereignis", ort: "Wohnzimmer", text: "Das Finale: Der Baum steht und das Haus ist fertig ausgebaut." },
] as const;

/* ------------------------------ Rechnung ------------------------------- */

function tuerchen(offen: readonly number[], vorschau: number): number[] {
  const menge = new Set<number>();
  for (const t of offen) if (Number.isInteger(t) && t >= 1 && t <= AUSBAU_TUERCHEN) menge.add(t);
  const v = Math.max(0, Math.min(AUSBAU_TUERCHEN, Math.floor(vorschau)));
  for (let t = 1; t <= v; t++) menge.add(t);
  return [...menge].sort((a, b) => a - b);
}

/** Höchste freigeschaltete Stufe (0 = leeres Haus). */
export function ausbauStufe(offen: readonly number[], vorschau = AUSBAU_VORSCHAU_TUERCHEN): number {
  return tuerchen(offen, vorschau).reduce((h, t) => (t > h ? t : h), 0);
}

/** Alle Schalter, die das Haus schon freigeschaltet hat. */
export function ausbauSchalter(offen: readonly number[], vorschau = AUSBAU_VORSCHAU_TUERCHEN): Set<string> {
  const stufe = ausbauStufe(offen, vorschau);
  const set = new Set<string>();
  for (const s of AUSBAU_STUFEN) if (s.schalter && s.tuer <= stufe) set.add(s.schalter);
  return set;
}

/** Ist dieser Schalter im Adventshaus schon frei? */
export function schalterFrei(set: ReadonlySet<string>, schalter: string): boolean {
  return set.has(schalter);
}

/** Sichtbarkeitsmaske für deko.ts: Index 0 = Türchen 1. */
export function dekoMaske(offen: readonly number[], vorschau = AUSBAU_VORSCHAU_TUERCHEN): boolean[] {
  const t = tuerchen(offen, vorschau);
  return Array.from({ length: AUSBAU_TUERCHEN }, (_, i) => t.includes(i + 1));
}

/** Wie viele Deko-Stücke stehen schon im Haus? */
export function dekoAnzahl(offen: readonly number[], vorschau = AUSBAU_VORSCHAU_TUERCHEN): number {
  return dekoMaske(offen, vorschau).filter(Boolean).length;
}

/** Die nächste Stufe, die noch fehlt (null = Haus ist fertig). */
export function naechsteStufe(offen: readonly number[], vorschau = AUSBAU_VORSCHAU_TUERCHEN): AusbauStufe | null {
  const stufe = ausbauStufe(offen, vorschau);
  return AUSBAU_STUFEN.find((s) => s.tuer === stufe + 1) ?? null;
}

/** Stufe zu einem Türchen (null, wenn es keine gibt). */
export function stufeZu(tuer: number): AusbauStufe | null {
  return AUSBAU_STUFEN.find((s) => s.tuer === tuer) ?? null;
}

/** Kurze Meldung für die Bühne, wenn ein Türchen ein neues Stück bringt. */
export function ausbauMeldung(tuer: number): string | null {
  const s = stufeZu(tuer);
  return s ? `Neu im Haus: ${s.titel}` : null;
}

/* --------------------------- Datum und Hash ---------------------------- */

/**
 * Türchen im Adventshaus: nur im Dezember und nie vor seinem Tag.
 * Nachholen ist erlaubt (alle vergangenen Tage bleiben offen).
 */
export function tuerchenFrei(tag: number, monat: number, tagImMonat: number): boolean {
  if (monat !== 12) return false;
  return tag >= 1 && tag <= AUSBAU_TUERCHEN && tag <= tagImMonat;
}

/** "#adventshaus" oder "#adventshaus/12" → Vorschau-Stufe (null = echter Stand). */
export function ausbauVorschauAusHash(hash: string): number | null {
  const m = /^#adventshaus(?:\/(\d{1,2}))?$/.exec(hash || "");
  if (!m) return null;
  if (!m[1]) return null;
  return Math.max(0, Math.min(AUSBAU_TUERCHEN, Number(m[1])));
}

/** Gehört dieser Hash zum Adventshaus? */
export function istAdventshausHash(hash: string): boolean {
  return /^#adventshaus(?:\/\d{1,2})?$/.test(hash || "");
}