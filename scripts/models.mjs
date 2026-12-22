// Dựng models/phim.sculta bằng sculta rồi gói lưới thành app/models.gen.json cho app/solid.ts.
// Mỗi khối: v = toạ độ đỉnh [x, y, z, …], f = các mặt đa giác (chỉ số đỉnh),
// e = các cạnh [đỉnh a, đỉnh b, mặt 1, mặt 2, gấp gắt 0/1, …]; cạnh giữa hai mặt đồng phẳng thì bỏ.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url)), tmp = mkdtempSync(join(tmpdir(), "sculta-")), obj = join(tmp, "phim.obj");
execFileSync(process.execPath, [join(root, "node_modules/sculta-3d/bin/sculta.mjs"), "eval", "--strict", "--scene", "--out", obj, join(root, "models/phim.sculta")], { stdio: ["ignore", "ignore", "inherit"] });

const all = [], out = {};
let cur;
for (const line of readFileSync(obj, "utf8").split("\n")) {
  const [k, ...a] = line.trim().split(/\s+/);
  if (k === "o") out[a[0]] = cur = { v: [], f: [], e: [], map: new Map() };
  else if (k === "v") all.push(a.map(Number));
  else if (k === "f") cur.f.push(a.map((s) => {
    const g = parseInt(s) - 1; // chỉ số đỉnh trong file OBJ đếm chung cho mọi khối
    if (!cur.map.has(g)) { cur.map.set(g, cur.v.length / 3); cur.v.push(...all[g].map((n) => +n.toFixed(3))); }
    return cur.map.get(g);
  }));
}
rmSync(tmp, { recursive: true });

for (const [name, m] of Object.entries(out)) {
  // pháp tuyến từng mặt (Newell), rồi ghép cạnh chung của hai mặt
  const nor = m.f.map((f) => {
    let x = 0, y = 0, z = 0;
    f.forEach((a, i) => { const b = f[(i + 1) % f.length], [ax, ay, az] = m.v.slice(a * 3, a * 3 + 3), [bx, by, bz] = m.v.slice(b * 3, b * 3 + 3); x += (ay - by) * (az + bz); y += (az - bz) * (ax + bx); z += (ax - bx) * (ay + by); });
    const l = Math.hypot(x, y, z) || 1;
    return [x / l, y / l, z / l];
  });
  const edges = new Map();
  m.f.forEach((f, fi) => f.forEach((a, i) => { const b = f[(i + 1) % f.length], key = a < b ? `${a},${b}` : `${b},${a}`; edges.set(key, [...(edges.get(key) ?? []), fi]); }));
  for (const [key, fs] of edges) {
    if (fs.length !== 2) throw new Error(`${name}: cạnh ${key} thuộc ${fs.length} mặt, lưới không kín`);
    const dot = nor[fs[0]][0] * nor[fs[1]][0] + nor[fs[0]][1] * nor[fs[1]][1] + nor[fs[0]][2] * nor[fs[1]][2];
    if (dot < 0.9995) m.e.push(...key.split(",").map(Number), fs[0], fs[1], dot < 0.85 ? 1 : 0);
  }
  delete m.map;
}
writeFileSync(join(root, "app/models.gen.json"), JSON.stringify(out));
console.log(`${Object.keys(out).length} khối, ${Object.values(out).reduce((n, m) => n + m.f.length, 0)} mặt → app/models.gen.json`);
