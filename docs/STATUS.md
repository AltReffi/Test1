# Status og overdragelse

Senest opdateret: 25. december 2026. Alt arbejde ligger på `main`. Webappen er udgivet med de sidste rettelser. Læs denne fil først i en ny session.

Skifter du fra skyen til din Mac, så se [HANDOFF-MAC.md](HANDOFF-MAC.md).

## Mål
En dansk **pointtæller til es-makker whist** i App Store (og senere Google Play). Den skal mindst tjene Apples udviklerlicens på 99 $ hjem.
- **Forretningsmodel:** betalt app til ca. 29 kr. uden køb i appen og uden reklamer. Ca. 35 salg om året dækker licensen.
- **Målgruppe:** danske kortklubber og vennegrupper. Konkurrenterne er enten udenlandske (Whist Buddy, Whist Scorer), en forladt dansk app (Whist Numbers) eller et browserspil uden regnskab til rigtige kort (whist.dk).

## Ejeren
- Vibe-coder med Claude Code eller Codex, har en Mac og skriver på dansk.
- **Har endnu ikke Apples udviklerkonto.** Appen testes i Expo Go. EAS og TestFlight sættes op, når kontoen er købt.
- Gruppen spiller altid med 4 spillere og bruger whist.dk's regler som udgangspunkt.

## Teknik
- Expo SDK 58, Expo Router (`src/app/`), TypeScript strict, AsyncStorage. Kun pakker, der er med i Expo Go.
- Ingen server og ingen login. Alt gemmes lokalt på telefonen.
- Webunderstøttelse (`react-native-web`) er installeret, så appen kan testes i en browser.

| Mappe | Indhold |
|---|---|
| `src/scoring/` | Pointmotor (ren TS). Regelsæt i `systems.ts`, beregning i `engine.ts`, afregning i `settle.ts` |
| `src/game/` | Spilmodel (`model.ts`), statistik (`stats.ts`), lagring og context (`store.tsx`) |
| `src/app/` | Skærme: forside, nyt spil, stillingstavle, runde, afregning, regler for spillet, egne regelsæt, statistik |
| `src/ui/` | Chips, knapper, tema (lyst/mørkt), `RuleEditor`, `MoneyPicker` |

## Færdigt
1. Pointmotor med tre regelsæt: **whist.dk** (standard), **Hjerteres.dk** og **Klassisk takst (jeberg.eu)**. Testet mod regneeksemplerne fra kilderne.
2. Nyt spil med præcis 4 spillere, valg af regelsæt og kroner til/fra.
3. Indtastning af runder: melding/påhæng/makker/selvmakker/stik, sol (også flere samtidig) og alle pas. Pointene vises undervejs, og meldestigen viser hjemme / pr. overstik / ét bet.
4. Stillingstavle, hvor man kan rette og slette runder.
5. Afregning i kroner med færrest mulige overførsler. Kroner kan slås til og fra, og indsatsen går fra 1 øre til 1 kr. pr. point.
6. Statistik over tid (altid, i år, 30 dage):
   - stilling og sejre
   - hvor ofte meldinger går hjem, og om man melder for højt eller lavt
   - selvmakker, som makker og sol
   - bedste og værste runde
   - makkerpar
   - point på egne meldinger (trumf og sol), point som makker og bedste makker pr. spiller
   - rekorder: flest meldinger hjem, flest point på egne meldinger og som makker, bedste makkerpar, flest sol hjem, bedste runde

   Samme visning (`src/ui/StatsView.tsx`) findes for det enkelte spil via "Statistik" øverst på stillingstavlen (`/game/[id]/stats`).
7. Prøvespil i browseren (iPhone 13 og iPhone SE, 20 runder): en almindelig melding tager 6 tryk inkl. "Ny runde" og "Gem". Rundeskærmen er gjort kompakt (meldinger, påhæng og stik i faste kolonner), og den ruller selv stikkene frem, når makker er valgt.
8. Egne regelsæt i appen, som gemmes til nye spil. Regelskærmen viser øverst en pointtabel (7–13: værdi, med påhæng, ét bet), som følger med, mens man retter. Værdien for den enkelte melding kan rettes direkte i tabellen (gemmes i `levelValues`, fremhævet med fed), og påhæng, overstik og bet regnes videre fra den. "Brug grundtakst × faktor igen" fjerner rettelserne. Reglerne kan også rettes i et igangværende spil, hvorefter alle runder regnes om. Ændringer, der gør tidligere runder ugyldige, afvises.
9. Giver: stillingstavlen og rundeskærmen viser, hvem der giver. Giveren går én plads videre efter hver runde, også ved alle pas. "Skift" flytter giveren, hvis bordet og appen er uenige (gemmes som `firstDealer`).
10. Backup og gendannelse (`/backup`, link nederst på forsiden): alle spil og egne regelsæt gemmes som JSON via dele-menuen (`expo-file-system` + `expo-sharing`). Gendannelse fletter uden at slette noget, og ved samme spil vinder den nyeste `updatedAt`. Webudgaven (`backupFile.web.ts`) downloader og vælger fil i browseren.
11. "Del som tekst" på afregningen: stilling og evt. hvem betaler hvem som tekst via React Natives `Share` (ingen ekstra pakke). Teksten bygges i `src/game/shareText.ts`. `formatPoints` og `formatKroner` ligger i `src/scoring/` og bruger rigtigt minustegn (U+2212).
12. App Store-forberedelse (`docs/appstore/`): `eas.json`, bundle ID og eksportoplysninger i `app.json`, butikstekster, privatlivspolitik og fem rigtige skærmbilleder i to størrelser (6,3" og 6,9") fra simulatoren. Øverst i `docs/appstore/README.md` står præcis, hvad ejeren selv skal gøre.
13. App-ikon (spar es på grønt filt), Android-lag inkl. monokromt temaikon, splash (`expo-splash-screen`, grøn baggrund) og favicon. SVG-kilder i `assets/kilde/`, og `scripts/icon/build-icons.js` laver PNG'erne igen. Expo Go viser app-ikonet i stedet for splash, så splash ses først i et rigtigt build.
14. "Fortryd runde" på stillingstavlen sletter sidste runde efter bekræftelse.
15. "Del som billede" på afregningen (`react-native-view-shot` + `expo-sharing`, begge med i Expo Go). Deler stilling og hvem betaler hvem som PNG. Virker ikke på web.

16. Lagring: hvert spil gemmes med det samme efter hver ændring. Fejler indlæsningen ved opstart, gemmes der ikke, så en tom liste aldrig kan overskrive de gemte spil. Begge slags fejl vises som en rød bjælke nederst (`src/ui/StorageWarning.tsx`).
17. Webapp på https://whist-regnskab.vercel.app (Vercel-projektet `whist-regnskab` under altreffi). `public/index.html` og `public/manifest.json` gør den klar til "Føj til hjemmeskærm" på iPhone og iPad, og `vercel.json` sender alle ruter til `index.html`. Ny udgave: `vercel deploy --prod` fra roden. Den deployes ikke automatisk ved push. Data ligger pr. enhed, og man flytter spil mellem enheder med backup.
18. "Indtal" på rundeskærmen (valgfrit, den klassiske indtastning er uændret): et tekstfelt, hvor man bruger tastaturets diktering, fx "Jakob 9 vip med Anna, 10 stik", "Anna sol væltet" eller "alle pas". `src/game/speech.ts` udfylder rundekladden og tåler dikteringens stavemåde af navne (Jacob/Jakob). Det forståede vises fremhævet, og man godkender med "Gem runde" eller ved at sige "godkendt". Det, der ikke blev forstået, vælger man selv.
19. 1., 2. og 3. vip (hvilket kattekort der blev trumf) i whist.dk og Hjerteres: fordobler for hvert kort (7 vip = 20/40/80). Valgt af ejeren 5. december 2026. Ældre runder uden antal regnes som 1. vip, så deres point er uændrede. Kan også indtales ("anden vip", "3. vip").
20. Backup på web bruger dele-menuen (`navigator.share`) på iPhone og iPad, så filen kan gemmes i Filer.
21. Gennemgang før App Store (23. december 2026). Rettet:
   - Slet og fortryd virkede ikke på web, fordi `Alert.alert` er tom dér. Brug altid `confirmDestructive` i `src/ui/confirm.ts`.
   - Backupfiler med spil, der ikke kan beregnes, afvises.
   - Den røde advarsel om gemmefejl vises også inde i modaler på iPhone.
   - Stor tekst: tal, knapper og regeltabel skrumper i stedet for at knække eller blive klippet (`oneLine` i `src/ui/components.tsx`).
   - Mørkt tema: topbjælkens knapper var lyse (`ThemeProvider` i `src/app/_layout.tsx`).
   - Web: "Ret runde" og "Regler" var tomme efter genindlæsning.
   - "Indtal" kunne miste de sidste ord og blev autorettet.
   - VoiceOver-navne på knapper og felter, og Næste-tast mellem spillernavne.
   - Web: efter genindlæsning af rundeskærmen lukkede "Gem runde" ikke, og et ekstra tryk gemte runden to gange. `unstable_settings.anchor` i `src/app/_layout.tsx` lægger nu forsiden bagved.
   - Stor tekst på lille iPhone: beløb i "Hvem betaler hvem" røg ud over kanten, "Point på egne meldinger" i statistikken manglede sit tal, og "GIVER" knækkede.
   - Expo 58.1 og de øvrige pakkeopdateringer. `npx expo-doctor` melder ingen fejl.
22. Klassisk takst rettet (24. december 2026): et fravalgt påhæng fordobler ikke længere (`choosePahaeng` i `src/game/model.ts`), og meldestigen regner slembonus med (`bidSummary` i pointmotoren). Lange navne holder sig inden for skærmen. "Ret runde" går ikke længere ned på ældre vip-runder uden gemt antal vip.
23. Lukket efter gennemgangen (25. december 2026):
   - Beløb i øre går altid op, også med skæve point fra egne regler. Brug `balancesInOere` i `src/scoring/settle.ts` overalt, hvor beløb vises.
   - Klassisk takst: "Vip" kan ikke længere gemmes med 0 vip.
   - Supportside til App Store: `public/support.html`.
   - Fravalgt: en halvt udfyldt runde huskes ikke, hvis appen lukkes. Den tager få tryk at taste igen.

## Vigtige beslutninger og antagelser
- **Navn og bundle ID:** "Whist Regnskab" og `dk.whistregnskab.app` er godkendt af ejeren (3. november 2026). Bundle ID kan ikke ændres efter første upload.
- **4 spillere:** Ingen af kilderne beskriver es-makker whist med 5 spillere, så muligheden er fjernet. Motoren understøtter stadig `seated` pr. runde.
- **whist.dk:** bordlægger giver 150 og ren bordlægger 200. Tallene er læst direkte fra https://whist.dk/whist-regler.
- **Hjerteres:** tabt trumfmelding koster dobbelt takst. Det er en antagelse, da siden kun siger det om sol.
- **jeberg.eu:** taksterne G=10, S=50 og SS=200 er valgte standardværdier. Ifølge reglerne aftales de ved bordet.
- **Ingen iPad i første version:** `ios.supportsTablet` er `false`, så Apple ikke kræver iPad-skærmbilleder. Sæt den til `true` sammen med bordvisningen til iPad.
- **Regelsæt pr. spil:** hvert spil gemmer sin egen kopi i `game.system`. Ældre spil uden feltet bruger `systemId`, og ældre spil uden `moneyEnabled` regnes som "til", når `oerePerPoint > 0`. Brug altid `gameSystem(game)` og `stakeOere(game)`.
- **Spiller-ID:** nye spil gemmer et ID pr. plads i `game.playerIds`. Statistikken samler på ID, så en spiller følges uanset stavemåde, og to med samme navn holdes adskilt. Ældre spil uden ID bruger navnet (uden forskel på store/små bogstaver) som ID. Brug altid `gamePlayerIds(game)` (`src/game/players.ts`). Den seneste stavemåde vises.
- **Gemte spillere** er ikke en egen liste. De udledes af tidligere spil (`knownPlayers`), så de kommer automatisk med i backup. Ved "Nyt spil" kan man trykke på en gemt spiller, og et indtastet navn kobles til den senest brugte spiller med samme navn. Er der flere med samme navn, vælger man mellem dem, eller "Ny spiller".
- **Omdøbning** (`/players`, link på forsiden): `renamePlayer` i `src/game/players.ts` skriver navnet om i `players` og alle runder (`seated`, `bidder`, `partner`, `sols[].player`), skriver ID'et ind i ældre spil og sætter `updatedAt`, så en gammel backup ikke henter det gamle navn tilbage. Afvises, hvis en anden i samme spil hedder det samme.
- **Gå med i vip og sol** kræver ingen ekstra regning: flere sol i samme runde afregnes hver for sig (allerede understøttet), og ved vip indtastes den, der endte som melder. Rundeskærmen viser en kort hjælpetekst om begge.
- **Ikke med endnu (husregler):** kvarte, stærke, jernhånd. Ejeren har sagt, at gruppen ikke bruger dem.

## Næste skridt (forslag)
1. **Test ved et rigtigt bord**, og ret det, der føles langsomt eller forkert. Hele appen er prøvet i browseren (de vigtigste skærme også 375 punkter bred, stillingstavlen 320) og i Expo Go på simulatorerne iPhone 18 Pro, 18 Pro Max og SE (375 punkter, også med stor tekst og mørkt tema). **Ikke prøvet:** en rigtig telefon, et rigtigt build (splash, "Gem billede" i Fotos, danske systemtekster), rigtig diktering, VoiceOver slået til (kun navnene er læst) og Android.
2. Bordvisning til iPad.
3. Når udviklerkontoen er købt: følg listen øverst i `docs/appstore/README.md` (EAS Build, TestFlight, App Store Connect, Small Business Program).

## Sådan verificeres ændringer
```bash
npm test             # vitest: motor, model og statistik
npx expo start --web # genererer også rutetyper (.expo/types), som tsc skal bruge efter nye ruter
npx tsc --noEmit
npx expo lint
npx expo-doctor
```
Demodata: `node scripts/demo-backup.js > demo.json`, og hent filen under Backup.

Browsertest: start `npx expo start --web --port 8081` og kør Playwright med `devices['iPhone 13']`.

## Faldgruber
- **Lange tekster med `adjustsFontSizeToFit`:** et langt spillernavn blev ulæseligt småt på iPhone trods `minimumFontScale={0.6}` (set én gang i Expo SDK 58). Brug kun `oneLine` til korte, faste tekster og tal. Spillernavne har i stedet `maxFontSizeMultiplier` og "…".
- **Skjulte skærme under modalvinduer:** skærmen bagved et modalvindue ligger stadig skjult i DOM'en på web. Brug `:visible` eller `getByRole`, når du vælger elementer i Playwright.
- **Lint (`react-hooks`):**
  - forbyder `Date.now()` under render. Læg det i model-funktioner.
  - forbyder `setState` i effects. Brug mønsteret, hvor tilstanden justeres under render (se `NumberField` i `RuleEditor.tsx`, som sammenligner med `Object.is` på grund af NaN).
- **`pkill -f "expo start"` kan dræbe den shell, der kører kommandoen.** Brug mønsteret `pkill -f "[e]xpo start --web"`, og start aldrig Expo igen i samme kommando (så matcher mønsteret kommandoen selv).
- **`CI=1 npx expo start` overvåger ikke filer.** Efter en kodeændring serveres den gamle bundle, indtil Metro genstartes.
