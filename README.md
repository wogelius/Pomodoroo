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

De seks overgange tegnes på et canvas i `src/RooTransition.vue`. I `src/roo/motion.js` kan du justere varigheden og timingen af, hvornår Roo rejser sig og løfter elastikken. I `src/roo/draw.js` henter `print` detaljer fra de oprindelige illustrationer, mens `swatch` henter små udsnit af papir, pels og stof til de bevægelige former. Overgangene bruger illustrationernes oprindelige koordinater på 724 × 724 pixels.

De små bevægelser i hver scene tegnes på samme canvas ud fra trykkene i `src/assets/roo.webp` og `src/assets/roo-break.webp`. I `src/roo/loop.js` kan du justere, hvor meget Roo bevæger sig. I `src/roo/motion.js` styrer `loopAt` rytmen og tidspunktet for næste billede. Du kan se ændringerne direkte under udvikling uden at bygge særskilte animationer.

Et skift begynder i den positur, der er på skærmen. I de første 200 ms aftager bevægelsen fra den forrige scene, mens Roo flytter vægten. I `src/roo/settle.js` falder fødderne til ro før hovedet og elastikken. Det sidste billede er samtidig det første i den nye scene. Se [sammenligningen af billedfrekvenser og test af overgangene](docs/animation-plan.md#3--join-the-three-loops-to-the-transitions).

<details>
<summary>Billedprompt til Roos træningselastik</summary>

Det indbyggede ImageGen-værktøj fik den oprindelige pauseillustration som reference. Resultatet ligger i `src/assets/roo-band.webp`.

> Use case: precise-object-edit. Edit the supplied square illustration of Roo for an animated macOS app. Add a clearly readable flat deep teal exercise resistance band stretched between Roo’s two raised fists. He holds one end in each paw, hands wrapped convincingly around it, small folded rubber tips protrude beyond both fists. The band makes an almost straight diagonal behind his ears, with a slim lighter edge, as if he has just pulled it taut overhead. Keep both arms spread in the original asymmetric upward V, and keep the original head, closed eyes, ears, body and feet, overalls, large red tomato patch, orientation, full body scale and position, yellow paper background with the original plants and ground line, square full bleed and original block-printed grain. Lock composition to the reference so this can replace one frame. Single still image, no panels, no borders and no text.

</details>

<details>
<summary>Roos profil under ørerne</summary>

Kinden går i en glat kurve fra øret ned til halsen i alle stillinger. Det indbyggede ImageGen-værktøj tegnede området under øret til pausebilledet og ikonet. Kun det lille udsnit blev brugt, så resten af illustrationerne kunne blive på plads. Overgangene, stillbilledet og pauseløkken bruger nu `src/assets/roo-break.webp`. `src/assets/roo-band.webp` er bevaret til sammenligning med den første optagelse.

Pausebilledet blev lavet med `roo-band.webp` som udgangspunkt.

> Edit the supplied square Roo illustration for use as a registered animation frame. Remove the entire dark auburn tuft of hair behind the cheek, directly below the large left-pointing ear. Remove both the broad dark bulge immediately under that ear and the smaller scalloped locks down to the nape. Show the same golden yellow paper in the space they occupied. Give Roo a single smooth, short orange contour from the root of the ear down the back of the round cheek into the existing neck, with only a narrow warm edge shadow. No hair, mane, extra lobes or strands. Preserve the two long pointed ears, the dark rim of the nearer ear, closed eye and brow, smile, muzzle, face angle, teal band, paws, pose and every other detail exactly. Keep the existing grain, colors, lighting, square framing and full body size and placement. Change only the small area below the ear.

Til ikonet brugte vi det oprindelige Mac-ikon i 1024 × 1024 som første billede og den nye pauseillustration som reference. Tauri pakkede resultatet i `src-tauri/icons/icon.png` og `src-tauri/icons/icon.icns`.

> Image 1 is the square Mac icon to edit. Image 2 is a reference for the smooth cheek and neck contour only. Remove the dark brown tuft behind Roo's cheek just below his large left-pointing ear in image 1, including all the bulge under the ear and scalloped locks down to his neck. Restore the warm, golden ochre, grainy paper of image 1 in the space it covered. Follow the single smooth orange curve of the cheek into the neck in image 2 with a narrow edge shadow, no hair or strands. Keep both raised fists EMPTY, with NO exercise band or other object between them. Preserve image 1 exactly everywhere else, especially its ear outlines, orange cheek, expression, arms, plants, overalls, tomato, feet, color and printed paper texture. Match the original size, registration and full-bleed square framing. No new elements, text, margins or icon frame.

</details>
