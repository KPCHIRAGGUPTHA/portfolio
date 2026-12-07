// =====================================================
// 3D village (Three.js). An original low-poly island with
// six buildings. The scroll controller in script.js tells
// us which two stops we're between and how far along (e).
// If WebGL isn't available, script.js keeps the 2D map.
// =====================================================
import * as THREE from "three";

const canvas = document.getElementById("scene3d");

// Where the Chirii bot parks at each stop, and the roads it rides between stops (2D map coords).
const STOP_POINT = {
  home: [800, 1045], map: [800, 985], camp: [410, 525], lab: [1190, 500],
  arena: [1170, 925], tent: [440, 915], townhall: [800, 810], castle: [800, 345],
};
const LEGS = {
  "home>map": [[800, 1045], [800, 985]],
  "map>camp": [[800, 985], [600, 965], [270, 880], [255, 700], [290, 560], [410, 525]],
  "camp>lab": [[410, 525], [560, 500], [640, 420], [800, 400], [960, 420], [1060, 480], [1190, 500]],
  "lab>arena": [[1190, 500], [1320, 560], [1365, 720], [1360, 880], [1170, 925]],
  "arena>tent": [[1170, 925], [980, 965], [800, 975], [620, 965], [440, 915]],
  "tent>townhall": [[440, 915], [560, 860], [700, 820], [800, 810]],
  "townhall>castle": [[800, 810], [940, 820], [1080, 700], [1090, 520], [980, 410], [800, 345]],
};
// smooth sample of a leg (Catmull-Rom), in 2D map coords
function sampleLeg(pts, step = 12) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(i + 2, pts.length - 1)];
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const n = Math.max(2, Math.ceil(len / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
const ROAD_SAMPLES = Object.values(LEGS).flatMap((l) => sampleLeg(l));
// decorations (2D map coords), also used to keep trees out of their way
const DECOR = {
  towers: [[620, 295], [985, 295]],
  cannons: [[650, 665, -2.4], [950, 665, -0.7]],
  windmill: [1390, 300],
  farm: [1255, 215],
  dock: [800, 1050],
  boat: [905, 1105],
  crates: [[560, 625], [1060, 610], [250, 470], [1300, 480], [1050, 860]],
  hay: [[195, 630], [200, 690], [235, 655]],
  targets: [[585, 330], [600, 380]],
  stall: [690, 1012],
};
const DECOR_POINTS = [
  ...DECOR.towers, ...DECOR.cannons, DECOR.windmill, DECOR.farm, [1290, 215], [1220, 215],
  ...DECOR.crates, ...DECOR.hay, ...DECOR.targets, DECOR.stall,
];
const mobileQuery = window.matchMedia("(max-width: 820px)");

function supportsWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch (e) {
    return false;
  }
}

if (canvas && supportsWebGL() && window.VillageCam) init();

function init() {
  // ---------- renderer / scene ----------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = skyTexture();
  scene.fog = new THREE.Fog(0xcfe6f2, 260, 620);

  const camera = new THREE.PerspectiveCamera(42, 1, 1, 2000);

  // ---------- lights: warm late-afternoon sun ----------
  scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x5d7f2f, 1.1));
  const sun = new THREE.DirectionalLight(0xffe2b8, 2.6);
  sun.position.set(-70, 110, 60);
  sun.castShadow = true;
  sun.shadow.camera.left = -110;
  sun.shadow.camera.right = 110;
  sun.shadow.camera.top = 90;
  sun.shadow.camera.bottom = -90;
  sun.shadow.camera.far = 400;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.4;
  scene.add(sun);

  // ---------- helpers ----------
  const W = (x, y) => new THREE.Vector3((x - 800) / 10, 0, (y - 550) / 10);
  const mats = {};
  const mat = (color, opts = {}) => {
    const key = color + JSON.stringify(opts);
    if (!mats[key]) mats[key] = new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...opts });
    return mats[key];
  };
  function mesh(geo, material, x = 0, y = 0, z = 0, parent) {
    const m = new THREE.Mesh(geo, typeof material === "number" || typeof material === "string" ? mat(material) : material);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    if (parent) parent.add(m);
    return m;
  }
  const box = (w, h, d, c, x, y, z, p) => mesh(new THREE.BoxGeometry(w, h, d), c, x, y + h / 2, z, p);
  const cyl = (rt, rb, h, c, x, y, z, p, seg = 12) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), c, x, y + h / 2, z, p);

  const animated = []; // functions called every frame with time

  // ---------- island ----------
  const outline = (s) => {
    // same outline as the 2D map, in world units
    const P = (x, y) => [(x - 800) / 10 * s, -((y - 550) / 10) * s];
    const sh = new THREE.Shape();
    sh.moveTo(...P(150, 230));
    sh.bezierCurveTo(...P(260, 70), ...P(600, 60), ...P(820, 80));
    sh.bezierCurveTo(...P(1080, 60), ...P(1400, 90), ...P(1500, 260));
    sh.bezierCurveTo(...P(1600, 450), ...P(1570, 700), ...P(1510, 870));
    sh.bezierCurveTo(...P(1430, 1060), ...P(1100, 1060), ...P(820, 1050));
    sh.bezierCurveTo(...P(520, 1060), ...P(220, 1050), ...P(120, 880));
    sh.bezierCurveTo(...P(40, 720), ...P(40, 400), ...P(150, 230));
    return sh;
  };

  const sandGeo = new THREE.ExtrudeGeometry(outline(1.0), { depth: 6, bevelEnabled: true, bevelThickness: 3, bevelSize: 4, bevelSegments: 3, curveSegments: 40 });
  sandGeo.rotateX(-Math.PI / 2);
  const sand = mesh(sandGeo, 0xf0d390, 0, -9.6, 0, scene);
  sand.castShadow = false;

  const grassTex = groundTexture();
  grassTex.repeat.set(1 / 160, 1 / 110);
  grassTex.offset.set(0.5, 0.5);
  const grassGeo = new THREE.ExtrudeGeometry(outline(0.93), { depth: 1.5, bevelEnabled: true, bevelThickness: 0.6, bevelSize: 0.8, bevelSegments: 2, curveSegments: 40 });
  grassGeo.rotateX(-Math.PI / 2);
  const grass = mesh(grassGeo, [new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95 }), mat(0x4f9a2c)], 0, -2.0, 0, scene);
  grass.castShadow = false;

  // ---------- water ----------
  const waterGeo = new THREE.PlaneGeometry(900, 900, 110, 110);
  waterGeo.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(waterGeo, new THREE.MeshStandardMaterial({ color: 0x2f9fd4, roughness: 0.35, metalness: 0.1, flatShading: true }));
  water.position.y = -2.2;
  water.receiveShadow = true;
  scene.add(water);
  const wpos = waterGeo.attributes.position;
  const wBase = Float32Array.from(wpos.array);
  animated.push((t) => {
    for (let i = 0; i < wpos.count; i++) {
      const x = wBase[i * 3], z = wBase[i * 3 + 2];
      wpos.array[i * 3 + 1] = Math.sin(x * 0.08 + t * 1.1) * 0.45 + Math.cos(z * 0.07 + t * 0.9) * 0.45;
    }
    wpos.needsUpdate = true;
  });

  // ---------- nature ----------
  function tree(x, y, s) {
    const g = new THREE.Group();
    const p = W(x, y);
    g.position.copy(p);
    g.scale.setScalar(s * 1.15);
    cyl(0.5, 0.7, 3, 0x7c4a1e, 0, 0, 0, g, 6);
    const greens = [0x2f7d1f, 0x3f9b2a, 0x4caf33];
    mesh(new THREE.IcosahedronGeometry(2.6, 0), greens[0], -0.9, 4, 0.4, g);
    mesh(new THREE.IcosahedronGeometry(2.4, 0), greens[1], 1, 4.4, -0.4, g);
    mesh(new THREE.IcosahedronGeometry(2.1, 0), greens[2], 0, 6.2, 0, g);
    scene.add(g);
    const phase = x * 0.13 + y * 0.07;
    animated.push((t) => { g.rotation.z = Math.sin(t * 1.3 + phase) * 0.025; });
  }
  function rock(x, y, s) {
    const p = W(x, y);
    const r = mesh(new THREE.DodecahedronGeometry(1.6 * s, 0), 0xa8a29e, p.x, 0.6 * s, p.z, scene);
    r.scale.y = 0.6;
    r.rotation.y = x;
  }
  function bush(x, y) {
    const p = W(x, y);
    mesh(new THREE.IcosahedronGeometry(1.3, 0), 0x3f9b2a, p.x - 0.8, 0.9, p.z, scene);
    mesh(new THREE.IcosahedronGeometry(1.5, 0), 0x4caf33, p.x + 0.8, 1.1, p.z, scene);
  }
  const clear = (x, y) =>
    ROAD_SAMPLES.every(([rx, ry]) => Math.hypot(rx - x, ry - y) > 55) &&
    DECOR_POINTS.every(([dx, dy]) => Math.hypot(dx - x, dy - y) > 75);
  TREES.filter(([x, y]) => clear(x, y)).forEach(([x, y, s]) => tree(x, y, s));
  // extra forest along the island edge for a fuller look
  for (let i = 0; i < 70; i++) {
    const a = (i / 70) * Math.PI * 2;
    const x = 800 + Math.cos(a) * (610 + ((i * 53) % 40)), y = 560 + Math.sin(a) * (390 + ((i * 31) % 30));
    if (clear(x, y)) tree(x, y, 0.75 + ((i * 17) % 10) / 25);
  }
  ROCKS.forEach(([x, y, s]) => rock(x, y, s));
  BUSHES.forEach(([x, y]) => bush(x, y));

  // ---------- flag helper (waving) ----------
  function flag(parent, x, y, z, color, h = 7) {
    cyl(0.18, 0.18, h, 0x5c3310, x, y, z, parent, 6);
    const geo = new THREE.PlaneGeometry(3.4, 2, 8, 1);
    geo.translate(1.7, 0, 0);
    const f = mesh(geo, new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.7 }), x + 0.15, y + h - 1.1, z, parent);
    const base = Float32Array.from(geo.attributes.position.array);
    const ph = Math.random() * 6;
    animated.push((t) => {
      const a = geo.attributes.position;
      for (let i = 0; i < a.count; i++) {
        const fx = base[i * 3];
        a.array[i * 3 + 2] = Math.sin(fx * 1.6 - t * 5 + ph) * 0.25 * (fx / 3.4);
      }
      a.needsUpdate = true;
    });
    return f;
  }

  // ---------- buildings ----------
  const groups = {};
  const B = BUILDINGS;

  // Town Hall
  {
    const g = new THREE.Group();
    box(22, 2.6, 16, 0xa8a29e, 0, 0, 0, g);
    box(18, 8, 12, 0xf6d28d, 0, 2.6, 0, g);
    [-6, 0, 6].forEach((x) => box(0.7, 8, 0.4, 0xa0612b, x, 2.6, 6.05, g));
    box(18.2, 0.7, 0.4, 0xa0612b, 0, 7.2, 6.05, g);
    box(3.6, 4.6, 0.4, 0x5a2e0c, 0, 2.6, 6.15, g);
    [-4, 4].forEach((x) => box(2.2, 2.4, 0.4, 0x3b82f6, x * 1.7, 4.4, 6.15, g));
    const roof = mesh(new THREE.ConeGeometry(14.5, 9, 4), 0xd94a3c, 0, 10.6 + 4.5, 0, g);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1, 1, 0.72);
    mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.5, 16), 0xfbbf24, 0, 14, 5.2, g).rotation.x = Math.PI / 2 - 0.55;
    box(1.6, 4, 1.6, 0x78716c, 5, 14, -2, g);
    flag(g, 0, 19.2, 0, 0xfacc15, 6);
    groups.townhall = g;

    // stone wall ring around it
    const c = W(B.townhall.x, B.townhall.y + 20);
    const n = 46;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      if (Math.abs(a - Math.PI / 2) < 0.2) continue; // gate
      const x = c.x + Math.cos(a) * 23.5, z = c.z + Math.sin(a) * 16.5;
      const seg = box(2.9, 1.8, 1.5, i % 2 ? 0x9ca3af : 0xa8a29e, x, 0, z, scene);
      seg.rotation.y = -Math.atan2(Math.cos(a) * 16.5, -Math.sin(a) * 23.5);
    }
  }

  // Army Camp
  {
    const g = new THREE.Group();
    cyl(13.5, 13.5, 0.35, 0xc9a26a, 0, 0, 0, g, 28).scale.z = 0.62;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r = mesh(new THREE.DodecahedronGeometry(1.25, 0), 0xa8a29e, Math.cos(a) * 13, 0.7, Math.sin(a) * 8.2, g);
      r.rotation.set(a, a * 2, 0);
    }
    const tent = (x, z, c, s = 1) => {
      const t = mesh(new THREE.ConeGeometry(3.6 * s, 6 * s, 4), c, x, 3 * s, z, g);
      t.rotation.y = Math.PI / 4;
    };
    tent(-7, -1.5, 0xe7d3a8);
    tent(7, -1.5, 0xe7d3a8);
    tent(0, -4.5, 0xd94a3c, 1.1);
    // campfire
    [0, 1, 2].forEach((i) => {
      const l = cyl(0.35, 0.35, 3.2, 0x5c3310, 0, 0.3, 1.8, g, 6);
      l.rotation.set(Math.PI / 2, 0, (i * Math.PI) / 3);
    });
    const fire = mesh(new THREE.ConeGeometry(1.1, 2.6, 7), new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf97316, emissiveIntensity: 1.6, flatShading: true }), 0, 1.6, 1.8, g);
    fire.castShadow = false;
    const glow = new THREE.PointLight(0xff8a2a, 30, 22, 1.6);
    glow.position.set(0, 3, 1.8);
    g.add(glow);
    animated.push((t) => {
      const f = 1 + Math.sin(t * 13) * 0.08 + Math.sin(t * 7.3) * 0.06;
      fire.scale.set(f, 1 + (f - 1) * 2, f);
      glow.intensity = 26 + (f - 1) * 120;
    });
    groups.camp = g;
  }

  // Laboratory
  {
    const g = new THREE.Group();
    box(18, 2.6, 14, 0xa8a29e, 0, 0, 0, g);
    box(15, 7, 11, 0x7c5cc4, 0, 2.6, 0, g);
    box(15.2, 0.6, 11.2, 0x5b3fa0, 0, 6, 0, g);
    box(3.2, 3.8, 0.4, 0x2e1a5c, 0, 2.6, 5.55, g);
    const dome = mesh(new THREE.SphereGeometry(6.8, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0xa78bfa, 0, 9.6, 0, g);
    dome.scale.z = 0.85;
    cyl(1, 1, 5, 0x78716c, 4.5, 11, -2, g, 8);
    // flask on top
    const glass = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.55, roughness: 0.1 });
    mesh(new THREE.SphereGeometry(2, 12, 10), glass, -3, 17.4, 1, g);
    cyl(0.6, 0.6, 2.4, glass, -3, 18.6, 1, g, 10);
    mesh(new THREE.SphereGeometry(1.6, 12, 10), new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x22c55e, emissiveIntensity: 0.6 }), -3, 17.1, 1, g);
    // green smoke from chimney
    const puffs = [0, 1, 2, 3].map(() => mesh(new THREE.IcosahedronGeometry(0.9, 0), new THREE.MeshStandardMaterial({ color: 0x86efac, transparent: true, opacity: 0.7, flatShading: true }), 4.5, 16, -2, g));
    animated.push((t) => {
      puffs.forEach((p, i) => {
        const k = (t * 0.35 + i / puffs.length) % 1;
        p.position.y = 16.5 + k * 9;
        p.position.x = 4.5 + Math.sin(k * 6 + i) * 0.8;
        p.scale.setScalar(0.6 + k * 1.4);
        p.material.opacity = 0.75 * (1 - k);
      });
    });
    groups.lab = g;
  }

  // Battle Arena
  {
    const g = new THREE.Group();
    const sandDisk = cyl(16, 16.5, 0.6, 0xd8b47a, 0, 0, 0, g, 32);
    sandDisk.scale.z = 0.62;
    cyl(12.5, 12.5, 0.62, 0xe8c98f, 0, 0, 0, g, 32).scale.z = 0.62;
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      box(0.8, 2.8, 0.8, 0x8b5a2b, Math.cos(a) * 15.6, 0.4, Math.sin(a) * 9.6, g);
    }
    const sword = (rot) => {
      const s = new THREE.Group();
      box(0.7, 8, 0.25, 0xd6dde6, 0, 1.6, 0, s);
      box(2.6, 0.5, 0.6, 0x92400e, 0, 1.4, 0, s);
      box(0.6, 1.6, 0.6, 0x7c3a10, 0, -0.2, 0, s);
      s.position.set(0, 1.3, 0);
      s.rotation.z = rot;
      g.add(s);
    };
    sword(0.6);
    sword(-0.6);
    flag(g, -15, 0, -2, 0xdc2626, 8);
    flag(g, 15, 0, -2, 0x2563eb, 8);
    groups.arena = g;
  }

  // War Tent
  {
    const g = new THREE.Group();
    const tex = stripeTexture();
    const cone = mesh(new THREE.ConeGeometry(11, 14, 16, 1, true), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, side: THREE.DoubleSide }), 0, 7, 0, g);
    cone.rotation.y = 0.2;
    cyl(11, 11, 0.4, 0xb8916a, 0, 0, 0, g, 16);
    const door = mesh(new THREE.ConeGeometry(2.6, 5.2, 3), 0x3b0a0a, 0, 2.6, 9.3, g);
    door.scale.z = 0.25;
    flag(g, 0, 13.6, 0, 0xfacc15, 5);
    const shield = (x, c) => {
      cyl(0.2, 0.2, 3, 0x5c3310, x, 0, 6, g, 6);
      const s = mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.4, 6), c, x, 3.6, 6, g);
      s.rotation.x = Math.PI / 2;
    };
    shield(-12.5, 0x2563eb);
    shield(12.5, 0x16a34a);
    groups.tent = g;
  }

  // Clan Castle
  {
    const g = new THREE.Group();
    box(18, 9, 10, 0xb8b2ab, 0, 0, 0, g);
    for (let i = -3; i <= 3; i++) box(1.8, 1.6, 1.8, 0xb8b2ab, i * 2.5, 9, 4.1, g);
    box(4.4, 6, 0.4, 0x5c3310, 0, 0, 5.1, g);
    const banner = mesh(new THREE.PlaneGeometry(3.6, 4.4), new THREE.MeshStandardMaterial({ map: bannerTexture(), roughness: 0.7 }), 0, 7.6, 5.12, g);
    banner.castShadow = false;
    [-10, 10].forEach((x) => {
      cyl(3.3, 3.5, 14, 0xa8a29e, x, 0, 0, g, 10);
      mesh(new THREE.ConeGeometry(4.2, 5.5, 10), 0x2563eb, x, 14 + 2.75, 0, g);
      box(1.2, 2.2, 0.4, 0x292524, x, 9, 3.3, g);
    });
    groups.castle = g;
  }

  // place buildings
  Object.entries(groups).forEach(([k, g]) => {
    g.position.copy(W(B[k].x, B[k].y));
    g.rotation.y = k === "camp" || k === "arena" ? 0 : 0;
    scene.add(g);
  });

  // ---------- decorations (all original designs) ----------
  const at = (x, y) => W(x, y);
  // wooden watchtowers
  DECOR.towers.forEach(([x, y]) => {
    const g = new THREE.Group();
    [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]].forEach(([dx, dz]) => box(0.7, 9, 0.7, 0x7c4a1e, dx, 0, dz, g));
    box(5.6, 0.6, 5.6, 0x8b5a2b, 0, 9, 0, g);
    box(4.4, 2.6, 4.4, 0xc08a4a, 0, 9.6, 0, g);
    const r = mesh(new THREE.ConeGeometry(4.2, 3.4, 4), 0x2f7d1f, 0, 13.9, 0, g);
    r.rotation.y = Math.PI / 4;
    flag(g, 0, 15.4, 0, 0xdc2626, 3);
    g.position.copy(at(x, y));
    scene.add(g);
  });
  // cannons
  DECOR.cannons.forEach(([x, y, rot]) => {
    const g = new THREE.Group();
    cyl(2.8, 3.2, 1.4, 0x8b5a2b, 0, 0, 0, g, 10);
    box(2.6, 1.4, 3, 0x5c3310, 0, 1.4, 0, g);
    const barrel = cyl(0.8, 1.05, 4.6, 0x27272a, 0, 0, 0, g, 12);
    barrel.rotation.x = Math.PI / 2 - 0.35;
    barrel.position.set(0, 3.1, 1.4);
    g.position.copy(at(x, y));
    g.rotation.y = rot;
    scene.add(g);
  });
  // windmill with turning sails
  {
    const [x, y] = DECOR.windmill;
    const g = new THREE.Group();
    cyl(2.6, 3.6, 11, 0xf3efe6, 0, 0, 0, g, 10);
    const roof = mesh(new THREE.ConeGeometry(3.4, 3.6, 10), 0xb45309, 0, 12.8, 0, g);
    box(1.6, 2.6, 0.3, 0x5c3310, 0, 0, 3.4, g);
    const sails = new THREE.Group();
    sails.position.set(0, 10.4, 3.2);
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group();
      box(0.35, 7, 0.25, 0x7c4a1e, 0, 0, 0, arm);
      box(1.8, 5.2, 0.12, 0xfff7e6, 1.0, 1.6, 0, arm);
      arm.rotation.z = (i * Math.PI) / 2;
      sails.add(arm);
    }
    g.add(sails);
    animated.push((t) => (sails.rotation.z = t * 0.9));
    g.position.copy(at(x, y));
    g.rotation.y = -0.5;
    scene.add(g);
  }
  // small farm
  {
    const [x, y] = DECOR.farm;
    const g = new THREE.Group();
    box(15, 0.3, 7, 0x8a5a2c, 0, 0, 0, g);
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 3; j++) {
        mesh(new THREE.ConeGeometry(0.55, 1.6, 5), i % 2 ? 0xfacc15 : 0x65a30d, -6 + i * 2.4, 1.1, -2 + j * 2, g);
      }
    }
    for (let i = 0; i <= 8; i++) box(0.3, 1.4, 0.3, 0x7c4a1e, -7.5 + i * 1.875, 0, 3.8, g);
    box(15.2, 0.25, 0.2, 0x7c4a1e, 0, 1.0, 3.8, g);
    g.position.copy(at(x, y));
    scene.add(g);
  }
  // dock and a sailing boat
  {
    const [x, y] = DECOR.dock;
    const g = new THREE.Group();
    box(4.6, 0.5, 12, 0xa0612b, 0, -0.3, 4, g);
    for (let i = 0; i < 6; i++) box(4.6, 0.08, 0.15, 0x6b3a12, 0, 0.2, -1.5 + i * 2.2, g);
    [-2.4, 2.4].forEach((dx) => [0, 5, 10].forEach((dz) => cyl(0.3, 0.3, 3.5, 0x5c3310, dx, -3, dz, g, 6)));
    g.position.copy(at(x, y));
    scene.add(g);

    const boat = new THREE.Group();
    const hull = mesh(new THREE.CylinderGeometry(2.2, 1.4, 7, 8, 1, false, 0, Math.PI), 0x8b5a2b, 0, 0.6, 0, boat);
    hull.rotation.set(Math.PI / 2, 0, Math.PI);
    cyl(0.18, 0.18, 7, 0x5c3310, 0, 0.5, 0, boat, 6);
    const sail = mesh(new THREE.PlaneGeometry(3.4, 4.2), new THREE.MeshStandardMaterial({ color: 0xfff7e6, side: THREE.DoubleSide }), 0, 4.6, 0.2, boat);
    sail.rotation.y = Math.PI / 2;
    const bp = at(...DECOR.boat);
    boat.position.set(bp.x, -1.8, bp.z);
    boat.rotation.y = 0.6;
    scene.add(boat);
    animated.push((t) => {
      boat.position.y = -1.8 + Math.sin(t * 1.4) * 0.3;
      boat.rotation.z = Math.sin(t * 1.1) * 0.06;
    });
  }
  // crates and barrels
  DECOR.crates.forEach(([x, y], i) => {
    const g = new THREE.Group();
    box(1.8, 1.8, 1.8, 0xb7793a, 0, 0, 0, g).rotation.y = 0.3;
    box(1.5, 1.5, 1.5, 0xa0612b, 1.6, 0, 0.9, g).rotation.y = -0.2;
    cyl(0.8, 0.8, 2, 0x8b5a2b, -1.4, 0, 1.2, g, 10);
    cyl(0.82, 0.82, 0.2, 0x57534e, -1.4, 0.4, 1.2, g, 10);
    cyl(0.82, 0.82, 0.2, 0x57534e, -1.4, 1.5, 1.2, g, 10);
    g.position.copy(at(x, y));
    g.rotation.y = i;
    scene.add(g);
  });
  // haystacks
  DECOR.hay.forEach(([x, y]) => {
    const p = at(x, y);
    cyl(1.8, 2, 2.2, 0xe8c547, p.x, 0, p.z, scene, 10);
    mesh(new THREE.ConeGeometry(2.05, 1.8, 10), 0xd4ad2f, p.x, 3.1, p.z, scene);
  });
  // archery targets by the Army Camp
  DECOR.targets.forEach(([x, y]) => {
    const g = new THREE.Group();
    box(0.3, 3, 0.3, 0x7c4a1e, -0.8, 0, 0, g);
    box(0.3, 3, 0.3, 0x7c4a1e, 0.8, 0, 0, g);
    [[1.4, 0xf8fafc], [1.0, 0xdc2626], [0.6, 0xf8fafc], [0.25, 0xdc2626]].forEach(([r, c], k) => {
      const d = cyl(r, r, 0.15, c, 0, 0, 0.1 + k * 0.03, g, 16);
      d.rotation.x = Math.PI / 2;
      d.position.y = 2.6;
    });
    g.position.copy(at(x, y));
    g.rotation.y = -0.6;
    scene.add(g);
  });
  // market stall near the dock
  {
    const g = new THREE.Group();
    box(5, 1.6, 2.4, 0x8b5a2b, 0, 0, 0, g);
    [[-2.3, -1], [2.3, -1], [-2.3, 1], [2.3, 1]].forEach(([dx, dz]) => box(0.25, 4, 0.25, 0x5c3310, dx, 0, dz, g));
    const aw = mesh(new THREE.BoxGeometry(5.6, 0.2, 3), new THREE.MeshStandardMaterial({ map: stripeTexture(), roughness: 0.8 }), 0, 4.1, 0.2, g);
    aw.rotation.x = 0.25;
    [[-1.4, 0xf97316], [0, 0x84cc16], [1.4, 0xef4444]].forEach(([dx, c]) => mesh(new THREE.SphereGeometry(0.45, 8, 6), c, dx, 1.9, 0, g));
    g.position.copy(at(...DECOR.stall));
    scene.add(g);
  }
  // lamp posts along the roads
  Object.values(LEGS).forEach((leg) => {
    const pts = sampleLeg(leg, 6);
    for (let i = 20; i < pts.length - 10; i += 32) {
      const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
      const len = Math.hypot(x2 - x1, y2 - y1) || 1;
      const nx = -(y2 - y1) / len, ny = (x2 - x1) / len;
      const p = at(x1 + nx * 30, y1 + ny * 30);
      cyl(0.18, 0.25, 4.2, 0x3f3f46, p.x, 0, p.z, scene, 6);
      const lamp = mesh(new THREE.BoxGeometry(0.8, 0.9, 0.8), new THREE.MeshStandardMaterial({ color: 0xffe7a3, emissive: 0xffc861, emissiveIntensity: 1.2 }), p.x, 4.6, p.z, scene);
      lamp.castShadow = false;
    }
  });

  // ---------- the Chirii bot in its mine cart (original character) ----------
  const bot = new THREE.Group();
  {
    const smooth = (c, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, ...extra });
    // cart
    box(4.4, 2.4, 6.2, 0x8b5a2b, 0, 1.0, 0, bot);
    box(3.6, 0.3, 5.4, 0x4a2a0c, 0, 3.15, 0, bot);
    [-2.3, 0, 2.3].forEach((z) => box(4.6, 0.45, 0.35, 0x57534e, 0, 2.6, z, bot));
    [[-1.3, 0x6b3a12], [1.3, 0x6b3a12]].forEach(([x, c]) => box(0.15, 2.3, 6.25, c, x, 1.05, 0, bot));
    const wheels = [];
    [[-2.4, -1.9], [2.4, -1.9], [-2.4, 1.9], [2.4, 1.9]].forEach(([x, z]) => {
      const w = mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.55, 14), 0x3f3f46, x, 1.05, z, bot);
      w.rotation.z = Math.PI / 2;
      const hub = mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.65, 8), 0xa1a1aa, x, 1.05, z, bot);
      hub.rotation.z = Math.PI / 2;
      wheels.push(w);
    });
    // robot
    const body = mesh(new THREE.CylinderGeometry(1.25, 1.45, 2, 16), smooth(0x14b8a6), 0, 3.2, -0.6, bot);
    const head = mesh(new THREE.SphereGeometry(1.75, 24, 18), smooth(0xf1f5f9), 0, 5.9, -0.6, bot);
    const visor = mesh(new THREE.SphereGeometry(1.5, 24, 16, -Math.PI / 2.4, Math.PI / 1.2, Math.PI / 3.2, Math.PI / 2.6), smooth(0x0f172a, { roughness: 0.2 }), 0, 5.9, -0.45, bot);
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x22d3ee, emissiveIntensity: 2 });
    const eyes = [-0.5, 0.5].map((x) => {
      const e = mesh(new THREE.CapsuleGeometry(0.17, 0.35, 4, 8), eyeMat, x, 6.0, 0.95, bot);
      e.castShadow = false;
      return e;
    });
    cyl(0.08, 0.08, 1.3, 0x94a3b8, 0, 7.5, -0.6, bot, 6);
    const tip = mesh(new THREE.SphereGeometry(0.32, 12, 10), eyeMat, 0, 8.95, -0.6, bot);
    // arms (the right one waves when parked)
    const armL = new THREE.Group(), armR = new THREE.Group();
    [[armL, -1.35], [armR, 1.35]].forEach(([arm, x]) => {
      mesh(new THREE.CapsuleGeometry(0.28, 1.3, 4, 8), smooth(0xf1f5f9), 0, -0.85, 0, arm);
      mesh(new THREE.SphereGeometry(0.38, 10, 8), smooth(0x14b8a6), 0, -1.75, 0, arm);
      arm.position.set(x, 4.0, -0.4);
      bot.add(arm);
    });
    armL.rotation.z = -0.5;
    bot.scale.setScalar(1.15);
    scene.add(bot);
    bot.userData = { wheels, armR, armL, head, tip, eyes, body, visor };
  }
  const legCurves = {};
  Object.entries(LEGS).forEach(([k, pts]) => {
    legCurves[k] = new THREE.CatmullRomCurve3(pts.map(([x, y]) => W(x, y)), false, "centripetal");
  });
  const stopFacing = {};
  Object.entries(LEGS).forEach(([k, pts]) => {
    const to = k.split(">")[1];
    stopFacing[to] = legCurves[k].getTangentAt(1);
  });
  stopFacing.home = new THREE.Vector3(0, 0, -1);
  const botTangent = new THREE.Vector3(0, 0, -1);
  let botMoving = false, lastBotPos = new THREE.Vector3();
  function placeBot(a, b, e, t) {
    const curve = a !== b ? legCurves[a + ">" + b] : null;
    if (curve) {
      curve.getPointAt(e, bot.position);
      curve.getTangentAt(e, botTangent);
    } else {
      const [x, y] = STOP_POINT[a];
      bot.position.copy(W(x, y));
      botTangent.copy(stopFacing[a] || stopFacing.home);
    }
    // drive facing the road; turn round to face the viewer when parked
    const driveYaw = Math.atan2(botTangent.x, botTangent.z);
    const toCam = Math.atan2(camera.position.x - bot.position.x, camera.position.z - bot.position.z);
    const park = curve ? THREE.MathUtils.smoothstep(e, 0.85, 1) : 1;
    let d = toCam - driveYaw;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    bot.rotation.y = driveYaw + d * park;
    const moved = bot.position.distanceTo(lastBotPos);
    lastBotPos.copy(bot.position);
    botMoving = moved > 0.01;
    const u = bot.userData;
    u.wheels.forEach((w) => (w.rotation.x += moved / 1.05));
    const parked = !curve || e > 0.97;
    u.armR.rotation.z = parked ? 2.5 + Math.sin(t * 6) * 0.35 : 0.5;
    u.head.position.y = 5.9 + Math.sin(t * 3) * 0.08;
    u.visor.position.y = u.head.position.y;
    u.eyes.forEach((eye) => (eye.position.y = 6.0 + Math.sin(t * 3) * 0.08));
    u.tip.material.emissiveIntensity = 1.5 + Math.sin(t * 4) * 0.8;
    bot.position.y = Math.abs(Math.sin(t * 9)) * (botMoving ? 0.15 : 0);
  }

  // ---------- floating signs (always face the camera) ----------
  const signs = {};
  const signH = { townhall: 23, camp: 10, lab: 23, arena: 11, tent: 17, castle: 21 };
  Object.entries(B).forEach(([k, b]) => {
    const { tex, aspect } = signTexture(b.label, false);
    const { tex: texOn } = signTexture(b.label, true);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
    sp.renderOrder = 10;
    sp.scale.set(2.5 * aspect, 2.5, 1);
    const p = W(b.x, b.y);
    sp.position.set(p.x, signH[k] + 2, p.z);
    sp.userData = { tex, texOn, base: sp.scale.clone() };
    scene.add(sp);
    signs[k] = sp;
  });

  // redraw the signs once the game-style font has loaded
  document.fonts?.ready.then(() => {
    Object.entries(signs).forEach(([k, sp]) => {
      sp.userData.tex = signTexture(B[k].label, false).tex;
      sp.userData.texOn = signTexture(B[k].label, true).tex;
      sp.material.map = k === active ? sp.userData.texOn : sp.userData.tex;
    });
  });

  // ---------- camera views per stop ----------
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
  function view(name) {
    const mobile = mobileQuery.matches;
    if (name === "home") {
      return { pos: new THREE.Vector3(0, 210, 120), target: new THREE.Vector3(0, 0, 6), ox: 0, oy: 0 };
    }
    if (name === "map") {
      return mobile
        ? { pos: new THREE.Vector3(0, 200, 190), target: new THREE.Vector3(0, 0, 4), ox: 0, oy: 0.16 }
        : { pos: new THREE.Vector3(0, 108, 118), target: new THREE.Vector3(0, 0, 3), ox: -0.09, oy: 0.02 };
    }
    const b = B[name];
    const t = W(b.x, b.y);
    t.y = 5;
    const near = { townhall: 60, castle: 56, tent: 54, arena: 50, camp: 46, lab: 48 }[name];
    const dist = mobile ? near * 1.75 : near;
    const dir = new THREE.Vector3(0.18, 0.62, 0.76).normalize();
    return {
      pos: t.clone().addScaledVector(dir, dist),
      target: t,
      ox: mobile ? 0 : 0.23,
      oy: mobile ? 0.2 : -0.02,
    };
  }

  let state = { a: "home", b: "home", e: 0 };
  let active = null;

  const chasePos = new THREE.Vector3(), chaseTarget = new THREE.Vector3();
  function applyCamera(t) {
    const { a, b, e } = state;
    placeBot(a, b, e, t);
    const va = view(a), vb = view(b);
    tmpA.lerpVectors(va.pos, vb.pos, e);
    tmpB.lerpVectors(va.target, vb.target, e);
    if (a !== b && a !== "home") {
      // mid-flight the camera rides behind the bot
      const w = Math.pow(Math.sin(Math.PI * e), 0.6);
      const back = botTangent.clone().setY(0).normalize();
      const far = mobileQuery.matches ? 46 : 32;
      chasePos.copy(bot.position).addScaledVector(back, -far).add(new THREE.Vector3(0, far * 0.75, 0));
      chaseTarget.copy(bot.position).addScaledVector(back, 14).setY(2);
      tmpA.lerp(chasePos, w);
      tmpB.lerp(chaseTarget, w);
    }
    camera.position.copy(tmpA);
    camera.lookAt(tmpB);
    const w = renderer.domElement.clientWidth, h = renderer.domElement.clientHeight;
    let ox = THREE.MathUtils.lerp(va.ox, vb.ox, e), oy = THREE.MathUtils.lerp(va.oy, vb.oy, e);
    if (a !== b && a !== "home") {
      const k = 1 - Math.pow(Math.sin(Math.PI * e), 0.6);
      ox *= k;
      oy *= k;
    }
    camera.setViewOffset(w, h, ox * w, oy * h, w, h);
  }

  function setActive(name) {
    if (name === active) return;
    active = name;
    Object.entries(signs).forEach(([k, sp]) => {
      const on = k === name;
      sp.material.map = on ? sp.userData.texOn : sp.userData.tex;
      sp.scale.copy(sp.userData.base).multiplyScalar(on ? 1.12 : 1);
    });
  }

  function resize() {
    const mobile = mobileQuery.matches;
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = mobile ? 50 : 42;
    camera.updateProjectionMatrix();
    sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  }

  const clock = new THREE.Clock();
  function loop() {
    const t = clock.getElapsedTime();
    animated.forEach((f) => f(t));
    applyCamera(t);
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }

  resize();
  window.addEventListener("resize", resize);

  // hand control over from the 2D map
  window.VillageCam.setRenderer({
    update(a, b, e, current) {
      state = { a, b, e };
      setActive(current);
    },
  });
  document.body.classList.add("has-3d");
  loop();
}

// =====================================================
// textures drawn on canvases
// =====================================================
function skyTexture() {
  const c = document.createElement("canvas");
  c.width = 2;
  c.height = 512;
  const x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, "#5fb4e8");
  g.addColorStop(0.55, "#a9d8f2");
  g.addColorStop(1, "#ffe3bd");
  x.fillStyle = g;
  x.fillRect(0, 0, 2, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function groundTexture() {
  const S = 1.6; // canvas pixels per 2D map unit
  const c = document.createElement("canvas");
  c.width = 1600 * S;
  c.height = 1100 * S;
  const x = c.getContext("2d");
  x.scale(S, S);
  x.fillStyle = "#74ba3d";
  x.fillRect(0, 0, 1600, 1100);
  // diamond tiles
  x.save();
  x.translate(800, 550);
  x.rotate(Math.PI / 4);
  for (let i = -30; i < 30; i++) {
    for (let j = -30; j < 30; j++) {
      if ((i + j) % 2 === 0) {
        x.fillStyle = "#80c447";
        x.fillRect(i * 32, j * 32, 32, 32);
      }
    }
  }
  x.restore();
  // soft light/dark patches for a natural look
  for (let i = 0; i < 40; i++) {
    const px = (i * 397) % 1600, py = (i * 233) % 1100, r = 60 + ((i * 37) % 90);
    const g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, i % 2 ? "rgba(255,255,200,0.10)" : "rgba(20,70,10,0.10)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g;
    x.fillRect(px - r, py - r, r * 2, r * 2);
  }
  // dirt paths from the Town Hall to each building
  const b = BUILDINGS;
  const roads = Object.values(LEGS).map((l) => sampleLeg(l, 8));
  x.lineCap = "round";
  x.lineJoin = "round";
  const stroke = (w, col, dash) => {
    x.lineWidth = w;
    x.strokeStyle = col;
    x.setLineDash(dash || []);
    roads.forEach((pts) => {
      x.beginPath();
      pts.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py)));
      x.stroke();
    });
  };
  stroke(44, "#b98f52");
  stroke(36, "#d9b676");
  stroke(4, "rgba(120,85,40,0.55)", [10, 14]);
  // dirt pads under buildings
  Object.values(b).forEach((o) => {
    const g = x.createRadialGradient(o.x, o.y, 20, o.x, o.y, 150);
    g.addColorStop(0, "rgba(200,160,90,0.45)");
    g.addColorStop(1, "rgba(200,160,90,0)");
    x.fillStyle = g;
    x.beginPath();
    x.ellipse(o.x, o.y, 150, 105, 0, 0, Math.PI * 2);
    x.fill();
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function stripeTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 64;
  const x = c.getContext("2d");
  for (let i = 0; i < 16; i++) {
    x.fillStyle = i % 2 ? "#fff4ee" : "#d62828";
    x.fillRect(i * 32, 0, 32, 64);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function bannerTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 160;
  const x = c.getContext("2d");
  x.fillStyle = "#2563eb";
  x.fillRect(0, 0, 128, 160);
  x.fillStyle = "#1e3a8a";
  x.fillRect(0, 0, 128, 10);
  x.fillStyle = "#fde047";
  x.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 18 : 42, a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    x.lineTo(64 + Math.cos(a) * r, 82 + Math.sin(a) * r);
  }
  x.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function signTexture(label, on) {
  const c = document.createElement("canvas");
  const h = 96, w = Math.max(260, label.length * 34 + 60);
  c.width = w;
  c.height = h;
  const x = c.getContext("2d");
  const r = 18;
  x.fillStyle = on ? "#d97706" : "#a0612b";
  x.strokeStyle = "#4a2508";
  x.lineWidth = 8;
  x.beginPath();
  x.roundRect(6, 6, w - 12, h - 12, r);
  x.fill();
  x.stroke();
  x.fillStyle = "rgba(255,255,255,0.18)";
  x.fillRect(18, 16, w - 36, 8);
  x.font = '44px "Lilita One", "Trebuchet MS", sans-serif';
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.lineWidth = 7;
  x.strokeStyle = "#4a2508";
  x.strokeText(label, w / 2, h / 2 + 4);
  x.fillStyle = "#fff7e0";
  x.fillText(label, w / 2, h / 2 + 4);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return { tex: t, aspect: w / h };
}
