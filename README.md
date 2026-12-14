# Pomodoroo

Roo minder dig om mikropauser og skift mellem siddende og stående arbejde. Klik på tomaten i Mac’ens menulinje for at åbne Roo. Luk vinduet for at lade påmindelserne fortsætte i baggrunden. Højreklik på tomaten for at afslutte appen.

Roo foreslår som standard et stillingsskift efter 30 minutter siddende eller 15 minutter stående. Når du klikker på **Jeg rejser mig** eller **Jeg sætter mig**, starter tiden for den nye stilling. Begge tider kan justeres hver for sig under **Indstillinger**.

En mikropause varer 5 minutter. Du starter den selv, og der går som standard 30 minutter fra pausens start til næste påmindelse. Starter du kl. 10.00, slutter pausen kl. 10.05, og næste påmindelse kommer kl. 10.30. I **Indstillinger** kan du ændre intervallet mellem mikropauser eller sætte påmindelserne på pause.

Når det er tid, viser tomaten i menulinjen hvilken påmindelse der venter. Vælg **Indstillinger → Notifikationer i macOS** for at justere systembannerne for Pomodoroo.

## Kør under udvikling

På macOS skal du have Xcodes kommandolinjeværktøjer, Rust 1.99 eller nyere og en Node.js-version, som understøttes af Vite 7.

```sh
npm ci
npm run tauri dev
```

## Byg og test

```sh
npm test
npm run tauri build
```

Mac-appen bygges i `src-tauri/target/release/bundle/macos/Pomodoroo.app`.

## Koden

- `src/App.vue` viser Roo, pauseuret og indstillingerne i macOS’ webview.
- `src-tauri/src/api.rs` registrerer arbejdsdagen i Laravel Rusts servicecontainer. Tauri sender læsninger og ændringer til Laravels lokale `GET`- og `POST /api/workday`-ruter i samme proces.
- `src-tauri/src/workday.rs` beregner de to frister og gemmer tilstanden atomisk i `~/Library/Application Support/dk.pomodoroo.desktop/workday.json`.
- `src-tauri/src/lib.rs` forbinder arbejdsdagen med menulinjen, notifikationer og det ur, der kører, mens vinduet er lukket.

## Roos bevægelser

Roo skifter direkte mellem siddende arbejde, stående arbejde og pause. Hvis du skifter stilling under en pause, strækker Roo ud, indtil pausen slutter, og vender så tilbage til den valgte stilling. Med reduceret bevægelse i macOS viser appen stillbilleder. Nedtællingen følger altid pauseuret i Rust.

De seks overgange tegnes på et canvas i `src/RooTransition.vue`. I `src/roo/motion.js` kan du justere varigheden og timingen af, hvornår Roo rejser sig og løfter elastikken. I `src/roo/draw.js` henter `print` detaljer fra de oprindelige illustrationer, mens `swatch` henter små udsnit af papir, pels og stof til de bevægelige former. Alle koordinater er angivet i de oprindelige illustrationers mål på 724 × 724 pixels.

I de sidste billeder af et skift falder fødderne til ro før hovedet og elastikken. `src/roo/settle.js` bruger første billede fra den næste WebP-animation til at ramme samme positur. Selve afspilningen starter først, når skiftet er færdigt.

De små bevægelser i hver scene er lokale WebP-animationer i `src/assets/`. De kan justeres i `scripts/animate-roo.mjs`. Kør `node scripts/animate-roo.mjs` for at tegne dem igen. Scriptet bruger `dwebp` og `img2webp` fra libwebp. De færdige animationer følger med projektet.

<details>
<summary>Billedprompt til Roos træningselastik</summary>

Det indbyggede ImageGen-værktøj fik den oprindelige pauseillustration som reference. Resultatet ligger i `src/assets/roo-band.webp`.

> Use case: precise-object-edit. Edit the supplied square illustration of Roo for an animated macOS app. Add a clearly readable flat deep teal exercise resistance band stretched between Roo’s two raised fists. He holds one end in each paw, hands wrapped convincingly around it, small folded rubber tips protrude beyond both fists. The band makes an almost straight diagonal behind his ears, with a slim lighter edge, as if he has just pulled it taut overhead. Keep both arms spread in the original asymmetric upward V, and keep the original head, closed eyes, ears, body and feet, overalls, large red tomato patch, orientation, full body scale and position, yellow paper background with the original plants and ground line, square full bleed and original block-printed grain. Lock composition to the reference so this can replace one frame. Single still image, no panels, no borders and no text.

</details>
