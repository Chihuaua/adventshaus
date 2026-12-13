# FUNKTIONEN · Inventar

**Zweck:** Jede Zeile ist eine Funktion, die existieren muss. Das Skript
`tools/check.sh` liest diese Datei und meldet alles, was fehlt.

**Format:** `name | datei | marker`

Der `marker` ist eine Zeichenkette, die genau dann im Code stehen muss, wenn
die Funktion existiert. `grep` prüft das.

**Wenn eine Funktion wirklich entfernt werden soll:** Zeile hier löschen **und**
im Commit sagen, warum. Sonst meldet das Skript einen Fehler.

---

## Kern

haus-grundriss | src/game/house.ts | drawHouse
figur-luni | src/game/house.ts | drawLuni
figur-posen | src/game/luni.ts | LuniState
figur-mimik | src/game/luni.ts | LuniExpr
husten | src/game/luni.ts | coughPulse
rauchzyklus | src/game/house.ts | smokeCycle
resize-fix | src/game/house.ts | Zwischenflächen
hover-label | src/game/house.ts | drawHoverLabel
echtzeit-uhr | src/game/house.ts | berlinNow

## Stationen

station-bett | src/game/house.ts | "bett"
station-raucherstuhl | src/game/house.ts | raucherstuhl
station-aschenbecher | src/game/house.ts | aschenbecher
station-kellertuer | src/game/house.ts | kellertuer
station-gartentuer | src/game/house.ts | aussentuer
station-kleiderschrank | src/game/house.ts | kleiderschrank
station-garderobe | src/game/house.ts | garderobe
station-dusche | src/game/house.ts | dusche
station-klavier | src/game/house.ts | klavier
station-saxophon | src/game/house.ts | saxophon
station-tabak | src/game/house.ts | tabak

## Routinen

bett-routine | src/game/house.ts | startBedRoutine
bett-routine-update | src/game/house.ts | updateBedRoutine
dusche-routine | src/game/house.ts | startSh

## Neue Systeme (seit PR #6)

traumhaus-datei | src/game/traumhaus.ts | export
dusche-datei | src/game/shower.ts | export
gol-datei | src/game/gol.ts | export
pixel-datei | src/game/pixel.ts | export
steine-datei | src/game/steine.ts | export
traumhaus-ansicht | src/components/TraumhausView.tsx | export

## Hauswelten und Wechselsteine

welten-datei | src/game/welten.ts | export
welten-speicher | src/game/welten.ts | speichereSnapshot
welten-wechsel | src/game/welten.ts | wechsleWelt
wechselsteine | src/game/steine.ts | steinSlots
horrorstein | src/game/steine.ts | horror
gruselhaus-route | src/App.tsx | #gruselhaus
gruselhaus-raeume | src/game/gruselhaus/index.ts | GRUSELRAEUME
raumstation-moebel | src/game/gruselhaus/raumstation.ts | drawRaumstationMoebel
raumstation-effekte | src/game/gruselhaus/raumstation.ts | RaumstationFx
musikzimmer-datei | src/game/gruselhaus/musikzimmer.ts | export
musikzimmer-raum | src/game/gruselhaus/musikzimmer.ts | drawMusikzimmer
musikzimmer-verbindungstuer | src/game/gruselhaus/musikzimmer.ts | drawMusiktuer

## Musikzimmer im Gruselhaus

musikzimmer-klavier | src/game/gruselhaus/musikzimmer.ts | drawPiano
musikzimmer-geist | src/game/gruselhaus/musikzimmer.ts | drawGhost
musikzimmer-stationen | src/game/gruselhaus/musikzimmer.ts | musikzimmerStationen
musikzimmer-ablauf | src/game/gruselhaus/musikzimmer-ablauf.ts | class MusikzimmerAblauf
musikzimmer-alpha | src/game/gruselhaus/musikzimmer-ablauf.ts | get alpha
musikzimmer-ton | src/game/gruselhaus/musikzimmer-ablauf.ts | class KlavierKlang
musikzimmer-haende | src/game/gruselhaus/musikzimmer-ablauf.ts | klavierHaende
luni-klavier-ausweichen | src/game/house.ts | leaveMusicPiano
luni-klavier-ablehnung | src/game/house.ts | pianoRefusal
tueren-bei-ankunft | src/game/house.ts | doorActed
tueren-sperren-weg | src/game/house.ts | barrierAhead
tueren-per-hand | src/game/house.ts | doorHand
musikzimmer-vorhaenge | src/game/gruselhaus/musikzimmer.ts | drawVorhaenge
musikzimmer-vorhang-griff | src/game/gruselhaus/musikzimmer.ts | vorhangGriff
steine-gui | src/game/house.ts | steinWechsel
musikzimmer-tests | tools/test-musikzimmer.mjs | Aufspringen

## Schlafstätte der Vampirkönigin (Raum 03)

schlafzimmer-datei | src/game/gruselhaus/schlafzimmer.ts | export
schlafzimmer-burgwand | src/game/gruselhaus/schlafzimmer.ts | drawBurgWand
schlafzimmer-sarg | src/game/gruselhaus/schlafzimmer.ts | drawSarg
schlafzimmer-nachttisch | src/game/gruselhaus/schlafzimmer.ts | drawNachttisch
schlafzimmer-schrank | src/game/gruselhaus/schlafzimmer.ts | drawSchrank
schlafzimmer-leuchter | src/game/gruselhaus/schlafzimmer.ts | drawKronleuchter
schlafzimmer-stationen | src/game/gruselhaus/schlafzimmer.ts | schlafzimmerStationen
schlafzimmer-sargdeckel | src/game/gruselhaus/schlafzimmer.ts | drawSargDeckel
schlafzimmer-totenkopf | src/game/gruselhaus/schlafzimmer.ts | drawTotenkopf
schlafzimmer-trittschemel | src/game/gruselhaus/schlafzimmer.ts | drawTrittschemel
schlafzimmer-brillenwurf | src/game/gruselhaus/schlafzimmer.ts | brillenZiel
vampir-outfits | src/game/gruselhaus/vampir.ts | VAMPIR_OUTFITS
vampir-outfitwechsel | src/game/gruselhaus/vampir.ts | naechstesOutfit
vampir-zeichnung | src/game/luni.ts | drawVampirTorso
vampir-umhang | src/game/luni.ts | drawUmhangRuecken
sarg-ablauf | src/game/house.ts | updateSarg
sarg-aufwachen | src/game/house.ts | sargAufwachen
sarg-geraeusche | src/game/audio.ts | holzDumpf
schlaf-zzz | src/game/house.ts | drawSleepZ
schlafzimmer-tests | tools/test-schlafzimmer.mjs | Outfit

## Biohazard-Bad im Gruselhaus (Raum 04)

badezimmer-datei | src/game/gruselhaus/badezimmer.ts | BIO_BAD
badezimmer-kapsel | src/game/gruselhaus/badezimmer.ts | drawBioBadAfter
badezimmer-sichtfenster | src/game/gruselhaus/badezimmer.ts | drawSichtfenster
badezimmer-kamera | src/game/gruselhaus/badezimmer.ts | drawLabMonitor
badezimmer-spind | src/game/gruselhaus/badezimmer.ts | drawLabLockerOpen
badezimmer-wc | src/game/gruselhaus/badezimmer.ts | bio_wc
badezimmer-stationen | src/game/gruselhaus/badezimmer.ts | badezimmerStationen
badezimmer-dekon-ablauf | src/game/house.ts | DEKON_SEQ
badezimmer-einmalblitz | src/game/house.ts | bioFlashed
badezimmer-haarkurve | src/game/luni.ts | drawLabTorso
badezimmer-tests | tools/test-badezimmer.mjs | badezimmerStationen

## Gruselhaus-Küche (Raum 05)

kueche-leer | src/game/house.ts | if (!gr?.kueche)
kueche-fenster | src/game/house.ts | windowRect(c, sky, 624, 364

## Holzlager in der Hexenküche (Raum 05, Zusatz)

kueche-datei | src/game/gruselhaus/kueche.ts | export
kueche-holzlager | src/game/gruselhaus/kueche.ts | drawHolzlager
kueche-stationen | src/game/gruselhaus/kueche.ts | holzlagerStationen
kueche-station | src/game/house.ts | "holzlager"
kueche-holz-tragen | src/game/house.ts | carryHolz
kueche-nachfuellen | src/game/house.ts | HOLZ_REFILL_SEK
kueche-tests | tools/test-kueche.mjs | Holzlager
kuechenwand-bruchstein | src/game/gruselhaus/kueche.ts | drawHexenkuecheRaum
kuechenwand-fenster | src/game/gruselhaus/kueche.ts | drawKuchenFenster
kuechenwand-steintreppe | src/game/gruselhaus/kueche.ts | drawSteintreppe
kuechenwand-licht | src/game/gruselhaus/kueche.ts | kuecheLichtpools
kuechenwand-flammen | src/game/gruselhaus/kueche.ts | drawKuecheFlammen
kuechenwand-verdrahtet | src/game/house.ts | drawHexenkuecheRaum(c)
kuechenwand-truhe | src/game/gruselhaus/kueche.ts | drawTruhe
kuechenwand-kerzen | src/game/gruselhaus/kueche.ts | Genau drei Kerzen
kuechenwand-truhe-aufsatz | src/game/gruselhaus/kueche.ts | Aufgeschlagenes Buch
kuechenwand-truhe-knie | src/game/gruselhaus/kueche.ts | kneeY
kuechenwand-truhe-station | src/game/house.ts | "truhe"
kuechenwand-fenstermaske | src/game/gruselhaus/kueche.ts | drawFensterMaske
kuechenwand-tests | tools/test-kueche.mjs | Küchenfenster
kuechenwand-mauerwerk | src/game/gruselhaus/kueche.ts | mauerSteine
kuechenwand-schleier | src/game/gruselhaus/kueche.ts | drawKuecheSchleier
kueche-abdeckplatte | src/game/gruselhaus/kueche.ts | platteRechts
kueche-endwand | src/game/gruselhaus/kueche.ts | wandBreite

## Wetter und Jahreszeiten

wetter-logik | src/game/wetter.ts | tickWetter
wetter-jahreszeit | src/game/wetter.ts | jahreszeitFuer
wetter-schneedecke | src/game/wetter.ts | snow
wetter-effekte | src/game/wetter.ts | drawWetter
wetterstation-datei | src/game/wetterstation.ts | drawWetterStation
wetterstation-zusatz | src/game/wetterstation.ts | Zusatz
echtwetter | src/game/wetter.ts | echtwetter
wetter-tests | tools/test-wetter.mjs | Wetterstation
hexenofen-datei | src/game/gruselhaus/hexenofen.ts | OFEN
hexenofen-zeichnung | src/game/gruselhaus/hexenofen.ts | drawOfen
hexenkessel-zeichnung | src/game/gruselhaus/hexenofen.ts | drawKessel
hexenofen-tuer | src/game/house.ts | ofenZiel
hexenofen-tests | tools/test-hexenofen.mjs | Hexenkessel

## Ton und Speicher

audio-synth | src/game/audio.ts | class Sfx
speicher-mute | src/game/storage.ts | loadMuted

## Oberfläche

haus-ansicht | src/components/HouseView.tsx | HouseView
studio-ansicht | src/StudioApp.tsx | export

---

## Noch offen (dürfen fehlen, werden gemeldet)

overflow-x | src/components/HouseView.tsx | overflow-x-hidden
ki-start | docs/KI-START.md | Die einzige Pflicht-Lektüre

## Adventskalender (Zielbild aus dem Spielkonzept)

adventskalender-datei | src/game/advent.ts | adventFrei
adventskalender-zoom | src/game/house.ts | drawAdventskalender
adventskalender-station | src/game/house.ts | "adventskalender"
adventskalender-tastatur | src/game/house.ts | adventOeffne
adventskalender-tests | tools/test-adventskalender.mjs | Türchen
adventskalender-deko | src/game/deko.ts | drawDeko
adventskalender-schliessen | src/game/house.ts | adventWarteT = 0
adventskalender-weltraum | src/game/advent-weltraum.ts | adventWeltraum
adventskalender-lampen | src/game/advent-weltraum.ts | adventLampen
adventskalender-sonntage | src/game/advent-weltraum.ts | adventsSonntage
adventskalender-rahmenzier | src/game/advent-weltraum.ts | adventBrettZier
adventskalender-schmuck | src/game/advent-schmuck.ts | adventSchmuck
adventskalender-deko-nach-schliessen | src/game/house.ts | dekoWarteschlangeStarten
adventskalender-neu-glitzer | src/game/house.ts | neuGlitzerMerken
adventskalender-neuigkeiten-tests | tools/test-neuigkeiten.mjs | Neuigkeiten-Tests
freibanner-nach-kalender | src/game/house.ts | drawFreiBanner
freibanner-weg | src/game/house.ts | freiBannerWeg
geschenk-schalter | src/game/geschenk.ts | GESCHENK_FORM
geschenk-tests | tools/test-geschenk.mjs | Geschenk-Tests
startseite-textanordnung-tests | tools/test-startseite.mjs | Startseiten-Tests
tagesplan-datei | src/game/tagesplan.ts | tagesplanAlsText
tagesplan-tests | tools/test-tagesplan.mjs | Tagesplan-Tests
hundebell-profile | src/game/audio/hundebell.ts | HUNDEBELL
hundebell-klang | src/game/audio.ts | hundebell(
hundebell-takt | src/game/hunde.ts | maulTakt
hundebell-tests | tools/test-hundebellen.mjs | Hundebell-Tests
leerlauf-datei | src/game/leerlauf.ts | LEERLAUF_AKTIONEN
leerlauf-idle-posen | src/game/luni.ts | case "uhrBlick"
leerlauf-entscheidung | src/game/house.ts | leerlaufEntscheiden
leerlauf-idle-steine | src/game/steine.ts | IDLE_STEINE
essen-gabel | src/game/tagesroutine.ts | drawGabel
essen-kauen | src/game/luni.ts | case "essen"
leerlauf-tests | tools/test-leerlauf.mjs | Leerlauf-Tests
adventskalender-schmuckliste | src/game/advent-schmuck.ts | ADVENT_SCHMUCK
adventskalender-ecken | src/game/advent-schmuck.ts | adventSchmuckGlanz
adventskalender-tuerchenbilder | src/game/advent-spielbilder.ts | adventBildSpiel
adventskalender-gruss | src/game/advent.ts | adventGruss
treppengelaender-kurz | src/game/house.ts | GELAENDER_HOEHE
bruestung-kurz | src/game/house.ts | BRUESTUNG_HOEHE
fenster-reif | src/game/reif.ts | fensterReif
rundfenster-reif | src/game/reif.ts | rundReif
treppenfenster-vorgelaender | src/game/house.ts | Geländer
hausdetails-tests | tools/test-hausdetails.mjs | Streben
haus-ohne-deko | src/game/house.ts | weihnachtsdeko
traumhaus-haus | src/App.tsx | welt="traum"
luni-handflaechen | src/game/luni.ts | Handflächen nach außen
luni-schulter | src/game/luni.ts | const SCHULTER_ANSATZ = 4.4
patch-download | src/game/house.ts | this.onUfo?.(PATCH_ZIP)
zimmertapeten | src/game/house.ts | ZimmerTapete
fensterkranz | src/game/fensterkranz.ts | fensterKranz
rundfensterkranz | src/game/fensterkranz.ts | rundFensterKranz
adventwand-geschmueckt | src/game/advent-wand.ts | adventWandWeihnacht
weihnachtshaus-farbkonzept | src/game/weihnachtshaus.ts | WEIHNACHTS_FARBEN
weihnachtshaus-warmes-licht | src/game/house.ts | zeichneWeihnachtsAbendlicht
weihnachtshaus-weihnachtsbaum | src/game/weihnachtshaus.ts | wohnzimmerWeihnachtsbaum
weihnachtshaus-samtvorhaenge | src/game/weihnachtshaus.ts | goldstangeMitSamt
weihnachtshaus-steppdecke | src/game/weihnachtshaus.ts | winterSteppdecke
fenster-lichtbogen | src/game/house.ts | kerzenSchein
lavalampe-modul | src/game/lavalampe.ts | drawLavaLampe
lavalampe-station | src/game/house.ts | id: "lavalampe"
lavalampe-tests | tools/test-lavalampe.mjs | Lavalampe-Tests bestanden
frosch-denkblase | src/game/froschblase.ts | drawFroschDenkblase
frosch-denkblase-gesang | src/game/house.ts | drawFroschDenkblase

## Hunde Odin & Apollo

hunde-datei | src/game/hunde.ts | class HundeWelt
hund-odin | src/game/hunde.ts | drawOdin
hund-apollo | src/game/hunde.ts | drawApollo
hund-stationen | src/game/house.ts | "apollo"
hund-streicheln | src/game/luni.ts | case "pet"
hunde-tests | tools/test-hunde.mjs | Odin und Apollo
hunde-ausreisser | src/game/hunde.ts | zurueckInsWohnzimmer
hunde-ausreisser-tests | tools/test-hunde-ausreisser.mjs | Hunde-Ausreißer-Prüfungen bestanden

## Teleflauschi „Flauschi“ (Weihnachtshaus)

flauschi-datei | src/game/flauschi.ts | drawFlauschi
flauschi-einlegen | src/game/house.ts | flauschi_modul
flauschi-aktionen | src/game/house.ts | flauschiAktionAusloesen
flauschi-balken | src/game/flauschi.ts | drawFlauschiHud
flauschi-geschenke | src/game/flauschi.ts | FLAUSCHI_GESCHENKE
flauschi-kanaele | src/game/tv.ts | flauschi
flauschi-tests | tools/test-flauschi.mjs | Flauschi
flauschi-anfassen | src/game/flauschi.ts | flauschiBeruehren
flauschi-zonen | src/game/house.ts | flauschiZoneBei
flauschi-dinge | src/game/flauschi-dinge.ts | FLAUSCHI_DINGE
flauschi-figur | src/game/flauschi-figur.ts | drawFlauschi
flauschi-zimmer | src/game/flauschi-zimmer.ts | drawFlauschiSzene
flauschi-halten | src/game/house.ts | flauschiKraulenHalten
flauschi-wachstum | src/game/flauschi.ts | phasePruefen
flauschi-pakete | src/game/flauschi.ts | flauschiAuspacken
flauschi-album | src/game/flauschi.ts | drawFlauschiAlbum
flauschi-grund | src/game/flauschi-dinge.ts | Futternapf
nikolaus-figur | src/game/nikolaus-figur.ts | zeichneNikolaus
nikolaus-waldweg | src/game/nikolaus-besuch.ts | nikolausWaldweg
nikolaus-kalender | src/game/house.ts | nikolaus.kalender
nikolaus-rufstein | src/game/steine.ts | NIKOLAUS_STEIN
nikolaus-empfang | src/game/house.ts | NIKOLAUS_EMPFANG
nikolaus-studio | src/components/NikolausStudio.tsx | Figurenblatt
nikolaus-tests | tools/test-nikolaus.mjs | Berliner Mitternacht
ruprecht-figur | src/game/ruprecht-figur.ts | zeichneRuprecht
ruprecht-begleitung | src/game/house.ts | ruprechtBegleitung
ruprecht-studio | src/App.tsx | studio-ruprecht
ruprecht-tests | tools/test-ruprecht.mjs | HALBER_SCHRITT
luni-fein-zeichnung | src/game/luni-fein.ts | zeichneLuniFein
luni-fein-studio | src/App.tsx | studio-luni-fein
luni-fein-anatomie | tools/test-luni-fein.mjs | Konturmasken
atelier-briefkurier | src/game/atelier/briefkurier.ts | zeichneBriefkurier
atelier-weihnachtsmann | src/game/atelier/neonweihnachtsmann.ts | zeichneNeonweihnachtsmann
atelier-schneemann | src/game/atelier/frostschneemann.ts | zeichneFrostschneemann
atelier-hunde | src/game/atelier/hundefell.ts | zeichneAtelierHund
atelier-studio | src/components/FigurenAtelier.tsx | gruppenbild
atelier-ansichten | src/game/atelier/figuren.ts | atelierAusHash
atelier-tests | tools/test-figurenatelier.mjs | Alle 68 Kombinationen
kurier-cargohose | src/game/atelier/kurier-anatomie.ts | hosenbein
stafford-koerper | src/game/atelier/stafford.ts | STAFFORD
apollo-originalfell | src/game/atelier/stafford.ts | APOLLOS_FELL
schwebetransporter | src/game/atelier/schwebetransporter.ts | zeichneSchwebetransporter
kurier-fahrertuer | src/game/atelier/kurierhof.ts | fahrerWechsel
kurier-fahrprobe | src/components/FigurenAtelier.tsx | FAHRPROBEN
tagesablauf | src/game/tagesroutine.ts | tageswerte
aufsteh-routine | src/game/house.ts | aufstehStart
weste-schlafanzug | src/game/luni.ts | westeOben
hundenaepfe | src/game/tagesroutine.ts | drawNapfPaar
tuerregel-vergessen | src/game/house.ts | TUER_VERGESSEN
rauch-lueften | src/game/house.ts | lueftT
kellerrauch-eben | src/game/house.ts | drawKellerVorRauch
tagesroutine-tests | tools/test-tagesroutine.mjs | 20 Gruppen
dusch-ablage | src/game/shower.ts | drawDuschAblage
dusch-wasser-aus-einseifen | src/game/duschprogramm.ts | flascheInHand
dusch-studio | src/StudioApp.tsx | DUSCHE · BEWEGUNGEN EINZELN
dusch-vorhang-kopf | src/game/house.ts | Kopf oder Haare schauen nie seitlich
ezbett-umziehen-kurz | src/game/abendzeiten.ts | waescheRichten: 8
senseo-violett | src/game/kaffee.ts | drawSenseo
senseo-ablauf | src/game/house.ts | kaffeeRunde
senseo-zeiten-anleitung | src/game/kaffee.ts | aufheizen: 60
kuechenschrank-kaffee-tee | src/game/kaffee.ts | drawSchrankRechts
muell-unter-spuele | src/game/kaffee.ts | drawMuell
kuehlschrank-offen | src/game/kaffee.ts | drawKuehlOffen
tee-kanne-schrank | src/game/house.ts | teeMitSchrank
kaffee-steine | src/game/steine.ts | EZ_KAFFEE_STEIN
tassen-keller-vergessen | src/game/kaffee.ts | TASSE_VERGESSEN
kaffee-tests | tools/test-kaffee.mjs | Kaffee-Tests bestanden
aufwachen-lang | src/game/house.ts | bedWachStart
aufwachen-gaehnen-recken | src/game/luni.ts | reck?: number
mimik-gaehnen | src/game/luni.ts | case "yawn"
aufsteh-stein-immer | src/game/house.ts | laufendesBeenden
morgens-barfuss | src/game/luni.ts | barfuß (Schlappen kommen später)
morgens-brille-holen | src/game/house.ts | brilleNehmen
weste-anziehen-animation | src/game/house.ts | WESTE_TAKT
weste-sitz-tests | tools/test-weste.mjs | Sitz-Prüfungen bestanden
hinlegen-ohne-fenster | src/game/house.ts | schiene das Fenster durch
handy-kette | src/game/house.ts | morgenAmBett
handy-nachttisch | src/game/house.ts | handyDisplayT
handy-ein-ort | src/game/house.ts | handyOrt
recken-arme-vor-haar | src/game/luni.ts | reck > 0.02
bettkante-hinter-luni | src/game/luni.ts | bettAufstehen
stopfen-original | src/game/house.ts | kStopfen
beine-umsetzen-fliessend | src/game/house.ts | beineSenken: e
handy-nie-doppelt | src/game/house.ts | handyOrt !== "hand"
weste-eine-animation | src/game/house.ts | WESTE_TAKT
kellerrauch-hinter-moebeln | src/game/house.ts | drawSpillHinterMöbeln
decke-beim-aufsetzen | src/game/house.ts | SCHIEBE_ENDE
handy-erst-nach-aufstehen | src/game/house.ts | !this.bedWach
kuechenschrank-innen-weiss | src/game/kaffee.ts | f7f9f7
kueche-leicht-buecken | src/game/house.ts | hairAside: 1
zigaretten-vorrat | src/game/house.ts | fehlt > 0
weste-fliessend | src/game/luni.ts | westeAnziehen
kaffee-theke-ruecken | src/game/house.ts | thekeHinten
schranktueren-drehkreis | src/game/kaffee.ts | drehTuerBlatt
adventskranz-plastisch | src/game/weihnachtshaus.ts | kranzPolster
schrank-arme-ebene | src/game/house.ts | amSchrankHinten
musikvideo-riro-noten | src/game/audio/riroNoten.ts | RIRO_NOTEN
musikvideo-riro-klang | src/game/audio/riroMusik.ts | RiroMusik
rauch-nur-mit-luni | src/game/house.ts | raucherQuelle
schritte-barfuss | src/game/audio.ts | "barfuss" | "socke" | "schuh"
stopfen-zwei-wiederholungen | src/game/house.ts | rollCount >= 2
senseo-klick-schluck-gartentuer | src/game/house.ts | kaffeeSchluck
adventshaus-welt | src/game/welten.ts | adventshaus: "Adventshaus"
adventshaus-ausbauplan | src/game/adventshaus-ausbau.ts | AUSBAU_STUFEN
adventshaus-datumstreu | src/game/adventshaus-ausbau.ts | export function tuerchenFrei
adventshaus-vorschau-hash | src/game/adventshaus-ausbau.ts | ausbauVorschauAusHash
adventshaus-schalter | src/game/house.ts | private hat(schalter
adventshaus-deko-waechst | src/game/house.ts | drawDeko(this.bgc
adventshaus-deko-licht | src/game/house.ts | drawDekoLicht(a
adventshaus-stationen-sperre | src/game/house.ts | private stationFrei
adventshaus-rufsteine-sperre | src/game/house.ts | private steinFrei
adventshaus-steine-neubau | src/game/house.ts | private steineSetzen
adventshaus-meldung | src/game/house.ts | drawAusbauMeldung
adventshaus-festlich-stufe | src/game/house.ts | private get festlich
adventshaus-abend-stufe | src/game/house.ts | private get abendHaus
adventshaus-wetter-stufe | src/game/house.ts | private get wetterSichtbar
adventsstein | src/game/steine.ts | Adventsstein
adventshaus-hash-weiche | src/App.tsx | istAdventshausHash
adventshaus-untertitel | src/components/HouseView.tsx | ADVENTSHAUS
adventshaus-pruefungen | tools/test-adventshaus.mjs | Ausbauplan hat 24
adventshaus-hauspruefungen | tools/test-adventshaus-haus.mjs | Andere Häuser bleiben unberührt
renovierung-vorschlaege | src/game/renovierung.ts | RENO_VORSCHLAEGE
renovierung-wand | src/game/renovierung.ts | export function drawRenovierungWand
renovierung-beiwerk | src/game/renovierung.ts | export function drawRenovierungVorn
renovierung-altwand-finden | src/game/renovierung.ts | export function altwandTeil
renovierung-studio | src/components/RenovierungStudio.tsx | TAPETENWECHSEL
renovierung-hash | src/App.tsx | #studio-renovierung
renovierung-pruefungen | tools/test-renovierung.mjs | Anfang und Ende sind bildgleich
kiesfeld-sechs-plaetze | src/game/steine.ts | KIES_PLAETZE
kiesfeld-zeichnung | src/game/steine.ts | export function drawKiesFeld
musikzimmer-stein | src/game/steine.ts | MUSIKZIMMER_STEIN
raum-steine-alle-neun | src/game/steine.ts | export const RAUM_STEINE
renovierung-alle-raeume | src/game/renovierung.ts | export const RENO_RAEUME
renovierung-fliesen-methode | src/game/renovierung.ts | function maleFliesenWand
renovierung-fliesen-beiwerk | src/game/renovierung.ts | function maleFliesenVorn
renovierung-haus-alle-raeume | src/game/house.ts | raumRenoStart
renovierung-gaming-first | src/game/renovierung.ts | export function gamingTeile
renovierung-luni-handgriffe | src/game/renovierung-luni.ts | export function renovierungsPose
renovierung-alte-bahn-entfernen | src/game/renovierung.ts | function handwerkBahnen
renovierung-tapete-zuerst-runter | src/game/renovierung.ts | TAPETE_ABZIEHEN_BIS
renovierung-tapetenrolle-traegt-luni | src/game/renovierung.ts | function abgezogeneTapete
renovierung-dreck-am-boden | src/game/renovierung.ts | export function tapetenDreckMenge
renovierung-tapetenreste-zweiter-gang | src/game/renovierung.ts | export function tapetenReste
renovierung-muellsaecke-keller | src/game/muell.ts | export function drawKellerMuellsaecke
renovierung-muelltonne-dienstag | src/game/muell.ts | export function istMuellTag
renovierung-wohnen-mit-eingang | src/game/renovierung.ts | export function renoAuftragsRaeume
renovierung-weihnachtsreferenz | src/game/house.ts | export function zeichneHausWaende
haare-buecken-kurz | src/game/luni.ts | clamp01((r.bend - 0.22) / 0.5)
steine-kieselform-einheitlich | src/game/steine.ts | Alle Orts- und Rufsteine: flacher Kiesel
steine-thematisch-gruppiert | src/game/steine.ts | ROUTINEN_PLAETZE
morgenroutine-stein | src/game/steine.ts | morgenroutine
zahnputz-stein | src/game/steine.ts | zaehne
schleuse-offen-bis-hunde | src/game/house.ts | schleuseHalten
hunde-bellen-automaten | src/game/hunde.ts | zumAutomaten
tasse-zum-mund-beim-sitzen | src/game/house.ts | Mund der Sitzpose
kontaktlinsen-lila | src/game/zahnpflege.ts | zeichneLinsenDose
umziehen-morgen | src/game/house.ts | pyjamaOberteilAus
hoeschen-schleifen | src/game/luni.ts | drawSchleife
zehenspitzen-statt-huepfen | src/game/luni.ts | opts.zehen
zahnbuerste-eine-hand | src/game/zahnpflege.ts | Die Bürste bleibt in jedem Schritt in derselben Hand
haare-kaemmen-morgen | src/game/house.ts | kaemmenBuersten
zahnputz-stein-kette | src/game/house.ts | zahnputzStart
koch-routine-ablauf | src/game/house.ts | kochSchritte
koch-steine-startknoepfe | src/game/steine.ts | PFANNE_STEIN
koch-zeichnung-herd-ofen | src/game/kochen.ts | zeichneKochSzene
augen-ohne-brille-groesser | src/game/luni.ts | const gross = glasses
tv-sendungen-15min | src/game/tv-sendungen.ts | export function drawTvSendung
tv-sendungen-fernbedienung | src/game/tv.ts | TV_SENDUNGEN
tv-sendungen-steine | src/game/steine.ts | TV_PLAETZE
spieleregal-platz-frei | src/game/house.ts | leereFaecher = false
tv-sendungen-stumm-mute | src/game/tv.ts | id: "stumm"
frosch-news-sprechender-mund | src/game/tv-sendungen.ts | function sprechMund
tv-ohne-spiel-und-werkstatt | src/game/tv.ts | export type TVKanal = "musik"
tv-ton-standard-nach-kanal | src/game/tv.ts | tvStandardStumm
tv-zapping-routine-taeglich | src/game/tv.ts | tvTagesplan
ch1-max-drei-schleifen | src/game/tv.ts | TV_CH1_SCHLEIFE
malfreude-konturen-dann-farbe | src/game/tv-sendungen.ts | Konturen vorzeichnen

## Haarschwung
Lunis Haarspitzen haben Trägheit (`src/game/haarschwung.ts`, gedämpftes Pendel, reine Rechnung ohne Zufall): Beim Losgehen bleiben sie zurück, beim Anhalten schwingen sie nach vorn durch, beim Umdrehen hängen sie kurz auf der alten Seite nach, beim Bücken und Aufrichten folgen sie verzögert. Im Stand ist der Schwung genau null – das ruhende Bild ist unverändert. Prüfung: `node tools/test-haarschwung.mjs`.

haarschwung-pendel | src/game/haarschwung.ts | export class Haarschwung
haarschwung-im-haus | src/game/house.ts | this.haarschwung.schritt
haarschwung-haarspitzen | src/game/luni.ts | opts.haar.neigung = r.bend
haarschwung-test | tools/test-haarschwung.mjs | Hinsetzen ist ein Ruck

## Arbeitsansicht und Verschenk-Version in einer Datei
Über `#adventshaus` läuft die volle Adventshaus-Arbeitsansicht (alle Steine inkl. `START_STEIN` zur Startseite, UFO, Studio-Link und alle Studio-Adressen); über `#geschenk` (und `#geschenk-gruselhaus`) lässt sich in derselben HTML-Datei die Verschenk-Version aufrufen (`geschenk={true}` in `HouseView` / `House`, `GESCHENK_FORM = false` als Projektstandard).

Die Arbeitsansicht beginnt mit frischem Speicher eingerichtet: Der Einzug gilt als erledigt, der Adventskranz steht auf dem Couchtisch und der Adventskalender hängt an der Wand (`arbeitsstandSetzen` in `House`). Der Einzug bleibt dort über den Stein „Einzug · Tag 1“ ansehbar; die Verschenk-Version beginnt wie bisher mit dem Einzug. Die Türchen sind im Teststand nicht an den Tag gebunden (`ADVENT_TUERCHEN_DATUM = false`).

arbeitsansicht-eingerichtet | src/game/house.ts | arbeitsstandSetzen
arbeitsansicht-test | tools/test-haarschwung.mjs | frischer Speicher beginnt eingerichtet

## Licht-Probe (Wohnzimmer)
Warmes Abendlicht im Adventshaus-Wohnzimmer (`src/game/licht.ts`): Kerzenglimmen am Adventskranz, der Lichtteppich unter der Wohnzimmerlampe und ein kühler Fensterstrahl mit Staubkörnchen. Nur additiv auf die abgedunkelte Szene gelegt, auf das Wohnzimmer beschnitten, nachts stark und tagsüber nur ein Hauch. Reine Rechnung ohne Zufall.

licht-probe-kranz | src/game/licht.ts | export function kranzLicht
licht-probe-fenster | src/game/licht.ts | export function fensterLicht
licht-probe-eingebaut | src/game/house.ts | kranzLicht(a, COUCHTISCH
licht-probe-test | tools/test-haarschwung.mjs | Licht-Probe: Kerzenglimmen

Die TV-Trefferfläche im Erdgeschoss ist auf den Bildschirm begrenzt (`44×30`); ein davor liegender Hund bleibt anklickbar.

tv-hitbox-erdgeschoss | src/game/house.ts | [443, 393, 44, 30]
tv-hitbox-test | tools/test-haarschwung.mjs | Hund vor dem Fernseher

Ohne Brille haben Lunis Augen sichtbares Augenweiß mit kleinerer Iris (kein überdimensionierter Pupillen-Eindruck). Mit Brille bleibt das Bild unverändert.

augenweiss-ohne-brille | src/game/luni.ts | const AUGENWEISS
augenweiss-test | tools/test-haarschwung.mjs | sichtbares Augenweiß

Der Adventskalender wählt beim Öffnen kein Türchen vor und markiert das nächste nicht: Es muss selbst gesucht werden. Der goldene Fokus-Ring entsteht erst durch die eigene Auswahl (Pfeiltasten, Tab-/Enter-Bedienung oder Zeiger).

adventskalender-keine-vorauswahl | src/game/house.ts | private adventFokus = -1
adventskalender-vorauswahl-test | tools/test-haarschwung.mjs | kein Türchen vorausgewählt

Beim Schlafen im Bett sind die Augen immer geschlossen – auch wenn das Handy noch am Kissen liegt oder ein Gespräch zeigt. Die Regel steht in `bettGesicht`.

schlafen-augen-zu | src/game/house.ts | export function bettGesicht
schlafen-augen-test | tools/test-haarschwung.mjs | Augen bleiben zu

Startet das Spiel auf einem Gerät nicht (älterer Browser, abgebrochenes Laden), zeigt die Seite eine lesbare Meldung mit Browserangabe statt eines schwarzen Bildschirms. Ein Zeichenfehler der Startseite reißt die Seite nicht mit.

fehleranzeige-statt-schwarz | src/components/Fehleranzeige.tsx | NEU LADEN
waechter-im-html | index.html | childElementCount > 0
fehleranzeige-test | tools/test-haarschwung.mjs | Lesbarer Fehler

Die Schriften von fonts.googleapis.com werden nicht blockierend geladen (`media="print"` + `onload`). Hängt die Verbindung (WLAN ohne Internet, Filter, Firewall), startet das Haus trotzdem sofort mit Ersatzschriften statt schwarz zu bleiben. Der Wächter im HTML startet seine Uhr sofort und nicht erst nach `load`.

schriften-nicht-blockierend | index.html | onload="this.media='all'"
schriften-test | tools/test-haarschwung.mjs | Schriften blockieren den Start nicht

Die fertige Verschenk-Datei (`LCL-<Inhalt>-<Nummer>.html`, gleicher Name und gleiche Nummer wie der Patch; Geschenkform an, Datumsbindung an) liegt im UFO- und im Weihnachtsschlitten-Menü, direkt nach ZIP und TXT. `tools/ufo-bauen.mjs` baut sie beim Erzeugen des Patches in einer Kopie des Projekts (das Projekt bleibt unberührt) und legt sie in `PATCH_HTML_INHALT`. Im Spielpatch bleibt der Eintrag leer, wie der Patch-Inhalt selbst.

ufo-html-eintrag | src/game/patch.ts | export const PATCH_HTML
ufo-html-bauen | tools/ufo-bauen.mjs | geschenkHtmlBauen
ufo-html-download | src/components/PatchView.tsx | patchHtmlHerunterladen
ufo-html-menue | src/components/HouseView.tsx | patchHtmlHerunterladen(eintrag)
ufo-html-test | tools/test-haarschwung.mjs | Verschenk-Datei im UFO- und Schlitten-Menü

## Dauerregeln (mehrfach beanstandet – dürfen nie wieder brechen)
Prüfung: `node tools/test-dauerregeln.mjs`.
- **Türchen:** Gesperrte Türchen sehen genau aus wie freie. Es wird nichts abgedunkelt, vereist, vorausgewählt oder hervorgehoben; das nächste Türchen muss selbst gesucht werden.
- **Umziehen von hinten:** Die Ellbogen zeigen beim Ausziehen und beim Handtuch immer nach außen, springen nicht und liegen nie auf dem Rücken.
- **Hunde:** Läuft ein Hund im Garten aus dem Bild, ruft Luni ihn und schickt ihn hinein. Der Rufablauf geht jeder Renovierung vor und bleibt nach einem Abbruch nicht für immer hängen.
- **Renovierung:** Renovierte Wände samt laufender Arbeit gehören zum Spielstand und bleiben nach dem Neustart erhalten.
- **Verschenk-Datei:** Sie lädt nichts von außen blockierend und startet auch ohne Internet sofort; statt eines schwarzen Bildschirms erscheint eine Meldung.

tuerchen-gleich-aussehen | src/game/advent.ts | sehen GENAU aus wie freie
ellbogen-umziehen-aussen | src/game/luni.ts | export function armMitWinkel
hunde-rufen-heilt-sich | src/game/house.ts | hundeRufenAblauf
reno-wird-gespeichert | src/game/house.ts | renoWiederherstellen
waechter-schwarzes-bild | index.html | lcl-waechter
dauerregeln-test | tools/test-dauerregeln.mjs | DAUERREGELN

Die Treppengirlande im rechten Treppenhaus liegt exakt auf dem Handlauf (818,421)→(694,297). Die fertige Verschenk-Datei wird bei jedem Lauf von `tools/ufo-bauen.mjs` neu gebaut und in das UFO-/Schlitten-Menü der Vorschau eingebettet. Sie heißt wie der Patch (`LCL-<Inhalt>-<Nummer>.html`) und ist nicht Teil von `aktuell.patch`.

treppengirlande-auf-handlauf | src/game/deko.ts | d11treppengirlande
html-datei-name-mit-nummer | tools/ufo-bauen.mjs | trägt denselben Namen und dieselbe Nummer wie der Patch
deko-versand-test | tools/test-dauerregeln.mjs | Treppengirlande

Der Lichtervorhang (Türchen 12) hängt quer über dem hohen Fenster im rechten Treppenhaus (Fensterglas 740..784, oben 236), nicht mehr frei darunter. Eine „Lichtervorhang“-Deko gehört ans Fenster.

lichtervorhang-am-fenster | src/game/deko.ts | vorhangStraenge

Der Weihnachtsgruß (nach Türchen 24) geht mit dem ersten Klick weg. War dieser Klick auf einem Türchen, öffnet er es zugleich – vorher brauchte man nach dem 24. Türchen einen zweiten Klick.

kalender-gruss-klick-oeffnet | src/game/house.ts | hatteGruss
kalender-ein-klick-test | tools/test-dauerregeln.mjs | ein Klick pro Türchen

Der Neu-Glitzer liegt über den Möbeln, aber unter Luni: Sie wird beim Vorbeigehen nicht verdeckt.

neu-glitzer-unter-luni | src/game/house.ts | this.drawNeuGlitzer(ctx)
neu-glitzer-reihenfolge-test | tools/test-dauerregeln.mjs | Neu-Glitzer wird vor Luni gezeichnet

Am Telefon im Bett schaut Luni gemütlich zu: entspanntes Lächeln statt starrem Blick; beim Sprechen bewegt sich der Mund (`bettGesicht`).

bett-telefon-gemuetlich | src/game/house.ts | export function bettGesicht
bett-telefon-test | tools/test-haarschwung.mjs | entspannt zuhörend, nicht starr

Beim Telefonieren im Bett öffnet Luni die Augen unabhängig vom Sprechen in einem langsamen 12-Sekunden-Takt halb (`bettAugenOffen`) und schließt sie wieder. Das Blinzeln bleibt erhalten. Im Schlaf bleiben die Augen zu.

bett-augen-zyklus | src/game/house.ts | export function bettAugenOffen
bett-augen-halb | src/game/luni.ts | augen: number | null
bett-augen-test | tools/test-haarschwung.mjs | langsamer Zyklus

REGEL Rückansicht: Die Arme liegen immer hinter Rumpf und Haaren, nie darüber. Die einzige Ausnahme ist der Griff in den Schrank. Prüfung: `node tools/test-dauerregeln.mjs`.

arme-hinter-rumpf-regel | src/game/luni.ts | if (!schrank) armeVonHinten();
arme-hinter-rumpf-test | tools/test-dauerregeln.mjs | REGEL Rückansicht
handtuch-haengt-senkrecht | src/game/luni.ts | function drawTowelUnten
handtuch-feste-masse | src/game/luni.ts | const TUCH_HALB
handtuch-test | tools/test-dauerregeln.mjs | Handtuch: beim Vorbeugen
telefon-kurzversion-30s | src/game/abendzeiten.ts | anruf: 30 + ABEND_EINSCHLAFEN
telefon-kurzversion-test | tools/test-dauerregeln.mjs | mindestens 30 Sekunden

REGEL Handtuch: Es behält in jeder Haltung Breite und Länge. Der Teil über der Hüfte folgt dem Rücken, der Teil darunter hängt senkrecht an den Beinen, dazwischen rundet ein Bogen mit der halben Tuchbreite den Übergang über den Po (kein Knick, kein Mitwachsen).

REGEL Gesicht: Beim Vorbeugen liegen die Haare immer vor dem Gesicht – das Gesicht blitzt nie durch (z. B. beim Aufrichten nach dem Bürsten).

gesicht-nie-vor-haaren | src/game/luni.ts | haare();
      drawFace(ctx, expr, blink, t, glasses, gaze


Die Datumsbindung der Türchen gilt ausschließlich für die Verschenk-Version; die Arbeitsansicht (`#adventshaus`) bleibt dauerhaft offen.

tuerchen-nur-verschenkung | src/game/house.ts | !this.geschenkModus || !ADVENT_TUERCHEN_DATUM
arbeitsansicht-tuerchen-immer-offen | src/game/adventshaus-ausbau.ts | gilt ausschließlich für die Verschenk-Version
