import { HUNDEBELL, type BellHund } from "./audio/hundebell";

type Wave = "sine" | "square" | "triangle" | "sawtooth";
export type WerkzeugArt = "hammer" | "saege" | "kettensaege" | "schweiss" | "akku" | "pressluft" | "schrauber" | "hochdruck" | "pinsel" | "massband" | "bohrer" | "kleber" | "plane";

interface ToneOpts {
  f: number;
  f2?: number;
  dur?: number;
  type?: Wave;
  gain?: number;
  delay?: number;
  attack?: number;
}

/** Tiny WebAudio synth — all sound effects are generated, no assets. */
export class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  muted = false;

  ensure() {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      try {
        this.ctx = new Ctor();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.3;
        this.master.connect(this.ctx.destination);
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === "suspended") void this.ctx.resume();
  }

  setMuted(v: boolean) {
    this.muted = v;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(v ? 0 : 0.3, this.ctx.currentTime, 0.02);
    }
  }

  /** Gemeinsamer Audio-Master für längere Spielsequenzen. */
  getSharedAudio() {
    this.ensure();
    return this.peekSharedAudio();
  }

  /** Vorhandene Freigabe nutzen, ohne Audio ausserhalb einer Nutzergeste zu starten. */
  peekSharedAudio() {
    if (!this.ctx || !this.master) return null;
    return { ctx: this.ctx, master: this.master };
  }

  private tone({ f, f2, dur = 0.14, type = "square", gain = 0.25, delay = 0, attack = 0.006 }: ToneOpts) {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master || this.muted) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, f), t0);
    if (f2 && f2 !== f) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  private noise(dur = 0.14, gain = 0.2, freq = 1400, q = 1, delay = 0) {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master || this.muted) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = freq;
    filter.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t0);
  }

  /**
   * Hörbarer Schritt auf dem Boden – drei deutlich verschiedene Beläge:
   *   "barfuss"  weiches, kurzes Haut-Tappen, kaum Hall, tonlos tief
   *   "socke"    dumpfer, weicher Auftritt mit leiserem Stoffrascheln,
   *              kürzer als ein Schuhtritt, aber voller als Barfuß
   *   "schuh"    warmer, heller Tritt auf Dielen/Fliesen mit kurzem Nachhall
   *              (Schuhe kommen später ins Spiel, der Klang liegt bereit)
   * Schuhe kommen später; der Wert bleibt kompatibel: `true` = barfuß.
   */
  step(pitch = 1, belag: boolean | "barfuss" | "socke" | "schuh" = "schuh", pegel = 1) {
    const art = belag === true ? "barfuss" : belag === false ? "schuh" : belag;
    if (art === "barfuss") {
      // Haut auf Holz: sehr kurz, tief, fast ohne Zischen.
      this.noise(0.032, 0.20, 520 * pitch, 0.6);
      this.tone({ f: 150 * pitch, f2: 92 * pitch, dur: 0.055, type: "sine", gain: 0.10, attack: 0.004 });
      return;
    }
    if (art === "socke") {
      // Stoffsohle: gedämpftes Aufsetzen (tief und weich) plus ein hauchfeines
      // Rascheln, das nach dem Auftritt kurz nachschwingt.
      // `pegel` < 1 macht den Sockenschritt leiser (z. B. im Adventshaus am frühen Morgen).
      this.noise(0.05, 0.30 * pegel, 1100 * pitch, 0.5);
      this.tone({ f: 118 * pitch, f2: 74 * pitch, dur: 0.085, type: "sine", gain: 0.17 * pegel, attack: 0.006 });
      this.noise(0.11, 0.10 * pegel, 2400 * pitch, 0.35, 0.028);
      return;
    }
    // Schuh / bekleidet: heller Aufprall mit kurzem Hall auf den Dielen.
    this.noise(0.055, 0.38, 760 * pitch, 0.85);
    this.tone({ f: 260 * pitch, f2: 125 * pitch, dur: 0.068, type: "triangle", gain: 0.24, attack: 0.004 });
  }

  /** Küche: Brutzeln in der Pfanne (kurzer Knister-Stoß). */
  brutzeln(pegel = 1) {
    this.noise(0.06, 0.055 * pegel, 3800 + Math.random() * 2200, 0.7);
  }
  /** Küche: blubberndes Kochwasser. */
  blubbern(pegel = 1) {
    const f = 150 + Math.random() * 120;
    this.tone({ f, f2: f * 1.6, dur: 0.07, type: "sine", gain: 0.05 * pegel, attack: 0.005 });
    this.noise(0.05, 0.03 * pegel, 900, 0.4);
  }
  /** Küche: der Backofen meldet sich. */
  ping() {
    this.tone({ f: 1320, dur: 0.5, type: "triangle", gain: 0.12, attack: 0.004 });
    this.tone({ f: 1760, dur: 0.35, type: "sine", gain: 0.06, attack: 0.004, delay: 0.02 });
  }
  /** Küche: Teller oder Topf auf Holz und Metall. */
  klack() {
    this.noise(0.03, 0.2, 1800, 0.8);
    this.tone({ f: 520, f2: 340, dur: 0.05, type: "triangle", gain: 0.1, attack: 0.002 });
  }

  /**
   * Ein einzelner synthetischer Ton als Baustein für Klangrezepte
   * (z. B. die Gegenstände im Teleflauschi). Keine Audiodatei.
   */
  ton(f: number, dauer: number, form: Wave = "sine", pegel = 0.1, wann = 0, f2?: number) {
    this.tone({ f, f2, dur: dauer, type: form, gain: pegel, delay: wann });
  }

  jump() {
    this.tone({ f: 300, f2: 720, dur: 0.14, type: "square", gain: 0.16 });
  }

  land() {
    this.noise(0.07, 0.09, 220, 1.1);
  }

  tick() {
    this.tone({ f: 900, dur: 0.035, type: "square", gain: 0.05 });
  }

  /** station interaction finished */
  complete(combo = 0) {
    const base = 440 * Math.pow(1.0595, Math.min(14, combo));
    this.tone({ f: base, dur: 0.09, type: "triangle", gain: 0.2 });
    this.tone({ f: base * 1.5, dur: 0.11, type: "triangle", gain: 0.16, delay: 0.07 });
    this.tone({ f: base * 2, dur: 0.16, type: "sine", gain: 0.14, delay: 0.14 });
  }

  wish() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => this.tone({ f: n, dur: 0.2, type: "triangle", gain: 0.19, delay: i * 0.07 }));
    this.noise(0.5, 0.06, 3200, 0.7, 0.1);
  }

  coin() {
    this.tone({ f: 1180, dur: 0.06, type: "square", gain: 0.14 });
    this.tone({ f: 1760, dur: 0.16, type: "square", gain: 0.11, delay: 0.06 });
  }

  sparkle() {
    this.noise(0.24, 0.1, 4200, 0.9);
    this.tone({ f: 1500, f2: 2600, dur: 0.18, type: "sine", gain: 0.08 });
  }

  pet() {
    this.tone({ f: 620, f2: 880, dur: 0.12, type: "sine", gain: 0.16 });
    this.tone({ f: 880, f2: 1180, dur: 0.14, type: "sine", gain: 0.1, delay: 0.1 });
  }

  deny() {
    this.tone({ f: 220, f2: 120, dur: 0.2, type: "sawtooth", gain: 0.14 });
  }

  hurt() {
    this.tone({ f: 320, f2: 90, dur: 0.32, type: "sawtooth", gain: 0.16 });
    this.noise(0.24, 0.12, 400, 0.8);
  }

  alarm() {
    this.tone({ f: 740, f2: 520, dur: 0.18, type: "square", gain: 0.1 });
  }

  start() {
    const notes = [392, 523, 659, 880];
    notes.forEach((n, i) => this.tone({ f: n, dur: 0.24, type: "square", gain: 0.14, delay: i * 0.09 }));
  }

  over() {
    const notes = [523, 415, 349, 262, 196];
    notes.forEach((n, i) => this.tone({ f: n, dur: 0.42, type: "triangle", gain: 0.17, delay: i * 0.16 }));
    this.noise(1.1, 0.09, 700, 0.4, 0.1);
  }

  /** Sargdeckel geht auf: tiefes, kurzes Holzknarzen. */
  knarzen() {
    this.tone({ f: 92, f2: 61, dur: 0.55, type: "sawtooth", gain: 0.05, attack: 0.04 });
    this.tone({ f: 141, f2: 98, dur: 0.42, type: "triangle", gain: 0.04, delay: 0.12, attack: 0.05 });
    this.noise(0.5, 0.05, 420, 2.2, 0.03);
  }

  /** Sargdeckel fällt zu: dumpfes Holz. */
  holzDumpf() {
    this.tone({ f: 74, f2: 41, dur: 0.32, type: "sine", gain: 0.22 });
    this.noise(0.16, 0.12, 260, 0.9);
  }

  /** Einzug: neun unterschiedliche Werkzeuge; alles synthetisch und ohne externe Dateien. */
  werkzeug(art: WerkzeugArt) {
    if (art === "hammer") {
      this.tone({ f: 340, f2: 85, dur: .16, type: "sine", gain: .20, attack: .002 });
      this.noise(.12, .20, 1100, 1.3); this.tone({ f: 920, f2: 520, dur: .075, type: "triangle", gain: .065, delay: .015 });
    } else if (art === "saege") {
      this.noise(.34, .13, 1800, 2.4); this.noise(.25, .10, 3200, 2.1, .12);
      this.tone({ f: 370, f2: 230, dur: .31, type: "sawtooth", gain: .045, attack: .025 });
    } else if (art === "kettensaege") {
      this.tone({ f: 72, f2: 125, dur: .24, type: "sawtooth", gain: .07, attack: .02 });
      this.noise(.18, .09, 1400, 1.8); this.noise(.12, .065, 2600, 2.2, .14);
    } else if (art === "schweiss") {
      this.noise(.13, .07, 3900, 1.5); this.tone({ f: 1400, f2: 900, dur: .07, type: "triangle", gain: .04, delay: .04 });
      this.noise(.08, .065, 5200, 1.8, .12);
    } else if (art === "akku" || art === "bohrer") {
      this.tone({ f: art === "akku" ? 190 : 260, f2: 420, dur: .22, type: "sawtooth", gain: .07, attack: .02 });
      this.noise(.17, .12, 2600, 1.6); this.tone({ f: 740, f2: 280, dur: .08, type: "triangle", gain: .075, delay: .15 });
    } else if (art === "pressluft") {
      for (let i = 0; i < 5; i++) {
        this.tone({ f: 83, f2: 39, dur: .08, type: "sine", gain: .17, delay: i * .06, attack: .002 });
        this.noise(.065, .12, 410, .8, i * .06);
      }
      this.noise(.13, .055, 3800, .7, .32);
    } else if (art === "hochdruck") {
      // Druckluft-Schlagschrauber wie im Pitstop: schnelles Rattern, dann Druckablass.
      this.noise(.11, .10, 1700, .6); this.tone({ f: 440, f2: 1600, dur: .18, type: "sawtooth", gain: .075, attack: .006 });
      for (let i = 0; i < 7; i++) {
        this.noise(.055, .10, 3500, 2.1, i * .045);
        this.tone({ f: 1600 + i * 95, f2: 420, dur: .055, type: "square", gain: .055, delay: i * .045, attack: .002 });
      }
      this.noise(.20, .11, 6500, .6, .32);
      this.tone({ f: 500, f2: 110, dur: .18, type: "triangle", gain: .075, delay: .32 });
    } else if (art === "schrauber") {
      this.tone({ f: 620, f2: 440, dur: .08, type: "triangle", gain: .07 });
      this.noise(.08, .065, 2200, 1.5, .04);
    } else if (art === "pinsel") {
      this.noise(.25, .055, 2100, .6); this.noise(.18, .04, 1350, .7, .12);
    } else if (art === "massband") {
      this.tone({ f: 920, f2: 310, dur: .12, type: "triangle", gain: .065 });
      this.tone({ f: 290, f2: 120, dur: .09, type: "triangle", gain: .065, delay: .12 });
    } else if (art === "kleber") {
      this.noise(.17, .07, 700, 1.1); this.tone({ f: 120, f2: 320, dur: .14, type: "sine", gain: .06, delay: .05 });
    } else if (art === "plane") {
      this.noise(.62, .08, 750, .6); this.tone({ f: 95, f2: 65, dur: .4, type: "triangle", gain: .045, attack: .08 });
    }
  }

  /** Ein Bell von Odin oder Apollo (Profil in audio/hundebell.ts). */
  hundebell(hund: BellHund) {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master || this.muted) return;
    const p = HUNDEBELL[hund];
    const t0 = ctx.currentTime;
    const kehle = ctx.createOscillator();
    kehle.type = p.welle;
    kehle.frequency.setValueAtTime(p.hoch, t0);
    kehle.frequency.exponentialRampToValueAtTime(p.tief, t0 + p.dauer);
    const klang = ctx.createBiquadFilter();
    klang.type = "lowpass";
    klang.frequency.setValueAtTime(p.filter * 1.8, t0);
    klang.frequency.exponentialRampToValueAtTime(p.filter * 0.6, t0 + p.dauer);
    const huelle = ctx.createGain();
    huelle.gain.setValueAtTime(0.0001, t0);
    huelle.gain.exponentialRampToValueAtTime(p.lautstaerke, t0 + 0.012);
    huelle.gain.exponentialRampToValueAtTime(0.0001, t0 + p.dauer);
    kehle.connect(klang);
    klang.connect(huelle);
    huelle.connect(master);
    kehle.start(t0);
    kehle.stop(t0 + p.dauer + 0.03);
    this.noise(p.dauer * 0.9, p.rauschen, p.maul, p.maulGuete);
  }

  /** Sanftes Hundebellen für Streicheln: tief = Apollo, sonst Odin. */
  wuff(tief = false) {
    this.hundebell(tief ? "apollo" : "odin");
  }

  ui() {
    this.tone({ f: 660, dur: 0.05, type: "square", gain: 0.1 });
  }

  zahnpflege(art: "putzen" | "gurgeln" | "spucken", rueckstrich = false) {
    if (art === "putzen") this.noise(.105, .14, rueckstrich ? 2380 : 3300, .85);
    else if (art === "gurgeln") {
      this.tone({ f: 143, f2: 98, dur: .16, gain: .15, type: "triangle", attack: .025 });
      this.noise(.12, .13, 510, 2.3);
      this.tone({ f: 308, f2: 435, dur: .08, gain: .08, type: "sine", delay: .055 });
    } else {
      this.noise(.085, .22, 1580, .9); this.noise(.13, .16, 2750, 1.2, .11);
      this.tone({ f: 470, f2: 190, dur: .07, gain: .09, delay: .12, type: "sine" });
    }
  }

  /** Türklingel: klassisches zweitöniges Ding-Dong (E5, dann C5, mit Oberton). */
  dingDong() {
    this.tone({ f: 659, dur: 1.3, type: "sine", gain: 0.2, attack: 0.004 });
    this.tone({ f: 1318, dur: 0.55, type: "sine", gain: 0.045, attack: 0.004 });
    this.tone({ f: 523, dur: 1.7, type: "sine", gain: 0.2, attack: 0.004, delay: 0.6 });
    this.tone({ f: 1046, dur: 0.6, type: "sine", gain: 0.045, attack: 0.004, delay: 0.6 });
  }

  /** Ein Klopfen an der Holztür (Fingerknöchel). */
  klopfen() {
    this.tone({ f: 190, f2: 120, dur: 0.09, type: "sine", gain: 0.24, attack: 0.002 });
    this.noise(0.05, 0.12, 900, 1.4);
  }

  /** Knie stößt an den Glastisch: dumpfer Stoß und kurzes Glasklirren. */
  glasStoss() {
    this.tone({ f: 140, f2: 80, dur: 0.14, type: "sine", gain: 0.16 });
    this.tone({ f: 2350, dur: 0.22, type: "sine", gain: 0.035, delay: 0.02 });
    this.tone({ f: 3120, dur: 0.16, type: "sine", gain: 0.02, delay: 0.03 });
  }

  /** Autotür fällt ins Schloss: dumpfer Schlag mit kurzem Blechklang. */
  autotuer() {
    this.tone({ f: 118, f2: 64, dur: 0.2, type: "sine", gain: 0.2 });
    this.noise(0.09, 0.09, 520, 1.1);
  }

  /** Schiebetür des Postwagens: Rollgeräusch und Einrasten am Ende. */
  schiebetuer(auf = true) {
    this.noise(0.62, 0.05, auf ? 760 : 640, 1.6);
    this.tone({ f: 96, f2: 58, dur: 0.18, type: "sine", gain: 0.16, delay: 0.58 });
    this.noise(0.07, 0.09, 320, 1, 0.58);
  }

  private motorKnoten: {
    osc: OscillatorNode; osc2: OscillatorNode; rauschen: AudioBufferSourceNode;
    g: GainNode; lfo: OscillatorNode;
  } | null = null;

  /** Motor des Postwagens als tiefes Dröhnen (an/aus): zwei Oszillatoren plus Rumpeln. */
  motor(an: boolean) {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return;
    const jetzt = ctx.currentTime;
    if (an && !this.motorKnoten) {
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.value = 46;
      osc2.type = "square";
      osc2.frequency.value = 92.5;
      filter.type = "lowpass";
      filter.frequency.value = 260;
      // Dröhn-Rumpeln: gefiltertes Rauschen unter den Oszillatoren.
      const puffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const daten = puffer.getChannelData(0);
      for (let i = 0; i < daten.length; i++) daten[i] = Math.random() * 2 - 1;
      const rauschen = ctx.createBufferSource();
      rauschen.buffer = puffer;
      rauschen.loop = true;
      const rumpel = ctx.createBiquadFilter();
      rumpel.type = "lowpass";
      rumpel.frequency.value = 130;
      const rumpelG = ctx.createGain();
      rumpelG.gain.value = 0.22;
      // Leichtes Schwanken, damit das Dröhnen lebendig klingt.
      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      lfo.type = "sine";
      lfo.frequency.value = 6.5;
      lfoG.gain.value = 1.4;
      lfo.connect(lfoG);
      lfoG.connect(osc.frequency);
      g.gain.setValueAtTime(0.0001, jetzt);
      g.gain.exponentialRampToValueAtTime(0.06, jetzt + 0.5);
      osc.connect(filter);
      osc2.connect(filter);
      rauschen.connect(rumpel);
      rumpel.connect(rumpelG);
      rumpelG.connect(g);
      filter.connect(g);
      g.connect(master);
      osc.start(jetzt);
      osc2.start(jetzt);
      rauschen.start(jetzt);
      lfo.start(jetzt);
      this.motorKnoten = { osc, osc2, rauschen, g, lfo };
    } else if (!an && this.motorKnoten) {
      const { osc, osc2, rauschen, g, lfo } = this.motorKnoten;
      g.gain.setTargetAtTime(0.0001, jetzt, 0.15);
      osc.stop(jetzt + 0.8);
      osc2.stop(jetzt + 0.8);
      rauschen.stop(jetzt + 0.8);
      lfo.stop(jetzt + 0.8);
      this.motorKnoten = null;
    }
  }

  pause() {
    this.tone({ f: 480, f2: 240, dur: 0.12, type: "square", gain: 0.11 });
  }
}

export const sfx = new Sfx();
