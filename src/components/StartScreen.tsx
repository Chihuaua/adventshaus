import { useEffect, useState, type ReactNode } from "react";
import { Icon } from "@/components/Icons";
import { patchZipHerunterladen } from "@/components/PatchView";
import StartScene from "@/components/StartScene";
import { sfx } from "@/game/audio";
import { GESCHENK_FORM } from "@/game/geschenk";
import { PATCH_DATEIEN, PATCH_ZIP } from "@/game/patch";
import { zipErzeugen } from "@/game/zip";

/**
 * LCL-Startbildschirm vor dem Haus.
 * Bewusst außerhalb der Spielbühne: Hier darf Text als DOM stehen, im Haus
 * selbst bleibt die 960×600-Bühne weiterhin reines Canvas.
 */
function berlinJetzt() {
  const jetzt = new Date();
  try {
    const zeit = new Intl.DateTimeFormat("de-DE", {
      timeZone: "Europe/Berlin",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(jetzt);
    return zeit;
  } catch {
    return `${String(jetzt.getHours()).padStart(2, "0")}:${String(jetzt.getMinutes()).padStart(2, "0")}`;
  }
}

const CHIPS = ["Vier Etagen", "Echte Uhrzeit", "Kein Punktestand"];

function Tasten({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex h-6 min-w-6 items-center justify-center gap-1 rounded border border-white/15 bg-[#0b222b] px-1.5 font-display text-[10px] leading-none tracking-[0.08em] text-mint-50 shadow-[0_2px_0_rgba(0,0,0,0.35)]">
      {children}
    </kbd>
  );
}

type SteuerArt = "zeigen" | "wechseln" | "zurueck" | "ton";

function SteuerSymbol({ art }: { art: SteuerArt }) {
  switch (art) {
    case "zeigen":
      return <><Icon name="pointer" size={23} /><span className="text-mint-400/50">/</span><Icon name="touch" size={23} /></>;
    case "wechseln":
      return <Icon name="arrows" size={26} />;
    case "zurueck":
      return <Tasten>Esc</Tasten>;
    case "ton":
      return <><Tasten>M</Tasten><Icon name="sound" size={20} /></>;
  }
}

/** Bewegung und Auswahl: zwei Zeilen links in der Steuerung. */
const STEUERUNG: readonly { art: SteuerArt; taste: string; was: string }[] = [
  { art: "zeigen", taste: "Mauszeiger / Finger", was: "Objekt berühren" },
  { art: "wechseln", taste: "Pfeiltasten", was: "Ziele wechseln" },
];

/** Esc und Ton: eigener Block rechts daneben. */
const TASTEN: readonly { art: SteuerArt; taste: string; was: string }[] = [
  { art: "zurueck", taste: "Esc", was: "Zurück oder schließen" },
  { art: "ton", taste: "M", was: "Ton an / aus" },
];

function SteuerZeile({ art, taste, was, bündig = false }: { art: SteuerArt; taste: string; was: string; bündig?: boolean }) {
  return (
    <div className="grid grid-cols-[7.25rem_minmax(0,1fr)] items-center gap-x-3">
      <dt>
        <span className="sr-only">{taste}</span>
        <span aria-hidden="true" className={`flex h-7 items-center gap-1.5 text-teal ${bündig ? "justify-start" : "justify-center"}`}>
          <SteuerSymbol art={art} />
        </span>
      </dt>
      <dd className="text-mint-200">{was}</dd>
    </div>
  );
}

export default function StartScreen() {
  const [uhr, setUhr] = useState(berlinJetzt);
  // Nur in der laufenden Vorschau-Sitzung (wenn PATCH_DATEIEN gefüllt sind);
  // im eingespielten Stand / Geschenk-Download ist aktuell.patch leer → kein Link.
  const hatPatch = PATCH_DATEIEN.some((d) => Boolean(d.inhalt));
  const [zipUrl, setZipUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!hatPatch) return;
    const url = URL.createObjectURL(
      new Blob([zipErzeugen(PATCH_DATEIEN) as BlobPart], { type: "application/zip" }),
    );
    setZipUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [hatPatch]);

  useEffect(() => {
    const takt = window.setInterval(() => setUhr(berlinJetzt()), 1000);
    return () => window.clearInterval(takt);
  }, []);

  return (
    <main className="bg-room grid-floor relative flex min-h-[100dvh] w-full flex-col items-center justify-center overflow-x-hidden p-2 sm:p-4">
      <div className="relative w-full max-w-[1140px]">
        {/* Kopfzeile im Stil des Hauses */}
        <header className="mb-1.5 flex flex-wrap items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="pixel-corners grid h-8 w-8 place-items-center border border-amber-glow/35 bg-[#10262d] font-display text-[10px] tracking-[0.02em] text-amber-glow shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
            >
              LCL
            </span>
            <span className="font-display text-[10px] leading-tight tracking-[0.24em] text-mint-50 sm:text-[12px]">
              LITTLE COMPUTER LUNI
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {hatPatch && (
              <>
                <a
                  href="downloads/Adventshaus-Arbeitsansicht.html"
                  download="Adventshaus-Arbeitsansicht.html"
                  className="btn-press inline-flex min-h-7 items-center gap-1.5 rounded bg-amber-glow px-2.5 py-1 font-display text-[9px] tracking-[0.12em] text-ink-950 transition hover:bg-[#ffc466]"
                >
                  <span aria-hidden="true">↓</span>
                  Adventshaus-Arbeitsansicht.html
                </a>
                <a
                  href="downloads/Adventshaus.html"
                  download="Adventshaus.html"
                  className="btn-press inline-flex min-h-7 items-center gap-1.5 rounded bg-[#132a33] px-2.5 py-1 font-display text-[9px] tracking-[0.12em] text-mint-50 ring-1 ring-white/15 transition hover:bg-ink-700"
                >
                  <span aria-hidden="true">↓</span>
                  Adventshaus.html
                </a>
                <a
                  href="downloads/Adventshaus-Datum.html"
                  download="Adventshaus-Datum.html"
                  className="btn-press inline-flex min-h-7 items-center gap-1.5 rounded bg-teal px-2.5 py-1 font-display text-[9px] tracking-[0.12em] text-ink-950 transition hover:brightness-110"
                >
                  <span aria-hidden="true">↓</span>
                  Adventshaus-Datum.html
                </a>
                <a
                  href={zipUrl ?? "#"}
                  download={PATCH_ZIP}
                  onClick={(e) => {
                    if (!zipUrl) {
                      e.preventDefault();
                      patchZipHerunterladen(PATCH_ZIP);
                    }
                  }}
                  className="btn-press inline-flex min-h-7 items-center gap-1.5 rounded bg-[#132a33] px-2.5 py-1 font-display text-[9px] tracking-[0.12em] text-amber-glow ring-1 ring-amber-glow/35 transition hover:bg-ink-700 hover:text-mint-50"
                >
                  <span aria-hidden="true">↓</span>
                  {PATCH_ZIP}
                </a>
              </>
            )}
            <span className="hidden items-center gap-1.5 text-[10px] tracking-[0.12em] text-mint-400/90 sm:inline-flex">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-teal" />
              Berlin · {uhr}
            </span>
          </div>
        </header>

        {/* Monitorrahmen */}
        <section className="bezel rounded-[18px] p-1.5 sm:rounded-[22px] sm:p-3">
          <div className="screen-glass relative overflow-hidden rounded-[10px] bg-[#04121a] sm:rounded-[13px]">
            {/* feine Zeilen wie auf einem alten Monitor */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-30 bg-[repeating-linear-gradient(0deg,rgba(238,247,242,0.035)_0px,rgba(238,247,242,0.035)_1px,transparent_1px,transparent_3px)] opacity-70"
            />

            <div className="relative z-10 grid lg:grid-cols-[1.1fr_0.9fr]">
              {/* Textteil */}
              {/* Linke Textkante = Textkante von „LITTLE COMPUTER LUNI“ (2.75rem minus Rahmenabstand 0.375rem / sm 0.75rem). */}
              <div className="order-1 flex flex-col justify-center py-5 pr-5 pl-[2.375rem] sm:py-7 sm:pr-7 sm:pl-8 lg:py-9 lg:pr-9">

                {/*
                  Optisch bündig mit LITTLE / COMPUTER / LUNI: Die Titelschrift (Silkscreen) hat 0.125 em Randabstand vor
                  dem Buchstaben, diese Zeile (Space Grotesk 500, 10 px) nur 0.047 em = 0.47 px. Der Versatz gleicht beides
                  aus und wächst mit der Titelgröße (dieselbe clamp-Formel wie die h1). Der übrige Block bleibt unverändert.
                */}
                <p
                  className="text-[10px] font-medium tracking-[0.3em] text-amber-glow/90"
                  style={{ marginLeft: "calc(clamp(2rem, 5.2vw, 3.5rem) * 0.125 - 0.47px)" }}
                >
                  DAS ADVENTSHAUS
                </p>
                <h1 className="mt-3 font-display text-[clamp(2rem,5.2vw,3.5rem)] leading-[1.02] tracking-[-0.02em] text-mint-50 text-shadow-hard">
                  LITTLE
                  <br />
                  COMPUTER
                  <br />
                  <span className="text-amber-glow">LUNI</span>
                </h1>

                <p className="mt-5 max-w-[43ch] text-[13px] leading-[1.75] text-mint-200 sm:text-sm">
                  Luni wohnt in einem Haus mit vier Etagen und lebt nach der echten Uhr in Berlin.
                  Du schaust zu, berührst ein Objekt – und Luni geht hin.
                  <span className="mt-2.5 block text-mint-50">Keine Punkte, kein Zeitlimit, kein Verlieren.</span>
                </p>

                <div className="mt-4 flex flex-wrap gap-x-3 gap-y-1 text-[10px] tracking-[0.04em] text-mint-400">
                  {CHIPS.map((chip, index) => (
                    <span key={chip} className="inline-flex items-center gap-3">
                      {index > 0 && <span aria-hidden="true" className="text-mint-400/50">·</span>}
                      {chip}
                    </span>
                  ))}
                </div>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <a
                    href="#adventshaus"
                    onClick={() => {
                      // Der Browser erlaubt Ton nur nach einer Nutzereingabe:
                      // der Klick auf den Startknopf ist diese Eingabe.
                      sfx.ensure();
                    }}
                    className="btn-press group inline-flex items-center justify-center gap-2.5 rounded-md bg-amber-glow px-4 py-3 font-display text-[11px] tracking-[0.16em] text-ink-950 shadow-[0_4px_0_#a86b17,0_10px_24px_-10px_rgba(255,182,72,0.7)] outline-none ring-offset-2 ring-offset-[#04121a] hover:bg-[#ffc466] focus-visible:ring-2 focus-visible:ring-mint-50"
                  >
                    <span
                      aria-hidden="true"
                      className="block h-0 w-0 border-y-[5px] border-l-[8px] border-y-transparent border-l-ink-950 transition-transform group-hover:translate-x-0.5"
                    />
                    {GESCHENK_FORM ? "HAUS BETRETEN" : "ADVENTSHAUS · ARBEIT"}
                    <span aria-hidden="true" className="text-[13px] leading-none">→</span>
                  </a>
                  {!GESCHENK_FORM && (
                    <a
                      href="#geschenk"
                      onClick={() => {
                        sfx.ensure();
                      }}
                      className="btn-press inline-flex items-center justify-center gap-2 rounded-md border border-teal/40 bg-[#0d2029]/90 px-4 py-3 font-display text-[11px] tracking-[0.14em] text-teal outline-none ring-offset-2 ring-offset-[#04121a] hover:border-teal hover:bg-[#143039] hover:text-mint-50 focus-visible:ring-2 focus-visible:ring-mint-50"
                    >
                      VERSCHENK-VERSION
                      <span aria-hidden="true" className="text-[13px] leading-none">→</span>
                    </a>
                  )}
                </div>
              </div>

              {/* Gezeichnetes Haus */}
              <div className="relative order-2 h-[260px] overflow-hidden border-t border-white/10 sm:h-[310px] lg:h-auto lg:min-h-[420px] lg:border-l lg:border-t-0">
                <StartScene />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_45%,transparent_35%,rgba(4,18,26,0.55)_100%)]"
                />
              </div>
            </div>

            {/* Zwei ausbalancierte Textspalten, passend zu den verbliebenen Inhalten. */}
            <div className="relative z-10 grid border-t border-white/10 bg-[#06151c]/75 md:grid-cols-[0.85fr_1.15fr]">
              <section aria-labelledby="start-spiel" className="min-w-0 border-b border-white/10 py-5 pr-5 pl-[2.375rem] sm:py-6 sm:pr-6 sm:pl-8 md:border-b-0 md:border-r">
                <h2 id="start-spiel" className="font-display text-[10px] tracking-[0.24em] text-teal">
                  DAS SPIEL
                </h2>
                <p className="mt-3 max-w-[44ch] text-[11px] leading-[1.8] text-mint-200 sm:text-[12px]">
                  Luni führt ihren Tag selbst: Aufstehen, Kaffee, Mittagessen, Hunde, Fernsehen, Duschen, Schlafen.
                </p>
              </section>

              <section aria-labelledby="start-steuerung" className="min-w-0 p-5 sm:p-6">
                {/* Überschrift mittig über dem senkrechten Trennstrich links neben Esc und M (50 % + halber gap-5). */}
                <h2 id="start-steuerung" className="font-display text-[10px] tracking-[0.24em] text-teal sm:ml-[calc(50%+0.625rem)] sm:w-fit sm:-translate-x-1/2">
                  STEUERUNG
                </h2>
                <div className="mt-4 flex flex-col gap-4 text-[11px] leading-relaxed text-mint-200 sm:flex-row sm:items-start sm:gap-5 sm:text-[12px]">
                  <dl className="min-w-0 space-y-3 sm:flex-1">
                    {STEUERUNG.map(({ art, taste, was }) => <SteuerZeile key={art} art={art} taste={taste} was={was} />)}
                  </dl>
                  <dl className="min-w-0 space-y-3 border-t border-white/10 pt-4 sm:flex-1 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
                    {TASTEN.map(({ art, taste, was }) => <SteuerZeile key={art} art={art} taste={taste} was={was} bündig />)}
                  </dl>
                </div>
              </section>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
