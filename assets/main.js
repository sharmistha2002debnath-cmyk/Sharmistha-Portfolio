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

  /* Magnifier cursor with a ladybug that follows. Mouse/trackpad only;
     with reduced motion the normal cursor stays. ---------------------- */
  const lensEl = document.querySelector(".fn-cursor");
  const bugEl = document.querySelector(".fn-bug");
  if (lensEl && fine && !reduce) {
    lensEl.hidden = false; if (bugEl) bugEl.hidden = false;
    root.classList.add("has-pen");
    let x = -200, y = -200, bx = -200, by = -200, ang = 0, raf = 0;
    const loop = () => {
      raf = 0;
      const dx = x - bx, dy = y - by, d = Math.hypot(dx, dy);
      if (d > 34) {                       /* stay a little behind the lens */
        const k = Math.min(0.12, (d - 34) / d);
        bx += dx * k; by += dy * k;
        const target = Math.atan2(dy, dx) * 180 / Math.PI + 90;
        let diff = ((target - ang + 540) % 360) - 180; ang += diff * 0.25;
      }
      if (bugEl) bugEl.style.transform = `translate3d(${bx - 10}px, ${by - 12}px, 0) rotate(${ang.toFixed(1)}deg)`;
      if (d > 35) raf = requestAnimationFrame(loop);
    };
    const trail = document.createElement("div");
    trail.className = "sq-trail"; trail.setAttribute("aria-hidden", "true");
    document.body.appendChild(trail);
    const tones = ["#943939", "#ffb38a", "#ffd45c", "#ffb6d3"];
    let lastCell = "", tone = 0;
    const drop = (px, py) => {
      const cx = Math.floor(px / 22), cy = Math.floor(py / 22), key = cx + ":" + cy;
      if (key === lastCell) return;
      lastCell = key;
      const sq = document.createElement("i");
      sq.style.left = (cx * 22 + 5.5) + "px"; sq.style.top = (cy * 22 + 5.5) + "px";
      sq.style.background = tones[tone++ % tones.length];
      sq.addEventListener("animationend", () => sq.remove());
      trail.appendChild(sq);
      if (trail.childElementCount > 40) trail.firstElementChild.remove();
    };
    addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX; y = e.clientY;
      drop(x, y);
      if (bx < -100) { bx = x - 40; by = y + 30; }
      lensEl.style.opacity = "1"; if (bugEl) bugEl.style.opacity = "1";
      lensEl.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      const tgt = e.target instanceof Element ? e.target : null;
      lensEl.classList.toggle("hover", !!(tgt && tgt.closest("a, button, label, summary, [role='button']")));
      lensEl.classList.toggle("looking", !!(tgt && tgt.closest("[data-look]")));
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });
    document.addEventListener("mouseleave", () => { lensEl.style.opacity = "0"; if (bugEl) bugEl.style.opacity = "0"; });
    addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") lensEl.classList.add("press"); });
    addEventListener("pointerup", () => lensEl.classList.remove("press"));
  }

  /* Hero toy: tap the extra buttons away until one clear action is left */
(function () {
  var toy = document.querySelector("[data-toy]");
  if (!toy) return;
  var list = toy.querySelector(".toy-btns");
  var status = toy.querySelector("[data-toy-status]");
  var reset = toy.querySelector("[data-toy-reset]");
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var original = list.innerHTML;
  function left() { return list.querySelectorAll("li:not(.gone)"); }
  function say(t) { status.textContent = t; }
  function finish(li) {
    var b = li.querySelector("button");
    li.classList.add("keep"); toy.classList.add("done");
    b.setAttribute("aria-label", b.textContent);
    say("One clear action left: " + b.textContent + ". Ship it.");
    reset.hidden = false;
  }
  function remove(li) {
    var b = li.querySelector("button"), name = b.textContent;
    li.classList.add("gone"); b.disabled = true;
    var rest = left(), n = rest.length;
    setTimeout(function () { li.hidden = true; }, reduce ? 0 : 420);
    if (n === 1) { finish(rest[0]); rest[0].querySelector("button").focus(); return; }
    say("Removed " + name + ". " + n + " buttons left.");
    var next = rest[0].querySelector("button"); next.focus();
  }
  list.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b || toy.classList.contains("done")) {
      if (b && toy.classList.contains("done")) { toy.classList.remove("cheer"); void toy.offsetWidth; toy.classList.add("cheer"); }
      return;
    }
    remove(b.closest("li"));
  });
  reset.addEventListener("click", function () {
    list.innerHTML = original; toy.classList.remove("done", "cheer"); reset.hidden = true;
    say("6 buttons fighting for attention."); list.querySelector("button").focus();
  });
})();

/* Hobbies: film strip. Hover, focus or tap a frame to pull its print */
(function () {
  var box = document.querySelector("[data-film]");
  if (!box) return;
  var frames = box.querySelectorAll("[data-frame]");
  var shots = box.querySelectorAll("[data-shot]");
  var print = box.querySelector(".film-print");
  var cur = 0;
  function show(n) {
    if (n === cur) return;
    cur = n;
    frames.forEach(function (f, k) { f.setAttribute("aria-pressed", k === n ? "true" : "false"); });
    shots.forEach(function (s, k) { s.hidden = k !== n; s.classList.toggle("pop", k === n); });
    print.setAttribute("data-at", String(n));
  }
  frames.forEach(function (f, k) {
    f.addEventListener("click", function () { show(k); });
    f.addEventListener("focus", function () { show(k); });
    f.addEventListener("mouseenter", function () { show(k); });
  });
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
