// =====================================================
// 1) Village camera: zooms between stops as you scroll
//    Home (clouds) → Village Map → each building in turn.
// =====================================================
(function villageCamera() {
  const world = document.getElementById("world");
  const clouds = document.getElementById("clouds");
  if (!world || typeof buildVillageSVG !== "function") return;

  world.innerHTML = buildVillageSVG();

  const stops = [...document.querySelectorAll("[data-stop]")];
  const buildingEls = {};
  document.querySelectorAll(".building").forEach((g) => (buildingEls[g.dataset.building] = g));
  const dots = {};
  document.querySelectorAll(".stop-dots li").forEach((li) => (dots[li.dataset.for] = li));
  const navLinks = [...document.querySelectorAll(".nav-links a")];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let vw, vh, mobile, segments = [];

  // Where the camera looks for each stop: world point (cx, cy), zoom z,
  // and where on screen that point sits (ax, ay as fractions of the screen).
  function view(name) {
    const fit = Math.min(vw / WORLD.w, vh / WORLD.h);
    if (name === "home") {
      return mobile
        ? { cx: 800, cy: 560, z: (vw / WORLD.w) * 1.6, ax: 0.5, ay: 0.5 }
        : { cx: 800, cy: 560, z: fit * 0.78, ax: 0.5, ay: 0.52 };
    }
    if (name === "map") {
      return mobile
        ? { cx: 800, cy: 540, z: vw / 1150, ax: 0.5, ay: 0.32 }
        : { cx: 800, cy: 560, z: fit * 0.88, ax: 0.58, ay: 0.52 };
    }
    const b = BUILDINGS[name];
    return mobile
      ? { cx: b.x, cy: b.y - 40, z: vw / 360, ax: 0.5, ay: 0.3 }
      : { cx: b.x, cy: b.y - 30, z: fit * 2.4, ax: 0.27, ay: 0.54 };
  }

  function measure() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    mobile = vw <= 820;
    const sy = window.scrollY;
    const boxes = stops.map((el) => {
      const r = el.getBoundingClientRect();
      return { top: r.top + sy, bottom: r.bottom + sy };
    });
    // travel i → i+1 happens between the end of section i and the arrival of section i+1
    segments = stops.slice(0, -1).map((el, i) => {
      const start = Math.max(boxes[i].bottom - vh, 0);
      const end = boxes[i + 1].top - vh * 0.35;
      return { start, end: Math.max(end, start + 1) };
    });
  }

  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const lerp = (a, b, t) => a + (b - a) * t;
  const isBuilding = (n) => n in BUILDINGS;

  // returns { from, to, t } for the current scroll position
  function position(y) {
    for (let i = 0; i < segments.length; i++) {
      const s = segments[i];
      if (y <= s.start) return { from: i, to: i, t: 0 };
      if (y < s.end) return { from: i, to: i + 1, t: (y - s.start) / (s.end - s.start) };
    }
    const last = stops.length - 1;
    return { from: last, to: last, t: 0 };
  }

  // The 2D map renderer (used until/unless the 3D village takes over)
  const renderer2D = {
    update(nameA, nameB, e) {
      const a = view(nameA), b = view(nameB);
      let z = Math.exp(lerp(Math.log(a.z), Math.log(b.z), e));
      // when flying between two buildings, pull back a little mid-flight
      if (isBuilding(nameA) && isBuilding(nameB) && nameA !== nameB) z *= 1 - 0.38 * Math.sin(Math.PI * e);
      const cx = lerp(a.cx, b.cx, e), cy = lerp(a.cy, b.cy, e);
      const ax = lerp(a.ax, b.ax, e), ay = lerp(a.ay, b.ay, e);
      world.style.transform = `translate(${ax * vw - cx * z}px, ${ay * vh - cy * z}px) scale(${z})`;
    },
  };
  let renderer = renderer2D;

  let ticking = false;
  function render() {
    ticking = false;
    const pos = position(window.scrollY);
    let t = pos.t;
    if (reduceMotion.matches) t = t < 0.5 ? 0 : 1;
    const nameA = stops[pos.from].dataset.stop;
    const nameB = stops[pos.to].dataset.stop;
    const e = easeInOut(t);
    const current = t < 0.5 ? nameA : nameB;

    renderer.update(nameA, nameB, e, current);

    // clouds part during the first flight
    const c = pos.from === 0 ? (pos.to === 0 ? 0 : e) : 1;
    clouds.style.setProperty("--c", c.toFixed(3));
    clouds.style.display = c >= 1 ? "none" : "";

    // highlight the building / dot / nav link you're at
    Object.entries(buildingEls).forEach(([k, g]) => g.classList.toggle("active", k === current));
    Object.entries(dots).forEach(([k, li]) => li.classList.toggle("active", k === current));
    const currentId = stops[t < 0.5 ? pos.from : pos.to].id;
    navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + currentId));
  }

  // lets village3d.js take over drawing the village
  window.VillageCam = {
    setRenderer(r) {
      renderer = r;
      world.style.display = "none";
      render();
    },
  };

  function request() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(render);
    }
  }

  measure();
  render();
  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", () => { measure(); render(); });
  window.addEventListener("load", () => { measure(); render(); });
  reduceMotion.addEventListener?.("change", render);
})();

// =====================================================
// 2) Clan Mail → Gmail using EmailJS
// =====================================================
window.addEventListener("load", () => {
  const form = document.getElementById("contactForm");
  const statusMsg = document.getElementById("statusMsg");
  if (!form || !statusMsg) return;

  if (!window.emailjs) {
    console.error("EmailJS library not loaded");
    statusMsg.textContent = "Mail service unavailable. Please email me directly.";
    statusMsg.style.color = "#b91c1c";
    return;
  }

  emailjs.init("CUXtaQox1SIJw0-1x");

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const name = document.getElementById("dm_name").value;
    const email = document.getElementById("dm_email").value;
    const message = document.getElementById("dm_message").value;

    statusMsg.textContent = "Sending...";
    statusMsg.style.color = "#6b5a45";

    emailjs
      .send("service_fv94rge", "template_wxj3wv8", {
        name: name,
        email: email,
        from_name: name,
        from_email: email,
        message: message,
        title: "Portfolio Contact",
        time: new Date().toLocaleString(),
      })
      .then(() => {
        statusMsg.textContent = "Clan Mail sent 🎉 I'll reply soon.";
        statusMsg.style.color = "#15803d";
        form.reset();
      })
      .catch((err) => {
        console.error("EmailJS error:", err);
        statusMsg.textContent = "Message failed ❌ Please email me directly.";
        statusMsg.style.color = "#b91c1c";
      });
  });
});
