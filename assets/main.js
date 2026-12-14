(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* Hero: a first sketch draws itself, gets edited, then loops ------- */
  const sketch = document.querySelector("[data-sketch]");
  if (sketch) {
    sketch.querySelectorAll(".ln").forEach((p) => p.setAttribute("pathLength", "1"));
    if (!reduce) {
      let timers = [], running = false;
      const T = (ms, fn) => timers.push(setTimeout(fn, ms));
      const cycle = () => {
        timers.forEach(clearTimeout); timers = [];
        sketch.classList.remove("play", "out"); void sketch.offsetWidth;
        T(60, () => sketch.classList.add("play"));
        T(9500, () => sketch.classList.add("out"));
        T(10300, cycle);
      };
      const start = () => { if (!running) { running = true; cycle(); } };
      const stop = () => { running = false; timers.forEach(clearTimeout); timers = []; };
      let inView = false;
      if ("IntersectionObserver" in window) {
        new IntersectionObserver((es) => es.forEach((e) => { inView = e.isIntersecting; inView && !document.hidden ? start() : stop(); }), { threshold: 0.25 }).observe(sketch);
        document.addEventListener("visibilitychange", () => { document.hidden ? stop() : inView && start(); });
      } else start();
    }
  }

  /* Reveal on scroll -------------------------------------------------- */
  const rv = document.querySelectorAll(".rv");
  if ("IntersectionObserver" in window && !reduce) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    rv.forEach((el, i) => { el.style.transitionDelay = (el.dataset.d || 0) + "ms"; io.observe(el); });
  } else {
    rv.forEach((el) => el.classList.add("in"));
  }

  /* Copy email (header pill and contact button) ---------------------- */
  const out = document.querySelector(".copied");
  document.querySelectorAll("[data-copy]").forEach((btn) => {
    const label = btn.textContent;
    btn.addEventListener("click", async () => {
      let ok = true;
      try { await navigator.clipboard.writeText(btn.dataset.copy); } catch (e) { ok = false; }
      btn.textContent = ok ? "Copied" : "Copy failed";
      if (out) out.textContent = ok ? "Email copied" : btn.dataset.copy;
      setTimeout(() => { btn.textContent = label; if (out) out.textContent = ""; }, 2200);
    });
  });

  /* Nav: a soft pill slides under the hovered link -------------------- */
  const nav = document.querySelector(".nav");
  const hl = nav && nav.querySelector(".hl");
  if (nav && hl && fine) {
    nav.querySelectorAll("a").forEach((a) => {
      a.addEventListener("pointerenter", () => {
        hl.style.left = a.offsetLeft + "px"; hl.style.width = a.offsetWidth + "px"; hl.style.opacity = "1";
      });
    });
    nav.addEventListener("pointerleave", () => { hl.style.opacity = "0"; });
  }

  /* Hero: Figma words fly out from behind the canvas ------------------
     three depth layers; each word sharpens out of a blur, drifts outward,
     grows a little and fades, then loops. Layers follow the pointer. */
  const glyphs = document.querySelector(".glyphs");
  if (glyphs) {
    const WORDS = ["auto layout", "gap 16", "8px", "Frame", "⌘ D", "⇧ A", "Fill", "Hug", "r 12", "Aa", "Inter 16/24",
      "W 1440", "◇", "○", "✦", "Variant", "Component", "Smart animate", "100%", "Prototype", "→", "Constraints",
      "Instance", "#28301C", "x 120", "{ }", "WCAG AA", "Layers", "⌥ drag", "Dev mode"];
    let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const words = WORDS.slice().sort(() => R() - 0.5);
    const layers = [0, 1, 2].map((d) => { const l = document.createElement("div"); l.className = "gl"; glyphs.appendChild(l); return l; });
    const arc = [-24, 204], span = arc[1] - arc[0];
    words.forEach((t, n) => {
      const a = (arc[0] + span * ((n * 0.618034) % 1) + (R() * 10 - 5)) * Math.PI / 180;
      const d = n % 3, dist = 0.82 + R() * 0.3;
      const T = 11 + R() * 5 + d * 1.5;
      const s = document.createElement("span");
      s.textContent = t;
      if (t.length < 3 && /[◇○✦→]/.test(t)) s.className = "sh";
      s.style.cssText = `--x:${(Math.cos(a) * 50 * dist).toFixed(1)}vw;--y:${(Math.sin(a) * 40 * dist).toFixed(1)}vh;` +
        `--r:${(R() * 20 - 10).toFixed(1)}deg;--t:${T.toFixed(1)}s;--d:${(n < 14 ? n * 0.16 : 1.2 + R() * T).toFixed(2)}s;` +
        `--fs:${[13, 15, 18][d]}px;--gc:${["#dfddd6", "#cfcdc5", "#bcbab2"][d]}`;
      layers[d].appendChild(s);
    });
    if (fine && !reduce) {
      let mx = 0, my = 0, gx = 0, gy = 0, raf = 0;
      const step = () => {
        gx += (mx - gx) * 0.06; gy += (my - gy) * 0.06;
        layers.forEach((l, d) => { l.style.transform = `translate3d(${(gx * (d + 1) * 14).toFixed(1)}px, ${(gy * (d + 1) * 10).toFixed(1)}px, 0)`; });
        raf = Math.abs(mx - gx) + Math.abs(my - gy) > 0.001 ? requestAnimationFrame(step) : 0;
      };
      addEventListener("pointermove", (e) => {
        mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5;
        if (!raf) raf = requestAnimationFrame(step);
      }, { passive: true });
    }
  }

  /* Kolkata clock ------------------------------------------------------ */
  const clocks = document.querySelectorAll("[data-clock]");
  if (clocks.length) {
    const fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });
    const tick = () => clocks.forEach((c) => (c.textContent = fmt.format(new Date())));
    tick(); setInterval(tick, 15000);
  }

  /* Path: the timeline line draws in when it scrolls into view -------- */
  const tl = document.querySelector(".timeline");
  if (tl) {
    if ("IntersectionObserver" in window && !reduce) {
      const o = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { tl.classList.add("drawn"); o.disconnect(); } }), { threshold: 0.3 });
      o.observe(tl);
    } else tl.classList.add("drawn");
  }

  /* How I work: tabs, auto-advance until someone takes over ----------- */
  const steps = document.querySelector("[data-steps]");
  if (steps) {
    const tabs = [...steps.querySelectorAll('[role="tab"]')];
    const panes = tabs.map((t) => document.getElementById(t.getAttribute("aria-controls")));
    tabs.forEach((t) => { const pr = document.createElement("span"); pr.className = "prog"; pr.setAttribute("aria-hidden", "true"); t.appendChild(pr); });
    let i = 0, timer = null, auto = !reduce;
    const DUR = 5000;
    const show = (n, focus) => {
      i = (n + tabs.length) % tabs.length;
      tabs.forEach((t, k) => {
        const on = k === i;
        t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; t.classList.remove("run");
        panes[k].hidden = !on; panes[k].classList.toggle("on", on);
      });
      if (focus) tabs[i].focus();
      if (auto) { void tabs[i].offsetWidth; tabs[i].style.setProperty("--dur", DUR + "ms"); tabs[i].classList.add("run"); clearTimeout(timer); timer = setTimeout(() => show(i + 1), DUR); }
    };
    const stop = () => { auto = false; clearTimeout(timer); tabs.forEach((t) => t.classList.remove("run")); };
    tabs.forEach((t, k) => {
      t.addEventListener("click", () => { stop(); show(k); });
      t.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); stop(); show(i + (e.key === "ArrowRight" ? 1 : -1), true); }
      });
    });
    steps.addEventListener("pointerenter", () => { if (auto) { clearTimeout(timer); tabs[i].classList.remove("run"); } });
    steps.addEventListener("pointerleave", () => { if (auto) show(i); });
    // start only when visible
    if ("IntersectionObserver" in window && auto) {
      const so = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { show(0); so.disconnect(); } }), { threshold: 0.4 });
      so.observe(steps);
    } else { auto = false; show(0); }
  }

  /* Pencil cursor: tilts as it moves, leaves tiny tracks, says "Look closer"
     over projects and flicks ink on click. Mouse/trackpad only; off for
     reduced motion, where the normal cursor stays. ------------------------ */
  const penEl = document.querySelector(".fn-cursor");
  if (penEl && fine && !reduce) {
    penEl.hidden = false;
    root.classList.add("has-pen");
    let x = -100, y = -100, lx = null, ly = null, turn = 0, dist = 0, side = 1, raf = 0, tracks = 0;
    const draw = () => { raf = 0; turn *= 0.88; penEl.style.transform = `translate3d(${x}px, ${y}px, 0)`; penEl.style.setProperty("--turn", turn.toFixed(1) + "deg"); if (Math.abs(turn) > .3) raf = requestAnimationFrame(draw); };
    addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX; y = e.clientY; penEl.style.opacity = "1";
      if (lx !== null) {
        const dx = x - lx, dy = y - ly;
        turn = Math.max(-18, Math.min(18, turn + dx * 0.6));
        dist += Math.hypot(dx, dy);
        if (dist > 38 && tracks < 28) {
          dist = 0; side = -side; tracks++;
          const ang = Math.atan2(dy, dx), nx = -Math.sin(ang) * 5 * side, ny = Math.cos(ang) * 5 * side;
          const t = document.createElement("i"); t.className = "track";
          t.style.left = (x - dx * 2 + nx) + "px"; t.style.top = (y - dy * 2 + ny) + "px";
          const rot = `rotate(${(ang * 180 / Math.PI + 90).toFixed(0)}deg)`; t.style.transform = rot; t.style.setProperty("--t", rot);
          document.body.appendChild(t); t.addEventListener("animationend", () => { t.remove(); tracks--; });
        }
      }
      lx = x; ly = y;
      const tgt = e.target instanceof Element ? e.target : null;
      penEl.classList.toggle("hover", !!(tgt && tgt.closest("a, button, label, summary, [role='button']")));
      penEl.classList.toggle("looking", !!(tgt && tgt.closest("[data-look]")));
      if (!raf) raf = requestAnimationFrame(draw);
    }, { passive: true });
    document.addEventListener("mouseleave", () => { penEl.style.opacity = "0"; });
    addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse") return;
      penEl.classList.add("press");
      const b = document.createElement("span"); b.className = "ink-burst"; b.style.left = e.clientX + "px"; b.style.top = e.clientY + "px";
      for (let k = 0; k < 7; k++) { const i = document.createElement("i"); i.style.setProperty("--a", (k * 51 + 10) + "deg"); b.appendChild(i); }
      document.body.appendChild(b); setTimeout(() => b.remove(), 600);
    });
    addEventListener("pointerup", () => penEl.classList.remove("press"));
  }

  /* Hobbies */
(function () {
  var box = document.querySelector("[data-hobby]");
  if (!box) return;
  var slides = box.querySelectorAll("[data-slide]");
  var text = box.querySelector("[data-hb-text]");
  var num = box.querySelector("[data-hb-n]");
  var data = [
    ["Singing", "Any song, any time."],
    ["Crime stories", "Listening, not solving."],
    ["Food", "Every cuisine, at least once."]
  ];
  var i = 0;
  function show(n) {
    i = (n + slides.length) % slides.length;
    slides.forEach(function (s, k) { s.hidden = k !== i; s.classList.toggle("is-on", k === i); });
    num.textContent = "0" + (i + 1);
    box.setAttribute("data-tone", String(i + 1));
    document.dispatchEvent(new CustomEvent("hobby:change"));
    text.innerHTML = '<h3 class="hand">' + data[i][0] + "</h3><p>" + data[i][1] + "</p>";
  }
  box.querySelector("[data-hb-next]").addEventListener("click", function () { show(i + 1); });
  box.querySelector("[data-hb-prev]").addEventListener("click", function () { show(i - 1); });
})();

/* Notebook: desk colour, active index entry and tab follow the section in view */
(function () {
  var secs = document.querySelectorAll("[data-sec]");
  if (!secs.length || !document.body.classList.contains("nbook")) return;
  var cur = null;
  function paint(sec) {
    cur = sec;
    var c = getComputedStyle(sec).getPropertyValue("--desk").trim();
    if (c) document.body.style.setProperty("--desk-now", c);
    var id = sec.getAttribute("data-sec");
    document.querySelectorAll("[data-toc]").forEach(function (a) {
      if (a.getAttribute("data-toc") === id) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current");
    });
    document.querySelectorAll("[data-tab]").forEach(function (a) { a.classList.toggle("on", a.getAttribute("data-tab") === id); });
  }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) paint(e.target); });
    }, { rootMargin: "-40% 0px -55% 0px" });
    secs.forEach(function (s) { io.observe(s); });
  }
  paint(secs[0]);
  document.addEventListener("hobby:change", function () { if (cur && cur.id === "hobbies") paint(cur); });
})();

/* Year -------------------------------------------------------------- */
  document.querySelectorAll("[data-year]").forEach((n) => (n.textContent = new Date().getFullYear()));
})();
