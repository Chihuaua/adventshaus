/* =======================================================================
   HUNDEBELL — zwei verschiedene Bellstimmen, rein synthetisch

   Odin: kleiner und heller, kurze scharfe Bellen (Sägezahn-Kehle).
   Apollo: breit, tiefer, voller Körper, etwas länger (Dreieck-Kehle).

   Jedes Bell ist ein Tonhöhenabfall über einem Klangfilter, dazu ein
   kurzes Maulrauschen mit Formant. Die Werte hier beschreiben nur den
   Klang; ausgelöst werden sie in house.ts / hunde.ts genau beim Öffnen
   des Maules (siehe maulTakt in hunde.ts).
   ======================================================================= */

export type BellHund = "odin" | "apollo";

export interface BellProfil {
  /** Tonhöhe am Anfang und am Ende des Bells (Hz). */
  hoch: number;
  tief: number;
  /** Dauer eines einzelnen Bells (Sekunden). */
  dauer: number;
  /** Klangquelle der Kehle. */
  welle: "sawtooth" | "triangle";
  /** Grenzfrequenz des Klangfilters (Hz): bestimmt die Schärfe. */
  filter: number;
  /** Maulrauschen: Mittenfrequenz und Güte des Bandpasses. */
  maul: number;
  maulGuete: number;
  /** Lautstärke der Kehle und des Maulrauschens. */
  lautstaerke: number;
  rauschen: number;
}

export const HUNDEBELL: Record<BellHund, BellProfil> = {
  odin: {
    hoch: 420, tief: 230, dauer: 0.12, welle: "sawtooth", filter: 1700,
    maul: 1250, maulGuete: 2.4, lautstaerke: 0.075, rauschen: 0.05,
  },
  apollo: {
    hoch: 210, tief: 110, dauer: 0.19, welle: "triangle", filter: 900,
    maul: 520, maulGuete: 1.5, lautstaerke: 0.11, rauschen: 0.07,
  },
};
