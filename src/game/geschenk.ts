/* =======================================================================
   GESCHENKFORM

   Grundschalter für das Projekt:
     • false (Arbeitsansicht): alle Steine (inkl. Startseite-Stein unten),
       UFO / Weihnachtsschlitten, Studio-Link und alle Studio-Adressen sind
       aktiv. Über "#geschenk" auf der Startseite lässt sich die aktuelle
       Verschenk-Version trotzdem direkt in derselben HTML-Datei aufrufen.
     • true (reine Geschenk-Einzeldatei ohne Arbeitsansicht): kein UFO,
       kein Studio, keine Probe- und Test-Steine – nur Adventshaus ↔
       Gruselhaus (Beta).

   Der Spielstand bleibt in beiden Fällen unberührt.
   ======================================================================= */

export const GESCHENK_FORM = false;
