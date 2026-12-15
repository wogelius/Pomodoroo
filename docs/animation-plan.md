# Pomodoroo animation plan

**Keep the three illustrations as the standard.** Roo should look like the same character if we pause halfway through a movement. At full speed, we should feel his weight shift, see what his paws are doing and barely notice when a loop begins.

**Character detail.** Keep one smooth contour from the ear root around the cheek into the neck in every pose, including the app icon. No tuft or scalloped locks under either ear. Use the [updated stretch drawing](../src/assets/roo-break.webp) for new work. The Milestone 1 recording preserves the original design.

![The same moment 621 ms into the stretch. The original tuft is on the left. The new smooth cheek and neck are on the right.](./roo-reference/ear-contour.png)

The first experiment is the **standing → break → standing** sequence. It contains the hardest changes in a small space, including a head turn, a changing grip and the band passing between the ears. Solving those once will also help both seated break transitions.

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

- [ ] Note the direction and timestamp of any further changes in color or proportion. Fix anything that breaks the movement, such as a sliding foot or a paw losing its grip. Save the rest for the [artwork pass](#artwork-pass-after-milestone-5).
- [ ] Review at the default 620 × 462 window and the minimum 375 × 430. Compare normal speed first, then quarter speed for diagnosis. Check frame timing in the Mac webview during the first and subsequent plays. Investigate repeated missed frames separately from drawing changes.
- [ ] Reverse and redirect each transition early, midway and late. Try hiding and reopening the app, opening settings, ending a break early, letting it expire and changing posture during a break. Roo should return to the selected posture.
- [ ] Check that the tomato ring stays on the patch, the clock and reminder bars follow the timer, and buttons stay responsive. With Reduce Motion on, show the matching still immediately and keep the countdown running.
- [ ] Keep the [motion tests](../tests/roo-motion.test.js), add checks around drawing changes and interrupted landings, run `npm test` and save the approved clips for future comparisons.

**Done when** all nine rows pass in the app, the timer stays independent of playback and no action waits for a movement to finish.

## Artwork pass after Milestone 5

**Match moving Roo to the three original prints.** The idle loops use the full illustrations. The transitions redraw parts of Roo, so the pose can move smoothly while the palette or silhouette changes. On the right of the [Milestone 3 comparison](./roo-reference/loop-handoffs.mp4), compare Roo at 3.48 s and 3.76 s. His arms are overhead in both frames. Look at the denim shade and the shape of the cheek and ears.

On the right of the [Milestone 4 comparison](./roo-reference/all-directions.mp4), use these times in the full video. Each pair brackets the change between the moving drawing and the print.

| Direction | Compare | What to check |
| --- | --- | --- |
| Sitting → standing | 0.60 and 0.80 s | Warmth of the fur, folds above the knee and height of the far ear |
| Break → sitting | 6.09 and 6.32 s | Seated cheek, denim grain and pocket highlights |
| Sitting → break | 8.57 and 8.82 s | Cheek and ears at full reach, shadows on the bib |
| Standing → sitting | 12.16 and 12.36 s | Width of the bib and cuffs, fullness of the tail and shade of the denim |

- [ ] Compare the closest transition and idle poses side by side at the same scale for all six directions. Use each scene’s own print to preserve its lighting.
- [ ] Match the fur, muzzle, denim, shadows and grain. Overlay the silhouettes to check head size, ear length, shoulder width, limbs and tail.
- [ ] Replay the same moves at app size with the approved timing. Roo should still look like the same drawing as he starts moving and settles.

## Review sheet

Current durations are baselines. Adjust them after the drawings and contacts work.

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
