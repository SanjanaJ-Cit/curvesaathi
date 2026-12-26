const fs = require("fs"), { build, toGPS } = require("./roads.js");
const road = build([{len:450},{R:60,deg:80},{len:350},{R:110,deg:-70},{len:400},{R:35,deg:120},{len:300},
  {R:400,deg:30},{len:250},{R:80,deg:-95},{len:400}], 10);
const pts = toGPS(road.pts, 2, 0.95, 12345);
fs.writeFileSync("data/demo_road_synthetic.gpx", '<?xml version="1.0"?>\n<gpx version="1.1" creator="CurveSaathi synthetic"><trk><name>SYNTHETIC demo road, not a real place</name><trkseg>\n' +
  pts.map(p => `<trkpt lat="${p.lat.toFixed(7)}" lon="${p.lon.toFixed(7)}"/>`).join("\n") + "\n</trkseg></trk></gpx>\n");
fs.writeFileSync("app/demo.js", "const DEMO=" + JSON.stringify(pts.map(p => ({lat:+p.lat.toFixed(7), lon:+p.lon.toFixed(7)}))) + ";\n");
