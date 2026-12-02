# 3D companion experiment

An exploration from 2 December 2026, not part of the app. Nothing here is built, tested or deployed with Daywell. Read [the feasibility note and scorecard](../../docs/3d-avatars.md) first.

- `claude/`: Pip built from code with three.js and layered fur. No model files.
- `gemini/`: for Gemini's attempt, following [its brief](../../docs/3d-avatars-brief-for-gemini.md). Not there until Gemini has run.
- `SCORES.md`: for the owner's scores. Not there until both have been tried.

## Try Claude's Pip

In `examples/avatar-3d/claude`:

```sh
npm install
npm run dev
```

Open http://127.0.0.1:5180/?stats=1. Add `&motion=happy` to start in another state, `&breath=1` for the breathing swell, `&fail=1` to pretend 3D failed, `&shells=12` for fewer fur layers on a slower phone, or `&fps=60` to lift the frame rate cap.

To try it on a phone on the same Wi-Fi:

```sh
npm run build
npm run phone
```

Then open the "Network" address it prints, with `?stats=1` on the end. This serves only this one page to your own network. Stop it with Ctrl+C when you're done.

## What Claude's attempt uses

- [three.js](https://threejs.org) 0.187.0, MIT licence. Development only: [Vite](https://vite.dev) 8.3.2, MIT licence.
- Pip's approved still picture from `public/companions/illustrated-v4/pip/portrait.webp`.
- No other assets, services or keys.

## What it would take for the other six

Each companion needs its own colours, proportions and prop written in code (a clock, a basket and so on), and its ten states tuned to its character. The fur, the page rules and the measuring are shared. Luma, Tock, Momo, Nori, Bounce and Sunny are all round and furry, so the body carries over; the props and faces are the new work.

## Not checked

- Frame rate. The preview used to build this was hidden, which slows animation, and no phone was used.
- iPhone and Android web views.
- A screen reader.
