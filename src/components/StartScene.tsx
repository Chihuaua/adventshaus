import { useEffect, useRef } from "react";
import { W, H, zeichneAdventshausStartbild } from "@/game/house";

/**
 * Startbild: derselbe Haus-Zeichner wie im Spiel, frisch eingerichtetes
 * Adventshaus ohne Deko und ohne Schrift. Die Himmelsfarbe folgt der Berliner Uhr.
 */
function berlinStunde(): number {
  try {
    const teile = new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
    const h = Number(teile.find((x) => x.type === "hour")?.value ?? 12);
    const m = Number(teile.find((x) => x.type === "minute")?.value ?? 0);
    return (h % 24) + m / 60;
  } catch {
    return 12;
  }
}

export default function StartScene() {
  const leinwand = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cv = leinwand.current;
    if (!cv) return;
    const c = cv.getContext("2d");
    if (!c) return;
    const himmel = document.createElement("canvas");
    himmel.width = W;
    himmel.height = H;

    const zeichnen = () => {
      try {
      const r = cv.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.max(1, Math.round(r.width * dpr));
      cv.height = Math.max(1, Math.round(r.height * dpr));
      const skala = Math.min(cv.width / W, cv.height / H);
      const ox = (cv.width - W * skala) / 2;
      const oy = (cv.height - H * skala) / 2;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, cv.width, cv.height);
      c.setTransform(skala, 0, 0, skala, ox, oy);
      zeichneAdventshausStartbild(c, himmel, berlinStunde());
      } catch {
        // Ohne Canvas bleibt die Startseite bedienbar – kein schwarzer Bildschirm.
      }
    };

    zeichnen();
    const resize = typeof ResizeObserver !== "undefined" ? new ResizeObserver(zeichnen) : null;
    resize?.observe(cv);
    if (!resize) window.addEventListener("resize", zeichnen);
    return () => {
      resize?.disconnect();
      if (!resize) window.removeEventListener("resize", zeichnen);
    };
  }, []);

  return <canvas ref={leinwand} className="absolute inset-0 h-full w-full" aria-hidden="true" />;
}
