// Synthetic roads with known geometry. These are NOT real roads.
const M = 111194.93, LAT0 = 20.3, LON0 = 85.8;
function build(segments, spacing) {
  let x = 0, y = 0, h = 0; const pts = [[0, 0]], curves = []; let s = 0;
  for (const g of segments) {
    const len = g.R ? g.R * Math.abs(g.deg) * Math.PI / 180 : g.len;
    if (g.R) curves.push({ startM: s, endM: s + len, R: g.R });
    const n = Math.max(1, Math.round(len / spacing));
    for (let i = 0; i < n; i++) {
      const d = len / n;
      if (g.R) h += Math.sign(g.deg) * d / g.R / 2;
      x += d * Math.cos(h); y += d * Math.sin(h);
      if (g.R) h += Math.sign(g.deg) * d / g.R / 2;
      pts.push([x, y]);
    }
    s += len;
  }
  return { pts, curves };
}
function rng(seed) { return () => (seed = (seed * 48271) % 2147483647) / 2147483647; }
// GPS error: rho = 0 is independent noise, rho near 1 is slow drift
function toGPS(xy, sigma, rho, seed) {
  const r = rng(seed), gauss = () => Math.sqrt(-2 * Math.log(r())) * Math.cos(2 * Math.PI * r());
  let ex = gauss() * sigma, ey = gauss() * sigma; const k = Math.sqrt(1 - rho * rho) * sigma;
  return xy.map(([x, y]) => {
    ex = rho * ex + k * gauss(); ey = rho * ey + k * gauss();
    return { lat: LAT0 + (y + ey) / M, lon: LON0 + (x + ex) / (M * Math.cos(LAT0 * Math.PI / 180)) };
  });
}
module.exports = { build, toGPS };
