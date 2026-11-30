/* =======================================================================
   LEERLAUF — was Luni in den Leerzeiten von selbst tut

   In den Leerzeiten (kein Termin, kein Befehl des Spielers) wählt Luni
   nach einer Wartezeit zufällig eine von zwei Richtungen:

     • Idle: Sie bleibt stehen und spielt eine kurze Idle-Animation
       (auf die Uhr schauen, sich umschauen, gähnen).
     • Leerlauf-Aktion: Sie geht durchs Haus und macht eine kleine
       Interaktion (Bücherregal, Kühlschrank, Sofa, Videospiel, Hunde,
       Instrumente …) oder nur einen Spaziergang.

   Diese Datei enthält nur Daten und Zufallshilfen. Die Abläufe selbst
   liegen in house.ts, die Figurposen in luni.ts. Kein React, kein Browser.
   Grundsatz 1 (KI-START): Zuschauen statt gewinnen – nichts davon wird
   gezählt oder bewertet.
   ======================================================================= */

export type IdleArt = "uhrBlick" | "umschauen" | "gaehnen";

export interface IdleAktion {
  art: IdleArt;
  /** Name für Steine, Hovertexte und die Liste. */
  name: string;
  /** Was auf der Bühne zu sehen ist. */
  text: string;
  /** Länge der Animation in Sekunden. */
  dauer: number;
}

/** Die drei Idle-Animationen; jede hat ihren eigenen Stein unter dem Haus. */
export const IDLE_AKTIONEN: readonly IdleAktion[] = [
  { art: "uhrBlick", name: "Auf die Uhr schauen", dauer: 3.4,
    text: "Luni hebt den Arm, dreht das Handgelenk und schaut auf die Uhr." },
  { art: "umschauen", name: "Umschauen", dauer: 4.6,
    text: "Luni schaut nach links und rechts, dreht sich einmal um und schaut weiter." },
  { art: "gaehnen", name: "Gähnen", dauer: 3.8,
    text: "Hand vor den Mund, Kopf leicht zurück, dann ein müder Blick." },
] as const;

export function idleAktion(art: IdleArt): IdleAktion {
  return IDLE_AKTIONEN.find((a) => a.art === art) ?? IDLE_AKTIONEN[0];
}

/* ------------------------- Leerlauf-Aktionen --------------------------- */

export interface LeerlaufAktion {
  /** Stations-Kennung im Haus oder "spaziergang" (zufälliger Laufpunkt). */
  id: string;
  name: string;
  text: string;
  /** Aufenthalt an der Station in Sekunden [von, bis]; fehlt bei eigenen Abläufen. */
  dauer?: readonly [number, number];
  /** Die Station spielt ihren eigenen Ablauf (Instrument, Streicheln) und endet selbst. */
  eigen?: boolean;
  /** Relative Häufigkeit bei der Zufallswahl. */
  gewicht: number;
}

/**
 * Pool der Leerlauf-Interaktionen. Geschützte Stationen (Dusche, Herd, Bett,
 * Tee, Kaffee, Tabak, WC), Türen, Schalter (Kerzen, Lavalampe) und der
 * Adventskalender gehören bewusst nicht dazu: Sie haben eigene Abläufe oder
 * ändern den Hauszustand. Im Adventshaus zählen nur freigeschaltete Stationen.
 */
export const LEERLAUF_AKTIONEN: readonly LeerlaufAktion[] = [
  { id: "spaziergang", name: "Durchs Haus gehen", gewicht: 4,
    text: "Luni geht zu einem zufälligen Punkt in einem anderen Stockwerk und bleibt dort stehen." },
  { id: "buecher", name: "Im Bücherregal stöbern", dauer: [18, 40], gewicht: 3,
    text: "Sie nimmt ein Buch aus dem Regal und blättert darin." },
  { id: "kuehlschrank", name: "In den Kühlschrank schauen", dauer: [6, 12], gewicht: 2,
    text: "Kurz die Tür auf, hineinschauen, wieder zu." },
  { id: "garderobe", name: "An der Garderobe kramen", dauer: [6, 10], gewicht: 1,
    text: "Jacken richten und in den Taschen kramen." },
  { id: "krempel", name: "Krempel-Regale durchsehen", dauer: [10, 20], gewicht: 2,
    text: "Im Keller vor den Regalen stehen und überlegen." },
  { id: "spielregal", name: "Spieleregal anschauen", dauer: [6, 12], gewicht: 1,
    text: "Die Spielepackungen im Dachgeschoss betrachten." },
  { id: "leinen", name: "Jacken und Hundeleinen richten", dauer: [6, 10], gewicht: 1,
    text: "Die Leinen an der Kellerwand zurechtrücken." },
  { id: "sofa", name: "Kurz fernsehen", dauer: [60, 150], gewicht: 3,
    text: "Aufs Sofa setzen; die Fernseh-Routine schaltet ein." },
  { id: "gaming", name: "Eine Runde Videospiel", dauer: [60, 140], gewicht: 2,
    text: "In der Gaming-Ecke spielen." },
  { id: "odin", name: "Odin streicheln", eigen: true, gewicht: 2,
    text: "Zu Odin gehen und ihn streicheln (nur wenn er im Haus ist)." },
  { id: "apollo", name: "Apollo streicheln", eigen: true, gewicht: 2,
    text: "Zu Apollo gehen und ihn streicheln (nur wenn er im Haus ist)." },
  { id: "klavier", name: "Klavier spielen", eigen: true, gewicht: 1,
    text: "Ein Stück am Klavier (ab Türchen 8 im Adventshaus)." },
  { id: "saxophon", name: "Saxophon spielen", eigen: true, gewicht: 1,
    text: "„Paulchen“ auf dem Saxophon." },
  { id: "platten", name: "Platte auflegen", eigen: true, gewicht: 1,
    text: "Plattenspieler an und dazu tanzen (ab Türchen 14 im Adventshaus)." },
  { id: "mikrofon", name: "Ins Mikrofon singen", eigen: true, gewicht: 1,
    text: "Das Froschlied am Mikrofon (ab Türchen 4 im Adventshaus)." },
] as const;

/** Wartezeiten und Anteile (Sekunden). */
export const LEERLAUF_ZEITEN = {
  /** Pause zwischen zwei Leerlauf-Entscheidungen. */
  warten: [25, 70] as const,
  /** Erste Entscheidung nach dem Start oder nach einem Termin. */
  anlauf: [12, 30] as const,
  /** Nach einem Spielerbefehl bleibt Luni so lange bei dessen Ergebnis. */
  pauseNachEingabe: 150,
  /** Anteil der Entscheidungen, bei denen sie stehen bleibt und nur idle ist. */
  idleAnteil: 0.45,
  /** Höchstdauer eines eigenen Ablaufs (Instrument), danach geht es weiter. */
  eigenMax: 240,
} as const;

/* ------------------------------ Zufall --------------------------------- */

export const zufallZwischen = (bereich: readonly [number, number], zufall: () => number = Math.random) =>
  bereich[0] + zufall() * (bereich[1] - bereich[0]);

/** Gewichtete Wahl aus einer Liste; leere Liste → null. */
export function gewichteteWahl<T extends { gewicht: number }>(liste: readonly T[], zufall: () => number = Math.random): T | null {
  const summe = liste.reduce((n, e) => n + e.gewicht, 0);
  if (summe <= 0) return null;
  let r = zufall() * summe;
  for (const e of liste) {
    r -= e.gewicht;
    if (r <= 0) return e;
  }
  return liste[liste.length - 1] ?? null;
}

/** Zufällige Idle-Art. */
export function zufaelligeIdleArt(zufall: () => number = Math.random): IdleArt {
  return IDLE_AKTIONEN[Math.min(IDLE_AKTIONEN.length - 1, Math.floor(zufall() * IDLE_AKTIONEN.length))].art;
}

/* ------------------------------- Texte --------------------------------- */

export function leerlaufAlsText(): string {
  return [
    "IDLE-AKTIONEN (Luni bleibt stehen)",
    ...IDLE_AKTIONEN.map((a) => `• ${a.name} (${a.dauer.toFixed(1)} s) – ${a.text}`),
    "",
    "LEERLAUF-AKTIONEN (Luni geht durchs Haus)",
    ...LEERLAUF_AKTIONEN.map((a) => {
      const dauer = a.dauer ? ` (${a.dauer[0]}–${a.dauer[1]} s)` : a.eigen ? " (eigener Ablauf)" : "";
      return `• ${a.name}${dauer} · Gewicht ${a.gewicht} – ${a.text}`;
    }),
    "",
    "REGELN",
    `• Zwischen zwei Entscheidungen wartet Luni ${LEERLAUF_ZEITEN.warten[0]}–${LEERLAUF_ZEITEN.warten[1]} s.`,
    `• In ${Math.round(LEERLAUF_ZEITEN.idleAnteil * 100)} % der Fälle bleibt sie stehen (Idle), sonst geht sie durchs Haus.`,
    `• Nach einem Befehl des Spielers passiert ${LEERLAUF_ZEITEN.pauseNachEingabe} s lang nichts von selbst.`,
    "• Termine (Essen, Füttern, Auslass, Abend) haben immer Vorrang und unterbrechen den Leerlauf.",
    "• Geschützte Stationen, Türen, Schalter und der Kalender bleiben außen vor.",
  ].join("\n");
}
