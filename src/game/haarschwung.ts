/* =======================================================================
   HAARSCHWUNG – die Haarspitzen haben ein wenig Eigenleben

   Lunis lange Haare hängen wie ein gedämpftes Pendel am Kopf: Geht sie los,
   bleiben die Spitzen kurz zurück; bleibt sie stehen, schwingen sie nach
   vorn durch und pendeln aus. Dasselbe beim Umdrehen und beim Bücken und
   Aufrichten. Im Stand ist die Auslenkung genau null – dann sieht alles
   aus wie zuvor.

   Reine Rechnung ohne Zufall: Zeit, Ort und Blickrichtung rein, eine Zahl
   raus. Keine Browser-Spezialitäten, auf der Wii genauso nachbaubar.
   Einheiten: Figurenraum von drawLuni; „+“ zeigt in Blickrichtung.
   ======================================================================= */

/** Eigenschwingung des Pendels (rad/s) – etwa 1,2 Schwingungen je Sekunde. */
const FEDER = 7.6;
/** Dämpfung (0 = pendelt ewig, 1 = kriecht ohne Überschwingen zurück). */
const DAEMPFUNG = 0.3;
/** Stoß je Änderung der Laufgeschwindigkeit (Bühnenpunkte je Sekunde). */
const TRAEGHEIT = 0.41;
/** Stoß je Radiant Vorbeuge (Bücken und Aufrichten). */
const BEUGE = 20;
/** Beim Umdrehen hängen die Spitzen einen Moment auf der alten Seite nach (Auslenkung). */
const DREHUNG = 1.5;
/** Weiche Obergrenze der Auslenkung (die Haare sind 18 Einheiten lang). */
export const HAARSCHWUNG_MAX = 4.2;
/** Längere Pausen (Tab im Hintergrund, anderer Zeichenweg) beruhigen das Haar sofort. */
const PAUSE = 0.25;
/** Schneller als so (Bühnenpunkte je Sekunde) läuft Luni nie – das ist ein Ruck (z. B. Hinsetzen), kein Schritt. */
const SPRUNG = 320;
/** Weiter als so (Bühnenpunkte in einem Bild) ist ein Ortswechsel – das Haar hängt dann sofort ruhig. */
const WEIT = 40;
/** Rechenschritt des Pendels; macht das Ergebnis unabhängig von der Bildrate. */
const TEILSCHRITT = 1 / 120;

export class Haarschwung {
  /** Auslenkung der Haarspitzen; drawLuni liest sie. */
  schwung = 0;
  /** Vorbeuge der Figur in Radiant; drawLuni trägt sie ein. */
  neigung = 0;
  private aus = 0;
  private tempo = 0;
  private zeit: number | null = null;
  private x = 0;
  private y = 0;
  private blick = 1;
  private lauf = 0;
  private beuge = 0;

  /**
   * Einmal je gezeichnetem Bild aufrufen: Zeit in Sekunden, Ort auf der
   * Bühne und Blickrichtung (+1 / −1). Liefert die neue Auslenkung.
   */
  schritt(zeit: number, x: number, y: number, blick: number): number {
    if (this.zeit !== null && zeit === this.zeit) return this.schwung;
    const dt = this.zeit === null ? -1 : zeit - this.zeit;
    const weg = x - this.x;
    const ortswechsel = !(dt > 0 && dt <= PAUSE) || Math.abs(weg) > WEIT || Math.abs(y - this.y) > WEIT;
    this.zeit = zeit; this.x = x; this.y = y;
    if (ortswechsel) {
      this.aus = 0; this.tempo = 0; this.lauf = 0; this.schwung = 0;
      this.blick = blick; this.beuge = this.neigung;
      return 0;
    }
    if (blick !== this.blick) {
      // Umdrehen: Die Spitzen bleiben im Raum, wo sie waren – also auf der anderen Seite der Figur.
      this.aus = DREHUNG - this.aus; this.tempo = -this.tempo; this.lauf = -this.lauf;
      this.blick = blick;
    }
    // Trägheit: Wird der Kopf schneller oder beugt er sich vor, bleiben die Spitzen zurück.
    // Ein kleiner Ruck ist kein Schritt und zählt als Stehenbleiben.
    const lauf = Math.abs(weg) > SPRUNG * dt ? 0 : weg / dt * blick;
    this.tempo -= TRAEGHEIT * (lauf - this.lauf) + BEUGE * (this.neigung - this.beuge);
    this.lauf = lauf; this.beuge = this.neigung;
    for (let rest = dt; rest > 1e-9; rest -= TEILSCHRITT) {
      const h = Math.min(TEILSCHRITT, rest);
      this.tempo += (-FEDER * FEDER * this.aus - 2 * DAEMPFUNG * FEDER * this.tempo) * h;
      this.aus += this.tempo * h;
    }
    // Ausgependelt: genau null, damit das ruhende Bild unverändert bleibt.
    if (Math.abs(this.aus) < 1e-3 && Math.abs(this.tempo) < 1e-2) { this.aus = 0; this.tempo = 0; }
    this.schwung = HAARSCHWUNG_MAX * Math.tanh(this.aus / HAARSCHWUNG_MAX);
    return this.schwung;
  }
}
