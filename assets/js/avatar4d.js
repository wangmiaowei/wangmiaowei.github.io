// 4D avatar: a stylised 3D version of the cartoon portrait, exercising on a lawn in Edinburgh.
// Drag to rotate, scroll to zoom; the timeline scrubs the motion (3D + time).
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/+esm";
import { OrbitControls } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js/+esm";

const PERIOD = 12; // seconds per motion loop

export function mountAvatar(container) {
  const W = () => container.clientWidth, H = () => container.clientHeight;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(W(), H());
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.style.opacity = "0"; renderer.domElement.style.transition = "opacity .6s ease";
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = skyTexture();
  scene.fog = new THREE.Fog(0xcfe0ee, 18, 60);

  const camera = new THREE.PerspectiveCamera(38, W() / H(), 0.1, 200);
  camera.position.set(2.4, 2.0, 5.6);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 1.15, 0);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = 2.6;
  controls.maxDistance = 11;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.6;
  controls.update();

  // lights
  scene.add(new THREE.HemisphereLight(0xdfeeff, 0x5d7a3a, 1.1));
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.2);
  sun.position.set(4, 8, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 4, bottom: -2, near: 1, far: 20 });
  sun.shadow.radius = 4;
  scene.add(sun);

  buildEdinburgh(scene);
  const rig = buildCharacter();
  scene.add(rig.root);

  // ---- timeline UI -------------------------------------------------------------------------
  const ui = document.createElement("div");
  ui.className = "av4d-ui";
  ui.innerHTML = `<button class="av4d-play" aria-label="Pause">&#10074;&#10074;</button>
    <input class="av4d-t" type="range" min="0" max="${PERIOD}" step="0.01" value="0" aria-label="Time">
    <span class="av4d-lbl">t = 0.0 s</span>`;
  container.appendChild(ui);
  const hint = document.createElement("div");
  hint.className = "av4d-hint";
  hint.textContent = "drag · zoom · scrub time";
  container.appendChild(hint);
  const btn = ui.querySelector(".av4d-play"), slider = ui.querySelector(".av4d-t"), lbl = ui.querySelector(".av4d-lbl");
  let playing = true, t = 0, last = performance.now();
  const setPlaying = (p) => { playing = p; btn.innerHTML = p ? "&#10074;&#10074;" : "&#9654;"; btn.setAttribute("aria-label", p ? "Pause" : "Play"); };
  btn.addEventListener("click", () => setPlaying(!playing));
  slider.addEventListener("input", () => { setPlaying(false); t = parseFloat(slider.value); });
  controls.addEventListener("start", () => { controls.autoRotate = false; hint.style.opacity = 0; });

  // ---- render loop (only while visible) -----------------------------------------------------
  let visible = true;
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; last = performance.now(); }).observe(container);
  let lastW = 0, lastH = 0;
  const resize = () => {
    const w = W(), h = H(); if (!w || !h || (w === lastW && h === lastH)) return;
    lastW = w; lastH = h; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
    renderer.render(scene, camera);   // redraw at once: setSize clears the canvas
  };
  new ResizeObserver(resize).observe(container);

  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (playing) { t = (t + dt) % PERIOD; slider.value = t; }
    lbl.textContent = "t = " + t.toFixed(1) + " s";
    rig.pose(t);
    (scene.userData.tick || []).forEach((f) => f(now / 1000, dt));
    const flag = scene.userData.flag;
    if (flag) { const pos = flag.geometry.attributes.position, r = flag.userData.rest, tt = now / 1000;
      for (let k = 0; k < pos.count; k++) { const x = r[3 * k] + 0.45; pos.array[3 * k + 2] = Math.sin(x * 7 - tt * 5) * 0.06 * x; }
      pos.needsUpdate = true; }
    controls.update();
    renderer.render(scene, camera);
    if (renderer.domElement.style.opacity === "0") requestAnimationFrame(() => { renderer.domElement.style.opacity = "1"; });
  }
  requestAnimationFrame(frame);
  return { camera, controls };
}

// ============================================================================================
function skyTexture() {
  const c = document.createElement("canvas"); c.width = 2; c.height = 256;
  const g = c.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "#7fb2df"); gr.addColorStop(0.55, "#bcd8ee"); gr.addColorStop(1, "#e9f1f4");
  g.fillStyle = gr; g.fillRect(0, 0, 2, 256);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}

const mat = (color, rough = 0.85, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });

function shadowed(m) { m.castShadow = true; m.receiveShadow = true; return m; }

// ---- Edinburgh: lawn, Castle Rock with the castle, Arthur's Seat, trees -----------------------
function buildEdinburgh(scene) {
  const tick = (scene.userData.tick = []);

  // mottled lawn
  const ground = new THREE.Mesh(new THREE.CircleGeometry(90, 64), new THREE.MeshStandardMaterial({ map: lawnTexture(), roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  // a curving gravel path with stone edging
  const curve = new THREE.CatmullRomCurve3([[-9, -20], [-4.5, -8], [-1.2, -2], [0.2, 1.2], [0.6, 4], [1.6, 9]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
  scene.add(ribbon(curve, 0.7, 0.012, mat(0xcbbd9c, 1)));
  scene.add(ribbon(curve, 0.78, 0.008, mat(0x8a8274, 1)));

  // grass blades that sway in the wind
  const blade = new THREE.ConeGeometry(0.014, 0.1, 3); blade.translate(0, 0.05, 0);
  const gm = mat(0x9ad46f, 1);
  gm.onBeforeCompile = (sh) => {
    sh.uniforms.time = { value: 0 }; gm.userData.sh = sh;
    sh.vertexShader = "uniform float time;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      float hgt = position.y / 0.1; vec4 ip = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      transformed.x += sin(time * 1.8 + ip.x * 0.9 + ip.z * 0.7) * 0.025 * hgt;
      transformed.z += cos(time * 1.4 + ip.x * 0.5) * 0.018 * hgt;`);
  };
  tick.push((tt) => { if (gm.userData.sh) gm.userData.sh.uniforms.time.value = tt; });
  const n = 6000, grass = new THREE.InstancedMesh(blade, gm, n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color(), P = new THREE.Vector3();
  const pts = curve.getSpacedPoints(200);
  const nearPath = (x, z) => pts.some((c) => (c.x - x) ** 2 + (c.z - z) ** 2 < 0.45 * 0.45);
  for (let i = 0, k = 0; i < n && k < n * 3; k++) {
    const r = 0.4 + Math.sqrt(Math.random()) * 7, a = Math.random() * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (nearPath(x, z)) continue;
    q.setFromEuler(new THREE.Euler((Math.random() - 0.5) * 0.5, Math.random() * 6.3, (Math.random() - 0.5) * 0.5));
    const sc = 0.6 + Math.random() * 0.9;
    m.compose(P.set(x, 0, z), q, new THREE.Vector3(sc, sc, sc)); grass.setMatrixAt(i, m);
    grass.setColorAt(i, col.setHSL(0.24 + Math.random() * 0.07, 0.45 + Math.random() * 0.15, 0.33 + Math.random() * 0.17)); i++;
  }
  grass.receiveShadow = true; scene.add(grass);

  // flower borders along the path
  const fcols = [0xe84a5f, 0xffd166, 0xffffff, 0x9b5de5, 0xff8c42, 0x5bc0eb];
  const flower = new THREE.InstancedMesh(new THREE.SphereGeometry(0.024, 6, 4), mat(0xffffff, 0.8), 900);
  for (let i = 0; i < 900; i++) {
    const t = 0.25 + Math.random() * 0.45, c = curve.getPointAt(t), tg = curve.getTangentAt(t), side = Math.random() < 0.5 ? -1 : 1;
    const off = 0.55 + Math.random() * 0.35, nx = -tg.z * side, nz = tg.x * side;
    if (c.distanceTo(new THREE.Vector3()) < 1.6) { i--; continue; }
    m.makeTranslation(c.x + nx * off, 0.05 + Math.random() * 0.05, c.z + nz * off); flower.setMatrixAt(i, m);
    flower.setColorAt(i, col.setHex(fcols[Math.floor(t * 30) % fcols.length]));
  }
  scene.add(flower);

  addCastle(scene);
  addScottMonument(scene, 10, -19);
  addOldTown(scene);
  addLamps(scene);
  addBench(scene, 2.3, -1.6);
  addClouds(scene);
  addFloralClock(scene, -3.2, 1.6);
  addGulls(scene);

  // Arthur's Seat and the Pentland Hills on the horizon
  const seat = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  seat.scale.set(1.8, 0.55, 1); seat.position.set(18, 0, -34); jitter(seat.geometry, 0.5); stoneColours(seat.geometry, 0x7d8a4e, 0.12); scene.add(seat);
  const peak = new THREE.Mesh(new THREE.ConeGeometry(3, 3, 7), mat(0x6c6a55, 1)); peak.position.set(20, 6.4, -34); jitter(peak.geometry, 0.4); scene.add(peak);
  [[-30, -62, 16], [-5, -70, 20], [25, -66, 18], [45, -55, 14]].forEach(([x, z, r]) => {
    const h = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x7b8f8a, 1)); h.scale.y = 0.32; h.position.set(x, -0.5, z); jitter(h.geometry, 0.8); scene.add(h);
  });

  // trees: broadleaf clumps and a few conifers; hedges behind the bench
  [[4.8, -5.5, 1.1], [6.4, -2.6, 0.9], [-6.2, -6.4, 1.2], [-7.8, -2.4, 1.0], [8.5, -9.5, 1.3], [-11, -10, 1.1], [3.2, -9, 0.8], [-3.5, -11, 1.0]]
    .forEach(([x, z, sc], i) => addTree(scene, x, z, sc, i));
  [[-9.5, -6], [10.5, -5], [-13, -14]].forEach(([x, z]) => addConifer(scene, x, z));
  [[1.6, -3.0], [2.7, -3.5], [3.8, -4.1], [-2.4, -4.4]].forEach(([x, z], i) => {
    for (let k = 0; k < 3; k++) {
      const r = 0.32 + ((i + k) % 3) * 0.07;
      const b = shadowed(new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), mat(new THREE.Color().setHSL(0.3, 0.42, 0.24 + k * 0.03), 1)));
      jitter(b.geometry, 0.05); b.position.set(x + (k - 1) * 0.32, r * 0.75, z + (k % 2) * 0.12); scene.add(b);
    }
  });

}

function tartanTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
  g.fillStyle = "#b5162b"; g.fillRect(0, 0, 128, 128);
  const band = (pos, w, col, a) => { g.globalAlpha = a; g.fillStyle = col; g.fillRect(pos, 0, w, 128); g.fillRect(0, pos, 128, w); };
  band(8, 26, "#0e3b2c", 0.55); band(70, 26, "#1a2950", 0.55); band(44, 6, "#0b0b0b", 0.6); band(104, 4, "#f4d03f", 0.7); band(58, 2, "#ffffff", 0.7);
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function saltireTexture() {
  const c = document.createElement("canvas"); c.width = 90; c.height = 55; const g = c.getContext("2d");
  g.fillStyle = "#0065bd"; g.fillRect(0, 0, 90, 55); g.strokeStyle = "#fff"; g.lineWidth = 9;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(90, 55); g.moveTo(90, 0); g.lineTo(0, 55); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function addCastle(scene) {
  const rockMat = mat(0x5f5a50, 1), stone = mat(0x9a9080, 0.95), dark = mat(0x7f7565, 0.95), roof = mat(0x464b55, 0.85), win = mat(0x2a2a30, 0.6);
  const crag = new THREE.Mesh(new THREE.DodecahedronGeometry(6, 2), rockMat);
  crag.scale.set(2.0, 1.05, 1.1); crag.position.set(-5, -1.2, -26); jitter(crag.geometry, 0.9); stoneColours(crag.geometry, 0x6a645a, 0.18); crag.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }); scene.add(crag);
  const g = new THREE.Group(); g.position.set(-5, 4.1, -26); scene.add(g);
  const box = (w, h, d, x, y, z, m = stone) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y + h / 2, z); g.add(b); return b; };
  const prism = (w, h, d, x, y, z) => { const r = new THREE.Mesh(new THREE.CylinderGeometry(h, h, w, 3, 1), roof); r.rotation.z = Math.PI / 2; r.scale.set(1, 1, d / (1.5 * h)); r.position.set(x, y + h / 2, z); g.add(r); };
  box(11, 1.2, 0.6, 0, -0.6, 1.6, dark);
  for (let x = -5.2; x <= 5.2; x += 0.6) box(0.3, 0.3, 0.6, x, 0.6, 1.6, dark);
  box(4.2, 2.2, 2.2, -1.4, 0, 0); prism(4.2, 0.8, 2.2, -1.4, 2.2, 0);
  box(3.2, 1.8, 1.8, 2.4, 0, -0.6, dark); prism(3.2, 0.7, 1.8, 2.4, 1.8, -0.6);
  box(1.4, 3.6, 1.4, -4.2, 0, 0.2);
  for (let x = -4.7; x <= -3.7; x += 0.5) box(0.25, 0.3, 0.25, x, 3.6, 0.85);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) box(0.22, 0.38, 0.05, -3.1 + i * 0.68, 0.45 + j * 0.9, 1.11, win);
  for (let i = 0; i < 4; i++) box(0.22, 0.35, 0.05, 1.3 + i * 0.7, 0.6, 0.31, win);
  const hm = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.0, 1.5, 24, 1, false, -Math.PI / 2, Math.PI), stone);
  hm.position.set(5.2, -0.4, 0.2); g.add(hm);   // Half Moon Battery
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.8), mat(0x333333)); pole.position.set(-4.2, 4.5, 0.2); g.add(pole);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.55), new THREE.MeshStandardMaterial({ map: saltireTexture(), side: THREE.DoubleSide, roughness: 0.8 }));
  flag.position.set(-3.73, 5.05, 0.2); g.add(flag);
  flag.geometry = new THREE.PlaneGeometry(0.9, 0.55, 12, 4); flag.userData.rest = flag.geometry.attributes.position.array.slice(); scene.userData.flag = flag;
}

function addScottMonument(scene, x, z) {
  const st = mat(0x4b4237, 0.95), g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  const add = (geo, px, py, pz) => { const m = shadowed(new THREE.Mesh(geo, st)); m.position.set(px, py, pz); g.add(m); return m; };
  add(new THREE.BoxGeometry(2.6, 0.5, 2.6), 0, 0.25, 0);
  let y = 0.5, w = 2.2;
  [2.4, 1.6, 1.3, 1.0, 0.8].forEach((h, k) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      add(new THREE.BoxGeometry(0.22, h, 0.22), sx * w / 2, y + h / 2, sz * w / 2);
      add(new THREE.ConeGeometry(0.13, 0.7, 4), sx * w / 2, y + h + 0.35, sz * w / 2);
    }
    add(new THREE.BoxGeometry(w, 0.18, w), 0, y + h, 0);
    if (k === 0) add(new THREE.BoxGeometry(w * 0.55, h, w * 0.55), 0, y + h / 2, 0);
    y += h + 0.18; w *= 0.72;
  });
  add(new THREE.ConeGeometry(w * 0.55, 1.8, 4), 0, y + 0.9, 0);
}

function addOldTown(scene) {
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(26, 2.4, 4), mat(0x6f7b55, 1)); ridge.position.set(10, 1.2, -32); scene.add(ridge);
  const cols = [0x8c8273, 0x7a7266, 0x9a8f7c, 0x6f685d];
  for (let i = 0; i < 16; i++) {
    const h = 2.2 + ((i * 37) % 7) * 0.45, w = 1.1 + ((i * 13) % 3) * 0.35, x = 0.5 + i * 1.35;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 1.6), mat(cols[i % 4], 0.95)); b.position.set(x, 2.4 + h / 2, -31.5); scene.add(b);
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, w, 3), mat(0x3f444c, 0.9)); r.rotation.z = Math.PI / 2; r.scale.z = 1.6; r.position.set(x, 2.4 + h + 0.22, -31.5); scene.add(r);
    if (i % 2 === 0) { const ch = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.5, 0.22), mat(0x5d554a)); ch.position.set(x + w * 0.3, 2.4 + h + 0.5, -31.5); scene.add(ch); }
  }
  const sg = new THREE.Mesh(new THREE.BoxGeometry(1.2, 4.6, 1.2), mat(0x857b6b)); sg.position.set(9, 4.7, -31); scene.add(sg);   // St Giles'
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.6, 8, 1, true), mat(0x6e6557, 0.9, { side: THREE.DoubleSide })); crown.position.set(9, 7.8, -31); scene.add(crown);
}

function addLamps(scene) {
  const iron = mat(0x1d2a22, 0.5, { metalness: 0.5 }), glass = mat(0xfff2c6, 0.3, { emissive: 0xffd27a, emissiveIntensity: 0.25 });
  [[-2.6, -2.0], [-4.2, -5.4], [3.6, -3.4]].forEach(([x, z]) => {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const pole = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.08, 2.3, 10), iron)); pole.position.y = 1.15; g.add(pole);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.3, 10), iron); base.position.y = 0.15; g.add(base);
    const lan = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.11, 0.36, 6), glass); lan.position.y = 2.45; g.add(lan);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.2, 6), iron); cap.position.y = 2.73; g.add(cap);
    scene.add(g);
  });
}

function addBench(scene, x, z) {
  const wood = mat(0x8b5a35, 0.9), iron = mat(0x222222, 0.5, { metalness: 0.5 }), g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = -0.5;
  for (let i = 0; i < 3; i++) { const s = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.04, 0.12), wood)); s.position.set(0, 0.45, -0.15 + i * 0.14); g.add(s); }
  for (let i = 0; i < 2; i++) { const s = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.04), wood)); s.position.set(0, 0.62 + i * 0.16, -0.24); s.rotation.x = -0.15; g.add(s); }
  for (const sx of [-0.65, 0.65]) { const l = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.45, 0.4), iron)); l.position.set(sx, 0.22, -0.05); g.add(l); }
  scene.add(g);
}

function addFloralClock(scene, x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.x = -0.18; scene.add(g);
  const bed = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.35, 0.12, 40), mat(0x3e6b2d, 1)); bed.position.y = 0.06; bed.receiveShadow = true; g.add(bed);
  const cols = [0xd94a4a, 0xf2c94c, 0xffffff, 0xb56bd6, 0xf28c38];
  const fl = new THREE.SphereGeometry(0.045, 6, 4), n = 520, inst = new THREE.InstancedMesh(fl, mat(0xffffff, 0.8), n);
  const m = new THREE.Matrix4(), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const r = Math.sqrt(Math.random()) * 1.2, a = Math.random() * Math.PI * 2, ring = Math.floor(r / 0.24);
    m.makeTranslation(Math.cos(a) * r, 0.14, Math.sin(a) * r); inst.setMatrixAt(i, m);
    inst.setColorAt(i, c.setHex(cols[(ring + (a > Math.PI ? 1 : 0)) % cols.length]));
  }
  g.add(inst);
  const hand = (len, w, ang) => { const h = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, len), mat(0x1a1a1a, 0.6)); h.position.y = 0.2;
    h.geometry.translate(0, 0, -len / 2); h.rotation.y = ang; g.add(h); return h; };
  const now = new Date(); hand(0.75, 0.07, -((now.getHours() % 12) + now.getMinutes() / 60) / 12 * Math.PI * 2); hand(1.05, 0.05, -now.getMinutes() / 60 * Math.PI * 2);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 12), mat(0x1a1a1a, 0.6)); hub.position.y = 0.22; g.add(hub);
}

function lawnTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
  g.fillStyle = "#64a24a"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 256, y = Math.random() * 256, r = 2 + Math.random() * 9, l = 30 + Math.random() * 16;
    g.fillStyle = `hsla(${95 + Math.random() * 20}, 45%, ${l}%, 0.25)`; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(36, 36); t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4; return t;
}

function stoneColours(geo, hex, spread) {
  const base = new THREE.Color(hex), c = new THREE.Color(), n = geo.attributes.position.count, arr = new Float32Array(n * 3);
  const hsl = {}; base.getHSL(hsl);
  for (let i = 0; i < n; i += 3) {             // one colour per face (non-indexed geometry)
    c.setHSL(hsl.h + (Math.random() - 0.5) * 0.03, hsl.s * (0.8 + Math.random() * 0.4), Math.min(1, hsl.l * (1 - spread + Math.random() * spread * 2)));
    for (let k = 0; k < 3 && i + k < n; k++) { arr[(i + k) * 3] = c.r; arr[(i + k) * 3 + 1] = c.g; arr[(i + k) * 3 + 2] = c.b; }
  }
  geo.setAttribute("color", new THREE.BufferAttribute(arr, 3));
}

function ribbon(curve, half, y, material) {
  const N = 220, pos = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, c = curve.getPointAt(u), tg = curve.getTangentAt(u), nx = -tg.z, nz = tg.x;
    pos.push(c.x + nx * half, y, c.z + nz * half, c.x - nx * half, y, c.z - nz * half);
    if (i < N) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, material); mesh.receiveShadow = true; return mesh;
}

function addTree(scene, x, z, sc, seed) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(sc); scene.add(g);
  const bark = mat(0x5e4430, 1), hue = 0.27 + (seed % 3) * 0.025;
  const trunk = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.18, 1.6, 8), bark)); trunk.position.y = 0.8; g.add(trunk);
  for (const [rx, rz] of [[0.6, 0.2], [-0.5, -0.3]]) { const br = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, 0.8, 6), bark)); br.position.set(rx * 0.35, 1.5, rz * 0.35); br.rotation.set(rz, 0, -rx); g.add(br); }
  const clumps = [[0, 2.2, 0, 0.85], [0.55, 1.9, 0.2, 0.6], [-0.5, 1.95, -0.15, 0.62], [0.1, 1.8, 0.5, 0.55], [-0.15, 2.6, -0.2, 0.55]];
  clumps.forEach(([cx, cy, cz, r], k) => {
    const leaf = mat(new THREE.Color().setHSL(hue + (k % 2) * 0.02, 0.45, 0.28 + (k % 3) * 0.04), 0.95);
    const c = shadowed(new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), leaf)); c.position.set(cx, cy, cz); jitter(c.geometry, 0.1 * r); g.add(c);
  });
}

function addConifer(scene, x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  const tr = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.8, 6), mat(0x4e3826))); tr.position.y = 0.4; g.add(tr);
  for (let k = 0; k < 4; k++) { const c = shadowed(new THREE.Mesh(new THREE.ConeGeometry(1.1 - k * 0.22, 1.3, 8), mat(0x24492c, 0.95))); c.position.y = 1.1 + k * 0.7; g.add(c); }
}

function addGulls(scene) {
  const wingG = new THREE.BoxGeometry(0.5, 0.02, 0.14); wingG.translate(0.25, 0, 0);
  const white = mat(0xf4f4f4, 0.8), grey = mat(0x9aa3ab, 0.8);
  const birds = [0, 1, 2].map((k) => {
    const b = new THREE.Group(); scene.add(b);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.25, 4, 8), white); body.rotation.x = Math.PI / 2; b.add(body);
    const wl = new THREE.Mesh(wingG, grey), wr = new THREE.Mesh(wingG, grey); wr.rotation.y = Math.PI; b.add(wl, wr);
    return { b, wl, wr, r: 7 + k * 2.5, h: 7 + k * 1.3, w: 0.18 + k * 0.05, ph: k * 2.1 };
  });
  scene.userData.tick.push((tt) => birds.forEach((o) => {
    const a = tt * o.w + o.ph; o.b.position.set(Math.cos(a) * o.r, o.h + Math.sin(tt * 0.7 + o.ph) * 0.4, -12 + Math.sin(a) * o.r);
    o.b.rotation.y = -a; const f = Math.sin(tt * 6 + o.ph) * 0.5; o.wl.rotation.z = f; o.wr.rotation.z = -f;
  }));
}

function addClouds(scene) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.9 }), clouds = [];
  [[-14, 15, -40], [6, 17, -45], [22, 14, -38], [-28, 13, -30]].forEach(([x, y, z], k) => {
    const g = new THREE.Group(); g.position.set(x, y, z);
    for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(1.6 + ((i + k) % 3) * 0.6, 14, 10), m); s.position.set(i * 1.6 - 3, ((i * 7) % 3) * 0.4, ((i * 5) % 3) * 0.5); s.scale.y = 0.6; g.add(s); }
    scene.add(g); clouds.push(g);
  });
  scene.userData.tick.push((tt, dt) => clouds.forEach((c) => { c.position.x += dt * 0.25; if (c.position.x > 45) c.position.x = -45; }));
}

function jitter(geo, amt) {
  const p = geo.attributes.position, v = new THREE.Vector3(), seen = new Map();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const key = v.x.toFixed(3) + "," + v.y.toFixed(3) + "," + v.z.toFixed(3);
    if (!seen.has(key)) seen.set(key, [(Math.random() - 0.5) * amt, (Math.random() - 0.5) * amt, (Math.random() - 0.5) * amt]);
    const d = seen.get(key); p.setXYZ(i, v.x + d[0], v.y + d[1], v.z + d[2]);
  }
  geo.computeVertexNormals();
}

// ---- the character -----------------------------------------------------------------------
function buildCharacter() {
  const skin = mat(0xf7e2cf, 0.7, { emissive: 0x3a2a20, emissiveIntensity: 0.3 }), black = mat(0x1b1b1f, 0.95), hairM = mat(0x111114, 0.9),
    ink = mat(0x141414, 0.5), frame = mat(0x2a2a2a, 0.35, { metalness: 0.6 }), blushM = mat(0xf2a49a, 0.9, { transparent: true, opacity: 0.75 }),
    white = mat(0xffffff, 0.6), zipM = mat(0x9a9a9a, 0.3, { metalness: 0.8 });

  const root = new THREE.Group();
  const hips = new THREE.Group(); hips.position.y = 0.42; root.add(hips);
  const torso = new THREE.Group(); hips.add(torso);

  // hoodie body (lathe)
  const prof = [[0.0, 0], [0.36, 0.0], [0.47, 0.12], [0.5, 0.32], [0.47, 0.55], [0.4, 0.72], [0.24, 0.8], [0.0, 0.8]].map(([x, y]) => new THREE.Vector2(x, y));
  const body = shadowed(new THREE.Mesh(new THREE.LatheGeometry(prof, 28), black)); body.scale.z = 0.82; torso.add(body);
  const zip = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.7, 0.02), zipM); zip.position.set(0, 0.42, 0.41); zip.rotation.x = -0.12; torso.add(zip);
  const tee = new THREE.Mesh(new THREE.CircleGeometry(0.17, 20), mat(0x0d0d10, 1)); tee.position.set(0, 0.66, 0.335); tee.rotation.x = -0.45; torso.add(tee);
  const logo = new THREE.Mesh(new THREE.CircleGeometry(0.06, 16), white); logo.scale.x = 1.6; logo.position.set(0.2, 0.56, 0.385); logo.rotation.set(-0.2, 0.35, 0); torso.add(logo);
  const hood = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), black.clone()));
  hood.material.side = THREE.DoubleSide; hood.scale.set(1.05, 0.75, 0.7); hood.rotation.x = -1.9; hood.position.set(0, 0.86, -0.2); torso.add(hood);
  const rib = mat(0x2b2b31, 1);
  for (const s of [-1, 1]) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.26, 6), mat(0xe8e8e8, 0.8)); cord.position.set(0.09 * s, 0.5, 0.405); cord.rotation.x = -0.12; torso.add(cord);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.05, 8), zipM); tip.position.set(0.09 * s, 0.36, 0.42); torso.add(tip);
  }
  const pull = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.07, 0.012), zipM); pull.position.set(0, 0.67, 0.36); pull.rotation.x = -0.4; torso.add(pull);
  const hem = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.05, 8, 32), rib); hem.rotation.x = Math.PI / 2; hem.scale.y = 0.82; hem.position.y = 0.04; torso.add(hem);
  for (const s of [-1, 1]) { const pk = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.012, 0.012), rib); pk.position.set(0.22 * s, 0.22, 0.39); pk.rotation.set(-0.1, -0.5 * s, 0.9 * s); torso.add(pk); }
  const tart = new THREE.MeshStandardMaterial({ map: tartanTexture(), roughness: 0.95 });
  const scarf = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.08, 12, 32), tart)); scarf.rotation.x = Math.PI / 2 - 0.12; scarf.scale.y = 0.84; scarf.position.set(0, 0.8, 0.02); torso.add(scarf);
  const tail = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.44, 0.05), tart)); tail.position.set(0.16, 0.56, 0.37); tail.rotation.set(-0.25, 0.25, 0.1); torso.add(tail);
  const tassel = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.05, 0.051), mat(0x8f1424, 1)); tassel.position.set(0.18, 0.34, 0.43); tassel.rotation.copy(tail.rotation); torso.add(tassel);

  // head
  const neck = new THREE.Group(); neck.position.y = 0.8; torso.add(neck);
  const head = new THREE.Group(); head.position.y = 0.55; neck.add(head);
  const A = 0.66, B = 0.56, C = 0.6; // ellipsoid radii
  const skull = shadowed(new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), skin)); skull.scale.set(A, B, C); head.add(skull);
  const onFace = (x, y, out = 0) => { const z = C * Math.sqrt(Math.max(0, 1 - (x / A) ** 2 - (y / B) ** 2)); return new THREE.Vector3(x, y, z + out); };
  const normalAt = (p) => new THREE.Vector3(p.x / (A * A), p.y / (B * B), p.z / (C * C)).normalize();
  // eyes
  const eyes = [];
  for (const s of [-1, 1]) {
    const p = onFace(0.2 * s, 0.0, -0.02);
    const eyeG = new THREE.Group(); eyeG.position.copy(p); head.add(eyeG); eyes.push(eyeG);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 24, 18), ink); eye.scale.z = 0.6; eyeG.add(eye);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 8), white); hl.position.set(0.025, 0.03, 0.05); eyeG.add(hl);
    const hl2 = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), white); hl2.position.set(-0.025, -0.03, 0.05); eyeG.add(hl2);
    const bp = onFace(0.4 * s, -0.17, 0.004), bl = new THREE.Mesh(new THREE.CircleGeometry(0.1, 20), blushM);
    bl.position.copy(bp); bl.lookAt(bp.clone().add(normalAt(bp))); bl.scale.y = 0.7; head.add(bl);
  }
  // eyebrows: straight and dark
  for (const s of [-1, 1]) {
    const bp = onFace(0.21 * s, 0.16, 0.03);
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.14, 4, 8), hairM);
    brow.position.copy(bp); brow.lookAt(bp.clone().add(normalAt(bp))); brow.rotateZ(Math.PI / 2 + 0.08 * s); head.add(brow);
  }
  // nose: a tiny soft bump
  const np = onFace(0, -0.07, -0.01), nose = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), mat(0xf1d3bf, 0.7));
  nose.position.copy(np); nose.scale.set(1, 0.8, 0.7); head.add(nose);
  // mouth  ( "ω" )
  const mp = onFace(0, -0.14, 0.004), mouthPts = [];
  for (let i = 0; i <= 24; i++) { const u = i / 24, x = (u - 0.5) * 0.17; mouthPts.push(new THREE.Vector3(x, -Math.abs(Math.sin(u * Math.PI * 2)) * 0.035, 0)); }
  const mouth = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(mouthPts), 40, 0.009, 6), ink);
  mouth.position.copy(mp); mouth.lookAt(mp.clone().add(normalAt(mp))); head.add(mouth);
  // glasses
  const lensW = 0.34, lensH = 0.22, gz = C + 0.04;
  const rrect = (w, h, r) => { const pts = []; const seg = 6;
    const corners = [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, Math.PI / 2], [-w / 2 + r, -h / 2 + r, Math.PI], [w / 2 - r, -h / 2 + r, Math.PI * 1.5]];
    corners.forEach(([cx, cy, a0]) => { for (let k = 0; k <= seg; k++) { const a = a0 + (k / seg) * Math.PI / 2; pts.push(new THREE.Vector3(cx + r * Math.cos(a), cy + r * Math.sin(a), 0)); } });
    return new THREE.CatmullRomCurve3(pts, true); };
  for (const s of [-1, 1]) {
    const f = new THREE.Mesh(new THREE.TubeGeometry(rrect(lensW, lensH, 0.03), 64, 0.009, 6, true), frame);
    f.position.set(0.21 * s, 0.0, gz - 0.06); f.rotation.y = 0.18 * s; head.add(f);
    const lens = new THREE.Mesh(new THREE.PlaneGeometry(lensW - 0.02, lensH - 0.02),
      new THREE.MeshStandardMaterial({ color: 0xdfeefa, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.18, depthWrite: false }));
    lens.position.copy(f.position); lens.rotation.y = f.rotation.y; head.add(lens);
    for (const k of [-1, 1]) { const pad = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), mat(0xeeeeee, 0.3)); pad.position.set(0.075 * s, -0.06, gz - 0.07); head.add(pad); }
    const temple = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.5, 6), frame);
    temple.rotation.x = Math.PI / 2; temple.position.set(0.39 * s, 0.03, 0.25); temple.rotation.z = 0.05 * s; head.add(temple);
  }
  const bridge = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.05, 0.03, gz - 0.02), new THREE.Vector3(0, 0.06, gz), new THREE.Vector3(0.05, 0.03, gz - 0.02)), 8, 0.01, 6), frame);
  head.add(bridge);
  // panda ears
  for (const s of [-1, 1]) { const e = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 16), black)); e.scale.z = 0.65; e.position.set(0.56 * s, 0.5, -0.12); head.add(e); }
  // hair: short sides, longer top combed forward and swept to the right, fringe across the forehead
  const cap = shadowed(new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.56), hairM));
  cap.scale.set(A * 1.035, B * 1.05, C * 1.035); cap.rotation.x = -0.2; cap.position.set(0, 0.0, -0.03); head.add(cap);
  const strand = new THREE.ConeGeometry(0.05, 0.36, 5); strand.translate(0, 0.18, 0);
  const upV = new THREE.Vector3(0, 1, 0), sweep = new THREE.Vector3(0.55, 0, 1).normalize();
  const surf = (n) => new THREE.Vector3(n.x * A * 1.04, n.y * B * 1.06 + 0.03, n.z * C * 1.04 - 0.03);
  for (let i = 0; i < 170; i++) {
    const th = Math.acos(1 - Math.random() * 0.75), ph = Math.random() * Math.PI * 2;
    const n = new THREE.Vector3(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)).applyAxisAngle(new THREE.Vector3(1, 0, 0), -0.4);
    if (n.z > 0.62 && n.y < 0.5) continue;
    if (Math.abs(n.x) > 0.62 && n.y > 0.5 && n.z < 0.25) continue; // ears
    const tang = sweep.clone().sub(n.clone().multiplyScalar(sweep.dot(n))).normalize();   // comb direction along the scalp
    const dir = tang.multiplyScalar(0.9).add(n.clone().multiplyScalar(0.15)).add(new THREE.Vector3((Math.random() - 0.5) * 0.25, 0, (Math.random() - 0.5) * 0.25)).normalize();
    const sp = new THREE.Mesh(strand, hairM); sp.quaternion.setFromUnitVectors(upV, dir); sp.position.copy(surf(n).addScaledVector(n, -0.02));
    sp.scale.set(1, 0.6 + Math.random() * 0.5, 1); sp.castShadow = true; head.add(sp);
  }
  // fringe: dense strands lying on the forehead, swept down-right, ending just above the brows
  const fr = new THREE.ConeGeometry(0.06, 0.3, 5); fr.translate(0, 0.15, 0);
  for (let i = 0; i < 40; i++) {
    const y = 0.36 + Math.random() * 0.05, xm = A * Math.sqrt(1 - (y / B) ** 2) * 0.92, x = -xm + (i / 39) * 2 * xm;
    const p = onFace(x, y, 0.035), nrm = normalAt(p);
    const want = new THREE.Vector3(0.5, -1, 0).normalize();
    const dir = want.sub(nrm.clone().multiplyScalar(want.dot(nrm) - 0.06)).normalize();   // tangent to the face, slightly lifted
    const sp = new THREE.Mesh(fr, hairM); sp.quaternion.setFromUnitVectors(upV, dir); sp.position.copy(p);
    const len = 0.75 + Math.random() * 0.3 + (x < 0 ? 0.15 : -0.05);
    sp.scale.set(1.1, len, 0.55); sp.castShadow = true; head.add(sp);
  }

  // a few strands sticking up at the crown
  for (let i = 0; i < 3; i++) {
    const sp = new THREE.Mesh(strand, hairM);
    sp.quaternion.setFromUnitVectors(upV, new THREE.Vector3((Math.random() - 0.5) * 0.5, 1, -0.2 + (Math.random() - 0.5) * 0.3).normalize());
    sp.position.set(-0.05 + (Math.random() - 0.5) * 0.15, B + 0.02, 0.05); sp.scale.set(0.4, 0.35 + Math.random() * 0.25, 0.4); head.add(sp);
  }

  // arms (pivot at shoulder) and legs
  const limb = (r, len) => new THREE.CapsuleGeometry(r, len, 6, 12);
  const arms = [-1, 1].map((s) => {
    const sh = new THREE.Group(); sh.position.set(0.43 * s, 0.66, 0); torso.add(sh);
    const up = shadowed(new THREE.Mesh(limb(0.12, 0.14), black)); up.position.y = -0.13; sh.add(up);
    const el = new THREE.Group(); el.position.y = -0.24; sh.add(el); sh.userData.elbow = el;
    const fore = shadowed(new THREE.Mesh(limb(0.11, 0.1), black)); fore.position.y = -0.1; el.add(fore);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.035, 8, 20), mat(0x2b2b31, 1)); cuff.rotation.x = Math.PI / 2; cuff.position.y = -0.17; el.add(cuff);
    const hand = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.105, 18, 14), black)); hand.position.y = -0.24; hand.scale.set(1, 1.05, 0.9); el.add(hand);
    const thumb = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), black)); thumb.position.set(-0.07 * s, -0.2, 0.06); el.add(thumb);
    return sh;
  });
  const legs = [-1, 1].map((s) => {
    const hp = new THREE.Group(); hp.position.set(0.17 * s, 0.02, 0); hips.add(hp);
    const l = shadowed(new THREE.Mesh(limb(0.14, 0.14), black)); l.position.y = -0.17; hp.add(l);
    const foot = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), black)); foot.scale.set(1, 0.55, 1.25); foot.position.set(0, -0.36, 0.04); hp.add(foot);
    const sole = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.17, 0.05, 20), mat(0xf2f2f2, 0.8))); sole.scale.z = 1.3; sole.position.set(0, -0.42, 0.05); hp.add(sole);
    return hp;
  });

  // ---- motion: idle -> big stretch -> side bends -> jumping jacks -> idle (loop of PERIOD s) ----
  const ease = (x) => x * x * (3 - 2 * x);
  const seg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  function pose(t) {
    const u = t / PERIOD, br = Math.sin(t * 2.4);
    let armUp = 0, side = 0, jj = 0, lift = 0, lean = 0, look = 0;
    // stretch up (0.08 - 0.42)
    const sUp = ease(seg(u, 0.08, 0.16)) * (1 - ease(seg(u, 0.36, 0.44)));
    armUp = sUp; look = -0.25 * sUp; lift = 0.05 * sUp;
    // side bends while arms are up (0.18 - 0.36)
    side = Math.sin(seg(u, 0.18, 0.36) * Math.PI * 2) * 0.28 * sUp;
    // jumping jacks (0.5 - 0.86): 4 reps
    const jw = ease(seg(u, 0.48, 0.52)) * (1 - ease(seg(u, 0.84, 0.88)));
    const ph = seg(u, 0.5, 0.86) * 4 * Math.PI * 2;
    jj = jw * (0.5 - 0.5 * Math.cos(ph));
    const hop = jw * Math.max(0, Math.sin(ph * 2)) * 0.12;
    // wave to the viewer (0.9 - 1.0)
    const wv = ease(seg(u, 0.89, 0.92)) * (1 - ease(seg(u, 0.98, 1.0)));
    // idle sway at the end
    lean = (1 - jw) * (1 - sUp) * Math.sin(t * 1.3) * 0.04;
    // blink every ~3 s
    const bt = t % 3.1, blink = bt < 0.12 ? Math.sin(bt / 0.12 * Math.PI) : 0;
    eyes.forEach((e) => { e.scale.y = 1 - 0.9 * blink; });

    root.position.y = hop;
    hips.rotation.z = lean;
    torso.rotation.z = side;
    torso.scale.y = 1 + 0.015 * br + 0.04 * sUp;
    head.rotation.x = look + 0.03 * br;
    head.rotation.z = -side * 0.6 + lean * 2;
    head.rotation.y = (1 - jw) * (1 - sUp) * (1 - wv) * Math.sin(t * 0.8) * 0.25;
    head.rotation.z += 0.12 * wv;
    arms.forEach((a, i) => {
      const s = i === 0 ? -1 : 1;
      const restZ = 0.12 * s;
      const upZ = (Math.PI - 0.35) * s;
      const jjZ = (Math.PI * 0.85) * s * jj;
      a.rotation.z = restZ + (upZ - restZ) * armUp + jjZ * (1 - armUp) + 0.03 * br * s;
      a.rotation.x = -0.15 * (1 - armUp - jj);
      const el = a.userData.elbow;
      el.rotation.z = 0; el.rotation.x = -0.25 * (1 - armUp - jj) - 0.25 * armUp;
      if (i === 1 && wv > 0) {           // right arm waves
        a.rotation.z = restZ + (2.3 - restZ) * wv; a.rotation.x = -0.2 * wv;
        el.rotation.z = (0.5 + 0.35 * Math.sin(t * 12)) * wv; el.rotation.x = 0;
      }
    });
    legs.forEach((l, i) => { const s = i === 0 ? -1 : 1; l.rotation.z = 0.32 * jj * s; });
  }
  pose(0);
  return { root, pose, grass: { material: {} } };
}
