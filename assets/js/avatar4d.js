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
  const resize = () => { renderer.setSize(W(), H()); camera.aspect = W() / H(); camera.updateProjectionMatrix(); };
  new ResizeObserver(resize).observe(container);

  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (playing) { t = (t + dt) % PERIOD; slider.value = t; }
    lbl.textContent = "t = " + t.toFixed(1) + " s";
    rig.pose(t);
    rig.grass.material.uniforms && (rig.grass.material.uniforms.time.value = now / 1000);
    controls.update();
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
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
  const ground = new THREE.Mesh(new THREE.CircleGeometry(80, 64), mat(0x6aa84f, 1));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  // grass blades around the character
  const blade = new THREE.ConeGeometry(0.016, 0.1, 3); blade.translate(0, 0.05, 0);
  const n = 2600, grass = new THREE.InstancedMesh(blade, mat(0x5f9e44, 1), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const r = 0.5 + Math.sqrt(Math.random()) * 5, a = Math.random() * Math.PI * 2;
    q.setFromEuler(new THREE.Euler((Math.random() - 0.5) * 0.5, Math.random() * 6.3, (Math.random() - 0.5) * 0.5));
    const s = 0.6 + Math.random() * 0.9;
    m.compose(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r), q, new THREE.Vector3(s, s, s));
    grass.setMatrixAt(i, m);
    grass.setColorAt(i, col.setHSL(0.26 + Math.random() * 0.05, 0.5, 0.4 + Math.random() * 0.12));
  }
  grass.receiveShadow = true; scene.add(grass);
  scene.userData.grass = grass;

  // a path across the lawn
  const path = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 60), mat(0xcdbf9f, 1));
  path.rotation.x = -Math.PI / 2; path.rotation.z = 0.5; path.position.set(-2.5, 0.005, -4); path.receiveShadow = true; scene.add(path);

  // Castle Rock (a crag) with the castle on top
  const rockMat = mat(0x6f6a5f, 1), stone = mat(0x9b917f, 0.95), roof = mat(0x4b4f57, 0.9);
  const crag = new THREE.Mesh(new THREE.DodecahedronGeometry(6, 1), rockMat);
  crag.scale.set(1.6, 0.9, 1); crag.position.set(-4, -1.6, -26);
  jitter(crag.geometry, 0.6); scene.add(crag);
  const castle = new THREE.Group(); castle.position.set(-4, 3.2, -26);
  const block = (w, h, d, x, y, z, m = stone) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y + h / 2, z); castle.add(b); return b; };
  block(7, 1.6, 2.6, 0, 0, 0); block(2.2, 2.6, 2.2, -2.6, 0, 0.2); block(1.6, 3.4, 1.6, 2.4, 0, -0.2);
  block(3, 1.2, 2, 0.4, 1.6, -0.2, mat(0x8e8473, 0.95));
  for (let i = -3; i <= 3; i += 0.7) block(0.35, 0.35, 0.35, i, 1.6, 1.2);
  const tower = (x, z, h) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, h, 10), stone); c.position.set(x, h / 2, z); castle.add(c);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.1, 10), roof); cap.position.set(x, h + 0.55, z); castle.add(cap); };
  tower(-3.4, 1, 3.2); tower(3.4, 0.8, 2.6);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6), mat(0x333333)); pole.position.set(2.4, 4.2, -0.2); castle.add(pole);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.5), mat(0x0065bd, 0.8, { side: THREE.DoubleSide }));
  flag.position.set(2.82, 4.75, -0.2); castle.add(flag);
  const cross = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.08), mat(0xffffff, 0.8, { side: THREE.DoubleSide }));
  cross.position.copy(flag.position).add(new THREE.Vector3(0, 0, 0.002)); cross.rotation.z = 0.56; castle.add(cross);
  const cross2 = cross.clone(); cross2.rotation.z = -0.56; castle.add(cross2);
  scene.add(castle);

  // Arthur's Seat
  const seat = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x7d8a4e, 1));
  seat.scale.set(1.8, 0.55, 1); seat.position.set(18, 0, -34); jitter(seat.geometry, 0.5); scene.add(seat);
  const peak = new THREE.Mesh(new THREE.ConeGeometry(3, 3, 7), mat(0x6c6a55, 1)); peak.position.set(20, 6.4, -34); scene.add(peak);

  // trees
  const trunk = mat(0x6b4a2f), leaf = mat(0x3f7a3a, 0.9);
  [[4.5, -5], [6, -3], [-6, -6], [-7.5, -2.5], [8, -9], [-11, -10]].forEach(([x, z], i) => {
    const s = 0.8 + (i % 3) * 0.25;
    const tr = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.12 * s, 0.16 * s, 1.4 * s), trunk)); tr.position.set(x, 0.7 * s, z);
    const cr = shadowed(new THREE.Mesh(new THREE.IcosahedronGeometry(0.9 * s, 1), leaf)); cr.position.set(x, 1.9 * s, z); jitter(cr.geometry, 0.12);
    scene.add(tr, cr);
  });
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
  const skin = mat(0xfff6ec, 0.7, { emissive: 0x3a2f28, emissiveIntensity: 0.35 }), black = mat(0x1b1b1f, 0.95), hairM = mat(0x111114, 0.9),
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
  const hood = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.1, 10, 24, Math.PI * 1.25), black)); hood.position.set(0, 0.78, -0.05); hood.rotation.set(Math.PI / 2 + 0.25, 0, Math.PI * 1.37); torso.add(hood);

  // head
  const neck = new THREE.Group(); neck.position.y = 0.8; torso.add(neck);
  const head = new THREE.Group(); head.position.y = 0.55; neck.add(head);
  const A = 0.66, B = 0.56, C = 0.6; // ellipsoid radii
  const skull = shadowed(new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), skin)); skull.scale.set(A, B, C); head.add(skull);
  const onFace = (x, y, out = 0) => { const z = C * Math.sqrt(Math.max(0, 1 - (x / A) ** 2 - (y / B) ** 2)); return new THREE.Vector3(x, y, z + out); };
  const normalAt = (p) => new THREE.Vector3(p.x / (A * A), p.y / (B * B), p.z / (C * C)).normalize();
  // eyes
  for (const s of [-1, 1]) {
    const p = onFace(0.2 * s, 0.0, -0.02);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 20, 16), ink); eye.position.copy(p); eye.scale.z = 0.6; head.add(eye);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), white); hl.position.copy(p).add(new THREE.Vector3(0.025, 0.03, 0.05)); head.add(hl);
    const bp = onFace(0.4 * s, -0.17, 0.004), bl = new THREE.Mesh(new THREE.CircleGeometry(0.1, 20), blushM);
    bl.position.copy(bp); bl.lookAt(bp.clone().add(normalAt(bp))); bl.scale.y = 0.7; head.add(bl);
  }
  // mouth  ( "ω" )
  const mp = onFace(0, -0.14, 0.004), mouthPts = [];
  for (let i = 0; i <= 24; i++) { const u = i / 24, x = (u - 0.5) * 0.17; mouthPts.push(new THREE.Vector3(x, -Math.abs(Math.sin(u * Math.PI * 2)) * 0.035, 0)); }
  const mouth = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(mouthPts), 40, 0.009, 6), ink);
  mouth.position.copy(mp); mouth.lookAt(mp.clone().add(normalAt(mp))); head.add(mouth);
  // glasses
  const lensW = 0.32, lensH = 0.2, gz = C + 0.04;
  const rrect = (w, h, r) => { const pts = []; const seg = 6;
    const corners = [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, Math.PI / 2], [-w / 2 + r, -h / 2 + r, Math.PI], [w / 2 - r, -h / 2 + r, Math.PI * 1.5]];
    corners.forEach(([cx, cy, a0]) => { for (let k = 0; k <= seg; k++) { const a = a0 + (k / seg) * Math.PI / 2; pts.push(new THREE.Vector3(cx + r * Math.cos(a), cy + r * Math.sin(a), 0)); } });
    return new THREE.CatmullRomCurve3(pts, true); };
  for (const s of [-1, 1]) {
    const f = new THREE.Mesh(new THREE.TubeGeometry(rrect(lensW, lensH, 0.04), 64, 0.012, 6, true), frame);
    f.position.set(0.21 * s, 0.0, gz - 0.06); f.rotation.y = 0.18 * s; head.add(f);
    const temple = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.5, 6), frame);
    temple.rotation.x = Math.PI / 2; temple.position.set(0.39 * s, 0.03, 0.25); temple.rotation.z = 0.05 * s; head.add(temple);
  }
  const bridge = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.05, 0.03, gz - 0.02), new THREE.Vector3(0, 0.06, gz), new THREE.Vector3(0.05, 0.03, gz - 0.02)), 8, 0.01, 6), frame);
  head.add(bridge);
  // panda ears
  for (const s of [-1, 1]) { const e = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 16), black)); e.scale.z = 0.65; e.position.set(0.56 * s, 0.5, -0.12); head.add(e); }
  // hair: cap + spikes
  const cap = shadowed(new THREE.Mesh(new THREE.SphereGeometry(1, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.55), hairM));
  cap.scale.set(A * 1.04, B * 1.05, C * 1.04); cap.rotation.x = -0.35; cap.position.set(0, 0.03, -0.03); head.add(cap);
  const spikeGeo = new THREE.ConeGeometry(0.075, 0.2, 6); spikeGeo.translate(0, 0.08, 0);
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 260; i++) {
    const th = Math.acos(1 - Math.random() * 0.95), ph = Math.random() * Math.PI * 2; // upper part of sphere
    let n = new THREE.Vector3(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph));
    n.applyAxisAngle(new THREE.Vector3(1, 0, 0), -0.35);
    if (n.z > 0.55 && n.y < 0.45) continue; // keep the face clear
    if (Math.abs(n.x) > 0.6 && n.y > 0.55 && n.z < 0.2) continue; // leave room for the ears
    const p = new THREE.Vector3(n.x * A * 1.02, n.y * B * 1.04 + 0.03, n.z * C * 1.02 - 0.03);
    const sp = new THREE.Mesh(spikeGeo, hairM);
    const dir = n.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.6, -0.25 * (1 - n.y), (Math.random() - 0.5) * 0.6)).normalize();
    sp.quaternion.setFromUnitVectors(up, dir); sp.position.copy(p); sp.scale.set(1, 0.6 + Math.random() * 0.6, 1); sp.castShadow = true; head.add(sp);
  }
  // fringe over the forehead
  for (let i = 0; i < 22; i++) {
    const x = -0.46 + (i / 21) * 0.92 + (Math.random() - 0.5) * 0.04, p = onFace(x, 0.27, 0.03);
    const sp = new THREE.Mesh(spikeGeo, hairM);
    sp.quaternion.setFromUnitVectors(up, new THREE.Vector3((Math.random() - 0.5) * 0.4, -1, 0.35).normalize());
    sp.position.copy(p).add(new THREE.Vector3(0, 0.06, 0)); sp.scale.set(1.2, 0.8 + Math.random() * 0.35, 1.2); head.add(sp);
  }

  // arms (pivot at shoulder) and legs
  const limb = (r, len) => new THREE.CapsuleGeometry(r, len, 6, 12);
  const arms = [-1, 1].map((s) => {
    const sh = new THREE.Group(); sh.position.set(0.43 * s, 0.66, 0); torso.add(sh);
    const up = shadowed(new THREE.Mesh(limb(0.12, 0.28), black)); up.position.y = -0.22; sh.add(up);
    const hand = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), black)); hand.position.y = -0.46; sh.add(hand);
    return sh;
  });
  const legs = [-1, 1].map((s) => {
    const hp = new THREE.Group(); hp.position.set(0.17 * s, 0.02, 0); hips.add(hp);
    const l = shadowed(new THREE.Mesh(limb(0.14, 0.14), black)); l.position.y = -0.17; hp.add(l);
    const foot = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), black)); foot.scale.set(1, 0.55, 1.25); foot.position.set(0, -0.36, 0.04); hp.add(foot);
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
    // idle sway at the end
    lean = (1 - jw) * (1 - sUp) * Math.sin(t * 1.3) * 0.04;

    root.position.y = hop;
    hips.rotation.z = lean;
    torso.rotation.z = side;
    torso.scale.y = 1 + 0.015 * br + 0.04 * sUp;
    head.rotation.x = look + 0.03 * br;
    head.rotation.z = -side * 0.6 + lean * 2;
    head.rotation.y = (1 - jw) * (1 - sUp) * Math.sin(t * 0.8) * 0.25;
    arms.forEach((a, i) => {
      const s = i === 0 ? -1 : 1;
      const restZ = 0.12 * s;
      const upZ = (Math.PI - 0.35) * s;
      const jjZ = (Math.PI * 0.85) * s * jj;
      a.rotation.z = restZ + (upZ - restZ) * armUp + jjZ * (1 - armUp) + 0.03 * br * s;
      a.rotation.x = -0.15 * (1 - armUp - jj);
    });
    legs.forEach((l, i) => { const s = i === 0 ? -1 : 1; l.rotation.z = 0.32 * jj * s; });
  }
  pose(0);
  return { root, pose, grass: { material: {} } };
}
