const fs = require("fs"), path = require("path");
const { analyse } = require("../app/engine.js"), { build, toGPS } = require("./roads.js");
const TRIALS = 100, SPACING = 10; // 10 m is about one fix per second at 36 km/h
const rows = [];
for (const [label, sigma, rho] of [["no noise", 0, 0], ["drift 3 m", 3, 0.95], ["drift 5 m", 5, 0.95],
    ["drift 10 m", 10, 0.95], ["jitter 1 m", 1, 0], ["jitter 3 m", 3, 0], ["jitter 5 m", 5, 0]]) {
  for (const R of [30, 60, 100, 300, 0]) {
    const road = build(R ? [{ len: 300 }, { R, deg: 90 }, { len: 300 }] : [{ len: 700 }], SPACING);
    let hit = 0, alarms = 0; const errs = [];
    for (let t = 1; t <= TRIALS; t++) {
      const { curves } = analyse(toGPS(road.pts, sigma, rho, t * 104729 + 13));
      const truth = road.curves[0];
      const match = c => truth && c.startM < truth.endM + 30 && c.startM + c.lengthM > truth.startM - 30;
      const m = curves.filter(match);
      if (m.length) { hit++; errs.push(Math.abs(Math.min(...m.map(c => c.radiusM)) - R) / R * 100); }
      alarms += curves.length - (m.length ? 1 : 0);
    }
    errs.sort((a, b) => a - b);
    rows.push({ noise: label, radius: R || "straight", shouldWarn: R > 0 && R <= 100,
      detectedPct: R ? Math.round(100 * hit / TRIALS) : "",
      medianRadiusErrPct: errs.length ? Math.round(errs[errs.length >> 1]) : "",
      extraAlarmsPerKm: +(alarms / TRIALS / (R ? (600 + R * Math.PI / 2) / 1000 : 0.7)).toFixed(2) });
  }
}
const csv = [Object.keys(rows[0]).join(","), ...rows.map(r => Object.values(r).join(","))].join("\n");
fs.writeFileSync(path.join(__dirname, "../results/evaluation.csv"), csv + "\n");
console.log(csv);
