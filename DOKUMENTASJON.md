# «Har du prøvd å skru den av og på?» – Help Desk Survivors

Et nettleserspill for den interne konkurransen hos Help Forsikring. Du er IT-personen, advokatene kommer
med IT-problemer, og IT-løsningene dine gjør dem glade. Best runde i løpet av dagen vinner.

Spillet er rene statiske filer (HTML, CSS og JavaScript med ES-moduler) i detaljert pixel art.
Ingen byggesteg, ingen npm-pakker, ingen eksterne skript, bilder eller lydfiler. Samlet størrelse er ca. 0,3 MB.
Hva som er nytt i versjon 2, står i [ENDRINGSLOGG.md](ENDRINGSLOGG.md).

## Slik kjører du spillet

Du trenger **Node.js 22.5 eller nyere** (serveren bruker Nodes innebygde SQLite – ingen `npm install`).

```
node server/server.js
```

Åpne deretter <http://localhost:3000>. Annen port: sett miljøvariabelen `PORT`.

På Windows uten Node installert kan du kjøre `start.ps1` – den bruker Node-en som følger med VS Code.
Det samme gjelder verktøyene: `powershell -File tools/node.ps1 tools/simulate.js`.

> Spillet må åpnes via en webserver (http/https). Å dobbeltklikke på `index.html` virker ikke,
> fordi nettlesere ikke laster ES-moduler fra `file://`.

## Slik publiserer du internt

**Enklest – alt på én server:** legg hele mappen på en intern maskin og start `node server/server.js`
(gjerne som en tjeneste). Serveren leverer både spillet og topplisten. Del lenken, ferdig.

- Topplisten lagres i `server/data/leaderboard.db` (SQLite). Mappen kan flyttes med `DATA_DIR`.
  **Ikke legg databasen i en OneDrive-/SharePoint-synkronisert mappe** – synkroniseringen kan låse fila.
- Med miljøvariabelen `STORE=json` lagres topplisten i stedet i vanlige filer (`leaderboard.json` og `runs.json`
  i samme mappe), helt uten database. Bruk det når mappen ligger på en nettverksdisk, som `/home` i Azure App
  Service: der er ikke låsingen SQLite trenger til å stole på.
- Bare `index.html`, `css/`, `js/` og `fonts/` ligger åpent på nett. Server-mappen og databasen gjør det ikke.
- Bak en omvendt proxy (IIS, nginx, Azure App Service): send både `/` og `/api/` videre til Node-serveren, og
  sett miljøvariabelen `TRUST_PROXY=1`. Uten den ser serveren bare proxyens adresse, og hele kontoret deler én
  grense for innsendinger per minutt. Sett den bare når det faktisk står en proxy foran.

**Azure App Service med automatisk utrulling:** hver push til `main` på GitHub ruller ut spillet
(`.github/workflows/deploy.yml`). Jobben kjører først simulatoren og stopper hvis en determinisme-sjekk svarer
«NEI», pakker bare filene serveren trenger, prøvestarter pakken og sender den til Azure.

- I Azure: Linux App Service (Basic B1 eller høyere, Node 22 LTS, **én instans**), med innstillingene
  `DATA_DIR=/home/data`, `STORE=json`, `TRUST_PROXY=1` og `SCM_DO_BUILD_DURING_DEPLOYMENT=false`,
  oppstartskommandoen `node server/server.js`, og «Always On» og «HTTPS Only» slått på. `/home` er den varige
  disken. Kodemappen byttes ut ved hver utrulling, så topplisten må ikke ligge der. Topplisten er de to filene i
  `/home/data`. Kopier dem for å ta sikkerhetskopi.
- I GitHub, på selve repoet (ikke under «Environments»): variabelen `AZURE_WEBAPP_NAME` og hemmelighetene
  `AZURE_TENANT_ID` og `AZURE_SUBSCRIPTION_ID`. Innloggingen bruker organisasjonens hemmeligheter `ACR_CLIENT_ID`
  og `ACR_CLIENT_SECRET`, som må være delt med repoet. Den kontoen må ha rollen «Website Contributor» på appen.
- Eget domenenavn: en `CNAME`-oppføring fra navnet (for eksempel `spill`) til `<app>.azurewebsites.net` og en
  `TXT`-oppføring `asuid.spill` med verifiserings-ID-en fra «Custom domains» i Azure. Legg så til domenet der og
  velg «App Service Managed Certificate», som er gratis og fornyer seg selv.
- Bare internt (valgfritt): privat endepunkt i nettverket VPN-et når, eget internt domenenavn med eget sertifikat, og en
  DNS-oppføring internt som peker på endepunktet. Da blir også utrullingssiden privat. Enten får den egne
  tilgangsregler, eller så kjører jobben på en egen GitHub-runner inne i nettverket (variabelen `DEPLOY_RUNNER`).
- Trinn for trinn står i [README.md](README.md) under «Azure App Service».

**Bare statiske filer:** `index.html`, `css/`, `js/` og `fonts/` kan legges på hvilken som helst webserver.
Spillet virker da fullt ut, men viser «Topplisten er utilgjengelig» til `api/toppliste` og `api/score`
svarer. Vil dere bruke en annen lagring, bytter dere bare innholdet i de to funksjonene
`fetchLeaderboard(date)` og `submitScore(entry)` i `js/leaderboard.js`.

Topplisten gjelder dagens dato i norsk tid og nullstilles ved midnatt. Hver person står med sin beste
runde (ett innslag per navn, uavhengig av store/små bokstaver). Serveren avviser urealistiske
poengsummer og tider, og begrenser antall innsendinger per minutt.

## Innstillinger

Menyen «Innstillinger» nås fra startskjermen og pausemenyen. Alt lagres lokalt i nettleseren og trer i kraft med en gang.

| Innstilling | Valg | Standard |
| --- | --- | --- |
| Demp alt | av/på | **På** (lyden er av – det er et kontor) |
| Hovedvolum, Lydeffekter | 0–100 % (testlyd når du slipper) | 50 % / 100 % |
| Fullskjerm | av/på (Esc avslutter som vanlig) | av |
| Spillstørrelse | Tilpass til vinduet, 2×, 3×, 4× | Tilpass |
| UI-størrelse | Auto, Liten, Middels, Stor, Ekstra stor | Auto |
| Minikart | Av, Liten, Stor | Liten |
| Skjermristing | av/på | på |
| Reduserte blinkeffekter | av/på | på hvis nettleseren melder «redusert bevegelse» |
| Trefftall over advokatene | av/på | på |
| Frustrasjonsbarer | av/på | på (partnerne har bar uansett) |
| Jumpscare når du får sparken | av/på | på (av: rett til den svarte skjermen med «DU HAR FÅTT SPARKEN») |

**«Våpen» heter «hjelpemidler» i spillet (endringsprompt 9).** All tekst spilleren ser, sier «hjelpemiddel» og
«hjelpemidler». Det gjelder kortene, passivtekstene, statistikken, slutt-skjermen og oppslagstavla, for eksempel
«Nytt hjelpemiddel (2 av 4 plasser brukt)» og «Mest effektive hjelpemiddel». Kode, filer og nøkler i
konfigurasjonen heter fortsatt `weapons` osv. Denne dokumentasjonen bruker fortsatt ordet «våpen» i de tekniske
delene.

Uansett spillstørrelse og skjerm ser alle nøyaktig like stort område av kartet (640 × 360 piksler).
Er skjermen ikke 16:9, fylles kantene med en rolig ramme. «Tilbakestill til standard» setter alt tilbake.

**Påskeegg (versjon 8.0.4).** Trykk sju ganger på overskriften «Innstillinger». Da skrives «Gratulerer, du er nå
forfremmet til IT-utvikler» ut under den, bokstav for bokstav, og en liten badeand i pikselgrafikk hopper inn
etter siste bokstav. Det er ingen hint, og overskriften ser ikke ut som noe man kan trykke på.
- Linja står til du går ut av innstillingene. Neste gang du åpner dem, er den borte, og du kan gjøre det igjen.
- Med «Reduserte blinkeffekter» på kommer hele linja og anda med en gang, uten hopp.
- Anda er tegnet i koden som ikonet `duck` i `js/icons.js`.
- Det virker med mus og berøring. Det kan ikke gjøres med bare tastatur.
- Ingenting lagres, og vakta, poengene og topplisten påvirkes ikke.
- Teksten, antall trykk og skrivefarten står i `CONFIG.easterEggs.developer`.

## De fire spillbare karakterene

Etter «Start vakt» velger spilleren først én av fire karakterer fra IT-avdelingen og deretter en av karakterens
fire skins (se «Skins» under). Valget huskes til neste gang og vises:
- som et lite portrett ved energibaren;
- på slutt-skjermen;
- som en liten figur ved navnet på topplisten, med karakterens navn i parentes etter spillerens navn i litt mindre og
  svakere skrift, for eksempel «Kari Nordmann (Jin)» (endringsprompt 12). Blir det trangt, forkortes spillerens navn
  med «…», aldri karakternavnet. Det gjelder topplisten på startskjermen og på slutt-skjermen.

Karakter og skin lagres med hvert innslag. Topplisten er felles for alle karakterene.

| Karakter | Startvåpen | Bonus |
| --- | --- | --- |
| 1 | Skru av og på | +20 maks energi |
| 2 | Toner-kast | +10 % hjelp |
| 3 | HDMI-kabelen | +10 % bevegelseshastighet |
| 4 | Trådløse mus | +6 % erfaring fra ticket-lapper (endringsprompt 7, var +25 % plukkeradius) |

**Julians bonus (endringsprompt 7):** +6 % erfaring fra alle ticket-lapper og saksbunker, også de som kommer med
Sky-synk. Den gir bare erfaring, aldri poeng, så topplisten er rettferdig mellom karakterene. Den legges sammen med
de andre erfaringsbonusene (Shopkeeperen) under et felles tak på +50 % (`CONFIG.level.xpBonusCap`). Den gamle
plukkeradiusen var nesten verdiløs etter at lappene aldri forsvinner og Sky-synk henter alle.

- **Navn og tittel** står i js/config.js under CONFIG.characters (Odyssefs, Johannes, Jin og Julian, alle med
  tittelen «IT-avdelingen»). Der står også startvåpen og bonus.
- **Utseendet** er oppdragsgivers egne pikselbilder i `assets/skins/` (se «Skins» under), brukt piksel for piksel:
  aldri tegnet om, fargejustert eller skalert med et ikke-heltall.
- **Gangsyklusen** (4 bilder) flytter bare beina og føttene og gir et hopp på én piksel. Hode, overkropp og
  tilbehør er identiske med originalen. Venstre er speilet, og blink, sukkerkick og skjold legges oppå bildet.
- **Johannes (person3) har en liten ugle på skulderen** (fra endringsprompt 5), grønne øyne (fra endringsprompt 7)
  og ny frisyre i alle skins (fra endringsprompt 8). Ugla er bare pynt. Treffboksen er den samme for alle karakterer
  og skins (`CONFIG.player.radius`).
- **Forhåndsvisning til godkjenning:** <http://localhost:3000/?debug=karakterer> viser alle 16 skins. For hver skin
  vises portrett, stående figur, animert gangsyklus og gangbilde 2 og 4. Siden viser også Johan og Anonymous med
  venninnene.

### Skins (endringsprompt 8)

Hver karakter har fire skins. Skin 1 (Standard) er karakterens vanlige utseende.

| Karakter | Skin 1 | Skin 2 | Skin 3 | Skin 4 |
| --- | --- | --- | --- | --- |
| Jin (person1) | Standard | Jul | Keeper | Diktator |
| Julian (person2) | Standard | Jul | Grønn dress | Padawan |
| Johannes (person3) | Standard | Jul | LSK | Tuxedo |
| Odyssefs (person4) | Standard | Jul | Ryddyssefs | Shavarmissefs |

**Filene:**
- De 32 bildene ligger i `assets/skins/<personN_navn>/`, én mappe per karakter, akkurat som i skinpakken.
- Hver skin har to filer: `figur_personN_skinX_navn.png` (32 × 32) og `portrett_personN_skinX_navn.png` (64 × 64).
- Standard-bildene for Jin, Julian og Odyssefs er piksel for piksel like de gamle bildene. Johannes har ny frisyre.
- Navnene på skinnene og filene står i `CONFIG.characters` (`skins`, `person`, `skinFolder`).
- Bytter du et bilde, øker du `CONFIG.characterArtVersion` med én. Da henter alle nettlesere det nye bildet.

**Velge skin i karaktervalget, som i Super Smash Bros. Ultimate:** de fire karakterene står i en rad, hver i sin
valgte skin. Under raden vises den markerte karakteren stort, med:
- portrettet i stor størrelse;
- figuren som går på stedet;
- navn, tittel, startvåpen og bonus;
- fire miniatyrer av skinnene, med den valgte markert, og «Skin 3 av 4: Keeper» under.

| Handling | Tastatur | Mus | Touch |
| --- | --- | --- | --- |
| Velg karakter | ← → eller 1–4 | Klikk på portrettet | Trykk på portrettet |
| Bytt skin | ↑ ↓ eller Q / E | Klikk på miniatyr, eller pilene ◀ ▶ | Trykk på miniatyr, eller sveip sideveis på det store portrettet |
| Start | Enter eller mellomrom | «Start vakt» | «Start vakt» |

- **Byttet går i ring:** fra skin 4 kommer du tilbake til Standard, og omvendt.
- **Effekt ved bytte:** det store portrettet glir inn fra siden og blinker hvitt et øyeblikk, og navnet på skinnen
  spretter fram. Det er et kort klikk ved bytte og en tydeligere lyd ved start, når lyden er på.
- **Reduserte blinkeffekter:** portrettet bytter uten å gli og uten hvitt blink, og bare navnet tones inn.
- Tallene for effektene står i `CONFIG.skinSelect`.
- **Huskes:** skinnen lagres lokalt per karakter (`hds_skins`), og sist valgte karakter er forhåndsvalgt. Første
  gang er alle på Standard.
- På smale skjermer (mobil) står alle fire karakterene i én rad, og scenen er mindre, så alt får plass uten å
  skrolle mye.

**I spillet:**
- Skinnen brukes på figuren, på portrettet ved energibaren, på slutt-skjermen og på topplisten. Topplisten lagrer
  skinnen (ny kolonne `skin`, lagt til automatisk i eksisterende databaser; ugyldig verdi blir Standard).
- Matrix-animasjonen viser ikke spillerfiguren selv. Figuren bak tegnes av spillet, med skinnen.
- **Gangsyklus:** alle 16 gangsyklusene lages når spillet starter. Det er 16 små lerreter på 576 × 32 piksler.
  Alle 16 figurene har det samme beinområdet (rad 27–30). Alt tilbehør, som hatter, ugla og lyssverdet, sitter over
  beina og følger med i hoppet. Det er kontrollert piksel for piksel i alle gangbildene.
- **Skins er bare utseende.** Startvåpen, bonus, treffboks og fart hører til karakteren. Simulatoren sjekker at en
  annen skin gir nøyaktig samme runde.
- Bildene av personene er bare brukt som forelegg. De ligger ikke i prosjektet og publiseres ikke.

## Våpen, passive og kombinasjoner

Det finnes 13 IT-løsninger (maks 4 samtidig), spesialkombinasjonen The Matrix og 28 passive (maks 8 samtidig).
**Våpnene har nivå 1–9** (nivåtaket er tilbake i endringsprompt 6): et nytt våpen er på nivå 1, og
hvert kort ved nivåopp gir én bestemt oppgradering på ett våpen og ett nivå – mer hjelp, kortere intervall, én mus
eller tonerkassett til, lengre rekkevidde. Et våpen på nivå 9 tilbys aldri som vanlig oppgradering igjen. Passive
har nivå 1–5. Begge takene står ett sted: `CONFIG.limits` (`weaponLevel: 9`, `passiveLevel: 5`). I debug-modus
varsler en automatisk sjekk (konsoll, banner og overlegg) hvis noe går over taket. Kortet viser tallet før
og etter («+1 mus (3 → 4)», «Kortere tid mellom aktiveringer (1,2 s → 1,08 s)»). Reglene står i `growth` på hvert
våpen i `CONFIG.weapons`: `pct` = andel av grunntallet per steg (hjelp vokser lineært, uten tak), `add` = fast
tillegg, `mul` = ganging (intervall, med gulv), og `max` = tak. **Antall** (mus, kassetter, hopp, treff) har alltid
et tak – det er taket som holder spillet raskt på en kontor-PC.

**Alle gyldige kort har lik sjanse** (endringsprompt 6, `CONFIG.upgrades.equalOdds`): kortet trekkes først, så
sjeldenheten. Effektene på et våpen er ett kort (hvilken effekt trekkes når kortet vises), så et våpen med mange
mulige effekter ikke fortrenger alt annet. En tilgjengelig kombinasjon vises alltid, og samme sett med kort tilbys
aldri to ganger på rad. Vektene fra versjon 6 (`CONFIG.upgrades.weight`) brukes bare om `equalOdds` settes til
`false`.

**Kortene har fire nivåer (sjeldenhet):** grå = vanlig (2 steg), grønn = uvanlig (4 steg), blå = sjelden (6 steg,
og det er her effektene kommer), oransje = legendarisk (10 steg, eller to effektnivåer). Stegene ble doblet i
endringsprompt 7 (var 1/2/3/5), fordi en vakt nå har omtrent 2,5 ganger færre nivåopp. Sjansene er 68/23/7/2 %, og
«Hesteskoen» ganger alt over vanlig med 1 + flaks. Nye våpen er alltid uvanlige, passive alltid vanlige.

**Effektene** (sjeldne kort, maks 3–5 nivåer per våpen, `CONFIG.upgrades.effects`): Gjennomtrengende (prosjektilet
går videre til én advokat til – Toner-kast og Teams-varsel), Sprut (35 % hjelp til naboene), Venter på IT (20 %
saktere i 2 sekunder), Saken ligger i køen (30 % av hjelpen én gang til etter et sekund), Avvist (skyver
advokaten bakover), Ekstra kaffe (+8 % kritisk sjanse for det våpenet), Purring (advokater som treffes tar 10 % mer
hjelp fra alt i 3 sekunder), Eskalering (+15 % hjelp mot partnere og bosser) og Innkalling (treff drar advokaten
3 piksler mot deg – bare våpen med rekkevidde, så de kommer inn i musering og puls). Hvilke effekter et våpen kan
få, står i `effects` på våpenet.

**Flere regler per våpen (versjon 6.1):** Skru av og på kan få større dytt (kombinasjonen), Passord-reset raskere
hopp, HDMI-kabelen bredere bue, Fjernstyring lengre rekkevidde, Ctrl+Alt+Del kortere pause per
advokat (Trådløse mus har egne regler fra endringsprompt 12, se under), Oppdateringsstrålen tettere takt, Teams-varsel skarpere styring og Skytsengelen kortere tid mellom papirarkene.
(Med `equalOdds: false` kommer hjelp-kort 2,5 ganger så ofte som andre regler på et våpen, og antall-kort 1,5
ganger, se `CONFIG.upgrades.weight`.)

**Nytt utvalg og Fjern kortet:** du starter med ett av hvert, og hver hjulpet boss gir ett til. «Nytt utvalg» (R)
gir tre nye kort. «✕» på et kort (eller B og tallet) fjerner det for resten av vakta, og et nytt kort tar plassen.

**Pakke fra leverandøren:** hver hjulpet boss legger igjen en pakke (6 oppgraderinger fra endringsprompt 7, var 3; Johan 5), og en hjulpet
partner gjør det i 2,5 % av tilfellene (1 oppgradering). Pakkene inneholder bare våpenoppgraderinger, minst
uvanlige, og trekkes fra sin egen tilfeldighetsstrøm. Partnerne legger dessuten igjen 1–5 ticket-lapper.

**Alle våpen sikter på nærmeste advokat** (puls og mus er områdevåpen og trenger ikke sikte). Toner-kast, HDMI-kabelen,
Oppdateringsstrålen og Fjernstyring gikk tidligere etter gangretningen eller tilfeldige advokater.

**Kombinasjon (nivå 10):** når et våpen er på nivå 9 og du har den tilhørende passive (uansett nivå), tilbys
kombinasjonen som et fremhevet kort ved neste nivåopp, merket «Nivå 10». Kortet og HUD-ikonet viser 10. Etter
kombinasjonen tar våpenet ikke flere kort. Effektene beholdes. Har du ikke passiven, blir våpenet stående på nivå 9
til du får den. **Ingen kombinasjon (og ikke The Matrix) tilbys før 7:00** (endringsprompt 7,
`upgrades.combinationEarliest`). Er kravene oppfylt før det, kommer kombinasjonen ved første nivåopp etter 7:00. **Hvert våpen har nøyaktig én kombinasjon** (den komplette tabellen står i README.md). Disse er nye
eller endret i versjon 3–7.2:

| Våpen | + Passiv | = Kombinasjon |
| --- | --- | --- |
| Passord-reset (kjede: hopper fra advokat til advokat) | Raskere SSD | Tofaktor (to kjeder i hver sin retning) |
| Ctrl+Z (bumerang mot nærmeste advokat) | Hurtigtaster | Ctrl+Alt+Del |
| Oppdateringsstrålen (stråle i gangretningen) | Shopkeeperen | Tvungen oppdatering |
| Teams-varsel (målsøkende varsler mot hver sin advokat) | Dobbel skjerm | Allmøte på Teams (hvert varsel deler seg i to) |
| Støydempende headset (skjold som blokkerer ett treff) | Ergonomisk stol | Hjemmekontor |
| Skytsengelen (kaster mini-printere) | Større boks | Himmelsk serviceavtale |
| Ping-pong (ball som spretter mot skjermkantene) | Joggesko | Ping of Death (ballen deler seg ved hvert sprett) |
| Livvakten (brannmur mellom deg og flokken) | Brannmur | **Neste generasjons brannmur** (tre lengre brannmurer i en trekant rundt deg, blå flammer) – ny i 7.2 |

Tallene står i CONFIG.weapons. «Dobbel skjerm» bruker en egen tilfeldighetsstrøm, så samme valg gir samme runde
for alle. Skytsengelen har et fast tak på antall mini-printere samtidig (maks 12), likt for alle.

### Trådløse mus (endringsprompt 12)

Musene går i en **fast bane 30 piksler fra spilleren** (`track`). Ingen kort flytter den. Før kunne banen bli større,
og da ble hullet mellom spilleren og banen så stort at advokatene gikk rett gjennom.

**Unntak (endringsprompt 13): Ekstra RAM** skalerer begge ringene (også den indre og Musematta) med samme faktor som
den gir til rekkevidde, og gjør musene litt større (opp til `maxSize`). Det er +10 % per nivå: med RAM nivå 2 går den ytre
ringen 36 piksler ut og den indre 20, så forholdet mellom ringene er det samme. Alle andre oppgraderinger holder banen fast.

Kortene for Trådløse mus kan nå bare være:
- **antall mus** (maks 12 per ring);
- **rotasjonsfart**;
- **hjelp**;
- **musestørrelse**: større treffområde per mus (maks 12 px fra kort, og aldri over 13 px med Ekstra RAM, `maxSize`).
  En mus som er større enn utgangspunktet, viser treffområdet som en svak sirkel.

Hvor mye hvert kort gir, følger sjeldenheten akkurat som for de andre våpnene. Avstand og «pause per advokat» kan ikke
lenger trekkes.

**Indre ring:** når Trådløse mus når nivå 5, får våpenet en ekstra ring med mus 17 piksler fra spilleren
(`innerTrack`) som går motsatt vei. Den kommer i tillegg til kortet du velger på det nivået (kortet sier
«På kjøpet: …») og er lik uansett sjeldenhet. Antall, fart, hjelp og størrelse gjelder for begge ringene. En advokat
kan få hjelp av musene høyst hvert 0,4. sekund (`hitPause`), uansett hvilken ring som treffer.

**Musematta** (nivå 9 + Nye batterier) har alltid begge ringene (i fast avstand, bortsett fra Ekstra RAM), 8 mus i hver, større mus og høy fart,
så musene danner nesten en sammenhengende vegg. Tallene står i `CONFIG.weapons.mouse`.

### Skytsengelens mini-printere (endringsprompt 4)

Mini-printerne fungerer som molotov i survivors-spill: Skytsengelen kaster dem i en bue mot nærmeste advokat, de
lander der advokaten stod, og står helt stille. Derfra skyter de et papirark mot nærmeste advokat innenfor
rekkevidden (60 piksler) hvert 0,3. sekund, og etter ca. 4 sekunder forsvinner de i en liten papirsky. Landingen har
et lite hopp og en støvsky, arkene mates ut mens de skyter, og en svak sirkel på gulvet viser rekkevidden.
Himmelsk serviceavtale avslutter fortsatt med papirkonfetti. Oppgraderingene følger reglene fra versjon 6: `life`
(lenger levetid), `range` (+15 % rekkevidde per steg) og `burst` (kortere tid mellom arkene). Hjelpen er justert så
våpenet er like sterkt som før målt med `tools/measure-weapons.js`.

### Ping-pong (endringsprompt 4)

Det eneste våpenet som spretter mot kantene av skjermbildet (og ytterveggene) og blir sterkere for hvert sprett.
Ballen slenges ut i en tilfeldig skrå retning fra sin egen strøm i «Dagens vakt», går gjennom advokatene og hjelper
alle den treffer (samme ball kan treffe samme advokat maks hvert 0,5. sekund). Hvert sprett gjør ballen 6 % raskere
og gir +10 % hjelp, opp til et tak (+60 % fra start). Annethvert sprett vises en liten «PING» eller «PONG» (og en
«pok» når lyden er på), men bare når det er få baller. Ballen forsvinner etter et fast antall sprett.
Oppgraderingene følger tabellen i endringsprompten som vekstregler: +hjelp, +2 sprett, +1 ball (maks 4), raskere
baller og høyere tak på hjelpeøkningen. **Ping of Death** (+ Joggesko): hver gang en ball spretter, deler den seg i
to (maks 12 baller), og ballene etterlater et kort glødende spor. Tallene står i `CONFIG.weapons.pingpong`.

### Livvakten (endringsprompt 4)

En stor, rolig livvakt går ved siden av spilleren: lys hud, fullt, kort og velstelt skjegg, litt tynt hår på toppen,
blå genser med kort glidelås i halsen, solbriller og ørepropp med spiralledning (nytt utseende i endringsprompt 5;
i The Matrix har han svart frakk over genseren). Med jevne
mellomrom stiller han seg opp og lager en **brannmur**: en rett linje av animerte flammer 30 piksler fra spilleren,
på tvers av retningen der flest advokater er (de tetteste flokkene telles i åtte sektorer). Brannmuren står i ca.
3 sekunder. Advokater i den får hjelp hvert kvarte sekund og går 30 % saktere. Den blokkerer ingenting og skader
aldri spilleren. Små hengelåser, enere og nuller stiger opp fra gløden. Oppgraderingene: +hjelp, lengre brannmur,
kortere tid mellom, står lenger, sterkere sinking og flere brannmurer samtidig (maks 3, mot de tetteste flokkene).
Kombinasjonen **Neste generasjons brannmur** (nivå 9 + passiven Brannmur, endringsprompt 6) legger tre lengre
brannmurer i en trekant rundt deg (én side mot den tetteste flokken). De står lenger, bremser mer og brenner i
blå-hvite flammer. The Matrix godtar Livvakten på nivå 9 eller som denne kombinasjonen. Tallene står i
`CONFIG.weapons.bodyguard`.

### Shopkeeperen (tidligere Sertifisering)

Samme effekt som før (+8 % erfaring fra ticket-lapper per nivå, maks nivå 5; fra endringsprompt 7 lagt sammen med
Julians bonus under taket på +50 %), men nytt navn og nytt ikon: en
anonym figur i svart hettegenser med en stor hvit «A». Hetta dekker mesteparten av ansiktet, så bare nedre del av
ansiktet og det brune skjegget synes (aldri øynene), og litt brunt hår stikker fram under kanten (endringsprompt 5).
I The Matrix har han svart frakk og svarte solbriller rett under kanten av hetta. Når du har ham, står han som en
liten figur ved siden av deg og følger etter (bare pynt). Tvungen oppdatering krever nå Oppdateringsstrålen +
Shopkeeperen.

### The Matrix (spesialkombinasjon)

Når du har **Skytsengelen på nivå 9 (eller Himmelsk serviceavtale), Livvakten på nivå 9 (eller Neste generasjons
brannmur) og Shopkeeperen**, tilbys The Matrix som et eget «nivå 10»-kort med grønn kode-ramme ved neste nivåopp,
også om en vanlig kombinasjon tilbys samtidig. The Matrix tar ikke flere kort. Velger du det:

- Skytsengelen og Livvakten slås sammen til ett våpen, så én våpenplass blir ledig. Shopkeeperen beholdes.
- En kort animasjon (ca. 2,5 sekunder) spilles mens spillet står på pause: skjermen blir mørk og grønne tegn regner
  ned, de tre dukker opp og tar på seg solbriller én etter én, og «THE MATRIX» skrives ut bokstav for bokstav.
  Klikk eller en tast hopper over. Med reduserte blinkeffekter er regnet roligere og uten flimring.
- Engelen kaster grønne mini-printere og livvakten lager grønne brannmurer, sterkere enn før. Alle tre står rundt
  deg i svarte frakker og solbriller.
- **Kode-regn:** hvert 9. sekund faller grønne tegn over skjermen i 4 sekunder og hjelper alle advokater på
  skjermen litt (endringsprompt 12, var hvert 12. sekund i 3 sekunder). Samtidig er det **bullet time**: alle advokater, bosser og fiendeprosjektiler går 50 % saktere, mens
  du beveger deg som normalt. Bossenes nedtelling går som vanlig.
- **Sterkere fra endringsprompt 12**, som belønning for den vanskeligste kombinasjonen: mini-printerne og
  brannmurene gir ca. 35 % mer hjelp (54 og 15 per treff), engelen kaster én mini-printer mer per kast (4, maks 8
  samtidig), og livvakten har én brannmur mer samtidig (3, tak 4). Kode-regnet hjelper litt mer (24 per takt).
  Bullet time er fortsatt 50 %: spilleren blir ikke usårbar.
- The Matrix vises på oppslagstavla med egen grønn ramme når den er låst opp, og på slutt-skjermen.

Navnet «The Matrix» og den grønne kode-regn-stilen er brukt, men ikke filmens logo, skrifttype, figurer eller
bilder: tegnene er spillets egen pikselfont. Tallene står i `CONFIG.weapons.matrix`.

### Nivå 9 og kombinasjon som nivå 10

Fra endringsprompt 6 har alle våpen maks nivå 9 og alle passive maks nivå 5, også de som kom i versjon 5–6.1.
Unntak fra endringsprompt 12: en passiv kan ha et lavere eget tak (maxLevel) når effekten slutter å stable før nivå 5.
I dag gjelder det bare Sikkerhetskopi (maks nivå 3).
Kombinasjonen er nivå 10. Hvorfor taket var borte i 6–7.1, står i ENDRINGSLOGG.md.

### Helsekjeks

Vanlige advokater (ikke bosser, Anonymous' venninner, partnere eller hastesaker) legger av og til igjen en liten kjeks
med sjokoladebiter når de blir glade: ca. 1 av 100, fra drop-strømmen i «Dagens vakt». Den gir 5 energi (ingen
sukkerkick), ligger i 10 sekunder og blinker de siste 3, plukkes opp med samme radius som ticket-lappene, har en
svak, varm glød og vises ikke på minikartet. Maks 6 samtidig. Tallene står i `CONFIG.cookie`. Energidrikken på
kartet er uendret og fortsatt den viktigste kilden til energi.

### Gjenstandene (versjon 6.1)

| Passiv | Per nivå (maks 5, Sikkerhetskopi maks 3) |
| --- | --- |
| Sikkerhetskopi | Overlever ett dødelig treff per vakt per nivå, får halv energi tilbake og 2 sekunder usårbarhet. **Maks nivå 3** (endringsprompt 12): nivå 4 og 5 ga ingenting, så den tilbys ikke etter nivå 3, og kortet og statistikken viser «3 av 3» |
| Takknemlige advokater | +0,04 energi for hver advokat du hjelper |
| Post-it-blokk | Lappene gir full erfaring og full poengverdi i 2 sekunder lenger (endringsprompt 5–6, var: ligger 2 sekunder lenger) |
| Bonusordning | +10 % poeng fra lapper, hastesaker og bosser |
| Termos | Energidrikken gir +10 energi, og sukkerkicket varer 2 sekunder lenger |
| Vaktmester | −15 % treghet fra papirbunker, blekk og ventemusikk (maks 75 %) |

Tallene står i `CONFIG.itemPassives`. Alle 28 passive har nå eget ikon (de seks fra versjon 5 manglet ikon).

### Klassepassive (versjon 6)

Hvert våpen har en klasse (`tag`): prosjektil (Toner-kast, Ctrl+Z, Teams-varsel, Ping-pong), kjede (Passord-reset,
Fjernstyring), område (Skru av og på, Trådløse mus, HDMI-kabelen, Oppdateringsstrålen) og hjelper (Skytsengelen,
Livvakten, The Matrix, Støydempende headset). Fire passive gir +15 % hjelp per nivå for én klasse: Kastekurs, Nettverkssertifisering,
Åpent landskap og Sommervikar. Tallene står i `CONFIG.tagPassives`.

### De seks nye passive (versjon 5)

| Passiv | Per nivå (maks 5, Sikkerhetskopi maks 3) |
| --- | --- |
| Kaffemaskin | +5 % kritisk sjanse. Et kritisk treff gir 1,5 × hjelp (gult tall) |
| Mekanisk tastatur | +25 % hjelp fra kritiske treff |
| Overtid | +15 % hjelp på alle våpen, men −4 % bevegelseshastighet |
| Hev-senk-pult | +0,35 energi per sekund |
| Brannmur | +6 % sjanse for å unngå et treff helt (maks 30 %), «Unngikk!» vises |
| Hesteskoen (erstatter Kontorlotteriet) | +25 % flaks (sjeldnere kort oftere) og +12 % sjanse for et fjerde kort |

Kritiske treff og unnvikelse bruker egne tilfeldighetsstrømmer («Dagens vakt»), så de er like for alle.
**Kortene ved nivåopp** vektes (`CONFIG.upgrades.weight`): oppgraderinger til våpen du har, kommer oftest, så
passive du har, så nye våpen og nye passive. Mens du har færre enn to våpen, kommer nye våpen 2,5 ganger så ofte.

### Dine tall ved nivåopp

Under kortene står alle tallene som passive og karakter påvirker: hjelp (og hjelp per klasse), kritisk sjanse og
kritisk hjelp, tid mellom aktiveringer, område, prosjektilfart, varighet, ekstra prosjektiler, dobbel aktivering,
maks energi, regenerering, skadereduksjon, unnvikelse, bevegelse, plukkradius, erfaring, flaks, sjansen for et
fjerde kort og hvor mange nye utvalg og fjerninger du har igjen. Så kommer **hvert våpen** med alle tallene sine
(hjelp per treff med alle bonuser, intervall, antall, rekkevidde …), antall oppgraderinger, hvor langt det er til
kombinasjonen, og effektene det har. På små skjermer (under 640 piksler høye) skjules arket.

### Frustrasjonsbar og trefftall

- Hver advokat får en liten rød bar over hodet når den er skadet og nylig ble hjulpet (1,5 sekunder). Bossene har sin
  egen bar som før.
- Hvert treff viser et tall som stiger og blekner, med et lite ikon av våpenet som ga hjelpen. Tallet er hele
  treffet, også det som var mer enn advokaten trengte. Kritiske treff er gule.
  Treff på samme advokat innen et kvart sekund slås sammen til ett voksende tall, og det er maks 120 tall samtidig.
- Alt dette er ren grafikk og påvirker aldri spillet. Automatisk kvalitet skrur av ikonene først (middels), og
  tall og barer helt (lav). Partnerne beholder baren uansett. Se «Ytelse og automatisk kvalitet».

## Partnere (eliter)

Fra minutt 5 kan en vanlig advokat komme inn som **partner**: gullkrone, bred frustrasjonsbar som alltid vises,
6 × frustrasjon, 1,6 × skade, litt tregere og 12 × poeng på lappen. Sjansen starter på 1 % per advokat og øker
med 0,6 prosentpoeng per minutt (maks 8 %), og det er maks 4 partnere samtidig. Hver har én egenskap (navnet står
over baren):

| Egenskap | Hva den gjør |
| --- | --- |
| Partner-aura | Andre advokater innen 70 piksler tar bare halv hjelp. En gul ring viser rekkevidden |
| Delegerer | Når partneren er hjulpet, kommer tre juniorfullmektiger ut av den |
| Har hastverk | Hvert 4. sekund: «!» i et halvt sekund, så et spurt mot der du står |

Tallene står i `CONFIG.elites`. Knappen «Partner» i debug-panelet setter ut én.

**«Haster!»-avsenderen** (fra 2:30) holder seg 150–200 piksler unna og sender e-poster mot der spilleren
står. Laptopen lyser og et «!» vises 0,5 sekunder før hvert skudd (4,5 sekunder mellom e-postene ved start).
Maks 5 % av advokatene og maks 8 samtidig (endringsprompt 7, var 15 % og 30), og maks 60 fiendeprosjektiler på
kartet (e-poster og alle bossangrep til sammen).
Tallene står i CONFIG.sender og CONFIG.enemyShots.

## Elite-advokater: kollegene (endringsprompt 13)

Fra 2:30 dukker det opp **elite-advokater** laget etter ekte kolleger: en egen pikselfigur (32 × 40, like stor som
seniorpartneren) med gangsyklus i fire bilder, et glad bilde med smil og tommel opp, en tynn gullkant og en liten
navnelapp med fornavnet over frustrasjonsbaren. Figurene er tegnet i kode (`COLLEAGUE_LOOKS` i `js/figures.js`).
Hver har egen frisyre, hårfarge, klær, høyde og kroppsform etter bildet, så de skal kunne skilles fra hverandre i
spillet også uten navnelappen.
**Bildene av kollegene brukes bare som forelegg og ligger ikke i prosjektet eller den publiserte versjonen.**

- **Styrke:** 4 × frustrasjon og 4 × poeng av grunntypen (fart og skade som grunntypen). Når en elite er hjulpet,
  slipper den en **gull-lapp** med 4 × erfaring.
- **Når:** fra 2:30, omtrent én hvert 40.–60. sekund, maks 3 samtidig (en Martin-trio teller som én), aldri mens en
  boss er ute. Hvem som kommer, trekkes fra rundens seed (strømmen `kolleger`), så samme seed gir samme kolleger.
- **Snakkebobler:** maks én elite-boble på skjermen om gangen, med gruppens egne replikker.

| Gruppe | Hvem | Bygger på | Særpreg |
| --- | --- | --- | --- |
| QA | Torill, Stian, Katja, Ond Johannes | «Haster!»-avsender | Skyter **bugs** i stedet for e-poster. «Fant en bug!», «Kan ikke reprodusere» |
| The Martins | tre Martiner | juniorfullmektig | Kommer alltid tre på rad. 2 × frustrasjon hver. Hjelper du alle tre innen 10 sekunder fra den første: **«MARTIN-KOMBO!»** og 1 500 ekstra poeng. «Har du snakket med Martin?» |
| Infrastruktur | Daniel, Tom Stian | seniorpartner | Litt større figur, 5 × frustrasjon, 20 % tregere. «Har du prøvd å restarte serveren?», «Det er planlagt nedetid» |
| Front enders | Nils | juniorfullmektig | 25 % raskere. «Det ser riktig ut på min skjerm» |
| Ingen gruppe | Anders, Bjørn Olof, Nathalie, Mona | junior, senior eller printer (tilfeldig fra seed) | Grunntypens replikker |

- **Ond Johannes** er laget av Johannes sin spillfigur: mørkere klær, røde øyne, lurt glis, mørk aura i stedet for
  gullkanten og røde ugleøyne. Han kommer halvparten så ofte som de andre. Navnelapp «Ond Johannes».
- **Martin Kvam** har lys hud, blå øyne og brunt hår (bildet er i gråtoner).
- **Balanse:** bot-testen (120 runder per gruppe) gir median varighet 14,1 min for god spiller og 14,4 for eksperten
  med eliter, mot 14,2 og 14,3 uten. Det er innenfor støyen, så spillet ble ikke merkbart vanskeligere. Sammenlign
  selv med `node tools/bot-test.js 120` og `node tools/bot-test.js 120 --utenelite`.
- **Se dem:** `?debug=karakterer` viser alle 14 (stående, gående og glad). I `?debug` setter knappene «Elite: …» ut
  en bestemt kollega (én knapp for hele Martin-trioen).

Alle tall, grupper, navn og replikker står i `CONFIG.colleagues`. Logikken står i `js/colleagues.js`.

## Statistikk (endringsprompt 13)

Knappen **«Statistikk»** på startskjermen åpner en enkel side med to faner, **«I dag»** og **«Totalt»**:

- en overskrift med antall runder og antall advokater hjulpet;
- mest spilte karakterer (antall, andel og snittid, med en liten figur);
- topp 10 hjelpemidler og topp 10 passive, etter andel av rundene der de var i bygget ved slutt;
- topp 5 kombinasjoner;
- mest populære skin per karakter.

Hver ferdige runde sendes **anonymt** til serveren når slutt-skjermen vises, også uten navn: karakter og skin,
hjelpemidler og passive med nivå ved slutt, kombinasjoner, tid, poeng og antall hjulpne. Ikke navn, ikke seed, ikke
IP-adresse. Siden viser aldri hvem som spilte hva. **Runder i debug-modus (også stresstesten, bot-testen og
avspilling av en seed) sendes aldri.** Runder under 20 sekunder telles ikke.

Alt telles på serveren (samme server og database som topplisten, tabellen `runs`) og mellomlagres i 20 sekunder.
Svarer ikke serveren, viser siden en vennlig melding, og spillet virker som før. Tallene og tekstene står i
`CONFIG.statistics`.

## Småting som gjør vakta bedre (versjon 6.1)

- **Nivåkø:** når flere nivåer kommer på én gang (pakke, gratis lunsj), står det «(2 nivåer til etter dette)» i
  overskriften, så du vet at flere kort kommer. Fra endringsprompt 7 gir erfaringen aldri mer enn ett nivå om gangen:
  resten lagres og gir neste nivå først når du har valgt kort, og hvert nivåopp gir nøyaktig ett kort.
- **Boss-varsel:** 10 sekunder før hver boss kommer et banner («Nørdic-konsulenten kommer om 10 sekunder»), så
  du kan plassere deg (`bosses.warnBefore`).
- **Lappemagnet:** ved nivåopp og når en pakke åpnes, flyr alle lapper innen 140 piksler til deg, så pausen aldri
  koster lapper (`levelMagnet`).
- **Bygget ditt** står som brikker på slutt-skjermen, og pausemenyen viser hele «Dine tall».
- **Innstillinger** for trefftall og frustrasjonsbarer (av/på).

## Ticket-lappene, saksbunker og Sky-synk (endringsprompt 5)

- **Lappene forsvinner aldri.** En ny lapp gir **full erfaring**. En utgått lapp (gulnet) gir **70 % erfaring** – et
  fast trinn, ikke gradvis (endringsprompt 6, `tickets.staleXp`). Saksbunker består bare av utgåtte lapper og gir
  70 %. Erfaringen regnes ut fra lappens tilstand når den når deg, også med Sky-synk.
- **Poengene «går ut på dato»:** full verdi de første 10 sekundene, deretter jevnt ned til 25 % ved 30 sekunder, og
  der blir den liggende. Poengene regnes ut i det lappen når deg (med multiplikatoren akkurat da).
- **Utseende:** nye lapper er knallgule. Lapper som har passert den nye perioden, er gulnet papir med et eselsøre.
  Ingen lapper blinker lenger.
- **Saksbunker:** gamle lapper som ligger nær hverandre (i samme rute på 40 × 40 piksler), slås sammen til én
  saksbunke med samlet erfaring og samlet gjenværende poengverdi. Bunken er en stabel med lapper i tre størrelser
  (fra 2, 6 og 15 lapper). Sammenslåingen kjører to ganger i sekundet, ikke hver frame, og er lik for alle.
- **Tak:** maks 250 lapper og bunker på kartet. Når taket er nådd, legges nye lapper inn i nærmeste bunke (innen 160
  piksler), ellers i nærmeste lapp.
- **Post-it-blokk** forlenger perioden med full erfaring og full poengverdi med 2 sekunder per nivå. Hele forfallet flyttes: med 16
  sekunder full verdi er lappen nede på 25 % ved 36 sekunder. Gulning og sammenslåing starter også først etter den
  lengre perioden, og lapper som allerede ligger ute, får den nye perioden med en gang.
- **Sky-synk:** en sjelden pickup formet som en liten sky med en synk-pil. Første gang ved 4:00, deretter hvert 90.
  sekund, maks én om gangen, et godt stykke unna deg (minst 900 piksler), på faste steder fra sin egen strøm i
  «Dagens vakt». Den vises på minikartet som en hvit sky, og en grønn pil i skjermkanten viser veien. Plukker du den
  opp, flyr alle lapper og bunker på hele kartet til deg i løpet av 1,5 sekunder.

Tallene står i `CONFIG.tickets` og `CONFIG.cloudSync`. Lappemagneten ved nivåopp (140 piksler) er uendret.

## Erfaring og nivåer (endringsprompt 7)

Nivåopp går mye saktere enn før. Målet er at en god spiller får første kombinasjon rundt 9–11 minutter, og at det
ikke går an å få alt i løpet av en runde.

- **Kurven:** erfaring til neste nivå = 50 + 20 × nivå + 19 × nivå² (`CONFIG.level`, var 15 + 6 × nivå + 3 × nivå²).
  Nivå 1 → 2 koster 89, nivå 9 → 10 koster 1 769 og nivå 20 → 21 koster 8 050.
- **Ett nivå om gangen:** erfaring utover det neste nivået koster, lagres og gir neste nivå først når du har valgt
  kort. Hvert nivåopp gir nøyaktig ett kort.
- **Erfaringsbonuser legges sammen** (Shopkeeperen +8 % per nivå og Julian +6 % blir én sum), med et samlet tak på
  +50 % (`level.xpBonusCap`).
- **Punkt-hendelsene gir fortsatt +1 nivå.** Det gratisnivået flytter deg videre på kurven som et vanlig nivå, og det
  er regnet med i målene under.
- **Sikkerhetsnett:** ingen kombinasjon før 7:00 (`upgrades.combinationEarliest`).

Hvert kort gir dobbelt så mange steg som før, og bosspakkene har 6 oppgraderinger. Fordi spilleren har færre kort,
kommer det også færre advokater:

| Hva | Nå | Før |
| --- | --- | --- |
| Innrykk (`spawn.rate`) | halvert | – |
| Bølger og lunsjrush | 60 % | – |
| «Haster!»-avsendere | maks 8 | maks 30 |
| Frustrasjon, vanlige advokater (`scaling.frustrationScale`) | 0,8 | – |
| Frustrasjon, bosser (`bosses.frustrationScale`) | 0,7 | – |

Spillernivå for en god spiller (bot-testen, 120 runder). Prompten ba om tabellen i midtkolonnen og åpnet for å
justere den hvis kombinasjonene og rundelengden krevde det. Nivåene ligger omtrent ett nivå over, fordi
kombinasjonene ellers kom først etter 11,5–12,5 minutter:

| Tid | Mål i prompten | Målt (god spiller) |
| --- | --- | --- |
| 1:00 | 2–3 | 2,4 |
| 3:00 | 5–6 | 6,9 |
| 5:00 | 8–9 | 10,3 |
| 8:00 | 12–14 | 14,7 |
| 10:00 | 15–17 | 17,6 |
| 14:00–15:00 | 21–24 | 23,4–25 |

**Hvor erfaringen kommer fra:** debug-overlegget viser det for runden du spiller. Erfaring per kilde:
- ferske lapper;
- gamle lapper;
- saksbunker;
- Sky-synk;
- partnerlapper;
- Gratis lunsj;
- erfaringsbonus;
- debug.

Nivåopp telles fra erfaring og fra punkt-hendelser. Oppgraderinger telles fra kort og fra pakker. Bot-testen
skriver det samme for alle rundene.

## Ta et punkt på kartet (endringsprompt 5–7)

Tre hendelser der spilleren må gå til et fast sted og holde et punkt:

| Hendelse | Sted | Permanent bonus | I tillegg |
| --- | --- | --- | --- |
| Snacks på Jacobs | Jacobs, en liten dagligvarebutikk (hyller med varer, kjøleskap med drikke, snacksdisk og kasse, eget treskilt «JACOBS»), nederst mellom resepsjonen og sofakroken. Sirkelen ligger foran og inn i butikken | +15 maks energi, og fyller 30 energi med en gang | +1 nivå |
| Spille pingpong | Pingpongbordet i det sosiale hjørnet rett under kantina | +8 % hjelp på alle våpen | +1 nivå |
| Møterommet | Det venstre møterommet med glassvegger (øverst til høyre) | +7 % bevegelseshastighet | +1 nivå |

- **Når:** første rundt 1:30, deretter ca. hvert 2. minutt (± 15 sekunder). Tidspunkt og hvilken hendelse det blir,
  trekkes fra en egen strøm i «Dagens vakt» (`punkt`). Aldri mens en boss er ute, og aldri med mindre enn 60
  sekunder til neste boss. Da venter den til bossen er ferdig. Aldri mer enn én om gangen, og hver kan skje maks 2
  ganger per vakt.
- **Varsel:** banner («Det er snacks på Jacobs!», «Noen vil spille pingpong!», «Du er innkalt til møte!») og en
  kort lyd når lyden er på. Stedet får et symbol på minikartet (en liten butikk for Jacobs, et sikte for de andre),
  og en gul pil med hendelsens ikon viser veien.
- **Frist:** 45 sekunder. En liten boks under poengsummen viser «Ta punktet 0:32» og fremdriften.
  **Fristen står stille mens du er i sirkelen (endringsprompt 13):** boksen blir grønn med et pauseikon (to streker)
  ved siden av tiden, og teller videre så snart du går ut. Fargene står i `CONFIG.capture.pausedColors`.
- **Ta punktet (endringsprompt 7):** stå i sirkelen på gulvet i 15 sekunder. Bare du teller: advokater i sirkelen
  påvirker ikke punktet.
  - **Sirkelen krymper** jevnt fra 55 til 30 piksler radius etter hvert som fremdriften går mot full. Startstørrelsen
    vises som en svak prikket ring og sluttstørrelsen som en liten gul prikket ring, så du ser hvor mye den har
    krympet.
  - Sirkelen og boksen blir gule mens du står i den.
  - **Går du ut, synker fremdriften dobbelt så fort** som den fylles (2 sekunder per sekund). Fremdriftsringen og
    streken i boksen blir oransje mens den synker.
  - **Er du ute i mer enn 4 sekunder, nullstilles den.**
- **Press mens du tar punktet:**
  - Første gang du går inn, kommer en ekstra flokk (6 + 0,8 per minutt, maks 18) fra tre retninger.
  - Hvert 4. sekund du står inne, kommer en ring av juniorer (8 + 1 per minutt, maks 22) som lukker seg rundt
    punktet, med en tydelig åpning.
  - Fra 5:00 kommer 2 «Haster!»-avsendere rundt punktet (3 fra 10:00) og sender e-poster mot deg.
- **Hvorfor 15 og ikke 12 sekunder:** prompten ba om 12 sekunder. Da tok den gode boten 72–76 % av punktene, over
  målet på halvparten til to tredeler. Mer press rundt punktet endret ikke det, fordi våpnene rydder unna. Med 15
  sekunder tar den gode boten 69 % og eksperten 75 % (120 runder).
- **Belønning:** når ringen er full, kommer bonusteksten («Snacks! +15 maks energi», «+1 nivå») og du går opp et
  nivå med en gang (uten å bruke erfaring). Bonusene legges oppå passivene og vises som ikoner med antall (×2) til
  høyre for våpnene nederst. Bommer du, forsvinner hendelsen uten annen straff.
- Slutt-skjermen viser hvor mange av hendelsene du klarte.

Alle tallene, tekstene og bonusene står i `CONFIG.capture`. Stedene står i `HOTSPOTS` i `js/map.js`, og logikken i
`js/capture.js`. Ingen av de gamle hendelsene under er endret, og de to typene påvirker ikke hverandre.

## Hendelser (versjon 6)

Vanskeligheten stiger **lineært**: frustrasjonen er 0,8 × (1 + 0,10 × (minutter − 3)) fram til overtid (12:30), der den
stiger bratt. Variasjonen fra vakt til vakt kommer fra hendelsene, som vises som banner:

| Hendelse | Når | Hva |
| --- | --- | --- |
| Lunsjrush! | 2:30, 7:30, 12:30 | En flokk juniorfullmektiger (24 + 3 per minutt) fra én kant |
| Printerkø! | 4:30, 9:30, 14:30 | En flokk printerentusiaster (8 + 1 per minutt) |
| Partnermøte! | 7:30, 13:30 | Tre partnere på én gang |
| Kaffepause | sjelden, fra minutt 2 (6 % per minutt) | Advokatene går halvparten så fort i 12 sekunder |
| Gratis lunsj! | sjelden, fra minutt 3 (5 % per minutt) | 30 ticket-lapper rundt deg |
| Serverkrasj! | sjelden, fra minutt 5 (5 % per minutt) | Alle er 35 % raskere og gjør 50 % mer skade i 15 sekunder |

De faste hendelsene venter mens en boss er ute, og det er alltid minst 25 sekunder mellom to hendelser. De sjeldne
trekkes én gang i minuttet fra sin egen strøm i «Dagens vakt», så de er like for alle samme dag, men ulike fra dag
til dag. Alt står i `CONFIG.events`.

## Bossene

Bossene kommer i fast rekkefølge, og de er obligatoriske: går nedtellingen ut før bossen er hjulpet, får
spilleren **sparken**. Da kommer jumpscaren med sjefen Thomas (se «Game over» under), og slutt-skjermen sier hvilken
boss det var. Poengene kan likevel sendes inn, og topplisten viser en liten flytteeske ved runden.

| Tid | Boss | Nedtelling | Angrep |
| --- | --- | --- | --- |
| 3:00 | Nørdic-konsulenten | 120 s | «Du er nummer 47 i køen»: små lilla Wi-Fi-ikoner i en ring (sinker), ticket som deler seg i tre, «Vi ringer deg tilbake» (kan ikke hjelpes i 3 s) |
| 6:00 | Multifunksjonsmonsteret | 120 s | CMYK-patroner som blir blekkdammer, utskriftsjobb på 400 sider, papirstopp (dobbel hjelp i 3 s) |
| 9:00 | Anonymous og venninnene | 120 s | «Klikk på lenken!» (fiskekrok som drar deg mot henne), silderegn, videresendt svindel-e-post (fra venninnene), lokkemat |
| 12:00 | Johan (siste boss) | 150 s | Spurt, kalenderinvitasjoner, «Alle på møte!», og fra halv frustrasjon også de tidligere bossenes angrep |
| 15:00, 18:00 … | Johan igjen | 150 s | Sterkere for hver gang |

- Alle angrep varsles først (en positur, lys eller et «!» i 0,65 sekunder), og Johans spurt viser en linje.
- Klokka øverst blir gul ved 30 sekunder og rød, blinkende og tikkende ved 10 (blinkingen følger innstillingen
  for reduserte blinkeffekter).
- Mens en boss er ute, kommer det færre vanlige advokater (55 %). En boss som er langt unna, jogger for å ta deg igjen.
- **Navn, replikker og alle tall** står i CONFIG.bosses i js/config.js (`intro`, `line`, `happyText`, Johans
  `title` og `phaseText` er plassholdere som kan endres fritt).
- **Utseendet** står i js/figures.js (NORDIC for konsulenten, drawPrinterBoss for printeren), js/johan.js (Johan,
  figur og portrett) og js/frida.js (Anonymous og venninnene). Johan og Anonymous er tegnet i samme stil som
  oppdragsgivers karakterbilder: 1 piksel detalj, fargede omriss og myk skyggelegging med lys fra venstre. Nørdic er
  et oppdiktet firma med egen logo (krøllparenteser rundt en N) i oransje og marineblå (endringsprompt 9, var skoggrønt og lime).

**Nørdic-konsulenten (endringsprompt 9)** har oransje genser med mørkere oransje skygger. Teksten «NØRDIC» og
logoen «{N}» er mørk marineblå, så de synes godt mot oransje. Det gjelder også portrettet, posene og glad-bildet.
Musikknotene i køangrepet er byttet med små Wi-Fi-ikoner i lilla, en prikk med to buer over. Lilla skiller seg fra
spillerens turkise og gule effekter og fra de rødtonede fiendeskuddene. Ikonene oppfører seg nøyaktig som notene
gjorde. Bare utseendet er endret, ikke tallene eller oppførselen.

**Anonymous og venninnene (boss 3):** en hjertelig bestemor (64 × 64) med grått hår i knute, briller i kjede,
strikket cardigan, håndveske og fiskestang, og to mindre venninner (32 × 40) i egne strikkeklær med mobiltelefon.
Vitsen er at hun er lurt, ikke at hun er dum. Venninnene har hver sin frustrasjon (15 % av Anonymous') og gir ekstra
poeng hvis de hjelpes hver for seg, men det er Anonymous som må hjelpes. Når hun blir glad, blir venninnene også glade,
og hun sier «Oi, var det svindel? Takk, vennen!».

| Angrep | Varsling | Hva skjer |
| --- | --- | --- |
| «Klikk på lenken!» | Anonymous svinger stanga over hodet, en stiplet linje viser retningen | Kroken kastes i en rett linje. Treff gir vanlig skade og drar deg 48 piksler mot henne |
| Silderegn | Små skygger på gulvet (én der du står) | Sild faller på skyggene etter 1 sekund |
| Videresendt svindel-e-post | Venninnene løfter mobilen og får «!» | Fiskeformede e-poster svømmer i en bølgete linje mot deg |
| Lokkemat | Ingen tydelig varsling – det er poenget | Falsk energidrikk eller falsk «Ny PC» med en liten fiskekrok. Gir litt skade og sinker i 2 sekunder |

Lokkematen kan avsløres: litt feil farge (gulere grønn boks, rosa skjerm), en synlig fiskekrok, en annen, ujevn
blink (kjapp dobbeltblink i stedet for den rolige pulsen) og et stivere hopp. Den vises aldri på minikartet, det er
maks 3 samtidig, og de forsvinner når Anonymous er hjulpet. Alt står i `CONFIG.bosses.frida`.
- **Bildet av Johan** er bare brukt som forelegg. Det ligger ikke i prosjektet og publiseres ikke.
- **Test en boss direkte:** <http://localhost:3000/?debug=boss1> til `?debug=boss4` hopper rett til boss 1–4 med
  et typisk bygg for tidspunktet (knappene «Boss 1–4» i debug-panelet gjør det samme).

## Game over: sjefen Thomas (endringsprompt 9 og 10)

Når vakta er tapt, kommer sjefen Thomas og gir deg sparken. Vakta er tapt når energien går tom eller nedtellingen
på en boss går ut. Hoppet har tempoet fra en klassisk jumpscare. Ingen figurer, lyder eller grafikk er hentet fra
andre spill. Det er ment å være morsomt, ikke skummelt.

**Hoppet (endringsprompt 10)** er 13 bilder à 60 ms, ca. 16 bilder i sekundet. Det litt hakkete tempoet er med vilje.

| Bilde | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Bilde-fil | sur | sur | sur | sur | sur | roper | roper | roper | roper | roper | roper | roper | roper |
| Høyde (av skjermhøyden) | 26 % | 32 % | 40 % | 48 % | 58 % | 67 % | 80 % | 90 % | 102 % | 118 % | 138 % | 160 % | 189 % |
| Midtpunkt (ovenfra) | 30 % | 31 % | 32 % | 33 % | 34 % | 35 % | 36 % | 37 % | 38 % | 39 % | 40 % | 41 % | 42 % |
| Rotasjon | −18° | −11° | −6° | −2° | 0° | 0° | 0° | 0° | 0° | 0° | 0° | 0° | 0° |

| Tid (ca.) | Hva skjer |
| --- | --- |
| 0 s | Bildet kuttes med en gang til helt svart. Spillet og HUD-en vises ikke |
| 0,1–0,3 s | Første bilde. Ventetiden varierer litt fra gang til gang |
| + 0,78 s | Hoppet med de 13 bildene. «Svisj» fra bilde 1 gjennom hoppet, «dunk» på bilde 13 |
| + 0,12 s | Helt svart |
| + 5 s | «DU HAR FÅTT SPARKEN» i stor, rød pikselskrift (ca. to tredeler av skjermbredden), med oppsigelsesgrunnen i mindre, hvit skrift under |
| ca. 6 s | Slutt-skjermen med statistikken (ca. 5,1 s etter siste bilde) |

Detaljer:
- **Bildene:** Thomas er alltid sentrert vannrett. Han kommer som helfigur, starter skjevt og retter seg opp, og
  zoomen ender på det ropende ansiktet, som fyller skjermen på bilde 13. Rotasjonen er med klokka på skjermen (venstre side høyest), som i
  `forhandsvisning_jumpscare.gif`.
- **Skarp skalering:** begge bildene tegnes med nærmeste nabo, også når de roteres.
- **Risting:** på bilde 10–13 flyttes bildet litt i tilfeldig retning for hvert bilde. Med reduserte blinkeffekter
  er ristingen svak (25 %), og med «Skjermristing» av er den borte. Det er ingen blink.
- **Resultatet er låst** før jumpscaren starter. Runden er ferdig og står stille, så score, tid og statistikk kan
  ikke endres. Det sjekkes også når slutt-skjermen åpnes.
- **Hoppe over:** en tast, et klikk eller et trykk etter 0,5 sekunder går til den svarte skjermen, ikke rett til
  statistikken. Teksten må stå i minst 2 sekunder før du kan trykke deg videre.
- **Ikke** når du avslutter selv fra pausemenyen, og ikke i stresstesten eller bot-testen.
- **Innstillingen «Jumpscare når du får sparken»** er på som standard. Slår du den av, går spillet rett til den
  svarte skjermen med teksten, som fortsatt står i ca. 5 sekunder.
- **Oppsigelsesgrunnen (versjon 8.0.3)** står under «DU HAR FÅTT SPARKEN» og sier hvorfor vakta er tapt. Den
  har ikke punktum til slutt. Er den for bred for skjermen, deles den på linjer som er omtrent like lange.

  | Hvorfor vakta er tapt | Tekst |
  | --- | --- |
  | Nedtellingen på Nørdic-konsulenten gikk ut | Saken til Nørdic-konsulenten ble ikke lukket innen fristen |
  | Nedtellingen på Multifunksjonsmonsteret gikk ut | Multifunksjonsmonsteret er fortsatt ute av drift |
  | Nedtellingen på Anonymous og venninnene gikk ut | Anonymous fikk ikke hjelp innen fristen |
  | Nedtellingen på Johan gikk ut | Hadde ikke et lite minutt til Johan |
  | Energien gikk tom | Gikk tom for energi midt i vakta |

  Boss-tekstene står som `firedReason` på hver boss i `CONFIG.bosses`. Teksten
  for tom energi, fargen og størrelsen står i `CONFIG.jumpscare` (`reasonEnergy`, `reasonColor`,
  `reasonSize`, `reasonWidth`, `reasonGap`). Bytter en boss navn, må `firedReason` rettes samme sted.
- **Lyd:** «svisj» og «dunk» lages i koden, uten lydfiler. De følger volum og demping og har et fast tak på
  lydstyrken (`jumpscare.soundCap`). Lyden er av som standard, og jumpscaren virker like godt uten.
- **Bildene** er oppdragsgivers egne og ligger i `assets/thomas/`:
  - `jumpscare_thomas_sur.png` og `jumpscare_thomas_roper.png` (128 × 124, helfigur med armene ut) brukes i hoppet;
  - `figur_thomas.png` og `portrett_thomas.png` vises i forhåndsvisningen.

  Alle lastes ved oppstart, så det blir ikke noe hakk. Bildet fra endringsprompt 9 (`jumpscare_thomas.png`) er
  fjernet. `forhandsvisning_jumpscare.gif` er bare fasit og ligger ikke i prosjektet.
- **Test:** <http://localhost:3000/?debug=jumpscare> spiller hoppet med en gang, med oppsigelsesgrunnen for tom
  energi. Thomas vises også i `?debug=karakterer`.
- **Tallene:** alle tider, størrelser og tabellen over står i `CONFIG.jumpscare`.

## Introvideoen «Slik spiller du» (endringsprompt 11)

En introvideo på 90 sekunder viser de ansatte hva spillet handler om før de spiller. Den er laget som en trailer, med
raske klipp av ekte gameplay, korte tekster og egen chiptune-musikk. All tekst står på skjermen, så den gir mening
uten lyd.

**I spillet**
- Startskjermen har knappen **«Slik spiller du»**. Den spiller videoen over hele vinduet.
- Første gang noen åpner spillet, spør det: «Se introvideo» eller «Hopp over». Svaret huskes i nettleseren, så det
  spørres bare én gang. I debug-modus spørres det aldri.
- Videoen kan alltid hoppes over: knappen «Hopp over», Esc, eller et klikk eller trykk på videoen. Når den er
  ferdig, kommer du tilbake til startskjermen.
- Lyden følger innstillingene i spillet. Den er av som standard, og knappen «Lyd av / Lyd på» i hjørnet slår den på.
- Videofilen lastes først når den vises, så spillet starter like raskt som før. Serveren sender mappen `video/`
  (også i deler, så man kan hoppe i videoen).

**Filene i `video/`**

| Fil | Hva |
| --- | --- |
| `intro.webm` | Videoen som spilles i spillet (VP9 og Opus, 1920 × 1080, 30 bilder i sekundet, ca. 22 MB) |
| `intro.mp4` | Samme video for intranettet (H.264 og AAC, ca. 19 MB) |
| `intro_tekst.srt` | Undertekstfil med alle tekstene og tidene |
| `intro_miniatyr.png` | Stillbilde på 1920 × 1080 med tittelen over et kaotisk øyeblikk, til intranettet |

**Slik lager du videoen på nytt**

Rediger `tools/trailer/manus.js` og kjør én kommando. Den tar ca. 3 minutter og trenger bare Chrome eller Edge
(ikke ffmpeg eller andre programmer):

```
npm run trailer
```

Uten Node.js på Windows: `powershell -File tools/node.ps1 tools/trailer/make-trailer.js`.

- **Manuset** (`manus.js`) har rekkefølgen, tekstene og klippene i én fil. Musikken går i 138 BPM, og alle klipp
  starter på et taktslag.
  - Hver tekst står minst 1,5 sekunder pluss 0,3 sekunder per ord.
  - Ingen klipp er over 6 sekunder.
  - Skriptet stopper med en melding hvis en regel brytes.
- **Opptaket** foregår i spillets filmmodus (`?debug=film`). Testspilleren går, og spillet tas opp bilde for bilde i
  1920 × 1080 med skarpe piksler.
- **Effektene:** compositoren legger på tekstene, piksel-overgangene, ristingen og sakte film. Det er ingen blink.
- **Lyden:** spillets egne lyder (lapper, nivåopp, «svisj» og «dunk») mikses under musikken der de skjedde.
- **Musikken** er laget i kode (`tools/trailer/music.js`) og hentet ingen steder fra.
- `--stills` lagrer i tillegg ett ferdig bilde fra hvert klipp, så du kan sjekke videoen uten å spille den av.

**Filmmodus** (`?debug=film`) er bare for opptak og finnes bare i debug-modus:
- HUD av og på, kamerazoom (1×, 1,5× eller 2×) som følger spilleren mykt med skarpe piksler, og udødelighet.
- Testspilleren styrer med «regi»: gå til energidrikken, gå i ring rundt flokken, gå til punktet, stå stille.
- Fast dag og rundeseed (`CONFIG.film`), så et klipp kan tas opp på nytt likt.
- Oppsett av karakter, skin, tidspunkt, bygg, boss og hendelser for hvert klipp.
- Topplisten viser oppdiktede navn (`CONFIG.film.leaderboard`). Ingen ekte navn eller resultater, og ingenting sendes
  til serveren.

Filmmodus endrer ikke reglene i spillet, og runder i filmmodus sendes aldri inn.

## Slik justerer du balansen

Alle tall ligger i **`js/config.js`**, med en kommentar på hvert felt. Endre et tall, lagre og last
siden på nytt. De viktigste:

| Vil du … | Endre |
| --- | --- |
| gjøre starten lettere/vanskeligere | `spawn.rate` (de første punktene), `scaling.startAfterMin` |
| gjøre midtspillet lettere/vanskeligere | `scaling.frustrationPerMin` (lineær, +10 prosentpoeng per minutt), `scaling.frustrationScale`, `spawn.rate` |
| gjøre bossene lettere/vanskeligere | `bosses.frustrationScale` (alle), eller hver boss sin `frustration` |
| flytte «veggen» for de beste (nå ca. 15–17 min) | `scaling.overtimeFromMin` (12,5), `overtimeGrowthPerMin`, `overtimeSpeedPerMin` |
| endre hendelsene (lunsjrush, partnermøte, kaffepause …) | `events` (når, hvor ofte, sjanse, størrelse) |
| endre kortnivåene, effektene, nytt utvalg og pakkene | `upgrades`, `package`, `eliteDrops` |
| gi raskere/tregere nivåopp | `level` (`base`, `perLevel`, `square`), taket på erfaringsbonus `level.xpBonusCap` |
| flytte tidligste kombinasjon | `upgrades.combinationEarliest` (sekunder, nå 420 = 7:00) |
| endre lappenes poengforfall, bunkene og taket | `tickets` (`freshTime`, `decayTime`, `minValue`, `max`, `mergeCell`) |
| endre Sky-synk | `cloudSync` (first, interval, pullTime, minDistance) |
| endre hendelsene med punkt på kartet | `capture` (når, frist, sirkel, holdetid, ekstraflokk, bonuser) |
| endre et våpen | `weapons.<id>.base` (start), `weapons.<id>.growth` (ett kort = ett steg av én regel), `effects` og `combination.stats` |
| endre partnerne (eliter) | `elites` (fra når, sjanse, maks samtidig, styrke, egenskaper) |
| endre de nye passive | `statPassives`, `tagPassives` og `critMult` |
| endre hastesaken | `enemies.urgent` |
| endre bossene (navn, replikker, frustrasjon, angrep, nedtelling) | `bosses` |
| endre energidrikken | `energyDrink` (first, interval, max, minDistance) |
| antall våpenplasser | `limits.weapons` (nå 4) |
| endre karakterene | `characters` (navn, tittel, startvåpen, bonus) |
| endre «Haster!»-avsenderen | `sender`, `enemyShots` |

**Test endringene uten å spille:** `node tools/simulate.js [dato] [maks minutter]` lar enkle roboter
spille hele runder på noen sekunder og skriver ut hvor lenge de holder ut, hvilke bosser de hjalp (og hvor fort),
og om runden endte med sparken. Den sjekker også at to like runder gir nøyaktig samme resultat (også med
«Dobbel skjerm»), og at utseendet på advokatene ikke påvirker spillet.

`node tools/simulate.js x 25 --statistikk` kjører 10 dager × 4 karakterer for de gode robotene og skriver ut median,
spredning og hvor mange som fikk sparken (`--detaljer` lister alle tidene), og hvor ofte ekspertrobotene går opp i
nivå mellom 5 og 12 minutter (bruker robotene fra versjon 6, med faste planer per karakter).

**Balansetesten med den automatiske testspilleren (endringsprompt 6 og 7):** `node tools/bot-test.js [runder] [dato]`
spiller 120 runder med god spiller og 120 med ekspert, med ulike rundeseeder og alle fire karakterene.
`--nybegynner` (ferdighet 0,5) og `--fokus` (alt på startvåpenets kombinasjon, for å finne det tidligste mulige)
kjører de to andre gruppene, og `--alle` kjører alle fire. Rapporten skriver ut:
- varighet (snitt, median, beste 10 %);
- første kombinasjon (tidligst, snitt, median) og andre kombinasjon;
- spillernivå ved hvert minutt og nivåopp per minutt;
- hvor erfaringen kom fra;
- median per karakter;
- hjelp per sekund per våpen og kombinasjon;
- hvor ofte hver boss gir sparken;
- hvor mange punkt-hendelser som tas;
- hvor ofte hvert kort tilbys.

Boten bygger opp ett hovedvåpen først, slik en god spiller gjør. Den bruker «Nytt utvalg» når ingen kort passer.
Knappen «Bot-test» i debug-panelet gjør det samme for 20 runder i nettleseren. Med tallene som ligger inne nå
(versjon 7.3, tabellene står i ENDRINGSLOGG.md):
- ekspertrundene varer 14 minutter i median, og de beste 10 % ryker rundt 15 minutter;
- første kombinasjon kommer rundt 10–11 minutter (median 9,9 for eksperten og 10,8 for den gode spilleren);
- en spiller som satser alt på én kombinasjon, får den ved 7:00. `--utennye` holder Ping-pong og Livvakten utenfor kortene, og `--utenkjeks` slår av
kjeksen. `--utenpunkt` slår av hendelsene med punkt på kartet, `--ikketa` lar dem komme uten at robotene går dit, og
`--utensky` slår av Sky-synk. Det er med vilje: fra Johan og
utover er det byggen og flaksen med kortene som avgjør. `--utenpartnere`, `--utenbosser` og `--utenhendelser` viser
hvor mye partnerne, bossene og hendelsene bidrar. Robotene ser ikke varslene slik et menneske gjør, så de får mer
skade enn en oppmerksom spiller, men de bygger også dårligere. Prøvespill gjerne med noen kolleger.

**Sammenlign våpen og kombinasjoner:** `node tools/measure-weapons.js [våpen,våpen]` måler hjelp per sekund for alle 13
våpen på nivå 9 (8 kort jevnt fordelt, uten effekter), som kombinasjon (nivå 10) og The Matrix under like forhold. I debug-modus viser overlegget det samme i spillet
(hjelp per sekund per våpen, siste 10 sekunder).

## Slik endrer du kartet

Kartet er én kontoretasje på 2560 × 1440 piksler med yttervegger, og oppsettet er likt for alle.

- **Soner** (kontorlandskap, kantine, heiser, møterom, printerrom, resepsjon, sofakrok) står i `ZONES` i
  `js/map.js`: navn, gulvtype, plassering og farge på minikartet.
- **Pynt** (pulter, stoler, planter, printere, vannkjølere …) står i `makeDecor()` i samme fil, som en liste
  med navn og koordinater. Pynt blokkerer aldri bevegelse – bare ytterveggene gjør det.
- **Stedene for punkt-hendelsene** (Jacobs-butikken, pingpongbordet, møterommet) står i `HOTSPOTS`. Flytter du et sted,
  følger pynten (pulten og bordet) med.
- **Dører og heiser** der advokater kommer inn når det er trangt, står i `DOORS`.
- **Glassvegger** (bare pynt) står i `GLASS`.
- Kartets størrelse og veggtykkelse står i `CONFIG.map`.

## Slik endrer du grafikken

All grafikk tegnes med kode som fargeindekserte pikselrutenett (`js/pixel.js`) – ingen bildefiler.

- **Advokatene** lages i `js/figures.js`. Hver figur settes sammen av lag: hudfarge (7), alder, kropp,
  frisyre (10), hårfarge (6), briller, skjegg/bart, øreringer, slips/skjerf, skjørt eller bukser.
  Fargene står øverst i fila (`HUDFARGER`, `HAARFARGER`, `KLAER` osv.), og alle egenskaper fordeles jevnt.
  Typene kjennes igjen på klær, størrelse og det de bærer (laptop, papirbunke, dokumentmappe).
  Antall varianter per type står i `CONFIG.figureVariants`. Utseendet trekkes fra en egen
  tilfeldighetsstrøm og påvirker aldri spillet.
- **Gjenstander, pynt, gulv og effekter** står i `js/sprites.js`.
- **Ikonene** (16 × 16) står i `js/icons.js`.
- **Pikselfonten** «KontorPiksel» (med æ, ø og å) er egenprodusert. Glyfene står i `js/pixelfont.js`.
  Endrer du dem, lag font-fila på nytt med `node tools/build-font.js` (den brukes i menyene).
  Lisens: CC0 (fri bruk), se `fonts/LISENS.txt`.

## Ytelse og automatisk kvalitet

Spillet skal gå på en kontor-PC uten grafikkortstøtte. Der koster tegningen, ikke spillogikken: logikken bruker
omtrent en hundredels millisekund per steg.

**Automatisk kvalitet** måler tiden mellom bildene og skrur ned ren pynt når maskinen sliter. Den påvirker aldri
spillet.

| Trinn | Hva som endres |
|---|---|
| full | Alt vises |
| middels | Færre glitter, ingen våpenikon ved trefftallene, færre kode-regn-kolonner, bare én snakkeboble |
| lav | Ingen trefftall, snakkebobler eller vanlige frustrasjonsbarer, kortere glad-animasjon |
| lav, 30 FPS | Som lav, og verden tegnes 30 ganger i sekundet. Spillogikken går fortsatt i 60 steg i sekundet |

- Bildetiden glattes (`CONFIG.quality.smoothing`) og sammenlignes med `limitMs` (21 ms). Grensen må ligge over
  bildetiden til både 60 Hz-skjermer (16,7 ms) og 50 Hz-skjermer (20 ms). Ellers teller hvert bilde som tregt.
- Etter `downAfter` (1,5 s) med trege bilder går kvaliteten ett trinn ned. Etter `upAfter` (8 s) med gode bilder
  går den ett trinn opp. Ut av det siste trinnet tar det `upAfterHalfRate` (30 s).
- Det siste trinnet finnes fordi 30 jevne bilder ser bedre ut enn 35–45 ujevne.

**Det som holder tegningen billig:**

- HUD-en er flere små lerreter (topplinje, klokke, ikonrad, minikart, overlegg, styrespak) i stedet for ett på
  størrelse med vinduet. Hver del tegnes bare når tallene dens endrer seg (`CONFIG.display.hudFps`).
- Spill-lerretet og kartet har ingen gjennomsiktighet.
- Advokatene har skyggen i figurarket. Tekst i verdenen er ferdigtegnede merkelapper.
- Ringene til effektene ligger i et mellomlager med et tak i piksler (`CONFIG.quality.ringCachePixels`).
- Når bildet står stille (pause, nivåopp, pakke, innstillinger, sluttskjerm), tegnes ingenting på nytt.
  Startskjermen tegnes `CONFIG.display.startPanFps` ganger i sekundet.

**Slik måler du:**

- «tegning ms» i debug-overlegget måler bare JavaScript. Blandingen av lagene i nettleseren vises ikke der.
- `?debug&utenGPU` tvinger lerretene over på prosessoren, men nettleseren blander fortsatt lagene med grafikkortet
  på en utviklermaskin.
- For å se hele kostnaden: start Chrome eller Edge med `--disable-gpu`, kjør stresstesten og les FPS i overlegget.
  Bruk samme rundeseed (`?debug&seed=…`) før og etter en endring.

## Debug-modus

Legg til `?debug` i adressen: <http://localhost:3000/?debug>. (`?debug=karakterer` viser forhåndsvisningen av karakterene og Johan, og `?debug=boss1` til `?debug=boss4` hopper rett til en boss.) Da vises et ytelsesoverlegg med:

- FPS nå, minste og snitt, og millisekunder per bilde delt på oppdatering og tegning
- antall advokater, prosjektiler, effekter, ticket-lapper og glade advokater under animasjon
- minnebruk (i Chrome/Edge), automatisk kvalitetsnivå, inn per sekund og frustrasjonsfaktor
- hjelp per sekund for hvert våpen spilleren har (siste 10 sekunder)
- **nivåopp-tempoet** de siste 2 minuttene av vakta («nivåopp hvert 24. s»), og hvor mange Sky-synk og punkter du
  har tatt. Bruk det til å måle hvor ofte en god spiller går opp i nivå. Målet fra endringsprompt 7 er omtrent
  hvert 40. sekund, se tabellen under «Erfaring og nivåer».
- **hvor erfaringen kommer fra** (endringsprompt 7): erfaring per kilde med andel og omtrent hvor mange nivåer den
  ga. Kildene er ferske og gamle lapper, saksbunker, Sky-synk, partnerlapper, Gratis lunsj, erfaringsbonus og debug.
  Den samlede bonusen og taket vises også, i tillegg til nivåopp fra erfaring og fra punkt-hendelser og
  oppgraderinger fra kort og fra pakker.

Knappene lar deg hoppe 1 eller 3 minutter frem, gå opp ett eller ti nivåer, få fire våpen med 16 oppgraderinger
(«Maks bygg») og gjøre dem om til kombinasjoner, slå på udødelighet, og sette ut boss, hastesak, Ny PC,
energidrikk, en partner, en pakke fra leverandøren, en helsekjeks, en Sky-synk eller 100 ekstra advokater. «The Matrix-bygg»
gir The Matrix med en gang (med animasjonen), og «Ping-pong + Livvakt» gir begge med 10 oppgraderinger og Joggesko.
«Snacks på Jacobs», «Spille pingpong» og «Møterommet» starter den hendelsen med en gang (den teller med i maks 2 per
vakt).
«Elite: …» setter ut en bestemt elite-advokat ved siden av deg (endringsprompt 13). «Elite: The Martins» setter ut
hele trioen. Knappene virker også mens en boss er ute, så de kan brukes under stresstesten.

Overlegget viser også **rundeseeden** (spill av på nytt med `?debug&seed=<seed>`) og **nivåtak-sjekken** («nivåtak ok»,
eller en rød advarsel om noe våpen går over nivå 9 eller noen passiv over nivå 5). «Bot-test» kjører den automatiske
testspilleren i 20 runder uten tegning og viser rapporten i overlegget og konsollen.

**Stresstest-serie (ca. 15 min):** kjører scenarioene etter hverandre med maks advokater og udødelighet: alle 13
kombinasjoner (fire om gangen), The Matrix med Anonymous (5 minutter), hver av de fire bossene og en punkt-hendelse
med lunsjrush og partnermøte (60 sekunder hver). For hvert scenario logges snitt-FPS, laveste FPS, frametid (snitt og
verste bilde), antall hakk over 16,7 ms og minne. Sammendraget kommer i konsollen når serien er ferdig. Panelet må
være synlig mens den kjører – en skjult fane får nesten ingen bilder fra nettleseren.

**Stresstest (5 min):** starter på minutt 15 med fire våpen som kombinasjoner (Tofaktor, Kontorprinteren fra
helvete, Ping of Death og The Matrix), med Anonymous og venninnene ute hele tiden, holder antall advokater på
taket (400) og kjører i 5 minutter uten at du kan dø. Den logger FPS, tid per bilde og
minnebruk hvert 30. sekund i konsollen (F12) og viser resultatet i overlegget til slutt.
Legg til `&utenGPU` (`?debug&utenGPU`) for å tvinge all tegning over på prosessoren – slik en kontor-PC
uten grafikkortstøtte tegner. Det er verste fall for ytelsen.

Runder der debug-knappene er brukt, kan ikke sendes inn til topplisten. Ingen runder i debug-modus telles i statistikken.

## Filene

| Fil | Innhold |
| --- | --- |
| `js/config.js` | **Alle balansetall** |
| `js/game.js` | Spilltilstanden og én oppdatering per fast tidssteg (60 per sekund) |
| `js/player.js`, `js/enemies.js`, `js/weapons.js` | Spilleren, advokatene (inkl. spawning på kartet) og IT-løsningene |
| `js/bosses.js` | Bossene: rekkefølgen, nedtellingen («sparken»), angrepene og fiendeprosjektilene |
| `js/upgrades.js`, `js/tickets.js`, `js/score.js` | Nivåopp-kort, lapper/energidrikk/Ny PC, poeng og multiplikator |
| `js/map.js` | Kartets soner, pynt, dører, vegger og stedene for punkt-hendelsene (`HOTSPOTS`) |
| `js/capture.js` | Hendelsene med punkt på kartet (Snacks på Jacobs, Spille pingpong, Møterommet) |
| `js/colleagues.js` | Elite-advokatene (kollegene): når de kommer, gruppene, Martin-trioen og MARTIN-KOMBO |
| `js/renderer.js` | Spillverdenen i pixel art (640 × 360) |
| `js/hud.js` | HUD og minikart |
| `js/figures.js`, `js/sprites.js`, `js/icons.js`, `js/pixel.js`, `js/pixelfont.js` | Grafikken |
| `js/johan.js`, `js/frida.js` | Johan og Anonymous med venninnene, i stilen til karakterbildene |
| `js/matrixfx.js` | Animasjonen når The Matrix velges |
| `assets/skins/` | Oppdragsgivers pikselbilder av de fire karakterene, fire skins hver (figur og portrett, 32 filer) |
| `js/settings.js`, `js/sound.js`, `js/input.js` | Innstillinger, lyd (Web Audio) og tastatur/touch |
| `js/ui.js`, `js/main.js` | Menyer, hovedløkka, automatisk kvalitet, debug og stresstest |
| `js/leaderboard.js`, `server/server.js` | Toppliste- og statistikk-klient, og Node-server med SQLite (`/api/leaderboard`, `/api/score`, `/api/run`, `/api/stats`) |
| `js/bot.js`, `tools/bot-test.js` | Den automatiske testspilleren og balansetesten med mange runder (endringsprompt 6) |
| `tools/simulate.js`, `tools/measure-weapons.js`, `tools/build-font.js`, `tools/node.ps1` | Balansetest, våpenmåling, font-generator og hjelpeskript |

**Dagens vakt og rundeseed (endringsprompt 6):** all tilfeldighet kommer fra en seedet generator (mulberry32) i
separate strømmer, hver med sitt eget seed og sin egen tilstand. `Math.random()` brukes ikke.

| Likt for alle hele dagen (seedet fra datoen) | Nytt i hver runde (seedet fra rundeseeden) |
| --- | --- |
| Når bossene kommer (fast rekkefølge og tid) | Hvilke oppgraderingskort som tilbys (og kortnivåene) |
| Når og hvilke kontorhendelser og punkt-hendelser som kommer | Hvor og når vanlige advokater kommer, hvilke typer, og partnerne |
| Vanskelighetskurven (hvor mange og hvor sterke over tid, fra `CONFIG`) | Ringbølger og flokker fra én retning, og detaljene i hendelsene |
| Hvor energidrikken og Sky-synk dukker opp | Drops: helsekjeks, Ny PC, pakker, partnernes lapper |
| Når og hvor hastesaken kommer | «Dobbel skjerm», kritiske treff, unnvikelse, pingpongballenes retning, Fjernstyring |
| | Det tilfeldige i bossenes angrep (silderegn, lokkemat, åpninger) og advokatenes utseende |

Rundeseeden lages med `crypto.getRandomValues` når runden starter, lagres med resultatet på topplisten, og vises i
debug-overlegget. `?debug&seed=<seed>` spiller av en runde på nytt (samme dag og samme valg gir samme runde). En slik
runde sendes aldri inn. Startskjermen viser fortsatt «Dagens vakt: [dato]».
