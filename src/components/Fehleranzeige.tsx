import { Component, type ErrorInfo, type ReactNode } from "react";

/**
 * FEHLERANZEIGE – statt eines schwarzen Bildschirms
 *
 * Wenn das Haus auf einem Gerät nicht startet, bleibt sonst nur der dunkle
 * Seitenhintergrund übrig. Diese Anzeige fängt jeden Zeichenfehler ab und
 * nennt in ruhiger Sprache, was zu tun ist. Sie liegt außerhalb der
 * Spielbühne (die 960×600-Bühne selbst wird nicht verändert) und erscheint
 * nur im Fehlerfall – im Normalbetrieb ist sie unsichtbar.
 */

type Art = "zeichnen" | "laden";

function BrowserZeile() {
  if (typeof navigator === "undefined") return null;
  const ua = navigator.userAgent;
  const treffer = /(Firefox|Chrome|Chromium|Safari|Edg|OPR|SamsungBrowser)\/([0-9.]+)/.exec(ua);
  const name = treffer?.[1] ?? "Unbekannter Browser";
  const version = treffer?.[2] ?? "";
  return (
    <p className="mt-3 font-mono text-[10px] leading-relaxed text-mint-400">
      {name} {version} · {typeof window !== "undefined" ? `${window.innerWidth}×${window.innerHeight}` : ""}
    </p>
  );
}

function Anzeige({ titel, text, fehler }: { titel: string; text: string; fehler?: string }) {
  return (
    <main className="bg-room grid-floor relative flex min-h-[100dvh] w-full items-center justify-center p-4">
      <section className="w-full max-w-[560px] rounded-[14px] bg-[#0b1c23]/95 p-5 ring-1 ring-white/12 sm:p-7">
        <p className="font-display text-[10px] tracking-[0.24em] text-amber-glow">LUNIS HAUS</p>
        <h1 className="mt-2 text-lg font-semibold text-mint-50 sm:text-xl">{titel}</h1>
        <p className="mt-3 text-sm leading-relaxed text-mint-200">{text}</p>
        <p className="mt-3 text-sm leading-relaxed text-mint-200">
          Bitte lade die Seite einmal neu. Hilft das nicht, öffne sie in einem aktuellen Browser
          (Chrome, Edge, Firefox oder Safari) auf einem Gerät mit Internetzugang.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded bg-amber-glow px-3 py-2 font-display text-[10px] tracking-[0.14em] text-ink-950"
          >
            NEU LADEN
          </button>
          <a
            href="#adventshaus"
            onClick={() => window.location.reload()}
            className="rounded bg-[#132a33] px-3 py-2 font-display text-[10px] tracking-[0.14em] text-mint-50 ring-1 ring-white/12"
          >
            DIREKT ZUM HAUS
          </a>
        </div>
        {fehler && (
          <details className="mt-4 text-xs text-mint-400">
            <summary className="cursor-pointer">Technische Angabe</summary>
            <pre className="mt-2 max-h-32 overflow-auto whitespace-pre-wrap break-words font-mono text-[10px] leading-relaxed text-mint-200/90">{fehler}</pre>
          </details>
        )}
        {!fehler && (
          <details className="mt-4 text-xs text-mint-400">
            <summary className="cursor-pointer">Technische Angabe</summary>
            <BrowserZeile />
          </details>
        )}
        {fehler && <BrowserZeile />}
      </section>
    </main>
  );
}

/** Fängt Fehler aus React (Zeichnen, Laden der Startseite) ab. */
export class FehlerGrenze extends Component<{ children: ReactNode }, { fehler: Error | null }> {
  state: { fehler: Error | null } = { fehler: null };

  static getDerivedStateFromError(fehler: Error) {
    return { fehler };
  }

  componentDidCatch(fehler: Error, info: ErrorInfo) {
    // Für die Fehlersuche am Rechner; auf dem Gerät steht die Angabe in der Anzeige.
    console.error("Lunis Haus konnte nicht gezeichnet werden:", fehler, info.componentStack);
  }

  render() {
    if (this.state.fehler) {
      return (
        <Anzeige
          titel="Das Haus konnte nicht geöffnet werden"
          text="Auf diesem Gerät ist beim Aufbau der Zeichnung ein Fehler aufgetreten. Dein Spielstand ist nicht verloren."
          fehler={`${this.state.fehler.name}: ${this.state.fehler.message}`}
        />
      );
    }
    return this.props.children;
  }
}

export { Anzeige as FehlerAnzeige };
export type { Art as FehlerArt };
