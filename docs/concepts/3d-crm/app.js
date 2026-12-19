import * as THREE from 'three';
import D from './data.json';

/* ---------- palette, from docs/moodboard ---------- */
const COL = { white: 0xffffff, snow: 0xf3f7f9, frost: 0xdce8ee, slate: 0x53636c, ink: 0x0b1418, glacier: 0x0a66c2, alert: 0xc0341d };
const $ = (s) => document.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- renderer shared by every scene ---------- */
const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0, ...o });

function makeWorld(bg = COL.white) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bg);
  scene.fog = new THREE.Fog(bg, 260, 640);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xcfdde4, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(-40, 90, 50);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = -110; sc.right = 110; sc.top = 110; sc.bottom = -110; sc.far = 300;
  sun.shadow.radius = 6; sun.shadow.bias = -0.0004;
  scene.add(sun);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200), new THREE.ShadowMaterial({ opacity: 0.08 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  return scene;
}

/* ---------- a tiny orbit camera: drag, wheel, pinch, eased fly-to ---------- */
class Orbit {
  constructor(cam) { this.cam = cam; this.t = new THREE.Vector3(); this.r = 120; this.th = -0.6; this.ph = 0.95; this.goal = null; this.auto = 0; }
  fly(t, r, th, ph) { this.goal = { t: t.clone(), r, th, ph }; }
  update(dt) {
    if (this.goal) {
      const k = reduced ? 1 : 1 - Math.pow(0.002, dt);
      this.t.lerp(this.goal.t, k); this.r += (this.goal.r - this.r) * k; this.th += (this.goal.th - this.th) * k; this.ph += (this.goal.ph - this.ph) * k;
      if (Math.abs(this.goal.r - this.r) < 0.05 && this.t.distanceTo(this.goal.t) < 0.05) this.goal = null;
    }
    if (this.auto && !drag.on && !reduced) this.th += this.auto * dt;
    const { r, th, ph, t } = this;
    this.cam.position.set(t.x + r * Math.sin(ph) * Math.sin(th), t.y + r * Math.cos(ph), t.z + r * Math.sin(ph) * Math.cos(th));
    this.cam.lookAt(t);
  }
}
const drag = { on: false, x: 0, y: 0, moved: 0 };
canvas.addEventListener('pointerdown', (e) => { drag.on = true; drag.x = e.clientX; drag.y = e.clientY; drag.moved = 0; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => {
  pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  if (!drag.on || !cur?.orbit) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += Math.abs(dx) + Math.abs(dy);
  drag.x = e.clientX; drag.y = e.clientY;
  const o = cur.orbit; o.goal = null; o.th -= dx * 0.005; o.ph = Math.min(1.45, Math.max(0.12, o.ph - dy * 0.004));
});
canvas.addEventListener('pointerup', (e) => { drag.on = false; if (drag.moved < 6) cur?.click?.(e); });
canvas.addEventListener('wheel', (e) => { if (!cur?.orbit) return; e.preventDefault(); cur.orbit.goal = null; cur.orbit.r = Math.min(260, Math.max(12, cur.orbit.r * (1 + e.deltaY * 0.001))); }, { passive: false });
const pointer = new THREE.Vector2(9, 9);
const ray = new THREE.Raycaster();

/* ---------- geography: 1 unit = 1 km ---------- */
const ORIGIN = { P: [2.35, 48.86, -46], L: [4.85, 45.76, 46] };
function geo(b, lon, lat) {
  const [lo, la, off] = ORIGIN[b];
  return new THREE.Vector3((lon - lo) * 111.32 * Math.cos((la * Math.PI) / 180) * (b === 'L' ? 1.4 : 1) + off, 0, -(lat - la) * 110.57 * (b === 'L' ? 1.4 : 1));
}

/* shared van model: white body, ink windscreen, frost roof light */
function makeVan(color = COL.white) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.3, 1.1), mat(color, { roughness: 0.4 }));
  body.position.y = 0.85; body.castShadow = true; g.add(body);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.9, 1.08), mat(color, { roughness: 0.4 }));
  cab.position.set(1.4, 0.65, 0); cab.castShadow = true; g.add(cab);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.4, 0.9), mat(COL.ink, { roughness: 0.2 }));
  glass.position.set(1.81, 0.85, 0); g.add(glass);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.12, 1.12), mat(COL.glacier));
  stripe.position.y = 0.55; g.add(stripe);
  for (const x of [-0.6, 1.3]) for (const z of [-0.55, 0.55]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.15, 14), mat(COL.ink));
    w.rotation.x = Math.PI / 2; w.position.set(x, 0.28, z); g.add(w);
  }
  g.scale.setScalar(0.9);
  return g;
}

function label(text, cls = '') { const d = document.createElement('div'); d.className = 'tag ' + cls; d.textContent = text; $('#tags').appendChild(d); return d; }
function place(el, v, cam) {
  const p = v.clone().project(cam);
  const vis = p.z < 1 && Math.abs(p.x) < 1.1 && Math.abs(p.y) < 1.1;
  el.style.opacity = vis ? '' : '0';
  el.style.transform = `translate(${((p.x + 1) / 2) * innerWidth}px,${((1 - p.y) / 2) * innerHeight}px)`;
}
function card(html) { const c = $('#card'); if (!html) { c.hidden = true; return; } c.innerHTML = html; c.hidden = false; }

/* =====================================================================
   1. ATLAS — the whole company as two floating ice floes
   ===================================================================== */
function Atlas() {
  const scene = makeWorld();
  const cam = new THREE.PerspectiveCamera(38, 1, 0.5, 900);
  const orbit = new Orbit(cam); orbit.r = 205; orbit.ph = 0.88; orbit.th = -0.3; orbit.t.set(-14, 0, 8); orbit.auto = 0.02;

  // the two floes
  for (const [b, r] of [['P', 44], ['L', 26]]) {
    const c = geo(b, ORIGIN[b][0], ORIGIN[b][1]);
    const floe = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.96, 2.2, 96), mat(COL.snow, { roughness: 1 }));
    floe.position.set(c.x, -1.1, c.z); floe.receiveShadow = true; floe.castShadow = true; scene.add(floe);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.12, 6, 128), mat(COL.frost));
    rim.rotation.x = Math.PI / 2; rim.position.set(c.x, 0.02, c.z); scene.add(rim);
  }
  // 5,317 customers as instanced pillars: height = machines, colour = contract
  const geom = new THREE.BoxGeometry(0.42, 1, 0.42); geom.translate(0, 0.5, 0);
  const inst = new THREE.InstancedMesh(geom, mat(COL.white, { roughness: 0.6 }), D.cust.length);
  inst.castShadow = true; inst.receiveShadow = true;
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  D.cust.forEach(([b, lon, lat, n, , k], i) => {
    const p = geo(b, lon, lat);
    if (b === 'P' && p.distanceTo(geo('P', 2.35, 48.86)) > 43) p.sub(geo('P', 2.35, 48.86)).setLength(42.5).add(geo('P', 2.35, 48.86));
    if (b === 'L' && p.distanceTo(geo('L', 4.85, 45.76)) > 25) p.sub(geo('L', 4.85, 45.76)).setLength(24.5).add(geo('L', 4.85, 45.76));
    const h = 0.25 + n * 0.32;
    m4.makeScale(1, h, 1).setPosition(p); inst.setMatrixAt(i, m4);
    inst.setColorAt(i, col.setHex(k === 1 ? COL.white : k === 2 ? 0xa9bcc6 : COL.frost));
  });
  scene.add(inst);

  // this week's 190 stops as glacier beacons with rings, P1 pulse
  const beacons = [];
  const ringG = new THREE.RingGeometry(0.7, 0.9, 40);
  for (const s of D.stops) {
    const p = geo(s.b, s.lon, s.lat);
    const ring = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: s.st === 'waiting_for_part' && s.stock ? COL.alert : COL.glacier, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.copy(p).setY(0.06); scene.add(ring);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, s.p === 'P1' ? 9 : 5, 6), new THREE.MeshBasicMaterial({ color: COL.glacier }));
    stem.position.copy(p).setY(s.p === 'P1' ? 4.5 : 2.5); scene.add(stem);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), mat(COL.glacier, { emissive: COL.glacier, emissiveIntensity: 0.25 }));
    head.position.copy(p).setY(s.p === 'P1' ? 9 : 5); head.userData = s; scene.add(head);
    beacons.push({ ring, head, s, ph: Math.random() * 6 });
  }

  // vans: one per technician working on 1 December, driving between its stops
  const today = D.stops.filter((s) => s.d === 1);
  const byTech = {};
  today.forEach((s) => (byTech[s.tech] ||= []).push(s));
  const vans = Object.entries(byTech).map(([t, list]) => {
    list.sort((a, b) => a.slot.localeCompare(b.slot));
    const pts = list.map((s) => geo(s.b, s.lon, s.lat));
    if (pts.length === 1) pts.unshift(pts[0].clone().add(new THREE.Vector3(6, 0, 4)));
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => p.clone().setY(0.1)), false, 'centripetal');
    const line = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, 0.08, 4), new THREE.MeshBasicMaterial({ color: COL.glacier, transparent: true, opacity: 0.35 }));
    scene.add(line);
    const van = makeVan(); scene.add(van);
    return { van, curve, u: Math.random(), speed: 0.03 + Math.random() * 0.02, t, list };
  });

  const tags = [label('Paris · 44 vans', 'big'), label('Lyon · 18 vans', 'big')];
  const tagPos = [geo('P', 2.35, 48.86).add(new THREE.Vector3(0, 0, 48)), geo('L', 4.85, 45.76).add(new THREE.Vector3(0, 0, 30))];
  let hover = null;

  return {
    scene, cam, orbit,
    title: 'The whole company, alive',
    text: `Every pillar is one of Brévane's ${D.cust.length.toLocaleString('en-GB')} customers, as tall as their fleet of machines. Grey ones lost their contract. Blue beacons are this week's 190 visits; the vans drive the real 1 December routes.`,
    legend: [['pill white', 'Customer with a contract'], ['pill grey', 'Contract lapsed'], ['dot blue', 'Visit this week, taller if urgent'], ['dot red', 'Waiting for a part that is in the warehouse']],
    actions: [['Both branches', () => orbit.fly(new THREE.Vector3(-14, 0, 8), 205, -0.3, 0.88)], ['Paris', () => orbit.fly(geo('P', 2.35, 48.86).add(new THREE.Vector3(-12, 0, 0)), 95, -0.3, 0.8)], ['Lyon', () => orbit.fly(geo('L', 4.85, 45.76).add(new THREE.Vector3(-8, 0, 0)), 62, 0.3, 0.8)]],
    tick(dt, t) {
      for (const b of beacons) {
        const k = (t * 0.5 + b.ph) % 1;
        const s = b.s.p === 'P1' ? 1 + k * 2.2 : 1 + k * 1.2;
        b.ring.scale.setScalar(reduced ? 1.4 : s); b.ring.material.opacity = reduced ? 0.6 : 0.75 * (1 - k);
      }
      for (const v of vans) {
        v.u = (v.u + dt * v.speed) % 1;
        const p = v.curve.getPointAt(v.u), q = v.curve.getPointAt(Math.min(0.999, v.u + 0.01));
        v.van.position.copy(p); v.van.lookAt(q); v.van.rotateY(-Math.PI / 2);
      }
      tags.forEach((el, i) => place(el, tagPos[i], cam));
      ray.setFromCamera(pointer, cam);
      const hit = ray.intersectObjects(beacons.map((b) => b.head))[0];
      const s = hit?.object.userData;
      if (s !== hover) {
        hover = s; canvas.style.cursor = s ? 'pointer' : '';
        card(s && stopCard(s));
      }
    },
    dispose() { tags.forEach((t) => t.remove()); },
  };
}

const TYPE = { return: 'Return visit', breakdown: 'Breakdown', preventive: 'Preventive' };
const STATUS = { scheduled: 'Scheduled', waiting_for_part: 'Waiting for a part', in_progress: 'Technician on site' };
function stopCard(s) {
  const [tn] = D.techs[s.tech] || [s.tech];
  const urgent = s.p === 'P1' ? '<span class="chip ink">Urgent</span>' : '';
  const part = s.st === 'waiting_for_part' && s.stock ? `<p class="alert">The part is in the ${s.b === 'P' ? 'Gennevilliers' : 'Lyon'} warehouse. Schedule the return?</p>` : s.partName ? `<p class="muted">Part: ${s.partName}</p>` : '';
  return `<small>${s.d} December · ${s.slot.replace('-', ' to ')}</small><h3>${s.name}</h3><p>${s.city} · ${TYPE[s.t]} ${urgent}</p><p class="muted">${STATUS[s.st]} · ${tn}</p>${part}`;
}

/* =====================================================================
   2. WEEK — a space-time stack: one plate per day, routes on each
   ===================================================================== */
function Week() {
  const scene = makeWorld();
  const cam = new THREE.PerspectiveCamera(36, 1, 0.5, 900);
  const orbit = new Orbit(cam); orbit.r = 270; orbit.ph = 1.02; orbit.th = -0.55; orbit.t.set(-25, 22, 0); orbit.auto = 0.015;
  const GAP = 13;
  const plates = [], groups = [];
  const days = [1, 2, 3, 4, 5];
  const labels = [];
  for (const d of days) {
    const y = (d - 1) * GAP + 0.5;
    const g = new THREE.Group(); g.position.y = y; scene.add(g);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(190, 0.5, 100), mat(COL.white, { roughness: 1, transparent: true, opacity: 0.55, depthWrite: false }));
    plate.receiveShadow = true; g.add(plate);
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(plate.geometry), new THREE.LineBasicMaterial({ color: COL.frost }));
    g.add(edge);
    const list = D.stops.filter((s) => s.d === d);
    // routes per technician
    const byT = {}; list.forEach((s) => (byT[s.tech] ||= []).push(s));
    for (const ls of Object.values(byT)) {
      ls.sort((a, b) => a.slot.localeCompare(b.slot));
      if (ls.length < 2) continue;
      const pts = ls.map((s) => geo(s.b, s.lon, s.lat).setY(0.4));
      g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: COL.slate, transparent: true, opacity: 0.5 })));
    }
    for (const s of list) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, s.p === 'P1' ? 2.4 : 1.2, 20), mat(s.p === 'P1' ? COL.ink : COL.glacier));
      m.position.copy(geo(s.b, s.lon, s.lat)).setY(0.4 + (s.p === 'P1' ? 1.2 : 0.6)); m.castShadow = true; m.userData = s; g.add(m);
    }
    // same postcode, same day, different technicians: draw a bridge = a trip to save
    const byPc = {}; list.forEach((s) => (byPc[s.pc] ||= []).push(s));
    for (const ls of Object.values(byPc)) {
      const techs = new Set(ls.map((s) => s.tech));
      if (techs.size < 2) continue;
      const a = geo(ls[0].b, ls[0].lon, ls[0].lat), bb = geo(ls[1].b, ls[1].lon, ls[1].lat);
      const mid = a.clone().lerp(bb, 0.5).setY(9);
      const arc = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a.setY(1), mid, bb.setY(1)), 24, 0.35, 8), mat(COL.glacier, { emissive: COL.glacier, emissiveIntensity: 0.4 }));
      g.add(arc); groups.push({ arc, d, pc: ls[0].pc, n: ls.length, city: ls[0].city, techs: techs.size });
    }
    plates.push({ g, d, y });
    labels.push(label(`${['Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d - 1]} ${d} December · ${list.length} visits`));
  }
  let focus = 0;
  const setFocus = (d) => {
    focus = d;
    $('#kpi').innerHTML = d ? `<b>${groups.filter((g) => g.d === d).length}</b> postcodes on ${d} December where two technicians cross paths` : `<b>175 of 190</b> stops this week share their postcode with another`;
  };
  setFocus(0);
  return {
    scene, cam, orbit,
    title: 'The week, stacked in time',
    text: 'Five days from 1 to 5 December, one plate each, Paris on the left and Lyon on the right. Black stops are urgent. Every blue bridge joins two technicians sent to the same postcode on the same day: a trip that could be saved.',
    legend: [['dot ink', 'Urgent visit'], ['dot blue', 'Other visit'], ['line blue', 'Same postcode, two technicians']],
    actions: [['All week', () => { setFocus(0); orbit.fly(new THREE.Vector3(-25, 22, 0), 270, -0.55, 1.02); }], ...days.map((d) => [`${d} Dec`, () => { setFocus(d); orbit.fly(new THREE.Vector3(-20, (d - 1) * GAP, 6), 215, -0.15, 0.7); }])],
    tick(dt, t) {
      plates.forEach((p, i) => {
        const spread = focus ? (p.d > focus ? 26 : p.d < focus ? -6 : 0) : 0;
        p.g.position.y += ((p.d - 1) * GAP + spread - p.g.position.y) * Math.min(1, dt * 5);
        p.g.visible = !focus || p.d === focus;
        p.g.children[0].material.opacity += ((focus && p.d !== focus ? 0.12 : 0.55) - p.g.children[0].material.opacity) * Math.min(1, dt * 5);
        place(labels[i], new THREE.Vector3(-96, p.g.position.y + 2, -50), cam);
        labels[i].style.opacity = focus && p.d !== focus ? '0' : '';
      });
      for (const g of groups) g.arc.scale.y = reduced ? 1 : 1 + Math.sin(t * 2 + g.d) * 0.15;
      ray.setFromCamera(pointer, cam);
      const hit = ray.intersectObjects(plates.flatMap((p) => p.g.children.filter((c) => c.userData.id)))[0];
      const s = hit?.object.userData;
      if (s !== this._h) { this._h = s; canvas.style.cursor = s ? 'pointer' : ''; card(s && stopCard(s)); }
    },
    dispose() { labels.forEach((l) => l.remove()); $('#kpi').innerHTML = ''; },
  };
}

/* =====================================================================
   3. LEAK — the cash pipeline. Visits flow in, missed invoices fall out
   ===================================================================== */
function Leak() {
  const scene = makeWorld();
  const cam = new THREE.PerspectiveCamera(34, 1, 0.5, 900);
  const orbit = new Orbit(cam); orbit.r = 135; orbit.ph = 1.05; orbit.th = -0.25; orbit.t.set(-12, 4, 0);
  const STAGES = ['Visit done', 'Report written', 'Parts listed', 'Invoice sent', 'Paid'];
  const X = STAGES.map((_, i) => -44 + i * 22);
  const lanes = { L: -7, P: 7 };
  // the pipe, white porcelain
  for (const z of Object.values(lanes)) {
    const pipe = new THREE.Mesh(new THREE.BoxGeometry(96, 0.6, 9), mat(COL.snow, { roughness: 1 }));
    pipe.position.set(0, 3, z); pipe.receiveShadow = true; pipe.castShadow = true; scene.add(pipe);
    for (const s of [-1, 1]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(96, 1.4, 0.3), mat(COL.white));
      wall.position.set(0, 4, z + s * 4.5); wall.castShadow = true; scene.add(wall);
    }
  }
  X.forEach((x, i) => {
    const g = new THREE.Mesh(new THREE.TorusGeometry(6.5, 0.35, 10, 48, Math.PI), mat(i === 4 ? COL.glacier : COL.white, { roughness: 0.5 }));
    g.position.set(x, 3.3, 0); g.rotation.y = Math.PI / 2; g.scale.set(1, 1.2, 2.6); g.castShadow = true; scene.add(g);
  });
  // holes where invoices escape: between report and invoice
  const holes = [];
  for (const z of Object.values(lanes)) {
    const h = new THREE.Mesh(new THREE.CircleGeometry(2.6, 32), new THREE.MeshBasicMaterial({ color: COL.alert }));
    h.rotation.x = -Math.PI / 2; h.position.set(X[2] + 11, 3.32, z); scene.add(h); holes.push(h);
  }
  // the pool of lost money
  const pool = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 0.4, 64), mat(COL.alert, { roughness: 0.3, transparent: true, opacity: 0.9 }));
  pool.position.set(X[2] + 11, 0.2, 0); pool.scale.y = 0.01; scene.add(pool);
  const poolRim = new THREE.Mesh(new THREE.TorusGeometry(14.2, 0.25, 8, 96), mat(COL.white));
  poolRim.rotation.x = Math.PI / 2; poolRim.position.copy(pool.position).setY(0.25); scene.add(poolRim);

  // particles: one coin per job. Leak rates from docs/key-figures.md:
  // Lyon on paper 8.6% of billable visits never invoiced, Paris with an app 1.6%.
  const RATE = { today: { L: 0.086, P: 0.016 }, coldflow: { L: 0, P: 0 } };
  let mode = 'today';
  const N = 420;
  const coinG = new THREE.CylinderGeometry(0.7, 0.7, 0.22, 18);
  const coins = new THREE.InstancedMesh(coinG, mat(COL.white, { roughness: 0.35 }), N);
  coins.castShadow = true; scene.add(coins);
  const P = [];
  for (let i = 0; i < N; i++) P.push(spawn({}, true));
  function spawn(c, init) {
    c.b = Math.random() < 0.5 ? 'L' : 'P';
    c.x = init ? -50 + Math.random() * 100 : -52 - Math.random() * 4;
    c.z = lanes[c.b] + (Math.random() - 0.5) * 6;
    c.y = 3.6; c.vy = 0; c.fall = false; c.v = 9 + Math.random() * 3;
    c.decided = init && c.x > X[2] + 11;
    c.spin = Math.random() * 6;
    return c;
  }
  let lost = 0;
  const col = new THREE.Color();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(1, 1, 1);
  const tagL = label('Lyon · paper slips', 'big'), tagP = label('Paris · field app', 'big'), tagPool = label('Never invoiced', 'alert big');
  const stageTags = STAGES.map((s) => label(s));
  const setMode = (m) => {
    mode = m;
    $('#kpi').innerHTML = m === 'today'
      ? `<b class="alert">€185,000 a year</b> of finished work never reaches an invoice. Lyon loses 8.6% of its billable visits, Paris 1.6%. Coins fall three times as often here, so the leak can be seen.`
      : `<b>Every report is priced by the engine</b> the moment the technician speaks: parts, contract and warranty included.`;
    holes.forEach((h) => (h.visible = m === 'today'));
  };
  setMode('today');
  return {
    scene, cam, orbit,
    title: 'Where the money leaks',
    text: 'Each coin is a finished job travelling from the van to the bank. Today, jobs written on paper fall through the gap between the report and the invoice. Switch to coldflow.ai and watch the hole close.',
    legend: [['dot white', 'One job'], ['dot red', 'Finished, never invoiced']],
    actions: [['Today', () => setMode('today')], ['With coldflow.ai', () => setMode('coldflow')]],
    tick(dt, t) {
      dt = Math.min(dt, 0.05);
      for (let i = 0; i < N; i++) {
        const c = P[i];
        if (!c.fall) {
          c.x += c.v * dt;
          if (!c.decided && c.x > X[2] + 11) {
            c.decided = true;
            if (Math.random() < RATE[mode][c.b] * 3) c.fall = true; // x3 so a leak is visible on screen; ratio between branches kept
          }
          if (c.x > 50) spawn(c);
        } else {
          c.vy -= 30 * dt; c.y += c.vy * dt;
          c.x += (X[2] + 11 - c.x) * dt * 2; c.z += (0 - c.z) * dt * 1.2;
          if (c.y < 0.4) { lost++; spawn(c); }
        }
        c.spin += dt * (c.fall ? 9 : 2);
        e.set(Math.PI / 2, 0, c.spin); q.setFromEuler(e);
        m4.compose(new THREE.Vector3(c.x, c.y, c.z), q, sc); coins.setMatrixAt(i, m4);
        coins.setColorAt(i, col.setHex(c.fall ? COL.alert : c.x > X[3] ? 0xd7e6f3 : COL.white));
      }
      coins.instanceMatrix.needsUpdate = true; coins.instanceColor.needsUpdate = true;
      const target = mode === 'today' ? Math.min(1, 0.15 + lost / 300) : Math.max(0.01, pool.scale.y - dt * 0.15);
      pool.scale.y += (target - pool.scale.y) * dt * 2; pool.position.y = 0.2 * pool.scale.y;
      if (mode !== 'today') lost = Math.max(0, lost - dt * 80);
      holes.forEach((h) => (h.scale.setScalar(1 + Math.sin(t * 4) * 0.06)));
      place(tagL, new THREE.Vector3(-56, 5, lanes.L), cam); place(tagP, new THREE.Vector3(-56, 5, lanes.P), cam);
      place(tagPool, new THREE.Vector3(X[2] + 11, 1.5, 15), cam);
      tagPool.style.opacity = mode === 'today' ? '' : '0';
      stageTags.forEach((el, i) => place(el, new THREE.Vector3(X[i], 12.5, 0), cam));
    },
    dispose() { [tagL, tagP, tagPool, ...stageTags].forEach((x) => x.remove()); $('#kpi').innerHTML = ''; },
  };
}

/* =====================================================================
   4. TWIN — one customer, opened like a doll's house
   ===================================================================== */
function Twin() {
  const scene = makeWorld();
  const cam = new THREE.PerspectiveCamera(34, 1, 0.5, 900);
  const orbit = new Orbit(cam); orbit.r = 165; orbit.ph = 1.32; orbit.th = 0.32; orbit.t.set(-14, 26, 0); orbit.auto = 0;
  const H = D.hotel;
  const FLOORS = [['roof', 'Roof'], ['dining room', 'Dining room'], ['counter', 'Counter'], ['kitchen', 'Kitchen'], ['back of shop', 'Back of shop'], ['cellar', 'Cellar'], ['basement', 'Basement']];
  const used = FLOORS.filter(([k]) => H.machines.some((m) => m.loc === k));
  const FH = 8.5, Dp = 16;
  const W = Math.max(34, Math.max(...used.map(([k]) => H.machines.filter((m) => m.loc === k).length)) * 7.5 + 8);
  const objs = [], tags = [];
  used.forEach(([k, name], i) => {
    const y = (used.length - 1 - i) * FH;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(W, 0.5, Dp), mat(COL.white, { roughness: 1 }));
    slab.position.set(0, y, 0); slab.receiveShadow = true; slab.castShadow = true; scene.add(slab);
    const back = new THREE.Mesh(new THREE.BoxGeometry(W, FH, 0.4), mat(COL.snow, { roughness: 1 }));
    back.position.set(0, y + FH / 2, -Dp / 2); back.receiveShadow = true; scene.add(back);
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.4, FH, Dp), mat(COL.snow, { roughness: 1 }));
    side.position.set(-W / 2, y + FH / 2, 0); side.receiveShadow = true; scene.add(side);
    const t = label(name); tags.push([t, new THREE.Vector3(W / 2 + 2, y + 1.5, Dp / 2)]);
    const ms = H.machines.filter((m) => m.loc === k);
    ms.forEach((m, j) => {
      const age = 2026 - m.year;
      const w = m.type.includes('room') ? 6 : 3.4, h = m.type.includes('room') ? 4.6 : m.type.includes('Condensing') ? 2.2 : 3;
      const warn = m.br12 >= 3 && age >= 10;
      const shade = new THREE.Color(COL.white).lerp(new THREE.Color(0x9fb3bd), Math.min(1, age / 20));
      const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, 3.4), mat(warn ? COL.glacier : shade, { roughness: 0.45 }));
      box.position.set(-W / 2 + 6 + j * 7.5, y + 0.25 + h / 2, 0); box.castShadow = true; box.receiveShadow = true;
      box.userData = m; scene.add(box);
      // one thin ink ring per breakdown this year
      for (let r = 0; r < m.br12; r++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(Math.max(w, 3.4) * 0.72, 0.09, 6, 48), mat(COL.ink));
        ring.rotation.x = Math.PI / 2; ring.position.set(box.position.x, y + 0.7 + r * 0.7, 0); scene.add(ring);
      }
      objs.push({ box, m, warn, y0: box.position.y });
      if (warn) { const tg = label('Suggest a replacement', 'accent'); tags.push([tg, box.position.clone().add(new THREE.Vector3(0, h / 2 + 1.6, 0))]); }
    });
  });
  // ghosts: visits that never said which machine, floating outside the house
  const ghosts = H.ghosts.map((g, i) => {
    const a = (i / H.ghosts.length) * Math.PI * 2;
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(1.1), mat(COL.frost, { transparent: true, opacity: 0.85, roughness: 0.2 }));
    s.position.set(Math.cos(a) * (W / 2 + 10), 6 + (i % 5) * 9, Math.sin(a) * 16 + 10); s.userData = { ghost: g }; scene.add(s);
    return { s, a, i };
  });
  tags.push([label(`${H.ghosts.length} visits never said which machine`, 'big'), new THREE.Vector3(W / 2 + 4, used.length * FH + 6, 10)]);
  let hover = null;
  return {
    scene, cam, orbit,
    title: 'One customer, opened up',
    text: `${H.name}, ${H.city}. Every machine sits on its real floor, greyer as it ages, one black ring per breakdown this year. The 2008 ice machine broke down three times: coldflow.ai suggests a replacement. The floating crystals are ${H.ghosts.length} of its ${H.total} visits that a paper slip never tied to a machine.`,
    legend: [['pill white', 'Recent machine'], ['pill grey', 'Old machine'], ['ring ink', 'One breakdown this year'], ['dot blue', 'Worth replacing'], ['dot frost', 'Visit with no machine']],
    actions: [['Front', () => orbit.fly(new THREE.Vector3(-14, 26, 0), 165, 0.32, 1.32)], ['Turn around', () => (orbit.auto = orbit.auto ? 0 : 0.12)], ['Scan its QR code', () => { ghosts.forEach((g) => (g.snap = true)); }]],
    tick(dt, t) {
      for (const o of objs) o.box.position.y = o.y0 + (o.warn && !reduced ? Math.abs(Math.sin(t * 2)) * 0.5 : 0);
      const target = objs.find((o) => o.warn) || objs[0];
      for (const g of ghosts) {
        if (g.snap) { g.s.position.lerp(target.box.position, Math.min(1, dt * (1.2 + g.i * 0.1))); g.s.scale.multiplyScalar(1 - dt * 0.8); }
        else if (!reduced) { g.s.rotation.y += dt; g.s.position.y += Math.sin(t * 1.4 + g.i) * dt * 0.6; }
      }
      tags.forEach(([el, v]) => place(el, v, cam));
      ray.setFromCamera(pointer, cam);
      const hit = ray.intersectObjects([...objs.map((o) => o.box), ...ghosts.map((g) => g.s)])[0];
      const u = hit?.object.userData;
      if (u !== hover) {
        hover = u; canvas.style.cursor = u ? 'pointer' : '';
        if (!u) card(null);
        else if (u.ghost) card(`<small>${new Date(u.ghost.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</small><h3>Which machine?</h3><p class="fr">« ${u.ghost.sym || 'contrôle d’étanchéité'} »</p><p class="muted">Written on a paper slip, never linked to a machine.</p>`);
        else card(`<small>Installed ${u.year} · ${u.brand}</small><h3>${u.type}</h3><p>${u.br12 ? `${u.br12} breakdown${u.br12 > 1 ? 's' : ''} in the last 12 months` : 'No breakdown this year'}</p>${u.br12 >= 3 && 2026 - u.year >= 10 ? `<p class="accent">${2026 - u.year} years old, ${u.br12} breakdowns in a year: offer a replacement.</p>` : ''}`);
      }
    },
    dispose() { tags.forEach(([el]) => el.remove()); },
  };
}

/* =====================================================================
   5. SNOWFLAKE — the logo as the company's nervous system
   ===================================================================== */
function Flake() {
  const scene = makeWorld(COL.white);
  const cam = new THREE.PerspectiveCamera(36, 1, 0.5, 900);
  const orbit = new Orbit(cam); orbit.r = 120; orbit.ph = 0.55; orbit.th = 0; orbit.t.set(-16, 2, 4); orbit.auto = 0.03;
  const ARMS = [
    ['Technicians report', 'Self Les Glycines Nord 46: compressor fitted, €804.11 owed, not €86'],
    ['Customers call', '« La machine à glaçons fait de l’eau » · breakdown logged, slot given'],
    ['Parts arrive', 'Pump POMPE-FRI-128 for Grand Hôtel des Voyageurs Sud 49'],
    ['Invoices', 'Draft of €176.03 excl. VAT, waiting for approval'],
    ['Quotes', 'Replacement of an ice machine from 2008, drafted'],
    ['Contracts', 'Le Saigon Bis 8: return labour covered by Essentiel, €55.78'],
  ];
  const R = 40, arms = [], tags = [];
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(5, 2), mat(COL.white, { roughness: 0.25, flatShading: true }));
  core.position.y = 3; core.castShadow = true; scene.add(core);
  ARMS.forEach(([name], i) => {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(R - 8, 1.2, 1.6), mat(COL.white, { roughness: 0.5 }));
    shaft.position.copy(dir.clone().multiplyScalar(R / 2 + 4)).setY(1.2); shaft.rotation.y = -a; shaft.castShadow = true; scene.add(shaft);
    // the arrowhead chevron of the logo, pointing to the centre
    for (const s of [-1, 1]) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(9, 1.2, 1.6), mat(COL.white, { roughness: 0.5 }));
      const tip = dir.clone().multiplyScalar(R * 0.42);
      c.position.copy(tip).add(dir.clone().multiplyScalar(3.2)).add(new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(s * 3.3)).setY(1.2);
      c.rotation.y = -a + s * 0.7; c.castShadow = true; scene.add(c);
    }
    const t = label(name, 'big'); tags.push([t, dir.clone().multiplyScalar(R + 6).setY(2)]);
    arms.push({ dir, a });
  });
  // pulses travelling inward
  const pulses = [];
  const pg = new THREE.SphereGeometry(0.9, 16, 12);
  for (let i = 0; i < 30; i++) {
    const m = new THREE.Mesh(pg, mat(COL.glacier, { emissive: COL.glacier, emissiveIntensity: 0.6 }));
    scene.add(m); pulses.push({ m, arm: i % 6, u: Math.random() });
  }
  const feed = $('#feed'); feed.hidden = false; feed.innerHTML = '';
  let next = 0, k = 0, shown = 1;
  const monday = ['<b>Monday message for Marion</b>', '€185,000 a year of finished work never gets billed.', '17 visits wait for a part already in the warehouse, 6 of them urgent.', '80 contracts, €106k a year, expire within 90 days.', '€804k incl. VAT overdue with no recorded reminder.'];
  return {
    scene, cam, orbit,
    title: 'Six arrows, one memory',
    text: 'The logo, made literal. Everything that happens in the field travels along one arm to the same centre. Nothing is sent alone: every draft waits for a person to approve it.',
    legend: [['dot blue', 'An event reaching the shared memory'], ['', 'Sample events from the reference cases']],
    actions: [['Top view', () => orbit.fly(new THREE.Vector3(0, 2, 0), 115, 0, 0.12)], ['Side view', () => orbit.fly(new THREE.Vector3(0, 2, 0), 110, 0.4, 1.15)]],
    tick(dt, t) {
      core.rotation.y += dt * 0.2; core.scale.setScalar(1 + (reduced ? 0 : Math.sin(t * 3) * 0.03));
      for (const p of pulses) {
        p.u += dt * 0.22;
        if (p.u > 1) {
          p.u = 0; p.arm = Math.floor(Math.random() * 6);
          if (t > next) {
            next = t + 1.6;
            const [n, msg] = ARMS[p.arm];
            const li = document.createElement('li'); li.innerHTML = `<small>${n}</small>${msg}`;
            feed.prepend(li); while (feed.children.length > 5) feed.lastChild.remove();
          }
        }
        const { dir } = arms[p.arm];
        p.m.position.copy(dir).multiplyScalar(R * (1 - p.u) + 5).setY(2.2 + Math.sin(p.u * Math.PI) * 3);
        p.m.scale.setScalar(0.6 + (1 - p.u) * 0.6);
      }
      if (t > k) { k = t + 2.5; shown = shown >= monday.length ? 2 : shown + 1; $('#kpi').innerHTML = monday.slice(0, shown).join('<br>'); }
      tags.forEach(([el, v]) => place(el, v, cam));
    },
    dispose() { tags.forEach(([el]) => el.remove()); feed.hidden = true; $('#kpi').innerHTML = ''; },
  };
}

/* ---------- shell: tabs, legend, resize, loop ---------- */
const SCENES = [['Atlas', Atlas], ['Week', Week], ['Leak', Leak], ['Customer', Twin], ['Snowflake', Flake]];
let cur = null;
function open(i) {
  cur?.dispose?.(); card(null);
  cur = SCENES[i][1]();
  document.querySelectorAll('#tabs button').forEach((b, j) => b.setAttribute('aria-current', j === i ? 'page' : 'false'));
  $('#title').textContent = cur.title; $('#text').textContent = cur.text;
  $('#legend').innerHTML = cur.legend.map(([c, t]) => `<li><i class="${c}"></i>${t}</li>`).join('');
  const act = $('#actions'); act.innerHTML = '';
  cur.actions.forEach(([t, f], j) => {
    const b = document.createElement('button'); b.textContent = t; if (j === 0) b.className = 'on';
    b.onclick = () => { act.querySelectorAll('button').forEach((x) => (x.className = '')); b.className = 'on'; f(); };
    act.appendChild(b);
  });
  resize(); location.hash = SCENES[i][0].toLowerCase();
}
$('#tabs').innerHTML = SCENES.map(([n], i) => `<button data-i="${i}">${n}</button>`).join('');
$('#tabs').onclick = (e) => { const i = e.target.dataset?.i; if (i != null) open(+i); };
addEventListener('keydown', (e) => { if (e.key >= '1' && e.key <= '5') open(+e.key - 1); });
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  if (cur) { cur.cam.aspect = innerWidth / innerHeight; cur.cam.fov = innerWidth < innerHeight ? 55 : 36; cur.cam.updateProjectionMatrix(); }
}
addEventListener('resize', resize);
const start = SCENES.findIndex(([n]) => '#' + n.toLowerCase() === location.hash);
open(start < 0 ? 0 : start);
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1), t = clock.elapsedTime;
  cur.orbit.update(dt); cur.tick(dt, t);
  renderer.render(cur.scene, cur.cam);
});
document.body.classList.add('ready');
