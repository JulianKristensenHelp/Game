# Endringslogg

## Versjon 8.0.4 – 10. desember 2026 (påskeegg i innstillingene)

Bygget på versjon 8.0.3. Bare innstillingsmenyen er berørt. Ingen tall i spillet og ingen spilleregler er endret.

### Nytt
- **Påskeegg i innstillingene.** Sju trykk på overskriften «Innstillinger» skriver ut «Gratulerer, du er nå
  forfremmet til IT-utvikler» under den, bokstav for bokstav. Det er ingen hint.
  - En liten badeand i pikselgrafikk hopper inn etter siste bokstav.
  - Linja er borte neste gang innstillingene åpnes, og kan hentes fram igjen.
  - Med «Reduserte blinkeffekter» på kommer hele linja og anda med en gang, uten hopp.
  - Ingenting lagres, og vakta og topplisten påvirkes ikke.
- Teksten, antall trykk og skrivefarten er data i `CONFIG.easterEggs.developer`.

## Versjon 8.0.3 – 10. desember 2026 (oppsigelsesgrunn på sparken-skjermen)

Bygget på versjon 8.0.2. Bare den svarte skjermen etter jumpscaren er endret. Ingen tall i selve spillet og ingen
spilleregler er berørt.

### Nytt
- **Oppsigelsesgrunn under «DU HAR FÅTT SPARKEN».** Den svarte skjermen sier nå hvorfor vakta er tapt, i mindre,
  hvit skrift under den røde teksten. Er teksten for bred for skjermen, deles den på linjer som er omtrent like
  lange.
  - Nørdic-konsulenten: «Saken til Nørdic-konsulenten ble ikke lukket innen fristen»
  - Multifunksjonsmonsteret: «Multifunksjonsmonsteret er fortsatt ute av drift»
  - Anonymous og venninnene: «Anonymous fikk ikke hjelp innen fristen»
  - Johan: «Hadde ikke et lite minutt til Johan»
  - Tom for energi: «Gikk tom for energi midt i vakta»
- Tekstene er data. Hver boss har sin `firedReason` i `CONFIG.bosses`, og resten står i `CONFIG.jumpscare`.

### Endret
- **Den svarte skjermen står i 5 sekunder** (var 2,98), så det er tid til å lese grunnen. Du kan fortsatt trykke
  deg videre etter 2 sekunder.

## Versjon 8.0.2 – 9. desember 2026 (utrulling til Azure)

Bygget på versjon 8.0.1. Spillet er uendret. Bare serveren og utrullingen er berørt.

### Rettet
- **Grensen for innsendinger gjaldt hele kontoret bak en proxy.** Serveren talte innsendinger per adresse på
  tilkoblingen, og bak en omvendt proxy (Azure App Service, IIS, nginx) er det proxyens adresse for alle. Med
  `TRUST_PROXY=1` leser serveren nå avsenderen fra `X-Forwarded-For`. Bare den siste adressen i lista brukes, for
  det er den proxyen selv la til. Resten kan avsenderen ha diktet opp. Uten innstillingen er alt som før.
  Gjelder både poeng til topplisten (`/api/score`) og de anonyme rundene til statistikken (`/api/run`).

### Nytt
- **Automatisk utrulling til Azure App Service** ved push til `main` (`.github/workflows/deploy.yml`). Jobben
  kjører simulatoren og stopper hvis en determinisme-sjekk svarer «NEI», pakker bare filene serveren trenger,
  prøvestarter pakken og ruller den ut. Oppsettet er beskrevet i README og DOKUMENTASJON, også hvordan spillet
  legges under et eget domenenavn.
- **Topplisten uten database (`STORE=json`).** Med innstillingen lagrer serveren topplisten og de anonyme rundene
  i vanlige filer (`leaderboard.json` og `runs.json`) i stedet for SQLite. Det er ment for Azure App Service, der
  den varige disken `/home` er en nettverksdisk som SQLite ikke kan låse filer trygt på. Uten innstillingen
  brukes SQLite som før.
- Filene skrives nå til en midlertidig fil som så bytter plass med den gamle. En omstart midt i en skriving
  etterlater dermed den gamle fila hel, i stedet for en halv.

## Versjon 8.0.1 – 7. desember 2026 (elite-advokatene lettere å skille)

Etter at figurene ble sammenlignet med bildene de bygger på, var flere for like i spillet. Bare utseendet er endret
(`COLLEAGUE_LOOKS` og tegningen av elite-advokatene i `js/figures.js`); ingen tall, ingen spillregler.
- **Briller** tegnes som innfatning med lyst glass ved siden av øyet (var en mørk blokk som så ut som solbriller):
  Torill og Anders.
- **QA-ene** holder en mindre laptop lavere foran seg, så klærne synes: Torills blazer med hvit skjorte, Stians sorte
  piké og Katjas lyseblå skjorte.
- **Torill** har håret strøket bakover med en liten knute bak (ny frisyre `pulledBack`) i stedet for hestehale.
- **Høyde og kropp** følger bildene: Stian, Anders (høye og slanke), Martin M. J. og Bjørn Olof er høyere,
  Katja og Mona lavere, Martin S. L. bredere og Nathalie smalere.
- **Farger:** Martin S. L. har tydeligere rødt hår og skjegg, Daniel en klarere blå dress, Anders mer gyllent hår,
  Mona litt varmere krøller.
- Simulatoren: utseende påvirker ikke spillet JA, deterministisk JA. Ingen feil i konsollen.
## Versjon 8.0 – 7. desember 2026 (endringsprompt 13)

Bygget på versjon 7.9. Elite-advokater laget etter ekte kolleger, en anonym statistikkside og to balanseendringer.
Ingenting av det den andre utvikleren har laget, er endret utover det prompten ber om (Ekstra RAM på musene og fristen
for punkt-hendelsene). Alle nye tall står i `js/config.js` (`CONFIG.colleagues`, `CONFIG.statistics`,
`CONFIG.capture.pausedColors`).

### 1. Elite-advokater
- 14 kolleger med egen pikselfigur, 32 × 40 som seniorpartneren: gangsyklus i fire bilder, glad bilde med smil og
  tommel opp, tynn gullkant og navnelapp med fornavnet. Ingen portretter. Figurene er tegnet i kode
  (`COLLEAGUE_LOOKS` i `js/figures.js`, nye frisyrer, overdeler, mønstre, skjegg og øyefarger). **Bildene av kollegene
  er bare brukt som forelegg og er ikke lagt i prosjektet.**
- 4 × frustrasjon og 4 × poeng av grunntypen, med grunntypens fart og skade. Hjulpet elite slipper en **gull-lapp**
  med 4 × erfaring.
- Fra 2:30, én omtrent hvert 40.–60. sekund, maks 3 samtidig (Martin-trioen teller som én), aldri mens en boss er ute.
  Hvem som kommer, trekkes fra rundens seed i en egen strøm (`kolleger`), så samme seed gir samme kolleger.
- Maks én elite-snakkeboble på skjermen om gangen, med gruppens replikker.
- **QA** (Torill, Stian, Katja, Ond Johannes) bygger på «Haster!»-avsenderen og skyter grønne **bugs** i stedet for
  e-poster. Bugs deler taket på fiendeprosjektiler med e-postene og bossangrepene.
- **The Martins** kommer alltid tre på rad, med 2 × frustrasjon hver. Alle tre hjulpet innen 10 sekunder fra den første
  gir **«MARTIN-KOMBO!»** (banner) og 1 500 poeng. Martin Kvam har lys hud, blå øyne og brunt hår.
- **Infrastruktur** (Daniel, Tom Stian): litt større figur, 5 × frustrasjon, 20 % tregere enn en senior.
- **Front enders** (Nils): 25 % raskere enn en junior.
- **Ingen gruppe** (Anders, Bjørn Olof, Nathalie, Mona): tilfeldig junior, senior eller printer (fra seed), med
  grunntypens replikker.
- **Ond Johannes** er laget av Johannes sin spillfigur: mørkere klær, røde øyne, lurt glis, mørk aura i stedet for
  gullkant og røde ugleøyne. Han kommer halvparten så ofte. Navnelapp «Ond Johannes».
- `?debug=karakterer` viser alle 14 stående, gående og glade. I `?debug` setter «Elite: …»-knappene ut en bestemt
  kollega (én knapp for Martin-trioen).
- Ny fil `js/colleagues.js`. Bot-rapporten viser elite-advokater hjulpet og MARTIN-KOMBO per runde, og
  `tools/bot-test.js` og `tools/simulate.js` har fått valget `--utenelite`.

### 2. Statistikk
- Knappen **«Statistikk»** på startskjermen åpner en side med fanene «I dag» og «Totalt»: antall runder og advokater
  hjulpet, mest spilte karakterer (antall, andel, snittid og figur), topp 10 hjelpemidler, topp 10 passive, topp 5
  kombinasjoner og mest populære skin per karakter, med enkle vannrette pikselbarer og spillets ikoner.
- Hver ferdige runde sendes anonymt når slutt-skjermen vises, også uten navn: karakter og skin, hjelpemidler og passive
  med nivå, kombinasjoner, tid, poeng og antall hjulpne. Ikke navn, seed eller IP-adresse.
- Runder i debug-modus (debug-knapper, stresstesten, bot-testen, avspilling av en seed) sendes aldri. Bot-testen i
  Node går aldri via nettleseren. Runder under 20 sekunder telles ikke.
- Serveren har fått `POST /api/run` (sjekker kjente id-er, nivåer, tid og poeng, og har eget tak per minutt) og
  `GET /api/stats?period=today|all`. Alt telles på serveren, i samme database som topplisten (tabellen `runs`, eller
  `runs.json` når SQLite mangler), og svaret mellomlagres i 20 sekunder.
- Svarer ikke serveren, viser siden en vennlig melding. Spillet virker som før.

### 3. Balanse
- **Ekstra RAM** skalerer nå begge ringene til Trådløse mus og Musematta med områdebonusen (+10 % per nivå), og gjør
  musene litt større som før. Alle andre oppgraderinger holder banen fast.
- **Fristen på 45 sekunder for punkt-hendelsene står stille mens du er i sirkelen.** Boksen blir grønn med et
  pauseikon ved siden av tiden.

### Testrapport

**Bot-testen** (120 runder per gruppe, dagens vakt 2026-11-27), med og uten elite-advokater (`--utenelite`):

| | Median varighet | Første kombinasjon (median) | Sparket av boss |
| --- | --- | --- | --- |
| God spiller, med eliter | 14,1 min | 9,9 min | 1 av 456 bossmøter |
| God spiller, uten | 14,2 min | 10,1 min | 0 av 461 |
| Ekspert, med eliter | 14,4 min | 9,9 min | 2 av 470 |
| Ekspert, uten | 14,3 min | 10,2 min | 2 av 477 |

Forskjellene er innenfor støyen, så spillet ble ikke merkbart vanskeligere. Boten hjelper omtrent 15 eliter og får
1,1 MARTIN-KOMBO per runde. Gull-lappene står for 2 % av erfaringen.

**Simulatoren:** deterministisk JA, Dobbel skjerm JA, utseende påvirker ikke spillet JA, rundeseed JA og Dagens vakt
JA.

**measure-weapons:** uendret bånd. Trådløse mus 138 % og Musematta 90 % av snittet (målt uten passive, så Ekstra RAM
er ikke med).

**Punkt-fristen:** sjekket med et skript: fristen gikk fra 45,0 til 44,0 på ett sekund utenfor sirkelen og sto på
44,0 etter ett sekund inne.

**I nettleseren:** statistikksiden er sjekket med testrunder (gyldige runder telles, ukjente hjelpemidler og runder
under 20 sekunder avvises, et navn i innsendingen lagres ikke), «I dag»/«Totalt» og Esc. Elite-advokatene er sjekket
i `?debug=karakterer` og i spillet (navnelapp, bar, gullkant). Ingen feil i konsollen.

**Stresstest** i `?debug&utenGPU`, «main» (400 advokater, The Matrix, Tofaktor, Kontorprinteren, Ping of Death og
Anonymous), med elite-advokater satt ut med debug-knappene hvert 20. sekund (Martin-trio, Daniel, Ond Johannes, Torill,
Nils, Tom Stian, Katja), siden ingen kommer av seg selv mens en boss er ute. Frametid snitt 3,2 ms (oppdatering
0,8–1,3 ms, tegning 2,7–2,8 ms) og minne 6,9–7,1 MB det første minuttet. Versjon 7.9 målte 2,5 ms uten eliter. **FPS er
ikke målt:** nettleserpanelet var lite og ble strupet av vinduet (15–17 FPS uansett frametid), som i versjon 7.7.
Frametiden er godt under 16,7 ms, men 60 FPS på en kontor-PC uten grafikkort bør bekreftes med Chrome eller Edge startet
med `--disable-gpu` og stresstesten (5 min).
## Versjon 7.9 – 2. desember 2026 (endringsprompt 12)

Bygget på versjon 7.8. Fire endringer etter siste playtest. Av det den andre utvikleren har laget, er bare maks nivå
for Sikkerhetskopi endret, slik prompten uttrykkelig sier (seksjon 4). Alle nye tall står i `js/config.js`.

### 1. Karakternavn på topplisten
- Etter spillerens navn står karakterens navn i parentes, i litt mindre og svakere skrift: «Kari Nordmann (Jin)».
  Figuren står foran navnet som før, og flytteesken for sparken står etter.
- Navnet hentes fra `CONFIG.characters`, så det er Jin, Julian, Johannes eller Odyssefs, som i karaktervalget.
- Gjelder topplisten på startskjermen og på slutt-skjermen (begge tegnes av samme funksjon). Introvideoens oppdiktede
  toppliste er en del av videofilen og er ikke laget på nytt.
- Er plassen for liten, forkortes bare spillerens navn med «…». Karakternavnet kortes aldri. Navnekolonnen tar nå
  plassen de andre kolonnene lar være igjen, så Poeng og Tid aldri blir skjøvet ut av boksen. Hele spillernavnet vises
  når du holder musa over det.

### 2. Ny oppbygging av Trådløse mus
- **Fast bane:** musene går 30 piksler fra spilleren (`CONFIG.weapons.mouse.base.track`). Ingen kort og ingen passiv
  endrer den, heller ikke Ekstra RAM (før ble banen ganget med område-bonusen). Boten kjører med 30.
- **Avstand fjernet som kort:** `track` er ikke lenger en vekstregel, så den kan ikke trekkes uansett sjeldenhet.
  «Pause per advokat» er også fjernet som kort, fordi prompten sier at kortene bare skal være av de fire typene under.
  Effektkortene (sjeldne kort som «Venter på IT») er som før.
- **Kortene er nå:** antall mus (maks 12 per ring), rotasjonsfart (maks 9), hjelp og **musestørrelse** (nytt: +0,5 px
  treffradius per steg, maks 12 px). Hvor mye kortet gir, følger sjeldenheten som før (2/4/6/10 steg). Ekstra RAM
  gjør musene større, men aldri over 13 px (`maxSize`). Treffradiusen var før et fast tall i koden (6 px).
- **Indre ring på nivå 5:** en ring med like mange mus 17 piksler fra spilleren (`innerTrack`) som går motsatt vei. Den
  kommer i tillegg til kortet på nivå 5 (kortet sier «På kjøpet: en indre ring med mus som går motsatt vei.») og er lik
  uansett sjeldenhet. Antall, fart, hjelp og størrelse gjelder for begge ringene. Begge ringene deler pausen per
  advokat (0,4 s), så samme advokat ikke får dobbelt hjelp bare fordi den treffes av begge.
- **Musematta:** alltid begge ringene i fast avstand, 8 mus i hver, 10 px store mus og 7,5 rad/s (var én ring med
  8 mus 72 piksler ut). Med Nye batterier passerer en mus et gitt punkt på banen omtrent hver tiendedel av et sekund, mens en
  advokat bruker ca. et halvt sekund på å krysse treffbåndet. Det er derfor nesten ikke mulig å gå gjennom.
- **Grunnverdier etter bot-testen:** hjelp 12 → 15 per treff, Musematta 38 → 46.
- **Tegning:** begge ringene vises som svake sirkler. En mus som er større enn utgangspunktet, viser treffområdet som
  en svak skive. Det er noen få ekstra små bilder, og ingen nye effekter som blinker.
- **Statistikken ved nivåopp** viser musestørrelsen og «indre ring: ja» eller «fra nivå 5».

### 3. Sterkere The Matrix
Promptens utgangsverdier er brukt uendret. Bot-testen viste at de holdt (se testrapporten).
- Mini-printerne gir 40 → 54 hjelp og brannmurene 11 → 15 (+35 %).
- Kode-regnet kommer hvert 9. sekund (var 12.) og hjelper 24 per takt (var 20).
- Bullet time varer 4 sekunder (var 3). Den sinker fortsatt alt fiendtlig til 50 %, og spilleren tar skade som før.
- Én mini-printer mer per kast (3 → 4, samtidig 7 → 8) og én brannmur mer (2 → 3). Takene er de samme som før
  (6 per kast, 12 mini-printere), men The Matrix har fått sitt eget tak på 4 brannmurer samtidig (`matrix.maxWalls`),
  ellers ville den ekstra brannmuren blitt stoppet av Livvaktens tak på 3.
- Kortteksten sier nå «hvert 9. sekund».

### 4. Sikkerhetskopi: maks nivå 3
- **Maks nivå per passiv:** en passiv kan ha sitt eget tak (`maxLevel`). Uten det gjelder `CONFIG.limits.passiveLevel`
  (5) som før. Sikkerhetskopi har `maxLevel: 3`.
- **Etter nivå 3** tilbys den aldri igjen. Kortet viser «Nivå 3 av 3». Statistikken ved nivåopp viser «3/3», og
  tallet på HUD-ikonet blir gult når en passiv er på sitt tak. Debug-sjekken for nivåtak bruker det nye taket.
- **Effekten er uendret:** ett ekstra dødelig treff per nivå, maks 3. Beskrivelsen sier nå «per nivå (maks nivå 3)»,
  og det stemmer med koden. Ingen kombinasjon krever Sikkerhetskopi.
- **De andre passive er sjekket.** Ingen andre har samme problem, så ingen andre er endret:

  | Passiv | Tak i koden | Nås på nivå |
  | --- | --- | --- |
  | Dobbel skjerm | 25 % | 5 |
  | Ergonomisk stol | 30 % | 5 |
  | Brannmur | 30 % | 5 |
  | Vaktmester | 75 % | 5 |
  | Shopkeeperen | felles erfaringstak +50 % | ikke nådd på nivå 5 (40 %, med Julian 46 %) |
  | Raskere SSD | minst 20 % av tiden | ikke nådd på nivå 5 (60 %) |
  | Hesteskoen (fjerde kort) | 100 % | ikke nådd på nivå 5 (60 %) |

  Resten har ikke noe tak, så hvert nivå virker.

### Testrapport
**Våpenmåling** (`tools/measure-weapons.js`, 150 advokater 40–300 px rundt spilleren, hjelp per sekund):

| | Før | Etter |
| --- | --- | --- |
| Trådløse mus, nivå 9 | 500 (138 % av snittet) | 531 (146 %) |
| Musematta | 1 077 (112 %) | 858 (91 %) |
| The Matrix | 1 973 (204 %) | 3 932 (415 %) |
| Beste vanlige kombinasjon (Full omstart) | 1 314 (136 %) | 1 314 (139 %) |

The Matrix er klart høyest. Målingen overvurderer kode-regnet (alle 150 advokater er på skjermen hele tiden), så den
store økningen kommer mest derfra. Musematta er lavere her fordi målingen flytter advokatene som kommer nærmere enn
15 piksler, mens den faste banen er laget for å stoppe dem som går mot spilleren. Bot-testen er derfor det som
avgjør for musene.

**Bot-testen** (`node tools/bot-test.js 120 --alle`, dagens vakt 2026-11-27, samme seeder før og etter):

| | Før | Etter |
| --- | --- | --- |
| God spiller, median / beste 10 % fra / lengste | 13,8 / 14,9 / 15,4 min | 14,2 / 14,9 / 15,4 min |
| Ekspert, median / beste 10 % fra / lengste | 14,1 / 15,0 / 15,9 min | 14,3 / 15,1 / 15,9 min |
| Nybegynner, median | 2,8 min | 3,0 min |
| Trådløse mus, hjelp/s (god / ekspert) | 47 / 47 | 46 / 49 |
| Skru av og på (det andre startvåpenet som område) | 48 / 48 | 53 / 55 |
| Musematta, hjelp/s (god / ekspert) | 185 / 154 | 199 / 221 |
| Median av de vanlige kombinasjonene (ekspert) | ca. 210 | ca. 225 |
| Fokusert bot med Julian (starter med musene), median | 5,0 min | 13,9 min |

- Trådløse mus ligger nå på linje med de andre område-våpnene, og Musematta midt blant kombinasjonene. Før lå
  Musematta i nedre del.
- Den fokuserte boten med bare musene lever mye lenger: den faste ringen er en god vegg tidlig i vakta. Den gir
  ikke mer hjelp enn andre (126 hjelp/s mot 115–266 for de andre fokuserte våpnene), men den beskytter bedre. Det er
  det prompten ber om, men det bør følges med på i neste playtest.
- Ingen gruppe kommer over 16 minutter. Målet om at de beste ryker rundt 15 minutter står ved lag. Litt av den lengre
  medianen kommer av at Sikkerhetskopi ikke lenger kan tas på nivå 4–5, så boten bruker de kortene på noe nyttig.

**The Matrix i spill:** boten fikk The Matrix bare én gang i 480 runder, så den ble testet for seg selv. Ekspert-boten
fikk The Matrix ved 9:00 (80 runder, 73 levde til da):

| | Median | Beste 10 % fra | Lengste | The Matrix hjelp/s |
| --- | --- | --- | --- | --- |
| Uten The Matrix | 14,4 min | 15,1 | 15,9 | – |
| Gamle verdier | 14,7 min | 15,3 | 15,7 | 487 |
| Nye verdier | 15,0 min | 15,7 | 16,0 | 671 |

En god spiller som får den, holder ut litt lenger (ca. et halvt minutt), men blir ikke usårbar. I vanlig spill er
hjelp per sekund begrenset av hvor mange advokater som kommer. Derfor ligger The Matrix på høyde med de sterkeste
kombinasjonene (Allmøte på Teams 706–807 hos god og ekspert), og ikke langt over dem slik som i våpenmålingen. Høyere
hjelp ga nesten ingenting mer i spill (711–723 hjelp/s med +20 % ekstra), så verdiene er ikke skrudd lenger opp.

**Simulatoren:** deterministisk JA, Dobbel skjerm JA, utseende påvirker ikke spillet JA, rundeseed JA og Dagens vakt
JA.

**I nettleseren:** topplisten er sjekket i 800 og 1280 piksler bredde med lange navn, sparken og egen rad utenfor
topp 20. Musematta med begge ringene og HUD-en er sjekket i spillet. Ingen feil i konsollen.

**Stresstest** i `?debug&utenGPU`, «main» (The Matrix med de nye verdiene, Tofaktor, Kontorprinteren, Ping of Death
og Anonymous), 5 minutter med 400 advokater, i nettleserpanelet på utviklermaskinen: snitt 120 FPS, laveste 112,
frametid snitt 2,5 ms, 8 hakk over 16,7 ms på 5 minutter, minne 5,5 → maks 9,7 MB. Versjon 7.7 målte snitt 119 og
laveste 112 på samme måte. Musematta-scenariet (`kombo2`) ble ikke kjørt for seg; den nye ringen tegner 8 små bilder
og 8 skiver ekstra, som er ubetydelig ved siden av 400 advokater.

## Versjon 7.8 – 2. desember 2026 (ytelse på kontor-PC uten grafikkort)

Bygget på versjon 7.7. Bare tegningen er endret. Balansen og oppførselen i spillet er uendret: simulatoren gir de
samme rundene, og determinismen holder fortsatt.

### Rettet
- **Automatisk kvalitet falt alltid til «lav».** Grensen var 16,5 ms per bilde, men en vanlig 60 Hz-skjerm gir et
  bilde hvert 16,7 ms. Hvert eneste bilde telte derfor som tregt, og etter et par sekunder forsvant trefftall,
  snakkebobler og frustrasjonsbarer for godt. Nå vurderes en glattet bildetid mot 21 ms (`CONFIG.quality.limitMs` og
  `smoothing`), som går klar av både 60 Hz- og 50 Hz-skjermer.

### Raskere tegning
- **HUD-en er delt i små lerreter** i stedet for ett på størrelse med vinduet: topplinja, boss- eller
  punkt-klokka, ikonraden, minikartet, et overlegg (banner, boss-introduksjon, «DU HAR FÅTT SPARKEN!») som er skjult
  når det ikke har noe å vise, og en liten styrespak for berøring. Hver del tegnes bare når tallene dens endrer seg.
  Uten grafikkort må nettleseren blande hvert lag piksel for piksel hvert bilde, så små lag er billige lag.
- **Spill-lerretet og kartet er ugjennomsiktige**, så nettleseren kan kopiere dem i stedet for å blande dem.
- **Advokatene tegnes med én kopi i stedet for to:** skyggen er lagt inn i figurarkene. Advokater på vei ut og
  venninnene i positur får fortsatt egen skygge, så de ser ut som før.
- **Tekst i spillverdenen er ferdigtegnede merkelapper:** «Oppdaterer… 47 %», boss-nedtellingen, «PAPIRSTOPP!»,
  «Vi ringer deg tilbake …», «Sakte …» og teksten ved pilene.
- **Småfirkant-effektene tegnes samlet:** HDMI-kabelen, oppdateringsstrålen, framdriftsringen på punktet,
  ladingen på headsettet, fiskesnøret, varsellinjene til Johan og Anonymous og gulvbåndet under brannmuren.
- **Kode-regnet** tegner én ferdig kolonne i stedet for seks tegn med hver sin gjennomsiktighet.
- **Ring-mellomlageret** tømmes aldri helt lenger (det ga hakk). Det har et tak i piksler
  (`CONFIG.quality.ringCachePixels`) og kaster de eldste ubrukte ringene én om gangen. Ringer som vokser, bruker
  bare partallsradier.
- **Ingenting tegnes på nytt når bildet står stille:** pause, nivåopp, pakke, innstillinger og sluttskjerm.
  Startskjermens kamerapanorering går i 30 bilder i sekundet (`CONFIG.display.startPanFps`).
- **Nytt siste kvalitetstrinn, «lav, 30 FPS»:** en maskin som ikke klarer 60, får et jevnt bilde i 30 i stedet for
  et ujevnt i 35–45. Spillogikken går fortsatt i 60 steg i sekundet.

### Målt
- Hodeløs Chrome uten grafikkort (`--disable-gpu`), 1920 × 1080, stresstesten med fast rundeseed, på
  utviklermaskinen (ikke på en kontor-PC):

  | Scenario | Før | Etter | Spart per bilde |
  |---|---|---|---|
  | `kombo1` (kabel, puls, toner, nøkler) | 138 FPS | 157 FPS | 0,9 ms |
  | `kombo2` (stråle, mus, Ctrl+Alt+Del, fjernstyring) | 139 FPS | 196 FPS | 2,1 ms |
  | `main` (The Matrix og Anonymous) | 143 FPS | 175 FPS | 1,3 ms |

- HUD-delingen og de ugjennomsiktige lerretene alene ga 0,4–0,6 ms. Det er mindre enn planen anslo (2,5–5,5 ms).
  Resten kommer fra færre tegnekall.
- Simulatoren er grønn: deterministisk, og et annet utseende gir nøyaktig samme runde.

## Versjon 7.7 – 1. desember 2026 (endringsprompt 11: introvideo)

Bygget på versjon 7.6.1. Balansen og oppførselen i spillet er uendret: simulatoren gir de samme rundene, og
determinismen holder fortsatt. Ingenting av det den andre utvikleren har laget, er endret.

### Introvideoen
- **Videoen:** 89,8 sekunder i 1920 × 1080 og 30 bilder i sekundet.
  - Den følger storyboardet: kald åpning med en klokke som tikker til 08:00, tittelen, karakterene og kontrollene.
  - Deretter advokatene, nivåopp, kombinasjonene med The Matrix, energidrikk og capture-punkt.
  - Så alle fire bossene, en nedtelling som går til null med Thomas-jumpscaren, kaos og dagens toppliste.
  - Den avslutter på startskjermen.
- **Leveranse i `video/`:** `intro.mp4` (H.264 og AAC, 19 MB), `intro.webm` (VP9 og Opus, 22 MB), `intro_tekst.srt`
  og `intro_miniatyr.png`.
- **Ekte opptak:** all gameplay er tatt opp fra spillet. Testspilleren går, og opptaket tas bilde for bilde, så det er
  jevnt selv om maskinen er treg.
- **Trailer-stil:**
  - Klippene er 0,9–5,2 sekunder og starter på taktslagene.
  - Nærbilder med zoom, sakte film når kombinasjonskortet velges, og overganger der bildet pikslifiseres.
  - Ristinger på de store slagene, og «versus»-bånd for bossene.
  - Tekstene spretter inn, skrives ut eller smeller inn.
  - Ingen blink og ingen strobe.
- **Tekstene:** norsk bokmål, én om gangen, og «hjelpemidler» overalt.
  - Hver tekst står minst 1,5 sekunder pluss 0,3 sekunder per ord. Manuset sjekker det selv.
  - Noen tekster er kortet litt ned for å holde videoen under 90 sekunder: «Hent den selv.», «Snacks på Jacobs? Grip
    sjansen!», «Lenger vakt, flere poeng.», «Velg klokt.» og «IT-trøbbelet».
- **Bossnavnene** hentes fra spillet. Boss 3 heter derfor «ANONYMOUS OG VENNINNENE» i videoen, som i spillet, og ikke
  «Fiske-Frida og venninnene» som i prompten.
- **Humor:** advokatenes egne snakkebobler («Skjermen er svart!», «Printeren virker ikke!», «Hvor er Teams-lenka?»)
  og bossenes egne replikker i HUD-en.
- **Musikk:** et eget chiptune-spor på 138 BPM, laget i kode. Det er rolig i åpningen, med full energi fra tittelen og
  et løft (en hel tone opp) under bossene og kaoset. Under nedtellingen er det bare et hjerteslag, og sporet avslutter
  med et slag på siste tekst.
- **Lyd:** spillets egne lyder mikses under musikken. Nivået er jevnt (ca. −12 dB etter åpningen) og uten brå smell.
- **Toppliste:** bare oppdiktede navn, som «Ctrl-Alt-Delia», «TonerTornado» og «Passord123».

### I spillet
- **Knappen «Slik spiller du»** på startskjermen spiller videoen over hele vinduet.
- **Første gang** spør spillet «Se introvideo» eller «Hopp over», og svaret huskes lokalt.
- **Hoppe over:** knapp, Esc, eller et klikk eller trykk på videoen.
- **Lyd:** følger lydinnstillingene, med en egen lydknapp.
- **Lasting:** videoen lastes først når den vises.
- **Serveren** sender nå mappen `video/`, med videotyper og deler (Range), så man kan hoppe i videoen.

### Verktøy (bare debug)
- **Filmmodus** (`?debug=film`, `js/film.js`):
  - Styrt klokke for opptak bilde for bilde.
  - HUD av og på, myk kamerazoom med skarpe piksler, og udødelighet.
  - Snarveier: tid, hjelpemidler på et nivå, kombinasjoner, passive, The Matrix, boss, hendelse, capture-punkt,
    karakter og skin.
  - Fast dag og rundeseed, og testspilleren med regi (drikken, ringen, punktet, bossen, en retning).
  - Spillets touch-joystick vises.
  - Nivåopp velges utenfor bildet når klippet ikke handler om dem, og rutine-bannere skjules.
  - Filmmodus lagrer aldri valg, og runder sendes aldri inn.
- **`tools/trailer/`:**
  - `manus.js` har manuset og tidslinjen.
  - `make-trailer.js` er opptakeren: en lokal server og headless Chrome eller Edge over DevTools-protokollen.
  - `compositor.html` og `compositor.js` legger på tekst og effekter og koder med WebCodecs.
  - `music.js` lager musikken, og `mux.js` skriver MP4 og WebM.
  - Ingen avhengigheter: ffmpeg trengs ikke.
- **`npm run trailer`** lager alt på nytt på ca. 3 minutter.
- **Små endringer:**
  - `sound.js` eksporterer lydlista, så videoen bruker nøyaktig de samme lydene.
  - HUD-en husker hvor minikartet står, så videoen kan markere det.

### Kontrollert
- **Simulatoren:** determinisme JA, utseende påvirker ikke spillet JA, og rundeseed og Dagens vakt JA.
- **Typesjekken:** uendret (4 gamle advarsler i `input.js`).
- **Stresstest** i `?debug&utenGPU`, 40 s med 400 advokater: snitt 119 FPS, laveste 112, og minne 3,8 → 5,0 MB.
- **Avspilling i nettleseren:**
  - Begge filene spilles av med lyd, og man kan hoppe til 60 s.
  - «Slik spiller du», førstegangsspørsmålet og Esc er testet.

## Versjon 7.6.1 – 1. desember 2026 (nye jumpscare-bilder)

Bygget på versjon 7.6. Bare bildene og bildetabellen i jumpscaren er byttet. Ingenting av det den andre utvikleren
har laget, er endret.

- **Nye bilder fra `jumpscare_v2`:** alle fire filene i `assets/thomas/` er byttet ut. `jumpscare_thomas_sur.png`
  og `jumpscare_thomas_roper.png` er nå helfigur på 128 × 124 (var 128 × 72). `figur_thomas.png` og
  `portrett_thomas.png` er også nye versjoner.
- **Ny bildetabell** (`CONFIG.jumpscare.frames`): størrelse, midtpunkt og rotasjon for hvert av de 13 bildene er
  målt fra den nye `forhandsvisning_jumpscare.gif` ved å legge bildene over hver ramme og finne beste treff.
  - Han kommer inn skjevt (−18° til 0° på bilde 1–5), vokser fra ca. 44 % av skjermhøyden og flytter seg nedover.
  - Bilde 13 ender med det ropende ansiktet over hele skjermen.
  - Bilde 10–13 er glattet, fordi GIF-ens hakking der er ristingen.
- **Ristingen** på bilde 10–13 er økt fra 1,2 % til 2,5 % av skjermhøyden, som i den nye GIF-en. Reduserte
  blinkeffekter og «Skjermristing» virker som før.
- Tider, lyd, tekst og alt annet er uendret. GIF-en ligger fortsatt ikke i prosjektet.

## Versjon 7.6 – 1. desember 2026 (endringsprompt 10)

Bygget på versjon 7.5. Bare selve hoppet i jumpscaren er byttet. Alt annet fra endringsprompt 9 er uendret, også
«hjelpemidler» og Nørdic-konsulenten. Ingenting av det den andre utvikleren har laget, er endret.

### Det nye hoppet
- **Svart fra første øyeblikk:** når runden er over, kuttes bildet med en gang til helt svart, og spillet og HUD-en
  vises ikke under hoppet. Det erstatter nedtoningen fra versjon 7.5. Testet: øverste pikselrad er helt svart i det
  jumpscaren starter.
- **Bildene:** 13 bilder à 60 ms, tegnet bare når bildet skifter, så det beholder det hakkete tempoet også på
  skjermer med 60 FPS eller mer.
  - Bilde 1–5 bruker `jumpscare_thomas_sur.png` og bilde 6–13 `jumpscare_thomas_roper.png`.
  - Høyde, midtpunkt og rotasjon følger tabellen i prompten nøyaktig (`CONFIG.jumpscare.frames`).
  - Han er sentrert vannrett, og bildet beholder sitt eget forhold (128 × 72).
- **Rotasjon:** retningen er satt etter fasiten. I `forhandsvisning_jumpscare.gif` står venstre side høyest i første
  bilde, så «−18°» i tabellen betyr med klokka på skjermen.
- **Skarp skalering:** begge bildene tegnes med nærmeste nabo, også rotert.
- **Risting** på bilde 10–13: en tilfeldig retning per bilde (vanlig tilfeldighet), 1,2 % av skjermhøyden. Med
  reduserte blinkeffekter er den 25 % av det, og med «Skjermristing» av er den borte.
- **Ventetiden** før første bilde er 0,1–0,3 s, trukket med `crypto.getRandomValues` og aldri med strømmene i
  «Dagens vakt».
- **Etter hoppet:** 0,12 s helt svart, så «DU HAR FÅTT SPARKEN» i 2,98 s, og slutt-skjermen kommer ca. 3,1 s etter
  siste bilde. Hele forløpet tar ca. 4 s.
- **Lyd:** «svisj» starter på bilde 1 og varer gjennom hoppet (0,78 s). «Dunk» kommer på bilde 13. Taket på
  lydstyrken og volum og demping er som før.
- **Bildefilene:** begge bildene lastes ved oppstart. Det gamle bildet `jumpscare_thomas.png` er fjernet fordi det
  ikke brukes lenger. `figur_thomas.png` og `portrett_thomas.png` er som før. Forhåndsvisningen
  (`?debug=karakterer`) viser de to nye bildene. GIF-en er bare brukt som fasit og ligger ikke i prosjektet.
- **Beholdt uendret:**
  - når jumpscaren spilles;
  - låst resultat;
  - innstillingen «Jumpscare»;
  - hoppe over etter 0,5 s, og teksten i minst 2 s;
  - `?debug=jumpscare`, som spiller det nye hoppet.

### Tester
- **Bilde for bilde i 640 × 360:** de 13 bildene ble lagt side om side og sammenlignet med GIF-en. Størrelse,
  plassering, skjev start, bytte til ropende ved bilde 6 og ansiktet som fyller skjermen på slutten stemmer.
- **Tidslinjen i 1/60 s steg, slik spillet kjører den:**
  - bildene skifter ca. hvert 60. ms;
  - svisj kommer på bilde 1 og dunk på bilde 13;
  - svart, så teksten, og ferdig 3,1 s etter siste bilde.
- **Hoppe over:** et trykk ved 0,3 s gjør ingenting, ved 0,55 s går det til den svarte skjermen, og teksten blir
  stående minst 2 s. Med innstillingen av går det rett til teksten og videre etter 3,1 s.
- **En ekte runde** som ender med sparken: svart skjerm, jumpscare, så slutt-skjermen «Du har fått sparken!».
- **Simulatoren:** alle determinismesjekkene er OK. Typesjekken har de samme 4 kjente advarslene som før.
- **DOKUMENTASJON.md:** delen om game over fra versjon 7.5 hadde havnet midt i bosstabellen. Tabellen er satt
  sammen igjen, og game over har fått sin egen del.
- **Stresstest:** ikke kjørt, fordi nettleserpanelet var skjult og tallene da blir misvisende. Hoppet kjører først
  etter at runden er over og påvirker ikke spillet. Det tegner bare når bildet skifter, ca. 16 ganger i sekundet.

## Versjon 7.5 – 1. desember 2026 (endringsprompt 9)

Bygget på versjon 7.4. Det den andre utvikleren har laget, er bare endret der prompten sier det (ordet «våpen» i
seksjon 5). Det er beskrevet under.

### 1–4. Game over: sjefen Thomas
**Når:** jumpscaren spilles hver gang vakta er tapt, enten fordi energien er tom eller fordi en bossnedtelling har
gått ut. Den spilles ikke når spilleren avslutter fra pausemenyen, og ikke når stresstesten avslutter runden.
Bot-testen bruker ikke spillskjermen i det hele tatt.

**Ny ordning:** jumpscaren erstatter den korte frysen med «DU HAR FÅTT SPARKEN!». Feltet `bosses.firedPause` er
fjernet fordi det ikke brukes lenger.

**Låst resultat:** runden har status `done` og tikker ikke mer, så score, tid og statistikk står fast. Når
slutt-skjermen åpnes, sjekkes resultatet mot et øyeblikksbilde som ble tatt da runden sluttet. Avvik gir en feilmelding
i konsollen. Testet: uendret.

**Forløpet** (`CONFIG.jumpscare`):
1. Spillet fryser, HUD-en forsvinner og bildet tones ned.
2. Liten sur Thomas venter 0,1–0,4 s. Ventetiden trekkes med `crypto.getRandomValues`, ikke med strømmene i «Dagens
   vakt» (og ikke med `Math.random`, som prosjektet ikke bruker).
3. Han hopper i fem bilder (10, 30, 60, 90 og 120 % av skjermhøyden) med en bue oppover.
4. Det sure fjeset fyller skjermen i 0,35 s med kort risting.
5. Brått svart, og så «DU HAR FÅTT SPARKEN» i rød pikselskrift (#e01b24, ca. 2/3 av skjermbredden) i 3 s.
6. Slutt-skjermen.

Målt bilde for bilde i nettleseren:

| Hva | Resultat |
| --- | --- |
| Ventetid | 0,10–0,38 s (20 forsøk) |
| Svart skjerm | ca. 0,8 s |
| Statistikk | ca. 3,9 s |
| Hoppe over ved 0,3 s | ingen effekt |
| Hoppe over ved 0,55 s | rett til den svarte skjermen |
| Klikk 0,5 s inn i teksten | ingen effekt |
| Klikk etter 2 s | videre |
| Innstillingen av | rett til svart skjerm og tekst |

**Grafikk:**
- `assets/thomas/` har de tre bildene, kopiert byte for byte.
- Hoppet bruker bare `jumpscare_thomas.png`, med nærmeste-nabo og heltallsskalering på et eget lerret over hele
  vinduet, i ekte skjermpiksler.
- Bildene og den røde skriften lages ved oppstart, så det blir ikke noe hakk.
- Ingen figurer, lyder eller grafikk fra andre spill er brukt.

**Lyd:**
- To nye lyder laget i koden: «svisj» (stigende) og «dunk» (lav og dump).
- Ingen skrik.
- Lydene følger volum og demping og har et fast tak på toppnivået (`jumpscare.soundCap`).

**Innstillinger og hensyn:**
- Den nye innstillingen «Jumpscare når du får sparken» er på som standard og huskes lokalt.
- Det er ingen blink.
- Ristingen er 20 % med reduserte blinkeffekter, og borte med «Skjermristing» av.
- `?debug=jumpscare` spiller jumpscaren direkte.
- Thomas vises i `?debug=karakterer` med alle tre bildene.

### 5. «Våpen» heter nå «hjelpemidler»
- Alle steder spilleren ser ordet, er det byttet til «hjelpemiddel»/«hjelpemidler», bøyd riktig. Det er 30 steder i
  `index.html`, `js/config.js`, `js/ui.js`, `js/upgrades.js`, debug-overlegget, bot-rapporten og
  `measure-weapons`. Eksempler:
  - «Nytt hjelpemiddel (2 av 4 plasser brukt)»;
  - «Mest effektive hjelpemiddel»;
  - «oppgraderinger på hjelpemidlene»;
  - «+10 % hjelp på alle hjelpemidler»;
  - «Frigjør én plass for hjelpemidler»;
  - «Prosjektil-hjelpemidler»;
  - «Start-hjelpemiddel» i forhåndsvisningen.
- Et søk etter «våpen» og «våpn» i all spilltekst gir nå null treff. Mapper, filer, variabler, funksjoner og nøkler
  er ikke endret.
- **Den andre utviklerens tekster** (passivene fra versjon 5–6.1, effektene og stat-arket) er endret bare for dette
  ordet, slik prompten sier.
- Oppslagstavla sa «Ti oppgraderinger på et våpen». Det stemte ikke etter nivåtaket i versjon 7.2, så teksten er nå
  «Et hjelpemiddel på nivå 9 + riktig passiv gir en kombinasjon».

### 6. Nytt utseende på Nørdic-konsulenten
- **Genseren** er oransje (#ee7a1c, mørkere skygger fra fargerampen). «NØRDIC» og logoen «{N}» er mørk marineblå
  (#1c2547), så de synes godt mot oransje. Portrettet, posene og glad-bildet lages fra samme data og har også fått
  den oransje genseren.
- **Notene er Wi-Fi-ikoner:** angrepet «Du er nummer 47 i køen» sender nå små lilla Wi-Fi-ikoner (en prikk med to
  buer, tegnet piksel for piksel). Det er samme prosjektil, ring, fart, levetid og sinking som før. Lilla skiller
  seg fra spillerens turkise og gule effekter og fra de rødtonede fiendeskuddene.
- **Konflikt:** passiven «Vaktmester» (den andre utviklerens) sier fortsatt «treghet fra … ventemusikk». Prompten
  gir bare unntak for ordet «våpen», så teksten er ikke endret. Den bør kanskje bli «kø-Wi-Fi».

### Tester
- **Nettleseren:**
  - `?debug=jumpscare`;
  - en ekte runde som ender med sparken (jumpscare, så slutt-skjermen «Du har fått sparken!», HUD-en tilbake og
    resultatet uendret);
  - avslutning fra pausemenyen (ingen jumpscare);
  - tidslinjen bilde for bilde;
  - Nørdic og Wi-Fi-ikonet i stor skala;
  - forhåndsvisningen.
- **Simulatoren:** alle determinismesjekkene er OK. Typesjekken har de samme 4 kjente advarslene som før.
- **Stresstest:** ikke kjørt denne gangen. Nettleserpanelet var skjult, så nettleseren bremset bildene og tallene
  ville vært misvisende. Det som er endret i selve spillet, er ett nytt bilde for Wi-Fi-skuddet (samme antall
  tegninger som notene) og nye farger på Nørdic. Jumpscaren kjører først etter at runden er over.

### Filer
`assets/thomas/` (3 nye), `js/jumpscare.js` (ny), `js/main.js`, `js/config.js`, `js/settings.js`, `js/sound.js`,
`js/ui.js`, `js/upgrades.js`, `js/bot.js`, `js/figures.js`, `js/sprites.js`, `js/renderer.js`,
`tools/measure-weapons.js`, `index.html`, `css/style.css`, `README.md`, `DOKUMENTASJON.md`, `ENDRINGSLOGG.md` og
`package.json` (7.5.0).

## Versjon 7.4 – 30. november 2026 (endringsprompt 8)

Bygget på versjon 7.3. Ingenting av det den andre utvikleren har laget, er endret. Skins er bare utseende.

### 1. Filene i skinpakken
- Alle 32 bildene ligger i `assets/skins/`, med samme mappestruktur som skinpakken. De er kopiert byte for byte og
  kontrollert med filhash. Alle figurene er 32 × 32 og alle portrettene 64 × 64.
- Skinnene er koblet til karakterene etter tabellen i prompten (`CONFIG.characters[].skins`, `person`,
  `skinFolder`).
- `skin0_standard` er karakterens vanlige utseende.
  - Jin, Julian og Odyssefs: kontrollert piksel for piksel, likt de gamle bildene.
  - Johannes: ny frisyre, 128 piksler endret i figuren og 711 i portrettet.
- De gamle bildene i `assets/karakterer/` er fjernet. Bildeadressene har nytt versjonsnummer
  (`characterArtVersion: 4`), så ingen nettleser viser en gammel kopi.

### 2. Skin-valg i karaktervalget
Karaktervalget er bygget om etter mønster fra Super Smash Bros. Ultimate:
- En rad med de fire karakterene, hver i sin valgte skin og med ramme rundt den markerte.
- Den markerte karakteren vises stort (portrettet 3 ganger, heltallsskalert), med figuren som går på stedet og med
  navn, tittel, startvåpen og bonus.
- Under står skin-raden: ◀, fire miniatyrer der den valgte er markert, ▶, og «Skin 3 av 4: Keeper».

Kontrollene er som i prompten:

| Handling | Tastatur | Mus og touch |
| --- | --- | --- |
| Velg karakter | ← → eller 1–4 | Klikk eller trykk på portrettet |
| Bytt skin | ↑ ↓ eller Q / E | Miniatyr eller pilene; sveip sideveis på det store portrettet (touch) |
| Start | Enter eller mellomrom | «Start vakt» |

- Byttet går i ring.
- **Endret oppførsel:** 1–4 og klikk på et portrett velger nå bare karakteren. Før startet de vakta med en gang.
  Det måtte endres for at man skal kunne bytte skin etterpå.
- **Effekt ved bytte:** portrettet glir inn fra siden og blinker hvitt, og navnet spretter fram. Det er et kort
  klikk ved bytte og en tydeligere lyd ved start (nye lyder `skin` og `confirm`), når lyden er på.
- **Reduserte blinkeffekter:** bare navnet tones inn, uten gliding og hvitt blink.
- Skinnen huskes lokalt per karakter, og sist valgte karakter er forhåndsvalgt. Første gang er alle på Standard.
- På mobil står de fire karakterene i én rad og scenen er mindre, så alt får plass.

### 3. Skinnene i spillet
- Skinnen brukes på figuren, på portrettet ved energibaren, på slutt-skjermen og på topplisten.
- **Topplisten:** serveren har ny kolonne `skin`, som legges til automatisk i eksisterende databaser. Den lagres per
  innslag, og en ugyldig verdi blir Standard. Figuren ved navnet vises i riktig skin.
- **Matrix-animasjonen** viser ikke spillerfiguren selv. Figuren bak tegnes av spillet, med skinnen.
- **Gangsyklus:** alle 16 lages ved oppstart, etter de samme reglene som før. Det er 16 små lerreter, så ingenting
  lages midt i en runde, og ingen gamle bilder ligger igjen.
  - Alle 16 figurene har det samme beinområdet (rad 27–30, kolonne 11–20).
  - Alt tilbehør (hatter, ugla, lyssverdet, alveluen) sitter over rad 27 og følger med i hoppet.
  - Kontrollert piksel for piksel: bilde 0 er originalen, og hode, overkropp og tilbehør er identiske i alle
    gangbildene for alle 16 skins.
- **Forhåndsvisningen** (`?debug=karakterer`) viser alle 16 skins. For hver skin vises portrett, stående figur,
  animert gangsyklus og gangbilde 2 og 4.
- **Rettferdighet:** skinnen settes på runden etter at den er laget, og spill-logikken leser den aldri. Simulatoren
  sjekker nå at en annen skin gir nøyaktig samme runde («annet utseende og annen skin ga nøyaktig samme runde»).

### Tester
- **Nettleseren:**
  - alle kontrollene i karaktervalget;
  - ring-byttet;
  - at valget huskes etter omlasting;
  - skin i spillet, i HUD-en og på slutt-skjermen (portrettet piksel for piksel likt Tuxedo);
  - topplisten med skin 3 og med en ugyldig skin;
  - reduserte blinkeffekter;
  - mobilbredde.
- **Simulatoren:** alle determinismesjekkene er OK. Typesjekken har de samme 4 kjente advarslene som før.
- **Stresstest** (`?debug&utenGPU`, «Snacks på Jacobs + lunsjrush + partnermøte», 60 s, Johannes i Tuxedo):
  - 120 FPS i snitt og laveste 116;
  - 0 hakk;
  - minne 8,9 → 5,4 MB, altså flatt.

### Filer
`assets/skins/` (32 nye), `assets/karakterer/` (fjernet), `js/config.js`, `js/figures.js`, `js/ui.js`,
`js/main.js`, `js/game.js`, `js/renderer.js`, `js/sound.js`, `js/leaderboard.js`, `server/server.js`,
`tools/simulate.js`, `index.html`, `css/style.css`, `README.md`, `DOKUMENTASJON.md`, `ENDRINGSLOGG.md` og
`package.json` (7.4.0).

## Versjon 7.3 – 27. november 2026 (endringsprompt 7)

Bygget på versjon 7.2. Det den andre utvikleren har laget, er bare endret der endringsprompten krever det for å nå
målene i seksjon 2 og 4. Hver slik endring står under «Konflikter».

### 1. Grønne øyne på Johannes
- `figur_person3.png` og `portrett_person3.png` er byttet med oppdragsgivers vedlagte filer, byte for byte (samme
  filhash).
- Kontrollert piksel for piksel mot de gamle filene. Bare øynene er endret: 4 piksler i figuren og 16 i portrettet,
  fra blått (#344c66/#7096b8) til grønt (#2c5834/#649a5c). Ugla og alt annet er likt.
- Gangsyklusen bygges fra den nye figuren når spillet lastes, etter de samme reglene: bare beina og føttene endres.
  Kontrollert i nettleseren: alle fire gangbildene har grønne øyne, og ingen har blå.
- Det fantes ingen lagrede kopier av spritene (ingen innebygde bilder og ingen lagring i nettleseren). For at ingen
  nettleser eller proxy skal vise en gammel kopi, får bildeadressene et versjonsnummer
  (`CONFIG.characterArtVersion`, `?v=3`).
- Sjekket i karaktervalget, HUD-en og `?debug=karakterer`. Slutt-skjermen og topplisten bruker de samme bildene
  (samme kilde).

### 2. Levlingen gikk alt for fort
**Årsaken.** Erfaringskurven var for slak tidlig i runden i forhold til hvor mye erfaring som kommer inn.
- Kurven 15 + 6 × nivå + 3 × nivå² ga 24–60 erfaring for de første nivåene og 1 260 til sammen for nivå 1–10.
- En god spiller fikk rundt 450 erfaring første minutt og 1 700 innen 2:00, det vil si nivå 6 etter 1:00 og nivå 11
  etter 2:00 (målt med bot-testen).
- Med 10 nivåopp innen 2:00 har en spiller som satser alt på ett våpen, nøyaktig de 9 kortene en kombinasjon krever,
  hvis kortene faller riktig.

Hvordan vi kom dit:
- Kurven ble laget i versjon 6 for kort *uten* nivåtak, der mange små nivåer var meningen.
- I versjon 7.2 kom taket tilbake (nivå 9, kombinasjon etter 8 kort), men kurven ble ikke tilpasset. Den ble tvert
  imot gjort billigere tidlig (base 20 → 15, per nivå 10 → 6).
- Lappene som aldri forsvinner (versjon 7.1), gir mer erfaring enn kurven var laget for. Det gjør også saksbunkene,
  Sky-synk og partnerlappene.

Det som *ikke* var årsaken (sjekket):
- Advokatene gir akkurat det tabellen sier.
- Ett nivåopp ga allerede ett kort (`giveCard`).
- Det fantes bare én erfaringsbonus (Shopkeeperen), så ingen bonuser ble ganget med hverandre.

**Debug-logg over erfaringen:** overlegget viser nå erfaring per kilde med andel og omtrent hvor mange nivåer hver
kilde ga. Kildene er:
- ferske lapper;
- gamle lapper;
- saksbunker;
- Sky-synk;
- partnerlapper;
- Gratis lunsj;
- erfaringsbonus;
- debug.

Overlegget viser også nivåopp fra erfaring og fra punkt-hendelser, og oppgraderinger fra kort og fra pakker.
Bot-testen skriver det samme for alle rundene. Fordeling for en god spiller:

| Kilde | Andel av erfaringen |
| --- | --- |
| Ferske lapper | 39 % |
| Saksbunker | 31 % |
| Partnerlapper | 20 % |
| Sky-synk | 4 % |
| Gamle lapper | 3 % |
| Bonus | 2 % |

Per runde gir det 16,3 nivåopp fra erfaring og 3,1 fra punkt-hendelser. Våpnene får 19,4 oppgraderinger fra kort og
13,4 fra pakker per runde.

**Endringer:**
- **Ny kurve:** 50 + 20 × nivå + 19 × nivå². Nivå 1 → 2 koster 89, nivå 9 → 10 koster 1 769 og nivå 20 → 21
  koster 8 050.
- **Ett nivå om gangen:** erfaring utover det neste nivået koster, lagres og gir neste nivå først når kortet er valgt.
  Hvert nivåopp gir nøyaktig ett kort. Det er testet med en stor erfaringsmengde på én gang og i 6 bot-runder, der
  antall nivåopp var lik antall valgte kort.
- **Erfaringsbonuser legges sammen** til én sum med tak på +50 % (`level.xpBonusCap`). Testet: Shopkeeperen 5 og
  Julian gir +46 %, og over taket blir det +50 %.
- Punkt-hendelsene gir fortsatt +1 nivå, og det flytter deg langs kurven som et vanlig nivå.
- **Sikkerhetsnett:** ingen kombinasjon og ikke The Matrix før 7:00 (`upgrades.combinationEarliest: 420`). Testet:
  ingen ved 6:59, tilbys ved 7:00.

**Balanse.** Med den nye kurven alene døde boten etter ca. 4 minutter, fordi den nå har omtrent 2,5 ganger færre
kort. Målingene viste:
- Det var antall advokater som drepte boten, og hvor mye hjelp hver trengte betydde lite. På lave nivåer blir de
  fleste hjulpet på ett treff, så det som teller er rekkevidde og antall prosjektiler.
- Boten ble slitt ned av e-poster fra avsendere den ikke nådde. Ved døden var det ofte bare 2–4 advokater i nærheten,
  men 5–58 e-poster i lufta.
- Lunsjrush og partnermøte kommer samtidig ved 7:30, og det ga en topp i skaden.
- Siden alle kort har lik sjanse (endringsprompt 6), er det tilbudene, ikke nivåene, som begrenser hvor fort et våpen
  når nivå 9.

| Endret | Nå | Før |
| --- | --- | --- |
| Steg per kort (vanlig / uvanlig / sjelden / legendarisk) | 2 / 4 / 6 / 10 | 1 / 2 / 3 / 5 |
| Oppgraderinger i bosspakke | 6 | 3 |
| Innrykk (`spawn.rate`) | 0,25 → 11 per sekund | 0,5 → 22 |
| Flokker og ringbølger | 6 + 2,4/min og 12 + 1,8/min | 10 + 4/min og 20 + 3/min |
| Lunsjrush | 14 + 1,8/min, maks 42 | 24 + 3/min, maks 70 |
| «Haster!»-avsendere | maks 5 % / 8, e-post hvert 4,5 s | 15 % / 30, hvert 3 s |
| Frustrasjon, vanlige advokater (ny `scaling.frustrationScale`) | 0,8 | 1 |
| Frustrasjon, bosser (ny `bosses.frustrationScale`) | 0,7 | 1 |
| Bot: «spre oppgraderinger» | −3 | 1,5 |

Om tallene i tabellen:
- Passivenes verdier er uendret. Tekstene deres har tallene skrevet inn, og flere av dem er den andre utviklerens
  arbeid.
- Kort-tekstene for våpen regnes ut av spillet, så de viser de nye stegene automatisk.
- Boten bygger nå opp ett hovedvåpen først og bruker «Nytt utvalg» når ingen kort passer, slik en god spiller
  gjør.

### 3. Ny bonus for Julian
- Karakteren med plukkeradius-bonusen heter Julian i koden også (`k4`, bildefil `person2`).
- Den nye bonusen er **+6 % erfaring fra ticket-lapper** (`bonus: { xp: 0.06 }`). Den gjelder alle lapper og
  saksbunker, også med Sky-synk, og legges i den felles summen under taket på +50 %. Bare erfaring, aldri poeng.
  Testet: samme lapp gir like mange poeng for Julian og Odyssefs, og 6 % mer erfaring for Julian.
- Teksten i karaktervalget er «+6 % erfaring fra ticket-lapper». Startvåpenet er uendret.
- Bot-testen gir disse medianene (120 runder per gruppe):

  | Karakter | God spiller: varighet / første kombinasjon | Ekspert: varighet / første kombinasjon |
  | --- | --- | --- |
  | Odyssefs | 14,2 / 11,3 | 14,2 / 10,8 |
  | Johannes | 14,0 / 10,6 | 14,4 / 10,4 |
  | Jin | 14,0 / 10,4 | 14,0 / 8,9 |
  | Julian | 13,4 / 10,2 | 13,9 / 9,6 |

  Julian er omtrent like sterk som de andre: litt tidligere kombinasjon og like lang runde innenfor støyen (30
  runder per karakter og gruppe). 6 % er derfor beholdt.

### 4. Vanskeligere capture-punkter
- **Sirkelen krymper** jevnt fra 55 til 30 logiske piksler etter hvert som fremdriften går mot full
  (`capture.radius`, `radiusEnd`).
- **Fremdriften faller dobbelt så fort** som den fylles (`drain: 2`), og **nullstilles etter 4 sekunder** utenfor
  (`resetAfter`).
- **Ring av advokater:** hvert 4. sekund spilleren står inne kommer en ring av juniorer som lukker seg rundt punktet,
  med en tydelig åpning. Det er 8 + 1 per minutt, maks 22, og de kommer i tillegg til den gamle ekstraflokken.
  Åpningens retning trekkes fra rundens strøm for hendelsesdetaljer, ikke fra dagens punktstrøm, så strukturen i
  «Dagens vakt» er uendret.
- **Avsendere:** fra 5:00 står 2 «Haster!»-avsendere rundt punktet (3 fra 10:00) og sender e-poster mot den som
  holder det.
- **Fristen** er fortsatt 45 sekunder. Advokater i sirkelen påvirker fortsatt ikke fremdriften.
- **Visning:**
  - Startstørrelsen vises som en svak prikket ring og sluttstørrelsen som en liten gul prikket ring, så du ser at
    sirkelen krymper.
  - Fremdriftsringen og streken i boksen er lyse/gule mens fremdriften fylles, og oransje mens den synker.
  - Kontrollert i nettleseren: oransje piksler bare mens fremdriften synker, og sirkel og ikon følger radiusen.
- **Holdetid 15 sekunder, ikke 12.** Med 12 sekunder tok den gode boten 72–76 %, over målet på halvparten til to
  tredeler. Mer press (ring hvert 3. sekund, flere avsendere, større flokk) endret det nesten ikke, fordi våpnene
  rydder unna. Med 15 sekunder tar den gode boten 69 % og eksperten 75 %. Nybegynneren tar 0 %, fordi den sjelden
  lever lenge nok til å rekke dem. Det er litt over to tredeler for den gode boten, men innenfor «omtrent». Vil dere
  ha den lavere, er `capture.holdTime` 16 eller en litt mindre `radiusEnd` neste steg.

### 5. Testrapport
Kommandoen er `node tools/bot-test.js 120 --alle`: 120 runder per gruppe, med ulike rundeseeder og alle fire
karakterene, dato 2026-11-27.

| | Nybegynner (0,5) | God (0,9) | Ekspert (1,0) | Fokusert (1,0) |
| --- | --- | --- | --- | --- |
| Varighet snitt / median | 3,6 / 2,8 min | 12,5 / 13,8 | 13,0 / 14,1 | 7,3 / 5,0 |
| Beste 10 % fra / lengste | 8,2 / 13,4 | 14,9 / 15,4 | 15,0 / 15,9 | 13,9 / 15,6 |
| Første kombinasjon: runder | 2 av 120 | 89 av 120 | 94 av 120 | 29 av 120 |
| Første kombinasjon: tidligst / snitt / median | 10,1 / 10,2 / 10,2 | 7,0 / 10,8 / 10,8 | 7,0 / 10,1 / 9,9 | 7,0 / 7,8 / 7,4 |
| Andre kombinasjon, median | – | 12,9 | 12,6 | – |
| Punkt-hendelser tatt | 0 % | 69 % | 75 % | 31 % |
| Sparket (Nørdic / Printer / Anonymous / Johan) | 0/51 · 0/21 · 0/7 · 0/3 | 2/115 · 0/109 · 0/102 · 0/102 | 2/117 · 0/111 · 1/106 · 0/113 | 41/112 · 3/49 · 1/40 · 0/25 |

Om tallene i testrapporten:
- Den fokuserte boten tar bare startvåpenet og passiven det trenger. Uten sperren fikk den kombinasjonen tidligst
  ved 4,0–7,4 minutter (de fleste 6–7). Med sperren kommer den ved 7:00. Med bare ett våpen klarer den ofte ikke den
  første bossen i tide (sparket 41 av 112 ganger).
- Nybegynneren går tilfeldig halve tiden og dør derfor tidlig (median 2,8 min). Den er med for å vise at
  punktene og kombinasjonene krever innsats. Den er ikke et mål for hvor lenge en ny menneskelig spiller holder ut. Det er prisen for å satse alt på én ting.

**Spillernivå ved hvert minutt** (god spiller):

| Minutt | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Nå | 2,4 | 4,6 | 6,9 | 8,1 | 10,3 | 11,5 | 13,2 | 14,7 | 16,3 | 17,6 | 19,1 | 20,4 | 21,8 | 23,4 |
| Før (7.2) | 6,2 | 11,0 | 15,8 | 18,6 | 22,4 | 25,3 | 27,6 | 31,0 | 34,8 | 36,6 | 39,6 | 42,7 | 44,6 | 49,2 |

- Ekspertens nivå er nesten det samme, og 25,2 ved minutt 15.
- **Avvik fra tabellen i prompten:** nivåene ligger ca. ett nivå over tabellen fra minutt 3. Prompten åpner for å
  justere tabellen. Med en kurve som treffer tabellen nøyaktig, kom første kombinasjon for den gode spilleren først
  etter 11,3–12,4 minutter, fordi kortene har lik sjanse og pakkene fordeles på alle våpen.
- Vi valgte kombinasjonsmålet (9–11 min) og rundelengden framfor nivåtabellen.

**Våpen og kombinasjoner med doble steg** (`tools/measure-weapons.js`, nivå 9 og kombinasjon mot 150 faste
advokater):
- Nivå 9 ligger fra 69 % til 138 % av snittet.
- Kombinasjonene ligger fra 44 % til 136 %, The Matrix på 204 %.
- Hver kombinasjon er fortsatt tydelig sterkere enn sitt eget våpen på nivå 9, fra 1,3 til 5 ganger.

**Andre kontroller:**
- Simulatoren er kjørt. Determinismesjekkene er OK:
  - like runder gir samme resultat;
  - Dobbel skjerm;
  - utseendet påvirker ikke spillet;
  - samme seed gir samme runde;
  - to seeder gir ulike runder;
  - dagens vakt er lik for alle.
- Typesjekken har de samme 4 kjente advarslene i `input.js` som før.

**Stresstest:** scenariet «Snacks på Jacobs + lunsjrush + partnermøte» (det med flest nye advokater fra
endringene) er kjørt i 60 sekunder med `?debug&utenGPU`, 400 advokater og udødelighet. Resultat:
- 120 FPS i snitt og laveste 120 FPS;
- frametid 2,39 ms i snitt og 11,6 ms i verste bilde, 0 hakk over 16,7 ms;
- minne 4,6 → maks 6,7 → 6,0 MB, altså flatt.

Hele stresstest-serien (ca. 15 min) er ikke kjørt på nytt. Innrykket er halvert, så det er færre advokater enn
før på alle tidspunkt utenom stresstesten, som fyller opp til taket på 400 uansett.

### Konflikter med den andre utviklerens arbeid
- **Kortsjeldenheten** (`upgrades.tiers`, den andre utviklerens kortsystem fra versjon 6): stegene er doblet. Det
  var nødvendig for å nå målene i seksjon 2 med færre nivåopp. Sjansene og fargene er uendret.
- **Hendelser og bølger** (lunsjrush, flokker og ringbølger) og **«Haster!»-avsenderen** er tonet ned av samme
  grunn.
- **Partnerne (eliter)** er bare berørt av den felles frustrasjonsfaktoren. Egenskapene og tallene deres er
  uendret.
- **Passivene** er ikke endret.

### Filer
`js/config.js`, `js/capture.js`, `js/game.js`, `js/upgrades.js`, `js/tickets.js`, `js/enemies.js`, `js/bosses.js`,
`js/renderer.js`, `js/hud.js`, `js/figures.js`, `js/main.js`, `js/bot.js`, `tools/bot-test.js`,
`assets/karakterer/figur_person3.png`, `assets/karakterer/portrett_person3.png`, `README.md`, `DOKUMENTASJON.md`,
`ENDRINGSLOGG.md` og `package.json` (7.3.0).

## Versjon 7.2 – 27. november 2026 (Kristensens endringsprompt 6)

Bygget på versjon 7.1. Det den andre utvikleren har laget, er bare endret der endringsprompten sier det (seksjon 1,
2 og 7). Hver slik endring er beskrevet under.

### 1. Feil: nivåtaket var borte, og kombinasjonene kom nesten aldri
**Årsak.** Taket ble ikke overskrevet ved et uhell, men fjernet med vilje i versjon 6 (den andre utviklerens
kortsystem). Våpnene fikk ingen nivåer. Hvert kort ga en «oppgradering» uten tak (hjelp har ingen `max`, så det
fantes alltid et gyldig kort), og en kombinasjon krevde 10 oppgraderinger. I versjon 7.0 beholdt jeg dette (se
konflikt 1 der) i stedet for å innføre nivå 9. Tre ting gjorde at kombinasjonene sjelden kom i praksis:
1. Trekningen sjekket aldri maks nivå. Oppgraderingene ble spredt på alle fire våpnene i det uendelige, så det tok
   lang tid før ett våpen hadde ti.
2. **Feil i tellingen:** et kort med to tillegg (for eksempel «+1 mus og +hjelp») talte som to oppgraderinger. Det
   gjorde tellingen ujevn og uforutsigbar.
3. Passiven kombinasjonen krever, kom sjelden opp, fordi kortene var vektet mot våpen man allerede hadde.

**Rettet:**
- Alle våpen har maks nivå 9 og alle passive maks nivå 5, også den andre utviklerens. Taket står ett sted:
  `CONFIG.limits` (`weaponLevel: 9`, `passiveLevel: 5`). `upgrades.combinationAfter` regnes ut fra det.
- Et nytt våpen er nivå 1, og hvert kort er nøyaktig ett nivå (`giveCard`).
- Et våpen på nivå 9 tilbys aldri som oppgradering igjen. Pakker fra leverandøren respekterer også taket.
- Nivå 9 + passiven (uansett nivå) gir kombinasjonen som et fremhevet «Nivå 10»-kort. Kortet og HUD-ikonet viser 10.
- Etter kombinasjonen tar våpenet ikke flere kort. The Matrix er også «nivå 10» og tar ikke flere kort.
- HUD-en viser nivå 1–9 på våpnene, og kortene viser «Nivå X av 9».
- Når alt er maksert, tilbys bare «Kaffepause-bonus», som før.
- **Automatisk sjekk i debug-modus:** overlegget viser «nivåtak ok». Går noe våpen over nivå 9 eller noen passiv
  over nivå 5, kommer en feilmelding i konsollen, et rødt banner og en linje i overlegget (`capViolations`).

### 2. Alle våpen har én kombinasjon
- Alle 12 kombinasjonene i tabellen fantes og var koblet til riktig passiv (kontrollert mot `CONFIG.weapons`).
- Bygget har 13 våpen. Det eneste uten kombinasjon var Livvakten.
- Den komplette tabellen over våpen, passive og kombinasjoner står i README.md.

**Kombinasjon jeg har designet:**

| Våpen | Passiv | Kombinasjon | Effekt |
| --- | --- | --- | --- |
| Livvakten | Brannmur (den andre utviklerens passiv fra versjon 5, ikke brukt i noen kombinasjon fra før) | **Neste generasjons brannmur** | Tre lengre brannmurer (150 px) i en trekant rundt spilleren, med én side mot den tetteste flokken. De står i 5 s, bremser 40 % og brenner i blå-hvite flammer. Nytt ikon: en flammetrekant med livvaktens solbriller |

- The Matrix godtar nå Livvakten på nivå 9 eller som kombinasjon, på samme måte som Skytsengelen.
- Oppslagstavla viser nå alle 13 kombinasjonene og The Matrix.

### 3. Capture-punktene: bare spilleren teller, større sirkel
- Fremdriften sjekker bare om spilleren står i sirkelen. «Opptatt»-tilstanden og visningen av den er fjernet.
- Sirkelen og boksen blir gule mens spilleren står i den.
- Radiusen er 70 logiske piksler (var 40).
- Alt annet er som før.

### 4. RNG: rundene blir forskjellige
**Funn i tilfeldighetsgeneratoren:**
- Generatoren (mulberry32 med xmur3-hash) er i orden.
- Hver strøm har sitt eget seed-navn og sin egen tilstand. Ingen strøm nullstilles under runden, og `Math.random()`
  brukes ikke.
- **Hovedårsaken** til like runder: alle de 16 strømmene var seedet fra datoen alene. Med samme valg ble det samme
  runde hele dagen, og i starten av en runde er valgene nesten alltid like.
- **Delt tilstand 1:** strømmen `spesial` ble brukt både til hastesakens tidspunkt og til bossenes angrep. Hvor lang
  bosskampen var, flyttet derfor hastesakene.
- **Delt tilstand 2:** strømmen `hendelser` ble brukt både til de sjeldne hendelsenes trekning og til retningen på
  de faste hendelsene. Når en boss forsinket en fast hendelse, endret det de sjeldne hendelsene senere.
- Faste seeds (`figurer|…`, `pynt`, `matrix-intro`) finnes bare i ren grafikk og er med vilje.

**Ny fordeling:**
- **Likt for alle hele dagen (datoen):**
  - når bossene kommer (fast)
  - når og hvilke kontorhendelser og punkt-hendelser som kommer
  - vanskelighetskurven (fra `CONFIG`)
  - hvor energidrikken og Sky-synk kommer
  - hastesakens tidspunkt og sted
- **Nytt i hver runde (rundeseeden):**
  - kortene
  - vanlige advokater (når, hvor og hvilke typer, og partnerne)
  - ringbølger og flokker, og detaljene i hendelsene (egen strøm `hendelsesdetaljer`)
  - drops
  - Dobbel skjerm, kritiske treff, unnvikelse, ping-pong og Fjernstyring
  - det tilfeldige i bossenes angrep (egen strøm `bossangrep`)
  - utseendet
- Rundeseeden lages med `crypto.getRandomValues` (16 heksadesimale tegn). Den lagres på topplisten (ny kolonne
  `seed`, lagt til automatisk i eksisterende databaser) og vises i debug-overlegget.
- `?debug&seed=…` spiller av en runde på nytt. En slik runde sendes ikke inn.
- **Kortene:** hvert gyldige kort har lik sjanse (`upgrades.equalOdds`). Det gjelder også den andre utviklerens
  vekter, som er tatt ut av bruk med dette valget. Detaljer:
  - Effektene på et våpen er ett kort.
  - Tilgjengelige kombinasjoner vises alltid.
  - Samme sett med kort tilbys aldri to ganger på rad.
  - Bot-testen viser at alle 13 våpen og alle 28 passive blir tilbudt.
- Simulatoren sjekker nå:
  - samme seed gir samme runde;
  - to seeder gir ulike runder;
  - strukturen fra dagens vakt er lik for begge.

### 5. Jacobs er en butikk
- Pulten med navneskiltet «JACOB» er fjernet. På samme sted står en liten dagligvarebutikk med:
  - hyller med varer, et kjøleskap med drikke, en snacksdisk med kurv og en kasse;
  - en stripete markise;
  - et eget treskilt med «JACOBS» og en liten kurv. Skiltet er tegnet i spillets egen stil, ikke kjedens logo,
    farger eller skrift.
- Sirkelen ligger foran og inn i butikken.
- Varselet er «Det er snacks på Jacobs!», og minikartet viser en liten butikk.
- Bonusen er uendret.

### 6. Utgåtte saker gir 70 % erfaring
- En ny lapp gir full erfaring. En utgått lapp gir 70 % som et fast trinn (`tickets.staleXp`). Saksbunker består
  bare av utgåtte lapper og gir 70 %.
- Erfaringen regnes ut når lappen når spilleren, også med Sky-synk. Testet: ny lapp 100, utgått lapp 70,
  saksbunke 70.
- Post-it-blokk: «Lappene gir full erfaring og full poengverdi i 2 sekunder lenger.»

### 7. Testrapport
**Bot-test.** `node tools/bot-test.js 120` kjører den automatiske testspilleren (`js/bot.js`) uten tegning.
- **Oppsett:**
  - 120 runder per gruppe, med ulike rundeseeder og alle fire karakterene;
  - to grupper: god spiller (ferdighet 0,9) og ekspert (1,0), altså 240 runder per måling.
- **Hva boten gjør:**
  - holder avstand til flokken;
  - henter energidrikk, lapper og Sky-synk;
  - tar punkt-hendelsene og går mot bossene;
  - fyller våpenplassene, oppgraderer det svakeste våpenet først (balansert bygg) og velger passiven
    kombinasjonene trenger.
- **Måler:**
  - varighet;
  - første og andre kombinasjon;
  - nivåopp per minutt;
  - hjelp per sekund per våpen og kombinasjon;
  - sparket per boss;
  - punkt-hendelser;
  - hvor ofte hvert kort tilbys.
- Samme test finnes som knapp i debug-panelet («Bot-test», 20 runder i nettleseren).

| Ekspert-bot (120 runder) | Før (7.1-regler, første kjøring) | Etter |
| --- | --- | --- |
| Varighet snitt / median | 11,4 / 14,2 min | 10,8 / 11,6 min |
| Beste 10 % fra / lengste | 15,8 / 17,3 min | 14,8 / 16,2 min |
| Første kombinasjon (median) | 4,9 min | 7,5 min |
| Andre kombinasjon (median) | 6,7 min | 9,3 min |
| Nivåopp per minutt, minutt 5–12 | 3,9–5,2 | 2,4–3,3 |
| Sparket (Nørdic / Printer / Anonymous / Johan) | 2/117 · 0/86 · 0/80 · 0/111 | 0/120 · 2/105 · 0/69 · 0/65 |
| Punkt-hendelser tatt | 89 % | 88 % |

Den gode boten (0,9) etter justeringene:
- varighet: snitt 10,4 min, median 10,7, beste 10 % fra 14,9;
- første kombinasjon: 7,2 min;
- sparket: 1 av ca. 100 møter per boss.

**Våpen og kombinasjoner** (`tools/measure-weapons.js`, hjelp per sekund mot 150 faste advokater, nivå 9 og
kombinasjon):

| | Før | Etter |
| --- | --- | --- |
| Nivå 9, spenn | 55–178 % av snittet | 69–138 % |
| Kombinasjon, spenn | 33–206 % | 44–136 % |

Tre kombinasjoner skiller seg fortsatt ut på denne målingen:
- **Allmøte på Teams** (44 %) og **Tofaktor** (66 %) er svake mot faste advokater, men blant de sterkeste i ekte
  runder (ca. 1 000 hjelp/s), fordi de rekker advokater langt unna.
- Det motsatte gjelder **Full omstart** og **Kabelkaos**: 135 % mot faste advokater, men lavere i rundene fordi
  boten holder avstand.
- Det er derfor bevisst at de ikke er presset helt likt på én av målingene.
- **The Matrix** er to våpen i én plass og ligger på ca. 2 × en kombinasjon.

**Mål som ikke er nådd helt:**
- **Første kombinasjon** kommer ved 7,2–7,5 min for boten, ikke 9–11.
  - Med brattere erfaringskurve kommer den senere, men da faller overlevelsen kraftig. Én test ga kombinasjon ved
    7,0 min, men median overlevelse på 9,1 min.
  - Årsaken er at boten bygger effektivt og plukker opp nesten alle lapper. En menneskelig spiller som mister en
    del lapper og velger mindre målrettet, får kombinasjonen senere.
  - Dette bør sjekkes med noen kolleger. Debug-overlegget viser nivåopp-tempoet.
  - Spakene er `CONFIG.level` (`square`), `CONFIG.upgrades.equalOdds` og `CONFIG.botTest`.
- **De beste 10 %** ligger på 14,8–14,9 min. Det er i øvre del av målet (12–15), og en veldig god spiller ryker
  rundt 15.

**Alle tall som er endret:**

| Hvor | Før | Etter | Hvorfor |
| --- | --- | --- | --- |
| `limits.weaponLevel` | – | 9 | Seksjon 1 |
| `upgrades.combinationAfter` | 10 | 8 (= nivå 9, regnes ut) | Seksjon 1 |
| `upgrades.equalOdds`, `repeatRedraws` | – | true, 6 | Seksjon 4 |
| `level` (erfaringskurven) | 20 + 10·n + 1,2·n² | 15 + 6·n + 2,2·n² | Raske nivåer tidlig, færre midt i: nivåopp ca. hvert 20. s ved minutt 8, senere kombinasjoner |
| `scaling.frustrationPerMin` | 0,15 | 0,10 | Færre nivåer midt i runden må veies opp, ellers rakk ikke boten første boss |
| `spawn.rate` ved 5 og 10 min | 5 / 13 per s | 4,2 / 10,5 per s | Samme grunn |
| `capture.radius` | 40 | 70 | Seksjon 3 |
| `tickets.staleXp` | – | 0,7 | Seksjon 6 |
| Fjernstyring `help` | 20 | 28 | Nivå 9 var 55 % av snittet |
| Teams-varsel `help` | 26 | 32 | 72 % |
| Oppdateringsstrålen `help` | 10 | 13 | 70 % |
| Ctrl+Z `help` | 14 | 12 | 178 % |
| Toner-kast `help` | 15 | 13 | 161 % |
| Ping-pong `help` | 30 | 38 | 66 % |
| Livvakten `help` | 26 | 34 | 71 % |
| Full omstart | radius 72, help 30 | radius 86, help 34 | Kombinasjonen tar ikke flere kort nå; svak i rundene |
| Tofaktor `help` | 34 | 29 | Sterkest i rundene |
| Kabelkaos | lengthPx 80, help 34 | 96, 40 | Svak i rundene |
| Domene-admin | hits 7, help 60 | 8, 70 | 63 % |
| Musematta | track 60, help 30 | 72, 38 | 80 % |
| Ctrl+Alt+Del | radius 90, help 30 | 108, 45 | Knapt sterkere enn Ctrl+Z på nivå 9 |
| Tvungen oppdatering | help 18, tick 0,45 | 48, 0,4 | 33 % |
| Allmøte på Teams `help` | 50 | 58 | 40 % |
| Neste generasjons brannmur | – | help 20, lengthPx 150, duration 5 | Ny |

Hvorfor kombinasjonene og den andre utviklerens våpen er justert:
- Kombinasjonene var laget som et utgangspunkt som skulle vokse med flere kort (versjon 6). Nå er de endelige, så
  flere av dem var knapt sterkere enn våpenet på nivå 9.
- Nivå 9-tallene til flere våpen skilte seg ut med mer enn ±30 %.
- Ingen passiver er endret.

**Ytelse:**
- Debug-panelet har fått «Stresstest-serie». Den kjører alle 13 kombinasjonene (fire om gangen), The Matrix, hver
  av de fire bossene og en punkt-hendelse med lunsjrush og partnermøte. Hvert scenario går 60 sekunder med maks
  advokater, og hovedtesten med Matrix og Anonymous går i 5 minutter.
- Serien måler FPS, frametid (snitt og verste), antall hakk over 16,7 ms og minne.
- **Ikke kjørt i denne versjonen.** Stresstest-serien er bygget og hvert scenario er sjekket for å sette seg opp
  uten feil, men selve målingen er hoppet over etter avtale med oppdragsgiver. Kjør den med `?debug&utenGPU` og
  knappen «Stresstest-serie», med nettleservinduet synlig. Resultatet kommer i konsollen. Siste målte stresstest
  (versjon 7.1, samme tunge bygg som hovedtesten) ga snitt 116 FPS, laveste 75 FPS og flat minnebruk.
- Det nye i 7.2 legger ikke til nye partikler eller effekter som tegnes hver frame. Den blå brannmuren er ferdigtegnet
  som de andre, og butikken er en del av det ferdigtegnede kartet. Forventet ytelse er derfor som i 7.1, men det er
  ikke målt.

## Versjon 7.1 – 27. november 2026 (Kristensens endringsprompt 5)

Bygget på versjon 7.0.1. Det den andre utvikleren har laget (versjon 5–6.1), er ikke endret, med det ene uttrykkelige
unntaket for Post-it-blokk (se «Konflikter»).

### Konflikter og avvik, og hvordan de er løst
1. **Post-it-blokk** (versjon 6.1) fikk lappene til å ligge 2 sekunder lenger per nivå. Som endringsprompten sier, gir
   den nå 2 sekunder lenger **full poengverdi** per nivå (samme tall). Hele forfallet, gulningen og sammenslåingen
   flyttes med, og lapper som allerede ligger ute, får den nye perioden. Navn, ikon og utseende er uendret. Kortet
   sier «Lappene gir full poengverdi i 2 sekunder lenger», og raden i «Dine tall» heter «Full poengverdi på lapper».
2. **Andre ting som påvirket hvor lenge lappene lå:** `CONFIG.tickets.lifetime` og `blinkTime` er fjernet (lappene
   forsvinner ikke og blinker ikke). Den gamle sammenslåingen over 400 lapper (versjon 4) er erstattet av saksbunkene
   og taket på 250. Tellingen av tapte lapper (`ticketsLost`) er fjernet, og slutt-skjermen viser i stedet hvor mange
   lapper du plukket og hvor stor andel som var nye. Lappemagneten ved nivåopp (6.1) og «Gratis lunsj!» (6) er
   uendret. Ingen karakterbonus eller annen passiv påvirket levetiden.
3. **Sky-synk og «drop-strømmen».** Endringsprompten sier at Sky-synk skal plasseres fra drop-strømmen. Den strømmen
   bestemmer også Ny PC, helsekjeks og pakker fra partnere. Bruker Sky-synk den, ville alle disse fått nye tidspunkter.
   Sky-synk har derfor sin egen strøm i «Dagens vakt» (`sky`). Den er like fast og lik for alle, og plasseres på samme
   måte som energidrikken.
4. **Hendelsene fra versjon 6** (lunsjrush, partnermøte, kaffepause …) er uendret. Punkt-hendelsene har sin egen
   strøm (`punkt`), teller ikke med i minstegapet på 25 sekunder mellom de gamle hendelsene, og «hendelser på
   kontoret» på slutt-skjermen teller fortsatt bare de gamle.
5. **Kartet:** ingenting er flyttet eller fjernet. Jacobs pult og pingpongbordet er lagt til på tomme plasser, og
   møterommet er det venstre av de to møterommene som fantes fra før.
6. **Erfaringskurven er ikke endret.** Se «Balansering» under.

### 1. Ticket-lappene går ut på dato i stedet for å forsvinne
- Lappene blir liggende til de plukkes opp, og erfaringen er alltid full.
- Poengene er fulle i 10 sekunder, synker jevnt til 25 % ved 30 sekunder og blir liggende der. Poengene regnes ut i
  det lappen når spilleren.
- Lapper eldre enn perioden er gulnet papir med et eselsøre. Blinkingen er fjernet.
- **Saksbunker:** gamle lapper i samme rute på 40 × 40 piksler slås sammen to ganger i sekundet til én bunke med
  samlet erfaring og samlet gjenværende poengverdi. Bunken er en stabel i tre størrelser (2, 6 og 15 lapper).
- **Tak:** maks 250 lapper og bunker. Over taket går nye lapper inn i nærmeste bunke innen 160 piksler, ellers i
  nærmeste lapp. Testet: 600 lapper gir 250 objekter, 6 000 av 6 000 erfaring er med, og poengene i bunkene etter 60
  sekunder er nøyaktig 25 %.
- **Sky-synk:** en ny pickup (sky med synk-pil), første gang ved 4:00, så hvert 90. sekund, maks én, minst 900
  piksler unna. Den vises med eget sky-symbol på minikartet og en grønn pil i kanten. Alle lapper og bunker på
  kartet kommer til spilleren på 1,5 sekunder (målt: 1,52 s).
- **Post-it-blokk:** se «Konflikter», punkt 1.

### 2. Nytt utseende på Livvakten og Shopkeeperen
- **Livvakten:** lys hud, fullt, kort og velstelt skjegg (kinn, hake og overleppe), litt tynt hår på toppen og blå
  genser med kort glidelås i halsen. Solbrillene og øreproppen med spiralledning er beholdt.
- **Shopkeeperen:** svart hettegenser med den store hvite «A»-en. Hetta dekker mesteparten av ansiktet: bare nedre
  del og det brune skjegget synes, aldri øynene, og litt brunt hår stikker fram under kanten. Alle rødlige farger er
  byttet til brunt. Ikonet til passiven er tegnet på nytt.
- I The Matrix har begge svarte frakker og svarte solbriller. Shopkeeperen beholder hetta, og brillene synes under
  kanten. Det nye utseendet brukes overalt: i spillet, på ikonene, på kortene, på oppslagstavla, i The Matrix og i
  animasjonen.
- Effekter, størrelser, animasjoner og tall er uendret.

### 3. Nye bilder for Johannes (karakter 3)
`figur_person3.png` (32 × 32) og `portrett_person3.png` (64 × 64) er byttet med de nye bildene med ugle, og brukes
piksel for piksel. Den nye figuren er identisk med den gamle bortsett fra ugla på skulderen (rad 12–18), og beina
(rad 27–30) er uendret. Gangsyklusen lages fortsatt fra fila: bare beina og føttene endres, og ugla følger hoppet.
Det er sjekket i nettleseren at hode, overkropp og ugle er identiske med originalen i alle fire gangbildene.
Spritene bygges fra filene ved hver lasting, så det ligger ingen gamle versjoner igjen. Treffboksen er den samme som
for de andre (`CONFIG.player.radius`).

### 4. Tilfeldige hendelser: ta et punkt på kartet
- **Hendelsene:** Snacks på Jacobs (+15 maks energi og 30 energi), Spille pingpong (+8 % hjelp på alle våpen) og
  Møterommet (+7 % bevegelseshastighet). Alle gir +1 nivå med en gang, og hver kan skje maks 2 ganger per vakt.
- **Stedene:** Jacobs pult med navneskilt og snacksskål (nederst, mellom resepsjonen og sofakroken), et pingpongbord
  (sosialt hjørne under kantina) og det venstre møterommet. De ligger 950–1 800 piksler fra hverandre.
- **Tidspunkt:** første rundt 1:30 (± 15 s), så ca. hvert 2. minutt, fra egen strøm (`punkt`). Aldri under en boss
  eller mindre enn 60 sekunder før en, og aldri to samtidig.
- **Gangen i en hendelse:** banner og lyd, sikte på minikartet og gul pil med ikon. Spilleren har 45 sekunder og en
  liten nedtellingsboks under poengsummen. En sirkel på 40 piksler må holdes i 8 sekunder. Ute av sirkelen synker
  fremdriften med 0,5 per sekund, og står en advokat i den, stopper fremdriften («Opptatt!», rødt). Første gang
  spilleren går inn, kommer en ekstra flokk fra tre retninger.
- **Belønning:** bonustekst og et gratis nivå. Bonusene vises som ikoner med antall (×2) etter våpnene nederst, og
  slutt-skjermen viser hvor mange hendelser du klarte.
- **Debug:** knappene «Snacks på Jacobs», «Spille pingpong», «Møterommet» og «Sky-synk».
- Alle tall og tekster står i `CONFIG.capture`.

### Balansering
Simulatoren (`--statistikk`, 10 dager × 4 karakterer). Nivåopp-tempoet er målt for ekspertrobotene:

| | Versjon 7.0.1 | 7.1 uten punkt-hendelser | 7.1 |
| --- | --- | --- | --- |
| God, planlagt (median) | 10,0 min | 11,1 min | 8,5 min |
| Ekspert (median / 75 % / maks) | 10,8 / 14,7 / 16,7 min | 14,2 / 15,0 / 16,2 min | 14,0 / 14,9 / 17,7 min |
| Sparket (ekspert) | 1 av 40 | 0 av 40 | 0 av 40 |
| Nivåopp, ekspert 5–7 / 7–9 / 9–12 min | hvert 15. / 13. / 16. s | 13. / 12. / 13. s | 14. / 11. / 13. s |

- At lappene ikke forsvinner, gir ekspertrobotene klart lenger runder (median 10,8 → 14,2 min). Det ligger rundt 15
  minutter, så **erfaringskurven er ikke endret**.
- Punkt-hendelsene er en reell risiko: robotene som går for dem, ryker litt tidligere i snitt (spesielt de nest beste,
  som går gjennom flokkene). De som klarer alle seks, er tydelig sterkere (beste runde 15:50 med 6 av 6).
- Robotene samler lapper mye bedre enn mennesker, så de går opp i nivå oftere (hvert 11.–14. sekund) enn målet for
  en god spiller (hvert 20.–30. sekund ved 8 minutter). For å måle ekte spillere viser debug-overlegget nå
  nivåopp-tempoet de siste 2 minuttene. Blir mennesker for raske eller trege, justeres `CONFIG.level`.
- Våpnene er ikke endret (`measure-weapons` gir samme tall som i 7.0).

### Ytelse
Stresstesten (5 minutter, `?debug&utenGPU`, programvarerendering, 400 advokater, fire kombinasjoner med The
Matrix og Anonymous ute hele tiden) ga snitt 116 FPS og laveste 75 FPS. Hver frame tok 0,2 ms oppdatering og
2,2–3,2 ms tegning, på full kvalitet hele tiden. Minnet var flatt (5,1 MB ved start, mellom 5,9 og 8,6 MB underveis,
8,2 MB ved slutt). Lappene holdt seg under taket: midt i testen lå 1 818 lapper som 240 objekter, 102 av dem bunker.
Sammenslåingen kjører to ganger i sekundet, og sjekken av punktet går gjennom advokatene én gang per oppdatering,
bare mens en hendelse pågår.

Determinismesjekkene i simulatoren er grønne (to like runder, Dobbel skjerm og annet utseende), og typesjekken har
de samme fire gamle advarslene i `js/input.js` som før.

## Versjon 7.0.1 – 26. november 2026
- Boss 3 heter nå **Anonymous** i spillet («Anonymous og venninnene har ankommet!», «ANONYMOUS» på pila og
  klokka). Utseende, replikker og angrep er uendret. I koden heter hun fortsatt `frida` (`CONFIG.bosses.frida`,
  `js/frida.js`), så Fiske-Frida i versjon 7.0 under er samme boss.

## Versjon 7.0 – 26. november 2026 (Kristensens endringsprompt 4, bygget på versjon 6.1)

Bygget videre på versjon 6.1 (den andre utviklerens grein). Det han la til, er ikke endret, fjernet eller
rebalansert, med unntakene som står under «Konflikter». Versjon 4.1 (stillestående mini-printere og
oppdragsgivers karakterbilder, laget på `main` før 6.1 var kjent) er flettet inn og tilpasset systemet i versjon 6.

### Konflikter med versjon 5–6.1, og hvordan de er løst
1. **«Maks våpennivå 9» og «kombinasjoner krever nivå 9».** I versjon 6 har våpnene ikke nivåer: hvert kort gir én
   oppgradering uten tak, og en kombinasjon krever 10 oppgraderinger + riktig passiv. Et nivåtak på 9 ville betydd å
   skrive om hele oppgraderingssystemet. Det er derfor ikke innført. Kravet «litt senere kombinasjoner» er allerede
   oppfylt (10 oppgraderinger ≈ «nivå 11»). Passord-reset (maks 24 hopp) og Skytsengelen (maks 6 per kast, 12
   samtidig) har allerede høyere tak enn «nivå 9» (11 hopp, 3 per kast og 7 samtidig), så tallene er ikke endret.
   Ping-pong og Livvakten har fått nivåtabellene fra endringsprompten som vekstregler, og The Matrix og Ping of Death
   krever 10 oppgraderinger, som de andre kombinasjonene. Passive har fortsatt maks nivå 5.
2. **Skytsengelen.** Mini-printerne i 6.1 tuslet mot advokatene og hjalp alle i en radius med papirsalver (regelen
   `burst`). Seksjon 1 sier eksplisitt at de skal stå stille og skyte papirark, så det er endret: `burst` betyr nå tid
   mellom arkene (0,3 s, med gulv 0,15 s), og `radius` (salveradius) er byttet med `range` (rekkevidde 60 piksler,
   +9 per steg, maks 130). De andre reglene (antall per kast, maks samtidig, intervall, levetid) er uendret. Hjelpen er
   justert så våpenet måler det samme som i 6.1 (+16: 1027 mot 1034, kombinasjon: 2108 mot 2150).
3. **«Brannmur»** er allerede navnet på en passiv (unnvikelse). Livvaktens flammelinje heter også brannmur i
   teksten, men våpenet heter Livvakten (`bodyguard`), så ingenting kolliderer.
4. **Joggesko** var ikke brukt i noen kombinasjon, så Ping of Death bruker Joggesko som ønsket.
5. **Klassepassivene** Kastekurs og Sommervikar lister våpnene i klassen sin. Teksten har fått Ping-pong og Livvakten
   lagt til (effekten er uendret).
6. **Bossenes frustrasjon** ble hevet i versjon 5. Fiske-Frida har samme tall som bossen hun erstatter (6 600).

### 1. Skytsengelens mini-printere står stille
Fra versjon 4.1: printerne lander der advokaten stod, står helt stille, skyter et papirark mot nærmeste advokat
innenfor 60 piksler hvert 0,3. sekund, og forsvinner etter ca. 4 sekunder i en papirsky. Landingshopp, støvsky,
ark som mates ut og en svak rekkeviddesirkel. Himmelsk serviceavtale står også stille og avslutter med konfetti.

### 2. Oppdragsgivers bilder av karakterene
Fra versjon 4.1: de 8 PNG-filene ligger i `assets/karakterer/` og brukes piksel for piksel med heltallsskalering
og nærmeste nabo. Gangsyklusen endrer bare beina og føttene (hopp på 1 piksel), venstre er speilet, og effekter
legges oppå. Topplisten bruker 32 × 32-figuren. De gamle spritene og portrettene er fjernet. Johan er tegnet i
samme stil. Forhåndsvisningen (`?debug=karakterer`) viser de fire, Johan og nå også Fiske-Frida med venninnene.

### 3. Nivå 9
Se «Konflikter», punkt 1.

### 4. Nytt våpen: Ping-pong
Spretter mot skjermkantene og ytterveggene, blir 6 % raskere og gir 10 % mer hjelp per sprett (tak +60 %, høyere
med oppgraderinger), går gjennom advokatene (samme ball maks hvert 0,5. sekund per advokat) og forsvinner etter et
fast antall sprett. «PING»/«PONG» annethvert sprett (bare når det er få baller) og «pok» når lyden er på. Retningen
kommer fra en ny strøm i «Dagens vakt» (`pingpong`). **Ping of Death** (+ Joggesko): ballen deler seg ved hvert
sprett (maks 12) og etterlater et glødende spor. Ballene bruker objektpoolen.

### 5. Nytt våpen: Livvakten
Følger spilleren og lager en brannmur av animerte flammer 30 piksler unna, på tvers av den tetteste flokken (eller
de 2–3 tetteste). Hjelp hvert kvarte sekund og 30 % sinking (opptil 50 %), blokkerer ingenting og skader aldri
spilleren. Hengelåser, enere og nuller stiger opp fra gløden. Maks 3 brannmurer samtidig, likt for alle.

### 6. Shopkeeperen
Sertifisering heter nå Shopkeeperen, med nytt ikon (svart genser med hvit «A») og en liten figur som følger
spilleren. Effekten er uendret. Tvungen oppdatering krever Oppdateringsstrålen + Shopkeeperen.

### 7. The Matrix
Tilbys som eget kort med grønn kode-ramme når Skytsengelen (10 oppgraderinger eller kombinert), Livvakten (10
oppgraderinger) og Shopkeeperen er samlet. Slår sammen engelen og livvakten (frigjør én våpenplass), spiller en
animasjon på 2,5 sekunder mens spillet står på pause (kan hoppes over, følger reduserte blinkeffekter, påvirker
ikke tiden eller «Dagens vakt»), og gir grønne mini-printere og brannmurer, kode-regn hvert 12. sekund (litt hjelp
til alle på skjermen) og bullet time (advokater, bosser og fiendeprosjektiler 50 % saktere i 3 sekunder; bossens
nedtelling går som normalt). Egen grønn ramme på oppslagstavla, og nevnt på slutt-skjermen. Bruker spillets egen
pikselfont – ingen logo, skrifttype eller figurer fra filmen.

### 8. Ny boss 3: Fiske-Frida og venninnene
Erstatter «Fristen er om 2 minutter!» (fjernet, nedtellingsklokka er beholdt for alle bossene). Fire angrep: «Klikk
på lenken!» (stiplet linje, kroken drar deg mot henne), silderegn (skygger, sild etter 1 sekund), videresendt
svindel-e-post (venninnene løfter mobilen, fisk i bølgete linje) og lokkemat (falsk drikk eller PC med fiskekrok,
kan avsløres på farge, krok og blink, aldri på minikartet, maks 3, borte når Frida er hjulpet). Venninnene har 15 %
av Fridas frustrasjon hver og gir ekstra poeng om de hjelpes for seg. Johans «Videresendt fra tidligere bosser» er
uendret (Nørdic og printeren).

### 9. Helsekjeks
Ca. 1 av 100 vanlige glade advokater legger igjen en kjeks (drop-strømmen): 5 energi, ingen sukkerkick, ligger i 10
sekunder og blinker de siste 3, maks 6 på kartet, samme plukkradius som lappene, svak varm glød, ikke på minikartet.
Partnerne (som allerede gir lapper og pakker), bossene, venninnene og hastesaken dropper ikke kjeks.

### Målinger
`tools/measure-weapons.js 16`:

| Våpen | +16 | Kombinasjon | Hjelp/s | I forhold til snittet |
| --- | --- | --- | --- | --- |
| Skytsengelen | 1027 | Himmelsk serviceavtale | 2108 | 95 % |
| Ping-pong | 855 | Ping of Death | 2312 | 104 % |
| Livvakten | 776 | The Matrix (med Skytsengelen og Shopkeeperen) | 2664 | 120 % |

De andre våpnene er uendret fra 6.1. The Matrix er med vilje litt sterkere enn en vanlig kombinasjon, siden den er
mye vanskeligere å få.

`tools/simulate.js x 25 --statistikk` (10 dager × 4 karakterer):

| Robot | Median | 25–75 % | Lengst | Sparket |
| --- | --- | --- | --- | --- |
| God, bygger bevisst | 10,0 min | 7,0–14,1 min | 15,5 min | 0 av 40 |
| Ekspert | 10,8 min | 7,1–14,7 min | 16,7 min | 1 av 40 |
| Ekspert, `--utennye` (uten Ping-pong og Livvakten i kortene) | 14,0 min | 8,2–15,0 min | 16,4 min | 1 av 40 |

De beste rundene ryker fortsatt rundt 15–17 minutter (veggen i overtid). Medianen er lavere enn i 6.1 fordi
robotene, som bygger etter en fast plan, får sjeldnere tilbud om sine planlagte våpen når det er to flere våpen i
bunken. Med de nye våpnene holdt utenfor er medianen 14,0 (6.1: 13,2). Fiske-Frida ble hjulpet på 12–24 sekunder
av robotene i prøverundene. Determinismen holder: to like runder gir samme resultat, også med Dobbel skjerm og annet
utseende.

**Stresstest** (`?debug&utenGPU`, minutt 15, 400 advokater, Tofaktor + Kontorprinteren + Ping of Death + The
Matrix, Fiske-Frida ute hele tiden, kjørt bilde for bilde i nettleseren): snitt 5,1 ms per bilde (oppdatering 0,3 ms,
tegning 4,8 ms), median 2,7 ms, p99 11,9 ms – godt under 16,7 ms for 60 FPS. 12 baller, 3 brannmurer og kode-regn
samtidig. Kode-regnet koster ikke målbart (3,08 mot 3,04 ms tegning med og uten). Minnet er flatt (5,6 → 5,3 MB).
Stresstesten bør likevel kjøres på en ekte kontor-PC før publisering.

## Versjon 6.1 – 26. november 2026 (endringsprompt 6: finpuss og gjenstander)

### 1. Ikoner som manglet
- Kaffemaskin, Mekanisk tastatur, Overtid, Hev-senk-pult og Brannmur (fra versjon 5) hadde aldri fått ikon, så
  kortene, ikonraden og «Dine tall» viste tomt. Alle 57 ikoner (våpen, kombinasjoner, passive, knapper) tegnes nå
  uten feil i en test med stubbet lerret, og sprite-settet (inkludert pakken og de røde kopiene) lages uten feil.

### 2. Seks nye gjenstander (28 passive)
- Sikkerhetskopi (overlever dødelige treff, maks 3), Takknemlige advokater (energi per hjulpet), Post-it-blokk
  (lappene ligger lenger), Bonusordning (+10 % poeng), Termos (bedre energidrikk) og Vaktmester (mindre treghet).

### 3. Tre nye effekter og flere regler
- Purring (10 % mer hjelp fra alt i 3 sekunder), Eskalering (+15 % mot partnere og bosser) og Innkalling (drar
  advokaten mot deg, bare våpen med rekkevidde). Ni effekter i alt.
- Nye regler: dytt (Full omstart), hoppetid (Passord-reset), bue (HDMI-kabelen), rekkevidde (Fjernstyring, som
  før var fast 330 px), pause per advokat (mus og Ctrl+Alt+Del), takt (strålen), styring (Teams) og papirsalver
  (Skytsengelen).
- Hjelp-kort vektes 2,5 ganger og antall-kort 1,5 ganger innenfor et våpen, ellers ble byggen utvannet av småregler
  (ekspertrobotenes median falt fra 12 til 8 minutter før vektingen, og er 13 etter).

### 3b. Trefftallet viser hele treffet
- Før viste tallet bare det advokaten trengte (overskytende hjelp ble kuttet), så et stort våpen så lite ut mot
  juniorfullmektiger. Nå vises hele treffet. Statistikken og måleverktøyet teller fortsatt bare det som trengtes.

### 4. Fem småting (egne forslag)
1. Nivåkø i overskriften ved nivåopp.
2. Banner 10 sekunder før hver boss.
3. Lappemagnet ved nivåopp og pakke.
4. Bygget på slutt-skjermen, og «Dine tall» i pausemenyen.
5. Innstillinger for trefftall og frustrasjonsbarer.

`tools/measure-weapons.js 16` (fordelt som kortene kommer: hjelp og antall oftest):

| Våpen | +16 | Kombinasjon | Hjelp/s | I forhold til snittet |
| --- | --- | --- | --- | --- |
| Skru av og på | 861 | Full omstart | 2681 | 121 % |
| Toner-kast | 1156 | Kontorprinteren fra helvete | 2888 | 131 % |
| Passord-reset | 767 | Tofaktor | 2927 | 132 % |
| HDMI-kabelen | 961 | Kabelkaos | 2100 | 95 % |
| Fjernstyring | 345 | Domene-admin | 2310 | 104 % |
| Trådløse mus | 971 | Musematta | 2442 | 110 % |
| Ctrl+Z | 1039 | Ctrl+Alt+Del | 1997 | 90 % |
| Oppdateringsstrålen | 556 | Tvungen oppdatering | 1295 | 59 % |
| Teams-varsel | 409 | Allmøte på Teams | 1331 | 60 % |
| Skytsengelen | 1034 | Himmelsk serviceavtale | 2150 | 97 % |
| Støydempende headset | 0 | Hjemmekontor | 0 | (forsvar – blokkerer treff) |

`tools/simulate.js x 25 --statistikk`: ekspert median 13,2 min (25–75 %: 5,8–14,4, lengst 17,3, 1 av 40 sparket).
Bygget til robotene er enda litt bedre enn før (gjenstandene hjelper), så veggen i overtid tar dem litt senere.

## Versjon 6.0 – 26. november 2026 (endringsprompt 5: oppgraderinger uten tak)

Våpnene har ikke lenger nivåer. Hvert kort gir én bestemt oppgradering, kortene har sjeldenhet, flaksen avgjør hvor
langt du kommer, og vanskeligheten stiger lineært med hendelser som gir variasjon.

### 1. Oppgraderinger uten tak
- **Ett kort = ett steg.** «Trådløse mus: +1 mus (3 → 4)», «Toner-kast: +4,5 hjelp per treff (15 → 19,5)», «Passord-reset:
  Kortere tid mellom aktiveringer (1,05 s → 0,94 s)». Kortet viser alltid tallet før og etter. Et våpen kan ta
  så mange oppgraderinger du rekker. Hjelpen vokser lineært (`pct` av grunntallet per steg), intervallene har
  gulv, og alle antall (mus, kassetter, hopp, treff) har et tak av hensyn til kontor-PC-ene.
- **Reglene** står i `growth` på hvert våpen i `CONFIG.weapons`, som før, men uten nivålister. `weaponStats()` i
  js/weapons.js regner ut tallene fra grunntall + oppgraderingene (`w.up`) når noe endrer seg, aldri per bilde.
- **Kombinasjonen** krever 10 oppgraderinger pluss riktig passiv, og er et nytt utgangspunkt som er tydelig
  sterkere (1,5–3 × målt). Oppgraderingene etterpå vokser videre fra den. Kombinasjonenes tall er justert ned
  fra versjon 5, siden de ikke lenger er et sluttpunkt.
- **Effekter** (sjeldne kort): Gjennomtrengende, Sprut, Venter på IT, Saken ligger i køen, Avvist og Ekstra
  kaffe. Hvert våpen har en liste over hvilke det kan få. De er koblet inn ett sted (`help()` i js/enemies.js
  og prosjektilenes `through`), aldri i tegnekoden.

### 2. Kortnivåer og flaks
- **Fire nivåer:** grå = vanlig (1 steg), grønn = uvanlig (2), blå = sjelden (3, og effektene), oransje =
  legendarisk (5, eller to effektnivåer). Sjansene er 68/23/7/2 %. Kortene har farget stripe og ramme.
- **Hesteskoen** erstatter Kontorlotteriet: +25 % flaks per nivå (alt over vanlig ganges med 1 + flaks) og +12 %
  sjanse for et fjerde kort.
- **Nytt utvalg (R)** og **Fjern kortet (✕, eller B + tallet)**: ett av hvert fra start, ett til per hjulpet boss.
  Fjernede kort kommer aldri igjen den vakta.
- **Kortene vektes** slik at oppgraderinger til våpen du har kommer oftest, og nye våpen 2,5 ganger så ofte mens
  du har færre enn to.

### 3. Pakke fra leverandøren og partnernes lapper
- Hver hjulpet boss legger igjen en pakke (3 våpenoppgraderinger, minst uvanlige; Johan 5). En hjulpet partner
  gjør det i 2,5 % av tilfellene (1 oppgradering). Pakken åpnes med en egen skjerm som viser hva den inneholdt.
  Gull pil mot pakken når den er utenfor skjermen.
- Partnerne legger igjen 1–5 ticket-lapper (halv verdi hver) i stedet for én.

### 4. Klassepassive
- Hvert våpen har en klasse: prosjektil, kjede, område eller hjelper. Fire nye passive gir +15 % hjelp per nivå
  for én klasse: Kastekurs, Nettverkssertifisering, Åpent landskap og Sommervikar. 22 passive i alt.

### 5. Lineær vanskelighet med hendelser
- **Kurven er en rett linje:** frustrasjon 1 + 0,15 × (minutter − 3), skade +6 % per minutt, fart +3 % per minutt.
  Overtid fra 12:30 med × 1,8 per minutt og +22 % fart per minutt – det er veggen.
- **Faste hendelser** på hver vakt: Lunsjrush (2:30, 7:30, 12:30), Printerkø (4:30, 9:30, 14:30) og Partnermøte
  (7:30, 13:30). **Sjeldne hendelser** trekkes én gang i minuttet fra sin egen strøm: Kaffepause, Gratis lunsj
  og Serverkrasj. Alle vises som banner med forklaring. Minst 25 sekunder mellom to hendelser, og de faste venter
  mens en boss er ute.
- Trådløse mus starter med tre mus (var to), så musekarakteren ikke ryker i det første rushet.

### 6. Synlighet
- **Fiendtlige prosjektiler blinker rødt** (annethvert tidels sekund tegnes en rødtonet kopi). Med reduserte
  blinkeffekter er de rødtonet hele tiden i stedet.
- **Dine tall** viser nå også hjelp per klasse, flaks, fjerde kort, nytt utvalg og fjerninger igjen, og hvert våpen
  med alle tallene sine, antall oppgraderinger, hvor langt det er til kombinasjonen og effektene.
- Ikonraden nederst viser antall oppgraderinger per våpen. Slutt-skjermen teller pakker, oppgraderinger og hendelser.

### 7. Ytelse og determinisme
- Ingen nye objekter per bilde: de røde kopiene lages én gang, effektene er tall på våpenet, prosjektilene peker
  på våpenets effektobjekt. Sprut bruker en egen liste og hjelper maks 6 naboer, uten rekursjon.
- To nye strømmer i «Dagens vakt»: `pakke` og `hendelser`. Simulatoren bekrefter at to like runder gir samme
  resultat, også med Dobbel skjerm og annet utseende.

`tools/measure-weapons.js 16` (hjelp per sekund, 150 advokater 40–300 px rundt spilleren, 16 oppgraderinger jevnt fordelt):

| Våpen | +16 | Kombinasjon | Hjelp/s | I forhold til snittet |
| --- | --- | --- | --- | --- |
| Skru av og på | 945 | Full omstart | 2306 | 133 % |
| Toner-kast | 1082 | Kontorprinteren fra helvete | 2378 | 137 % |
| Passord-reset | 731 | Tofaktor | 2781 | 160 % |
| HDMI-kabelen | 1189 | Kabelkaos | 1635 | 94 % |
| Fjernstyring | 512 | Domene-admin | 1841 | 106 % |
| Trådløse mus | 687 | Musematta | 1537 | 88 % |
| Ctrl+Z | 898 | Ctrl+Alt+Del | 1537 | 88 % |
| Oppdateringsstrålen | 482 | Tvungen oppdatering | 820 | 47 % |
| Teams-varsel | 407 | Allmøte på Teams | 1186 | 68 % |
| Skytsengelen | 993 | Himmelsk serviceavtale | 1361 | 78 % |
| Støydempende headset | 0 | Hjemmekontor | 0 | (forsvar – blokkerer treff) |

`tools/simulate.js x 25 --statistikk` (10 dager × 4 karakterer):

| Robot | Median | 25–75 % | Lengst | Sparket |
| --- | --- | --- | --- | --- |
| God, bygger bevisst | 10,0 min | 5,8–14,7 min | 17,5 min | 1 av 40 |
| Ekspert | 12,1 min | 6,4–15,0 min | 18,1 min | 1 av 40 |

Medianen for ekspertene ligger altså ved Johan (12:00), som ønsket: om du kommer dit og videre, avgjøres av byggen
og flaksen med kortene. Veggen i overtid tar nesten alle mellom 15 og 18 minutter. Robotene bygger dårligere enn
et menneske og unngår skade dårligere, så forvent at folk ligger rundt det samme.

### Antakelser
- «Hver runde skal føles litt annerledes» er løst med hendelsene, men innenfor «Dagens vakt»: samme dag og samme
  valg gir fortsatt samme runde (topplisten må være rettferdig). Forskjellen mellom dager er større enn før.
- Kombinasjonene nullstiller oppgraderingene (de er bakt inn i kombinasjonens tall). Alternativet – å legge dem
  oppå – ga 6–10 × hopp og ble forkastet.
- Pakker fra partnere er sjeldne (2,5 %) med vilje: med 8 % snøballet alle gode runder til 20 minutter.
- Stresstesten (`?debug&utenGPU`) er ikke kjørt i denne omgangen (ingen nettleser i arbeidsmiljøet).

## Versjon 5.0 – 26. november 2026 (endringsprompt 4: Brotato-retning)

Spillet er fortsatt én sammenhengende vakt som blir vanskeligere og vanskeligere (ingen butikk, ingen runder), men
oppgraderingene er dypere, alt er synlig, og alle våpen sikter selv.

### 1. Alle våpen sikter på nærmeste advokat
- **Toner-kast, HDMI-kabelen og Oppdateringsstrålen** siktet før dit du gikk. Nå sikter de på nærmeste advokat
  (strålen følger den mens den varer). **Fjernstyring** tok tilfeldige advokater på skjermen, nå de nærmeste.
  Passord-reset, Ctrl+Z, Teams-varsel og Skytsengelen siktet på nærmeste fra før. Puls og mus er områdevåpen.
- **Nytt oppslag i rutenettet:** `Grid.nearest()` i js/utils.js går ut i ringer fra punktet og stopper så snart
  det beste treffet er nærmere enn neste ring kan være. Det koster noen få celler også med 400 advokater, og
  lager ingen objekter. Alle våpen bruker samme funksjon (`closest()` i js/weapons.js).

### 2. Tolv nivåer per våpen, laget av vekstregler
- **Nivåtaket er 12** (var 8). Kombinasjonen krever nivå 12 pluss riktig passiv, som før.
- **Hvert våpen har `base` (nivå 1) og `growth`** i `CONFIG.weapons`, og `buildLevels()` nederst i js/config.js
  lager de tolv nivåene og kortteksten. Eksempler: Trådløse mus får +1 mus annethvert nivå (2 → 8, 12 som
  kombinasjon), større bane og raskere rotasjon hvert nivå. Toner-kast får +1 kassett hvert tredje nivå (2 → 6).
  Passord-reset +1 hopp per nivå (3 → 14). Teams-varsel +1 varsel annethvert nivå (1 → 7). Fjernstyring +1 treff
  annethvert nivå (1 → 7). Skytsengelen flere mini-printere (2 → 5 samtidig). Headsetet får 2 ladninger fra nivå 7.
- Kortteksten lages av det som faktisk endret seg: «+1 mus, større bane, raskere rotasjon, +12 % hjelp.»
- `CONFIG.newWeapons` er tom (beholdt for verktøy); alle våpen står i `CONFIG.weapons`.

### 3. Frustrasjonsbarer og trefftall
- **Bar over hodet** på hver advokat som er skadet og ble hjulpet i løpet av de siste 1,5 sekundene (2 piksler høy,
  12 brede). Posisjonene samles i ett pass og fylles i to, så fyllfargen byttes to ganger uansett antall barer.
- **Trefftall** stiger og blekner over advokaten, med et 8 × 8-ikon av våpenet. Kritiske treff er gule. Treff på samme
  advokat innen 0,25 sekunder slås sammen til ett voksende tall (ingen tallsky fra kjeder og mus). Maks 120 tall
  samtidig. Sifrene kopieres fra et ferdiglaget ark – ingen tekstbehandling eller strenger per bilde.
- **Automatisk kvalitet:** middels skrur av ikonene, lav skrur av tall og barer (partnerne beholder baren).

### 4. Seks nye passive og «Dine tall» ved nivåopp
- **18 passive, maks 8 samtidig** (var 12 og 6). Nye: Kaffemaskin (+5 % kritisk sjanse, kritisk = 1,5 × hjelp),
  Mekanisk tastatur (+25 % kritisk hjelp), Overtid (+15 % hjelp, −4 % fart), Hev-senk-pult (+0,35 energi/s),
  Brannmur (+6 % unnvikelse, maks 30 %, «Unngikk!»), Kontorlotteriet (+20 % sjanse for et fjerde kort).
- Kritiske treff og unnvikelse har egne tilfeldighetsstrømmer i «Dagens vakt».
- **Kortene vektes:** våpen du har, kommer 2,5 ganger så ofte som nye, passive du har 1,5 ganger. Da kan du bygge.
- **«Dine tall»** under kortene: 17 tall (hjelp, kritisk, intervall, område, fart, varighet, prosjektiler, dobbel
  aktivering, energi, regenerering, skadereduksjon, unnvikelse, bevegelse, plukkradius, erfaring, fjerde kort) og
  alle våpen og passive med nivå. Tast 4 velger det fjerde kortet.

### 5. Partnere (eliter)
- Fra minutt 5: 1 % sjanse per advokat, +0,6 prosentpoeng per minutt, maks 8 %, maks 4 samtidig. Aldri avsendere.
- 6 × frustrasjon, 1,6 × skade, 0,85 × fart, 12 × poeng, litt større. Gullkrone, bred bar som alltid vises, og
  egenskapen som tekst over baren.
- **Partner-aura:** andre advokater innen 70 piksler tar halv hjelp (gul ring). **Delegerer:** tre juniorer når den
  er hjulpet. **Har hastverk:** «!» i 0,5 sekunder, så 0,6 sekunders spurt (3,2 × fart) mot der du stod.
- Slutt-skjermen teller partnerne. Debug-knapp «Partner».

### 6. Vanskelighet
- **Ingen advokat dør av ett treff i starten:** juniorfullmektig 18 frustrasjon (var 10), seniorpartner 140 (80),
  printerentusiast 60 (35), «Haster!»-avsender 50 (30), hastesak 220 (150). Startvåpnene gir 11–18 hjelp, så det
  er to treff på en junior.
- **Kurven:** +9 % frustrasjon per minutt etter minutt 3 (var +8 %), +7 % skade per minutt (6 %), +3 % fart (2,5 %).
  Overtid fra 13:00 er uendret – runden går «mot uendelig», men ingen overlever den.
- **Bossene** har 1,5 × frustrasjon (1 300 / 3 400 / 6 600 / 9 800), siden våpnene vokser lenger.
- **Raskere levling** (10 + 1,2 per nivå i stedet for 13 + 1,5), fordi det er 88 oppgraderinger å kjøpe mot 62.
- Topplistens tak på poeng per sekund er hevet til 9 000 (partnerne gir store lapper).

`tools/measure-weapons.js` (hjelp per sekund, 150 advokater 40–300 px rundt spilleren):

| Våpen | Nivå 12 | Kombinasjon | Hjelp/s | I forhold til snittet |
| --- | --- | --- | --- | --- |
| Skru av og på | 1129 | Full omstart | 1269 | 102 % |
| Toner-kast | 1444 | Kontorprinteren fra helvete | 1271 | 102 % |
| Passord-reset | 672 | Tofaktor | 1268 | 101 % |
| HDMI-kabelen | 1037 | Kabelkaos | 1255 | 100 % |
| Fjernstyring | 523 | Domene-admin | 1238 | 99 % |
| Trådløse mus | 903 | Musematta | 1269 | 101 % |
| Ctrl+Z | 1118 | Ctrl+Alt+Del | 1241 | 99 % |
| Oppdateringsstrålen | 481 | Tvungen oppdatering | 1249 | 100 % |
| Teams-varsel | 472 | Allmøte på Teams | 1254 | 100 % |
| Skytsengelen | 833 | Himmelsk serviceavtale | 1183 | 95 % |
| Støydempende headset | 0 | Hjemmekontor | 0 | (forsvar – blokkerer treff) |

`tools/simulate.js --statistikk` (10 dager × 4 karakterer):

| Robot | Median | 25–75 % | Lengst | Sparket |
| --- | --- | --- | --- | --- |
| God, bygger bevisst | 7,0 min | 5,8–11,0 min | 14,3 min | 1 av 40 |
| Ekspert | 7,8 min | 5,6–11,1 min | 14,4 min | 0 av 40 |

I versjon 4 var medianene 9,4 og 10,1 minutter, så vakta er omtrent to minutter hardere for robotene. Uten partnere
(`--utenpartnere`) og uten bosser (`--utenbosser`) er medianen rundt ett minutt lenger hver. Robotene bygger
dårligere enn et menneske med 12 nivåer og 18 passive, så forvent at folk holder lenger.

### 7. Ytelse
- Ingen nye objekter per bilde eller per treff: barposisjoner i typed arrays, sifre fra ett ark, ikoner laget én gang,
  trefftall i den eksisterende effektpoolen med eget tak.
- Nærmeste-søket er billigere enn før (ringer i rutenettet i stedet for alle advokater innen rekkevidde).
- Partnerauraen koster maks 4 avstandssjekker per treff.
- Stresstesten (`?debug&utenGPU`, knappen «Stresstest») bør kjøres på en kontor-PC før publisering; den er ikke
  kjørt i denne omgangen (ingen nettleser i arbeidsmiljøet).

### Antakelser
- «Litt mer Brotato» er tolket som: statistikk-passive, synlige tall, kritiske treff, eliter og vektede kort – ikke
  butikk, runder eller materialer. Vakta er fortsatt én sammenhengende runde.
- Puls og mus er bevisst holdt som områdevåpen («sikter» ikke), siden de omgir spilleren.
- Partnerne kommer fra minutt 5 så den rolige starten beholdes. Flytt `elites.from` for å endre det.

## Versjon 4.0 – 25. november 2026 (endringsprompt 3)

### 1. Fire forskjellige bosser i fast rekkefølge, og «Du har fått sparken!»

| Tid | Boss | Nedtelling | Frustrasjon | Poeng |
| --- | --- | --- | --- | --- |
| 3:00 | Nørdic-konsulenten | 120 s | 850 | 2 500 |
| 6:00 | Multifunksjonsmonsteret | 120 s | 2 200 | 4 000 |
| 9:00 | «Fristen er om 2 minutter!» (med e-postvifta) | 120 s | 4 400 | 6 000 |
| 12:00 | Johan, siste boss | 150 s | 6 500 | 15 000 |
| 15:00, 18:00 … | Johan igjen | 150 s | × 1,5 per gang | × 1,4 per gang |

Felles for alle:
- **Obligatoriske.** Går nedtellingen ut, fryser spillet, bossen ser skuffet ut, og «DU HAR FÅTT SPARKEN!» vises. Slutt-skjermen får overskriften «Du har fått sparken!» og linjen «‹Boss› fikk deg sparket ved m:ss». Scoren kan sendes inn, og topplisten viser en liten flytteeske ved runden. Går energien tom først, er det vanlig game over.
- **Stor klokke øverst** mens bossen er ute (med navnet), i tillegg til klokka ved bossen. Den blir gul ved 30 sekunder og rød, blinkende og tikkende ved 10. Blinkingen følger innstillingen for reduserte blinkeffekter.
- **Egen introduksjon** med navn, replikk og egen lyd. Johan får en større intro: skjermen mørkner, og portrettet vises med «SISTE BOSS: JOHAN» og «Har du et lite minutt?».
- **Varsling.** Alle angrep varsles i 0,65 sekunder (positur, lys eller «!»), og Johans spurt viser en linje. Alle bossprosjektiler teller med i taket på 60.
- **Glad-animasjon** (tommel opp) og egen snakkeboble: «Sak lukket!», «Utskrift fullført», «Fristen ble holdt!» og «Bra jobba!».
- **Pilen og minikartet** gjelder for alle bossene. Pilen er merket NØRDIC, PRINTER, FRIST eller JOHAN.
- **Slutt-skjermen** viser alle bossene spilleren møtte, med små portretter, og hvem som ble hjulpet.

### 2. Nørdic-konsulenten (3:00)
- **Firmaet er oppdiktet:** «Nørdic», med egen logo (krøllparenteser rundt en N) i skoggrønt og lime, og en enkel pikselskrift. Ingen ekte navn, logo, fargeprofil eller skrifttype er brukt.
- **Utseende og tone:** headset, laptop og polo med «NØRDIC» på brystet. Han er vennlig og smiler.
- **«Du er nummer 47 i køen»:** ti noter ventemusikk i en ring. De sinker spilleren med 40 % i 2 sekunder og gir ingen skade.
- **«Saken er sendt videre»:** en ticket som deler seg i tre i en vifte.
- **«Vi ringer deg tilbake»:** han står stille i 3 sekunder og kan ikke hjelpes, maks én gang per 20 sekunder.

### 3. Multifunksjonsmonsteret (6:00)
- **Utseende:** stor printer på små bein, med sint ansikt på displayet, papirskuffer som klaprer og varsellamper.
- **Fargepatroner (CMYK):** lampene lyser i fire farger før fire patroner skytes ut. Landingsstedet er markert, og patronene blinker før de lander. Da blir de blekkdammer som sinker 30 %, i 4 sekunder, med maks 8 dammer samtidig.
- **«Utskriftsjobb på 400 sider»:** printeren rister og sender ut en strøm av ark i en sveipende bue i 2 sekunder.
- **«Papirstopp!»:** omtrent hvert 15. sekund står den fast i 3 sekunder, og «PAPIRSTOPP!» blinker. Da tar den dobbelt så mye hjelp.

### 4. Johan, siste boss (12:00)
- **Utseende:** laget fra bildet i samme stil som de spillbare karakterene, i dobbel størrelse. Han har kort, lysebrunt hår gredd opp og bakover, mørkegrå dressjakke over royalblå skjorte med åpen krage, og et varmt smil.
- **Animasjoner:** egne bilder for hvert angrep, et skuffet bilde (for sparken) og et portrett på 64 × 64. Han er godkjent i forhåndsvisningen (`?debug=karakterer`).
- **Angrep:**
  - Spurt mot der spilleren stod, med linje som varsel og ×1,6 skade.
  - Fem kalenderinvitasjoner, med et blinkende kalenderikon over hodet som varsel.
  - «Alle på møte!»: en ring av juniorfullmektiger med en tydelig åpning, maks én gang per 30 sekunder, innenfor taket på 400.
  - Fra halv frustrasjon også ticketen og patronene fra de tidligere bossene, sjeldnere enn hos dem.
- **Andre fase:** «Johan tar av seg dressjakka». Han går i skjorte, blir raskere og angriper oftere.
- **Johan igjen:** han kommer tilbake hvert 3. minutt etter 12:00. Ingen nye bosstyper etter ham.
- **Bildet** er bare brukt som forelegg og ligger ingen steder i prosjektet.

### 5. Passord-reset er et kjedevåpen, og Teams-varsel er målsøkende
- **Passord-reset:** nøkkelen hopper fra advokat til advokat innen 80 piksler, med 0,07 sekunder per hopp og en glitrende lysstripe etter seg. Hver kjede treffer hver advokat maks én gang. Antall hopp er 3 på nivå 1 og 10 på nivå 8, med +10 % hjelp på nivå 4 og 8.
- **Tofaktor:** to kjeder i hver sin retning, 16 hopp hver.
- **Teams-varsel:** målsøkende varsler som svinger mot hver sin advokat. Nivåene gir flere varsler (1 til 5), mer hjelp og kortere intervall.
- **Allmøte på Teams:** hvert varsel deler seg i tre nye målsøkende varsler når det treffer.

### 6. Nytt våpen: Skytsengelen
- **Utseende:** en liten, gammel, skallet mann med briller, cardigan, glorie og små hvite vinger som flakser. Han svever rundt spilleren og kan ikke treffes.
- **Mini-printere:** han kaster dem i en bue mot nærmeste advokat. De tusler videre på små bein, skyter ut papirark som hjelper alle rundt, og forsvinner i en papirsky.
- **Fast tak:** maks 2, 4 eller 6 mini-printere samtidig, og 10 som kombinasjon.
- **Himmelsk serviceavtale** (Skytsengelen + Større boks): lysende glorie, større vinger, dobbelt så mange mini-printere, og papirkonfetti til slutt.
- **Ikoner:** egne for våpenet og kombinasjonen. Kombinasjonen vises på oppslagstavla.
- Det finnes nå 11 våpen, og spilleren kan fortsatt ha 4 samtidig.

### 7. Balanse

Kombinasjonene er målt med `tools/measure-weapons.js` (hjelp per sekund):

| Kombinasjon | Hjelp/s | I forhold til snittet |
| --- | --- | --- |
| Tofaktor | 723 | 103 % |
| Allmøte på Teams | 694 | 99 % |
| Himmelsk serviceavtale | 710 | 102 % |

Resten ligger mellom 85 og 111 %, som før.

Bossene gjorde robotene mye svakere til å begynne med: de gode robotene hadde median 7 minutter, mot 12 uten bosser. Grunnen var mest at de må gå inn i folkemengden og blir sinket, mer enn skaden. Det ble jevnet ut slik:
- Færre vanlige advokater mens en boss er ute (55 %).
- En boss som er langt unna, jogger for å ta igjen spilleren, så kampen faktisk skjer.
- Lavere skade og litt lavere frustrasjon på bossene.

`tools/simulate.js --statistikk` (10 dager × 4 karakterer):

| Robot | Median | Lengst | Sparket |
| --- | --- | --- | --- |
| Ekspert | 10,5 min | 15,5 min | 3 av 40 |
| God, bygger bevisst | 9,0 min | 14,7 min | 2 av 40 |

Uten bosser er medianen 12,4 og 9,6 minutter. En veldig god spiller ryker fortsatt rundt 15 minutter.

### 8. Ytelse

Stresstest i minutt 15–17,6, med disse forholdene:
- **Last:** 400 advokater, Johan ute, og våpnene Tofaktor, Himmelsk serviceavtale, Allmøte på Teams og Kontorprinteren fra helvete.
- **Uten grafikkort:** `?debug&utenGPU`.
- **Fast takt:** spillet ble stegt med fast takt, fordi forhåndsvisningspanelet struper `requestAnimationFrame`.

Resultat:
- **Tid per bilde:** 3,5–3,8 ms i snitt (logikk og tegning), og 99 % av bildene under 12 ms.
- **Trege bilder:** maks 2 av 1 800 bilder over 16,7 ms per 30 sekunder.
- **Minne:** flatt, 4,5–5,8 MB.

### 9. Annet
- **Debug-snarveier:** `?debug=boss1` til `?debug=boss4` (og knapper i debug-panelet) hopper rett til en boss med et typisk bygg for tidspunktet.
- **Toppliste:**
  - Serveren lagrer om runden endte med sparken (ny kolonne `fired`, som legges til automatisk i eksisterende database).
  - Kontrollen mot urealistiske poengsummer følger den nye bossrekkefølgen.
- **Rettet fra oversettelsen til engelsk (3.1):**
  - Fem kombinasjonsikoner (Full omstart, Tofaktor, Domene-admin, Musematta, Tvungen oppdatering) viste tomt ikon.
  - Hendelsen for nye kombinasjoner hadde fortsatt norsk navn.

### Antakelser
- **Nørdic:** «Nørdic» er et oppdiktet firma, og logo og farger er laget fra bunnen av. Bytt gjerne navn eller farger i `CONFIG.bosses.nordic` og `NORDIC` i js/figures.js.
- **Replikker:** Johans tittel, replikk og fasetekst, og alle bossenes replikker, er plassholdere i `CONFIG.bosses`. «Fristen er om 2 minutter!» fikk replikken «Kan du se på dette før lunsj?», siden prompten ikke ga noen.
- **Nedtelling:** bossens nedtelling fortsetter under «Vi ringer deg tilbake» og papirstopp.
- **Under bosskamp:** det kommer færre vanlige advokater, og bossen jogger etter spilleren når den er langt unna. Det er lagt til for balansen og står i `CONFIG.bosses.spawnFactor` og `catchUpFrom`/`catchUpSpeed`.
- **Debug-modus:** med udødelighet starter nedtellingen på nytt i stedet for å gi sparken (brukes av stresstesten).

## Versjon 3.1 – 25. november 2026 (koden på engelsk)

All kode og alle kommentarer er oversatt til engelsk. **Teksten i selve spillet er uendret** (norsk), og spillet
oppfører seg nøyaktig likt: simulatoren gir identiske resultater før og etter, og fonten blir byte-for-byte lik.

- Variabler, funksjoner, klasser, id-er (våpen, passiver, fiender, lyder, hendelser), HTML-id-er, CSS-klasser og
  CSS-variabler har engelske navn. Kommentarer i JS, HTML og CSS er oversatt.
- Filene har nye navn, f.eks. `js/spill.js` → `js/game.js`, `js/vaapen.js` → `js/weapons.js`,
  `js/tegning.js` → `js/renderer.js`, `css/stil.css` → `css/style.css` (full liste i README.md, «Project structure»).
- npm-skript: `npm run simulate`, `npm run measure-weapons`, `npm run build-font`.
- Topplisten: API-et heter nå `/api/leaderboard` med engelske feltnavn. Databasen heter `server/data/leaderboard.db`
  med tabellen `entries`. **Eksisterende innslag flyttes automatisk over** første gang serveren starter.
- Lagrede innstillinger og oppdagede kombinasjoner i nettleseren (localStorage) oversettes automatisk, så ingen
  mister noe. Advokatenes utseende er det samme som før.
- Ikke oversatt med vilje: lagringsnøklene i nettleseren (`hds_…`), debug-adressene `?debug=karakterer` og
  `?debug&utenGPU`, meldinger serveren skriver i konsollen og feilmeldinger fra API-et (de vises i spillet), og
  dokumentasjonen på norsk (`DOKUMENTASJON.md`, denne fila).

## Versjon 3.0 – 25. november 2026 (endringsprompt 2)

### 1. Vanskelighet: tregere levling, svakere kombinasjoner, overtid fra 13:00

**Endelige tall** (alle i `js/config.js`):

| Hva | Versjon 2 | Versjon 3 |
| --- | --- | --- |
| Erfaring per nivå | 15 + 10 × n + 0,6 × n² | **20 + 13 × n + 1,5 × n²** |
| Faser | … Fredag ettermiddag 10:00, Overtid 15:00 | **Fredag ettermiddag 10:00–13:00, Overtid fra 13:00** |
| Frustrasjon før overtid | +25 % per minutt fra 3:00 | **+8 % per minutt fra 3:00** (se under) |
| Overtid (fra 13:00) | ×1,6 per minutt fra 15:00 | **×1,6 per minutt på frustrasjon og skade, og +15 % fart per minutt uten tak** |
| Spawnrate | uendret | uendret: 0,5/s → 1,7 (1:30) → 5 (5:00) → 13 (10:00) → 22 (15:00) |

*Hvorfor bare +8 % og ikke +18 % per minutt:* kombinasjonene er svekket med 31–82 %. I tillegg er levlingen
tregere, og «Haster!»-avsenderne er nye. Med +18 % døde selv ekspertrobotene etter 3–5 minutter. Vanskeligheten
før overtid kommer nå mest fra disse endringene. Taket ved 15 minutter kommer fra overtid: fra 13:00 øker
frustrasjon og skade med ×1,6 per minutt, og advokatene blir raskere enn spilleren etter ca. 16–17 minutter.

**Kombinasjonene, målt med `tools/maalvaapen.js`** (hjelp per sekund, 150 advokater jevnt spredt rundt en
spiller i bevegelse, kombinasjonen med sin passive på nivå 1):

| Kombinasjon | Versjon 2 | Versjon 3 | Endring | Andel av snittet |
| --- | ---: | ---: | ---: | ---: |
| Full omstart | 2427 | 727 | −70 % | 107 % |
| Kontorprinteren fra helvete | 4274 | 773 | −82 % | 113 % |
| Tofaktor | 1112 | 675 | −39 % | 99 % |
| Kabelkaos | 2368 | 745 | −69 % | 109 % |
| Domene-admin | 1100 | 663 | −40 % | 97 % |
| Musematta | 975 | 670 | −31 % | 98 % |
| Ctrl+Alt+Del (ny) | – | 693 | – | 102 % |
| Tvungen oppdatering (ny) | – | 593 | – | 87 % |
| Allmøte på Teams (ny) | – | 599 | – | 88 % |
| Hjemmekontor (ny) | – | forsvar | – | – |

De sterkeste ble svekket mest. Alle ligger nå mellom 87 % og 113 % av snittet, så ingen er et opplagt valg.
Endringene er mindre hjelp, mindre område og lengre tid mellom aktiveringene (se `kombinasjon.tall` per våpen).

**Robotene i simulatoren** (tre datoer, 2026-11-25 til -27):

| Robot | Overlever |
| --- | --- |
| Nybegynner | ca. 2–3 min |
| Gjennomsnittlig | ca. 3–5 min |
| God, tilfeldig bygg | ca. 4–8 min |
| God/ekspert, bygger bevisst | ca. 9–14 min, **ingen over 15:00** |

Første kombinasjon kommer for robotene etter **6–13 minutter**, oftest rundt 6–7. Robotene velger alltid det
perfekte kortet for bygget sitt, så en menneskelig god spiller vil normalt få den senere. Målet «tidligst
9–11 minutter» er derfor trolig nådd for mennesker, men ikke bekreftet. Vil dere ha den senere også for
perfekt spill, økes `nivaa.kvadrat` (f.eks. til 1,8) – da blir rundene samtidig litt kortere.

### 2. Fire spillbare karakterer
- Fire karakterer i pixel art (32 × 32, full gangsyklus, glad bilde, blink) og portretter på 64 × 64,
  tegnet etter de fire bildene: frisyre, hårfarge, hudfarge og klær.
  1. Brunt, bustete hår med lugg, marineblå skjorte, svart slips og klokke – Skru av og på, +20 maks energi.
  2. Lyst, bakoverstrøket hår, grågrønn linjakke over hvit skjorte – Toner-kast, +10 % hjelp.
  3. Svart hår med midtskill, brun flettegenser, ringer – HDMI-kabelen, +10 % fart.
  4. Rødbrunt, bølgete hår, rosa kinn, hvit skjorte over t-skjorte, gullkjede og armbånd – Trådløse mus, +25 % plukkeradius.
- **Forhåndsvisning til godkjenning:** `?debug=karakterer`.
- **Karaktervalg** etter «Start vakt»: mus, touch, piltaster eller 1–4. Valget huskes.
- Portrett ved energibaren i HUD-en og på slutt-skjermen. Topplisten lagrer karakteren og viser portrett ved navnet.
  Eldre toppliste-databaser får den nye kolonnen automatisk.
- **Bildene er bare brukt som forelegg** og ligger ikke i prosjektet eller i den publiserte versjonen.

### 3. «Haster!»-avsenderen
- Ny advokattype fra 2:30 med lilla genser og åpen laptop, med samme mangfold, glad-animasjon og egne snakkebobler
  («Sendte deg en mail!», «Svarte du på mailen min?»).
- Holder seg 150–200 piksler unna: går nærmere, trekker seg unna eller går sidelengs.
- E-post ca. hvert 3. sekund (minst 1,8 s senere i runden). Før hvert skudd lyser laptopen og et rødt «!»
  vises i 0,5 s. E-posten flyr rett mot der spilleren stod (57 px/s, 60 % av spillerens fart), forsvinner etter 4 s
  eller ved veggen, og et treff virker som en berøring (også på multiplikatoren).
- Tak: maks 15 % av de aktive advokatene og maks 30 samtidig, og maks 60 e-poster på kartet (avsenderne venter).
- Bossen sender fra og med boss nummer tre en vifte med tre e-poster med samme varsel.

### 4–5. Fire nye våpen, fire nye passive og fire nye kombinasjoner
- **Ctrl+Z** (bumerang mot nærmeste advokat, treffer både ut og tilbake) → **Ctrl+Alt+Del** med Hurtigtaster
  (taster i spiral ut og inn).
- **Oppdateringsstrålen** («Oppdaterer… 47 %» i gangretningen, så pause) → **Tvungen oppdatering** med
  Sertifisering (to stråler som sveiper rundt).
- **Teams-varsel** (spretter til nærmeste advokat som ikke er truffet) → **Allmøte på Teams** med Dobbel skjerm
  (deler seg i to ved hvert sprett, tak på 24 treff).
- **Støydempende headset** (ring rundt figuren når skjoldet er klart, ring som fylles mens det lades,
  20 s på nivå 1 og 8 s på nivå 8) → **Hjemmekontor** med Ergonomisk stol (to ladninger, mye større puls).
  Et blokkert treff koster ikke energi og påvirker ikke multiplikatoren.
- Passive: **Dobbel skjerm** (+5 % sjanse for dobbel aktivering, maks 25 %, egen tilfeldighetsstrøm),
  **Hurtigtaster** (+12 % fart på prosjektiler, bumeranger og kjeder), **Ergonomisk stol** (−6 % skade, maks −30 %)
  og **Sertifisering** (+8 % erfaring).
- Egne pixel art-ikoner og effekter for alt. Kortene trekkes som før: lik sjanse for hvert gyldig valg,
  en tilgjengelig kombinasjon vises alltid, og ingen nye våpen eller passive når plassene er fulle.

### Ytelse
Stresstest uten grafikkort (`?debug&utenGPU`), minutt 15–20, 400 advokater (30 av dem avsendere), opptil 60 e-poster,
fire nye/tunge kombinasjoner (Allmøte på Teams, Ctrl+Alt+Del, Tvungen oppdatering, Kontorprinteren fra helvete):
- **Tid per bilde:** 4,0 ms i snitt (logikk ca. 0,2 ms, tegning ca. 3,8 ms).
- **Verste bilde:** 17,4 ms. **Bilder over 16,7 ms:** 1 av 17 988.
- **Minne:** flatt, 4,2 → 5,2 → 4,9 → 4,6 → 5,1 MB (målt hvert minutt).

E-poster, Ctrl+Z-taster og Teams-varsler bruker objektpooler og det romlige rutenettet. Alt er ferdigtegnede sprites.

### Antakelser i versjon 3
1. **Navn og titler:** bildene kom fram som `1.png`–`4.png`, så navnene står som «Karakter 1–4» og
   «Tittel fylles inn» i `CONFIG.karakterer` til oppdragsgiver fyller dem inn.
2. **Spillerfiguren:** de nye karakterene har ikke headset (det var ikke på bildene), men holder fortsatt en boks
   energidrikk. Det spesielle hvite omrisset er beholdt, så spilleren skiller seg ut.
3. **Startvåpen på lave nivåer:** Toner-kast (nå en vifte med 3–5 kassetter), HDMI-kabelen og Trådløse mus er styrket
   på nivå 1–2, ellers ble tre av fire karakterer klart svakere enn karakter 1 i starten.
4. **Avsendere skyter bare når de er på skjermen**, så varselet alltid kan sees.
5. **Et blokkert treff** gir den vanlige korte usårbarheten (0,5 s), så samme berøring ikke tømmer skjoldet med en gang.
6. **«Dobbel skjerm»** gjelder våpen som aktiveres i støt (også strålen), ikke de som virker hele tiden (mus, spiral, skjold).
7. **Simulatorrobotene** oppsøker nå advokatene til våpenets rekkevidde når bygget trenger det (kabel, mus, stråle),
   og går unna e-poster. De er fortsatt bare en pekepinn.

## Versjon 2.0 – 25. november 2026 (endringsprompt 1)

### 1. Ny grafisk stil: pixel art
- Spillverdenen tegnes på et internt lerret på **640 × 360 logiske piksler** og skaleres opp med nærmeste
  nabo (`image-rendering: pixelated`). Det brukes hele skaleringstall der det går (f.eks. 3× på 1080p).
- Alle ser nøyaktig samme område av kartet. Er skjermen ikke 16:9, fylles kantene med en rolig, rutete ramme.
- All grafikk er fargeindekserte pikselrutenett i koden (ingen bildefiler): spilleren 32 × 32,
  juniorfullmektig 24 × 32, printerentusiast 28 × 32, seniorpartner og hastesak 32 × 40, boss 64 × 64,
  lapper/energidrikk/Ny PC 12–18 piksler. Skyggelegging, mørkt omriss og automatisk lys/skygge.
- Gangsyklus på 4 bilder for alle figurer, speilvendt for venstre/høyre, blink ved treff på spilleren.
- Egne pixel art-effekter for alle våpen og kombinasjoner: strømpuls (dobbel ring for Full omstart),
  tonerkassetter og CMYK-sprut (ild for Kontorprinteren fra helvete), nøkler (blå for Tofaktor),
  pikselkabel (full sirkel for Kabelkaos), stråle ovenfra (gull for Domene-admin), mus (lysende for Musematta).
- Kontorpynt i pixel art: teppefliser, pulter, kontorstoler, planter, printere, kopimaskiner,
  vannkjølere, kaffemaskiner, kjøleskap, automater, møtebord, sofaer, resepsjonsdisk, heisdører og vinduer.
- Egenprodusert pikselfont «KontorPiksel» med æ, ø og å (CC0). Brukes både i menyene (TTF-fil i `fonts/`)
  og på lerretet (samme glyfer tegnet direkte).

### 2. Advokatene blir synlig glade
- I samme øyeblikk som frustrasjonen når null: advokaten stopper, kan ikke skade eller treffes, teller ikke
  som fiende, og ticket-lappen legges igjen.
- 0–0,3 s: glad versjon av akkurat den advokaten (stort smil, lukkede smilende øyne, røde kinn,
  tommelen i været), et lite hopp og glitter rundt. 0,3–0,5 s: en liten piksel-sky. Etter 0,5 s er den borte.
- Glade advokater tegnes under aktive, så de aldri skjuler noen som fortsatt trenger hjelp.
- Blir over 60 glade samtidig (f.eks. Ny PC), forkortes animasjonen til 0,25 s (smilet vises fortsatt).
- Frustrerte advokater har rynkede bryn, munnviker ned og av og til en svettedråpe.

### 3. Mangfold blant advokatene
- Hver advokat settes sammen av lag: 7 hudfarger (veldig lys til veldig mørk), 3 aldre (eldre har grått/hvitt
  hår og roligere gange), høyde og kroppsbredde, 10 frisyrer (kort, langt, hestehale, krøllete, afro, fletter,
  knute, skallet, hijab, bob), 6 hårfarger, briller, skjegg/bart, øreringer, slips/skjerf og skjørt/bukser.
- 42 varianter for vanlige typer, 21 for hastesak og 12 for boss. Alle egenskaper fordeles jevnt.
- Typene kjennes på klær, størrelse og silhuett: junior (liten, lys skjorte, laptop), senior (stor, mørk dress,
  dokumentmappe), printerentusiast (strikkejakke, papirbunke), hastesak (gyllen dress og glød), boss (64 × 64, klokke).
- Utseendet trekkes fra en egen tilfeldighetsstrøm og påvirker aldri Dagens vakt
  (simulatoren bekrefter: helt annet utseende gir nøyaktig samme runde).

### 4. Maks 4 våpen
- Startvåpenet teller som ett av fire. Med fire våpen tilbys bare oppgraderinger, passive og kombinasjoner.
- Kortet sier «Nytt våpen (2 av 4 plasser brukt)». HUD-en viser 4 plasser, tomme som stiplede rammer.

### 5. Større og tydeligere HUD
- Energibaren er en energidrikkboks på minst 25 % av skjermbredden, med «72 / 100» skrevet på.
  Den blinker rødt under 25 % (fast rød med reduserte blinkeffekter).
- Våpen- og passiv-ikoner er 48 × 48 skjermpiksler ved 1080p (skaleres med UI-størrelsen), i hver sin rad,
  med nivå på hvert ikon. Kombinasjoner har gullramme og stjerne.
- Tid, score og multiplikator i stor pikselskrift. Alle ikoner har mørkt omriss og egen form.
- HUD-en tegnes på et eget lerret i full oppløsning, og bare når noe har endret seg (maks ca. 20 ganger i sekundet).

### 6. Innstillinger
- Ny meny fra startskjermen og pausemenyen: demp alt, hovedvolum, lydeffekter (testlyd når man slipper),
  fullskjerm, spillstørrelse (tilpass, 2×, 3×, 4×), UI-størrelse (auto, liten, middels, stor, ekstra stor),
  minikart (av, liten, stor), skjermristing og reduserte blinkeffekter, pluss «Tilbakestill til standard».
- Lagres lokalt (med try/catch) og trer i kraft med en gang. Lyden er fortsatt av som standard (50 % når den slås på).

### 7. Raskere vanskelighetskurve (tak rundt 15 minutter)
- Nye faser: Morgenkaffe (0:00), Formiddagen (1:30), Etter lunsj (5:00), Fredag ettermiddag (10:00), Overtid (15:00).
- Seniorpartnere fra 1:30, printerentusiaster fra 3:00. Boss hvert 3. minutt med 90 sekunders nedtelling.
- Første hastesak ved 1:00, deretter hvert 45.–60. sekund.
- Frustrasjonen øker 25 % per minutt (oppå hverandre) fra minutt 3, og fra 15:00 ganges den i tillegg med
  1,6 per minutt. Spawnraten øker ca. dobbelt så raskt som før.
- Erfaring per nivå: 15 + 10 × nivå + 0,6 × nivå² (slakere enn før).
- Resultat i simulatoren: se DOKUMENTASJON.md. Planlagte bygg når 16–17 minutter, og første kombinasjon kommer etter 3–6 minutter.

### 8. Avgrenset kart og minikart
- Én kontoretasje på 2560 × 1440 piksler med yttervegger og fast oppsett: kontorlandskap, kantine, heiser,
  møterom med glassvegger, printerrom, resepsjon og sofakrok, hver med eget gulv og egen pynt.
- Ytterveggene stopper spilleren og advokatene. Pynten blokkerer ikke. Kameraet stopper ved kartkanten.
- Den gamle «flytt nærmere»-mekanismen er fjernet. Advokatene kommer inn på tilfeldige steder utenfor
  synsfeltet (380–560 px unna), eller fra heiser og dører når det er trangt, og aldri nærmere enn 260 px.
- Flokker og ringer tilpasses veggene. Ringpunkter som havner tett inntil spilleren hoppes over.
- Minikart øverst til høyre (14 % av bredden, 22 % som «stor»), oppdateres 10 ganger i sekundet.
  Symboler: spiller (rund prikk), energidrikk (grønn boks), hastesak (gull stjerne), boss (stort rødt symbol),
  advokater (svake prikker) og en ramme for det som er på skjermen.

### 9. Energidrikk må hentes
- Dropper ikke lenger fra advokater eller bosser, og er fjernet som valg ved nivåopp.
- Første boks ved 0:30, så hvert 35. sekund, maks 3 samtidig, alltid minst 960 px (1,5 skjermbredder) unna.
  Plassene trekkes fra en egen strøm (12 faste kandidater per boks), så alle får samme steder og tider.
- Boksen gløder, hopper og glitrer, vises på minikartet og har en grønn pil i skjermkanten.
- Bossen gir fortsatt poengbonus og garantert Ny PC.

### 10. Ytelse

**Årsaken til hakkingen i versjon 1** (målt med Chrome, 1920 × 1080):
1. **Nedskalerte sprites.** Alle figurer var lagret i tre ganger oppløsning og ble skalert ned med en
   transformasjon i hver frame. Når Chrome tegner uten grafikkort (vanlig på kontor-PC-er og i Citrix), kostet
   det ca. 0,47 ms per figur. 300 advokater og 240 lapper tok over 200 ms per bilde, mot 0,6 ms for det samme
   tegnet 1:1. Antall advokater og lapper øker utover i runden, og derfor ble det gradvis verre.
2. **Fullskjermslerret.** Hele gulvet og store gjennomsiktige sirkler ble fylt i full oppløsning hver frame.
3. **Søppel for minnerydderen.** Nye fargestrenger for hver effekt i hver frame ga hyppige minneryddinger
   (minnet gikk i sagtann, 2 → 8 MB på 10 sekunder).
4. Inntil 5 logikk-oppdateringer per bilde, og ingen tak på naboer ved dytting i tette klumper.

**Det som er gjort:**
- Verden tegnes på 640 × 360 og skaleres av nettleseren. Alle sprites kopieres 1:1 på hele piksler.
- Kartet med gulv, vegger og pynt tegnes én gang til et eget lerret. Hver frame kopieres bare utsnittet.
- Alle figurvarianter (inkl. glade og blinkende bilder) samles i **ett atlas per type**. Målinger viste at
  tegning fra mange små lerreter var ca. 20 ganger tregere (0,09 mot 0,004 ms per figur).
- Atlasene lages ferdig mens startskjermen vises og endres aldri under spill. Endring av et atlas midt i spillet
  ga topper på 150–600 ms fordi nettleseren må kopiere hele atlaset på nytt.
- Glød, ringer, tonersprut, piler, klokker, snakkebobler og poengtekster er ferdigtegnede sprites (cache),
  aldri `shadowBlur`, gradienter eller filtre under spill.
- HUD tegnes på eget lerret bare ved endringer (maks ca. 20 ganger i sekundet), uten DOM-oppdateringer per
  frame. Minikartet oppdateres 10 ganger i sekundet.
- Fast tidssteg med **maks 4 oppdateringer per bilde**.
- Objektpooler og «swap and pop» for alt. Prosjektiler fjernes når de forlater skjermen. Maks 60 prosjektiler
  per våpen og maks 900 effekter. Gjenbrukte lister og oppslag (ingen `filter`/`map`/nye objekter per frame i spill-løkka).
- Romlig rutenett (32 px ruter) for alle kollisjoner. Dytting mellom advokater sjekker maks 6 naboer.
- **Maks 400 aktive advokater.** Over taket «spares» advokatene, og de neste blir sterkere
  (+50 % frustrasjon og +20 % skade per spart, maks 4).
- Lyd: hver lyd regnes ut én gang til en buffer som gjenbrukes, med maks 4 like lyder samtidig.
- Ingen lagring under spill: kombinasjoner til oppslagstavla lagres når runden er over.
- **Automatisk kvalitet:** ligger tiden per bilde over 16,5 ms i 1,5 s, skrus glitter, snakkebobler,
  glad-animasjon og fyll i effekter ned (to trinn), og opp igjen etter 8 s med god tid.
  Det ligger bare i tegnekoden og kan ikke påvirke spillogikken.

**Stresstest** (minutt 15–20, fire våpen med kombinasjoner, antall holdt på 400, all tegning på prosessoren
via `?debug&utenGPU`, 18 000 bilder):
- **Tid per bilde:** snitt 2,86 ms (logikk ca. 0,15 ms, tegning ca. 2,7 ms, HUD ca. 0,02 ms).
- **Verste bilde:** 15,9 ms. **Bilder over 16,7 ms:** 0 av 17 999.
- **Minne:** flatt gjennom hele testen (5,0 → 4,6 → 5,0 → 4,6 → 4,4 → 5,4 MB, målt hvert minutt).

### Antakelser i denne versjonen
1. **Egen pikselfont:** Jeg laget en egen font (CC0) i stedet for å hente en OFL-font utenfra, siden ingenting
   skal hentes fra nettet. Den har æ, ø, å og vanlige tegn. Navn med andre tegn vises med reservefont i menyene.
2. **Ingen musikk:** Spillet har bare lydeffekter, så det er ingen musikk-glidebryter. Menyen sier dette.
3. **Energidrikkens plassering** bruker en egen tilfeldighetsstrøm («drikk») i stedet for drop-strømmen.
   Drop-strømmen brukes per hjulpet advokat og ville gitt ulike plasser for ulike spillere.
4. **Spawn-plasser** avhenger av hvor spilleren står, så de trekkes fra en egen strøm («plass»).
   Tidspunkt og typer kommer fortsatt fra spawn-strømmen og er like for alle.
5. **Ny PC** virker på det som er innenfor skjermen (640 × 360 rundt kameraet), likt for alle.
6. **Bossen** som går ut når fristen er ute, forsvinner når den er ute av synsfeltet (eller etter 8 s).
7. **Blink når en advokat får hjelp** vises som en lysere versjon av figuren, ikke helt hvit, så den aldri
   forveksles med en glad advokat.
8. **UI-størrelse «Auto»** velger «Stor» når spillområdet er lavere enn 600 piksler (mobil), ellers «Middels».
9. **Spillstørrelse 2×/3×/4×** er i CSS-piksler og krympes automatisk hvis vinduet er for lite.
10. **Mobil:** Spillet er 16:9, så det blir lite på en stående telefon. Startskjermen foreslår å snu telefonen.
11. **Balanse:** Robotene i simulatoren er dårligere enn mennesker til å unnvike. Tallene er satt slik at et
    planlagt bygg når 16–17 minutter, og at alle ryker innen 1–2 minutter etter 15:00. Prøvespill gjerne før konkurransen.
12. **«Maks bygg» i debug-modus** gir fire våpen (Skru av og på, Trådløse mus, Toner-kast og Fjernstyring) med passive.
    «Kombiner» gjør dem om til kombinasjoner.
13. **Toppliste-grensene** er justert for kortere runder med høyere poeng per sekund (maks 5000 poeng og
    50 hjulpne per sekund før en runde regnes som urealistisk).

## Versjon 1.0 – 25. november 2026
Første versjon etter den opprinnelige spesifikasjonen.
