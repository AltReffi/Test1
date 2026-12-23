# App Store: klar til udgivelse

## Det skal du selv gøre
Tag punkterne i rækkefølge.

1. **Gennemse og flet** grenen `claude/whist-klar-til-app-store-951b1a` til `main`, og push. Den indeholder også `whist-klar-til-app-store` og `fix/gemmefejl-advarsel`.
2. **Udgiv webappen igen.** Slet og fortryd virker først på whist-regnskab.vercel.app efter dette:
   ```bash
   vercel deploy --prod
   ```
3. **Opdater privatlivspolitikken på nettet** (teksten er ændret 23. december 2026):
   ```bash
   gh gist edit 5addbfeccd0e037f622daeac9a81b320 docs/appstore/privatlivspolitik.md
   ```
4. **Køb Apple Developer Program** (99 $ om året), og tilmeld dig **App Store Small Business Program**, så Apple tager 15 % i stedet for 30 %. En betalt app kræver også, at du accepterer aftalen om betalte apps og udfylder bank- og skatteoplysninger i App Store Connect.
5. **Log ind i EAS, og knyt projektet** til din Expo-konto. `init` skriver et `projectId` i `app.json`, som skal committes:
   ```bash
   npx eas-cli@latest login
   ```
   ```bash
   npx eas-cli@latest init
   ```
6. **Byg.** EAS spørger efter dit Apple-login og laver certifikaterne:
   ```bash
   npx eas-cli@latest build --platform ios --profile production
   ```
7. **Send bygget til App Store Connect.** Første gang opretter EAS appen og spørger om navn og sprog. Skriv bagefter appens `ascAppId` under `submit.production.ios` i `eas.json`:
   ```bash
   npx eas-cli@latest submit --platform ios --latest
   ```
8. **Test i TestFlight** ved et rigtigt bord. Se især på det, der ikke kan prøves uden et rigtigt build: "Gem billede" i Fotos, splash, danske systemtekster, diktering på dansk og VoiceOver.
9. **Udfyld App Store Connect** med [tekster.md](tekster.md) og billederne i `skaermbilleder/`: de fem `6,3-*` og de fem `6,9-*` i hver sin størrelse. Pris 29 kr., og "Data indsamles ikke".
10. **Send til gennemgang.**

## Besluttet
- [x] **Bundle ID:** `dk.whistregnskab.app` (godkendt). Det kan **ikke ændres**, når appen er oprettet i App Store Connect.
- [x] **Navn:** "Whist Regnskab" (godkendt) (højst 30 tegn). Navnet skal være ledigt i App Store. Det kan ændres senere, men kun sammen med en ny version.
- [x] **App-ikon:** spar es på grønt filt (forslag A). Kilderne ligger i `assets/kilde/` og `scripts/icon/`.
- [x] **Kontakt-e-mail** i privatlivspolitikken (NorthdockTools@proton.me).
- [x] **Hvor privatlivspolitikken ligger:** offentlig GitHub Gist: https://gist.github.com/AltReffi/5addbfeccd0e037f622daeac9a81b320. Ændres `privatlivspolitik.md`, så opdater gisten med `gh gist edit 5addbfeccd0e037f622daeac9a81b320 docs/appstore/privatlivspolitik.md`.

## Valgt i konfigurationen
| Indstilling | Værdi | Hvorfor |
|---|---|---|
| `ios.supportsTablet` | `false` | Ellers kræver Apple iPad-skærmbilleder (13"), og appen har ingen iPad-visning endnu. iPad-brugere kan stadig køre iPhone-udgaven. Sæt til `true`, når bordvisningen til iPad er lavet. |
| `ios.config.usesNonExemptEncryption` | `false` | Appen bruger ingen kryptering ud over styresystemets egen. Så slipper man for eksportspørgsmålet ved hver upload. |
| `ios.infoPlist` sprog | `da` | Systemets egne tekster, fx tilbage-knappen, bliver danske. |
| `NSPhotoLibraryAddUsageDescription` | dansk tekst | Kræves af iOS, når nogen gemmer resultatet i Fotos via dele-menuen. |
| `version` | `1.0.0` | Versionen brugerne ser. Byggenummeret styres af EAS (`appVersionSource: remote`, `autoIncrement`). |
| `android.package` | `dk.whistregnskab.app` | Til Google Play senere. |

## Skærmbilleder
Rigtige billeder fra iOS-simulatoren i lyst tema med opdigtede demodata, fem i hver størrelse:

| Filer | Simulator | Størrelse |
|---|---|---|
| `6,3-*.jpg` | iPhone 18 Pro | 1206 × 2622 |
| `6,9-*.jpg` | iPhone 18 Pro Max | 1320 × 2868 |

- **Upload begge sæt.** Apples side (tjekket 23. december 2026) kræver 6,3" ét sted og 6,9" et andet, så begge er det sikre valg.
- **iPhone Duo:** fra april 2027 kræver Apple også billeder til den, når appen bygges med iOS 27.1 SDK eller nyere.

Tag dem igen sådan: kør `node scripts/demo-backup.js > demo.json`, læg filen i Filer på simulatoren, hent den under Backup i appen, og tryk ⌘S i simulatoren. Slå først "Tools button" fra i Expo Gos udviklermenu (stryg på kontakten; et tryk virker ikke).
