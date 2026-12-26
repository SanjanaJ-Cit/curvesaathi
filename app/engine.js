/* CurveGuard engine: GPS track -> sharp curves, advisory speed, warning point.
   One file, no dependencies; used by the web app and by the tests. */
(function (root) {
  const DEF = { approach: 70, e: 0.04, f: 0.15, react: 2.5, decel: 2.0,
                step: 5, window: 40, smooth: 3, tight: 80, shortWindow: 20, minDrop: 10, minLen: 20 };
  const R_EARTH = 6371000, rad = d => d * Math.PI / 180;

  function toXY(pts) {
    const o = pts[0], k = Math.cos(rad(o.lat));
    return pts.map(p => ({ x: rad(p.lon - o.lon) * R_EARTH * k, y: rad(p.lat - o.lat) * R_EARTH }));
  }
  function resample(p, step) {
    const out = [p[0]]; let need = step;
    for (let i = 1; i < p.length; i++) {
      let a = p[i - 1]; const b = p[i]; let d = Math.hypot(b.x - a.x, b.y - a.y);
      while (d >= need) {
        const t = need / d;
        a = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
        out.push(a); d -= need; need = step;
      }
      need -= d;
    }
    return out;
  }
  function smooth(p, n) {
    return p.map((_, i) => {
      const k = Math.min(n, i, p.length - 1 - i); let x = 0, y = 0;
      for (let j = i - k; j <= i + k; j++) { x += p[j].x; y += p[j].y; }
      return { x: x / (2 * k + 1), y: y / (2 * k + 1) };
    });
  }
  // radius of the circle through three points (Infinity if in line)
  function circumradius(a, b, c) {
    const ab = Math.hypot(b.x - a.x, b.y - a.y), bc = Math.hypot(c.x - b.x, c.y - b.y),
          ca = Math.hypot(a.x - c.x, a.y - c.y);
    const cross = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    return Math.abs(cross) < 1e-9 ? Infinity : (ab * bc * ca) / (2 * Math.abs(cross));
  }
  // V = sqrt(127 R (e+f)), V in km/h, R in m
  const safeSpeed = (R, c) => Math.sqrt(127 * R * (c.e + c.f));
  function warnDistance(vFrom, vTo, c) {
    const a = vFrom / 3.6, b = Math.min(vTo, vFrom) / 3.6;
    return a * c.react + (a * a - b * b) / (2 * c.decel);
  }
  function analyse(points, options) {
    const c = Object.assign({}, DEF, options);
    if (points.length < 3) return { path: [], curves: [], cfg: c };
    const raw = resample(toXY(points), c.step);
    const path = smooth(raw, c.smooth), fine = smooth(raw, 2);
    const sw = Math.round(c.shortWindow / c.step);
    const w = Math.round(c.window / c.step);
    const radius = path.map((p, i) =>
      (i < w || i >= path.length - w) ? Infinity : circumradius(path[i - w], p, path[i + w]));
    const sharp = radius.map(R => safeSpeed(R, c) <= c.approach - c.minDrop);
    const runs = [];
    for (let i = 0; i < path.length; i++) {
      if (!sharp[i]) continue;
      const last = runs[runs.length - 1];
      if (last && (i - last.end) * c.step <= 40) last.end = i; else runs.push({ start: i, end: i });
    }
    const curves = runs.filter(r => (r.end - r.start) * c.step >= c.minLen).map((r, n) => {
      const rs = radius.slice(r.start, r.end + 1).filter(isFinite).sort((a, b) => a - b);
      let R = rs[Math.floor(rs.length * 0.25)];
      // tight bends: the long window over-reads the radius, so re-measure with a short one
      if (R < c.tight) {
        const short = [];
        for (let i = Math.max(sw, r.start); i <= Math.min(r.end, fine.length - 1 - sw); i++)
          short.push(circumradius(fine[i - sw], fine[i], fine[i + sw]));
        short.sort((a, b) => a - b);
        if (short.length) R = Math.min(R, short[Math.floor(short.length * 0.25)]);
      }
      const v = Math.max(15, 5 * Math.floor(safeSpeed(R, c) / 5));
      const startM = r.start * c.step, dist = warnDistance(c.approach, v, c);
      return { id: n + 1, start: r.start, end: r.end, startM, lengthM: (r.end - r.start) * c.step,
               radiusM: Math.round(R), advisory: v, drop: c.approach - v,
               warnAtM: Math.max(0, Math.round(startM - dist)), warnDistM: Math.round(dist) };
    });
    return { path, curves, cfg: c };
  }
  const api = { analyse, safeSpeed, warnDistance, circumradius, DEF };
  if (typeof module !== "undefined") module.exports = api; else root.CurveGuard = api;
})(this);
