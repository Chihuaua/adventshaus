/* =======================================================================
   TAGESPLAN — Zeitfenster mit Aktionen und Ruhefenstern

   Rechnet für ein Datum (Europe/Berlin) die automatischen Abläufe aus den
   echten Spielfunktionen nach: Aufwachen, Morgenkaffee, Rauchpausen,
   Mittagessen, Hundefütterung, Videospiel, Auslass, Abend und Bett.
   Alles dazwischen ist ein Ruhefenster: dort passiert nichts automatisch.

   Die Werte sind Richtwerte. Laufwege und Zufall (Essensbeginn, Telefonat,
   Rauchabstand) verschieben die Zeiten um einige Minuten; die Zufallswerte
   sind aber für dieses Datum fest, genau wie im Spiel.

   Reine Daten und Rechnung, kein React, keine Browser-Schnittstelle außer
   der Berliner Datumsanzeige.
   ======================================================================= */

import { ABEND_RICHTWERTE, ABEND_ZIEL, abendplan, abendTag } from "./abendzeiten";
import { aufwachSekunde, TAGES_DAUERN, TAGES_ZEITEN, tageswerte } from "./tagesroutine";
import { istMuellTag } from "./muell";
import { istNikolaustag } from "./nikolaus-besuch";

export interface Datum {
  year: number;
  month: number;
  day: number;
}

export type FensterTyp = "aktion" | "ruhe";

export interface Fenster {
  /** Sekunden seit Mitternacht (0 bis 86400). */
  von: number;
  bis: number;
  typ: FensterTyp;
  titel: string;
  text: string;
}

const TAG = 86400;
const WELT = "adventshaus";

/** Richtwert: Die Abendroutine beginnt so viele Sekunden vor dem Bett (Dusche, Zähne, Haare, Umziehen, Weg). */
const ABEND_VORLAUF = 720;
/** Richtwerte für die kurzen Aktionen (aus dem Spiel abgeleitet). */
const WESTE_UND_SOCKEN = 60;
const MORGENKAFFEE = 300;
const ZIGARETTE = 240;
const FUETTERN = TAGES_DAUERN.fuettern;
const ESSEN = TAGES_DAUERN.essen;
const AUSLASS = TAGES_DAUERN.auslass;
/** Kleine Pause zwischen zwei Handlungen. */
const LUECKE = 60;

const fmt = (sek: number) => {
  if (sek >= TAG) return "24:00";
  const s = Math.max(0, Math.floor(sek));
  return `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}`;
};

/** Berliner Datum von heute, ohne Zeitzonenfehler im Browser. */
export function heuteBerlin(): Datum {
  try {
    const [year, month, day] = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit",
    }).format(new Date()).split("-").map(Number);
    return { year, month, day };
  } catch {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
  }
}

/** Datum als „2026-12-01“ (für das Datumsfeld). */
export function datumAlsIso(d: Datum): string {
  return `${d.year}-${String(d.month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`;
}

/** „2026-12-01“ → Datum; ungültige Eingaben ergeben null. */
export function datumAusText(text: string): Datum | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim());
  if (!m) return null;
  const datum = { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
  const probe = new Date(Date.UTC(datum.year, datum.month - 1, datum.day));
  if (probe.getUTCDate() !== datum.day) return null;
  return datum;
}

/** Datum eines Tages zurück (für die Nacht davor). */
function vortag(d: Datum): Datum {
  const t = new Date(Date.UTC(d.year, d.month - 1, d.day - 1));
  return { year: t.getUTCFullYear(), month: t.getUTCMonth() + 1, day: t.getUTCDate() };
}

function datumLang(d: Datum): string {
  const t = new Date(Date.UTC(d.year, d.month - 1, d.day, 12));
  const wochentag = new Intl.DateTimeFormat("de-DE", { weekday: "long", timeZone: "UTC" }).format(t);
  return `${wochentag}, ${String(d.day).padStart(2, "0")}.${String(d.month).padStart(2, "0")}.${d.year}`;
}

/** Schreibt Aktions-Fenster und füllt die Lücken mit Ruhefenstern. */
function zeitstrahl(aktionen: Fenster[], schlafAb: number): Fenster[] {
  const sortiert = aktionen
    .map((a) => ({ ...a, von: Math.max(0, a.von), bis: Math.min(TAG, a.bis) }))
    .filter((a) => a.bis > a.von)
    .sort((a, b) => a.von - b.von);
  const fenster: Fenster[] = [];
  const ruhe = (von: number, bis: number): Fenster => {
    const schlaf = von === 0 || von >= schlafAb;
    return {
      von, bis, typ: "ruhe",
      titel: schlaf ? "Schlaf" : "Ruhe",
      text: schlaf
        ? "Luni schläft. Nichts Automatisches; die Hunde bewegen sich weiter selbstständig."
        : "Nichts Automatisches. Luni tut nur, was du auslöst.",
    };
  };
  // Lücken unter einer Minute gehören zur vorangehenden Aktion (kein eigenes Ruhefenster).
  const lueckeFuellen = (von: number, bis: number) => {
    const letzte = fenster.at(-1);
    if (bis - von < 60 && letzte?.typ === "aktion") letzte.bis = bis;
    else fenster.push(ruhe(von, bis));
  };
  let cursor = 0;
  for (const a of sortiert) {
    if (a.von > cursor) lueckeFuellen(cursor, a.von);
    fenster.push(a);
    cursor = Math.max(cursor, a.bis);
  }
  if (cursor < TAG) lueckeFuellen(cursor, TAG);
  return fenster;
}

export interface Tagesplan {
  datumText: string;
  fenster: Fenster[];
  hinweise: string[];
  aktionen: number;
  ruheMinuten: number;
  einschlafen: number;
  aufwachen: number;
}

/** Alle Fenster eines Kalendertags, chronologisch. */
export function tagesplan(datum: Datum): Tagesplan {
  const tag = abendTag(datum);
  const gestern = abendTag(vortag(datum));
  const w = tageswerte(tag, WELT);
  const abendHeute = abendplan(tag, WELT).werte;
  const abendGestern = abendplan(gestern, WELT).werte;

  // Einschlafen am Vorabend: Bett, dann Video und Telefonat. Aufwachen nach der Spielregel.
  const einschlafGestern = ABEND_ZIEL + abendGestern.video + abendGestern.anruf;
  const aufwach = aufwachSekunde(einschlafGestern, w) % TAG;

  const einschlafHeute = ABEND_ZIEL + abendHeute.video + abendHeute.anruf;
  const abendStart = ABEND_ZIEL - ABEND_VORLAUF - (abendHeute.dusche - ABEND_RICHTWERTE.dusche);

  const essen = w.essenSek;
  const fuettern = TAGES_ZEITEN.fuettern;
  const auslass = w.auslassSek;
  const abendAb = TAGES_ZEITEN.abendAb;
  const gesperrt: [number, number][] = [
    [essen, essen + ESSEN],
    [fuettern, fuettern + FUETTERN],
    [auslass, auslass + AUSLASS],
  ];

  const aktionen: Fenster[] = [];
  const add = (von: number, dauer: number, titel: string, text: string) =>
    aktionen.push({ von, bis: von + dauer, typ: "aktion", titel, text });

  add(aufwach, LUECKE, "Aufwachen", "Luni wacht auf und steht auf.");
  const weste = aufwach + LUECKE;
  add(weste, WESTE_UND_SOCKEN, "Weste und Socken", "Weste über den Schlafanzug, danach die geringelten Socken.");
  const kaffee = weste + WESTE_UND_SOCKEN + LUECKE;
  add(kaffee, MORGENKAFFEE, "Morgenkaffee", "Zwei Tassen am Automaten bzw. an der Senseo, danach die erste Zigarette.");

  // Rauchpausen: nach dem Kaffee, dann im Abstand des Tages. Keine Pause berührt
  // Essen, Füttern oder Auslass; sie beginnt nach diesen Terminen neu.
  const rauchen: number[] = [];
  let r = kaffee + MORGENKAFFEE + LUECKE;
  for (let runde = 0; runde < 200; runde++) {
    let verschoben = true;
    while (verschoben) {
      verschoben = false;
      for (const [a, b] of gesperrt) {
        if (r < b && r + ZIGARETTE > a) { r = b + LUECKE; verschoben = true; }
      }
    }
    if (r >= abendAb || r >= abendStart) break;
    rauchen.push(r);
    add(r, ZIGARETTE, "Rauchpause", "Luni raucht eine Zigarette (Richtwert 4 Min.).");
    r += w.rauchAbstand;
  }

  // Das Videospiel läuft nach dem Füttern bis 18:00; Rauchpausen unterbrechen es nur kurz.
  let spielStart = fuettern + FUETTERN;
  const spielEnde = TAGES_ZEITEN.spielenBis;
  for (const rp of rauchen) {
    if (rp >= spielStart && rp < spielEnde) {
      if (rp > spielStart) add(spielStart, rp - spielStart, "Videospiel", "Gaming-Ecke, automatisch nach dem Füttern bis 18:00.");
      spielStart = rp + ZIGARETTE;
    }
  }
  if (spielEnde > spielStart) add(spielStart, spielEnde - spielStart, "Videospiel", "Gaming-Ecke, automatisch nach dem Füttern bis 18:00.");

  add(essen, ESSEN, "Mittagessen vor dem Fernseher",
    "Luni isst auf dem Sofa. Die TV-Routine schaltet dabei bevorzugt NMS ein.");
  add(fuettern, FUETTERN, "Hunde füttern", "Futter und Wasser für Odin und Apollo.");
  add(auslass, AUSLASS, "Hundeauslass und Rauchpause",
    "Garten: Odin und Apollo laufen hinaus, Luni raucht am Raucherstuhl.");
  add(abendStart, ABEND_ZIEL - abendStart, "Abendroutine",
    "Dusche, Zähne, Haare, Umziehen, dann ins Bett (Richtwert ca. 12 Min.).");
  add(ABEND_ZIEL, einschlafHeute - ABEND_ZIEL, "Im Bett: Handy, Video und Telefonat",
    `Video ca. ${Math.round(abendHeute.video / 60)} Min., Telefonat ca. ${Math.round(abendHeute.anruf / 60)} Min. Danach schläft Luni ein.`);

  const fenster = zeitstrahl(aktionen, einschlafHeute);
  const ruheMinuten = fenster.filter((f) => f.typ === "ruhe").reduce((n, f) => n + (f.bis - f.von), 0) / 60;

  const hinweise = [
    "Alle Zeiten sind Richtwerte; Laufwege und Zufall verschieben sie um einige Minuten.",
    `Essen, Auslass und Rauchabstand gelten genau für dieses Datum: Essen ab ${fmt(essen)}, Auslass ab ${fmt(auslass)}, Rauchpausen alle ${Math.round(w.rauchAbstand / 60)} Min.`,
    `Aufwachen ${fmt(aufwach)}: aus der Aufwachregel, eingeschlafen wird am Vorabend um ${fmt(einschlafGestern)}.`,
    "Odin und Apollo laufen den ganzen Tag selbstständig durchs Haus und im Garten. Das gilt auch in den Ruhefenstern.",
    "Renovierungen, Post und Kalender laufen nicht nach Uhrzeit: Sie folgen einem Türchen-Klick oder einem einmaligen Ereignis.",
  ];
  if (istMuellTag(datum)) {
    hinweise.push("Dienstag: Müllsäcke aus dem Keller zur Tonne bringen, sobald Luni frei ist (nur wenn Säcke da sind).");
  }
  if (istNikolaustag(datum)) {
    hinweise.push("6. Dezember: Der Nikolaus klopft einmal im Jahr, sobald der Tag beginnt.");
  }

  return {
    datumText: datumLang(datum),
    fenster,
    hinweise,
    aktionen: fenster.filter((f) => f.typ === "aktion").length,
    ruheMinuten: Math.round(ruheMinuten),
    einschlafen: einschlafHeute,
    aufwachen: aufwach,
  };
}

/** Kopierbarer Text: chronologisch, Aktionen und Ruhefenster getrennt beschriftet. */
export function tagesplanAlsText(datum: Datum): string {
  const p = tagesplan(datum);
  const zeilen: string[] = [
    `TAGESPLAN · ${p.datumText} · Berliner Zeit`,
    `Aktionen: ${p.aktionen} · Ruhefenster gesamt: ${Math.floor(p.ruheMinuten / 60)} Std. ${p.ruheMinuten % 60} Min.`,
    "AKTION = eine automatische Handlung oder ein Termin.",
    "RUHE   = nichts passiert automatisch.",
    "",
  ];
  for (const f of p.fenster) {
    const dauer = f.bis - f.von;
    const zeit = dauer < 120 ? `${fmt(f.von)} (ca. ${Math.round(dauer)} Sek.)` : `${fmt(f.von)}–${fmt(f.bis)}`;
    const kopf = `${zeit}  ${f.typ === "aktion" ? "AKTION" : "RUHE  "}  ${f.titel}`;
    zeilen.push(kopf);
    zeilen.push(`      ${f.text}`);
  }
  zeilen.push("", "HINWEISE");
  for (const h of p.hinweise) zeilen.push(`• ${h}`);
  return zeilen.join("\n");
}
