import { useEffect, useState } from "react";
import HouseView from "@/components/HouseView";
import StudioApp from "@/StudioApp";
import { OdinStudio, ApolloStudio } from "@/components/HundeStudio";
import MonsStudio from "@/components/MonsStudio";
import TanzStudio from "@/components/TanzStudio";
import PatchView from "@/components/PatchView";
import MethanStudio from "@/components/MethanStudio";
import NikolausStudio from "@/components/NikolausStudio";
import LuniFeinStudio from "@/components/LuniFeinStudio";
import FigurenAtelier from "@/components/FigurenAtelier";
import { atelierAusHash } from "@/game/atelier/figuren";
import { ausbauVorschauAusHash, istAdventshausHash } from "@/game/adventshaus-ausbau";
import { GESCHENK_FORM } from "@/game/geschenk";
import { FigurenEditor } from "@/components/FigurenEditor";
import RenovierungStudio from "@/components/RenovierungStudio";
import RoutinenStudio from "@/components/RoutinenStudio";
import StartScreen from "@/components/StartScreen";
import Kopierliste from "@/components/Kopierliste";

/** Hash-Weiche: leerer Aufruf oder "#adventshaus" = Adventshaus (Arbeitsansicht),
    "#start" = LCL-Startbildschirm (über den Startseite-Stein erreichbar),
    "#geschenk" = Verschenk-Version, "#studio" Figuren-Studio,
    "#studio-frosch" Methan Frog, "#editor" Figuren-Editor,
    "#studio-odin"/"#studio-apollo" Hunde-Studios,
    "#traumhaus" das normale Haus ohne Weihnachtsdeko, "#gruselhaus" Gruselhaus. */
function useHash() {
  const [hash, setHash] = useState(() => (typeof window === "undefined" ? "" : window.location.hash));
  useEffect(() => {
    const on = () => setHash(window.location.hash);
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return hash;
}

export default function App() {
  const hash = useHash();
  // Reine Geschenk-Einzeldatei (ohne Arbeitsansicht und Studios): nur Startseite, Adventshaus und Gruselhaus (Beta).
  if (GESCHENK_FORM) {
    if (hash === "#adventshaus" || hash === "#geschenk") return <HouseView key="geschenk-adventshaus" welt="adventshaus" geschenk />;
    if (hash === "#gruselhaus" || hash === "#geschenk-gruselhaus") return <HouseView key="geschenk-gruesel" welt="gruesel" geschenk />;
    return <StartScreen />;
  }
  // Kopierliste: Dokumentation außerhalb der Spielbühne (Türchen, Deko, Zeitabläufe).
  if (hash === "#liste") return <Kopierliste />;
  // Startbildschirm: erreichbar über den Startseite-Stein im Haus ("#start").
  // Ohne Hash öffnet das Projekt standardmäßig direkt die Adventshaus-Arbeitsansicht.
  if (hash === "#start") return <StartScreen />;
  // Aktuelle Verschenk-Version in derselben HTML-Datei (ohne UFO, Studio und Entwicklungssteine).
  if (hash === "#geschenk") return <HouseView key="geschenk-adventshaus" welt="adventshaus" geschenk />;
  if (hash === "#geschenk-gruselhaus") return <HouseView key="geschenk-gruesel" welt="gruesel" geschenk />;
  // Vorschläge für den Tapetenwechsel im Musikzimmer (reine Vorschau, kein Teil des Spiels).
  if (hash === "#studio-renovierung") return <RenovierungStudio />;
  if (hash === "#studio-schwebetransporter") return <FigurenAtelier key="schwebetransporter" id="briefkurier" fahrzeug />;
  const atelier = atelierAusHash(hash);
  if (atelier) return <FigurenAtelier key={atelier} id={atelier} />;
  if (hash === "#studio") return <StudioApp />;
  if (hash === "#studio-routinen") return <RoutinenStudio />;
  if (hash === "#studio-luni-fein") return <LuniFeinStudio />;
  if (hash === "#studio-odin") return <OdinStudio />;
  if (hash === "#studio-apollo") return <ApolloStudio />;
  if (hash === "#studio-mons") return <MonsStudio />;
  if (hash === "#studio-tanz") return <TanzStudio />;
  if (hash === "#patch") return <PatchView />;
  if (hash === "#studio-frosch") return <MethanStudio />;
  if (hash === "#studio-nikolaus") return <NikolausStudio />;
  if (hash === "#studio-ruprecht") return <NikolausStudio key="ruprecht" gast="ruprecht" />;
  if (hash === "#editor") return <FigurenEditor />;
  // Adventshaus: Klon des Traumhauses, der über den Adventskalender ausgebaut wird.
  // "#adventshaus/12" zeigt eine Ausbaustufe zur Abnahme, ohne den Speicher zu ändern.
  if (istAdventshausHash(hash)) {
    return <HouseView key="adventshaus" welt="adventshaus" ausbauVorschau={ausbauVorschauAusHash(hash)} geschenk={false} />;
  }
  // Normales Haus (Entwicklungshaus) ausdrücklich über "#haus".
  if (hash === "#haus") return <HouseView key="normal" geschenk={false} />;
  if (hash === "#traumhaus") return <HouseView key="traum" welt="traum" geschenk={false} />;
  // key: jede Hauswelt bekommt ihre eigene Instanz (und damit ihren eigenen Speicher)
  if (hash === "#gruselhaus") return <HouseView key="gruesel" welt="gruesel" geschenk={false} />;
  if (hash === "#weihnachtshaus") return <HouseView key="weihnacht" welt="weihnacht" geschenk={false} />;
  // Standardhaus ist immer das Adventshaus (unbekannte Adresse).
  return <HouseView key="adventshaus" welt="adventshaus" geschenk={false} />;
}
