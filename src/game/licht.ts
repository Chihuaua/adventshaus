/* =======================================================================
   LICHT-PROBE – warmes Wohnzimmer am Abend

   Drei neue Lichtquellen, die nur additiv über die bereits abgedunkelte
   Szene gelegt werden (der Aufrufer schaltet auf „lighter“). Nichts wird
   übermalt, nichts Bestehendes verändert:

     • Kerzenglimmen am Adventskranz auf dem Couchtisch – ein warmer Schein
       auf Tisch, Wand und Boden, mit ruhigem, deterministischem Flackern.
     • Der Lichtteppich unter der Wohnzimmerlampe auf dem Boden.
     • Fensterlicht: ein weicher, kühler Strahl vom Fenster auf den Boden,
       in dem langsam Staubkörnchen treiben.

   Reine Canvas-Primitive, keine Browser-Spezialitäten, kein Zufall zur
   Laufzeit: Dieselbe Zeit ergibt immer dasselbe Bild (SD-Karten-tauglich
   und auf der Wii nachbaubar). Alle Ausmaße in Bühnen-Einheiten (960×600).
   ======================================================================= */

type C = CanvasRenderingContext2D;

/** Kerzen des Couchtisch-Kranzes: Versatz vom Kranzmittelpunkt, Höhe über dem Tisch. */
const KERZEN: readonly (readonly [number, number])[] = [
  [-19.6, 18.6], [12.6, 21.0], [23.6, 15.6], [-7.8, 18.0],
];

/** Weiches, elliptisches Licht. `staerke` 0 zeichnet nichts. */
function schein(c: C, x: number, y: number, rx: number, ry: number, staerke: number, farbe = "255,206,138") {
  if (!(staerke > 0.002) || !(rx > 0) || !(ry > 0)) return;
  const r = Math.max(rx, ry);
  c.save();
  c.translate(x, y);
  c.scale(rx / r, ry / r);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, `rgba(${farbe},${Math.min(0.34, 0.30 * staerke).toFixed(3)})`);
  g.addColorStop(0.45, `rgba(${farbe},${Math.min(0.18, 0.15 * staerke).toFixed(3)})`);
  g.addColorStop(1, `rgba(${farbe},0)`);
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

/** Ruhiges Flackern der Kerzen (Summe zweier Sinusse, kein Zufall). */
function flackern(t: number, i: number): number {
  return 0.78 + 0.16 * Math.sin(t * 2.7 + i * 1.7) + 0.06 * Math.sin(t * 7.9 + i * 0.9);
}

/**
 * Kerzenglimmen am Adventskranz. (x, y) ist die Tischplatte unter dem Kranz;
 * `staerke` kommt von der Nacht (0 = aus, 1 = volle Abendstimmung).
 */
export function kranzLicht(c: C, x: number, y: number, t: number, staerke: number) {
  if (!(staerke > 0.002)) return;
  // Der warme Schein bleibt bewusst dezent (Tageslicht: nur ein Hauch), sonst
  // überstrahlt er die Stehlampe und die Kalendertafel an der Wand.
  schein(c, x, y - 9, 44, 23, staerke * 0.62);
  schein(c, x, y - 19, 22, 11, staerke * 0.72);
  // Ein Hauch auf der Wand über dem Tisch (der Kranz steht vor der Wand).
  schein(c, x, y - 38, 34, 19, staerke * 0.3);
  // Jede Kerze glimmt für sich, leicht versetzt.
  for (let i = 0; i < KERZEN.length; i++) {
    const [dx, dy] = KERZEN[i];
    schein(c, x + dx, y - dy, 5.6, 5.6, staerke * 0.95 * flackern(t, i));
  }
  // Ein warmer Widerschein auf dem Boden vor dem Tisch.
  schein(c, x, y + 31, 34, 7, staerke * 0.5);
}

/** Lichtteppich unter einer Deckenlampe; (x, boden) ist der Fußpunkt an der Wand. */
export function lampenLichtteppich(c: C, x: number, boden: number, rx: number, ry: number, staerke: number) {
  if (!(staerke > 0.002)) return;
  // Der helle Fußbodenfleck unter der Lampe, dezent.
  schein(c, x, boden - ry * 0.55, rx * 0.86, ry, staerke * 0.85);
  // Der Abstrahl nach oben bleibt ein Hauch (die Stehlampe ist im Zimmerbild schon hell).
  schein(c, x, boden - ry * 1.6, rx * 0.6, ry * 1.4, staerke * 0.35, "241,230,204");
}

/**
 * Kühles Fensterlicht: ein Strahl vom Fenster auf den Boden und der helle
 * Fleck darauf. Im Strahl treiben langsam wenige Staubkörnchen.
 * `fenster` = { x, y, w, h } der Scheibe, `boden` = Fußbodenhöhe.
 */
export function fensterLicht(
  c: C,
  fenster: { x: number; y: number; w: number; h: number },
  boden: number,
  t: number,
  staerke: number,
) {
  if (!(staerke > 0.002)) return;
  // Kurzer Strahl: unten im Fußboden, nicht bis über den Couchtisch.
  const x0 = fenster.x + 5;
  const x1 = fenster.x + fenster.w - 5;
  const y0 = fenster.y + fenster.h - 2;
  if (!(boden > y0 + 4)) return;
  // Der Strahl fällt schräg nach unten links.
  const untenLinks = x0 - 24;
  const untenRechts = x1 - 4;
  const g = c.createLinearGradient(0, y0, 0, boden);
  g.addColorStop(0, `rgba(198,220,255,${(0.14 * staerke).toFixed(3)})`);
  g.addColorStop(0.75, `rgba(198,220,255,${(0.045 * staerke).toFixed(3)})`);
  g.addColorStop(1, "rgba(198,220,255,0)");
  c.save();
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(x0, y0);
  c.lineTo(x1, y0);
  c.lineTo(untenRechts, boden);
  c.lineTo(untenLinks, boden);
  c.closePath();
  c.fill();
  // Der helle Fleck auf dem Fußboden.
  schein(c, (untenLinks + untenRechts) / 2, boden - 3, (untenRechts - untenLinks) / 2 + 4, 6, staerke * 0.55, "198,220,255");
  // Staub im Strahl: fünf Körnchen, langsam abwärts treibend.
  for (let i = 0; i < 5; i++) {
    const p = (t * 0.045 + i * 0.21) % 1;
    const yy = y0 + (boden - y0) * p;
    const mitte = (x0 + x1) / 2 + (untenLinks + untenRechts - x0 - x1) / 2 * ((yy - y0) / (boden - y0));
    const xx = mitte + Math.sin(t * 0.8 + i * 1.3) * 3.5 + (i - 2) * 2.2;
    const a = 0.16 * staerke * Math.sin(p * Math.PI);
    if (a <= 0.004) continue;
    c.fillStyle = `rgba(226,238,255,${a.toFixed(3)})`;
    c.beginPath();
    c.arc(xx, yy, 0.55, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}
