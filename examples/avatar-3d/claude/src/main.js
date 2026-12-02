// The page around the 3D Pip. It follows the rules the app's 2D companion already keeps (docs/mascot-animations.md):
// the still picture comes first, 3D loads only when the picture is on screen, drawing stops when it is off screen or
// the tab is hidden, and reduced motion or a failure leaves the still picture in place.
import portraitUrl from "../../../../public/companions/illustrated-v4/pip/portrait.webp";

// The same ten states as CompanionMotion in lib/companion-motion.ts.
const motions = ["idle", "listening", "thinking", "speaking", "happy", "encouraging", "sleepy", "concerned", "reaction", "action"];
const params = new URLSearchParams(location.search);
const stage = document.getElementById("stage");
const canvas = document.getElementById("canvas");
const statsBox = document.getElementById("stats");
const movementButton = document.getElementById("movement");
document.getElementById("portrait").src = portraitUrl;

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let motion = motions.includes(params.get("motion")) ? params.get("motion") : "idle";
let movementOn = true;
let avatar = null, loading = false, visible = false, frame = 0, last = 0;
const startedAt = performance.now();
const stats = { loadMs: null, frames: 0, slow: 0, worstMs: 0, sumMs: 0, since: 0, fps: 0, avgMs: 0 };
window.__avatarStats = stats;

const allowed = () => movementOn && !reducedMotion.matches;
const fpsCap = Number(params.get("fps")) || 30;

function tick(now) {
  if (!avatar || !visible || document.hidden || !allowed()) return;
  frame = requestAnimationFrame(tick);
  if (last && now - last < 1000 / fpsCap - 2) return;
  const delta = last ? Math.min((now - last) / 1000, 0.12) : 0;
  const began = performance.now();
  if (params.has("breath")) avatar.setBreath(0.5 - 0.5 * Math.cos(now / 1000 * Math.PI * 2 / 8));
  avatar.render(delta);
  const cost = performance.now() - began;
  if (last) {
    stats.frames++; stats.sumMs += cost; stats.worstMs = Math.max(stats.worstMs, cost);
    if (now - last > 1000 / fpsCap * 1.5) stats.slow++;
    if (!stats.since) stats.since = now;
    if (now - stats.since >= 1000) {
      stats.fps = Math.round(stats.frames * 1000 / (now - stats.since));
      stats.avgMs = +(stats.sumMs / stats.frames).toFixed(2);
      report();
      stats.frames = 0; stats.sumMs = 0; stats.since = now;
    }
  }
  last = now;
}

function report() {
  if (!params.has("stats") || !avatar) return;
  const info = avatar.info();
  statsBox.textContent = [
    `first 3D frame  ${stats.loadMs} ms after page start`,
    `frame rate      ${stats.fps} fps (cap ${fpsCap})`,
    `script per frame ${stats.avgMs} ms, worst ${stats.worstMs.toFixed(1)} ms`,
    `late frames     ${stats.slow}`,
    `draw calls      ${info.calls}, triangles ${info.triangles}`,
    `canvas          ${canvas.width} x ${canvas.height}, fur layers ${info.shells}`,
  ].join("\n");
}

async function sync() {
  cancelAnimationFrame(frame); last = 0;
  if (!allowed()) { stage.dataset.ready = "false"; return; }
  if (!visible || document.hidden) return;
  if (!avatar) {
    if (loading) return;
    loading = true;
    try {
      // three.js is only downloaded here, so a page that never shows a moving companion never pays for it.
      if (params.has("fail")) throw new Error("Simulated failure (?fail=1)");
      const { createPip } = await import("./pip3d.js");
      avatar = createPip(canvas, { shells: Number(params.get("shells")) || undefined });
      avatar.setMotion(motion);
      avatar.render(0);
      stats.loadMs = Math.round(performance.now() - startedAt);
    } catch (error) {
      console.warn("3D companion unavailable; keeping the still picture.", error);
      return;
    } finally { loading = false; }
  }
  stage.dataset.ready = "true";
  frame = requestAnimationFrame(tick);
}

const group = document.getElementById("motions");
for (const name of motions) {
  const button = document.createElement("button");
  button.type = "button"; button.textContent = name; button.setAttribute("aria-pressed", String(name === motion));
  button.addEventListener("click", () => {
    motion = name; avatar?.setMotion(name);
    for (const other of group.children) other.setAttribute("aria-pressed", String(other === button));
  });
  group.append(button);
}
document.getElementById("celebrate").addEventListener("click", () => avatar?.celebrate());
movementButton.addEventListener("click", () => {
  movementOn = !movementOn;
  movementButton.setAttribute("aria-pressed", String(movementOn));
  void sync();
});
reducedMotion.addEventListener("change", () => void sync());
document.addEventListener("visibilitychange", () => void sync());
new IntersectionObserver(entries => { visible = entries[0].isIntersecting; void sync(); }).observe(stage);
canvas.addEventListener("webglcontextlost", event => { event.preventDefault(); stage.dataset.ready = "false"; cancelAnimationFrame(frame); });
