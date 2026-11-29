import { useEffect, useRef } from "react";

/* =======================================================================
   STARTBILD — das Adventshaus bei Nacht
   Ausschließlich Canvas-2D-Primitive: kein Bild, keine URL, keine Assets.
   Die Szene ist Dekoration des Startbildschirms, nicht Teil der 960×600-
   Spielbühne. Bewegung respektiert „prefers-reduced-motion“.
   ======================================================================= */

type C = CanvasRenderingContext2D;

const W = 720;
const H = 540;

const INK = "#06131a";
const MINT = "#eef7f2";
const TEAL = "#35d6c0";
const AMBER = "#ffb648";
const CORAL = "#ff6f61";
const HAUS = "#14333d";

const rnd = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

function rect(c: C, x: number, y: number, w: number, h: number, fill: string) {
  c.fillStyle = fill;
  c.fillRect(x, y, w, h);
}

function rund(c: C, x: number, y: number, w: number, h: number, r: number, fill: string) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
}

function kreis(c: C, x: number, y: number, r: number, fill: string) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
}

function strich(c: C, x1: number, y1: number, x2: number, y2: number, farbe: string, breite = 1) {
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.strokeStyle = farbe;
  c.lineWidth = breite;
  c.stroke();
}

/* ------------------------------- Himmel -------------------------------- */

function himmel(c: C, t: number) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#040d16");
  g.addColorStop(0.46, "#0a2030");
  g.addColorStop(0.76, "#123845");
  g.addColorStop(1, "#1c5054");
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);

  const schein = c.createRadialGradient(360, 300, 20, 360, 300, 300);
  schein.addColorStop(0, "rgba(255,182,72,0.16)");
  schein.addColorStop(0.55, "rgba(53,214,192,0.07)");
  schein.addColorStop(1, "rgba(53,214,192,0)");
  c.fillStyle = schein;
  c.fillRect(0, 0, W, H);

  // Sterne: deterministisch verteilt, ruhiges Zwinkern.
  for (let i = 0; i < 54; i++) {
    const x = rnd(i * 3 + 1) * W;
    const y = rnd(i * 3 + 2) * H * 0.52;
    const r = 0.45 + rnd(i * 3 + 3) * 1.15;
    c.globalAlpha = 0.2 + 0.7 * Math.abs(Math.sin(t * 0.55 + i * 1.7));
    kreis(c, x, y, r, i % 9 === 0 ? TEAL : MINT);
  }
  c.globalAlpha = 1;

  // Mond mit weichem Hof.
  const hof = c.createRadialGradient(600, 86, 14, 600, 86, 74);
  hof.addColorStop(0, "rgba(243,231,205,0.22)");
  hof.addColorStop(1, "rgba(243,231,205,0)");
  c.fillStyle = hof;
  c.beginPath();
  c.arc(600, 86, 74, 0, Math.PI * 2);
  c.fill();
  kreis(c, 600, 86, 29, "#f3e7cd");
  kreis(c, 590, 78, 6.4, "rgba(197,182,155,0.5)");
  kreis(c, 609, 94, 4.2, "rgba(197,182,155,0.42)");
  kreis(c, 601, 70, 2.6, "rgba(197,182,155,0.36)");

  // Ferne Wälder.
  c.fillStyle = "#0a2029";
  c.beginPath();
  c.moveTo(0, 430);
  for (let x = 0; x <= W; x += 45) {
    const y = 386 + rnd(x + 3) * 26;
    c.lineTo(x, y);
  }
  c.lineTo(W, 430);
  c.lineTo(W, H);
  c.lineTo(0, H);
  c.closePath();
  c.fill();

  const dunst = c.createLinearGradient(0, 380, 0, 470);
  dunst.addColorStop(0, "rgba(185,216,205,0)");
  dunst.addColorStop(1, "rgba(185,216,205,0.14)");
  c.fillStyle = dunst;
  c.fillRect(0, 380, W, 90);
}

/* -------------------------------- Tanne -------------------------------- */

function tanne(c: C, x: number, fuss: number, hoehe: number, breite: number) {
  rect(c, x - 2.4, fuss - 11, 4.8, 13, "#2c241f");
  const stufen = 3;
  for (let i = 0; i < stufen; i++) {
    const anteil = 1 - i * 0.24;
    const unten = fuss - 10 - i * hoehe * 0.23;
    const h = hoehe * 0.44;
    const b = breite * anteil;
    c.beginPath();
    c.moveTo(x, unten - h);
    c.lineTo(x + b / 2, unten);
    c.lineTo(x - b / 2, unten);
    c.closePath();
    c.fillStyle = i === 0 ? "#0c2a2b" : i === 1 ? "#0f3233" : "#123a39";
    c.fill();
    // Schneekante auf der linken Flanke.
    c.beginPath();
    c.moveTo(x, unten - h + 2);
    c.lineTo(x - b * 0.2, unten - h * 0.32);
    c.lineTo(x - b * 0.1, unten - h * 0.3);
    c.closePath();
    c.fillStyle = "rgba(238,247,242,0.72)";
    c.fill();
  }
  kreis(c, x, fuss - hoehe - 1, 1.7, MINT);
}

/* ------------------------------- Fenster ------------------------------- */

type Fensterart = "luni" | "baum" | "hund" | "lampe" | "still";

function fenster(c: C, x: number, y: number, w: number, h: number, t: number, art: Fensterart) {
  // Rahmen und warmer Schein.
  rund(c, x - 3, y - 3, w + 6, h + 6, 3, "#091b22");
  const warm = art !== "still";
  if (warm) {
    const schein = c.createRadialGradient(x + w / 2, y + h / 2, 3, x + w / 2, y + h / 2, w * 0.95);
    schein.addColorStop(0, "rgba(255,196,110,0.24)");
    schein.addColorStop(1, "rgba(255,196,110,0)");
    c.fillStyle = schein;
    c.fillRect(x - w * 0.6, y - h * 0.6, w * 2.2, h * 2.2);
  }
  const g = c.createLinearGradient(x, y, x, y + h);
  if (warm) {
    g.addColorStop(0, "#ffd794");
    g.addColorStop(0.55, "#f6b769");
    g.addColorStop(1, "#d98b45");
  } else {
    g.addColorStop(0, "#163b47");
    g.addColorStop(1, "#0c2732");
  }
  c.fillStyle = g;
  c.fillRect(x, y, w, h);

  if (warm) {
    // Warmes Licht hinter der Figur.
    c.globalAlpha = 0.5 + 0.06 * Math.sin(t * 1.3 + x);
    const lichthof = c.createLinearGradient(x, y + h, x, y);
    lichthof.addColorStop(0, "rgba(255,240,196,0)");
    lichthof.addColorStop(1, "rgba(255,240,196,0.55)");
    c.fillStyle = lichthof;
    c.fillRect(x, y, w, h);
    c.globalAlpha = 1;
  } else {
    strich(c, x + 8, y + 7, x + 16, y + 6, "rgba(185,216,205,0.25)");
    strich(c, x + 10, y + 11, x + 20, y + 10, "rgba(185,216,205,0.16)");
  }

  // Sprossen zuerst: die Figuren sitzen dahinter, die Sprossen schneiden
  // deshalb keine Gesichter.
  strich(c, x + w / 2, y, x + w / 2, y + h, "rgba(9,27,34,0.55)", 1.6);
  strich(c, x, y + h / 2, x + w, y + h / 2, "rgba(9,27,34,0.55)", 1.6);

  const cx = x + w / 2;
  if (art === "luni") {
    // Luni im warmen Fenster: Dutt, Brille, mintfarbener Pullover, winkende Hand.
    const fuss = y + h - 4;
    const kopf = y + h - 27;
    // Dunkle Fläche hinter der Figur, damit sie sich vom warmen Licht abhebt.
    rund(c, cx - 14, y + h - 39, 28, 36, 7, "rgba(18,51,47,0.55)");
    // Pullover
    c.beginPath();
    c.moveTo(cx - 8.5, fuss);
    c.lineTo(cx - 6.5, kopf + 10);
    c.quadraticCurveTo(cx, kopf + 7.5, cx + 6.5, kopf + 10);
    c.lineTo(cx + 8.5, fuss);
    c.closePath();
    c.fillStyle = "#4a9a80";
    c.fill();
    // heller Kragen
    c.beginPath();
    c.moveTo(cx - 4.6, kopf + 9);
    c.quadraticCurveTo(cx, kopf + 12, cx + 4.6, kopf + 9);
    c.lineTo(cx + 3.4, kopf + 6.8);
    c.quadraticCurveTo(cx, kopf + 9, cx - 3.4, kopf + 6.8);
    c.closePath();
    c.fillStyle = "#b9d8cd";
    c.fill();
    // Kopf
    kreis(c, cx, kopf, 6.6, "#f2d6b0");
    // Haare mit Pony und Dutt
    c.beginPath();
    c.arc(cx, kopf - 1.1, 6.9, Math.PI * 0.9, Math.PI * 2.1);
    c.fillStyle = "#4a3024";
    c.fill();
    c.beginPath();
    c.moveTo(cx - 6.6, kopf - 1);
    c.quadraticCurveTo(cx - 5, kopf + 2.2, cx - 3.4, kopf - 1.4);
    c.lineTo(cx - 1.2, kopf - 2.6);
    c.quadraticCurveTo(cx + 1, kopf + 1.6, cx + 4.2, kopf - 1.6);
    c.quadraticCurveTo(cx + 5.6, kopf + 1.2, cx + 6.6, kopf - 1);
    c.lineTo(cx + 5.6, kopf - 5.4);
    c.lineTo(cx - 5.6, kopf - 5.4);
    c.closePath();
    c.fillStyle = "#4a3024";
    c.fill();
    kreis(c, cx + 1.6, kopf - 8.2, 3.1, "#4a3024");
    kreis(c, cx + 1.6, kopf - 8.2, 1.5, "#5d3d2e");
    // Brille
    c.strokeStyle = "#f0c46a";
    c.lineWidth = 1.1;
    c.beginPath();
    c.arc(cx - 3, kopf + 0.9, 2.15, 0, Math.PI * 2);
    c.arc(cx + 3, kopf + 0.9, 2.15, 0, Math.PI * 2);
    c.moveTo(cx - 0.85, kopf + 0.9);
    c.lineTo(cx + 0.85, kopf + 0.9);
    c.stroke();
    kreis(c, cx - 3, kopf + 0.9, 0.7, "#22302e");
    kreis(c, cx + 3, kopf + 0.9, 0.7, "#22302e");
    strich(c, cx - 1.5, kopf + 3.9, cx + 1.7, kopf + 3.9, "#9c5a44", 1);
    // winkender Arm mit Ärmel
    c.strokeStyle = "#4a9a80";
    c.lineWidth = 3.4;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(cx + 6.5, kopf + 13);
    c.lineTo(cx + 12.5, kopf + 4.5);
    c.stroke();
    strich(c, cx + 9.6, kopf + 8.8, cx + 15.4, kopf + 2.2, "#f2d6b0", 2.3);
    kreis(c, cx + 16, kopf + 1.4, 2.5, "#f2d6b0");
    c.lineCap = "butt";
    // kleine Winkstriche
    strich(c, cx + 19, kopf - 3.2, cx + 22, kopf - 5.4, "rgba(255,246,224,0.8)", 1);
    strich(c, cx + 19.5, kopf + 1, cx + 23, kopf + 0.4, "rgba(255,246,224,0.65)", 1);
  } else if (art === "baum") {
    const fuss = y + h - 5;
    kreis(c, cx, fuss - 26, 2.1, AMBER);
    for (let i = 0; i < 3; i++) {
      const b = 22 - i * 5;
      c.beginPath();
      c.moveTo(cx, fuss - 38 + i * 10);
      c.lineTo(cx + b / 2, fuss - 18 + i * 8);
      c.lineTo(cx - b / 2, fuss - 18 + i * 8);
      c.closePath();
      c.fillStyle = i === 0 ? "#2f6247" : "#397a53";
      c.fill();
    }
    rect(c, cx - 1.6, fuss - 8, 3.2, 8, "#5a3a20");
    kreis(c, cx - 6, fuss - 18, 1.5, CORAL);
    kreis(c, cx + 5, fuss - 24, 1.4, AMBER);
    kreis(c, cx + 7, fuss - 12, 1.3, TEAL);
  } else if (art === "hund") {
    // Odin sitzt und schaut zur Straße; warmes Kantenlicht macht ihn sichtbar.
    const fuss = y + h - 4;
    // Schwanz
    c.strokeStyle = "#5a3d2c";
    c.lineWidth = 2.4;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(cx + 7, fuss - 8);
    c.quadraticCurveTo(cx + 15, fuss - 11, cx + 12, fuss - 19);
    c.stroke();
    c.lineCap = "butt";
    // Körper
    c.beginPath();
    c.ellipse(cx + 1.5, fuss - 9, 8.5, 9.2, 0, 0, Math.PI * 2);
    c.fillStyle = "#5a3d2c";
    c.fill();
    rect(c, cx - 4.5, fuss - 9, 3, 9, "#4a3124");
    rect(c, cx + 2, fuss - 9, 3, 9, "#4a3124");
    // Kopf
    const kopfY = fuss - 24;
    c.beginPath();
    c.ellipse(cx - 5, kopfY, 6.2, 5.6, -0.1, 0, Math.PI * 2);
    c.fillStyle = "#6a4933";
    c.fill();
    // Ohren
    c.beginPath();
    c.moveTo(cx - 9.6, kopfY - 3.6);
    c.lineTo(cx - 9.1, kopfY - 10.4);
    c.lineTo(cx - 4.4, kopfY - 4.6);
    c.closePath();
    c.fillStyle = "#4a3124";
    c.fill();
    c.beginPath();
    c.moveTo(cx - 2.2, kopfY - 4.6);
    c.lineTo(cx + 0.3, kopfY - 10.2);
    c.lineTo(cx + 2, kopfY - 3.8);
    c.closePath();
    c.fill();
    // Schnauze
    c.beginPath();
    c.ellipse(cx - 11.2, kopfY + 1.4, 3.9, 2.7, -0.15, 0, Math.PI * 2);
    c.fillStyle = "#7a5540";
    c.fill();
    kreis(c, cx - 14.6, kopfY + 1, 1.35, "#241a15");
    kreis(c, cx - 7.6, kopfY - 1, 0.95, "#241a15");
    kreis(c, cx - 4.2, kopfY - 1.4, 0.95, "#241a15");
    kreis(c, cx - 7.4, kopfY - 1.2, 0.3, AMBER);
    kreis(c, cx - 4, kopfY - 1.6, 0.3, AMBER);
    // Halsband und warmes Licht
    c.strokeStyle = "#b8453a";
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(cx - 4.4, kopfY + 5.4, 5.6, 0.35, Math.PI - 0.5);
    c.stroke();
    c.strokeStyle = "rgba(255,196,120,0.55)";
    c.lineWidth = 1;
    c.beginPath();
    c.arc(cx - 5, kopfY, 6.2, Math.PI * 0.86, Math.PI * 1.55);
    c.stroke();
  } else if (art === "lampe") {
    strich(c, cx, y + h - 4, cx, y + h - 19, "#7a5230", 1.6);
    c.beginPath();
    c.moveTo(cx - 8, y + h - 20);
    c.lineTo(cx + 8, y + h - 20);
    c.lineTo(cx + 5, y + h - 28);
    c.lineTo(cx - 5, y + h - 28);
    c.closePath();
    c.fillStyle = "#f0c46a";
    c.fill();
    c.globalAlpha = 0.5;
    kreis(c, cx, y + h - 22, 11, "rgba(255,223,150,0.55)");
    c.globalAlpha = 1;
    rect(c, cx - 1.4, y + h - 18, 2.8, 14, "#7a5230");
  }

  // Schnee auf der Fensterbank.
  rund(c, x - 4, y + h + 2, w + 8, 3.4, 1.7, "#dbe9e3");
  rund(c, x - 5, y + h + 4.5, w + 10, 1.6, 0.8, "rgba(185,216,205,0.6)");
}

/* -------------------------------- Haus --------------------------------- */

function haus(c: C, t: number) {
  // Bodenschatten und warmes Licht auf dem Schnee.
  const boden = c.createRadialGradient(360, 454, 20, 360, 454, 260);
  boden.addColorStop(0, "rgba(255,182,72,0.17)");
  boden.addColorStop(1, "rgba(255,182,72,0)");
  c.fillStyle = boden;
  c.fillRect(80, 350, 560, 190);

  // Schornstein (hinter dem Dach).
  rund(c, 448, 74, 32, 86, 3, "#0b2028");
  rund(c, 444, 70, 40, 8, 2.5, "#153641");
  rund(c, 443, 67, 42, 4, 2, "#e5f0eb");
  for (let i = 0; i < 5; i++) {
    const phase = (t * 0.24 + i * 0.21) % 1;
    c.globalAlpha = (1 - phase) * 0.26;
    kreis(c, 464 + Math.sin(phase * 5 + i) * 12 - phase * 10, 63 - phase * 56, 4 + phase * 10, "#cfe2dc");
  }
  c.globalAlpha = 1;

  // Dach.
  c.beginPath();
  c.moveTo(361, 62);
  c.lineTo(168, 160);
  c.lineTo(554, 160);
  c.closePath();
  c.fillStyle = "#0c2129";
  c.fill();
  c.strokeStyle = "rgba(185,216,205,0.18)";
  c.lineWidth = 1;
  c.stroke();

  // Schnee auf den Dachflächen.
  c.beginPath();
  c.moveTo(361, 64);
  c.lineTo(174, 157);
  c.lineTo(204, 157);
  c.lineTo(361, 82);
  c.closePath();
  c.fillStyle = "#e8f1ec";
  c.fill();
  c.beginPath();
  c.moveTo(361, 76);
  c.lineTo(542, 157);
  c.lineTo(516, 157);
  c.lineTo(361, 91);
  c.closePath();
  c.fillStyle = "#d3e4de";
  c.fill();
  c.beginPath();
  c.moveTo(361, 64);
  c.lineTo(352, 157);
  c.lineTo(366, 157);
  c.closePath();
  c.fillStyle = "rgba(255,255,255,0.14)";
  c.fill();

  // Eiszapfen an der Traufe.
  for (let i = 0; i < 21; i++) {
    const x = 180 + i * 18;
    const l = 4 + rnd(i * 7 + 2) * 12;
    c.beginPath();
    c.moveTo(x, 159);
    c.lineTo(x + 3, 159);
    c.lineTo(x + 1.5, 159 + l);
    c.closePath();
    c.fillStyle = "rgba(229,240,235,0.82)";
    c.fill();
  }

  // Hauskörper.
  rund(c, 196, 154, 330, 288, 4, HAUS);
  for (let y = 166; y < 438; y += 12) {
    strich(c, 199, y, 523, y, "rgba(8,26,33,0.32)");
  }
  strich(c, 196, 154, 196, 442, "rgba(185,216,205,0.16)", 2);
  strich(c, 526, 154, 526, 442, "rgba(185,216,205,0.16)", 2);
  for (let i = 1; i < 4; i++) {
    const y = 154 + i * 72;
    strich(c, 196, y, 526, y, "rgba(8,26,33,0.55)", 2);
    strich(c, 196, y + 2, 526, y + 2, "rgba(185,216,205,0.08)", 1);
  }
  rund(c, 190, 438, 342, 10, 3, "#0a1d24");

  // Fenster: oben Baum und still, Mitte Luni und warm, unten Hund und still.
  fenster(c, 218, 170, 68, 44, t, "baum");
  fenster(c, 394, 170, 68, 44, t, "still");
  fenster(c, 218, 242, 68, 44, t, "luni");
  fenster(c, 394, 242, 68, 44, t, "lampe");
  fenster(c, 218, 314, 68, 44, t, "still");
  fenster(c, 394, 314, 68, 44, t, "hund");
  fenster(c, 214, 376, 60, 46, t, "lampe");
  fenster(c, 418, 376, 60, 46, t, "still");

  // Lichterkette unter der Traufe: warme und mintfarbene Birnen.
  c.beginPath();
  c.moveTo(204, 162);
  for (let x = 204; x <= 518; x += 8) {
    const y = 164 + Math.sin(((x - 204) / 314) * Math.PI * 3) * 3.6;
    c.lineTo(x, y);
  }
  c.strokeStyle = "rgba(8,26,33,0.8)";
  c.lineWidth = 1;
  c.stroke();
  for (let i = 0; i < 16; i++) {
    const x = 208 + i * 20;
    const y = 165 + Math.sin(((x - 204) / 314) * Math.PI * 3) * 3.6;
    const an = 0.62 + 0.38 * Math.abs(Math.sin(t * 1.15 + i * 0.9));
    c.globalAlpha = 0.35 + an * 0.65;
    kreis(c, x, y + 2.4, 2.3, i % 3 === 0 ? TEAL : AMBER);
    c.globalAlpha = 0.2 * an;
    kreis(c, x, y + 2.4, 5.4, i % 3 === 0 ? TEAL : AMBER);
  }
  c.globalAlpha = 1;

  // Haustür, Kranz und Laterne.
  rund(c, 326, 368, 64, 70, 4, "#0a2223");
  rund(c, 330, 372, 56, 66, 3, "#194a3b");
  rund(c, 336, 379, 44, 17, 2, "rgba(255,214,140,0.5)");
  strich(c, 358, 379, 358, 396, "#0d2b24", 1.4);
  strich(c, 336, 387, 380, 387, "#0d2b24", 1.4);
  rund(c, 336, 402, 44, 28, 2, "rgba(8,30,27,0.45)");
  kreis(c, 378, 421, 2.2, AMBER);
  // Kranz
  c.strokeStyle = "#397a4f";
  c.lineWidth = 6;
  c.beginPath();
  c.arc(358, 405, 10, 0, Math.PI * 2);
  c.stroke();
  for (let i = 0; i < 5; i++) {
    const w = i * 1.26;
    kreis(c, 358 + Math.cos(w) * 10, 405 + Math.sin(w) * 10, 1.7, i % 2 ? CORAL : AMBER);
  }
  // Wandlaterne rechts neben der Tür: Halter, Gehäuse, warmes Glas, Dach.
  strich(c, 392, 405, 402, 405, "#2a211b", 1.6);
  strich(c, 402, 405, 402, 398, "#2a211b", 1.2);
  c.globalAlpha = 0.4;
  kreis(c, 408, 414, 18, "rgba(255,200,110,0.55)");
  c.globalAlpha = 1;
  rund(c, 402, 400, 13, 17, 2, "#2a211b");
  rund(c, 404, 402.5, 9, 12, 1.2, "#f7cf7c");
  kreis(c, 408.5, 409, 2.4, "#fff1c8");
  c.beginPath();
  c.moveTo(399.5, 400);
  c.lineTo(417.5, 400);
  c.lineTo(414, 396);
  c.lineTo(403, 396);
  c.closePath();
  c.fillStyle = "#2a211b";
  c.fill();
  rund(c, 402.5, 416.5, 12, 3, 1, "#2a211b");
  // Hausschild über der Tür.
  rund(c, 332, 356, 52, 10, 2, "#d9c79a");
  c.fillStyle = "#4b3a28";
  c.font = '700 6.5px "Silkscreen", monospace';
  c.textAlign = "center";
  c.fillText("LCL", 358, 363.6);
  c.textAlign = "left";

  // Türstufen und Weg.
  rund(c, 318, 438, 80, 6, 2, "#c8dad3");
  rund(c, 310, 444, 96, 6, 2, "#b6ccc4");
  c.beginPath();
  c.moveTo(322, 450);
  c.lineTo(394, 450);
  c.lineTo(430, 520);
  c.lineTo(286, 520);
  c.closePath();
  c.fillStyle = "rgba(58,82,82,0.38)";
  c.fill();

  // Schneewehe am Hausfuß: das Haus steht im Schnee, nicht darüber.
  c.beginPath();
  c.ellipse(360, 448, 186, 17, 0, 0, Math.PI * 2);
  c.fillStyle = "#c6dcd4";
  c.fill();
  c.beginPath();
  c.ellipse(360, 450, 178, 12, 0, 0, Math.PI * 2);
  c.fillStyle = "#dbe9e2";
  c.fill();
  c.beginPath();
  c.ellipse(354, 446, 120, 7, 0, 0, Math.PI * 2);
  c.fillStyle = "#eef7f2";
  c.fill();

}

/** Warme Lichtreflexe der Fenster auf der Schneedecke. */
function reflexe(c: C) {
  for (const [x, y, r] of [[252, 476, 46], [448, 482, 36], [250, 512, 30]] as const) {
    const g = c.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, "rgba(255,196,110,0.20)");
    g.addColorStop(1, "rgba(255,196,110,0)");
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

/* ------------------------------- Vordergrund --------------------------- */

/** Kleiner Schneemann im Vordergrund; steht auf der fertigen Schneedecke. */
function schneemann(c: C) {
  const sx = 208, sy = 512;
  kreis(c, sx, sy, 17, "#eef7f2");
  kreis(c, sx, sy - 24, 12, "#eef7f2");
  kreis(c, sx, sy - 41, 8.4, "#eef7f2");
  strich(c, sx - 12, sy - 5, sx - 25, sy - 15, "#5b4632", 1.8);
  strich(c, sx - 12, sy - 5, sx - 22, sy + 4, "#5b4632", 1.8);
  kreis(c, sx - 2.6, sy - 42.5, 1, INK);
  kreis(c, sx + 2.8, sy - 42.5, 1, INK);
  c.beginPath();
  c.moveTo(sx + 3.4, sy - 39.5);
  c.lineTo(sx + 9.5, sy - 38);
  c.lineTo(sx + 3.4, sy - 36.6);
  c.closePath();
  c.fillStyle = CORAL;
  c.fill();
  kreis(c, sx, sy - 24, 1.3, "#3a2f28");
  kreis(c, sx, sy - 19.5, 1.3, "#3a2f28");
  // Schal
  c.strokeStyle = CORAL;
  c.lineWidth = 3;
  c.beginPath();
  c.arc(sx, sy - 31, 10.4, Math.PI * 0.12, Math.PI * 0.88);
  c.stroke();
  strich(c, sx + 8, sy - 30, sx + 12, sy - 16, CORAL, 2.4);
}

function schnee(c: C, t: number) {
  // Schneedecke
  const g = c.createLinearGradient(0, 440, 0, H);
  g.addColorStop(0, "#d8e7e1");
  g.addColorStop(0.55, "#c2d9d2");
  g.addColorStop(1, "#9fbfb6");
  c.beginPath();
  c.moveTo(0, 462);
  c.bezierCurveTo(80, 438, 150, 456, 220, 452);
  c.bezierCurveTo(300, 446, 340, 460, 420, 456);
  c.bezierCurveTo(500, 452, 560, 440, 640, 452);
  c.bezierCurveTo(680, 458, 700, 460, W, 450);
  c.lineTo(W, H);
  c.lineTo(0, H);
  c.closePath();
  c.fillStyle = g;
  c.fill();

  // Weiche Mulden und Glitzer.
  for (let i = 0; i < 26; i++) {
    const x = rnd(i * 5 + 1) * W;
    const y = 470 + rnd(i * 5 + 2) * 62;
    c.globalAlpha = 0.18 + rnd(i * 5 + 3) * 0.24;
    c.beginPath();
    c.ellipse(x, y, 12 + rnd(i) * 26, 2.2 + rnd(i + 4) * 2.4, 0, 0, Math.PI * 2);
    c.fillStyle = i % 3 === 0 ? "#f4faf7" : "#8fb4ab";
    c.fill();
  }
  c.globalAlpha = 1;

  // Fallender Schnee
  for (let i = 0; i < 64; i++) {
    const basisX = rnd(i * 7 + 2) * W;
    const tempo = 9 + rnd(i * 7 + 3) * 20;
    const y = (rnd(i * 7 + 4) * H + t * tempo) % (H + 20) - 10;
    const x = basisX + Math.sin(t * 0.5 + i) * 9;
    c.globalAlpha = 0.28 + rnd(i * 7 + 5) * 0.55;
    kreis(c, x, y, 0.8 + rnd(i * 7 + 6) * 1.9, MINT);
  }
  c.globalAlpha = 1;

  // Vignette
  const v = c.createRadialGradient(W / 2, H * 0.44, 160, W / 2, H * 0.5, 460);
  v.addColorStop(0, "rgba(4,13,19,0)");
  v.addColorStop(1, "rgba(4,13,19,0.72)");
  c.fillStyle = v;
  c.fillRect(0, 0, W, H);
}

function szene(c: C, t: number) {
  himmel(c, t);
  tanne(c, 96, 458, 196, 108);
  tanne(c, 150, 470, 138, 80);
  haus(c, t);
  tanne(c, 606, 466, 204, 118);
  tanne(c, 654, 476, 140, 82);

  schnee(c, t);
  reflexe(c);
  schneemann(c);


  // Geräumter Weg zur Tür: helle Trittplatten, damit der Eingang lesbar bleibt.
  for (let i = 0; i < 5; i++) {
    const y = 462 + i * 14;
    const breite = 46 + i * 12;
    c.globalAlpha = 0.5;
    c.beginPath();
    c.ellipse(360 + Math.sin(i * 1.7) * 7, y, breite / 2, 4.6, 0, 0, Math.PI * 2);
    c.fillStyle = "#9fbdb5";
    c.fill();
    c.globalAlpha = 1;
  }
}

export default function StartScene() {
  const leinwand = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cv = leinwand.current;
    if (!cv) return;
    const c = cv.getContext("2d");
    if (!c) return;

    const still = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let start = 0;

    const messen = () => {
      const r = cv.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.max(1, Math.round(r.width * dpr));
      cv.height = Math.max(1, Math.round(r.height * dpr));
    };

    const zeichnen = (jetzt: number) => {
      if (!start) start = jetzt;
      const t = (jetzt - start) / 1000;
      const skala = Math.max(cv.width / W, cv.height / H);
      const ox = (cv.width - W * skala) / 2;
      const oy = (cv.height - H * skala) / 2;
      c.setTransform(skala, 0, 0, skala, ox, oy);
      c.clearRect(-ox / skala, -oy / skala, cv.width / skala, cv.height / skala);
      szene(c, t);
      if (!still) raf = requestAnimationFrame(zeichnen);
    };

    messen();
    if (still) {
      zeichnen(performance.now());
    } else {
      raf = requestAnimationFrame(zeichnen);
    }

    const neuMessen = () => {
      messen();
      if (still) zeichnen(performance.now());
    };
    const resize = typeof ResizeObserver !== "undefined" ? new ResizeObserver(neuMessen) : null;
    resize?.observe(cv);
    if (!resize) window.addEventListener("resize", neuMessen);

    return () => {
      cancelAnimationFrame(raf);
      resize?.disconnect();
      if (!resize) window.removeEventListener("resize", neuMessen);
    };
  }, []);

  return <canvas ref={leinwand} className="absolute inset-0 h-full w-full" aria-hidden="true" />;
}
