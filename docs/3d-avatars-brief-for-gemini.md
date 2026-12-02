# Brief for Gemini in Antigravity: a 3D Pip for Daywell

You are being asked for one small, self-contained experiment. Everything you need is in this file. Please read all of it before you start.

## The goal

Daywell is a calm wellbeing app for adults, built around Move, Eat, Sleep and Relax. Seven round, fluffy companions keep people company. Today they are painted pictures that move in flat layers.

The owner wants to know whether a companion can be a **real 3D character that moves**. Build your best version of one companion, **Pip**, as a standalone web page. The owner will compare it with a version another assistant built, on their own phones, using a scorecard that was written before you started.

Success is a page where:

- Pip is drawn in real-time 3D and is recognisably the Pip in the painted picture.
- Pip moves through ten states and one celebration.
- The page stays fast and small on a phone, and falls back to the painted picture when 3D can't or shouldn't run.

## Who Pip is

- The painted picture: `public/companions/illustrated-v4/pip/portrait.webp`. Look at it first. Pip is a round ball of warm apricot fur (`#F2BD72`) with a swept tuft on top, small dark eyes with a glint, a small smile, pink cheeks, two short arms, two small feet, and a plum-coloured pencil held in one hand.
- Character, from `content/companions.json`: keen and earnest, a little fidgety, with alert head tilts and a pencil-tap rhythm. Pip reacts with a quick double hop. Pip never rushes anyone.
- Tone for all movement: warm, gentle, never pushy, no exaggerated emotion.

## Rules

1. **Work only in `examples/avatar-3d/gemini/`.** Create it. Don't change any other file in the repository, including `package.json` at the top level. Give your folder its own `package.json`.
2. **Stay on the branch `explore/3d-avatars`.** Don't push, merge, open a pull request or deploy anything. You may commit to this branch; say so in your report.
3. **No paid services, no new accounts, no API keys.** Don't call an image, model or 3D generation service.
4. **Licences must be clear.** Any library, model, texture or font you add must allow commercial use, and your README must name each one and its licence. If you can't be sure, don't use it. You may make your own model by hand or from code.
5. **Don't open the code in `examples/avatar-3d/claude/` until you have finished.** The two attempts should be independent. The feasibility note names the other attempt's approach in a sentence; that's fine, and you don't have to choose differently. You may read everything else, including `docs/mascot-animations.md` and `components/companion-canvas.tsx`, which show how the 2D companions behave today.
6. **Any technical approach is welcome:** a glTF model with a skeleton, shapes built from code, shaders, three.js on its own, react-three-fiber, or something else that runs in a phone's web view with WebGL 2. Don't rely on WebGPU; it isn't dependable inside app web views yet.
7. If something in this brief can't be done, say so plainly in your README instead of working around it.

## What the page must do

These match what the app's 2D companion already does, so the two attempts can be scored the same way.

- **Still picture first.** Show `portrait.webp` straight away. Swap to 3D only once the first 3D frame is ready.
- **Load 3D late.** Download the 3D code and any model only when Pip is on screen and movement is allowed.
- **Ten states,** with these exact names: `idle`, `listening`, `thinking`, `speaking`, `happy`, `encouraging`, `sleepy`, `concerned`, `reaction`, `action`. Give the page one button for each. Changes between states blend over about 0.4 seconds. Loops should repeat without a visible jump.
- **One celebration.** A "Celebrate once" button plays `reaction` for three seconds, then returns to the state before it. It never loops.
- **A breath input.** A number from 0 to 1 that gently swells the body, so a guided breathing session could drive it. With `?breath=1` in the address, drive it with a slow eight-second cycle.
- **Stop when not seen.** No drawing while Pip is off screen or the tab is hidden.
- **Reduced motion.** When the device asks for reduced motion, keep the still picture and don't download the 3D code at all.
- **A movement switch.** A button labelled "Gentle companion movement" turns 3D off and on.
- **Failure is quiet.** If WebGL is missing, the graphics context is lost, or anything throws, the still picture stays. With `?fail=1` in the address, pretend 3D failed to start.
- **Accessible.** The picture area has the spoken name "Pip, your fluffy focus and priorities helper". Every button works from the keyboard and is at least 44 pixels tall. Nothing flashes.
- **Frame rate cap.** At most 30 frames a second by default; `?fps=60` may raise it.

## Measuring

With `?stats=1` in the address, show these under the picture and keep them in `window.__avatarStats`:

- milliseconds from page start to the first 3D frame (`loadMs`)
- frames per second over the last second (`fps`)
- average and worst script time per frame (`avgMs`, `worstMs`)
- the number of late frames (`slow`): frames that arrived more than one and a half times later than the cap allows
- draw calls and triangles

Your `package.json` needs these scripts:

- `npm run dev`: a local page on `127.0.0.1`, port 5182
- `npm run build`: a production build that prints compressed sizes
- `npm run phone`: serves the built page on the local network, port 5183, so the owner can open it on a phone

## How it will be judged

The full scorecard is in [`docs/3d-avatars.md`](3d-avatars.md#scorecard). In short, out of 100:

| What | Points |
| --- | --- |
| Looks: is it Pip, and does it belong beside the painted family? | 30 |
| Movement: ten states, the celebration, calm and soft | 20 |
| Frame rate on a real phone | 15 |
| Download size (full marks at or under 600 KB compressed, models included) | 10 |
| Accessibility | 10 |
| Time to the first 3D frame | 5 |
| Fallback to the still picture | 5 |
| Fit: could it become the app's companion? | 5 |

An attempt is disqualified if it breaks rules 1 to 4, moves or downloads 3D with reduced motion on, or fails to show the still picture when 3D can't start.

## What to hand back

A `README.md` in your folder with:

- the approach you chose and why
- every library and asset you added, with its licence
- the sizes `npm run build` printed
- what you checked and how, and what you could not check (for example, a real phone)
- an honest estimate of what the other six companions would take with your approach
- anything in this brief you couldn't do

Then stop. Don't start on the other companions or on the app itself.
