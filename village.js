// =====================================================
// Village map: an original cartoon village, drawn in SVG.
// World size is 1600 x 1100 units. BUILDINGS holds where
// each building sits, so the camera knows where to zoom.
// =====================================================

const WORLD = { w: 1600, h: 1100 };

const BUILDINGS = {
  townhall: { x: 800, y: 590, label: "Town Hall" },
  camp:     { x: 410, y: 420, label: "Army Camp" },
  lab:      { x: 1190, y: 400, label: "Laboratory" },
  arena:    { x: 1170, y: 790, label: "Battle Arena" },
  tent:     { x: 440, y: 800, label: "War Tent" },
  castle:   { x: 800, y: 215, label: "Clan Castle" },
};

function sign(label, y) {
  const w = label.length * 15 + 40;
  return `
    <g class="sign" transform="translate(0 ${y})">
      <rect x="${-w / 2}" y="-22" width="${w}" height="40" rx="8" fill="#a0612b" stroke="#5c3310" stroke-width="4"/>
      <rect x="${-w / 2 + 6}" y="-17" width="${w - 12}" height="6" rx="3" fill="#c07a3a"/>
      <text x="0" y="8" text-anchor="middle" class="sign-text">${label}</text>
    </g>`;
}

const SHADOW = (rx, ry, y = 0) =>
  `<ellipse cx="0" cy="${y}" rx="${rx}" ry="${ry}" fill="rgba(20,60,10,0.28)"/>`;

const DRAW = {
  townhall: () => `
    ${SHADOW(160, 50, 78)}
    <rect x="-125" y="10" width="250" height="68" rx="16" fill="#a8a29e" stroke="#57534e" stroke-width="5"/>
    <path d="M-110 28h40M-60 28h50M0 28h45M55 28h50M-95 52h55M-30 52h50M30 52h60" stroke="#78716c" stroke-width="4" stroke-linecap="round"/>
    <rect x="-100" y="-72" width="200" height="98" rx="8" fill="#f6d28d" stroke="#7c4a1e" stroke-width="5"/>
    <path d="M-100 -40h200M-50 -72v98M50 -72v98" stroke="#b7793a" stroke-width="5"/>
    <path d="M-24 26v-40a24 24 0 0 1 48 0v40z" fill="#6b3a12" stroke="#3f1f06" stroke-width="4"/>
    <rect x="-82" y="-30" width="22" height="26" rx="4" fill="#3b82f6" stroke="#7c4a1e" stroke-width="4"/>
    <rect x="60" y="-30" width="22" height="26" rx="4" fill="#3b82f6" stroke="#7c4a1e" stroke-width="4"/>
    <path d="M-128 -66L0 -160L128 -66Z" fill="#dc4a3c" stroke="#7f1d1d" stroke-width="5" stroke-linejoin="round"/>
    <path d="M-80 -100L80 -100M-42 -128L42 -128" stroke="#b91c1c" stroke-width="5" stroke-linecap="round"/>
    <circle cx="0" cy="-92" r="16" fill="#fbbf24" stroke="#92400e" stroke-width="4"/>
    <line x1="0" y1="-160" x2="0" y2="-215" stroke="#5c3310" stroke-width="6" stroke-linecap="round"/>
    <path d="M3 -212q30 8 52 0q-10 14 0 28q-22 8 -52 0z" fill="#facc15" stroke="#a16207" stroke-width="3"/>
    ${sign("Town Hall", 112)}`,

  camp: () => `
    ${SHADOW(150, 62, 18)}
    <ellipse cx="0" cy="10" rx="140" ry="70" fill="#c9a26a" stroke="#8a6a3a" stroke-width="5"/>
    ${[...Array(14)].map((_, i) => {
      const a = (i / 14) * Math.PI * 2;
      return `<ellipse cx="${Math.cos(a) * 132}" cy="${10 + Math.sin(a) * 64}" rx="14" ry="10" fill="#a8a29e" stroke="#57534e" stroke-width="3"/>`;
    }).join("")}
    <ellipse cx="0" cy="18" rx="26" ry="12" fill="#57534e"/>
    <path d="M-16 16q4 -40 16 -52q12 12 16 52z" fill="#f97316"/>
    <path d="M-8 16q2 -22 8 -30q6 8 8 30z" fill="#fde047"/>
    <g transform="translate(-75 -10)"><path d="M-34 30L0 -40L34 30Z" fill="#e7d3a8" stroke="#7c5a2a" stroke-width="4" stroke-linejoin="round"/><path d="M0 -40L-8 30h16z" fill="#7c5a2a"/></g>
    <g transform="translate(75 -10)"><path d="M-34 30L0 -40L34 30Z" fill="#e7d3a8" stroke="#7c5a2a" stroke-width="4" stroke-linejoin="round"/><path d="M0 -40L-8 30h16z" fill="#7c5a2a"/></g>
    <g transform="translate(0 -40)"><path d="M-30 22L0 -38L30 22Z" fill="#dc4a3c" stroke="#7f1d1d" stroke-width="4" stroke-linejoin="round"/></g>
    ${sign("Army Camp", 115)}`,

  lab: () => `
    ${SHADOW(130, 44, 70)}
    <rect x="-105" y="8" width="210" height="62" rx="14" fill="#a8a29e" stroke="#57534e" stroke-width="5"/>
    <rect x="-85" y="-60" width="170" height="86" rx="8" fill="#7c5cc4" stroke="#3b2370" stroke-width="5"/>
    <path d="M-85 -20h170" stroke="#5b3fa0" stroke-width="5"/>
    <path d="M-90 -58a90 70 0 0 1 180 0z" fill="#a78bfa" stroke="#3b2370" stroke-width="5"/>
    <path d="M-40 -95a60 40 0 0 1 40 -22" stroke="#ede9fe" stroke-width="6" fill="none" stroke-linecap="round"/>
    <rect x="-20" y="-10" width="40" height="36" rx="6" fill="#2e1a5c"/>
    <rect x="45" y="-125" width="22" height="50" rx="4" fill="#78716c" stroke="#44403c" stroke-width="4"/>
    <circle cx="62" cy="-145" r="12" fill="#86efac" opacity="0.8"/><circle cx="74" cy="-168" r="9" fill="#86efac" opacity="0.6"/>
    <g transform="translate(-50 -125)">
      <path d="M-8 -30h16v22l20 34a6 6 0 0 1 -5 9h-46a6 6 0 0 1 -5 -9l20 -34z" fill="#e0f2fe" stroke="#1e3a5f" stroke-width="4" stroke-linejoin="round"/>
      <path d="M-17 8h34l9 17h-52z" fill="#4ade80"/>
    </g>
    ${sign("Laboratory", 105)}`,

  arena: () => `
    ${SHADOW(170, 64, 20)}
    <ellipse cx="0" cy="10" rx="160" ry="74" fill="#d8b47a" stroke="#7c5a2a" stroke-width="6"/>
    <ellipse cx="0" cy="10" rx="120" ry="52" fill="#e8c98f"/>
    ${[...Array(22)].map((_, i) => {
      const a = (i / 22) * Math.PI * 2;
      const x = Math.cos(a) * 158, y = 10 + Math.sin(a) * 72;
      return `<rect x="${x - 5}" y="${y - 26}" width="10" height="30" rx="3" fill="#8b5a2b" stroke="#4a2a0c" stroke-width="2"/>`;
    }).join("")}
    <g transform="translate(0 -6)">
      <line x1="-38" y1="30" x2="38" y2="-44" stroke="#cbd5e1" stroke-width="10" stroke-linecap="round"/>
      <line x1="38" y1="30" x2="-38" y2="-44" stroke="#cbd5e1" stroke-width="10" stroke-linecap="round"/>
      <line x1="-30" y1="14" x2="-14" y2="30" stroke="#92400e" stroke-width="10" stroke-linecap="round"/>
      <line x1="30" y1="14" x2="14" y2="30" stroke="#92400e" stroke-width="10" stroke-linecap="round"/>
    </g>
    <line x1="-150" y1="-10" x2="-150" y2="-90" stroke="#5c3310" stroke-width="6"/><path d="M-147 -88h44l-10 14l10 14h-44z" fill="#dc2626" stroke="#7f1d1d" stroke-width="3"/>
    <line x1="150" y1="-10" x2="150" y2="-90" stroke="#5c3310" stroke-width="6"/><path d="M153 -88h44l-10 14l10 14h-44z" fill="#2563eb" stroke="#1e3a8a" stroke-width="3"/>
    ${sign("Battle Arena", 118)}`,

  tent: () => `
    ${SHADOW(140, 46, 62)}
    <path d="M-125 60L0 -95L125 60Z" fill="#fef2f2" stroke="#7f1d1d" stroke-width="5" stroke-linejoin="round"/>
    <path d="M0 -95L-75 60h30L0 -95L-15 60h30L0 -95L45 60h30Z" fill="#dc2626"/>
    <path d="M-125 60L0 -95L125 60Z" fill="none" stroke="#7f1d1d" stroke-width="5" stroke-linejoin="round"/>
    <path d="M-26 60l26 -50l26 50z" fill="#450a0a"/>
    <line x1="0" y1="-95" x2="0" y2="-150" stroke="#5c3310" stroke-width="6"/>
    <path d="M3 -148h46l-12 15l12 15h-46z" fill="#facc15" stroke="#a16207" stroke-width="3"/>
    <g transform="translate(-140 30)"><path d="M-22 -26h44v22c0 20 -22 30 -22 30s-22 -10 -22 -30z" fill="#2563eb" stroke="#1e3a8a" stroke-width="4"/><path d="M0 -18l5 10h11l-9 7l3 11l-10 -6l-10 6l3 -11l-9 -7h11z" fill="#fde047"/></g>
    <g transform="translate(140 30)"><path d="M-22 -26h44v22c0 20 -22 30 -22 30s-22 -10 -22 -30z" fill="#16a34a" stroke="#14532d" stroke-width="4"/><path d="M0 -18l5 10h11l-9 7l3 11l-10 -6l-10 6l3 -11l-9 -7h11z" fill="#fde047"/></g>
    ${sign("War Tent", 100)}`,

  castle: () => `
    ${SHADOW(150, 44, 64)}
    <rect x="-95" y="-50" width="190" height="112" rx="6" fill="#b8b2ab" stroke="#57534e" stroke-width="5"/>
    ${[-80, -48, -16, 16, 48].map((x) => `<rect x="${x}" y="-68" width="22" height="22" fill="#b8b2ab" stroke="#57534e" stroke-width="4"/>`).join("")}
    <path d="M-95 -10h190M-95 25h190M-40 -50v40M30 -10v35M-10 25v37" stroke="#8f8983" stroke-width="4"/>
    <path d="M-26 62v-44a26 26 0 0 1 52 0v44z" fill="#5c3310" stroke="#3f1f06" stroke-width="4"/>
    ${[-120, 120].map((x) => `
      <rect x="${x - 30}" y="-95" width="60" height="158" rx="6" fill="#a8a29e" stroke="#57534e" stroke-width="5"/>
      <path d="M${x - 38} -92L${x} -150L${x + 38} -92Z" fill="#2563eb" stroke="#1e3a8a" stroke-width="5" stroke-linejoin="round"/>
      <rect x="${x - 8}" y="-60" width="16" height="26" rx="8" fill="#292524"/>`).join("")}
    <rect x="-22" y="-40" width="44" height="54" fill="#2563eb" stroke="#1e3a8a" stroke-width="3"/>
    <path d="M0 -28l6 12h13l-10 8l4 13l-13 -8l-13 8l4 -13l-10 -8h13z" fill="#fde047"/>
    ${sign("Clan Castle", 100)}`,
};

function tree(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <ellipse cx="0" cy="34" rx="30" ry="10" fill="rgba(20,60,10,0.25)"/>
    <rect x="-6" y="10" width="12" height="26" rx="3" fill="#7c4a1e"/>
    <circle cx="-14" cy="4" r="20" fill="#2f7d1f"/><circle cx="14" cy="4" r="20" fill="#2f7d1f"/>
    <circle cx="0" cy="-14" r="24" fill="#3f9b2a"/><circle cx="-6" cy="-20" r="9" fill="#5cbf3f"/>
  </g>`;
}
function rock(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <ellipse cx="0" cy="8" rx="24" ry="12" fill="#a8a29e" stroke="#57534e" stroke-width="3"/>
    <ellipse cx="-6" cy="2" rx="10" ry="6" fill="#d6d3d1"/></g>`;
}
function bush(x, y) {
  return `<g transform="translate(${x} ${y})"><circle cx="-10" cy="0" r="12" fill="#3f9b2a"/><circle cx="8" cy="-2" r="14" fill="#4caf33"/></g>`;
}

const TREES = [
  [170, 300, 1.1], [230, 230, 0.9], [150, 520, 1], [210, 640, 0.9], [180, 860, 1.1], [300, 960, 0.9],
  [640, 980, 1], [960, 990, 0.9], [1330, 960, 1.1], [1440, 820, 0.9], [1460, 600, 1.1], [1430, 300, 1],
  [1340, 200, 0.9], [1010, 160, 1], [600, 150, 1.05], [300, 140, 0.8], [1050, 600, 0.8], [560, 640, 0.85],
  [620, 330, 0.75], [990, 330, 0.75], [1280, 560, 0.8], [330, 580, 0.8],
];
const ROCKS = [[700, 900, 1], [1000, 860, 0.8], [520, 250, 0.9], [1360, 700, 1], [260, 760, 0.8], [1080, 250, 0.7]];
const BUSHES = [[880, 860], [720, 760], [560, 470], [1050, 480], [920, 380], [680, 400], [1300, 470], [360, 700]];

function buildVillageSVG() {
  const b = BUILDINGS;
  const paths = ["camp", "lab", "arena", "tent", "castle"]
    .map((k) => {
      const t = b.townhall, o = b[k];
      const mx = (t.x + o.x) / 2 + (o.y - t.y) * 0.15, my = (t.y + o.y) / 2 - (o.x - t.x) * 0.08;
      return `<path d="M${t.x} ${t.y + 60} Q${mx} ${my} ${o.x} ${o.y + 40}" />`;
    })
    .join("");

  return `
  <svg class="village-svg" viewBox="0 0 ${WORLD.w} ${WORLD.h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Illustrated map of Chirag's developer village">
    <defs>
      <pattern id="tiles" width="64" height="64" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="64" height="64" fill="#7cc142"/>
        <rect width="32" height="32" fill="#86ca4a"/><rect x="32" y="32" width="32" height="32" fill="#86ca4a"/>
      </pattern>
      <pattern id="waves" width="120" height="60" patternUnits="userSpaceOnUse">
        <path d="M10 30q15 -10 30 0t30 0" stroke="rgba(255,255,255,0.35)" stroke-width="4" fill="none" stroke-linecap="round"/>
      </pattern>
    </defs>

    <rect x="-2000" y="-2000" width="${WORLD.w + 4000}" height="${WORLD.h + 4000}" fill="#3ba3d8"/>
    <rect x="-2000" y="-2000" width="${WORLD.w + 4000}" height="${WORLD.h + 4000}" fill="url(#waves)"/>

    <!-- island -->
    <path d="M150 230 C 260 70, 600 60, 820 80 C 1080 60, 1400 90, 1500 260 C 1600 450, 1570 700, 1510 870 C 1430 1060, 1100 1060, 820 1050 C 520 1060, 220 1050, 120 880 C 40 720, 40 400, 150 230 Z"
      fill="#f2d58a" stroke="#d9b462" stroke-width="6"/>
    <path d="M190 260 C 290 120, 600 110, 820 125 C 1070 110, 1370 140, 1460 290 C 1540 460, 1520 690, 1465 850 C 1390 1010, 1090 1010, 820 1005 C 530 1012, 250 1000, 165 860 C 95 710, 95 410, 190 260 Z"
      fill="url(#tiles)" stroke="#5ea832" stroke-width="5"/>

    <!-- dirt paths -->
    <g fill="none" stroke="#d9b26f" stroke-width="34" stroke-linecap="round">${paths}</g>
    <g fill="none" stroke="#c99a52" stroke-width="34" stroke-linecap="round" stroke-dasharray="2 46" opacity="0.6">${paths}</g>

    <!-- town hall wall -->
    <ellipse cx="${b.townhall.x}" cy="${b.townhall.y + 20}" rx="235" ry="165" fill="none" stroke="#57534e" stroke-width="22" stroke-dasharray="34 8"/>
    <ellipse cx="${b.townhall.x}" cy="${b.townhall.y + 14}" rx="235" ry="165" fill="none" stroke="#a8a29e" stroke-width="16" stroke-dasharray="34 8"/>

    ${ROCKS.map(([x, y, s]) => rock(x, y, s)).join("")}
    ${BUSHES.map(([x, y]) => bush(x, y)).join("")}
    ${TREES.map(([x, y, s]) => tree(x, y, s)).join("")}

    ${Object.entries(b)
      .sort((a, c) => a[1].y - c[1].y)
      .map(([k, v]) => `<g class="building" data-building="${k}" transform="translate(${v.x} ${v.y})"><g class="building-inner">${DRAW[k]()}</g></g>`)
      .join("")}
  </svg>`;
}
