# Pomodoroo animation plan

**Keep the three illustrations as the standard.** Roo should look like the same character if we pause halfway through a movement. At full speed, we should feel his weight shift, see what his paws are doing and barely notice when a loop begins.

**Character detail.** Keep one smooth contour from the ear root around the cheek into the neck in every pose, including the app icon. No tuft or scalloped locks under either ear. Use the [updated stretch drawing](../src/assets/roo-break.webp) for new work. The Milestone 1 recording preserves the original design.

![The same moment 621 ms into the stretch. The original tuft is on the left. The new smooth cheek and neck are on the right.](./roo-reference/ear-contour.png)

In Milestone 2 we started with **standing → break → standing** to solve the head turn, the changing grip and the passage of the band between the ears. The [artwork pass after Milestone 5](#artwork-pass-after-milestone-5) compares each moving drawing with its print, starting with the shading on Roo’s seated tail.

## What makes the movement look uneven

![Two samples of the original head turn. The cheek, eye and fur below the ear change while the nose stays almost still.](./roo-head-turn.png)

*Standing → break at 620 ms (left) and 621 ms (right). These baseline samples from d91c2f2 isolate the drawing change.*

- **Drawing continuity.** In the [original head turn](./roo-head-turn.png), the face switched between two illustrations while the head pivot moved less than 0.05 pixels in the 724-pixel drawing. Adding frames alone would have left that switch in place.
- **Leaving a loop.** Through Milestone 2, the transition started from a fixed pose. A click halfway through a sway could make Roo’s hips snap back. [Playback](../src/RooTransition.vue) now keeps the last pose drawn.
- **Playback rhythm.** The [loops](../src/roo/motion.js) sample every 60–65 ms. The transitions draw on display refreshes. Milestone 3 compares the two rhythms at app size. Milestone 5 covers dropped frames in the Mac app.

## Five milestones

### 1 · Set the visual reference

[Open the visual reference](./roo-reference/index.html) locally in a browser. Start with **Standing → break** or [watch the full Mac recording](./roo-reference/mac-playback.mp4) at 1×. Choose any movement to compare it with a marked original, read the first impression and inspect the time-stamped crops. The [head turn in the recording](./roo-reference/standing-break.webp) falls between 12.432 and 12.468 s. The two renders above isolate the drawing change more precisely.

- [x] Put the original seated, standing and stretching drawings beside the current movement samples. Mark the nose, eye, ear roots, collar, hip, paws, soles and tomato. Keep the angular outlines, grain, denim seams and warm shadows.
- [x] Record all nine movements below at normal speed in the Mac app. Save a strip of frames around each change of drawing, contact or loop. Note the first distracting moment before looking in slow motion.

**Done when** each movement has a reference, a specific thing to protect and a short list of visible issues. Use the head turn above as the first comparison.

### 2 · Prove the look with one stretch

[Watch the four-second comparison](./roo-reference/standing-stretch.mp4) or [play it at app size](./roo-reference/index.html#stretch). The left side shows `af4948d` and the right shows Milestone 2. Both use the same smooth neck drawing.

- [x] Keep both directions at 1.16 s. Overlaying the rough midpoint on the two prints showed where to lift the brow and round the cheek into the neck. One [intermediate expression](../src/roo/head.js) carries the nose along its arc as the lid covers the pupil.
- [x] Pivot the ears, shoulders and forearms with their grain. The paper stays still. Each [paw](../src/roo/stretch.js) curls along one outline. The same two points anchor the elastic and the folded tips from pickup to full reach.
- [x] Lift the paws off the keys before they close around the slack band. The eyes close as the arms rise. The foot lands before the ears and band settle. On the way down, the band relaxes before the fingers reach the keyboard.

At app size, the head turns through 620–621 ms without a visible jump. The open paw and fist no longer overlap, and both grips hold as the elastic passes behind the muzzle. The [motion tests](../tests/roo-motion.test.js) check the order of contact, the moving landmarks and mid-action reversals. This comparison uses matched WebKit renders from fixed poses. Milestone 3 shows what happens when Roo is already moving.

### 3 · Join the three loops to the transitions

[Watch all three departures](./roo-reference/loop-handoffs.mp4) or [compare them at app size](./roo-reference/index.html#loops). The red labels mark each action. Watch the hip at 2.60 s, the elastic at 5.92 s and the nose at 9.14 s. The left side shows `511439c` and the right shows Milestone 3.

- [x] Keep the typing phrases, trailing tail and held stretch. Check the pose and direction across three repeats of each loop.
- [x] Compare the same 3.60 s sitting movement at 60 frames × 60 ms and 120 frames × 30 ms. Keep the original rates for all three loops.
- [x] Leave each loop in both directions at the start, quarter, midpoint and three-quarter mark. Start with the widest standing sway.
- [x] Match the destination’s first frame on the first and subsequent visits.

**From the widest sway.** The old WebP player couldn’t tell us which frame was on screen. We tried controlling the standing loop on the transition canvas first. All three [loops](../src/roo/loop.js) now sample the original prints there. A click uses the last visible pose, even if a callback is late. Its offsets ease out over the first 200 ms of the move. A second click carries the remaining offsets forward. The [landing](../src/roo/settle.js) uses the very same frame that starts the next loop.

**Seated comparison at 310 × 310.** The extra samples made the small upward taps smoother. The head nod and ear flick read clearly at both rates. The improvement at the keyboard felt too small to double the number of redraws throughout a work session.

| Same seated print and motion | Animated WebP | CPU time to decode one loop | Canvas time per loop |
| --- | ---: | ---: | ---: |
| 60 × 60 ms | 386,196 bytes | 30 ms | 89 ms |
| 120 × 30 ms | 599,936 bytes | 49 ms | 180 ms |

The WebP trial used the generator from `511439c` with only the sample count and delay changed. The decode column measures libwebp CPU time over repeated full decodes. The canvas column averages three warm loops in an offscreen Mac WKWebView, timing each paint through a one-pixel readback. The same check averaged 2.0 ms per standing frame and 2.8 ms per break frame. The player sleeps between samples and through the holds in the stretch. It ships neither WebP variant and reuses a single 608 × 608 sheet. These local measurements exclude display scheduling and the workday UI.

**Checks.** All 24 WebKit departures matched the preceding frame pixel for pixel. First and repeat landings matched frame zero. The [loop tests](../tests/roo-loop.test.js) cover the seams, pinned details, the largest sway and redirects during the shift and landing. A rapid capture test exposed swapped red and blue channels in WebKit. Keeping the pixel buffer on a separate canvas with `willReadFrequently` passed 9,360 app-sized samples. An offline run of the built UI also checked interruption, Reduce Motion, the tomato ring and the running countdown. Full Mac app timing remains in Milestone 5.

**Done when** each loop repeats three times without an obvious seam and all 24 departures (six directions × four starting points) respond immediately without a posture reset.

### 4 · Finish the remaining four directions

[Watch the round trip](./roo-reference/all-directions.mp4) or [jump to any revised move at app size](./roo-reference/index.html#tour). Milestone 3 (`b243df3`) is on the left. Milestone 4 is on the right. Roo goes from sitting to standing to a stretch and back to the stool, then takes the route in reverse.

- [x] **Sitting ↔ standing, 0.96 s.** Roo leans forward and tucks one foot at a time under his knees. Both feet are planted by 349 ms. The thigh lifts before the stool rolls at 426 ms. The tail rises clear of the wheels and the fingertips follow the keyboard. On the way down, the cushion is under Roo by 535 ms, before he puts his weight on it.
- [x] **Sitting ↔ break, 1.42 s.** Roo closes his paws around the elastic as he rises. He steps out and lifts the band without pausing at the standing desk. The return has its own timing. The rear foot lands by 855 ms and the stool arrives by 933 ms. The keyboard meets the fingertips after Roo sits.

The [motion tests](../tests/roo-motion.test.js) check foot and keyboard contact, tail clearance, the order of the return and changes of direction. Both standing stretches keep the Milestone 2 timing and shoulder movement.

**Playback checks.** The comparison runs both Vue players in WebKit with a shared clock. In a separate WebKit check, all 24 starts matched the previous frame and all 72 landings matched the first frame of the destination loop. Across 120 interruptions, the player kept the last frame on screen and reached the requested loop. Live Mac playback timing remains for Milestone 5.

### 5 · Check the complete app

[Watch both Mac windows](./roo-reference/mac-windows.mp4) or [choose a movement and speed](./roo-reference/index.html#mac). All nine movements passed the playback review. The two recordings follow the original 27.1 s sequence with separate workday clocks. Their countdowns can tick a fraction of a second apart.

- [x] Review all three loops and six transitions at 620 × 462 and 375 × 430, first at 1× and then at ¼×. The feet, stool and grips kept their contacts. The remaining color and silhouette changes are marked for the [artwork pass](#artwork-pass-after-milestone-5).
- [x] Reverse each direction and redirect it to the third pose at 81 ms, halfway through, halfway through the chest blend and 51 ms before landing. In all 96 WebKit cases, the first frame kept the previous pixels and the landing matched the destination loop.
- [x] Hide and reopen the window, visit settings, end a break early and let one expire. In a separate Mac run with ten seconds left on the break, selecting standing kept Roo stretching until the deadline. The clock caught up on reopening and Roo returned to standing. Both reminder bars followed their timers and the ring stayed on the tomato. A simulated Reduce Motion change in WebKit switched to the matching still while the countdown continued.
- [x] Add [checks for drawing changes and interrupted landings](../tests/roo-motion.test.js) and [both grips during release](../tests/roo-loop.test.js). All 26 JavaScript and 9 Rust tests passed. The production frontend and Mac release both built successfully.

**Minimum window.** When a reminder became due, the snooze action shrank Roo from 236 to 200 pixels. During a break the extra posture button pushed both reminder bars past the bottom of the window. Compare the [old layout](./roo-reference/reminder-before.png) with the [revised layout](./roo-reference/reminder-after.png). The controls now make room by tightening their spacing and hiding the button icons when both actions share the countdown row. Roo stays 236 pixels wide.

**Elastic release.** Leaving a partially relaxed stretch exposed a slow calculation in the first 200 ms. We could reproduce it with canvas painting disabled. Moving the calculation for each grid point into [its own function](../src/roo/loop.js) kept all 377 sampled images pixel-identical to `e0fa989`. Across 15 early exits with 282 samples per version, the slowest grid calculation fell from 60 ms to 10 ms. The median stayed at 2 ms. The combined grid and resampling time exceeded 15 ms four times before the change and zero times after.

**Frame timing.** We ran the production frontend in a visible Mac WKWebView with an in-memory workday on a 60 Hz display, with recording off. Each fresh window ran the six directions twice. We measured the time between animation callbacks within each move. The first callback arrived 3–16 ms after the action. The median and 95th percentile were both 17 ms in all four runs.

| Window | Pass | Intervals | Longest | Over 25 ms |
| --- | --- | ---: | ---: | ---: |
| 620 × 462 | First | 424 | 19 ms | 0 |
| 620 × 462 | Repeat | 426 | 20 ms | 0 |
| 375 × 430 | First | 425 | 19 ms | 0 |
| 375 × 430 | Repeat | 425 | 18 ms | 0 |

These intervals describe WebKit scheduling. They cannot establish which frames reached the display. An earlier run included a 143 ms gap between two callbacks that each took less than 1 ms. We could not attribute that gap to the drawing code. The idle loops use separate timers. Outside the deliberate holds, their median callback intervals were 60 ms seated, 64 ms standing and 60 ms stretching.

## Artwork pass after Milestone 5

**Match moving Roo to the three original prints.** The idle loops use the full illustrations. The transitions redraw parts of Roo, so the pose can move smoothly while the palette or silhouette changes. Hold the prints, loop motion, contacts, blend times and [approved durations](#review-sheet) fixed so we can judge the drawing changes on their own.

**Stages A through E are complete.** [Watch the final Mac comparison](./roo-reference/index.html#final) or [read the results](#e--review-in-the-mac-app). For earlier stages, [watch the weight shift and interrupted moves](./roo-reference/index.html#motion), [compare B and C with Milestone 5](./roo-reference/index.html#contours), [toggle the three poses against their prints](./roo-reference/index.html#poses) or [compare colors and grain](#b4--repeat-the-twelve-comparisons).

**After each change in B and C**, replay the affected move in both directions beside Milestone 5. Watch at 1× at app size, then at ¼× around the blend. Note the first visible difference and its time. If a shape or swatch is shared, render all three pairs below again to catch a regression in another pose.

### A · Compare the drawings at the same scale

**[Review the six moves and twelve comparisons](./roo-reference/index.html#artwork).** Choose a move and watch both Mac windows at 1×. Look for the first change in the drawing as Roo leaves one print and settles into the next. Then compare the five frames in each row. Expand **Compare outlines at rest** to separate a change of shape from a nod, a finger tap or a foot tuck.

![Three pairs at the same scale. The top row shows the transition drawings for full stretch, standing and sitting. The bottom row shows the first frame of each idle loop.](./roo-reference/artwork-baseline.webp)

*Milestone 5 (`a613f6f`), rendered in WebKit at 310 pixels per square. Read down each column. The top row exposes the drawing normally covered by the print at rest. The bottom row is what the player actually shows.*

| Outline overlay | Where the drawings differ | What to keep in place |
| --- | --- | --- |
| [Sitting](./roo-reference/artwork/sitting-edges.webp) | The near ear reaches farther left. The lap loses the fan of folds under the hip button. The tail darkens near the tip and the cuff overlaps the rear leg differently. | Nose, weight on the cushion, heel positions and clearance around the wheels |
| [Standing](./roo-reference/artwork/standing-edges.webp) | The ear tips agree closely. The drawn forearm is brighter, the neck is darker, the trouser grain repeats and the pocket line is thinner. | Ear roots, shoulder, fingertips on the keyboard and both soles |
| [Full stretch](./roo-reference/artwork/break-edges.webp) | The pale muzzle ends in a sharp point above a dark strip on the neck. The printed cheek flows into the throat. The printed trouser seam forks near the knee and the lower tail is slimmer. | Closed eye, nose, both grips, folded tips and tomato patch |

**In Milestone 5 the seated tail changed color even when it barely moved.** In [sitting → standing](./roo-reference/artwork/sitting-standing.webp) and [sitting → break](./roo-reference/artwork/sitting-break.webp), the rear foot starts to tuck while the tail tip moves less than half a pixel in the 724-pixel drawing. The end of the tail turns from orange to brown. Both [standing → sitting](./roo-reference/artwork/standing-sitting.webp) and [break → sitting](./roo-reference/artwork/break-sitting.webp) show the reverse. All four changes appear in both Mac windows. Compare 4.70–4.83 s with 26.18–26.33 s in the [recording](./roo-reference/mac-windows.mp4).

The difference is local. In a 12 × 12 patch near the tip at (154, 684), the Milestone 5 drawing averages RGB (148, 47, 3) and the seated print averages (238, 107, 14). On the bend at (61, 562), the two samples agree within two levels per channel.

**The denim loses grain in all three poses.** At full stretch, a patch on the thigh at (338, 460) has nearly the same color in both drawings. The average difference between neighboring pixels falls from 5.4 levels in the print to 2.4 in the redraw. The split seam and the lighter grain return together as Roo settles. Compare [standing → break](./roo-reference/artwork/standing-break.webp) with [break → standing](./roo-reference/artwork/break-standing.webp).

<details>
<summary>How to repeat the comparison</summary>

- [x] Capture the three pairs above with the [painter](../src/roo/draw.js) in a temporary WebKit preview. For the top row, pass each `poses[scene]` through `drawRoo` by skipping the early return and final `paintLoop` call. For the bottom row, render `loopAt(scene, 0).pose` normally. Use the 608 × 608 canvas. Both work loops already move a paw in frame zero.
- [x] Save both ends of all six moves using the normal painter and the [frame guide below](#frame-guide-for-all-six-directions). Keep the crop fixed. Check the changes against the original timestamps in the two-window Mac recording. Its loop phases can differ from the controlled renders.
- [x] At 724 × 724, overlay the uncovered endpoint drawing in blue and its source print in orange. Use the left and right [work illustrations](../src/assets/roo.webp) and the [smooth-neck stretch](../src/assets/roo-break.webp). Dark edges coincide. Compare strong color gradients after light smoothing, with no repositioning. For color and grain use the original unsmoothed squares. Average the RGB channels in 12 × 12 patches centered on the listed coordinates. Estimate grain by averaging absolute differences between horizontal neighbors across all three channels.

</details>

### B · Match materials, colors, shadows and grain

Keep the outlines and pivots fixed throughout B. Use each scene’s own print for the lighting and repeat the measurements from A on the uncovered drawing.

#### B1 · Seated tail

[Watch the four moves](./roo-reference/artwork/seated-tail.mp4) or [jump to any seated blend at app size](./roo-reference/index.html#seated-tail). Milestone 5 is on the left and B1 is on the right. Watch the tip under the stool as the rear foot tucks. The first clear difference appears around 150 ms into the rise.

![Sitting to standing at 0, 168 and 202 ms. The Milestone 5 tail turns brown in the top row. The B1 tail stays orange in the bottom row.](./roo-reference/artwork/seated-tail.webp)

- [x] Isolate the layers in [`tail`](../src/roo/roo.js) at 0, 168 and 202 ms of [sitting → standing](./roo-reference/artwork/sitting-standing.webp). At 202 ms the bare fur near the tip averaged RGB (233, 101, 10). The shading along the tail brought it down to (189, 68, 5). The trouser shadow darkened it again to (148, 47, 3). The three edge strokes left that sample unchanged.
- [x] Keep the trouser shadow close to the hip as the tail curls underneath it. Carry the light around the bend and place the dark rim along the existing underside curve. The seated shading eases out as Roo stands. The outline, pivots and timing stay fixed.
- [x] Replay both departures and both returns at 1× and ¼×. The tip stays orange as the tail clears the wheels. The uncovered standing and stretching drawings matched Milestone 5 pixel for pixel.

**Measured in WebKit.** The uncovered tip now averages RGB (237, 107, 14), within one level of the print. The bend stayed at (236, 105, 12). The tip’s grain rose from 0.7 to 2.9 levels against 2.3 in the print. Across the twenty seated samples in the [frame guide](#frame-guide-for-all-six-directions), the tip stayed within two levels per channel of the print at both 310 and 236 pixels wide.

#### B2 · Denim in all three poses

- [x] Take the grain from each print’s own thigh. The first samples repeated bright rectangles at the edges. [Separate the grain from the broad areas of light](../src/roo/draw.js) once per sample, then shade the lap, pocket and knee on the moving drawing.
- [x] [Anchor the fabric](../src/roo/materials.js) between hip and ankle on the front leg, waist and ankle on the back leg, and shoulder and hip on the bib and straps. The [cuffs](../src/roo/roo.js) turn with the ankles. Their rolled edges keep the texture of the original stretch.
- [x] Replay all six moves side by side at 1× and ¼×. In **sitting → standing**, the grain on the lap stays visible at 168 ms while the printed folds fade. In **standing → break**, watch the thigh at 958 ms. The seam still divides above the knee, but the fabric keeps its texture.

#### B3 · Fur and muzzle

- [x] Light the [neck](../src/roo/roo.js) and [arms](../src/roo/stretch.js) separately. At 199 ms in **standing → break** the neck keeps the warm edge of the green print as the hands lift. The forearm no longer brightens across its whole length. The far arm leaves the shadow of the bib as it rises.
- [x] Blend each print’s [cheek and muzzle](../src/roo/head.js) as the head turns. At 962 ms the dark strip under the chin has softened. The pointed end of the muzzle still rounds off as the print takes over. The standing and stretched tails now pick up their own light while the seated tip keeps the B1 shading.
- [x] Check the [window](../src/roo/room.js) separately. Its rim used to switch between two colors at 480 ms in **sitting ↔ standing**. Blend both colors through the rise and let more green show through behind the muzzle. The printed window still has a softer edge.

#### B4 · Repeat the twelve comparisons

[Watch the 11 s comparison](./roo-reference/artwork/b/materials.mp4) or [choose a move and playback speed](./roo-reference/index.html#materials). Use **Compare frames** to pause on a move. Switch between **Milestone 5** and **B · Materials** to keep the crop fixed. The recording uses the WebKit painter on one clock, with a short hold between moves.

![The seated lap, standing neck, stretched cheek and thigh. Milestone 5 is on the left, stage B in the middle and each original print on the right.](./roo-reference/artwork/b/materials.webp)

**The stretched thigh keeps the print’s color and nearly all its grain.** Each entry gives the average RGB and the variation between horizontal neighbors, using [A’s method](#a--compare-the-drawings-at-the-same-scale) on 12 × 12 patches. The uncovered drawings use the full 724 × 724 coordinates.

| Patch center | Milestone 5 · RGB / grain | Stage B · RGB / grain | Print · RGB / grain |
| --- | --- | --- | --- |
| Seated tip (154, 684) | 148, 47, 3 / 0.7 | 237, 107, 14 / 2.9 | 238, 107, 14 / 2.3 |
| Seated bend (61, 562) | 236, 105, 12 / 5.3 | 236, 105, 12 / 5.3 | 234, 104, 10 / 4.2 |
| Seated lap (209, 493) | 40, 50, 55 / 3.2 | 53, 58, 57 / 9.4 | 55, 59, 58 / 9.5 |
| Standing thigh (281, 451) | 44, 53, 58 / 4.4 | 46, 56, 59 / 6.9 | 45, 54, 58 / 6.9 |
| Stretched thigh (338, 460) | 41, 51, 56 / 2.4 | 40, 54, 57 / 5.3 | 40, 54, 57 / 5.4 |
| Standing neck (287, 206) | 216, 86, 9 / 1.8 | 234, 115, 16 / 3.1 | 233, 116, 16 / 3.9 |
| Standing forearm (368, 325) | 239, 112, 16 / 3.2 | 227, 102, 11 / 2.5 | 225, 103, 11 / 2.6 |
| Stretched cheek (319, 143) | 232, 100, 10 / 2.3 | 244, 122, 13 / 2.8 | 245, 122, 14 / 3.7 |
| Stretched muzzle (368, 150) | 254, 208, 105 / 0.3 | 254, 199, 82 / 0.3 | 253, 198, 81 / 0.3 |

- [x] Render both ends of all six moves using the [frame guide](#frame-guide-for-all-six-directions). Check at 1× and ¼×. At both 310 and 236 pixels wide, the three denim samples stayed within three levels per channel of their prints across all 60 frames. The seated tip and bend also held that tolerance in the 20 seated frames.
- [x] Check for a flash as the weight shifts. The fabric briefly gained a dark rim at 349 ms into the rise. Keeping the base under the translucent edge and giving each piece its own pattern transform removed the jump. [Regression tests](../tests/roo-materials.test.js) check the moving anchors, the blend at partially covered edges and the window tint.
- [x] Mark the remaining shape differences on the [stretch](./roo-reference/artwork/b/break-edges.webp), [standing](./roo-reference/artwork/b/standing-edges.webp) and [seated](./roo-reference/artwork/b/sitting-edges.webp) overlays. The numbered notes appear below each map in the viewer.

**Timing check.** Preparing the swatches took the first drawing callback to 31 ms in the default window and 29 ms in the minimum window. Keeping both temporary canvases on the CPU brought that callback down to 13 ms in each. We repeated the [Milestone 5 WebKit check](#5--check-the-complete-app) with recording off. Across two passes per window, the 95th percentile was 17 ms in every pass. The longest of 1,700 callback intervals was 20 ms. All 212 idle frames matched B1 pixel for pixel.

**Starting point for C.** After B the strongest remaining changes at full reach were the corner under the muzzle, the fork in the trouser seam and the width of the tail. Compare [916–1030 ms on the way up](./roo-reference/artwork/b/standing-break.webp) with [131–244 ms on the way down](./roo-reference/artwork/b/break-standing.webp).

### C · Match silhouettes, facial features and illustrated details

[Toggle the drawings against the three prints](./roo-reference/index.html#poses) or [replay the moves beside Milestone 5](./roo-reference/index.html#contours). Pause the film and switch the right side between B and C to hold the same instant. **Compare frames** opens the ten samples for that move.

![Stage B, stage C and the corresponding original print. Compare the cheek, fork in the seam, lower tail, bib, near ear and lap creases.](./roo-reference/artwork/c/contours.webp)

- [x] **Face at full reach.** The [cheek, muzzle and jaw](../src/roo/head.js) now give the [neck](../src/roo/roo.js) three shared points to follow. The pale cheek curves into the throat while the nose stays at (414, 89). The near ear has its own moving rim. Using only the printed inner fold keeps the teal edge of the band out of the ear at 522 ms.
- [x] **Head turn.** Compare [the turn in both directions](./roo-reference/artwork/c/turn.webp). The eye closes continuously through 620–621 ms. At 916 ms on the way up the drawing is uncovered. The head passes half opacity at 962 ms and the print carries the last turn from 1030 to 1160 ms. On the way down compare 0, 131, 199 and 244 ms. Matching the [curve into the far grip](../src/roo/stretch.js) removed a doubled highlight at 962 and 199 ms. The band passes between the ears and behind the muzzle. The [collar mask](../src/roo/settle.js) stayed in place.
- [x] **Full stretch.** The [upper arm and forearm](../src/roo/stretch.js) share the bend at the elbow. The crease opens under the shoulder and the wrist narrows into the grip. The grips stay at (118, 121) and (473, 57). The long seam now forks above the knee and follows the leg to the cuff. Compare the lower tail at [958 ms from standing](./roo-reference/artwork/c/standing-break.webp) and [1217 ms from sitting](./roo-reference/artwork/c/sitting-break.webp).
- [x] **Standing.** The muzzle sits above a narrower bib. The pocket turns independently of its button. The curved stitching and short fold at the knee stay visible as the tail tapers toward the floor. Check the ear tips and cuff edges on both landings at [796 ms from sitting](./roo-reference/artwork/c/sitting-standing.webp) and [962 ms from the stretch](./roo-reference/artwork/c/break-standing.webp).
- [x] **Sitting.** The near ear narrows, the cheek rounds out and the strap meets the bib at the button. A second smile appeared at 165 ms during the first review. Moving its corner to (318, 205) and tracing the printed arc kept a single line through the blend. The lap creases fan out below the pocket and the rolls follow the ankles through the first foot tuck. Watch the thigh settle on the cushion and the tail curl under the stool at [793 ms from standing](./roo-reference/artwork/c/standing-sitting.webp) and [1228 ms from the stretch](./roo-reference/artwork/c/break-sitting.webp).

**First visible differences.** In the [11 s film](./roo-reference/artwork/c/contours.mp4), watch at 1× at app size, then ¼× at each blend. On both departures from sitting the ear rim and lap folds start to separate from Milestone 5 around 150–167 ms. From standing, watch the strap and elbow around 150 ms toward sitting and 167 ms toward the stretch. On both returns from the stretch, the lower tail and cheek begin to differ around 183 ms. The printed shading is still softer under the chin and the seated cuff has a stronger highlight.

**At rest, 96.4% of strong edges in the twelve marked areas matched within one app pixel**, up from 74.0% in B. The largest gains were at the seated ear tip (22% to 94%) and the lower tail at full reach (36% to 95%). The four marks in each row cover the same regions in B and C.

| Pose | Marked details | Stage B | Stage C |
| --- | --- | ---: | ---: |
| Full stretch | Cheek, forearm, fork in the seam, lower tail | [57.3%](./roo-reference/artwork/b/break-edges.webp) | [95.2%](./roo-reference/artwork/c/break-edges.webp) |
| Standing | Muzzle, bib, knee seam, tail tip | [85.8%](./roo-reference/artwork/b/standing-edges.webp) | [98.0%](./roo-reference/artwork/c/standing-edges.webp) |
| Sitting | Ear tip, strap, lap folds, cuffs | [75.7%](./roo-reference/artwork/b/sitting-edges.webp) | [95.8%](./roo-reference/artwork/c/sitting-edges.webp) |

<details>
<summary>How to repeat the outline measurements</summary>

Use [A’s uncovered drawings](#a--compare-the-drawings-at-the-same-scale) and the original prints at 724 × 724. Keep the four circles in each B overlay fixed. The triples below give the center and radius in source pixels, in the order marked on each map.

| Map | 1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- |
| [Stretch](./roo-reference/artwork/c/break-edges.webp) | 351, 169, 27 | 198, 159, 33 | 425, 429, 43 | 131, 640, 34 |
| [Standing](./roo-reference/artwork/c/standing-edges.webp) | 326, 163, 22 | 339, 266, 25 | 348, 428, 32 | 69, 670, 24 |
| [Sitting](./roo-reference/artwork/c/sitting-edges.webp) | 183, 39, 21 | 282, 316, 28 | 207, 455, 29 | 327, 597, 29 |

Smooth each RGB channel horizontally and vertically with weights ¼, ½, ¼. Subtract the left neighbor from the right and the top neighbor from the bottom. Keep a pixel if the length of that gradient reaches 37.5 levels in any channel, halfway up the overlay’s intensity scale.

For each retained pixel inside a circle, find the nearest strong edge in the other image. Count a match within 724 / 310 source pixels, one pixel at the default app size. Repeat from print to drawing so missing lines count too. Divide the total matches by the total edge pixels in both directions. The percentage describes the marked details only. Changes in shadow or line weight can also affect it.

</details>

**Checks.** All 212 idle frames matched B pixel for pixel. The twelve start and end frames matched Milestone 5. Across the 60 samples in the [frame guide](#frame-guide-for-all-six-directions), the thigh, lap and seated tail patches stayed within three RGB levels per channel of the prints at 310 and 236 pixels wide. The [four new artwork tests](../tests/roo-artwork.test.js) check the facial landmarks, their continuity, tail thickness and the seam at the moving cuff. All 33 JavaScript and 9 Rust tests passed, and the production frontend built successfully.

**Playback in WebKit.** On both routes into the break, the countdown ring appeared within 0.35 pixels of the tomato’s center in the default window and 0.30 pixels in the minimum window. We ran the built interface twice at each size with recording off. The 95th percentile between callbacks was 17 ms in every pass. The longest of 1,700 intervals was 21 ms.

### D · Check the drawings in motion

[Choose a move and speed](./roo-reference/index.html#motion) or [open the 16.4 s film](./roo-reference/artwork/d/motion.mp4). The first four moves compare C on the left with D on the right. From 7.6 s, both sides show D. The left side completes the original move. A red line above the right side marks each change of direction. The film holds the landing pose between moves.

- [x] **Sitting ↔ standing.** Compare [the cuff at 245 ms and the tail at 450 ms](./roo-reference/artwork/d/motion.webp) on the rise. The [rear cuff](../src/roo/roo.js) now follows the angle of the shin. A narrow edge of denim keeps the front stitch visible as the legs cross. The pocket turns with the hip and the tail keeps its taper as it swings past the wheels. Both feet plant by 349 ms, before the stool rolls at 426 ms. On the way down, the cushion is in place by 535 ms. The far forearm and knuckles now meet the typing print without a second outline above the keys.
- [x] **Sitting → break and break → sitting.** Follow the [fingertips from the keyboard to the band](./roo-reference/artwork/d/contacts.webp). At 535 ms on the rise, the [thumb shadows](../src/roo/stretch.js) begin to show as the fingers curl. On the return, both paws still hold the lowering band at 780 ms. The second stitch disappears behind the turning knee before it can form a loop. At 831 ms the thigh covers the base of the tail. The rear foot lands by 855 ms and the stool is back by 933 ms.
- [x] **Standing ↔ break.** Start at the widest sway or with the band relaxed. Reverse during the face turn at 620 ms on the way up or 540 ms on the way down. Switch to sitting halfway through the head blend at 962 ms up or 199 ms down. Watch the eye, the pocket and the grain beside the seam through the next few frames. At 1× and ¼×, the fur and denim changed gradually and the grain stayed on the cloth.

**Light and drawing order.** On the seated rise, [the nearest print](../src/roo/motion.js) changes twice, at 550 and 799 ms. On the return it changes at 690 and 768 ms. The light already follows the continuous pose, so we kept the [material blends](../src/roo/materials.js). Across all eight switches in the six moves, samples taken 0.0001 ms to either side differed by at most two RGB levels per channel. Rendering the same pose again after a different sequence sometimes changed a channel by one level, also seen on consecutive WebKit repaints without a click.

**Interruption checks.** We ran the built interface in WebKit with a controlled clock at 620 × 462 and 375 × 430. The 256 cases include the [Milestone 5 interruptions](#5--check-the-complete-app) plus the tuck, turn, reach and partial blends. Every click kept the last visible pixels. Every landing matched the first frame of the destination loop. All 212 idle frames matched C pixel for pixel. Joint positions and blend values matched C at every millisecond of all six moves.

**Regression tests.** The [three new checks](../tests/roo-artwork.test.js) cover the crossed cuffs and seam, the taper and base of the tail, and the forearm above the keyboard. All three failed against C and pass on D. All 36 JavaScript and 9 Rust tests passed, and the production frontend built successfully. The live callback timing check belongs to the Mac review below.

### E · Review in the Mac app

[Compare Milestone 5 with E](./roo-reference/index.html#final) or [watch the final Mac windows](./roo-reference/artwork/e/final.mp4). Both films follow the [same 27.1 s sequence](./roo-reference/index.html#mac). Each recording used a separate workday clock, so a tap or countdown tick can fall on a different frame. The [twelve close-ups](./roo-reference/artwork/e/handoffs.webp) start from loop frame zero and use the exact times in the [frame guide](#frame-guide-for-all-six-directions).

**Front foot.** At 12.77 s on the reach from standing, the inner toe crease briefly split in two. The [moving foot](../src/roo/roo.js) now spreads the two marks as the stance widens, keeping the heel, sole and tip in place. Compare [the drawing, blend and print](./roo-reference/artwork/e/toes.webp) at 916, 958 and 1,030 ms. The same change applies as Roo lowers the band at 18.61 s, reaches from sitting at 23.83 s and starts back to the stool at 25.21 s.

**What still changes at ¼×.** Times are seconds into the [comparison film](./roo-reference/artwork/e/comparison.mp4).

| Print | Leaving | Arriving | Visible detail |
| --- | --- | --- | --- |
| Sitting | To standing 4.77 · to break 22.77 | From standing 21.39 · from break 26.26 | The cuff lightens slightly as Roo sits. The lap folds stay visible and the tail stays orange through the turn. |
| Standing | To break 11.97 · to sitting 20.77 | From sitting 5.42 · from break 19.39 | The line at the elbow and the shadow behind it change strength. The fingertips follow the keys. |
| Break | To standing 18.60 · to sitting 25.20 | From standing 12.76 · from sitting 23.82 | The shadow under the chin softens at full reach and deepens as the band comes down. Both paws keep their grips. |

- [x] **Mac playback.** We recorded all nine movements in isolated Tauri windows at 620 × 462 and 375 × 430. At 1× and ¼×, with Roo 310 and 236 pixels wide, none of the twelve handoffs showed an abrupt change of drawing. The feet, stool, fingers and band kept their contacts.
- [x] **WebKit.** All 212 idle frames at each size matched Milestone 5 pixel for pixel. Across 24 loop departures per size and [96 interruptions](#5--check-the-complete-app) in total, every start preserved the last visible pixels. Every landing matched frame zero of the destination loop.
- [x] **Reduce Motion and countdown.** With Reduce Motion simulated in WebKit, all three poses held still and the timer kept running. On both routes into a break, the ring stayed within 0.36 pixels of the tomato’s center with motion on or off. Early exit and natural expiry both returned Roo to the requested posture.
- [x] **Regression and builds.** The [toe and foot check](../tests/roo-artwork.test.js) fails on D and passes on E. With `npm test`, all 37 JavaScript and 9 Rust tests passed, including the [contacts and reversals](../tests/roo-motion.test.js) and [loop checks](../tests/roo-loop.test.js). Both `npm run build` and `npm run tauri build` succeeded. The local Mac app passed ad hoc signature verification. It is not notarized.

**Callback timing.** We repeated the [Milestone 5 check](#5--check-the-complete-app) on a 60 Hz Mac display with recording off. The median stayed at 17 ms in every pass. The 95th percentile matched Milestone 5 at 17 ms in three runs and reached 18 ms on the repeat in the default window. We measured 1,700 intervals per version, with none over 25 ms. These measurements cover the time between WebKit callbacks within the six transitions. They cannot establish which frames reached the display.

| Window | Pass | Intervals | 95th percentile | Longest | Over 25 ms |
| --- | --- | ---: | ---: | ---: | ---: |
| 620 × 462 | First | 425 | 17 ms | 20 ms | 0 |
| 620 × 462 | Repeat | 426 | 18 ms | 18 ms | 0 |
| 375 × 430 | First | 424 | 17 ms | 20 ms | 0 |
| 375 × 430 | Repeat | 425 | 17 ms | 18 ms | 0 |

The display slept during an additional run at 620 × 462, so we excluded that run.

### Frame guide for all six directions

On the right of the [Milestone 3 comparison](./roo-reference/loop-handoffs.mp4), compare Roo at 3.48 s and 3.76 s. His arms are overhead in both frames. Look at the denim shade and the shape of the cheek and ears.

On the right of the [Milestone 4 comparison](./roo-reference/all-directions.mp4), use these times in the full video. Each pair brackets the change between the moving drawing and the print.

| Direction | Compare | What to check |
| --- | --- | --- |
| Sitting → standing | 0.60 and 0.80 s | Warmth of the fur, folds above the knee and height of the far ear |
| Break → sitting | 6.09 and 6.32 s | Seated cheek, denim grain and pocket highlights |
| Sitting → break | 8.57 and 8.82 s | Cheek and ears at full reach, shadows on the bib |
| Standing → sitting | 12.16 and 12.36 s | Width of the bib and cuffs, fullness of the tail and shade of the denim |

For closer inspection in the [Mac film](./roo-reference/mac-windows.mp4), look at the cheek and ear as the band reaches full extension around 12.72–12.96 s and the pocket as Roo sits around 26.19–26.30 s.

For repeatable renders, count **milliseconds from the start of each move**. The ranges cover the first layer change through the last. The three samples inside each range give the first whole millisecond when each layer crosses half opacity, in playback order. The [layers](../src/roo/settle.js) split at the collar and waist. In the stretch the head layer also covers the raised arms and most of the bib.

| Direction | Leaving the print | Chest / head / legs | Returning to a print | Legs / head / chest |
| --- | ---: | ---: | ---: | ---: |
| Sitting ↔ standing | 108–202 | 144 / 165 / 168 | 759–853 | 793 / 796 / 817 |
| Standing ↔ break | 131–244 | 174 / 199 / 203 | 917–1030 | 958 / 962 / 987 |
| Sitting → break | 112–209 | 149 / 171 / 174 | 1176–1290 | 1217 / 1221 / 1246 |
| Break → sitting | 132–247 | 176 / 201 / 205 | 1189–1297 | 1228 / 1232 / 1256 |

Use `transition(loopAt(source, 0).pose, target).at(ms)` for these samples. For the closest uncovered drawing, use the last millisecond of the departure range and one millisecond before the arrival range. The actual player draws on display refreshes and can skip these exact times.

## Review sheet

Keep these durations for the artwork pass. Record any timing concerns separately.

| Movement | Current duration | What to watch |
| --- | ---: | --- |
| Sitting loop | 3.60 s | Typing comes in small phrases. A quiet ear flick fills a pause. The laptop stays still. |
| Standing loop | 5.20 s | The hips lead the sway, the tail follows and both soles stay planted. |
| Break loop | 4.32 s | The band relaxes and tightens from the shoulders. Both grips hold and the tomato stays still. |
| Standing → break | 1.16 s | The face turns smoothly and the band clears the muzzle. |
| Break → standing | 1.16 s | Tension releases, weight returns and the paws meet the keyboard. |
| Sitting → standing | 0.96 s | Roo leans forward, takes weight on his feet and clears the stool as the desk rises. |
| Standing → sitting | 0.96 s | The stool is under the hips before contact. The tail curls clear of the wheels. |
| Sitting → break | 1.42 s | One rise flows into a reach without stopping at the standing desk. |
| Break → sitting | 1.42 s | The band lowers, the stool arrives and the body settles before typing resumes. |

The [source illustrations](../src/assets/), [loops](../src/roo/loop.js), [timing](../src/roo/motion.js), [body](../src/roo/roo.js), [room](../src/roo/room.js) and [landing](../src/roo/settle.js) are the starting points for the work.
