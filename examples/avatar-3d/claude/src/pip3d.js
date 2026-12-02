// Pip as a real-time 3D character, built from code: no model file, no textures, no AI service.
// The body, arms and feet are balls of "shell fur": the same ball drawn in thin layers, each a little larger, with a
// pattern of holes that leaves separate strands. Daywell's companions are "seven soft little spheres", which is the
// easiest shape there is for this technique.
import {
  CircleGeometry, Color, ConeGeometry, CylinderGeometry, Group, InstancedBufferAttribute, InstancedMesh, Mesh,
  MeshBasicMaterial, PerspectiveCamera, Scene, ShaderMaterial, SphereGeometry, TorusGeometry, Vector3, WebGLRenderer,
} from "three";

// Colours are written straight to the screen by the fur shader, so they stay in display (sRGB) values.
const rgb = hex => { const n = parseInt(hex.slice(1), 16); return new Vector3((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); };
const flat = hex => new MeshBasicMaterial({ color: new Color(hex) });

const furVertex = /* glsl */`
  attribute float aShell;
  uniform float uTime, uLength, uTuft, uFace;
  uniform vec3 uSway;
  varying vec3 vBase; varying float vShell; varying vec3 vNormal;
  void main() {
    vec3 n = normalize(position);
    float top = uTuft * smoothstep(0.35, 1.0, n.y);
    float face = uFace * smoothstep(0.60, 0.93, dot(n, normalize(vec3(0.0, 0.08, 1.0))));
    float len = uLength * (1.0 + 1.6 * top) * mix(1.0, 0.32, face);
    float h = aShell;
    float breeze = sin(uTime * 1.3 + n.x * 4.0 + n.y * 3.0) * 0.05;
    // Strands bend more toward their tips: a slight droop, a breeze, the swept tuft on top and the body's own movement.
    vec3 bend = (uSway + vec3(breeze + 0.55 * top, -0.10 + 0.25 * top, 0.0)) * len * h * h;
    vec3 p = position + n * len * h + bend;
    vBase = position; vShell = h; vNormal = normalize(normalMatrix * n);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }`;
const furFragment = /* glsl */`
  precision mediump float;
  uniform vec3 uRoot, uTip;
  uniform float uDensity;
  varying vec3 vBase; varying float vShell; varying vec3 vNormal;
  float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  void main() {
    vec3 q = vBase * uDensity;
    vec3 cell = floor(q);
    float strand = hash(cell);
    float height = 0.55 + 0.45 * strand;
    if (vShell > 0.001) {
      if (vShell > height) discard;
      vec3 f = fract(q) - 0.5 + (vec3(hash(cell + 3.1), hash(cell + 7.7), hash(cell + 1.3)) - 0.5) * 0.4;
      if (length(f) > 0.66 * (1.0 - vShell / height) + 0.12) discard;
    }
    float light = dot(vNormal, normalize(vec3(0.35, 0.75, 0.6))) * 0.5 + 0.5;
    vec3 colour = mix(uRoot, uTip, vShell) * (0.86 + 0.14 * strand);
    colour *= mix(0.84, 1.05, light) * mix(0.86, 1.0, vShell);
    gl_FragColor = vec4(colour, 1.0);
  }`;

function furBall(geometry, { shells, length, density, tuft = 0, face = 0, root, tip }) {
  const material = new ShaderMaterial({
    vertexShader: furVertex, fragmentShader: furFragment,
    uniforms: {
      uTime: { value: 0 }, uLength: { value: length }, uTuft: { value: tuft }, uFace: { value: face },
      uSway: { value: new Vector3() }, uRoot: { value: rgb(root) }, uTip: { value: rgb(tip) }, uDensity: { value: density },
    },
  });
  const mesh = new InstancedMesh(geometry, material, shells);
  geometry = geometry.clone();
  geometry.setAttribute("aShell", new InstancedBufferAttribute(Float32Array.from({ length: shells }, (_, i) => i / (shells - 1)), 1));
  mesh.geometry = geometry;
  mesh.frustumCulled = false;
  return mesh;
}

// Each state is a pose worked out from the time since it started. Loops repeat every eight seconds, like the app's
// 2D companions; "reaction" plays once for three seconds.
const wave = (t, seconds) => Math.sin(t * Math.PI * 2 / seconds);
const poses = {
  idle: t => ({ bob: 0.022 * wave(t, 4), tilt: 0.04 * wave(t, 8), tap: Math.max(0, wave(t, 2)) ** 10 * 0.25 }),
  listening: t => ({ bob: 0.012 * wave(t, 4), tilt: 0.13, lean: 0.10, eye: 1.12, arms: 0.15 }),
  thinking: t => ({ bob: 0.012 * wave(t, 4), tilt: -0.14 + 0.02 * wave(t, 8), look: 0.045, tap: Math.max(0, wave(t, 1)) ** 6 * 0.5, mouth: -0.2 }),
  speaking: t => ({ bob: 0.02 * wave(t, 2), tilt: 0.03 * wave(t, 4), mouth: 0.5 + 0.5 * wave(t, 0.5) * wave(t, 1.6), arms: 0.2 + 0.1 * wave(t, 2) }),
  happy: t => ({ hop: Math.abs(wave(t, 2)) * 0.07, tilt: 0.06 * wave(t, 2), eye: 0.55, arms: 0.55, mouth: 0.6 }),
  encouraging: t => ({ hop: Math.abs(wave(t, 1)) * 0.10, tilt: 0.05 * wave(t, 2), arms: 0.75 + 0.2 * wave(t, 1), eye: 0.8, mouth: 0.5 }),
  sleepy: t => ({ bob: 0.03 * wave(t, 8), tilt: 0.10, lean: 0.08, eye: 0.07, arms: -0.2 }),
  concerned: t => ({ bob: 0.01 * wave(t, 4), tilt: 0.10, lean: 0.05, eye: 0.9, mouth: -1, arms: 0.3 }),
  reaction: t => ({ hop: t < 1.2 ? Math.max(0, Math.sin(t * Math.PI * 2 / 0.6)) * 0.34 * (1 - t / 3) : 0, arms: t < 1.5 ? 0.9 : 0.9 * Math.max(0, 1 - (t - 1.5) / 1.5), eye: 0.6, mouth: 0.7 }),
  action: t => ({ bob: 0.012 * wave(t, 4), tap: Math.max(0, wave(t, 0.8)) ** 3 * 0.8, tilt: -0.05, look: -0.02 }),
};
const rest = { bob: 0, hop: 0, tilt: 0, lean: 0, eye: 1, look: 0, mouth: 0, arms: 0, tap: 0 };
const poseAt = (motion, t) => ({ ...rest, ...poses[motion](motion === "reaction" ? Math.min(3, t) : t % 8) });
const blend = (a, b, k) => Object.fromEntries(Object.keys(rest).map(key => [key, a[key] + (b[key] - a[key]) * k]));

export function createPip(canvas, { shells = 20 } = {}) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0.25, 8.4);
  camera.lookAt(0, 0.05, 0);

  const coat = { root: "#e39a45", tip: "#f9cb82" };
  const ball = new SphereGeometry(1, 40, 28);
  const pip = new Group();
  scene.add(pip);
  const body = furBall(ball, { shells, length: 0.27, density: 40, tuft: 1, face: 1, ...coat });
  pip.add(body);

  const limbShells = Math.max(6, Math.round(shells * 0.45));
  const limb = (x, y, z, sx, sy, sz) => {
    const mesh = furBall(new SphereGeometry(1, 20, 14), { shells: limbShells, length: 0.42, density: 14, ...coat });
    mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz);
    return mesh;
  };
  const armLeft = limb(-0.86, -0.28, 0.62, 0.15, 0.15, 0.36), armRight = limb(0.86, -0.28, 0.62, 0.15, 0.15, 0.36);
  armLeft.rotation.y = 0.9; armRight.rotation.y = -0.9;
  pip.add(armLeft, armRight);
  const footLeft = limb(-0.36, -1.24, 0.22, 0.25, 0.13, 0.30), footRight = limb(0.36, -1.24, 0.22, 0.25, 0.13, 0.30);
  scene.add(footLeft, footRight);

  const ink = flat("#2b1b33");
  const eyeBall = new SphereGeometry(1, 16, 12);
  const eyes = [-1, 1].map(side => {
    const eye = new Group();
    const dark = new Mesh(eyeBall, ink); dark.scale.set(0.085, 0.112, 0.05);
    const glint = new Mesh(eyeBall, flat("#ffffff")); glint.scale.setScalar(0.026); glint.position.set(0.028, 0.045, 0.045);
    eye.add(dark, glint); eye.position.set(side * 0.3, 0.22, 1.045);
    pip.add(eye);
    return eye;
  });
  const mouth = new Mesh(new TorusGeometry(0.095, 0.017, 8, 20, Math.PI), ink);
  mouth.position.set(0, 0.0, 1.1); mouth.rotation.z = Math.PI;
  pip.add(mouth);
  for (const side of [-1, 1]) {
    const blush = new Mesh(new CircleGeometry(0.1, 20), new MeshBasicMaterial({ color: new Color("#f08f8f"), transparent: true, opacity: 0.4, depthWrite: false }));
    blush.position.set(side * 0.52, 0.0, 0.99); blush.lookAt(side * 1.04, 0.0, 1.98);
    pip.add(blush);
  }

  const pencil = new Group();
  const shaft = new Mesh(new CylinderGeometry(0.05, 0.05, 0.78, 10), flat("#7a2f55")); shaft.position.y = 0.1;
  const wood = new Mesh(new ConeGeometry(0.05, 0.14, 10), flat("#e9c79b")); wood.position.y = 0.56;
  const lead = new Mesh(new ConeGeometry(0.02, 0.055, 8), flat("#4a2038")); lead.position.y = 0.612;
  pencil.add(shaft, wood, lead); pencil.position.set(-0.6, -0.12, 1.12); pencil.rotation.z = 0.36;
  pip.add(pencil);

  const shadow = new Mesh(new CircleGeometry(1, 32), new ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "precision mediump float; varying vec2 vUv; void main(){ float d = distance(vUv, vec2(0.5)) * 2.0; gl_FragColor = vec4(0.36, 0.22, 0.30, 0.22 * smoothstep(1.0, 0.2, d)); }",
  }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -1.37; shadow.scale.set(1.15, 0.8, 1);
  scene.add(shadow);

  const furs = [body, armLeft, armRight, footLeft, footRight];
  let motion = "idle", returnTo = null, time = 0, stateTime = 0, sinceChange = 1, from = null, current = poseAt("idle", 0);
  let lastY = 0, lastTilt = 0, breath;
  const sway = new Vector3();

  function resize() {
    const size = Math.max(1, Math.round(canvas.clientWidth));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(size, size, false);
  }
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);

  function setMotion(next) {
    if (!poses[next] || next === motion) return;
    from = current; motion = next; stateTime = 0; sinceChange = 0; returnTo = null;
  }

  return {
    setMotion,
    setBreath(amount) { breath = amount === undefined ? undefined : Math.max(0, Math.min(1, amount)); },
    // One three-second celebration, then back to what Pip was doing. It never loops.
    celebrate() { const back = motion === "reaction" ? returnTo ?? "idle" : motion; setMotion("reaction"); stateTime = 0; returnTo = back; },
    render(delta) {
      time += delta; stateTime += delta; sinceChange += delta;
      if (motion === "reaction" && returnTo && stateTime >= 3) setMotion(returnTo);
      const target = poseAt(motion, stateTime);
      current = from && sinceChange < 0.4 ? blend(from, target, sinceChange / 0.4) : target;
      const p = current;
      const y = p.bob + p.hop;
      const squash = 1 + p.bob * 0.6 - Math.max(0, 0.02 - p.hop) * 0.5;
      pip.position.y = y; pip.rotation.z = p.tilt; pip.rotation.x = p.lean;
      pip.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
      // A guided session can drive the body from its own audio clock, as the 2D companion's breath value does.
      if (breath !== undefined) pip.scale.set(1 + 0.015 * breath, 1 + 0.028 * breath, 1 + 0.015 * breath);
      const blink = motion !== "sleepy" && time % 4.2 < 0.13 ? 0.1 : 1;
      for (const eye of eyes) { eye.scale.y = Math.max(0.06, p.eye * blink); eye.position.y = 0.22 + p.look; }
      // Positive is a wider smile, negative turns the corners down.
      mouth.rotation.z = p.mouth < -0.5 ? 0 : Math.PI;
      mouth.position.y = p.mouth < -0.5 ? -0.08 : 0;
      mouth.scale.set(1 + Math.max(0, p.mouth) * 0.25, 1 + Math.max(0, p.mouth) * 0.9, 1);
      armLeft.rotation.x = -p.arms * 1.1 - p.tap * 0.5; armRight.rotation.x = -p.arms * 1.1;
      armLeft.position.y = -0.28 + p.arms * 0.22; armRight.position.y = -0.28 + p.arms * 0.22;
      pencil.rotation.x = -p.tap * 0.45; pencil.position.y = -0.12 + p.arms * 0.2;
      shadow.scale.set(1.15 - y * 0.8, 0.8 - y * 0.55, 1);
      // Fur lags a little behind the body, so hops and tilts read as soft rather than rigid.
      if (delta > 0) {
        sway.x += ((lastTilt - p.tilt) / delta * 0.25 - sway.x) * 0.2;
        sway.y += ((lastY - y) / delta * 0.9 - sway.y) * 0.2;
        sway.clampScalar(-0.6, 0.6);
      }
      lastY = y; lastTilt = p.tilt;
      for (const fur of furs) { fur.material.uniforms.uTime.value = time; fur.material.uniforms.uSway.value.copy(sway); }
      renderer.render(scene, camera);
    },
    info: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, shells }),
    dispose() { observer.disconnect(); renderer.dispose(); },
  };
}
