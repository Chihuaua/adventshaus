import { useEffect, useState } from "react";
import StartScene from "@/components/StartScene";
import { ladeAdvent, speichereAdvent } from "@/game/advent";
import { sfx } from "@/game/audio";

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
    const datum = new Intl.DateTimeFormat("de-DE", {
      timeZone: "Europe/Berlin",
      weekday: "long",
      day: "2-digit",
      month: "long",
      year: "numeric",
    }).format(jetzt);
    return { zeit, datum };
  } catch {
    return {
      zeit: `${String(jetzt.getHours()).padStart(2, "0")}:${String(jetzt.getMinutes()).padStart(2, "0")}`,
      datum: jetzt.toLocaleDateString("de-DE"),
    };
  }
}

const CHIPS = ["Vier Etagen", "Echte Uhrzeit", "Kein Punktestand"];

function Tasten({ children }: { children: string }) {
  return (
    <kbd className="inline-flex min-w-[1.6rem] items-center justify-center rounded border border-white/15 bg-[#0b222b] px-1.5 py-0.5 font-display text-[10px] leading-none tracking-[0.08em] text-mint-50 shadow-[0_2px_0_rgba(0,0,0,0.35)]">
      {children}
    </kbd>
  );
}

const STEUERUNG: readonly { taste: string; was: string }[] = [
  { taste: "Zeiger / Finger", was: "Objekt im Haus berühren – Luni geht hin." },
  { taste: "Pfeiltasten", was: "Benannte Stationen durchschalten." },
  { taste: "Enter / Leertaste", was: "Auswahl bestätigen." },
  { taste: "Esc", was: "Auswahl lösen oder Fenster schließen." },
  { taste: "M", was: "Ton stumm oder wieder an." },
];

export default function StartScreen() {
  const [uhr, setUhr] = useState(berlinJetzt);

  // Jeder Aufruf des Startbildschirms setzt die Türchen zurück (Teststand).
  useEffect(() => {
    const jahr = Number(
      new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric" }).format(new Date()),
    );
    const stand = ladeAdvent(jahr, "adventshaus");
    stand.offen = [];
    stand.reihenfolge = [];
    speichereAdvent(stand, "adventshaus");
  }, []);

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
            <div className="flex flex-col">
              <span className="font-display text-[10px] leading-tight tracking-[0.24em] text-mint-50 sm:text-[12px]">
                LITTLE COMPUTER LUNI
              </span>
              <span className="font-display text-[8px] leading-tight tracking-[0.24em] text-mint-400/80 sm:text-[9px]">
                DAS ADVENTSHAUS · STARTBILDSCHIRM
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 text-[10px] tracking-[0.12em] text-mint-400/90 sm:inline-flex">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-teal" />
              Berlin · {uhr.zeit}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded border border-amber-glow/35 bg-amber-glow/10 px-2 py-1 font-display text-[9px] tracking-[0.16em] text-amber-glow">
              <span aria-hidden="true" className="anim-blink h-1.5 w-1.5 rounded-full bg-amber-glow" />
              UNFERTIGE VERSION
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
              <div className="order-1 flex flex-col justify-center p-4 sm:p-6 lg:p-8">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  <span className="font-display text-[9px] tracking-[0.26em] text-teal">LCL · SYSTEM START</span>
                  <span className="h-px w-6 bg-teal/40" aria-hidden="true" />
                  <span className="font-display text-[9px] tracking-[0.14em] text-mint-400">{uhr.datum}</span>
                </div>

                <p className="mt-4 text-[10px] font-medium tracking-[0.3em] text-amber-glow/90">DAS ADVENTSHAUS</p>
                <h1 className="mt-1.5 font-display text-[clamp(2rem,5.2vw,3.5rem)] leading-[0.92] tracking-[-0.02em] text-mint-50 text-shadow-hard">
                  LITTLE
                  <br />
                  COMPUTER
                  <br />
                  <span className="text-amber-glow">LUNI</span>
                </h1>

                <p className="mt-4 max-w-[48ch] text-[13px] leading-relaxed text-mint-200 sm:text-sm">
                  Luni wohnt in einem Haus mit vier Etagen und lebt nach der echten Uhr in Berlin.
                  Du schaust zu, berührst ein Objekt – und Luni geht hin. <span className="text-mint-50">Keine Punkte, kein Zeitlimit, kein Verlieren.</span>
                </p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {CHIPS.map((chip) => (
                    <span
                      key={chip}
                      className="rounded border border-white/10 bg-white/[0.035] px-2 py-1 text-[10px] tracking-[0.04em] text-mint-200"
                    >
                      {chip}
                    </span>
                  ))}
                </div>

                <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                  <a
                    href="#adventshaus"
                    onClick={() => {
                      // Der Browser erlaubt Ton nur nach einer Nutzereingabe:
                      // der Klick auf „Haus betreten“ ist diese Eingabe.
                      sfx.ensure();
                    }}
                    className="btn-press group inline-flex items-center justify-center gap-2.5 rounded-md bg-amber-glow px-4 py-3 font-display text-[11px] tracking-[0.16em] text-ink-950 shadow-[0_4px_0_#a86b17,0_10px_24px_-10px_rgba(255,182,72,0.7)] outline-none ring-offset-2 ring-offset-[#04121a] hover:bg-[#ffc466] focus-visible:ring-2 focus-visible:ring-mint-50"
                  >
                    <span
                      aria-hidden="true"
                      className="block h-0 w-0 border-y-[5px] border-l-[8px] border-y-transparent border-l-ink-950 transition-transform group-hover:translate-x-0.5"
                    />
                    HAUS BETRETEN
                    <span aria-hidden="true" className="text-[13px] leading-none">→</span>
                  </a>
                  <span className="text-[10px] leading-snug text-mint-400">
                    Maus, Finger oder Tastatur
                    <br className="hidden sm:block" />
                    <span className="text-mint-400/80"> · gespeicherter Stand wird geladen</span>
                  </span>
                </div>

                <p className="mt-3 inline-flex items-start gap-1.5 text-[10px] leading-snug text-amber-glow/90">
                  <span aria-hidden="true" className="mt-px font-display text-[9px]">!</span>
                  Unfertige Version – einzelne Abläufe und Räume sind noch in Arbeit.
                </p>
              </div>

              {/* Gezeichnetes Haus */}
              <div className="relative order-2 h-[260px] overflow-hidden border-t border-white/10 sm:h-[310px] lg:h-auto lg:min-h-[420px] lg:border-l lg:border-t-0">
                <StartScene />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_45%,transparent_35%,rgba(4,18,26,0.55)_100%)]"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-[#04121a] via-[#04121a]/75 to-transparent p-3 sm:p-4">
                  <div>
                    <p className="font-display text-[9px] tracking-[0.22em] text-amber-glow">DAS ADVENTSHAUS</p>
                    <p className="mt-1 text-[11px] leading-snug text-mint-200">Vier Etagen · Echtzeit · handgezeichnet</p>
                  </div>
                  <span className="hidden rounded border border-teal/25 bg-[#04121a]/70 px-2 py-1 font-display text-[8px] tracking-[0.2em] text-teal sm:block">
                    LIVE
                  </span>
                </div>
              </div>
            </div>

            {/* Drei Infospalten, fest im Bildschirm */}
            <div className="relative z-10 grid border-t border-white/10 bg-[#06151c]/75 md:grid-cols-3">
              <section aria-labelledby="start-spiel" className="border-b border-white/10 p-4 sm:p-5 md:border-b-0 md:border-r">
                <h2 id="start-spiel" className="font-display text-[10px] tracking-[0.24em] text-teal">
                  DAS SPIEL
                </h2>
                <ul className="mt-2.5 space-y-1.5 text-[11px] leading-relaxed text-mint-200 sm:text-[12px]">
                  <li className="flex gap-1.5">
                    <span aria-hidden="true" className="text-mint-400">·</span>
                    Luni führt ihren Tag selbst: Aufstehen, Kaffee, Mittagessen, Hunde, Fernsehen, Duschen, Schlafen.
                  </li>
                  <li className="flex gap-1.5">
                    <span aria-hidden="true" className="text-mint-400">·</span>
                    Die 24 Türchen im Adventshaus lassen sich schon jetzt alle öffnen (Teststand). Die Bindung an das Datum kommt erst mit der Fertigstellung; Tag 1 und dieser Bildschirm setzen sie zurück.
                  </li>
                </ul>
              </section>

              <section aria-labelledby="start-steuerung" className="border-b border-white/10 p-4 sm:p-5 md:border-b-0 md:border-r">
                <h2 id="start-steuerung" className="font-display text-[10px] tracking-[0.24em] text-teal">
                  STEUERUNG
                </h2>
                <dl className="mt-2.5 space-y-1.5 text-[11px] leading-snug text-mint-200 sm:text-[12px]">
                  {STEUERUNG.map(({ taste, was }) => (
                    <div key={taste} className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <dt><Tasten>{taste}</Tasten></dt>
                      <dd className="text-mint-200">{was}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-2 text-[10px] leading-snug text-mint-400">
                  Im Fernsehen und bei Flauschi führen Pfeiltasten und Enter durch die Bedienung; Esc bringt zurück.
                </p>
              </section>

              <section
                aria-labelledby="start-unfertig"
                className="relative bg-[linear-gradient(135deg,rgba(255,182,72,0.07),rgba(255,182,72,0.015))] p-4 sm:p-5"
              >
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="grid h-5 w-5 place-items-center border border-amber-glow/45 bg-amber-glow/10 font-display text-[9px] text-amber-glow"
                  >
                    !
                  </span>
                  <h2 id="start-unfertig" className="font-display text-[10px] tracking-[0.22em] text-amber-glow">
                    UNFERTIGE VERSION
                  </h2>
                </div>
                <p className="mt-2.5 text-[11px] leading-relaxed text-mint-200 sm:text-[12px]">
                  Das ist ein Werkstattstand, <span className="text-amber-glow">kein fertiges Spiel</span>.
                  Räume, Abläufe und Figuren fehlen teilweise oder sind noch in Arbeit. Aussehen und
                  Verhalten können sich mit dem nächsten Stand ändern.
                </p>
                <p className="mt-2 text-[10px] leading-relaxed text-mint-400">
                  Diese Browser-Fassung ist die Vorstufe der geplanten Fassungen für PC, Handy und Wii.
                  Nichts ist verloren, wenn mal etwas hakt – es ist noch nicht zu Ende gebaut.
                </p>
              </section>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
