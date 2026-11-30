import { useEffect, useRef, useState } from "react";
import { datumAlsIso, datumAusText, heuteBerlin, tagesplan, tagesplanAlsText } from "@/game/tagesplan";
import { IDLE_AKTIONEN, LEERLAUF_AKTIONEN, LEERLAUF_ZEITEN, leerlaufAlsText } from "@/game/leerlauf";
import {
  GRUPPEN_NAMEN,
  KALENDER_REGELN,
  kalenderAlsText,
  SCHMUCK_REIHENFOLGE,
  SOFORT_AB_EINRICHTUNG,
  SOFORT_TEXT,
  STATUS_TEXT,
  TUEREN,
  TV_TEXT,
  ZEITEREIGNISSE,
  allesAlsText,
  ereignisseAlsText,
  tuerAlsText,
  tuerenAlsText,
  type EreignisGruppe,
  type TuerZeile,
  type ZeitEreignis,
} from "@/game/liste";
import { PATCH_ZIP } from "@/game/patch";

const GRUPPEN: readonly EreignisGruppe[] = ["taeglich", "woechentlich", "jaehrlich", "hintergrund"];

/** Uhrzeit aus Sekunden seit Mitternacht (24:00 am Tagesende). */
function planZeit(sek: number): string {
  if (sek >= 86400) return "24:00";
  const s = Math.max(0, Math.floor(sek));
  return `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}`;
}

/** Lädt einen Text als Datei herunter (gleiche Art wie die übrige Liste). */
function ladeDatei(text: string, dateiname: string) {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = dateiname;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

type KopierZiel = "alles" | "sofort" | "tagesplan" | "leerlauf" | "tueren" | "kalender" | "ereignisse" | `tuer-${number}` | `ereignis-${string}` | null;

async function inZwischenablage(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* http oder verweigerte Freigabe: Rückweg über das Textfeld unten */
  }
  const feld = document.createElement("textarea");
  feld.value = text;
  feld.setAttribute("readonly", "");
  feld.style.position = "fixed";
  feld.style.top = "-2000px";
  feld.style.left = "0";
  feld.style.opacity = "0";
  document.body.appendChild(feld);
  feld.select();
  feld.setSelectionRange(0, feld.value.length);
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  feld.remove();
  return ok;
}

const ART_FARBE: Record<string, string> = {
  Ablauf: "bg-teal/15 text-teal ring-teal/30",
  Gegenstand: "bg-amber-glow/15 text-amber-glow ring-amber-glow/30",
  Deko: "bg-coral/15 text-coral ring-coral/30",
  Ereignis: "bg-lime/15 text-lime ring-lime/30",
  Bewohner: "bg-sky/15 text-sky ring-sky/30",
};

const GRUPPEN_FARBE: Record<EreignisGruppe, string> = {
  taeglich: "text-teal",
  woechentlich: "text-coral",
  jaehrlich: "text-amber-glow",
  hintergrund: "text-sky",
};

function KopierKnopf({
  art,
  text,
  ziel,
  kopiert,
  onKopieren,
}: {
  art: "gross" | "klein" | "leise";
  text: string;
  ziel: Exclude<KopierZiel, null>;
  kopiert: KopierZiel;
  onKopieren: (ziel: Exclude<KopierZiel, null>, text: string) => void;
}) {
  const aktiv = kopiert === ziel;
  const klassen =
    art === "gross"
      ? "min-h-11 rounded-lg bg-teal px-4 py-2.5 text-[13px] font-semibold tracking-wide text-[#04211d] shadow-[0_0_18px_-5px_rgba(53,214,192,.85)] hover:brightness-110"
      : art === "klein"
        ? "min-h-9 rounded-md bg-[#132a33] px-2.5 py-1.5 text-[11px] font-medium tracking-wide text-mint-200 ring-1 ring-white/10 hover:bg-ink-700 hover:text-teal"
        : "min-h-9 rounded-md px-2.5 py-1.5 text-[11px] text-mint-400 ring-1 ring-white/10 hover:bg-ink-700 hover:text-mint-50";
  return (
    <button
      type="button"
      onClick={() => onKopieren(ziel, text)}
      aria-label={aktiv ? "In die Zwischenablage kopiert" : "In die Zwischenablage kopieren"}
      className={`btn-press inline-flex shrink-0 items-center gap-1.5 transition ${klassen}`}
    >
      <span aria-hidden="true">{aktiv ? "✓" : "⧉"}</span>
      {aktiv ? "Kopiert" : "Kopieren"}
    </button>
  );
}

function TuerKarte({
  tuer,
  kopiert,
  onKopieren,
}: {
  tuer: TuerZeile;
  kopiert: KopierZiel;
  onKopieren: (ziel: Exclude<KopierZiel, null>, text: string) => void;
}) {
  return (
    <article className="rounded-xl bg-[#0a1c23]/92 p-3.5 ring-1 ring-white/10 transition hover:ring-teal/30 sm:p-4">
      <div className="flex items-start gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-[#31150f] font-display text-[17px] text-gold ring-1 ring-amber-glow/30" style={{ color: "#f3d99a" }}>
          {String(tuer.tag).padStart(2, "0")}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-[15px] font-semibold leading-snug text-mint-50 sm:text-base">{tuer.titel}</h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold tracking-wide ring-1 ${ART_FARBE[tuer.art] ?? "bg-white/5 text-mint-200 ring-white/15"}`}>
              {tuer.art}
            </span>
            <span className="rounded bg-[#07161c] px-1.5 py-0.5 text-[10px] tracking-wide text-mint-400 ring-1 ring-white/10">
              {tuer.ort}
            </span>
            {tuer.renovierung && (
              <span className="rounded bg-[#2a2113] px-1.5 py-0.5 text-[10px] text-amber-glow/90 ring-1 ring-amber-glow/20">
                Renovierung
              </span>
            )}
          </div>
        </div>
        <div className="hidden sm:block">
          <KopierKnopf art="klein" text={tuerAlsText(tuer)} ziel={`tuer-${tuer.tag}`} kopiert={kopiert} onKopieren={onKopieren} />
        </div>
      </div>

      <dl className="mt-3 space-y-2 border-t border-white/8 pt-3 text-[12.5px] leading-relaxed">
        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] text-teal">Schaltet frei</dt>
          <dd className="mt-0.5 text-mint-50/90">{tuer.freischaltung}</dd>
        </div>
        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] text-mint-400">Deko im Haus</dt>
          <dd className="mt-0.5 text-mint-200">
            {tuer.dekorationen.length
              ? tuer.dekorationen.map((d) => `${d.name} · ${d.ort}`).join("  +  ")
              : "Kein eigenes Deko-Stück"}
          </dd>
        </div>
      </dl>

      <div className="mt-2.5 flex justify-end sm:hidden">
        <KopierKnopf art="klein" text={tuerAlsText(tuer)} ziel={`tuer-${tuer.tag}`} kopiert={kopiert} onKopieren={onKopieren} />
      </div>
    </article>
  );
}

function EreignisKarte({
  ereignis,
  kopiert,
  onKopieren,
}: {
  ereignis: ZeitEreignis;
  kopiert: KopierZiel;
  onKopieren: (ziel: Exclude<KopierZiel, null>, text: string) => void;
}) {
  const text = [
    `${ereignis.titel} · ${ereignis.zeit}`,
    ereignis.was,
    ereignis.bedingung ? `Bedingung: ${ereignis.bedingung}` : "",
    `Quelle: ${ereignis.quelle}`,
  ]
    .filter(Boolean)
    .join("\n");
  return (
    <article className="rounded-lg bg-[#081920]/80 p-3 ring-1 ring-white/8 sm:p-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-baseline gap-2.5">
          <span className={`shrink-0 font-display text-[11px] leading-tight ${GRUPPEN_FARBE[ereignis.gruppe]}`}>{ereignis.zeit}</span>
          <h4 className="min-w-0 text-[13.5px] font-semibold leading-snug text-mint-50">{ereignis.titel}</h4>
        </div>
        <KopierKnopf art="leise" text={text} ziel={`ereignis-${ereignis.id}`} kopiert={kopiert} onKopieren={onKopieren} />
      </div>
      <p className="mt-1.5 text-[12.5px] leading-relaxed text-mint-200/95">{ereignis.was}</p>
      {ereignis.bedingung && (
        <p className="mt-1.5 border-l-2 border-teal/30 pl-2.5 text-[11.5px] leading-relaxed text-mint-400">
          {ereignis.bedingung}
        </p>
      )}
    </article>
  );
}

export default function Kopierliste() {
  const [kopiert, setKopiert] = useState<KopierZiel>(null);
  const [tagesDatum, setTagesDatum] = useState<string>(() => datumAlsIso(heuteBerlin()));
  const plan = tagesplan(datumAusText(tagesDatum) ?? heuteBerlin());
  const planText = tagesplanAlsText(datumAusText(tagesDatum) ?? heuteBerlin());
  const [hinweis, setHinweis] = useState("Alles markieren und kopieren – oder einzeln pro Türchen.");
  const timer = useRef<number | null>(null);

  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, []);

  const kopiere = async (ziel: Exclude<KopierZiel, null>, text: string) => {
    const ok = await inZwischenablage(text);
    setKopiert(ok ? ziel : null);
    setHinweis(
      ok
        ? `${ziel === "alles" ? "Die ganze Liste" : ziel === "tagesplan" ? "Der Tagesplan" : ziel === "leerlauf" ? "Idle- und Leerlauf-Aktionen" : ziel === "sofort" ? "Die Sofort-Freigaben" : ziel === "tueren" ? "Türchen und Deko" : ziel === "kalender" ? "Kalenderregeln und Schmuck-Reihenfolge" : ziel === "ereignisse" ? "Alle Zeitereignisse" : "Der Eintrag"} liegt in der Zwischenablage.`
        : "Kopieren wurde vom Browser blockiert. Bitte die Liste als .txt herunterladen.",
    );
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setKopiert(null), 2400);
  };

  const ladeTxt = () => {
    const blob = new Blob([allesAlsText()], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Adventstueren-und-Zeitereignisse.txt";
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    setHinweis("Liste als .txt heruntergeladen.");
  };

  return (
    <div className="bg-room grid-floor relative min-h-[100dvh] w-full overflow-x-hidden">
      <div className="relative mx-auto w-full max-w-[1140px] px-3 py-4 sm:px-5 sm:py-6">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-[9px] tracking-[0.24em] text-teal sm:text-[10px]">ADVENTSHAUS · KOPIERLISTE</span>
              <a
                href="#adventshaus"
                className="rounded bg-[#132a33] px-2.5 py-1 font-display text-[9px] tracking-[0.16em] text-amber-glow ring-1 ring-white/10 transition hover:bg-ink-700"
              >
                ← ZUM HAUS
              </a>
              <a
                href="#patch"
                className="rounded bg-[#132a33] px-2.5 py-1 font-display text-[9px] tracking-[0.16em] text-mint-200 ring-1 ring-white/10 transition hover:bg-ink-700"
              >
                PATCH / ZIP
              </a>
            </div>
            <h1 className="mt-2 font-display text-[22px] leading-none text-mint-50 sm:text-[30px]">
              TÜRCHEN &amp; <span className="text-amber-glow">ZEITEN</span>
            </h1>
            <p className="mt-2 max-w-[640px] text-[12.5px] leading-relaxed text-mint-200 sm:text-[13.5px]">
              Alle 24 Adventshaus-Türchen mit dem, was sie freischalten, die drei Sofort-Freigaben und alle Abläufe, die an Uhrzeit, Wochentag oder Datum hängen.
            </p>
          </div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <KopierKnopf art="gross" text={allesAlsText()} ziel="alles" kopiert={kopiert} onKopieren={kopiere} />
            <button
              type="button"
              onClick={ladeTxt}
              className="btn-press min-h-11 rounded-lg bg-[#132a33] px-3.5 py-2.5 text-[12px] font-medium tracking-wide text-mint-200 ring-1 ring-white/10 transition hover:bg-ink-700 hover:text-mint-50"
            >
              ↓ .txt
            </button>
          </div>
        </header>

        <div className="mt-4 rounded-xl bg-[#0a1c23]/92 p-3 ring-1 ring-white/10 sm:p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="font-display text-[9px] tracking-[0.2em] text-amber-glow">AKTUELLER PATCH IM UFO &amp; SCHLITTEN</div>
              <div className="mt-1 font-mono text-[13px] text-mint-50">{PATCH_ZIP}</div>
            </div>
            <span className="rounded bg-[#0b2a25] px-2 py-1 text-[10px] font-medium tracking-wide text-teal ring-1 ring-teal/25">
              Echtzeit · Europe/Berlin
            </span>
          </div>
          <p className="mt-2 text-[12px] leading-relaxed text-mint-200">{STATUS_TEXT}</p>
          <p className="mt-1 text-[11.5px] text-mint-400">
            {TV_TEXT.sendungen} TV-Sendungen · je {TV_TEXT.sendungsLaenge} · CH1 im Automatikbetrieb höchstens dreimal.
          </p>
        </div>

        <section className="mt-4 rounded-xl bg-[#0a1c23]/92 p-3.5 ring-1 ring-white/10 sm:p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-display text-[11px] tracking-[0.18em] text-amber-glow">TAGESPLAN · ZEITFENSTER</h2>
              <p className="mt-1 text-[11.5px] leading-relaxed text-mint-400">
                Chronologisch: <span className="text-teal">AKTION</span> = automatische Handlung oder Termin, <span className="text-mint-200">RUHE</span> = nichts passiert automatisch.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={tagesDatum}
                onChange={(e) => setTagesDatum(e.target.value)}
                aria-label="Datum für den Tagesplan"
                className="min-h-9 rounded-md bg-[#07161c] px-2 py-1 text-[12px] text-mint-50 ring-1 ring-white/10 focus:ring-teal/50"
              />
              <KopierKnopf art="klein" text={planText} ziel="tagesplan" kopiert={kopiert} onKopieren={kopiere} />
              <button
                type="button"
                onClick={() => ladeDatei(planText, `Tagesplan-${tagesDatum}.txt`)}
                className="btn-press min-h-9 rounded-md bg-[#132a33] px-2.5 py-1.5 text-[11px] font-medium text-mint-200 ring-1 ring-white/10 hover:bg-ink-700 hover:text-teal"
              >
                ↓ .txt
              </button>
            </div>
          </div>
          <p className="mt-2 text-[11px] text-mint-400">
            {plan.datumText} · {plan.aktionen} Aktionen · Ruhe gesamt {Math.floor(plan.ruheMinuten / 60)} Std. {plan.ruheMinuten % 60} Min.
          </p>
          <ol className="luni-liste mt-3 max-h-[52dvh] space-y-1.5 overflow-y-auto pr-1">
            {plan.fenster.map((f) => {
              const dauer = f.bis - f.von;
              const zeit = dauer < 120
                ? `${planZeit(f.von)} · ca. ${Math.round(dauer)} Sek.`
                : `${planZeit(f.von)}–${planZeit(f.bis)}`;
              return (
                <li
                  key={`${f.von}-${f.typ}-${f.titel}`}
                  className={`rounded-lg px-2.5 py-1.5 ring-1 ${f.typ === "aktion" ? "bg-[#0b2a25]/70 ring-teal/25" : "bg-[#07161c] ring-white/8"}`}
                >
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="font-mono text-[11.5px] text-mint-50">{zeit}</span>
                    <span className={`rounded px-1.5 py-0.5 text-[9.5px] font-semibold tracking-wide ${f.typ === "aktion" ? "bg-teal/15 text-teal" : "bg-white/5 text-mint-400"}`}>
                      {f.typ === "aktion" ? "AKTION" : "RUHE"}
                    </span>
                    <span className="text-[12.5px] font-semibold text-mint-50">{f.titel}</span>
                  </div>
                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-mint-400">{f.text}</p>
                </li>
              );
            })}
          </ol>
          <div className="mt-3 border-t border-white/8 pt-2.5">
            <div className="font-display text-[9px] tracking-[0.18em] text-teal">HINWEISE</div>
            <ul className="mt-1.5 space-y-1 text-[11px] leading-relaxed text-mint-400">
              {plan.hinweise.map((h) => <li key={h}>• {h}</li>)}
            </ul>
          </div>
        </section>

        <section className="mt-4 rounded-xl bg-[#0a1c23]/92 p-3.5 ring-1 ring-white/10 sm:p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-display text-[11px] tracking-[0.18em] text-amber-glow">LEERZEITEN · IDLE &amp; LEERLAUF</h2>
              <p className="mt-1 text-[11.5px] leading-relaxed text-mint-400">
                In Leerzeiten bleibt Luni in {Math.round(LEERLAUF_ZEITEN.idleAnteil * 100)} % der Fälle stehen (Idle), sonst geht sie durchs Haus. Pause zwischen zwei Entscheidungen {LEERLAUF_ZEITEN.warten[0]}–{LEERLAUF_ZEITEN.warten[1]} s; nach einem Spielerbefehl {LEERLAUF_ZEITEN.pauseNachEingabe} s Ruhe.
              </p>
            </div>
            <KopierKnopf art="klein" text={leerlaufAlsText()} ziel="leerlauf" kopiert={kopiert} onKopieren={kopiere} />
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <div className="font-display text-[9px] tracking-[0.18em] text-teal">IDLE-AKTIONEN · JE EIN STEIN UNTER DEM HAUS</div>
              <ul className="mt-2 space-y-1.5">
                {IDLE_AKTIONEN.map((a) => (
                  <li key={a.art} className="rounded-lg bg-[#07161c] px-2.5 py-2 ring-1 ring-white/8">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[12.5px] font-semibold text-mint-50">{a.name}</span>
                      <span className="font-mono text-[10.5px] text-mint-400">{a.dauer.toFixed(1)} s</span>
                    </div>
                    <p className="mt-0.5 text-[11.5px] leading-relaxed text-mint-400">{a.text}</p>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <div className="font-display text-[9px] tracking-[0.18em] text-teal">LEERLAUF-AKTIONEN · ZUFÄLLIG, NACH GEWICHT</div>
              <ul className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {LEERLAUF_AKTIONEN.map((a) => (
                  <li key={a.id} className="rounded-lg bg-[#07161c] px-2.5 py-1.5 ring-1 ring-white/8">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[12px] font-semibold text-mint-50">{a.name}</span>
                      <span className="font-mono text-[10px] text-mint-400">
                        {a.dauer ? `${a.dauer[0]}–${a.dauer[1]} s` : a.eigen ? "eigener Ablauf" : "Weg"} · ×{a.gewicht}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-mint-400">{a.text}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="mt-4 rounded-xl bg-[#0a1c23]/92 p-3.5 ring-1 ring-white/10 sm:p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-[11px] tracking-[0.18em] text-amber-glow">SOFORT AB DER EINRICHTUNG</h2>
              <p className="mt-1 text-[11.5px] leading-relaxed text-mint-400">Diese drei Dinge brauchen kein Türchen.</p>
            </div>
            <KopierKnopf art="klein" text={SOFORT_TEXT} ziel="sofort" kopiert={kopiert} onKopieren={kopiere} />
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {SOFORT_AB_EINRICHTUNG.map((e) => (
              <div key={e.name} className="rounded-lg bg-[#07161c] p-2.5 ring-1 ring-white/8">
                <div className="text-[12.5px] font-semibold leading-snug text-mint-50">{e.name}</div>
                <div className="mt-0.5 text-[10px] uppercase tracking-[0.14em] text-teal">{e.ort}</div>
                <p className="mt-1.5 text-[11.5px] leading-relaxed text-mint-200">{e.text}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <a
            href="#tueren"
            className="rounded-full bg-[#132a33] px-3 py-1.5 text-[11px] text-mint-200 ring-1 ring-white/10 transition hover:text-teal"
          >
            24 Türchen
          </a>
          <a
            href="#kalender"
            className="rounded-full bg-[#132a33] px-3 py-1.5 text-[11px] text-mint-200 ring-1 ring-white/10 transition hover:text-teal"
          >
            Kalendertafel
          </a>
          <a
            href="#zeiten"
            className="rounded-full bg-[#132a33] px-3 py-1.5 text-[11px] text-mint-200 ring-1 ring-white/10 transition hover:text-teal"
          >
            Zeit &amp; Datum
          </a>
          <span aria-live="polite" className="min-w-0 flex-1 text-right text-[11px] text-mint-400">
            {hinweis}
          </span>
        </div>

        <section id="tueren" className="mt-5 scroll-mt-3">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-[16px] tracking-[0.12em] text-mint-50 sm:text-[19px]">24 TÜRCHEN</h2>
              <p className="mt-1 text-[12px] text-mint-400">Jede Zahl, ihr Ausbau im Adventshaus und die zusätzliche Deko im Haus.</p>
            </div>
            <KopierKnopf art="klein" text={tuerenAlsText()} ziel="tueren" kopiert={kopiert} onKopieren={kopiere} />
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
            {TUEREN.map((t) => (
              <TuerKarte key={t.tag} tuer={t} kopiert={kopiert} onKopieren={kopiere} />
            ))}
          </div>
        </section>

        <section id="kalender" className="mt-6 scroll-mt-3">
          <h2 className="font-display text-[16px] tracking-[0.12em] text-mint-50 sm:text-[19px]">KALENDERTAFEL</h2>
          <p className="mt-1 text-[12px] text-mint-400">Was unabhängig von einer einzelnen Türchenzahl an der Tafel passiert.</p>
          <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="rounded-xl bg-[#0a1c23]/92 p-3.5 ring-1 ring-white/10 sm:p-4">
              <ul className="space-y-2.5">
                {KALENDER_REGELN.map((regel) => (
                  <li key={regel} className="flex gap-2.5 text-[12.5px] leading-relaxed text-mint-200">
                    <span aria-hidden="true" className="mt-0.5 text-amber-glow">✦</span>
                    <span>{regel}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex flex-wrap gap-2">
                <KopierKnopf
                  art="klein"
                  text={kalenderAlsText()}
                  ziel="kalender"
                  kopiert={kopiert}
                  onKopieren={kopiere}
                />
                <span className="self-center text-[10.5px] text-mint-400">{SCHMUCK_REIHENFOLGE.length} Schmuckstücke · 24 Lampen · 4 Glaskugeln</span>
              </div>
            </div>
            <details className="group rounded-xl bg-[#0a1c23]/92 p-3.5 ring-1 ring-white/10 sm:p-4" open>
              <summary className="cursor-pointer list-none font-display text-[10px] tracking-[0.18em] text-teal outline-none">
                SCHMUCK-REIHENFOLGE <span className="text-mint-400 group-open:hidden">· aufklappen</span>
              </summary>
              <ol className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11.5px] text-mint-200">
                {SCHMUCK_REIHENFOLGE.map((stueck, i) => (
                  <li key={stueck} className="flex gap-1.5">
                    <span className="w-4 shrink-0 text-right text-mint-400">{i + 1}.</span>
                    <span>{stueck}</span>
                  </li>
                ))}
              </ol>
              <p className="mt-2.5 text-[10.5px] leading-relaxed text-mint-400">Die Nummer zählt die geöffneten Türchen, nicht die goldene Türchenzahl.</p>
            </details>
          </div>
        </section>

        <section id="zeiten" className="mt-6 scroll-mt-3">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-[16px] tracking-[0.12em] text-mint-50 sm:text-[19px]">ZEIT &amp; DATUM</h2>
              <p className="mt-1 max-w-[740px] text-[12px] leading-relaxed text-mint-400">
                Echte Berliner Uhr, echter Kalender. Automatische Abläufe, Datumsregeln und die Fernseh-Routine des Tages.
              </p>
            </div>
            <KopierKnopf art="klein" text={ereignisseAlsText()} ziel="ereignisse" kopiert={kopiert} onKopieren={kopiere} />
          </div>
          <div className="mt-3 space-y-4">
            {GRUPPEN.map((gruppe) => {
              const eintraege = ZEITEREIGNISSE.filter((e) => e.gruppe === gruppe);
              if (!eintraege.length) return null;
              return (
                <div key={gruppe}>
                  <h3 className={`font-display text-[10px] tracking-[0.2em] ${GRUPPEN_FARBE[gruppe]}`}>
                    {GRUPPEN_NAMEN[gruppe].toUpperCase()}
                  </h3>
                  <div className="mt-2 grid grid-cols-1 gap-2.5 xl:grid-cols-2">
                    {eintraege.map((e) => (
                      <EreignisKarte key={e.id} ereignis={e} kopiert={kopiert} onKopieren={kopiere} />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <div className="mt-6 rounded-xl bg-[#081820]/90 p-3.5 ring-1 ring-white/8 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-display text-[9px] tracking-[0.2em] text-teal">ALLES AUF EINMAL</div>
              <p className="mt-1 text-[11.5px] leading-relaxed text-mint-400">
                Kopiert Kopf, alle 24 Türchen, die Kalenderregeln, die Schmuck-Reihenfolge und alle Zeitereignisse als reinen Text.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <KopierKnopf art="gross" text={allesAlsText()} ziel="alles" kopiert={kopiert} onKopieren={kopiere} />
              <button
                type="button"
                onClick={ladeTxt}
                className="btn-press min-h-11 rounded-lg bg-[#132a33] px-3.5 py-2.5 text-[12px] text-mint-200 ring-1 ring-white/10 hover:bg-ink-700"
              >
                ↓ .txt
              </button>
            </div>
          </div>
          <p className="mt-3 border-t border-white/8 pt-2.5 text-[10.5px] leading-relaxed text-mint-400">
            Quellen: adventshaus-ausbau.ts, deko.ts, advent.ts, advent-schmuck.ts, tagesroutine.ts, abendzeiten.ts, tv.ts, wetter.ts, muell.ts, nikolaus-besuch.ts, house.ts.
            Diese Seite ist Dokumentation außerhalb der 960×600-Spielbühne. Das Haus selbst bleibt unverändert.
          </p>
        </div>
      </div>
    </div>
  );
}
