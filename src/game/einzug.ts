import { drawMethanFrog } from "./lieferfrosch";
import { zeichnePostwagen } from "./postfrosch";
import type { WerkzeugArt } from "./audio";

type C = CanvasRenderingContext2D;
type Pt = [number, number];

export const EINZUG_SCHLUESSEL = "lcp1.advent.einzug.v1";
export const EINZUG_DAUER = 30;
export const EINZUG_ANFANG = 6;
export const EINZUG_PLANE_HOCH = EINZUG_ANFANG + 28;
export const EINZUG_PLANE_OBEN = 8;
export const EINZUG_PLANE_HOEHE = 578;
export const EINZUG_WERK_START = EINZUG_ANFANG + 0.12;
/** 15 Sekunden leer sichtbar: erst schaut Luni, der Wagen kommt in den letzten sechs Sekunden an. */
export const EINZUG_LEER_DAUER = 15;
export const EINZUG_VORLAUF = EINZUG_LEER_DAUER - EINZUG_ANFANG;
export const EINZUG_ENDE = EINZUG_VORLAUF + EINZUG_ANFANG + EINZUG_DAUER;
export const EINZUG_LUNI_START = 220;
export const EINZUG_FROSCH_GANG = 0.75;
const TAU = Math.PI * 2;
const PARK = -14;
const BODEN = 452;
const TUR = { x: 135, y: 366, w: 52, h: 82 };

export type EinzugPhase = "bereit" | "lauf" | "geschenk" | "fertig";
export interface EinzugStand { v: 1; phase: EinzugPhase; t: number; kranz: boolean; }
export interface EinzugRaum {
  id: string;
  name: string;
  x: number;
  y: number;
  breite: number;
  werkzeug: WerkzeugArt;
  takt: number;
}

/** Neun identische Helfer: genau einer in jedem Arbeitsbereich, Treppenhaus inklusive. */
export const EINZUG_RAEUME: readonly EinzugRaum[] = [
  { id: "flur", name: "Flur", x: 212, y: 448, breite: 20, werkzeug: "hochdruck", takt: 1.65 },
  { id: "wohnzimmer", name: "Wohnzimmer", x: 390, y: 448, breite: 42, werkzeug: "hammer", takt: 1.2 },
  { id: "kueche", name: "Küche", x: 660, y: 448, breite: 43, werkzeug: "akku", takt: 1.45 },
  { id: "schlafzimmer", name: "Schlafzimmer", x: 360, y: 324, breite: 36, werkzeug: "kettensaege", takt: 1.8 },
  { id: "badezimmer", name: "Badezimmer", x: 590, y: 324, breite: 32, werkzeug: "bohrer", takt: 1.55 },
  { id: "gaming", name: "Gaming-Zimmer", x: 370, y: 200, breite: 45, werkzeug: "pinsel", takt: 1.7 },
  { id: "musik", name: "Musikzimmer", x: 645, y: 200, breite: 38, werkzeug: "schweiss", takt: 1.9 },
  { id: "treppenhaus", name: "Treppenhaus", x: 760, y: 390, breite: 18, werkzeug: "kleber", takt: 1.65 },
  { id: "keller", name: "Keller", x: 650, y: 572, breite: 55, werkzeug: "pressluft", takt: 1.25 },
];

/** Möbelstationen, die vor der Enthüllung nicht anklickbar sind. */
export const EINZUG_MOEBEL = new Set([
  "garderobe", "buecher", "sofa", "tv_e", "tv_d", "kaffee", "tee", "herd", "esstisch", "tabak",
  "bett", "nachttisch", "kleiderschrank", "spiegelschrank", "buerste", "brille", "dusche", "gaming",
  "gol_game", "flauschi_modul", "spielregal", "klavier", "saxophon", "platten", "mikrofon", "gitarre",
  "krempel", "raucherstuhl", "aschenbecher", "eimer", "xmaskiste", "lavalampe", "kerzen", "koffer",
]);

const k = (v: number) => Math.max(0, Math.min(1, v));
const weich = (v: number) => { const n = k(v); return n * n * (3 - 2 * n); };
const lerp = (a: number, b: number, v: number) => a + (b - a) * v;
const werkStart = (i: number) => EINZUG_WERK_START + i * 0.14;
const helferStart = (i: number) => EINZUG_ANFANG + 0.35 + i * 0.12;
const helferEnde = (i: number) => 30.8 + i * 0.18 - (EINZUG_WEGE[i] ? wegDauer(EINZUG_WEGE[i]) : 0);

/** Ein Weg beschreibt echte Übergänge, nicht einen Sprung zum Zielraum. */
export interface EinzugWegpunkt { x: number; y: number; tuer?: "haus" | "keller" | "schleuse" | "raum"; }
const HAUS_EINGANG: EinzugWegpunkt = { x: 161, y: 448, tuer: "haus" };
const KELLER_TREPPE: EinzugWegpunkt = { x: 523, y: 448, tuer: "keller" };
const KELLER_FUSS: EinzugWegpunkt = { x: 413, y: 572 };
const KELLER_SCHLEUSE: EinzugWegpunkt = { x: 590, y: 572, tuer: "schleuse" };
const TREPPE_OG: EinzugWegpunkt = { x: 818, y: 448 };
const TREPPE_OG_OBEN: EinzugWegpunkt = { x: 694, y: 324 };
const TREPPE_DG: EinzugWegpunkt = { x: 136, y: 324 };
const TREPPE_DG_OBEN: EinzugWegpunkt = { x: 264, y: 200 };
const WOHNZIMMER_TUER: EinzugWegpunkt = { x: 250, y: 448, tuer: "raum" };
const KUECHE_TUER: EinzugWegpunkt = { x: 560, y: 448, tuer: "raum" };
const SCHLAFZIMMER_TUER: EinzugWegpunkt = { x: 270, y: 324, tuer: "raum" };
const BADEZIMMER_TUER: EinzugWegpunkt = { x: 490, y: 324, tuer: "raum" };
const MUSIKZIMMER_TUER: EinzugWegpunkt = { x: 530, y: 200, tuer: "raum" };

/** Durchlaufpunkte je Helfer: zuerst Haustür, dann vorhandene Treppen und die sichtbaren Türen. */
export const EINZUG_WEGE: readonly (readonly EinzugWegpunkt[])[] = [
  [HAUS_EINGANG, { x: 190, y: 448 }, { x: 212, y: 448 }],
  [HAUS_EINGANG, WOHNZIMMER_TUER, { x: 320, y: 448 }, { x: 390, y: 448 }],
  [HAUS_EINGANG, WOHNZIMMER_TUER, KUECHE_TUER, { x: 660, y: 448 }],
  [HAUS_EINGANG, WOHNZIMMER_TUER, KUECHE_TUER, TREPPE_OG, TREPPE_OG_OBEN, BADEZIMMER_TUER, { x: 360, y: 324 }],
  [HAUS_EINGANG, WOHNZIMMER_TUER, KUECHE_TUER, TREPPE_OG, TREPPE_OG_OBEN, BADEZIMMER_TUER, { x: 590, y: 324 }],
  [HAUS_EINGANG, WOHNZIMMER_TUER, KUECHE_TUER, TREPPE_OG, TREPPE_OG_OBEN, BADEZIMMER_TUER, SCHLAFZIMMER_TUER, TREPPE_DG, TREPPE_DG_OBEN, { x: 370, y: 200 }],
  [HAUS_EINGANG, WOHNZIMMER_TUER, KUECHE_TUER, TREPPE_OG, TREPPE_OG_OBEN, BADEZIMMER_TUER, SCHLAFZIMMER_TUER, TREPPE_DG, TREPPE_DG_OBEN, MUSIKZIMMER_TUER, { x: 645, y: 200 }],
  [HAUS_EINGANG, WOHNZIMMER_TUER, KUECHE_TUER, TREPPE_OG, { x: 760, y: 390 }],
  [HAUS_EINGANG, WOHNZIMMER_TUER, { x: 410, y: 448 }, KELLER_TREPPE, KELLER_FUSS, KELLER_SCHLEUSE, { x: 650, y: 572 }],
];

/** Etwas schneller als normal, damit der Weg sichtbar, aber nicht langatmig ist. */
const WEGE_TEMPO = 240;
const WEGE_PAUSE = 0.08;
const wegDauer = (weg: readonly EinzugWegpunkt[]) => {
  let d = 0;
  for (let j = 1; j < weg.length; j++) {
    const a = weg[j - 1], b = weg[j];
    d += Math.hypot(b.x - a.x, b.y - a.y) / WEGE_TEMPO + (a.tuer || b.tuer ? WEGE_PAUSE * 2 : WEGE_PAUSE);
  }
  return d;
};
const HELFER_ANKUNFT: readonly number[] = EINZUG_WEGE.map((weg, i) => helferStart(i) + wegDauer(weg));

/** Interpoliert auf den vorhandenen Treppen, ohne über Wände oder durch Türen zu springen. */
export function einzugWeg(i: number, t: number) {
  const weg = EINZUG_WEGE[i];
  if (!weg) return null;
  const start = helferStart(i), ende = helferEnde(i);
  const dauerGesamt = wegDauer(weg);
  if (t < start || t >= ende + dauerGesamt) return null;
  const zurueck = t >= ende;
  const punkte = zurueck ? [...weg].reverse() : weg;
  let rest = zurueck ? t - ende : t - start;
  for (let j = 1; j < punkte.length; j++) {
    const a = punkte[j - 1], b = punkte[j];
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const dauer = dist / WEGE_TEMPO + (a.tuer || b.tuer ? WEGE_PAUSE * 2 : WEGE_PAUSE);
    if (rest <= dauer) {
      const p = k((rest - (a.tuer || b.tuer ? WEGE_PAUSE : 0)) / (dist / WEGE_TEMPO));
      return { x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p), face: (b.x >= a.x ? 1 : -1) as 1 | -1,
        tuer: a.tuer ?? b.tuer ?? null, zurueck, p, segment: j };
    }
    rest -= dauer;
  }
  return null;
}

/** Position und Tätigkeit eines Helfers: mehr Bewegung, aber innerhalb seines eigenen Arbeitsbereichs. */
export function einzugHelfer(i: number, t: number) {
  const r = EINZUG_RAEUME[i];
  if (!r) return null;
  const ankunft = HELFER_ANKUNFT[i];
  const q = t - ankunft;
  if (q < 0 || t >= helferEnde(i)) return null;
  const w = q * (i % 2 ? 3 : 3.4) + i * 1.7;
  const hin = Math.sin(w);
  const bewegung = Math.cos(w);
  const breite = r.breite * (0.78 + 0.17 * Math.abs(Math.sin(q * 1.1 + i)));
  let x = r.x + hin * breite;
  if (r.id === "kueche") x = Math.min(690, x);
  if (r.id === "flur") x = Math.min(237, x);
  if (r.id === "treppenhaus") x = Math.max(742, Math.min(790, x));
  const y = r.id === "treppenhaus" ? x - 370 : r.y;
  return {
    x, y, face: (bewegung >= 0 ? 1 : -1) as 1 | -1,
    bewegt: Math.abs(bewegung) > 0.22, arbeitet: q > 0.15 && Math.floor(q / 1.6) % 4 !== 3,
    traegt: Math.floor(q / 2.4) % 3 === 2, werkzeug: r.werkzeug, q,
  };
}

/** Der Bote flitzt durch die offenen Wege und Treppen, ohne einen weiteren Helfer zu erfinden. */
export function einzugBote(t: number) {
  if (t < 8 || t >= 31.6) return null;
  const weg: readonly Pt[] = [[175, 448], [350, 448], [600, 448], [818, 448], [694, 324], [590, 324], [360, 324],
    [136, 324], [264, 200], [645, 200], [264, 200], [136, 324], [694, 324], [818, 448], [600, 448], [350, 448], [160, 448]];
  const dauer = 1.45, ab = Math.max(0, t - 8), i = Math.min(weg.length - 2, Math.floor(ab / dauer));
  const a = weg[i], b = weg[i + 1], p = weich((ab - i * dauer) / dauer);
  return { x: lerp(a[0], b[0], p), y: lerp(a[1], b[1], p), face: (b[0] >= a[0] ? 1 : -1) as 1 | -1,
    bewegt: p > 0.08 && p < 0.92, werkzeug: (i % 3 === 0 ? "massband" : i % 3 === 1 ? "schrauber" : "hammer") as WerkzeugArt };
}

/** Lunis langsamer Rundgang: Flur, Wohnzimmer, Küche, Treppenhaus; Tempo exakt die Hälfte. */
export function einzugRundgang(t: number, normalTempo = 80) {
  const tempo = Math.max(1, normalTempo / 2), restMax = EINZUG_LEER_DAUER;
  let rest = Math.max(0, Math.min(restMax, t)), x = EINZUG_LUNI_START;
  const pause = 0.8;
  const raum = (v: number) => v < 250 ? "Flur" : v < 560 ? "Wohnzimmer" : v < 694 ? "Küche" : "Treppenhaus";
  if (rest < pause) return { x, face: -1 as const, moving: false, raum: raum(x) };
  rest -= pause;
  for (const ziel of [350, 600, 720]) {
    const dauer = Math.abs(ziel - x) / tempo;
    if (rest < dauer) {
      const position = lerp(x, ziel, rest / dauer);
      return { x: position, face: 1 as const, moving: true, raum: raum(position) };
    }
    rest -= dauer; x = ziel;
    if (rest < pause) return { x, face: (ziel === 350 ? -1 : 1) as 1 | -1, moving: false, raum: raum(x) };
    rest -= pause;
  }
  return { x, face: 1 as const, moving: false, raum: raum(x) };
}

/** Eigenes Einzugs-Modul: keine DOM- oder Speicherzugriffe, nur Takt und Canvas. */
export class Einzug {
  phase: EinzugPhase = "bereit";
  t = 0;
  kranz = false;
  private naechster: number[] = EINZUG_RAEUME.map((_r, i) => werkStart(i));

  /** Die Möbel liegen schon unter der Plane, sobald sie hochgezogen wird – nie erst am Ende. */
  get moebelDa() { return this.phase === "geschenk" || this.phase === "fertig" || (this.phase === "lauf" && this.szeneT >= EINZUG_PLANE_HOCH - 1e-6); }
  get leer() { return !this.moebelDa; }
  get aktiv() { return this.phase === "lauf"; }
  get szeneT() { return Math.max(0, this.t - EINZUG_VORLAUF); }
  get planeUnterkante() { return EINZUG_PLANE_OBEN + EINZUG_PLANE_HOEHE * this.plane; }
  get plane() {
    if (this.phase !== "lauf") return 0;
    const t = this.szeneT;
    if (t <= EINZUG_ANFANG + 1e-6) return 0;
    if (t < EINZUG_ANFANG + 2) return weich((t - EINZUG_ANFANG) / 2);
    if (t < EINZUG_PLANE_HOCH) return 1;
    return 1 - weich((t - EINZUG_PLANE_HOCH) / 2);
  }
  get tuer() {
    if (this.phase !== "lauf") return 0;
    const t = this.szeneT;
    const a = weich((t - 4.4) / 0.4) * (1 - weich((t - 12.8) / 0.5));
    const b = weich((t - 30.8) / 0.4) * (1 - weich((t - 33.0) / 0.4));
    return Math.max(a, b);
  }
  tuerOffen(id: "haus" | "keller" | "schleuse" | "raum") {
    if (id === "haus") return this.tuer;
    const t = this.szeneT;
    for (let i = 0; i < EINZUG_WEGE.length; i++) {
      const w = einzugWeg(i, t);
      if (w?.tuer === id) return 1;
    }
    return 0;
  }
  get seite() {
    if (this.phase !== "lauf") return 0;
    const t = this.szeneT;
    return weich((t - 6.8) / 0.7) * (1 - weich((t - 33.0) / 0.6));
  }

  start() {
    this.phase = "lauf";
    this.t = 0;
    this.kranz = false;
    this.naechster = EINZUG_RAEUME.map((_r, i) => werkStart(i));
  }

  fertig(kranz = false) {
    this.phase = "fertig";
    this.t = EINZUG_ENDE;
    this.kranz = kranz;
  }

  geschenkFertig() { this.fertig(true); }

  stand(): EinzugStand { return { v: 1, phase: this.phase, t: this.t, kranz: this.kranz }; }

  wiederherstellen(s: EinzugStand | null) {
    if (!s || s.v !== 1 || !["bereit", "lauf", "geschenk", "fertig"].includes(s.phase)) return false;
    this.phase = s.phase;
    this.t = Number.isFinite(s.t) ? k(s.t / EINZUG_ENDE) * EINZUG_ENDE : 0;
    this.kranz = !!s.kranz;
    if (this.phase === "geschenk" || this.phase === "fertig") this.t = EINZUG_ENDE;
    if (this.phase === "lauf" && this.t >= EINZUG_ENDE) this.phase = "geschenk";
    this.naechster = EINZUG_RAEUME.map((_r, i) => Math.max(this.szeneT + 0.08, werkStart(i)));
    return true;
  }

  tick(dt: number): WerkzeugArt[] {
    if (this.phase !== "lauf" || !Number.isFinite(dt) || dt <= 0) return [];
    const vorher = this.szeneT;
    this.t = Math.min(EINZUG_ENDE, this.t + dt);
    if (Math.abs(this.t - EINZUG_LEER_DAUER) < 1e-6) this.t = EINZUG_LEER_DAUER;
    if (EINZUG_ENDE - this.t < 1e-6) this.t = EINZUG_ENDE;
    const jetzt = this.szeneT;
    const ger = [] as WerkzeugArt[];
    if (vorher < EINZUG_ANFANG && jetzt >= EINZUG_ANFANG) ger.push("plane");
    if (vorher < EINZUG_PLANE_HOCH && jetzt >= EINZUG_PLANE_HOCH) ger.push("plane");
    const anlauf = [["hammer", 0.18], ["saege", 0.46], ["pressluft", 0.78], ["bohrer", 1.06], ["hochdruck", 1.3]] as const;
    for (const [art, ab] of anlauf) {
      if (vorher < EINZUG_ANFANG + ab && jetzt >= EINZUG_ANFANG + ab) ger.push(art);
    }
    for (let i = 0; i < EINZUG_RAEUME.length; i++) {
      const r = EINZUG_RAEUME[i];
      if (jetzt < werkStart(i) || jetzt >= 31.8) continue;
      if (jetzt >= this.naechster[i]) {
        ger.push(r.werkzeug);
        this.naechster[i] = jetzt + Math.max(0.65, r.takt * 0.55);
      }
    }
    if (this.t >= EINZUG_ENDE) this.phase = "geschenk";
    return ger;
  }

  /** Wagen, Bote und die neun Helfer vor dem Haus. Der Hausbereich selbst bleibt durch die Tür sichtbar. */
  drawAussen(c: C, sky: CanvasImageSource, festlich = false) {
    if (this.phase !== "lauf" || this.t < EINZUG_VORLAUF) return;
    const t = this.szeneT;
    c.save(); c.beginPath(); c.rect(0, 0, 98, 600); c.clip();
    const fahr = t < 4.2 ? lerp(-134, PARK, weich(t / 4.2)) : PARK;
    zeichnePostwagen(c, fahr, BODEN, {
      schiebe: this.seite, fahrerTuer: weich((t - 4.2) / 0.35) * (1 - weich((t - 4.6) / 0.4)),
      rad: (fahr + 134) / 7, festlich, t, paketImWagen: false, fahrerSichtbar: t < 4.3 || t >= 32.4,
    });
    if (t >= 4.5 && t < 5.3) {
      const p = weich((t - 4.5) / 0.8);
      this.frosch(c, lerp(64, 160, p), BODEN + 2, t, 1, p < 0.98 ? "run" : "stand", 0.68);
    }
    for (let i = 0; i < 9; i++) {
      const p = this.hilfeWeg(i, t);
      if (p !== null && p.x < 98) this.frosch(c, p.x, BODEN + 2, t + i * 0.11, p.face, "run", 0.67);
    }
    if (t >= 31.6 && t < 32.4) {
      const p = weich((t - 31.6) / 0.8);
      this.frosch(c, lerp(160, 60, p), BODEN + 2, t, -1, "run", 0.68);
    }
    c.restore();

    // Türöffnung: die Frösche verschwinden nicht in der Wand, sondern gehen wirklich hinein/hinaus.
    if (this.tuer > 0.01) {
      c.save(); c.beginPath(); c.rect(TUR.x, TUR.y, TUR.w, TUR.h); c.clip();
      c.drawImage(sky, 0, 0, 960, 600);
      c.fillStyle = "#e8eff6"; c.fillRect(TUR.x, 440, TUR.w, 8);
      c.fillStyle = "#ffffff"; c.fillRect(TUR.x, 440, TUR.w, 1.5);
      if (t >= 4.5 && t < 5.3) {
        const p = weich((t - 4.5) / 0.8);
        this.frosch(c, lerp(64, 160, p), 448, t, 1, "run", 0.68);
      }
      for (let i = 0; i < 9; i++) {
        const p = this.hilfeWeg(i, t);
        if (p !== null && p.x >= 130 && p.x < 190) this.frosch(c, p.x, 448, t + i * 0.11, p.face, "run", 0.67);
      }
      if (t >= 31.6 && t < 32.4) {
        const p = weich((t - 31.6) / 0.8);
        this.frosch(c, lerp(160, 60, p), 448, t, -1, "run", 0.68);
      }
      const blatt = TUR.w * (1 - 0.8 * this.tuer);
      c.fillStyle = "#6e4a2f"; c.fillRect(TUR.x, TUR.y, blatt, TUR.h);
      c.fillStyle = "#5a3b25"; c.fillRect(TUR.x + blatt * 0.1, TUR.y + 6, blatt * 0.8, 32);
      c.fillRect(TUR.x + blatt * 0.1, TUR.y + 44, blatt * 0.8, 32);
      c.fillStyle = "rgba(0,0,0,.3)"; c.fillRect(TUR.x + blatt - 1.6, TUR.y, 1.6, TUR.h);
      c.restore();
    }
    // Der Bote geht sichtbar über die Schwelle in den Flur, bevor die Plane herunterkommt.
    if (t >= 5.3 && t < 6.0) {
      const p = weich((t - 5.3) / 0.7);
      c.save(); c.beginPath(); c.rect(TUR.x, TUR.y, 72, TUR.h); c.clip();
      this.frosch(c, lerp(160, 205, p), 448, t, 1, "run", 0.68); c.restore();
    }
    // Eine gemeinsame große Kiste: die beiden ersten Helfer tragen sie zusammen.
    if (t >= 7.3 && t < 8.6) {
      const a = this.hilfeWeg(0, t)?.x ?? (t < 7.3 ? 30 : 160);
      const b = this.hilfeWeg(1, t)?.x ?? (t < 7.48 ? 30 : 160);
      const x = (a + b) / 2;
      if (x < 98 || x > 132) {
        c.save(); if (x >= 98) { c.beginPath(); c.rect(TUR.x, TUR.y, TUR.w, TUR.h); c.clip(); }
        this.kiste(c, x + 6, BODEN - 16, 1.15);
        c.restore();
      }
    }
  }

  /** Plane über dem Haus, mit einer Türlücke, solange die Helfer herein- oder hinausgehen. */
  drawPlane(c: C) {
    const deck = this.plane;
    if (deck <= 0.001) return;
    const t = this.szeneT;
    c.save();
    c.beginPath();
    c.moveTo(86, 128); c.lineTo(470, 22); c.lineTo(854, 128); c.lineTo(842, 586);
    c.lineTo(350, 586); c.lineTo(350, 460); c.lineTo(98, 460); c.lineTo(98, 128); c.closePath();
    if (this.tuer > 0.05) c.rect(TUR.x, TUR.y, TUR.w, TUR.h);
    c.clip(this.tuer > 0.05 ? "evenodd" : "nonzero");
    c.beginPath(); c.rect(86, EINZUG_PLANE_OBEN, 768, EINZUG_PLANE_HOEHE * deck); c.clip();
    const g = c.createLinearGradient(0, 24, 0, 586);
    g.addColorStop(0, "#e7d8b8"); g.addColorStop(0.5, "#d8c39d"); g.addColorStop(1, "#baa17a");
    c.fillStyle = g; c.fillRect(86, 8, 768, 578);
    c.fillStyle = "rgba(80,61,37,.11)";
    for (let x = 98; x < 842; x += 34) c.fillRect(x, 8, 2, 578);
    c.strokeStyle = "rgba(73,57,38,.17)"; c.lineWidth = 1;
    for (const y of [200, 324, 448]) { c.beginPath(); c.moveTo(100, y); c.lineTo(838, y); c.stroke(); }
    for (const [x, y0, y1] of [[250, 324, 448], [560, 324, 448], [490, 200, 324], [530, 35, 200], [590, 448, 572]]) {
      c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.stroke();
    }
    c.fillStyle = "rgba(66,52,34,.09)"; c.fillRect(100, 568, 730, 12);
    c.fillStyle = "rgba(77,60,37,.16)"; c.fillRect(98, 8, 742, 8);
    c.fillStyle = "#7e6848"; c.fillRect(98, 9, 742, 2);
    c.fillStyle = "#e3bd6b"; c.fillRect(102, 12, 6, 6); c.fillRect(830, 12, 6, 6);
    // Der untere Saum zieht mit hoch: die Einrichtung darunter ist bereits gezeichnet.
    const kante = this.planeUnterkante;
    if (deck > 0.01 && deck < 1) {
      c.fillStyle = "rgba(62,46,28,.28)"; c.fillRect(98, kante - 4, 742, 4);
      c.strokeStyle = "rgba(255,236,193,.75)"; c.lineWidth = 1.2; c.beginPath();
      c.moveTo(98, kante - 3); c.quadraticCurveTo(470, kante - 6, 840, kante - 3); c.stroke();
    }

    for (let i = 0; i < EINZUG_RAEUME.length; i++) {
      const w = einzugWeg(i, t);
      if (w) {
        if (w.tuer === "raum") {
          const rechts = w.face > 0, x = w.x, y = w.y;
          c.save(); c.strokeStyle = "rgba(62,49,36,.75)"; c.lineWidth = 2;
          c.beginPath(); c.moveTo(x, y - 78); c.lineTo(x + (rechts ? 15 : -15), y - 73); c.lineTo(x + (rechts ? 15 : -15), y - 7); c.lineTo(x, y - 4); c.stroke(); c.restore();
        }
        this.schattenFrosch(c, w.x, w.y, t + i * 0.27, w.face, false, EINZUG_RAEUME[i].werkzeug, true, w.segment < 4 && !w.zurueck);
        continue;
      }
      const h = einzugHelfer(i, t);
      if (!h) continue;
      this.schattenFrosch(c, h.x, h.y, t + i * 0.27, h.face, h.arbeitet, h.werkzeug, h.bewegt, h.traegt);
      if (h.arbeitet) this.staub(c, h.x, h.y, t, i);
    }
    // Luni hilft im Treppenhaus: kleiner Schatten mit langen Haaren und einer Schraube in der Hand.
    if (t > 9.4 && t < 31.5) this.luni(c, 720 + Math.sin(t * 0.65) * 8, 448, t);
    // Der Bote flitzt über die Treppen und schaut in mehreren Räumen nach dem Rechten.
    const bote = einzugBote(t);
    if (bote) this.schattenFrosch(c, bote.x, bote.y, t * 1.5, bote.face, true, bote.werkzeug, bote.bewegt, false);
    c.restore();
  }

  private hilfeWeg(i: number, t: number): { x: number; face: 1 | -1 } | null {
    const ein = 7.3 + i * 0.18;
    if (t >= ein && t < ein + EINZUG_FROSCH_GANG) return { x: lerp(30, 160, weich((t - ein) / EINZUG_FROSCH_GANG)), face: 1 };
    const raus = 30.8 + i * 0.18;
    if (t >= raus && t < raus + EINZUG_FROSCH_GANG) return { x: lerp(160, 30, weich((t - raus) / EINZUG_FROSCH_GANG)), face: -1 };
    return null;
  }

  private frosch(c: C, x: number, y: number, t: number, face: 1 | -1, pose: "run" | "walk" | "stand", scale: number) {
    c.save(); c.translate(x, y); c.scale(face, 1);
    drawMethanFrog(c, 0, 0, { t, pose, walk: t * (pose === "run" ? 11.5 : 6.2), scale, shadow: true, expr: "friendly", edit: {} });
    c.restore();
  }

  private kiste(c: C, x: number, y: number, s = 1) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = "rgba(35,26,18,.25)"; c.beginPath(); c.ellipse(0, 3, 17, 3.4, 0, 0, TAU); c.fill();
    c.fillStyle = "#9f683c"; c.beginPath(); c.roundRect(-16, -20, 32, 22, 2); c.fill();
    c.fillStyle = "#d1a06b"; c.fillRect(-16, -20, 32, 3.4); c.fillRect(-16, -3, 32, 3.5);
    c.fillStyle = "#bb8551"; c.fillRect(-13, -16, 26, 12);
    c.fillStyle = "#7c5031"; c.fillRect(-13, -13, 26, 1.1); c.fillRect(-13, -7, 26, 1.1);
    c.fillStyle = "#f1d49b"; c.fillRect(-2, -20, 4, 22);
    c.fillStyle = "#523e2b"; c.fillRect(-1, -12, 2, 3);
    c.restore();
  }

  private schattenFrosch(c: C, x: number, y: number, t: number, face: 1 | -1, arbeitet: boolean, werkzeug: WerkzeugArt, bewegt = false, traegt = false) {
    c.save(); c.translate(x, y); c.scale(face, 1);
    const beweg = Math.sin(t * 13.5) * 3.2;
    if (bewegt) {
      c.strokeStyle = "rgba(48,43,33,.24)"; c.lineWidth = 1.2; c.lineCap = "round";
      c.beginPath(); c.moveTo(-13, -22); c.lineTo(-23, -22); c.moveTo(-15, -15); c.lineTo(-28, -15); c.moveTo(-12, -8); c.lineTo(-20, -8); c.stroke();
    }
    if (traegt) {
      c.fillStyle = "rgba(44,39,30,.68)"; c.fillRect(-20, -26, 17, 4); c.fillRect(-18, -23, 3, 7);
    }
    c.fillStyle = "rgba(47,44,35,.18)"; c.beginPath(); c.ellipse(0, 2, 13, 2.8, 0, 0, TAU); c.fill();
    c.strokeStyle = "rgba(44,43,34,.76)"; c.lineCap = "round"; c.lineJoin = "round"; c.lineWidth = 4.2;
    c.beginPath(); c.moveTo(-4, -15); c.lineTo(-7 + beweg, -8); c.lineTo(-10 + beweg, -1); c.moveTo(4, -15); c.lineTo(8 - beweg, -8); c.lineTo(11 - beweg, -1); c.stroke();
    c.fillStyle = "rgba(44,43,34,.8)"; c.beginPath(); c.ellipse(0, -23, 8.5, 12, 0, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(0, -40, 11, 8.3, 0, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(-5, -47, 3.8, 4.2, 0, 0, TAU); c.ellipse(5, -47, 3.8, 4.2, 0, 0, TAU); c.fill();
    c.fillStyle = "rgba(31,31,29,.86)"; c.beginPath(); c.moveTo(-10, -46); c.quadraticCurveTo(-8, -53, 3, -52); c.quadraticCurveTo(10, -51, 12, -47); c.closePath(); c.fill();
    c.fillRect(-11, -47, 25, 2.3);
    c.strokeStyle = "rgba(44,43,34,.78)"; c.lineWidth = 3.2;
    c.beginPath(); c.moveTo(-6, -29); c.lineTo(-11, -22); c.lineTo(-9, -17); c.stroke();
    const hand: Pt = arbeitet ? [13 + Math.sin(t * 9) * 3, -26 + Math.sin(t * 13) * 4] : [11, -23];
    c.beginPath(); c.moveTo(6, -29); c.lineTo(11, -23); c.lineTo(hand[0], hand[1]); c.stroke();
    this.werkzeug(c, hand, werkzeug, t, arbeitet);
    c.restore();
  }

  private staub(c: C, x: number, y: number, t: number, i: number) {
    const v = (t * 1.6 + i * 0.37) % 1;
    c.save(); c.globalAlpha *= (1 - v) * 0.38;
    c.fillStyle = "#f8e7bb";
    for (let j = 0; j < 3; j++) {
      const a = (j - 1) * 0.8 + i;
      c.beginPath(); c.arc(x + Math.cos(a) * (6 + v * 14), y - 3 - v * (9 + j * 3), 0.65 + j * 0.25, 0, TAU); c.fill();
    }
    c.restore();
  }

  private luni(c: C, x: number, y: number, t: number) {
    c.save(); c.translate(x, y);
    c.fillStyle = "rgba(47,44,35,.18)"; c.beginPath(); c.ellipse(0, 2, 11, 2.8, 0, 0, TAU); c.fill();
    c.fillStyle = "rgba(44,43,34,.72)"; c.beginPath(); c.ellipse(0, -27, 8, 13, 0, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(-1, -43, 9, 10, 0, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(-8, -45); c.quadraticCurveTo(-15, -30, -10, -20); c.quadraticCurveTo(-4, -16, 1, -20); c.lineTo(6, -43); c.closePath(); c.fill();
    c.strokeStyle = "rgba(44,43,34,.78)"; c.lineWidth = 3.6; c.lineCap = "round";
    c.beginPath(); c.moveTo(-4, -16); c.lineTo(-5, -1); c.moveTo(4, -16); c.lineTo(6, -1); c.stroke();
    c.beginPath(); c.moveTo(-6, -29); c.lineTo(-12, -23); c.lineTo(-10, -17); c.moveTo(6, -29); c.lineTo(11, -23); c.lineTo(15, -28 + Math.sin(t * 4) * 2); c.stroke();
    c.strokeStyle = "rgba(50,45,34,.85)"; c.lineWidth = 1.3; c.beginPath(); c.moveTo(15, -28); c.lineTo(18, -31); c.stroke();
    c.restore();
  }

  private werkzeug(c: C, hand: Pt, art: WerkzeugArt, t: number, aktiv: boolean) {
    const [x, y] = hand;
    c.save(); c.translate(x, y); c.strokeStyle = "rgba(34,32,28,.92)"; c.fillStyle = "rgba(34,32,28,.92)"; c.lineCap = "round"; c.lineJoin = "round"; c.lineWidth = 2;
    const schlag = aktiv ? Math.sin(t * 15) : 0;
    if (art === "hammer") {
      c.rotate(-0.35 + schlag * 0.8); c.beginPath(); c.moveTo(0, 5); c.lineTo(0, -12); c.stroke(); c.fillRect(-7, -14, 14, 5);
      if (aktiv && schlag < -0.4) { c.strokeStyle = "#fff2bc"; c.lineWidth = 1; c.beginPath(); c.moveTo(-7, 1); c.lineTo(-13, -3); c.moveTo(-8, 3); c.lineTo(-14, 3); c.moveTo(-5, 1); c.lineTo(-9, 7); c.stroke(); }
    } else if (art === "saege") {
      c.rotate(-0.15 + schlag * 0.18); c.beginPath(); c.moveTo(-9, -3); c.lineTo(12, -3); c.stroke();
      for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(-7 + i * 3, -3); c.lineTo(-5.5 + i * 3, 1); c.lineTo(-4 + i * 3, -3); c.stroke(); }
      c.beginPath(); c.moveTo(-8, -3); c.lineTo(-11, -9); c.lineTo(-6, -11); c.lineTo(-3, -5); c.stroke();
      if (aktiv && schlag > 0.3) { c.strokeStyle = "#f5dca4"; c.lineWidth = 0.8; c.beginPath(); c.moveTo(12, -1); c.lineTo(16, 2); c.moveTo(11, 2); c.lineTo(15, 5); c.stroke(); }
    } else if (art === "kettensaege") {
      c.rotate(-0.25 + schlag * 0.1); c.fillRect(-6, -8, 11, 8); c.fillRect(-3, -1, 3, 7);
      c.strokeStyle = "rgba(34,32,28,.92)"; c.lineWidth = 2; c.beginPath(); c.roundRect(4, -8, 18, 6, 3); c.stroke();
      for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(7 + i * 3, -8); c.lineTo(8 + i * 3, -10); c.stroke(); }
      if (aktiv) { c.strokeStyle = "#ffe7aa"; c.lineWidth = 1; c.beginPath(); c.moveTo(18, -2); c.lineTo(24, 1); c.moveTo(20, -5); c.lineTo(26, -5); c.stroke(); }
    } else if (art === "schweiss") {
      c.fillRect(-4, -8, 8, 12); c.beginPath(); c.moveTo(3, -6); c.lineTo(13, -12); c.stroke();
      c.strokeStyle = "#fff1a1"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(13, -12); c.lineTo(18, -16); c.stroke();
      if (aktiv) for (let i = 0; i < 5; i++) { const a = i * 1.2 + t * 8; c.beginPath(); c.moveTo(18, -16); c.lineTo(18 + Math.cos(a) * 7, -16 + Math.sin(a) * 7); c.stroke(); }
    } else if (art === "akku" || art === "bohrer") {
      c.rotate(-0.15); c.fillRect(-3, -8, 11, 7); c.fillRect(-3, -1, 4, 9); c.fillRect(8, -6, 8, 2);
      c.strokeStyle = "rgba(245,226,156,.85)"; c.lineWidth = 1; if (aktiv) { c.beginPath(); c.moveTo(17, -7); c.lineTo(21, -9); c.moveTo(17, -4); c.lineTo(22, -3); c.stroke(); }
    } else if (art === "pressluft") {
      c.rotate(0.08 + schlag * 0.07); c.fillRect(-3, -15, 6, 21); c.fillRect(-9, -17, 18, 4); c.fillRect(-2, 6, 4, 16);
      c.lineWidth = 2.2; c.beginPath(); c.moveTo(-3, -14); c.lineTo(-9, -23); c.lineTo(-15, -23); c.stroke();
      if (aktiv) { c.strokeStyle = "#fff0b0"; c.lineWidth = 1; c.beginPath(); c.moveTo(-8, 22); c.lineTo(-13, 19); c.moveTo(6, 22); c.lineTo(11, 18); c.moveTo(0, 24); c.lineTo(0, 28); c.stroke(); }
    } else if (art === "hochdruck") {
      c.rotate(-0.18 + schlag * 0.12); c.fillRect(-5, -7, 13, 8); c.fillRect(-3, 1, 4, 8); c.fillRect(8, -5, 9, 3);
      c.strokeStyle = "rgba(34,32,28,.92)"; c.lineWidth = 2; c.beginPath(); c.moveTo(-3, -6); c.lineTo(-9, -14); c.lineTo(-15, -14); c.stroke();
      if (aktiv) { c.strokeStyle = "#fff1a1"; c.lineWidth = 1; c.beginPath(); c.moveTo(17, -4); c.lineTo(23, -6); c.moveTo(17, -1); c.lineTo(22, 1); c.stroke(); }
    } else if (art === "schrauber") {
      c.rotate(0.35 + schlag * 0.3); c.beginPath(); c.moveTo(0, 7); c.lineTo(0, -11); c.stroke(); c.beginPath(); c.arc(0, -12, 4, 0.25, TAU - 0.25); c.stroke();
    } else if (art === "pinsel") {
      c.rotate(-0.25 + schlag * 0.3); c.beginPath(); c.moveTo(0, 7); c.lineTo(0, -10); c.stroke(); c.fillRect(-4, -16, 8, 7); c.fillStyle = "#eed37b"; c.fillRect(-4, -16, 8, 3);
    } else if (art === "massband") {
      c.fillRect(-6, -6, 12, 10); c.strokeStyle = "#f0d777"; c.lineWidth = 2; c.beginPath(); c.moveTo(6, -2); c.lineTo(18 + Math.sin(t * 3) * 4, -2); c.stroke();
    } else if (art === "kleber") {
      c.rotate(-0.35); c.fillRect(-3, -10, 6, 14); c.fillRect(-2, -15, 4, 5); c.fillRect(-3, 4, 6, 3);
    }
    c.restore();
  }
}
