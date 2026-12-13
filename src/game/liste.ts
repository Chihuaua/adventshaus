/* =======================================================================
   KOPIERLISTE — Türchen, Freischaltungen und Zeitereignisse

   Reine Daten für die Dokumentationsseite "#liste". Hier wird nichts
   gezeichnet und nichts gespeichert. Die Inhalte kommen direkt aus den
   Spielmodulen, damit die Liste mit dem Code mitwächst:

     • AUSBAU_STUFEN  – was ein Adventshaus-Türchen freischaltet
     • DEKO_STUECKE   – welches Deko-Stück im Haus dazukommt
     • ADVENT_SCHMUCK – Schmuck rund um die Kalendertafel
     • Zeitkonstanten – Tagesroutine, Abend, TV, Wetter, Advent

   Keine Browser-Schnittstellen, kein React.
   ======================================================================= */

import { ADVENT_NACH_DATUM, ADVENT_SCHMUCK } from "./advent";
import {
  ADVENT_TUERCHEN_DATUM,
  AUSBAU_STUFEN,
  AUSBAU_TUERCHEN,
  type AusbauArt,
} from "./adventshaus-ausbau";
import { ABEND_ZIEL } from "./abendzeiten";
import { DEKO_START_TUER, DEKO_STUECKE, DEKO_TUER } from "./deko";
import { PATCH_ZIP } from "./patch";
import { TAGES_ZEITEN } from "./tagesroutine";
import { SENDUNG_DAUER, TV_SENDUNGEN } from "./tv-sendungen";
import { TV_CH1_SCHLEIFE, tvStandardStumm } from "./tv";

/* ------------------------------ Türchen -------------------------------- */

export interface TuerDeko {
  name: string;
  ort: string;
}

export interface TuerZeile {
  tag: number;
  titel: string;
  art: string;
  ort: string;
  freischaltung: string;
  dekorationen: readonly TuerDeko[];
  renovierung: string | null;
}

const ART_NAMEN: Record<AusbauArt, string> = {
  deko: "Deko",
  gegenstand: "Gegenstand",
  bewohner: "Bewohner",
  ablauf: "Ablauf",
  ereignis: "Ereignis",
};

/** Welche Deko-Stücke an welchem Türchen hängen (Kranz und Tischläufer zusammen). */
const DEKO_JE_TUER = (() => {
  const map = new Map<number, TuerDeko[]>();
  DEKO_STUECKE.forEach((stueck, index) => {
    const tuer = DEKO_TUER[index] ?? stueck.tuer;
    const liste = map.get(tuer) ?? [];
    liste.push({ name: stueck.name, ort: stueck.ort });
    map.set(tuer, liste);
  });
  return map;
})();

/** 24 Türchen in fester Reihenfolge, inklusive Haus-Deko und Renovierung. */
export const TUEREN: readonly TuerZeile[] = [...AUSBAU_STUFEN]
  .sort((a, b) => a.tuer - b.tuer)
  .map((stufe) => ({
    tag: stufe.tuer,
    titel: stufe.titel,
    art: ART_NAMEN[stufe.art],
    ort: stufe.ort,
    freischaltung: stufe.text,
    dekorationen: DEKO_JE_TUER.get(stufe.tuer) ?? [],
    renovierung: stufe.reno ? "Renovierung startet nach dem Schließen des Kalenders" : null,
  }));

/** Zusatzregeln der Kalendertafel, unabhängig von einer einzelnen Zahl. */
export const KALENDER_REGELN = [
  "Jedes geöffnete Türchen bringt ein weiteres Stück Schmuck rund um die Tafel – in fester Reihenfolge, nicht an die Türchenzahl gebunden.",
  "Im festlichen Kalenderstil lässt jedes geöffnete Türchen eine der 24 Lampen am Innenrand der Tafel leuchten.",
  "An jedem erreichten Adventssonntag leuchtet eine weitere Glaskugel in einer Ecke der Tafel; am 4. Advent leuchten alle vier.",
  "Türchen 24 zeigt den Weihnachtsgruß. Wer die Türchen in der Reihenfolge 1–24 öffnet, bekommt zusätzlich den goldenen Stern.",
  "Die Türchen liegen pro Jahr an einer neuen Stelle; die Zahlen bleiben 1–24.",
  `Die weihnachtlichen Hausdekorationen beginnen mit Türchen ${DEKO_START_TUER}. Die Stücke aus den früheren Türchen 1–13 sind erhalten und auf die Türchen ${DEKO_START_TUER}–24 verteilt.`,
  "Neue Hausdeko erscheint erst, wenn die große Kalenderansicht geschlossen ist. Wurden mehrere Türchen geöffnet, kommen ihre Deko-Stücke nacheinander ins Bild.",
  "Frisch freigeschaltete Interaktionsgegenstände – etwa Klavier, Mikrofon, Plattenspieler, Lavalampe oder Kaffeeküche – glitzern leicht, bis sie zum ersten Mal angeklickt wurden.",
  "Adventskranz und Tischläufer hängen beide am Kranz-Türchen 19. Türchen 8 und 16 haben deshalb kein eigenes Deko-Stück.",
] as const;

/* --------------------- Sofort ab der Einrichtung ----------------------- */

export interface SofortFreigabe {
  name: string;
  ort: string;
  text: string;
}

/**
 * Diese drei Dinge sind nicht an ein Türchen gebunden: Sie sind ab dem
 * eingerichteten Haus da. Das Fernseh-Musikvideo ist der einzige Kanal;
 * die übrigen Programme kommen mit Türchen 11.
 */
export const SOFORT_AB_EINRICHTUNG: readonly SofortFreigabe[] = [
  {
    name: "Saxophon spielen",
    ort: "Musikzimmer",
    text: "Luni kann das Saxophon von Anfang an nehmen und spielen.",
  },
  {
    name: "TV-Programm Musikvideo",
    ort: "Wohnzimmer",
    text: "CH1 (Musikvideo) läuft ab Einrichtung. Die übrigen Fernsehprogramme kommen mit Türchen 11.",
  },
  {
    name: "Alter Kaffeeautomat",
    ort: "Küche",
    text: "Der alte Automat ist von Anfang an nutzbar. Mit Türchen 17 ersetzt ihn die Senseo.",
  },
] as const;

export const SOFORT_TEXT = `SOFORT AB DER EINRICHTUNG
${SOFORT_AB_EINRICHTUNG.map((e) => `• ${e.name} (${e.ort}) – ${e.text}`).join("\n")}`;

export const SCHMUCK_REIHENFOLGE: readonly string[] = ADVENT_SCHMUCK;

/* --------------------------- Zeitereignisse ---------------------------- */

export type EreignisGruppe = "taeglich" | "woechentlich" | "jaehrlich" | "hintergrund";

export interface ZeitEreignis {
  id: string;
  gruppe: EreignisGruppe;
  zeit: string;
  titel: string;
  was: string;
  bedingung?: string;
  quelle: string;
}

export const GRUPPEN_NAMEN: Record<EreignisGruppe, string> = {
  taeglich: "Täglich nach Berliner Uhr",
  woechentlich: "Wöchentlich",
  jaehrlich: "Jährlich, Advent und Jahreszeiten",
  hintergrund: "Laufend im Hintergrund und nach Spielstart",
};

const hhmm = (tagessekunden: number) => {
  const sekunden = ((Math.floor(tagessekunden) % 86400) + 86400) % 86400;
  const h = Math.floor(sekunden / 3600);
  const m = Math.floor((sekunden % 3600) / 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};

const spanne = (von: number, bis: number) => `${hhmm(von)}–${hhmm(bis)}`;

const sendungsLaenge = `${Math.round(SENDUNG_DAUER / 60)}:${String(SENDUNG_DAUER % 60).padStart(2, "0")} Min.`;
const ch1Max = Math.round(TV_CH1_SCHLEIFE * 3);

export const ZEITEREIGNISSE: readonly ZeitEreignis[] = [
  /* ------------------------------ täglich ------------------------------ */
  {
    id: "aufwachen",
    gruppe: "taeglich",
    zeit: spanne(TAGES_ZEITEN.aufwach[0], TAGES_ZEITEN.aufwach[1]),
    titel: "Aufwachen und Morgenkette",
    was: "Luni wacht auf, steht auf und beginnt den Morgen: Weste, Socken, zwei Kaffees, Zigarette.",
    bedingung: "Sechs bis acht Stunden nach dem Einschlafen, regulär zwischen 6:00 und 7:30. Nur im normalen, Weihnachts- und Adventshaus.",
    quelle: "src/game/tagesroutine.ts · tageswerte/aufwachSekunde",
  },
  {
    id: "weste",
    gruppe: "taeglich",
    zeit: `bis ${hhmm(TAGES_ZEITEN.westeBis)}`,
    titel: "Weste und Socken aus dem Schrank",
    was: "Luni zieht die Weste über den Schlafanzug und holt danach die geringelten Socken.",
    bedingung: "Nur wenn sie noch im Schlafanzug ist und gerade keine geschützte Tätigkeit läuft.",
    quelle: "src/game/house.ts · tagesPruefen",
  },
  {
    id: "kaffee",
    gruppe: "taeglich",
    zeit: `nach dem Aufwachen bis ${hhmm(TAGES_ZEITEN.westeBis)}`,
    titel: "Morgenkaffee",
    was: "Zwei Tassen Kaffee, danach eine Zigarette. Im Adventshaus ist der Morgenkaffee als Türchen 21 geführt; der alte Kaffeeautomat läuft schon ab der Einrichtung.",
    bedingung: "Einmal pro Kalendertag; bei der Senseo mit echten Aufheiz- und Brühzeiten. Die Senseo ersetzt den alten Automaten mit Türchen 17.",
    quelle: "src/game/house.ts · tagesPruefen / kaffee.ts",
  },
  {
    id: "mittagessen",
    gruppe: "taeglich",
    zeit: spanne(TAGES_ZEITEN.essen[0], TAGES_ZEITEN.essen[1]),
    titel: "Mittagessen vor dem Fernseher",
    was: "Luni isst und sieht dabei bevorzugt NMS.",
    bedingung: "Der Beginn liegt zufällig im Fenster und ist pro Tag fest. Nach 13:00 gilt der Termin als verpasst. Dauer: 21 Minuten.",
    quelle: "src/game/tagesroutine.ts · TAGES_ZEITEN / TAGES_DAUERN",
  },
  {
    id: "fuettern",
    gruppe: "taeglich",
    zeit: hhmm(TAGES_ZEITEN.fuettern),
    titel: "Hunde füttern",
    was: "Luni unterbricht das Videospiel, füllt Futter und Wasser der Hunde und spielt danach bis 18:00 weiter.",
    bedingung: "Einmal pro Tag; Dauer etwa 30 Sekunden.",
    quelle: "src/game/tagesroutine.ts · TAGES_DAUERN.fuettern",
  },
  {
    id: "hundedraussen",
    gruppe: "taeglich",
    zeit: spanne(TAGES_ZEITEN.auslass, TAGES_ZEITEN.auslass + 240),
    titel: "Hundeauslass und Rauchpause",
    was: "Der Garten geht auf, Odin und Apollo laufen hinaus, Luni raucht am Raucherstuhl.",
    bedingung: "Einmal pro Tag, Beginn zufällig innerhalb von vier Minuten. Dauer: vier Minuten.",
    quelle: "src/game/tagesroutine.ts · TAGES_ZEITEN.auslass / TAGES_DAUERN.auslass",
  },
  {
    id: "rauchpausen",
    gruppe: "taeglich",
    zeit: "tagsüber alle 35–65 Min.",
    titel: "Weitere Rauchpausen",
    was: "Luni unterbricht, was sie tut, und raucht. Ist der Vorrat leer, dreht sie am Küchentisch erst neue.",
    bedingung: "Nur zwischen Aufwachen und 19:00 und nur wenn sie frei ist. Abstand pro Tag fest.",
    quelle: "src/game/tagesroutine.ts · tageswerte.rauchAbstand",
  },
  {
    id: "abendgrenze",
    gruppe: "taeglich",
    zeit: `ab ${hhmm(TAGES_ZEITEN.abendAb)}`,
    titel: "Tagestermine beenden",
    was: "Keine Tagesroutine und keine zusätzlichen Rauchpausen mehr; der Abend übernimmt.",
    bedingung: "Gilt, solange kein Termin oder keine Renovierung blockiert.",
    quelle: "src/game/house.ts · tagesPruefen",
  },
  {
    id: "abendroutine",
    gruppe: "taeglich",
    zeit: `Ziel ${hhmm(ABEND_ZIEL)} im Bett`,
    titel: "Abendroutine und Schlafen",
    was: "Dusche, Haare, Zähne, Video und Telefonat; danach liegt Luni im Bett. Der Beginn wird aus der Tagesdauer zurückgerechnet.",
    bedingung: "Einmal pro Abend. Für Orion und Apollo werden Türen weiter bedient. Kein Game Over, kein Wecken nötig.",
    quelle: "src/game/abendzeiten.ts · ABEND_ZIEL",
  },
  {
    id: "tv-tag",
    gruppe: "taeglich",
    zeit: "Tageswechsel",
    titel: "Neuer Fernsehtag",
    was: "Luni bekommt eine neue Tagesroutine. Die 12 Sendungen dauern je exakt 5 Minuten; CH1 (Musikvideo) läuft höchstens dreimal.",
    bedingung: `Jeden Tag anders; NMS ist überproportional häufig vertreten und wird beim Essen bevorzugt. Alle ${TV_SENDUNGEN.length} Sendungen starten stumm, NMS und CH1 haben Ton, MUTE übersteuert je Fernseher. Eigene Kanalwahl hat Vorrang. Im Adventshaus ist vor Türchen 11 nur CH1 (Musikvideo) verfügbar.`,
    quelle: "src/game/tv.ts · tvTagesplan / tvStandardStumm",
  },
  {
    id: "nacht",
    gruppe: "taeglich",
    zeit: "22:00–06:00",
    titel: "Nachtfenster",
    was: "Odin und Apollo ruhen oder schlafen. Flauschi wird schneller müde als am Tag; zugedeckt ruht es sich schneller aus.",
    bedingung: "Hunde schlafen auch, sobald Luni schläft. Teleflauschi kann einschlafen, aber nie sterben.",
    quelle: "src/game/hunde.ts · src/game/flauschi.ts",
  },

  /* ---------------------------- wöchentlich --------------------------- */
  {
    id: "muelltag",
    gruppe: "woechentlich",
    zeit: "Dienstag (ganzer Tag)",
    titel: "Mülltag",
    was: "Die Mülltonne steht vor dem Haus. Luni trägt Renovierungsreste und die im Keller gelagerten Säcke hinaus.",
    bedingung: "An allen anderen Tagen bleiben volle Säcke im Keller. Ohne Renovierungsmüll gibt es nichts hinauszutragen.",
    quelle: "src/game/muell.ts · istMuellTag",
  },

  /* ------------------------ jährlich und Advent ----------------------- */
  {
    id: "tueren-datum",
    gruppe: "jaehrlich",
    zeit: "1.–24. Dezember",
    titel: "Türchen nach Datum",
    was: "In der Verschenk-Version ist jedes Türchen im Dezember ab seinem Tag geöffnet erlaubt. Verpasste Tage lassen sich nachholen, spätere Tage nie vorziehen. Die Arbeitsansicht bleibt dauerhaft ohne Datumsbindung.",
    bedingung: ADVENT_TUERCHEN_DATUM
      ? "Aktuell aktiv: Die Datumsregel gilt in der Verschenk-Version (#geschenk); die Arbeitsansicht bleibt offen."
      : "Aktuell Teststand: Alle 24 Türchen sind freigegeben. Die Datumsregel ist im Code vorbereitet, gilt aber nur für die Verschenk-Version.",
    quelle: "src/game/adventshaus-ausbau.ts · tuerchenFrei",
  },
  {
    id: "kalender-datum",
    gruppe: "jaehrlich",
    zeit: "1.–24. Dezember",
    titel: "Kalendertafel nach Datum",
    was: "Die große Kalendertafel lässt im Dezember nur das jeweilige Türchen zu; alles Vergangene bleibt nachholbar.",
    bedingung: ADVENT_NACH_DATUM
      ? "Aktuell aktiv: Die Datumsregel gilt für die Kalendertafel."
      : "Aktuell Teststand: Alle 24 Klappen sind freigegeben. Die Datumsregel ist vorbereitet, aber abgeschaltet.",
    quelle: "src/game/advent.ts · adventFrei / ADVENT_NACH_DATUM",
  },
  {
    id: "adventliche-post",
    gruppe: "jaehrlich",
    zeit: "1. Adventssonntag (27.11.–03.12.)",
    titel: "Kranz per Post",
    was: "Im normalen und Weihnachtshaus bringt der Froschbote einmalig den Adventskranz. Im Adventshaus kommt der Kranz mit dem Einrichtungspaket.",
    bedingung: "Im Adventshaus kein zusätzlicher Kranzbesuch: Der Froschbote kommt dort nur zur Einrichtung, für den Kranz und den Kalender. Keine Erinnerungsbesuche.",
    quelle: "src/game/house.ts · updateAdventPost",
  },
  {
    id: "adventssonntage",
    gruppe: "jaehrlich",
    zeit: "1.–4. Advent",
    titel: "Kranzkerzen und Glaskugeln",
    was: "Pro erreichtem Adventssonntag brennt eine weitere Kerze am Kranz; am Kalender leuchtet eine weitere Glaskugel.",
    bedingung: "Der 4. Advent ist der letzte Sonntag vor dem 25. Dezember. Türchen 19 bringt den Kranz ins Adventshaus.",
    quelle: "src/game/advent-weltraum.ts · adventsSonntage",
  },
  {
    id: "nikolaus",
    gruppe: "jaehrlich",
    zeit: "6. Dezember",
    titel: "Nikolaus kommt von selbst",
    was: "Der Nikolaus wandert aus dem Wald zum Haus (15 Sekunden) und klopft. Ist Luni da und öffnet, tritt er ein, grüßt zehn Sekunden und geht wieder.",
    bedingung: "Höchstens einmal pro Jahr. Wird innerhalb von 90 Sekunden nicht geöffnet, geht er unverrichteter Dinge wieder. Der Besuch wird gespeichert.",
    quelle: "src/game/nikolaus-besuch.ts · kalender",
  },
  {
    id: "heiligabend",
    gruppe: "jaehrlich",
    zeit: "24. Dezember",
    titel: "Weihnachtsgruß und Finale",
    was: "Türchen 24 zeigt den Weihnachtsgruß; mit dem letzten Ausbau steht der Baum. Öffnest du die Türchen in der Reihenfolge 1–24, erscheint der goldene Stern.",
    bedingung: "Der goldene Stern braucht die Reihenfolge 1–24, nicht nur alle Türchen. Im Teststand sind alle Türchen freigegeben, die Reihenfolge zählt aber weiterhin.",
    quelle: "src/game/advent.ts · adventSternVerdient / adventGruss",
  },
  {
    id: "jahreswechsel",
    gruppe: "jaehrlich",
    zeit: "Jahreswechsel",
    titel: "Neuer Kalender",
    was: "Der Adventsstand wird pro Jahr getrennt geladen. Die 24 Türchen werden für das neue Jahr neu gemischt.",
    bedingung: "Gilt je Welt. Beim Jahreswechsel beginnt der Adventskalender wieder geschlossen.",
    quelle: "src/game/advent.ts · ladeAdvent / adventMischung",
  },
  {
    id: "jahreszeiten",
    gruppe: "jaehrlich",
    zeit: "Monatswechsel",
    titel: "Jahreszeit und Wetterlage",
    was: "Dezember–Februar Winter, März–Mai Frühling, Juni–August Sommer, September–November Herbst. Das Wetter wird passend zur Jahreszeit gewichtet.",
    bedingung: "Türchen 15 bringt die Wetterstation; das Wetter selbst folgt der Jahreszeit und wird gespeichert.",
    quelle: "src/game/wetter.ts · jahreszeitFuer / wetterGewichtet",
  },

  /* --------------------------- Hintergrund ---------------------------- */
  {
    id: "himmel",
    gruppe: "hintergrund",
    zeit: "laufend nach Uhrzeit",
    titel: "Himmel, Licht und Fenster",
    was: "Der Himmel wandert von Nacht zu Morgen, Tag, Abend und zurück. Fenster, Straßenlaternen und Weihnachtslichter passen sich an.",
    bedingung: "Reine Darstellung, keine Spielentscheidung. Grundlage ist immer Europe/Berlin.",
    quelle: "src/game/house.ts · drawSkyLayer / berlinNow",
  },
  {
    id: "wetterwechsel",
    gruppe: "hintergrund",
    zeit: "alle 5–54 Stunden",
    titel: "Neue Wetterlage",
    was: "Regen, Schnee, Sonne, Nebel oder Sturm wechseln. Das Wetter bleibt über Speicher erhalten und startet beim ersten Besuch passend zur Jahreszeit.",
    bedingung: "Nicht im Sekundentakt; ein Testwetter gilt nur für die laufende Sitzung.",
    quelle: "src/game/wetter.ts · neueLage / tickWetter",
  },
  {
    id: "kalenderlieferung",
    gruppe: "hintergrund",
    zeit: "15 Sekunden nach dem Einzug",
    titel: "Kalender kommt an",
    was: "Der Froschbote bringt das Paket mit dem Adventskalender. Danach hängt die Tafel im Wohnzimmer und kann geöffnet werden.",
    bedingung: "Nur im Adventshaus und nur einmal. Wird die Fahrt durch Neuladen unterbrochen, versucht er es nach spätestens 60 Sekunden erneut.",
    quelle: "src/game/house.ts · updateKalenderlieferung",
  },
  {
    id: "froschbote",
    gruppe: "hintergrund",
    zeit: "drei Anlässe",
    titel: "Froschbote kommt nur bei Einrichtung, Kranz und Kalender",
    was: "Ein Besuch zur Einrichtung des Hauses, ein Besuch mit dem Adventskranz und ein Besuch mit dem Adventskalender. Danach kommt er nicht mehr von selbst.",
    bedingung: "Im Adventshaus lösen weder Renovierungs-Türchen noch der Post-Stein einen weiteren Besuch aus. Auch Erinnerungsbesuche entfallen.",
    quelle: "src/game/house.ts · updateKalenderlieferung / updateAdventPost / renoWarteschlangeStarten",
  },
  {
    id: "kalenderschmuck",
    gruppe: "hintergrund",
    zeit: "pro geöffnetem Türchen",
    titel: "Schmuck und Lampen",
    was: "Mit jedem geöffneten Türchen kommt das nächste der 24 Schmuckstücke um die Tafel; im festlichen Stil leuchtet außerdem die nächste Innenlampe.",
    bedingung: "Die Reihenfolge des Schmucks hängt an der Anzahl der geöffneten Türchen, nicht an der Türchenzahl.",
    quelle: "src/game/advent-schmuck.ts · ADVENT_SCHMUCK / adventLampen",
  },
];

/* ------------------------------ Texte ---------------------------------- */

const datum = () => {
  try {
    return new Intl.DateTimeFormat("de-DE", {
      timeZone: "Europe/Berlin",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(new Date());
  } catch {
    return new Date().toLocaleDateString("de-DE");
  }
};

export const LISTEN_KOPF = [
  "LITTLE COMPUTER LUNI · DAS ADVENTSHAUS",
  "ALLE TÜRCHEN UND ZEITEREIGNISSE",
  `Aktueller Patch: ${PATCH_ZIP}`,
  `Stand der Liste: ${datum()} (Berliner Datum)`,
  "Echtzeit: Europe/Berlin · Alle Angaben aus dem Spielcode.",
].join("\n");

export const STATUS_TEXT = [
  `Adventshaus-Türchen: ${ADVENT_TUERCHEN_DATUM ? "Datumsregel in der Verschenk-Version aktiv, Arbeitsansicht immer offen" : "Teststand – alle 24 freigegeben"}.`,
  `Kalendertafel: ${ADVENT_NACH_DATUM ? "Datumsregel aktiv" : "Teststand – alle 24 freigegeben"}.`,
  `Weihnachtliche Hausdekoration: ab Türchen ${DEKO_START_TUER}.`,
].join(" ");

export function tuerAlsText(t: TuerZeile): string {
  const deko = t.dekorationen.length
    ? t.dekorationen.map((d) => `${d.name} (${d.ort})`).join(" + ")
    : "kein eigenes Deko-Stück";
  return [
    `Türchen ${String(t.tag).padStart(2, "0")} · ${t.titel}`,
    `  Art: ${t.art} · Ort: ${t.ort}`,
    `  Schaltet frei: ${t.freischaltung}`,
    `  Deko im Haus: ${deko}`,
    ...(t.renovierung ? [`  Hinweis: ${t.renovierung}`] : []),
  ].join("\n");
}

export function tuerenAlsText(): string {
  return [
    `ADVENTSHAUS · ${AUSBAU_TUERCHEN} TÜRCHEN`,
    STATUS_TEXT,
    "",
    SOFORT_TEXT,
    "",
    ...TUEREN.map(tuerAlsText),
    "",
    "KALENDERTAFEL · ZUSATZREGELN",
    ...KALENDER_REGELN.map((r) => `• ${r}`),
    "",
    "SCHMUCK-REIHENFOLGE (1. bis 24. geöffnetes Türchen)",
    ...SCHMUCK_REIHENFOLGE.map((s, i) => `${i + 1}. ${s}`),
  ].join("\n");
}

export function kalenderAlsText(): string {
  return [
    "KALENDERTAFEL · ZUSATZREGELN",
    ...KALENDER_REGELN.map((r) => `• ${r}`),
    "",
    "SCHMUCK-REIHENFOLGE (1. bis 24. geöffnetes Türchen)",
    ...SCHMUCK_REIHENFOLGE.map((s, i) => `${i + 1}. ${s}`),
  ].join("\n");
}

export function ereignisseAlsText(): string {
  const gruppen: EreignisGruppe[] = ["taeglich", "woechentlich", "jaehrlich", "hintergrund"];
  return [
    "ZEIT- UND DATUMSEREIGNISSE",
    "Grundlage: echte Uhr und echter Kalender in Europe/Berlin.",
    "",
    ...gruppen.flatMap((g) => [
      GRUPPEN_NAMEN[g].toUpperCase(),
      ...ZEITEREIGNISSE.filter((e) => e.gruppe === g).flatMap((e) => [
        `${e.titel} · ${e.zeit}`,
        `  ${e.was}`,
        ...(e.bedingung ? [`  Bedingung: ${e.bedingung}`] : []),
        `  Quelle: ${e.quelle}`,
        "",
      ]),
    ]),
  ].join("\n");
}

export function allesAlsText(): string {
  return [LISTEN_KOPF, "", SOFORT_TEXT, "", tuerenAlsText(), "", ereignisseAlsText(), "", "ENDE DER LISTE"].join("\n");
}

/** Für Kopfzeile/Status im Browser. */
export const TV_TEXT = {
  sendungen: TV_SENDUNGEN.length,
  sendungsLaenge,
  ch1Max,
  stumm: TV_SENDUNGEN.map((id) => `${id}:${tvStandardStumm(id) ? "stumm" : "Ton"}`).join(", "),
};

export const ZEIT_HINWEIS = `${TV_TEXT.sendungen} Sendungen × ${TV_TEXT.sendungsLaenge}, CH1 höchstens ${TV_TEXT.ch1Max} Sekunden.`;
