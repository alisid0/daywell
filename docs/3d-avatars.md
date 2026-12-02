# Can Daywell's companions be real 3D? (exploration, 2 December 2026)

Owner's question, 2 December 2026: "work with gemini anti gravity to see if for the daywell app the avatars can be actual 3d working avatars".

**This is an exploration, not launch work.** The [mobile release plan](mobile-release-plan.md) defers "new mascot redesigns" and "further appearance experiments", and the approved look is still the [illustrated v4 family](mascot-animations.md) chosen on 6 October, which replaced an earlier photoreal direction. Nothing here changes the app. Shipping 3D companions needs the owner's "approved" on a preview first, like any other screen change.

## Short answer

Yes. A companion can be a real 3D character that moves, in the web app and inside the Android and iPhone apps, with no new paid service. A working Pip is in [`examples/avatar-3d/claude/`](../examples/avatar-3d/README.md).

Whether it should ship is a question of looks and time, not of technology:

- The 3D Pip built from code is recognisably Pip, but it is grainier and plainer than the painted picture. It doesn't yet have the picture's charm.
- Reaching the painted look in 3D means either a lot more shader and lighting work, or sculpted models from an artist or a 3D generator. Both are design work the owner would need to direct.
- Frame rate on a real phone has not been measured. That is the main technical risk, and only a phone can settle it.

## What the app does today

- Seven companions: Pip, Luma, Tock, Momo, Nori, Bounce and Sunny. Each is a set of seven painted WebP layers plus a still portrait in `public/companions/illustrated-v4/`.
- `components/companion-canvas.tsx` draws the layers on a 2D canvas at up to 24 frames a second. `lib/companion-renderer.mjs` holds ten states for each companion: idle, listening, thinking, speaking, happy, encouraging, sleepy, concerned, reaction and action. So the companions already move; they are flat pictures moved in parts, not 3D.
- Only the helper that matters at that moment moves. The still portrait shows first and stays if anything fails, drawing stops when the companion is off screen or the tab is hidden, and reduced-motion settings keep everything still.
- Everything goes through one component, `CompanionPortrait`, with five inputs: which companion, which state, its size, a celebration counter and an optional breath value. A 3D version can replace `CompanionCanvas` behind those same inputs without touching the screens that use it.
- The phone apps are a Capacitor 8 shell that opens the hosted web app ([phone apps](mobile-app.md)). Whatever runs in the phone's web view runs in the app. There is no separate native drawing code to write.

## The options

Library versions were checked on the npm registry on 2 December 2026.

| Option | What it is | Looks | Cost and risk |
| --- | --- | --- | --- |
| **A. Built from code** (the prototype) | three.js 0.187 and a fur effect made of thin layers. No model files. | Soft and fuzzy, clearly a 3D object. Plainer than the painted art. | Smallest download. Each companion's shape, props and ten states are written by hand. Many fur layers are heavy work for a weak phone's graphics chip. |
| **B. Sculpted or generated models** | glTF model files shown with three.js. | Can match a designed character closely if the models are good. | Needs a source for seven models: an artist, Blender work, or an image-to-3D service. Those services are paid accounts and their licences need checking for commercial use, as with the arrow game's hare. Generated fur usually comes out as lumpy solid shapes. Round bodies with small arms need a hand-made skeleton; ready-made human animation doesn't fit. Roughly 0.3 to 1.5 MB per companion after compression (an estimate, not measured). |
| **C. react-three-fiber and drei** | React wrappers around three.js (9.8.2 and 10.7.9). | Same as A or B. | Works with the app's React 19.3. Its allowed React range currently stops below 19.4, so a later React update could be held back by it. Extra download on top of three.js. Not needed for one small canvas. |
| **D. `<model-viewer>`** | Google's ready-made 3D viewer element (4.4.0). | Shows a model well, with a built-in poster picture. | Made for product viewers. Little control over blending ten states, and it pins its own three.js version. Only suits option B. |
| **E. 3D rendered ahead of time** | Models rendered to pictures or short clips on a computer, then played as today's layers are. | The best-looking 3D for the least phone work. | Not "working" 3D: nothing reacts live. Close to the photoreal direction set aside on 6 October. |

Inside the phone apps, all of these use WebGL 2, which the iPhone and Android web views provide without a plugin. The newer WebGPU is not dependable inside app web views yet, so nothing here relies on it. Real 3D in the web view does not by itself answer Apple's "more than a repackaged website" rule; the lock-screen audio and notifications work is still needed for that.

## What the prototype shows

Measured on this Windows computer on 2 December 2026:

| Measure | Result |
| --- | --- |
| 3D code, downloaded only when a moving companion is on screen | 540 KB, 135 KB compressed |
| Page code before that | 5 KB, 2.3 KB compressed |
| Model and texture files | None |
| Pip's seven 2D layers today, for comparison | 587 KB |
| Work per frame | 16 draw calls, about 64,000 triangles, 20 fur layers on the body |
| Script time per frame | Under 1 ms on this computer |
| Frame rate | **Not measured.** The preview pane was hidden, which slows animation. Needs a real phone. |

It also keeps the app's existing rules: the still picture first, 3D loaded only when in view, a 30 frames a second cap, a stop when hidden or off screen, the movement switch, reduced motion, and the still picture on any failure.

Not built: the other six companions, the breath link to a real guided session, dark looks, and anything inside the app itself.

## What it would cost to ship

These are my estimates, not measured:

- **Option A, all seven companions:** about one to two weeks. Seven shapes and props, ten states each, the swap behind `CompanionPortrait`, tests like the ones the 2D renderer has, and a pass on real phones. More if the look has to get much closer to the paintings.
- **Option B:** about two to four weeks, plus the cost of the models and a licence check, and the owner's direction on how each character should look in 3D.
- Either way it is a design change to every screen that shows a companion, so it starts with a preview and the owner's "approved".
- It competes for time with what the stores require and is not started: subscriptions, the demo, the store listings, lock-screen audio and notifications.

## The comparison with Gemini

The owner asked for Gemini in Antigravity to try this too. Antigravity is installed on this computer as a desktop app. Its command-line tool (`agy`) is not installed, and a Claude session can't type into another app, so the owner starts Gemini with the [brief](3d-avatars-brief-for-gemini.md).

Both attempts are judged with the scorecard below. It was written before Gemini built anything. Claude's prototype was built the same day, before any scoring, and Claude wrote the scorecard, so the owner's own eyes and phone decide.

### Rules that disqualify an attempt

- It uses a paid service, a new account or an API key.
- It includes a model, texture or sound whose licence doesn't clearly allow commercial use.
- It changes anything outside its own folder, or pushes, merges or deploys.
- With reduced motion on, it still moves or still downloads its 3D code.
- When 3D can't start, the still picture doesn't show.

### Scorecard

Score each line from 0 to the points shown. Test the built version (`npm run build`, then `npm run phone`) on the owner's own Android phone and iPhone, at the size the page gives.

| # | What is judged | Points | How to judge it |
| --- | --- | --- | --- |
| 1 | **Looks.** Is it Pip, and does it belong in Daywell beside the painted family? | 30 | The owner compares it with `public/companions/illustrated-v4/pip/portrait.webp`. |
| 2 | **Movement.** All ten states, a three-second celebration that plays once, soft changes between states, calm rather than busy. | 20 | Press each state button and "Celebrate once". |
| 3 | **Frame rate on a phone.** | 15 | Open with `?stats=1`, leave it 60 seconds in idle, then 20 seconds in encouraging. Full marks for a steady 30 or more with almost no late frames; none below 20. |
| 4 | **Download size.** | 10 | Compressed size of everything 3D that `npm run build` reports, plus any model and texture files. Full marks at or under 600 KB, about what Pip's 2D layers weigh today; none over 2 MB. |
| 5 | **Time to the first 3D frame.** | 5 | The `?stats=1` figure on the phone, middle value of three reloads. |
| 6 | **Accessibility.** | 10 | The picture has a spoken name, every button works from a keyboard, the movement switch works, nothing flashes, and reduced motion leaves the still picture. |
| 7 | **Fallback.** | 5 | Open with `?fail=1`: the still picture stays and nothing breaks. |
| 8 | **Fit.** Could this become the app's companion? | 5 | It takes the same inputs as `CompanionCanvas`, the code is readable, and its README says honestly what the other six companions would take. |

Total: 100. Write the scores and the phones used in `examples/avatar-3d/SCORES.md`.

## Sources

- npm registry, 2 December 2026: `three` 0.187.0, `@react-three/fiber` 9.8.2, `@react-three/drei` 10.7.9, `@google/model-viewer` 4.4.0.
- [WebGPU implementation status](https://github.com/gpuweb/gpuweb/wiki/Implementation-Status) and [WebGPU is now supported in major browsers](https://web.dev/blog/webgpu-supported-major-browsers), for WebGPU on phones.
- [Antigravity CLI: installation](https://antigravity.google/docs/cli/install) and [Hands-on with Antigravity CLI](https://codelabs.developers.google.com/antigravity-cli-hands-on), for the `agy` tool.
