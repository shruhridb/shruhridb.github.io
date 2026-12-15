// Two drawings, both sized to their container and redrawn on resize:
// 1. The hero flow: checkout attempts pass a risk check and are let through,
//    challenged (OTP or passkey) or declined. Illustrative proportions only.
// 2. The research chart: an illustrative geomagnetic storm (Dst index) with a
//    forecast and its uncertainty band, drawn once when it scrolls into view.
{
  const NS = "http://www.w3.org/2000/svg";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const el = (name, attrs, parent) => {
    const n = document.createElementNS(NS, name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };
  const text = (parent, x, y, str, attrs = {}) => {
    const t = el("text", { x, y, ...attrs }, parent);
    t.textContent = str;
    return t;
  };

  // ---------- 1. Hero flow ----------
  const flowSvg = document.querySelector(".flow svg");
  if (flowSvg) {
    let lanes = null;   // { fr, ch, de } path elements, plus key distances
    let dotsLayer = null;
    let dots = [];
    let running = false, visible = true, last = 0, spawnClock = 0, rafId = 0;

    const draw = () => {
      const W = flowSvg.clientWidth, H = flowSvg.clientHeight;
      if (!W || !H) return;
      flowSvg.replaceChildren();
      flowSvg.setAttribute("viewBox", `0 0 ${W} ${H}`);

      const narrow = W < 620;
      const yMid = H * 0.52, yTop = H * 0.16, yBot = H * 0.86;
      const xIn = 6, xRisk = W * (narrow ? 0.3 : 0.27), xGate = W * 0.62, xOut = W - 6;
      const xDecl = W * (narrow ? 0.66 : 0.6);
      const r = Math.min(70, W * 0.07);

      const g = el("g", {}, flowSvg);
      const fr = el("path", { class: "lane", d:
        `M${xIn} ${yMid}L${xRisk} ${yMid}C${xRisk + r} ${yMid} ${xRisk + r} ${yTop} ${xRisk + 2 * r} ${yTop}` +
        `L${xOut - 2 * r} ${yTop}C${xOut - r} ${yTop} ${xOut - r} ${yMid} ${xOut} ${yMid}` }, g);
      const ch = el("path", { class: "lane", d: `M${xIn} ${yMid}L${xOut} ${yMid}` }, g);
      const de = el("path", { class: "lane", d:
        `M${xIn} ${yMid}L${xRisk} ${yMid}C${xRisk + r} ${yMid} ${xRisk + r} ${yBot} ${xRisk + 2 * r} ${yBot}L${xDecl} ${yBot}` }, g);

      dotsLayer = el("g", {}, flowSvg);

      const nodes = el("g", {}, flowSvg);
      el("circle", { class: "node", cx: xIn, cy: yMid, r: 5 }, nodes);
      el("circle", { class: "node", cx: xRisk, cy: yMid, r: 6 }, nodes);
      el("rect", { class: "gate", x: xGate - 6, y: yMid - 6, width: 12, height: 12, rx: 3 }, nodes);
      el("circle", { class: "node", cx: xOut, cy: yMid, r: 6 }, nodes);
      el("circle", { class: "stop", cx: xDecl, cy: yBot, r: 5 }, nodes);

      text(nodes, xIn, narrow ? yMid + 28 : yMid - 18, "Checkout");
      text(nodes, xRisk - 12, yMid - 14, "Risk check", { "text-anchor": "end" });
      if (!narrow) text(nodes, xRisk - 12, yMid + 24, "ML fraud signals", { "text-anchor": "end", class: "sub" });
      text(nodes, (xRisk + xOut) / 2 + r * 0.2, yTop - 14, "Frictionless", { "text-anchor": "middle" });
      text(nodes, xGate, yMid - 18, "Challenge", { "text-anchor": "middle" });
      text(nodes, xGate, yMid + 28, "OTP or passkey", { "text-anchor": "middle", class: "sub" });
      text(nodes, xOut, yMid + 28, "Approved", { "text-anchor": "end" });
      text(nodes, xDecl + 14, yBot + 4, "Declined");

      lanes = {
        fr: { path: fr, len: fr.getTotalLength() },
        ch: { path: ch, len: ch.getTotalLength(), gateAt: xGate - xIn },
        de: { path: de, len: de.getTotalLength() },
        riskAt: xRisk - xIn,
        speed: Math.max(90, W / 5.5),
      };
      dots = [];

      if (reduce) {
        // A still frame: a few dots placed along each lane.
        const place = (lane, cls, fracs) => fracs.forEach((f) => {
          const p = lanes[lane].path.getPointAtLength(lanes[lane].len * f);
          el("circle", { class: `dot ${f * lanes[lane].len > lanes.riskAt ? cls : ""}`, cx: p.x, cy: p.y, r: 3 }, dotsLayer);
        });
        place("fr", "", [0.08, 0.2, 0.42, 0.55, 0.7, 0.86]);
        place("ch", "ch", [0.5, 0.61, 0.8]);
        place("de", "de", [0.83]);
      }
    };

    const pickLane = () => {
      const u = Math.random();
      return u < 0.78 ? "fr" : u < 0.95 ? "ch" : "de";
    };

    const step = (ts) => {
      rafId = 0;
      if (!running) return;
      const dt = Math.min(0.05, (ts - (last || ts)) / 1000);
      last = ts;

      spawnClock -= dt;
      if (spawnClock <= 0 && dots.length < 40) {
        spawnClock = 0.22 + Math.random() * 0.25;
        const lane = pickLane();
        dots.push({ lane, s: 0, hold: lane === "ch" ? 0.7 : 0, node: el("circle", { class: "dot", r: 3 }, dotsLayer) });
      }

      for (const d of dots) {
        const L = lanes[d.lane];
        if (d.lane === "ch" && d.s >= L.gateAt && d.hold > 0) d.hold -= dt;
        else d.s += lanes.speed * dt;
        const p = L.path.getPointAtLength(Math.min(d.s, L.len));
        d.node.setAttribute("cx", p.x.toFixed(1));
        d.node.setAttribute("cy", p.y.toFixed(1));
        if (d.s > lanes.riskAt && !d.colored) {
          d.colored = true;
          if (d.lane !== "fr") d.node.classList.add(d.lane);
        }
        if (d.lane === "de") {
          const left = L.len - d.s;
          if (left < 40) d.node.setAttribute("opacity", Math.max(0, left / 40).toFixed(2));
        }
      }
      dots = dots.filter((d) => {
        if (d.s >= lanes[d.lane].len) { d.node.remove(); return false; }
        return true;
      });

      rafId = requestAnimationFrame(step);
    };

    const start = () => {
      if (reduce || running || !visible || document.hidden) return;
      running = true; last = 0;
      rafId = requestAnimationFrame(step);
    };
    const stop = () => { running = false; if (rafId) cancelAnimationFrame(rafId); rafId = 0; };

    draw();
    const flowResize = new ResizeObserver(() => { stop(); draw(); start(); });
    flowResize.observe(flowSvg);
    const flowSeen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? start() : stop(); });
    flowSeen.observe(flowSvg);
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
  }

  // ---------- 2. Storm chart ----------
  const stormSvg = document.querySelector(".storm svg");
  if (stormSvg) {
    // Hours 0..72. Quiet day, sudden commencement near 18h, main phase to ~28h, slow recovery.
    const dst = (t) => {
      const quiet = -8 + 3 * Math.sin(t * 0.9) + 2 * Math.sin(t * 2.3 + 1);
      const sc = 22 * Math.exp(-(((t - 18) / 1.6) ** 2));
      const main = t > 19 ? -190 * (1 - Math.exp(-(t - 19) / 3.2)) * Math.exp(-(t - 19) / 16) : 0;
      return quiet + sc + main;
    };
    const fc = (t) => 0.92 * dst(t - 0.8) + 2;                  // forecast: a little late and shallow
    const sigma = (t) => 6 + 26 * Math.exp(-(((t - 26) / 8) ** 2)); // widest around the main phase

    let revealed = false, clipRect = null, W = 0;

    const draw = () => {
      W = stormSvg.clientWidth;
      const H = stormSvg.clientHeight;
      if (!W || !H) return;
      stormSvg.replaceChildren();
      stormSvg.setAttribute("viewBox", `0 0 ${W} ${H}`);

      const top = 28, bottom = H - 28, left = 36, right = W - 8;
      const tMax = 72, yMin = -190, yMax = 30;
      const X = (t) => left + (t / tMax) * (right - left);
      const Y = (v) => top + ((yMax - v) / (yMax - yMin)) * (bottom - top);

      const grid = el("g", {}, stormSvg);
      el("line", { class: "zero", x1: left, x2: right, y1: Y(0), y2: Y(0) }, grid);
      text(grid, left - 8, Y(0) + 4, "0", { class: "tick", "text-anchor": "end" });
      text(grid, left - 8, Y(-150) + 4, "−150", { class: "tick", "text-anchor": "end" });
      text(grid, left, top - 12, "Dst index (nT)", { class: "tick" });
      [0, 24, 48, 72].forEach((h) => text(grid, X(h), H - 6, `${h}h`, { class: "tick", "text-anchor": h === 0 ? "start" : h === 72 ? "end" : "middle" }));

      const ts = [];
      for (let t = 0; t <= tMax; t += 0.25) ts.push(t);
      const line = (f) => ts.map((t, i) => `${i ? "L" : "M"}${X(t).toFixed(1)} ${Y(f(t)).toFixed(1)}`).join("");
      const band =
        ts.map((t, i) => `${i ? "L" : "M"}${X(t).toFixed(1)} ${Y(fc(t) + sigma(t)).toFixed(1)}`).join("") +
        ts.slice().reverse().map((t) => `L${X(t).toFixed(1)} ${Y(fc(t) - sigma(t)).toFixed(1)}`).join("") + "Z";

      const defs = el("defs", {}, stormSvg);
      const clip = el("clipPath", { id: "storm-clip" }, defs);
      clipRect = el("rect", { x: 0, y: 0, width: revealed || reduce ? W : left, height: H }, clip);

      const plot = el("g", { "clip-path": "url(#storm-clip)" }, stormSvg);
      el("path", { class: "band", d: band }, plot);
      el("path", { class: "fc", d: line(fc) }, plot);
      el("path", { class: "obs", d: line(dst) }, plot);

      // In-place labels sit in the open space beside each series.
      text(plot, X(1), Y(dst(1)) + 26, "Observed", { class: "lab" });
      text(plot, X(38), Y(-95), "Forecast with uncertainty band", { class: "lab fcl" });
      text(stormSvg, right, top - 12, "Illustrative", { class: "note", "text-anchor": "end" });
    };

    const reveal = () => {
      if (revealed) return;
      revealed = true;
      if (reduce || !clipRect) { clipRect && clipRect.setAttribute("width", W); return; }
      const t0 = performance.now(), dur = 1600;
      const from = Number(clipRect.getAttribute("width"));
      const tick = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        const e = 1 - Math.pow(1 - p, 2);
        clipRect.setAttribute("width", (from + (W - from) * e).toFixed(1));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    draw();
    const stormResize = new ResizeObserver(draw);
    stormResize.observe(stormSvg);
    const stormSeen = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { reveal(); stormSeen.disconnect(); }
    }, { threshold: 0.4 });
    stormSeen.observe(stormSvg);
  }
}
