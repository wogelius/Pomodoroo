# Pomodoroo animation plan

**Keep the three illustrations as the standard.** Roo should look like the same character if we pause halfway through a movement. At full speed, we should feel his weight shift, see what his paws are doing and barely notice when a loop begins.

**Character detail.** Keep one smooth contour from the ear root around the cheek into the neck in every pose, including the app icon. No tuft or scalloped locks under either ear. Use the [updated stretch drawing](../src/assets/roo-break.webp) for new work. The Milestone 1 recording preserves the original design.

![The same moment 621 ms into the stretch. The original tuft is on the left. The new smooth cheek and neck are on the right.](./roo-reference/ear-contour.png)

The first experiment is the **standing → break → standing** sequence. It contains the hardest changes in a small space, including a head turn, a changing grip and the band passing between the ears. Solving those once will also help both seated break transitions.

## What makes the movement look uneven

![Two samples of the original head turn. The cheek, eye and fur below the ear change while the nose stays almost still.](./roo-head-turn.png)

*Standing → break at 620 ms (left) and 621 ms (right). These baseline samples from d91c2f2 isolate the drawing change.*

- **Drawing continuity.** In the [original head turn](./roo-head-turn.png), the face switched between two illustrations while the head pivot moved less than 0.05 pixels in the 724-pixel drawing. Adding frames alone would have left that switch in place.
- **Leaving a loop.** [The transition](../src/RooTransition.vue#L64) starts from a fixed pose even if Roo is halfway through a sway. A click at that moment could make his hips snap back.
- **Playback rhythm.** The [loop generator](../scripts/animate-roo.mjs) samples every 60–65 ms. The [transitions](../src/RooTransition.vue#L75) draw on display refreshes. Compare their rhythm at app size and measure any dropped frames separately in the Mac app.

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

At app size, the head turns through 620–621 ms without a visible jump. The open paw and fist no longer overlap, and both grips hold as the elastic passes behind the muzzle. The [motion tests](../tests/roo-motion.test.js) check the order of contact, the moving landmarks and mid-action reversals. The comparison uses matched WebKit renders from fixed poses. Matching a running sway and measuring frame timing in the Mac app remain in milestones 3 and 5.

### 3 · Join the three loops to the transitions

- [ ] Preserve the different rhythms below. Match the pose and direction of travel across each repeat. Reuse those poses for transitions.
- [ ] Compare the same 3.60 s sitting loop at 60 frames × 60 ms and 120 frames × 30 ms. Keep the movement and artwork identical. Only extend the higher rate to other loops if it visibly helps at app size and the file size and CPU cost are acceptable.
- [ ] Test leaving each loop at the start, quarter, midpoint and three-quarter mark. Start with the largest sway. If it snaps back, carry the current offsets into the first part of the move and ease them out as Roo shifts weight. If native WebP playback cannot expose the pose reliably, prototype timeline control on the standing loop first.
- [ ] Land on the destination loop's first frame. Check both the first visit and a repeat visit after the images have loaded.

**Done when** each loop repeats three times without an obvious seam and all 24 departures (six directions × four starting points) respond immediately without a posture reset.

### 4 · Finish the remaining four directions

- [ ] First do sitting ↔ standing. Establish the weight transfer, foot contact and stool clearance before polishing the head, clothing and tail.
- [ ] Then combine that movement with the approved stretch for sitting ↔ break. Overlap the reach with the rise. Give the return its own timing so the stool arrives before Roo sits. Keep both paths direct.

**Done when** a continuous trip through all three scenes, then back in reverse order, keeps Roo's proportions, contact points and room perspective consistent. No pause at an unintended intermediate pose.

### 5 · Check the complete app

- [ ] Review at the default 620 × 462 window and the minimum 375 × 430. Compare normal speed first, then quarter speed for diagnosis. Check frame timing in the Mac webview during the first and subsequent plays. Investigate repeated missed frames separately from drawing changes.
- [ ] Reverse and redirect each transition early, midway and late. Try hiding and reopening the app, opening settings, ending a break early, letting it expire and changing posture during a break. Roo should return to the selected posture.
- [ ] Check that the tomato ring stays on the patch, the clock and reminder bars follow the timer, and buttons stay responsive. With Reduce Motion on, show the matching still immediately and keep the countdown running.
- [ ] Keep the [motion tests](../tests/roo-motion.test.js), add checks around drawing changes and interrupted landings, run `npm test` and save the approved clips for future comparisons.

**Done when** all nine rows pass in the app, the timer stays independent of playback and no action waits for a movement to finish.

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

The [source illustrations](../src/assets/), [loop generator](../scripts/animate-roo.mjs), [timing](../src/roo/motion.js), [body](../src/roo/roo.js), [room](../src/roo/room.js) and [landing](../src/roo/settle.js) are the starting points for the work.
