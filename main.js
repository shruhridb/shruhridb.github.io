// Draws the milestone strip chart in the hero from the <ol class="milestones"> list.
// The trace is a fake magnetometer reading: small noise, a jolt at each milestone,
// and a geomagnetic-storm signature (sudden commencement, main phase, recovery)
// for milestones marked data-kind="storm".
(() => {
  const paper = document.querySelector(".strip-paper");
  const list = paper && paper.querySelector(".milestones");
  if (!list) return;

  const SVG = "http://www.w3.org/2000/svg";
  const W = 1200, H = 250;
  const PAD_L = 28, PAD_R = 64;
  const BASE = 132;               // resting pen position
  const ABOVE = { when: 42, label: 59, lead: 67 };
  const BELOW = { lead: 190, when: 208, label: 225 };

  const now = new Date();
  const monthIndex = (y, m) => y * 12 + (m - 1);
  const parse = (s) => {
    if (s === "now") return monthIndex(now.getFullYear(), now.getMonth() + 1);
    const [y, m] = s.split("-").map(Number);
    return monthIndex(y, m || 1);
  };

  const items = [...list.querySelectorAll("li")].map((li, i) => ({
    t: parse(li.dataset.date),
    kind: li.dataset.kind || "tick",
    pos: li.dataset.pos || (i % 2 === 0 ? "above" : "below"),
    when: li.querySelector(".m-when")?.textContent.trim() ?? "",
    label: li.querySelector(".m-label")?.textContent.trim() ?? li.textContent.trim(),
  }));
  if (!items.length) return;

  const startYear = Math.floor(Math.min(...items.map((d) => d.t)) / 12);
  const t0 = monthIndex(startYear, 1);
  const tNow = parse("now");
  const tPen = Math.max(tNow, ...items.map((d) => d.t)); // where the pen sits today
  const t1 = tPen + 2;
  const xOf = (t) => PAD_L + ((t - t0) / (t1 - t0)) * (W - PAD_L - PAD_R);
  const monthW = xOf(t0 + 1) - xOf(t0);
  items.forEach((d) => (d.x = xOf(d.t)));
  const xEnd = xOf(tPen);

  // ----- trace -----
  const noise = (x) =>
    2.1 * Math.sin(x * 0.021 + 1.3) +
    1.3 * Math.sin(x * 0.057 + 0.4) +
    0.9 * Math.sin(x * 0.131 + 2.2) +
    0.6 * Math.sin(x * 0.307 + 0.9) +
    0.35 * Math.sin(x * 0.83 + 1.7);

  const tick = (dx) => {
    if (dx < -6 || dx > 70) return 0;
    const t = dx + 6;
    return -16 * Math.exp(-Math.max(dx, 0) / 9) * Math.sin(t * 0.5);
  };

  const storm = (dx) => {
    if (dx < -12) return 0;
    const sc = -7 * Math.exp(-(((dx - 2) / 4) ** 2));                     // sudden commencement
    const main = dx > 6 ? 48 * (1 - Math.exp(-(dx - 6) / 6)) * Math.exp(-(dx - 6) / 75) : 0;
    return sc + main;                                                       // main phase + recovery
  };

  // A milestone dated "now" is where the pen currently sits, so it gets no jolt.
  const yAt = (x) => {
    let y = BASE + noise(x);
    for (const m of items) {
      if (m.t >= tNow && m.t === tPen) continue;
      y += m.kind === "storm" ? storm(x - m.x) : tick(x - m.x);
    }
    return y;
  };

  const pts = [];
  for (let x = PAD_L; x < xEnd; x += 2.5) pts.push([x, yAt(x)]);
  pts.push([xEnd, yAt(xEnd)]);
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");

  // ----- build svg -----
  const el = (name, attrs = {}, parent) => {
    const n = document.createElementNS(SVG, name);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (parent) parent.appendChild(n);
    return n;
  };

  const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, "aria-hidden": "true", focusable: "false" });

  // grid: one column per month, square cells, a heavier line each January
  const grid = el("g", {}, svg);
  for (let t = t0; t <= t1; t++) {
    const x = xOf(t).toFixed(1);
    el("line", { x1: x, x2: x, y1: 0, y2: H, class: (t - t0) % 12 === 0 ? "g-major" : "g-minor" }, grid);
  }
  for (let y = BASE % monthW; y < H; y += monthW) {
    el("line", { x1: 0, x2: W, y1: y.toFixed(1), y2: y.toFixed(1), class: "g-minor" }, grid);
  }
  for (let yr = startYear; monthIndex(yr, 1) <= t1; yr++) {
    if (monthIndex(yr, 1) > t1 - 3) break; // skip a year that has barely started on the chart
    const x = xOf(monthIndex(yr, 1));
    el("text", { x: (x + 6).toFixed(1), y: 20, class: "g-year" }, grid).textContent = yr;
  }

  // milestones
  const marks = items.map((m) => {
    const g = el("g", { class: "ms" }, svg);
    const ty = yAt(m.x);
    const side = m.pos === "below" ? BELOW : ABOVE;
    const edgeL = m.x - PAD_L < 110, edgeR = W - m.x < 130;
    const anchor = edgeL ? "start" : edgeR ? "end" : "middle";
    const tx = edgeL ? m.x - 6 : edgeR ? m.x + 6 : m.x;

    if (m.pos === "below") el("line", { x1: m.x, x2: m.x, y1: (ty + 7).toFixed(1), y2: side.lead, class: "ms-lead" }, g);
    else el("line", { x1: m.x, x2: m.x, y1: side.lead, y2: (ty - 7).toFixed(1), class: "ms-lead" }, g);
    el("circle", { cx: m.x.toFixed(1), cy: ty.toFixed(1), r: 3.5, class: "ms-dot" }, g);
    el("text", { x: tx.toFixed(1), y: side.when, "text-anchor": anchor, class: "ms-when" }, g).textContent = m.when;
    el("text", { x: tx.toFixed(1), y: side.label, "text-anchor": anchor, class: "ms-label" }, g).textContent = m.label;
    return { g, x: m.x };
  });

  // trace on top of the milestone leaders, revealed left to right through a clip
  const defs = el("defs", {}, svg);
  const clip = el("clipPath", { id: "reveal" }, defs);
  const clipRect = el("rect", { x: 0, y: 0, width: W, height: H }, clip);
  el("path", { d, class: "trace", "clip-path": "url(#reveal)" }, svg);
  const tip = el("circle", { r: 4, class: "pen-tip", cx: xEnd.toFixed(1), cy: yAt(xEnd).toFixed(1) }, svg);
  // keep milestone dots above the trace
  marks.forEach((m) => svg.appendChild(m.g));
  svg.appendChild(tip);

  paper.prepend(svg);
  list.classList.add("sr-only");

  // Let keyboard users scroll the chart when it overflows on narrow screens.
  const syncScrollable = () => {
    const scrollable = paper.scrollWidth > paper.clientWidth + 1;
    if (scrollable) { paper.tabIndex = 0; paper.setAttribute("aria-label", "Milestone chart, scrolls sideways"); }
    else { paper.removeAttribute("tabindex"); paper.removeAttribute("aria-label"); }
  };
  syncScrollable();
  window.addEventListener("resize", syncScrollable);

  // On narrow screens the chart scrolls sideways. Keep the pen in view while it
  // draws, and stop following as soon as the visitor touches the chart.
  let follow = true;
  ["pointerdown", "wheel", "touchstart", "keydown"].forEach((ev) =>
    paper.addEventListener(ev, () => (follow = false), { passive: true, once: true })
  );
  const keepInView = (x) => {
    if (!follow || paper.scrollWidth <= paper.clientWidth + 1) return;
    const px = x * (svg.getBoundingClientRect().width / W);
    paper.scrollLeft = Math.max(0, px - paper.clientWidth * 0.65);
  };

  // ----- one-time draw -----
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) {
    marks.forEach((m) => m.g.classList.add("on"));
    keepInView(xEnd);
    return;
  }

  const DURATION = 2800;
  const ease = (p) => 1 - Math.pow(1 - p, 1.6);
  let startTime = null;
  clipRect.setAttribute("width", PAD_L);

  const frame = (ts) => {
    if (startTime === null) startTime = ts;
    const p = Math.min(1, (ts - startTime) / DURATION);
    const x = PAD_L + ease(p) * (xEnd - PAD_L);
    clipRect.setAttribute("width", x.toFixed(1));
    tip.setAttribute("cx", x.toFixed(1));
    tip.setAttribute("cy", yAt(x).toFixed(1));
    marks.forEach((m) => { if (x >= m.x - 1) m.g.classList.add("on"); });
    keepInView(x);
    if (p < 1) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
})();
