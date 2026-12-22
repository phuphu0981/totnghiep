// Hình khối dựng sẵn bằng code: nhân vật chibi, cây, hoa, nhà cối xay, đầm sen, diều. Không dùng file model nào.
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { mood } from "./sky.ts";
import type { Ears, Look } from "./guest.ts";
import { drip, lathe as turned, vn } from "./rock.ts";
import type { Grove } from "./sky.ts";
import { BENCH, DOCK, HOUSE, PATHS, POND, R, RAIL, WALK, SEAT, SIGN, TOWER, TREES, WATER, SPRINGS, edge, gully, height, inHouse, pathDist, rng, shore, smooth, trail, type P } from "./map.ts";

export const lam = (color: T.ColorRepresentation, o: T.MeshLambertMaterialParameters = {}) => new T.MeshLambertMaterial({ color, ...o });
export const clock = { uT: { value: 0 }, uP: { value: new T.Vector3() }, uG: { value: 0 } }; // giờ, chỗ người chơi, sức gió giật; dùng chung cho mọi shader gió
export const dim = { leaf: lam("#fff") as T.Material & { color: T.Color }, glass: [] as T.MeshLambertMaterial[] }; // đổi theo ngày đêm: màu tán lá, cửa kính sáng đèn

export type V = [number, number, number];
type Item = { p: V; r?: V; s?: V | number; c?: T.Color };
export function put(parent: T.Object3D, geo: T.BufferGeometry, mat: T.Material | string, p: V = [0, 0, 0], r: V = [0, 0, 0], s: V | number = 1) {
  const m = new T.Mesh(geo, typeof mat === "string" ? lam(mat) : mat);
  m.position.set(...p);
  m.rotation.set(...r);
  if (typeof s === "number") m.scale.setScalar(s); else m.scale.set(...s);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
export const ball = new T.SphereGeometry(1, 24, 18);
export const box = new T.BoxGeometry(1, 1, 1);
export const rod = new T.CylinderGeometry(1, 1, 1, 12);

// ---- cỏ và hoa: rạp theo gió và né chân người chơi
function swaying(tall: number, m: T.Material = lam("#fff", { vertexColors: true, side: T.DoubleSide })) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, clock);
    s.vertexShader = "uniform float uT, uG; uniform vec3 uP;\n" + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      vec3 ip = instanceMatrix[3].xyz;
      float k = clamp(position.y / ${tall.toFixed(2)}, 0., 1.); k *= k;
      vec2 away = ip.xz - uP.xz;
      float near = smoothstep(.95, .1, length(away)) * step(abs(ip.y - uP.y), .9);
      float w = sin(uT * 1.5 + ip.x * .32 + ip.z * .22) * .6 + sin(uT * 2.9 + ip.x * 1.1) * .2;
      vec3 off = vec3(w * .16, -near * .22, w * .07) + uG * vec3(.5 + .2 * sin(uT * 9. - ip.x * .9), -.15, .12 + .1 * sin(uT * 7. + ip.z)) + vec3(away.x, 0., away.y) / max(length(away), .05) * near * .4;
      mat3 tilt = mat3(instanceMatrix);
      transformed += (off * k * tilt) / vec3(dot(tilt[0], tilt[0]), dot(tilt[1], tilt[1]), dot(tilt[2], tilt[2]));`);
    // mặt sau của lá vẫn sáng như mặt trước, không thì cỏ lốm đốm đen
    s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "float faceDirection = 1.;\nvec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;")
      .replace("#include <color_fragment>", "diffuseColor.rgb *= max(vColor.rgb, vec3(.05, .12, .03));") /* lá bé hơn một điểm ảnh bị ngoại suy màu ra âm, thành chấm đen */;
  };
  return m;
}
// tô màu đỉnh cho một khối để gộp nhiều khối vào một lần vẽ; up: pháp tuyến hướng lên cho sáng đều
function tint(g: T.BufferGeometry, color: string, up = false) {
  const n = g.index ? g.toNonIndexed() : g, c = new T.Color(color), k = n.attributes.position.count;
  n.deleteAttribute("uv");
  n.setAttribute("color", new T.Float32BufferAttribute(Array.from({ length: k * 3 }, (_, i) => c.toArray()[i % 3]), 3));
  if (up) n.setAttribute("normal", new T.Float32BufferAttribute(Array.from({ length: k * 3 }, (_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  return n;
}
const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler();
/** Lớp phủ mềm cho nhân vật, tàu, xe Noel: viền sáng nhẹ theo màu trời (như vải nhung, sơn mờ), mặt trên sáng hơn mặt dưới một chút. Bớt cảm giác nhựa. */
export function soften(root: T.Object3D, rim = 0.22) {
  const seen = new Set<T.Material>();
  root.traverse((o) => {
    if (!(o instanceof T.Mesh) || !(o.material instanceof T.MeshLambertMaterial) || seen.has(o.material) || o.material.onBeforeCompile.toString().includes("uG")) return;
    seen.add(o.material);
    o.material.onBeforeCompile = (s) => {
      s.uniforms.rimTint = mood.lit; s.uniforms.rimK = { value: rim };
      s.fragmentShader = "uniform vec3 rimTint; uniform float rimK;\n" + s.fragmentShader.replace("#include <opaque_fragment>", `vec3 nv = normalize(normal);
        outgoingLight *= .95 + .09 * nv.y;
        outgoingLight += rimTint * pow(1. - abs(dot(nv, normalize(vViewPosition))), 2.6) * rimK;
        #include <opaque_fragment>`);
    };
    o.material.customProgramCacheKey = () => `soft${rim}`;
  });
  return root;
}
/** Tán cây nghiêng theo gió giật: chỗ càng cao càng ngả theo chiều gió. */
function windy<M extends T.Material>(mat: M) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, clock);
    s.vertexShader = "uniform float uT, uG;\n" + s.vertexShader.replace("#include <project_vertex>", `vec4 mvPosition = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
      #endif
      float lean = uG * max(mvPosition.y - 1.4, 0.) * (.13 + .05 * sin(uT * 4. + mvPosition.z * .3));
      mvPosition.xz += vec2(lean, lean * .3);
      mvPosition = modelViewMatrix * mvPosition;
      gl_Position = projectionMatrix * mvPosition;`);
  };
  return mat;
}
function scatter(geo: T.BufferGeometry, mat: T.Material, items: Item[], cast = false) {
  const m = new T.InstancedMesh(geo, mat, items.length);
  items.forEach(({ p, r = [0, 0, 0], s = 1, c }, i) => {
    M.compose(new T.Vector3(...p), Q.setFromEuler(E.set(...r)), typeof s === "number" ? new T.Vector3(s, s, s) : new T.Vector3(...s));
    m.setMatrixAt(i, M);
    if (c) m.setColorAt(i, c);
  });
  m.castShadow = cast;
  m.receiveShadow = true;
  m.frustumCulled = false;
  return m;
}
// rải nhiều: chia ô 12 đơn vị để ô nào ngoài tầm nhìn thì khỏi vẽ
function field(geo: T.BufferGeometry, mat: T.Material, items: Item[]) {
  const g = new T.Group(), cells = new Map<string, Item[]>();
  for (const it of items) { const k = `${Math.floor(it.p[0] / 12)},${Math.floor(it.p[2] / 12)}`; const c = cells.get(k); if (c) c.push(it); else cells.set(k, [it]); }
  for (const c of cells.values()) { const m = scatter(geo, mat, c); m.frustumCulled = true; g.add(m); }
  return g;
}
const bare = (x: number, z: number) => gully(x, z) > 0.05 || shore(x, z) < 0.5 || inHouse(x, z, 0.1) || Math.hypot(x - TOWER.x, z - TOWER.z) < TOWER.r; // chỗ không mọc gì

function tuft() {
  const pos: number[] = [], col: number[] = [], lo = new T.Color("#539232"), hi = new T.Color("#abd163"), mid = lo.clone().lerp(hi, 0.5);
  for (let b = 0; b < 4; b++) { // một cụm bốn lá
    const a = b * 1.7, x = Math.cos(a * 2) * 0.12, z = Math.sin(a * 2) * 0.12, w = 0.027, h = 0.32 + 0.1 * ((b * 7) % 4) / 3, cx = Math.cos(a) * w, cz = Math.sin(a) * w, lx = Math.sin(a) * 0.1, lz = Math.cos(a) * 0.1;
    const L: V = [x - cx, 0, z - cz], Rr: V = [x + cx, 0, z + cz], l2: V = [x - cx * 0.7 + lx * 0.4, h * 0.55, z - cz * 0.7 + lz * 0.4], r2: V = [x + cx * 0.7 + lx * 0.4, h * 0.55, z + cz * 0.7 + lz * 0.4], top: V = [x + lx, h, z + lz];
    pos.push(...L, ...Rr, ...r2, ...L, ...r2, ...l2, ...l2, ...r2, ...top);
    for (const c of [lo, lo, mid, lo, mid, mid, mid, mid, hi]) col.push(c.r, c.g, c.b);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  return g;
}
function grass(count: number) {
  const rnd = rng(7), g = tuft(), items: Item[] = [];
  while (items.length < count) {
    const a = rnd() * 6.283, d = Math.sqrt(rnd()) * (R + 17.5), x = Math.cos(a) * d, z = Math.sin(a) * d;
    const over = d - edge(-a); // cỏ thưa dần ra tới chỗ mép bo tròn
    if (over > 1.1 || (over > -2.5 && rnd() < (over + 2.5) / 3.8) || Math.abs(d - RAIL.r) < 1.1 || bare(x, z) || pathDist(x, z) < 0.62 + rnd() * 0.3) continue;
    const s = 0.75 + rnd() * 0.55, warm = 0.5 + 0.5 * Math.sin(x * 0.35 + 2 * Math.sin(z * 0.23));
    items.push({ p: [x, (over > 0 ? height(Math.cos(a) * edge(-a), Math.sin(a) * edge(-a)) - 0.35 - 1.5 + Math.sqrt(2.25 - over * over) : height(x, z)) - 0.03, z] as V, r: [0, rnd() * 6.283, 0] as V, s: [s, s * (0.8 + rnd() * 0.5), s] as V, c: new T.Color().setHSL(0.17 + 0.07 * (1 - warm), 0.45, 0.82 + rnd() * 0.12) });
  }
  return field(g, swaying(0.45), items);
}

function blossom(petal: string, core: string, n: number, len: number, wide: number, stem: number, coreR: number, tilt = 0.35) {
  const parts = [tint(new T.CylinderGeometry(0.012, 0.016, stem, 3, 1, true).translate(0, stem / 2, 0), "#4f9a35", true)];
  const head: T.BufferGeometry[] = [];
  for (let i = 0; i < n; i++) head.push(tint(new T.CircleGeometry(1, 6).rotateX(-Math.PI / 2).scale(len / 2, 1, wide / 2).translate(len / 2 + coreR * 0.5, 0, 0).rotateZ(0.18).rotateY((i / n) * 6.283), petal, true));
  head.push(tint(new T.SphereGeometry(coreR, 7, 4).scale(1, 0.6, 1), core, true));
  for (const h of head) parts.push(h.rotateX(tilt).translate(0, stem, 0));
  parts.forEach((p) => p.setAttribute("normal", new T.Float32BufferAttribute(Array.from({ length: p.attributes.position.count * 3 }, (_, i) => (i % 3 === 1 ? 1 : 0)), 3)));
  return mergeGeometries(parts);
}
function flowers(few: boolean) {
  const g = new T.Group(), rnd = rng(21), mat = swaying(0.45);
  // mỗi màu vài luống (tâm, bán kính), thêm ít bông lẻ rải khắp đồng
  const beds: [string, string, [number, number, number][]][] = [
    ["#ff9ec6", "#ffd84d", [[-5, 10, 3], [5, 12.5, 2.6], [-8.5, 0, 2.4], [2, -11, 2.2]]],
    ["#ffffff", "#ffcf3a", [[4.8, 9, 2.6], [-6, 4.5, 2.8], [-1, -15, 2.5], [-14, 8, 2.6], [5, 18, 2.4]]],
    ["#b79cf2", "#ffe27a", [[-11, 4, 3], [-9, -6, 2.6], [9, 14, 3], [-5, 17, 2.6], [5.5, -11, 2]]],
    ["#ffd93f", "#f2a51f", [[-13, 0, 2.2], [-9.5, 9, 2], [14, 6.5, 2], [10, -13.5, 2.2]]],
    ["#6f8ff0", "#fff3b0", [[-17, -1, 2.2], [1.5, 20, 2.4], [-2.2, -0.5, 1.2]]],
  ];
  for (const [petal, core, spots] of beds) {
    const items: Item[] = [], density = few ? 11 : 23;
    const add = (x: number, z: number) => {
      if (!bare(x, z) && pathDist(x, z) > 0.85 && Math.abs(Math.hypot(x, z) - RAIL.r) > 1.2) items.push({ p: [x, height(x, z) - 0.02, z] as V, r: [0, rnd() * 6.283, 0] as V, s: 0.8 + rnd() * 0.55 });
    };
    for (const [x, z, r] of spots) for (let i = 0; i < r * r * density; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * r * (0.75 + 0.35 * Math.sin(a * 3 + x)); add(x + Math.cos(a) * d * 1.25, z + Math.sin(a) * d); }
    for (let i = 0; i < 130; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * (R + 12); add(Math.cos(a) * d, Math.sin(a) * d); }
    g.add(field(blossom(petal, core, 6, 0.082, 0.07, 0.43, 0.03), mat, items));
  }
  // hoa hướng dương trước nhà và quanh cối xay, chừa lối vào cửa
  const sun = [-8.6, -8, -7.4, -6.8, -6.2, -2.9, -2.3, -1.7, -1.1, -12.4, -11.6, -10.8, -10, -9.3].map((x, i) => {
    const z = x < -9 ? TOWER.z + Math.sqrt(Math.max(0, 7 - (x - TOWER.x) ** 2)) : HOUSE.z + HOUSE.d / 2 + 0.35 + 0.2 * (i % 2);
    return { p: [x, height(x, z) - 0.05, z] as V, r: [0, (rnd() - 0.5) * 0.7, 0] as V, s: 0.85 + rnd() * 0.35 };
  });
  g.add(scatter(blossom("#ffc928", "#6b3f1d", 13, 0.2, 0.12, 1.25, 0.15, 1.15), swaying(1.5), sun, true));
  return g;
}

// ---- cây: lõi tròn bọc một lớp lá nhọn, ba bậc màu sáng dần về phía nắng như tranh
export const SUN = new T.Vector3(-0.55, 0.75, 0.42).normalize();
const LEAVES = { green: ["#1f6f5c", "#3f9a3c", "#7ccb3d"], lime: ["#4f9d45", "#86c440", "#c3e650"], pink: ["#c9688f", "#f397b6", "#ffd0dc"] };
const turnTo = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
/** Vật liệu cho đảo xa: màu theo tán lá, tự tan vào trời như đảo nên không ăn sương của đảo chính. */
const afar = (o: T.MeshBasicMaterialParameters = {}) => { const m = new T.MeshBasicMaterial({ side: T.DoubleSide, fog: false, ...o }); m.color = dim.leaf.color; return m; };
function planter(rnd: () => number, dense: number, foliage?: T.Material) {
  const g = new T.Group(), leaves: Item[] = [], cores: Item[] = [], trunks: Item[] = [];
  const blob = (x: number, y: number, z: number, r: number, kind: keyof typeof LEAVES) => {
    const pal = LEAVES[kind].map((c) => new T.Color(c));
    cores.push({ p: [x, y, z] as V, s: r * 0.93, c: pal[0].clone().lerp(pal[1], 0.75) });
    for (let i = 0; i < r * r * dense; i++) {
      const u = rnd() * 2 - 1, a = rnd() * 6.283, q = Math.sqrt(1 - u * u), n = new T.Vector3(q * Math.cos(a), u, q * Math.sin(a));
      const lit = n.dot(SUN) + (rnd() - 0.5) * 0.2, c = pal[lit > 0.5 ? 2 : lit > -0.1 ? 1 : 0].clone().offsetHSL(0, 0, (rnd() - 0.5) * 0.035);
      // lá áp theo mặt cầu, hơi vểnh ra ngoài
      E.setFromQuaternion(Q.setFromUnitVectors(new T.Vector3(0, 0, 1), n).multiply(new T.Quaternion().setFromEuler(new T.Euler(-0.5, 0, rnd() * 6.283, "ZXY"))));
      leaves.push({ p: [x + n.x * r, y + n.y * r, z + n.z * r] as V, r: [E.x, E.y, E.z] as V, s: 0.95 + rnd() * 0.55, c });
    }
  };
  /** Trồng một cây cao cỡ `s`, gốc ở độ cao `y`. */
  const tree = (x: number, y: number, z: number, s: number, kind: keyof typeof LEAVES) => {
    const top = y + 3.4 * s;
    trunks.push({ p: [x, y + 1.4 * s, z] as V, r: [0, rnd() * 6, 0] as V, s: [s, s, s] as V });
    blob(x, top, z, 1.65 * s, kind);
    for (let i = 0, o = rnd() * 6; i < 4; i++) blob(x + Math.cos(o + i * 1.57) * 1.25 * s, top - (0.15 + rnd() * 0.5) * s, z + Math.sin(o + i * 1.57) * 1.25 * s, (0.95 + rnd() * 0.3) * s, kind);
  };
  const done = () => {
    const leaf = new T.ShapeGeometry(new T.Shape([[0, -0.2], [0.11, -0.04], [0.09, 0.1], [0, 0.26], [-0.09, 0.1], [-0.11, -0.04]].map(([x, y]) => new T.Vector2(x, y))));
    g.add(field(leaf, foliage ?? dim.leaf, leaves), scatter(new T.SphereGeometry(1, 14, 10), windy(lam("#fff")), cores, true), scatter(new T.CylinderGeometry(0.16, 0.34, 3, 8), lam("#6e4430"), trunks, true));
    return g;
  };
  return { blob, tree, done };
}
function trees(few: boolean) {
  dim.leaf = windy(new T.MeshBasicMaterial({ side: T.DoubleSide }));
  const rnd = rng(5), { blob, tree, done } = planter(rnd, few ? 55 : 95);
  const all = [...TREES];
  for (let i = 0; i < 34; i++) { // vành cây ngoài đường tàu, chừa mấy khoảng trống nhìn ra biển mây
    const a = (i / 34) * 6.283 + rnd() * 0.12, d = RAIL.r + 3.4 + rnd() * 3, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (Math.sin(a * 2.5 + 1.1) < 0.35 && Math.abs(turnTo(a, -1.3)) > 0.45 && SPRINGS.every(([s]) => Math.abs(turnTo(a, s)) > 0.17)) all.push([x, z, 0.85 + rnd() * 0.5, rnd() < 0.22 ? "pink" : rnd() < 0.45 ? "lime" : "green"]);
  }
  for (const [x, z, s, kind] of all) tree(x, height(x, z) - 0.1, z, s, kind);
  for (let i = 0; i < 26;) { // bụi thấp ở mép, chỉ mọc ngoài vùng đi được
    const a = rnd() * 6.283, d = WALK + 0.6 + rnd() * 4.5, x = Math.cos(a) * d, z = Math.sin(a) * d;
    i++;
    if (SPRINGS.every(([s]) => Math.abs(turnTo(a, s)) > 0.13)) blob(x, height(x, z) + 0.35, z, 0.75 + rnd() * 0.45, rnd() < 0.5 ? "lime" : "green");
  }
  return done();
}
/** Cây lá, thảm cỏ, hoa có cánh cho đảo con, cùng kiểu với đảo chính. */
export function grove({ at, R, rim, top, hut, stream, seed }: Grove, few: boolean) {
  const rnd = rng(seed), { tree, done } = planter(rnd, few ? 26 : 60, windy(afar())), tiny = R < 4, blade = swaying(0.45, afar({ vertexColors: true })), wet = (a: number, d: number) => stream !== null && Math.cos(a - stream) > 0 && Math.abs(Math.sin(a - stream)) * d < R * 0.22;
  const spot = (min: number, max: number) => { for (;;) { const a = rnd() * 6.283, d = R * (min + (max - min) * Math.sqrt(rnd())); if (!wet(a, d) && (!hut || d > R * 0.32)) return { a, d, p: [Math.cos(a) * d, top(d, a), Math.sin(a) * d] as V }; } };
  const o = rnd() * 6; let n = 0;
  for (let i = 0; i < 9 && n < (tiny ? 1 : 4); i++) { const a = o + i * 1.7, d = R * (0.42 + rnd() * 0.2); if (wet(a, d * 1.4)) continue; n++; tree(Math.cos(a) * d, top(d, a) - 0.1, Math.sin(a) * d, R * (tiny ? 0.24 : 0.13 + rnd() * 0.05), (["pink", "green", "lime"] as const)[(i + seed) % 3]); }
  const g = done(), turf: Item[] = Array.from({ length: tiny ? 140 : few ? 260 : 900 }, () => { const s = 0.7 + rnd() * 0.5; return { p: spot(0, 0.86).p, r: [0, rnd() * 6.283, 0] as V, s: [s, s, s] as V, c: new T.Color().setHSL(0.2 + rnd() * 0.05, 0.45, 0.85 + rnd() * 0.1) }; });
  g.traverse((o) => { const m = (o as T.Mesh).material as T.MeshLambertMaterial | undefined; if (m) m.fog = false; });
  g.add(scatter(tuft(), blade, turf));
  if (!tiny) for (const [petal, core] of [["#ff9ec6", "#ffd84d"], ["#ffffff", "#ffcf3a"], ["#b79cf2", "#ffe27a"]]) g.add(scatter(blossom(petal, core, 6, 0.082, 0.07, 0.43, 0.03), blade, Array.from({ length: few ? 12 : 30 }, () => ({ p: spot(0.1, 0.8).p, r: [0, rnd() * 6.283, 0] as V, s: 1 + rnd() * 0.6, c: new T.Color("#fff") }))));
  at.add(g);
}

function ground() {
  const N = 240, K = 150, g = new T.PlaneGeometry(1, 1, N, K), p = g.attributes.position, col = [];
  const C = (c: string) => new T.Color(c), lush = C("#67a83c"), warm = C("#8fbe50"), dirt = C("#c9b27a"), sand = C("#ead9a4"), bed = C("#2f8f8c"), gravel = C("#b6a58c"), c = new T.Color();
  for (let i = 0; i < p.count; i++) { // lưới toả tròn, vòng ngoài cùng là mép đảo
    const a = (p.getX(i) + 0.5) * Math.PI * 2, u = 0.5 - p.getY(i), d = u * edge(a), x = Math.cos(a) * d, z = -Math.sin(a) * d;
    const s = shore(x, z);
    p.setXYZ(i, x, height(x, z) - 0.35 * smooth(0.965, 1, u), z);
    c.copy(lush).lerp(warm, 0.5 + 0.5 * Math.sin(x * 0.35 + 2 * Math.sin(z * 0.23)));
    if (d < R + 1) c.lerp(dirt, 0.75 * smooth(0.95, 0.35, pathDist(x, z)));
    c.lerp(gravel, smooth(1.5, 0.9, Math.abs(d - RAIL.r)));
    c.lerp(sand, smooth(0.9, 0.3, s)).lerp(bed, smooth(-0.3, -1.6, s));
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = new T.Mesh(g, lam("#fff", { vertexColors: true }));
  m.receiveShadow = true;
  const rnd = rng(3), even = PATHS.flatMap((ps) => trail(ps, 60).reduce<P[]>((out, q) => (out.length && Math.hypot(q[0] - out.at(-1)![0], q[1] - out.at(-1)![1]) < 0.5 ? out : [...out, q]), [])), stones = even.flatMap(([x, z], i) => [-1, 1].map((k) => {
    const a = i * 1.3 + rnd(), X = x + k * 0.27 * Math.cos(a * 0.2) + (rnd() - 0.5) * 0.12, Z = z + k * 0.14 + (rnd() - 0.5) * 0.15;
    return { p: [X, height(X, Z) + 0.01, Z] as V, r: [0, rnd() * 3, 0] as V, s: [0.24 + rnd() * 0.08, 0.045, 0.19 + rnd() * 0.06] as V, c: C("#dccfb2").offsetHSL(0, 0, (rnd() - 0.5) * 0.07) };
  })).filter(({ p: [x, , z] }) => shore(x, z) > 0.2 && !inHouse(x, z));
  const rocks = [[-3.5, 14, 0.5], [7, 1.8, 0.45], [-12.5, -10, 0.6], [6.2, -7.8, 0.4]].map(([x, z, s]) => ({ p: [x, height(x, z), z] as V, r: [0.2, x, 0.1] as V, s: [s, s * 0.55, s * 0.8] as V, c: C("#a9aeb0") }));
  // mép cỏ bo tròn, vạt cỏ rủ thành từng múi như kem chảy; phần đá bên dưới nằm ở sky.ts
  const B = 1.5, hem = turned(360, 11, (a, j) => {
    const e = edge(-a), y0 = height(Math.cos(a) * e, Math.sin(a) * e) - 0.35, t = Math.min(1, j / 5) * (Math.PI / 2), L = 0.7 + 3.4 * drip(a, 4, 58);
    c.copy(lush).lerp(warm, 0.5 + 0.5 * Math.sin(Math.cos(a) * e * 0.35 + 2 * Math.sin(Math.sin(a) * e * 0.23))).multiplyScalar(0.82 + 0.36 * vn(a * 34, j * 0.55, 6)); // vệt cỏ đậm nhạt
    if (j <= 5) return [e + Math.sin(t) * B, y0 - (1 - Math.cos(t)) * B, c.clone()];
    const k = (j - 5) / 5;
    return k <= 1 ? [e + B * (1 - 0.18 * k * k), y0 - B - L * k, c.clone().lerp(C("#4d8a30"), k * 0.75)] : [e - 0.6, y0 - B - L * 0.75, C("#3f7429")];
  }, 0);
  // rễ cây và dây leo rủ xuống từ mép vách
  const rr = rng(23), dangle = Array.from({ length: 46 }, () => {
    const a = rr() * Math.PI * 2, e = edge(-a) + 0.7, y = height(Math.cos(a) * edge(-a), Math.sin(a) * edge(-a)) - 2, len = 2.5 + rr() * 6.5, vine = rr() < 0.45, bow = 0.6 + rr() * 0.8;
    const pts = [0, 0.3, 0.65, 1].map((t) => { const r = e + Math.sin(t * Math.PI) * bow - t * 0.6; return new T.Vector3(Math.cos(a) * r, y - t * len, Math.sin(a) * r); }); // võng ra ngoài rồi rủ thẳng xuống
    const tube = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 10, vine ? 0.05 : 0.09 * (1 - rr() * 0.4), 5), n = tube.attributes.position.count, col = C(vine ? "#4f8a3a" : "#6b4a32");
    tube.setAttribute("color", new T.Float32BufferAttribute(Array.from({ length: n }, () => [col.r, col.g, col.b]).flat(), 3));
    return tube;
  });
  const roots = new T.Mesh(mergeGeometries(dangle), lam("#fff", { vertexColors: true }));
  const out = new T.Group();
  out.add(m, new T.Mesh(hem, lam("#fff", { vertexColors: true })), roots, scatter(new T.SphereGeometry(1, 12, 6), lam("#fff"), [...stones, ...rocks])); // hàng trăm viên đá dẹt, cầu mịn như `ball` thì phí
  return out;
}

// ---- nhà mái rạ và cối xay gió
function farm(spin: T.Object3D[]) {
  const g = new T.Group(), y = height(HOUSE.x, HOUSE.z), { w, d } = HOUSE, wall = lam("#fbeed2"), beam = lam("#7d4e35"), blue = lam("#5d8fc7"), glass = lam("#7fb2e0", { emissive: "#ffc46b", emissiveIntensity: 0 }), teal = lam("#4ea39a");
  g.position.set(HOUSE.x, y - 0.1, HOUSE.z);
  put(g, box, "#cfc0a4", [0, 0, 0], [0, 0, 0], [w + 0.1, 0.7, d + 0.1]);
  // vòm mái: vỏ cong ngoài, lõi tường cong bên trong
  const arch = (a: number, h: number) => { const s = new T.Shape(); s.moveTo(-a, 0); s.bezierCurveTo(-a, h * 0.75, -a * 0.45, h, 0, h); s.bezierCurveTo(a * 0.45, h, a, h * 0.75, a, 0); return s; };
  const along = (s: T.Shape, len: number) => new T.ExtrudeGeometry(s, { depth: len, bevelEnabled: false, curveSegments: 18 }).translate(0, 0, -len / 2).rotateY(Math.PI / 2);
  put(g, box, wall, [0, 1.1, 0], [0, 0, 0], [w, 1.9, d]);
  put(g, along(arch(d / 2, 2.2), w), wall, [0, 2, 0]);
  const roof = arch(d / 2 + 0.45, 2.75);
  roof.holes.push(arch(d / 2 + 0.05, 2.3));
  put(g, along(roof, w + 0.9), "#f2bd4b", [0, 1.85, 0]);
  for (let i = 0; i < 3; i++) put(g, along(arch(d / 2 + 0.49 - i * 0.02, 2.8), 0.12), "#e0a638", [-w / 2 + 0.6 + i * 3.1, 1.83, 0]);
  for (const x of [-3.6, -1.35, 2.3, 3.6]) put(g, box, beam, [x, 1.1, d / 2 + 0.02], [0, 0, 0], [0.14, 1.9, 0.1]);
  put(g, box, beam, [0, 2, d / 2 + 0.02], [0, 0, 0], [w, 0.14, 0.12]);
  // cửa vòm, cửa sổ, ống khói
  const gate = new T.Shape(); gate.moveTo(-0.55, 0); gate.lineTo(-0.55, 1.15); gate.absarc(0, 1.15, 0.55, Math.PI, 0, true); gate.lineTo(0.55, 0);
  const slab = new T.ExtrudeGeometry(gate, { depth: 0.1, bevelEnabled: false });
  put(g, slab, beam, [0.5, 0.2, d / 2 - 0.02], [0, 0, 0], [1.2, 1.08, 1]);
  put(g, slab, teal, [0.5, 0.2, d / 2 + 0.04]);
  put(g, ball, "#ffd65a", [0.88, 0.95, d / 2 + 0.17], [0, 0, 0], 0.06);
  for (const [x, z, r] of [[-2.5, d / 2, 0], [w / 2, 0, Math.PI / 2]]) {
    const win = new T.Group();
    win.position.set(x + (r ? 0.03 : 0), 1.25, z + (r ? 0 : 0.03));
    win.rotation.y = r;
    put(win, rod, beam, [0, 0, 0], [Math.PI / 2, 0, 0], [0.56, 0.1, 0.56]);
    dim.glass.push(glass);
    put(win, rod, glass, [0, 0, 0.03], [Math.PI / 2, 0, 0], [0.45, 0.1, 0.45]);
    put(win, box, wall, [0, 0, 0.07], [0, 0, 0], [0.9, 0.06, 0.06]);
    put(win, box, wall, [0, 0, 0.07], [0, 0, 0], [0.06, 0.9, 0.06]);
    g.add(win);
  }
  put(g, box, "#d9b79a", [2.4, 4.6, -0.5], [0, 0, 0], [0.75, 1.5, 0.75]);
  put(g, rod, "#d8704f", [2.4, 5.5, -0.5], [0, 0, 0], [0.22, 0.4, 0.22]);

  const t = new T.Group();
  t.position.set(TOWER.x, height(TOWER.x, TOWER.z) - 0.2, TOWER.z);
  put(t, new T.CylinderGeometry(1.6, 2.2, 6.6, 12), wall, [0, 3.3, 0]);
  put(t, new T.CylinderGeometry(1.95, 1.95, 0.14, 12, 1), beam, [0, 3.2, 0]);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + 0.26; put(t, box, beam, [Math.sin(a) * 1.88, 3.3, Math.cos(a) * 1.88], [-0.09 * Math.cos(a), 0, 0.09 * Math.sin(a)], [0.13, 6.6, 0.13]); }
  for (const h of [1.9, 4.6]) { put(t, slab, beam, [0, h - 0.3, 2.1 - h * 0.09], [-0.09, 0, 0], [0.75, 0.62, 1]); put(t, slab, glass, [0, h - 0.24, 2.17 - h * 0.09], [-0.09, 0, 0], [0.6, 0.52, 1]); }
  put(t, new T.ConeGeometry(2.25, 2.7, 16), blue, [0, 7.8, 0]);
  put(t, new T.CylinderGeometry(2.25, 2.1, 0.22, 16), "#4b7ab2", [0, 6.5, 0]);
  const fan = new T.Group();
  fan.position.set(0, 6, 2.35);
  put(t, rod, beam, [0, 6, 1.8], [Math.PI / 2, 0, 0], [0.16, 1.2, 0.16]);
  put(fan, ball, "#5e3826", [0, 0, 0.05], [0, 0, 0], 0.32);
  for (let i = 0; i < 4; i++) {
    const arm = new T.Group();
    arm.rotation.z = i * 1.5708;
    put(arm, box, beam, [0, 2.1, 0], [0, 0, 0], [0.13, 4.2, 0.13]);
    for (let j = 0; j < 5; j++) put(arm, box, j % 2 ? "#f6b5a2" : "#fff6e2", [0.47, 1.25 + j * 0.64, 0], [0, 0.12, 0], [0.82, 0.64, 0.05]);
    fan.add(arm);
  }
  t.add(fan);
  spin.push(fan);
  const out = new T.Group();
  out.add(g, t);
  return out;
}

// ---- đầm sen và cầu gỗ
function pond(ducks: T.Object3D[]) {
  const g = new T.Group(), rnd = rng(11);
  const water = new T.Mesh(new T.CircleGeometry(POND.r + 1.2, 48).rotateX(-Math.PI / 2), new T.ShaderMaterial({
    uniforms: { ...clock, night: mood.night, dusk: mood.dusk, low: mood.low, lit: mood.lit },
    vertexShader: "varying vec2 q; void main() { q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `uniform float uT, night, dusk; uniform vec3 low, lit; varying vec2 q;
      void main() {
        float a = atan(q.y, q.x), d = length(q) - ${POND.r.toFixed(1)} - .5 * sin(a * 3. + 1.) - .25 * sin(a * 5.);
        vec2 p = q * 1.5 + .35 * vec2(sin(q.y * 1.9 + uT * .7), cos(q.x * 1.7 - uT * .6));
        float r = sin(p.x * 1.6 + sin(p.y * 1.3 + uT * .5)) * sin(p.y * 2.1 + sin(p.x * 1.1 - uT * .4));
        vec3 c = mix(vec3(.02, .22, .27), vec3(.10, .47, .47), smoothstep(-5., .4, d));
        c = mix(c, c * 1.28 + .015, smoothstep(.25, .32, r));
        c = mix(c, vec3(.75, .95, .9), smoothstep(.93, .96, r) * .7);
        c = mix(c, vec3(.82, .95, .88), smoothstep(-.32, -.22, d + .07 * sin(a * 22. + uT)) * .75);
        c = mix(c, c * vec3(.28, .42, .85) + low * .10, night);
        c = mix(c, c * .75 + low * .30, dusk);
        c += lit * smoothstep(.80, .97, sin(q.x * 9. + uT * 1.3 + r * 3.) * sin(q.y * 8. - uT * 1.1 + r * 2.)) * smoothstep(.2, -1.5, d) * (.10 + .30 * dusk + .28 * night) * smoothstep(3.2, 0., abs(q.x * .86 + q.y * .5));
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  water.position.set(POND.x, WATER, POND.z);
  g.add(water);
  const spot = (gap: number): V => { for (;;) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * POND.r, x = POND.x + Math.cos(a) * d, z = POND.z + Math.sin(a) * d; if (shore(x, z) < -0.9 && !DOCK.parts.some(([x1, z1, x2, z2]) => x > x1 - gap && x < x2 + gap && z > z1 - gap && z < z2 + gap)) return [x, WATER, z]; } };
  const pads = Array.from({ length: 95 }, (_, i) => { const [x, y, z] = spot(0.4); return { p: [x, y + 0.02 + i * 0.0006, z] as V, r: [0, rnd() * 6.283, 0] as V, s: 0.3 + rnd() * 0.38, c: new T.Color(["#5fb04a", "#79c552", "#94d65f"][i % 3]) }; });
  g.add(scatter(new T.CircleGeometry(1, 18, 0.25, 5.8).rotateX(-Math.PI / 2), lam("#fff", { side: T.DoubleSide }), pads));
  const petals = [0, 1].flatMap((ring) => Array.from({ length: 7 }, (_, i) => tint(new T.SphereGeometry(1, 6, 5).scale(0.075, 0.19, 0.03).translate(0, 0.17, 0).rotateX(ring ? 0.85 : 0.35).translate(0, 0.1, 0).rotateY(((i + ring / 2) / 7) * 6.283), ring ? "#ffb3d1" : "#ff86b6")));
  const lotus = mergeGeometries([...petals, tint(new T.SphereGeometry(0.06, 6, 4).translate(0, 0.17, 0), "#ffd95e")]);
  g.add(scatter(lotus, lam("#fff", { vertexColors: true, emissive: "#3a1020" }), Array.from({ length: 22 }, () => ({ p: spot(0.4), r: [0, rnd() * 6, 0] as V, s: 0.95 + rnd() * 0.5 }))));
  // cầu: ván lát, cọc và tay vịn
  const plank: Item[] = [], posts: Item[] = [];
  for (const [i, [x1, z1, x2, z2]] of DOCK.parts.entries()) {
    const n = Math.round((x2 - x1) / 0.34);
    for (let k = 0; k < n; k++) plank.push({ p: [x1 + ((k + 0.5) * (x2 - x1)) / n, DOCK.y - 0.05 + i * 0.004, (z1 + z2) / 2] as V, s: [(x2 - x1) / n - 0.035, 0.09, z2 - z1] as V, c: new T.Color("#d9b27c").offsetHSL(0, 0, (rnd() - 0.5) * 0.07) });
  }
  const rail = (ax: number, az: number, bx: number, bz: number) => {
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 1.5));
    for (let k = 0; k <= n; k++) posts.push({ p: [ax + ((bx - ax) * k) / n, -0.1, az + ((bz - az) * k) / n] as V, s: [0.055, 2.3, 0.055] as V });
    for (const y of [0.98, 0.7]) posts.push({ p: [(ax + bx) / 2, y, (az + bz) / 2] as V, r: (ax === bx ? [Math.PI / 2, 0, 0] : [0, 0, Math.PI / 2]) as V, s: [0.04, Math.hypot(bx - ax, bz - az), 0.04] as V });
  };
  const [[a, b, , d], [e, f, h, k]] = DOCK.parts;
  rail(a + 0.9, b, e, b); rail(a + 0.9, d, e, d); rail(e, f, h, f); rail(e, k, h, k); rail(h, f, h, k); rail(e, f, e, b); rail(e, d, e, k);
  g.add(scatter(box, lam("#fff"), plank, true), scatter(rod, lam("#c39a5f"), posts, true));
  for (const s of [1, 0.65, 0.65]) {
    const duck = new T.Group();
    put(duck, ball, "#fffdf4", [0, 0.1, 0], [0, 0, 0], [0.2, 0.17, 0.3]);
    put(duck, ball, "#fffdf4", [0, 0.2, -0.27], [0.6, 0, 0], [0.08, 0.07, 0.12]);
    put(duck, ball, s === 1 ? "#fffdf4" : "#ffe27a", [0, 0.37, 0.2], [0, 0, 0], 0.13);
    put(duck, ball, "#f59a36", [0, 0.35, 0.34], [0, 0, 0], [0.06, 0.03, 0.08]);
    for (const x of [-0.07, 0.07]) put(duck, ball, "#2b2219", [x, 0.41, 0.3], [0, 0, 0], 0.02);
    duck.scale.setScalar(s * 1.15);
    ducks.push(duck);
    g.add(duck);
  }
  return g;
}


// ---- góc tốt nghiệp: biển gỗ và chùm bóng bay, thêm ghế ngắm đầm
function corner(balloons: T.Object3D[], text: [string, string, string], font: string) {
  const g = new T.Group(), wood = lam("#a06a43"), sign = new T.Group();
  sign.position.set(SIGN[0], height(...SIGN), SIGN[1]);
  sign.rotation.y = -0.3;
  for (const x of [-0.95, 0.95]) put(sign, rod, wood, [x, 0.95, -0.06], [0, 0, 0], [0.07, 2, 0.07]);
  put(sign, box, wood, [0, 1.35, 0], [0, 0, 0], [2.4, 1.3, 0.1]);
  const cv = document.createElement("canvas"), c = cv.getContext("2d")!;
  cv.width = 880; cv.height = 460;
  c.fillStyle = "#fff6e0"; c.fillRect(0, 0, 880, 460);
  c.strokeStyle = "#f69322"; c.lineWidth = 14; c.strokeRect(20, 20, 840, 420);
  c.textAlign = "center"; c.textBaseline = "middle";
  text.forEach((s, i) => { c.fillStyle = ["#3f8f6b", "#f07f13", "#7a5a44"][i]; c.font = `${[64, 128, 50][i]}px ${font}`; c.fillText(s, 440, [98, 226, 362][i], 800); });
  const tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  put(sign, new T.PlaneGeometry(2.2, 1.15), lam("#fff", { map: tex }), [0, 1.35, 0.056]);
  ["#ff8fb3", "#ffd45c", "#8fd0f0", "#f69322", "#b79cf2"].forEach((col, i) => {
    const b = new T.Group();
    b.position.set(1.15, 1.9, 0);
    b.rotation.set((i % 2 ? 0.16 : -0.14), 0, (i - 2) * -0.2);
    const len = 1.5 + (i % 3) * 0.28;
    put(b, rod, "#fffaf0", [0, len / 2, 0], [0, 0, 0], [0.008, len, 0.008]);
    put(b, ball, lam(col, { emissive: col, emissiveIntensity: 0.12 }), [0, len + 0.33, 0], [0, 0, 0], [0.3, 0.36, 0.3]);
    balloons.push(b);
    sign.add(b);
  });
  const seat = new T.Group();
  seat.position.set(BENCH[0], height(...BENCH), BENCH[1]);
  seat.rotation.y = SEAT; // quay mặt ra đầm
  for (const z of [-0.2, 0, 0.2]) put(seat, box, "#b0683f", [0, 0.45, z], [0, 0, 0], [1.7, 0.06, 0.17]);
  for (const y of [0.72, 0.92]) put(seat, box, "#b0683f", [0, y, -0.32], [-0.15, 0, 0], [1.7, 0.15, 0.05]);
  for (const x of [-0.68, 0.68]) { put(seat, box, "#5b4a44", [x, 0.22, 0], [0, 0, 0], [0.08, 0.44, 0.5]); put(seat, box, "#5b4a44", [x, 0.7, -0.36], [-0.15, 0, 0], [0.07, 0.6, 0.05]); }
  g.add(sign, seat);
  return g;
}

// ---- diều trên đồng
function kitesUp(kites: T.Object3D[]) {
  const g = new T.Group();
  for (const [x, y, z, s, a, b] of [[-7, 13, -22, 1.5, "#ff8f73", "#ffd45c"], [5, 16, -27, 1.25, "#ffd45c", "#ff8fb3"], [14, 12.5, -24, 1.1, "#8fe0c8", "#b79cf2"], [-18, 15, -12, 1.2, "#b79cf2", "#ffb27a"]] as const) {
    const k = new T.Group(), flat = (c: string) => new T.MeshBasicMaterial({ color: c, side: T.DoubleSide, fog: false });
    const add = (pts: number[][], c: string, depth = 0) => k.add(new T.Mesh(new T.ShapeGeometry(new T.Shape(pts.map(([u, v]) => new T.Vector2(u, v)))).translate(0, 0, depth), flat(c)));
    add([[0, 1.2], [0.85, 0.25], [0, -1.2], [-0.85, 0.25]], a);
    add([[0, 1.2], [0.85, 0.25], [0, 0.25]], b, 0.01);
    add([[0, -1.2], [-0.85, 0.25], [0, 0.25]], b, 0.01);
    for (const side of [-1, 1]) { // đuôi lượn
      const L: number[][] = [], Rr: number[][] = [];
      for (let i = 0; i <= 16; i++) { const t = i / 16, u = side * (0.12 + 0.5 * t) + 0.32 * Math.sin(t * 7 + side) * t, w = 0.09 * (1 - t) + 0.015; L.push([u - w, -1.1 - t * 4]); Rr.unshift([u + w, -1.1 - t * 4]); }
      add([...L, ...Rr], side > 0 ? a : b, -0.02);
    }
    k.position.set(x, y, z);
    k.scale.setScalar(s);
    k.userData = { x, y };
    kites.push(k);
    g.add(k);
  }
  return g;
}

// ---- nhân vật chibi: đầu to, mắt to, tay chân ngắn; gốc toạ độ ở bàn chân, mặt nhìn về +z
export type Chibi = { root: T.Group; body: T.Group; head: T.Group; arms: T.Group[]; legs: T.Group[]; eyes: T.Group[]; mouth: T.Object3D; scarf?: T.Group; roll?: T.Group; cap?: T.Group };
// nhân vật dùng khối mịn hơn cảnh vật: tròn trịa, không lộ cạnh
const soft = new T.SphereGeometry(1, 40, 28);
/** Tiện tròn theo đường cong mượt qua các điểm; `folds`: nếp vải gợn quanh gấu áo. */
const lathe = (pts: number[][], folds = 0) => {
  const g = new T.LatheGeometry(new T.SplineCurve(pts.map(([x, y]) => new T.Vector2(x, y))).getPoints(28), 56), p = g.attributes.position, top = Math.max(...pts.map(([, y]) => y));
  if (folds) for (let k = 0; k < p.count; k++) { const x = p.getX(k), z = p.getZ(k), a = Math.atan2(z, x), f = 1 + folds * Math.sin(a * 9) * smooth(top * 0.75, top * 0.2, p.getY(k)); p.setX(k, x * f); p.setZ(k, z * f); }
  g.computeVertexNormals();
  return g;
};
const fur = lam("#fffaf4", { emissive: "#8a93b0", emissiveIntensity: 0.4 });
/** Vòng lông trắng bông: một vòng cục tròn nhỏ thay cho cái vòng nhẵn. */
function puffs(parent: T.Object3D, r: number, size: number, n: number, y: number, tilt = 0) {
  const g = new T.Group();
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; put(g, soft, fur, [Math.cos(a) * r, Math.sin(i * 2.3) * size * 0.25, Math.sin(a) * r], [0, 0, 0], size * (0.9 + 0.25 * Math.sin(i * 1.7))); }
  g.position.y = y; g.rotation.x = tilt;
  parent.add(g);
}
let blushMat: T.MeshBasicMaterial | null = null;
const blush = () => { // má hồng loang mềm: vẽ một lần lên canvas
  if (blushMat) return blushMat;
  const c = document.createElement("canvas"), x = c.getContext("2d")!, gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  c.width = c.height = 64;
  gr.addColorStop(0, "rgba(255,128,140,.85)"); gr.addColorStop(0.55, "rgba(255,150,160,.4)"); gr.addColorStop(1, "rgba(255,170,175,0)");
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  return (blushMat = new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false }));
};
const ORANGE = "#f69322", DARK = "#28304f";

/** Ba món đồ lễ: vừa mặc trên người Phú, vừa rơi ngoài đồng cho khách nhặt. */
export function capOf() {
  const g = new T.Group(), dark = lam(DARK);
  put(g, new T.CylinderGeometry(0.3, 0.36, 0.17, 40), dark);
  put(g, box, dark, [0, 0.11, 0], [0, 0.785, 0], [0.74, 0.04, 0.74]);
  put(g, soft, ORANGE, [0, 0.14, 0], [0, 0, 0], 0.035);
  put(g, rod, "#ffcf4a", [0.21, 0.138, 0.1], [0, -0.45, Math.PI / 2], [0.011, 0.46, 0.011]);
  put(g, rod, "#ffcf4a", [0.42, 0.03, 0.2], [0, 0, 0], [0.011, 0.22, 0.011]);
  put(g, new T.ConeGeometry(0.04, 0.13, 8), "#ffcf4a", [0.42, -0.1, 0.2]);
  return g;
}
export function scarfOf() { // khăn choàng cam UTT, hai dải trước ngực
  const g = new T.Group();
  for (const k of [-1, 1]) {
    put(g, box, ORANGE, [k * 0.085, 0.54, 0.215], [-0.24, 0, k * -0.07], [0.085, 0.44, 0.03]);
    put(g, box, "#ffe27a", [k * 0.07, 0.35, 0.266], [-0.24, 0, k * -0.07], [0.087, 0.035, 0.032]);
  }
  put(g, new T.TorusGeometry(0.135, 0.035, 8, 20), ORANGE, [0, 0.79, 0], [Math.PI / 2, 0, 0]);
  return g;
}
export function rollOf() { // bằng tốt nghiệp cuộn nơ đỏ
  const g = new T.Group();
  put(g, rod, "#fffbea", [0, 0, 0], [0, 0, 0], [0.045, 0.34, 0.045]);
  put(g, rod, "#e2483d", [0, 0, 0], [0, 0, 0], [0.05, 0.05, 0.05]);
  for (const k of [-1, 1]) put(g, soft, "#e2483d", [k * 0.05, 0, 0.05], [0, 0, k * 0.5], [0.05, 0.03, 0.02]);
  return g;
}

function earsOf(kind: Ears, hair: T.Material, head: T.Group) {
  const inner = lam("#ffc9c4"), cone = new T.ConeGeometry(1, 1, 24, 2);
  for (const k of [-1, 1]) {
    if (kind === "cao" || kind === "meo") { const h = kind === "cao" ? 0.34 : 0.25; put(head, cone, hair, [k * 0.25, 0.8, 0], [0, 0, k * -0.3], [0.15, h, 0.08]); put(head, cone, inner, [k * 0.25, 0.785, 0.035], [0, 0, k * -0.3], [0.09, h * 0.72, 0.06]); }
    if (kind === "tho") { put(head, soft, hair, [k * 0.14, 1, -0.02], [-0.1, 0, k * -0.16], [0.075, 0.28, 0.045]); put(head, soft, inner, [k * 0.14, 1, 0.015], [-0.1, 0, k * -0.16], [0.042, 0.21, 0.025]); }
    if (kind === "gau") { put(head, soft, hair, [k * 0.3, 0.74, -0.02], [0, 0, 0], [0.12, 0.12, 0.07]); put(head, soft, inner, [k * 0.3, 0.74, 0.03], [0, 0, 0], [0.07, 0.07, 0.04]); }
  }
}

export function chibi(o: Partial<Look> & { hair: string; shirt: string; pants: string; gown?: boolean; santa?: boolean }): Chibi {
  const root = new T.Group(), body = new T.Group(), head = new T.Group(), skin = lam(o.skin ?? "#ffd9c6", { emissive: "#a8664c", emissiveIntensity: 0.42 }), hair = lam(o.hair), cloth = lam(o.shirt), pants = lam(o.pants);
  const style = o.style ?? "short", full = style !== "short"; // full: tóc dài quá tai
  root.add(body);
  root.scale.setScalar(o.size ?? 1);
  const limb = (x: number, y: number) => { const g = new T.Group(); g.position.set(x, y, 0); body.add(g); return g; };
  const legs = [-0.12, 0.12].map((x) => {
    const g = limb(x, 0.36);
    put(g, new T.CapsuleGeometry(0.095, 0.14, 8, 20), pants, [0, -0.13, 0]);
    put(g, soft, o.gown || o.santa ? "#3b2a22" : "#f4efe6", [0, -0.3, 0.04], [0, 0, 0], [0.1, 0.07, 0.15]);
    return g;
  });
  const arms = [-1, 1].map((k) => {
    const g = limb(k * 0.2, 0.74);
    if (o.gown) put(g, new T.CylinderGeometry(0.06, 0.135, 0.3, 28), cloth, [0, -0.14, 0]); else put(g, new T.CapsuleGeometry(0.07, 0.17, 8, 20), cloth, [0, -0.13, 0]);
    if (o.santa) puffs(g, 0.075, 0.034, 10, -0.24); // cổ tay áo lông
    put(g, soft, o.santa ? "#3b2a22" : skin, [0, -0.31, 0], [0, 0, 0], 0.068);
    return g;
  });
  let scarf: T.Group | undefined, roll: T.Group | undefined, cap: T.Group | undefined;
  if (o.gown) {
    put(body, lathe([[0, 0.15], [0.33, 0.14], [0.345, 0.18], [0.29, 0.42], [0.21, 0.7], [0.11, 0.83], [0, 0.85]], 0.045), cloth); // áo cử nhân xếp nếp
    put(body, box, "#fff", [0, 0.77, 0.12], [-0.5, 0, 0], [0.12, 0.08, 0.04]);
    body.add((scarf = scarfOf()));
    roll = rollOf();
    roll.position.set(0, -0.34, 0.08);
    roll.rotation.x = 1.1;
    arms[0].add(roll);
  } else {
    put(body, lathe([[0, 0.28], [0.215, 0.29], [0.24, 0.37], [0.215, 0.6], [0.145, 0.79], [0, 0.84]], 0.015), cloth);
    if (o.santa) {
      put(body, new T.TorusGeometry(0.22, 0.03, 8, 24), "#2b2019", [0, 0.46, 0], [Math.PI / 2, 0, 0]);
      put(body, box, "#ffcf4a", [0, 0.46, 0.235], [0, 0, 0], [0.1, 0.08, 0.04]);
      puffs(body, 0.225, 0.05, 18, 0.3); // gấu áo lông trắng
    } else {
      put(body, soft, o.inner ?? "#fff", [0, 0.56, 0.1], [0, 0, 0], [0.1, 0.24, 0.135]);
      put(body, new T.TorusGeometry(0.225, 0.016, 6, 32), "#8a5a3a", [0.01, 0.56, 0], [Math.PI / 2, -0.8, 0], [1.28, 1.02, 1]); // quai túi chéo
      put(body, box, "#a56a41", [-0.24, 0.36, 0.02], [0, 0, 0], [0.09, 0.16, 0.2]);
    }
    if (o.ears === "cao" || o.ears === "meo") { put(body, soft, hair, [0, 0.42, -0.34], [0.9, 0, 0], o.ears === "cao" ? [0.11, 0.26, 0.11] : [0.045, 0.26, 0.045]); if (o.ears === "cao") put(body, soft, "#fff6ea", [0, 0.58, -0.5], [0.9, 0, 0], [0.075, 0.11, 0.075]); }
    if (o.ears === "tho" || o.ears === "gau") put(body, soft, hair, [0, 0.38, -0.25], [0, 0, 0], 0.085);
  }
  head.position.y = 0.82;
  body.add(head);
  put(head, soft, skin, [0, 0.36, 0], [0, 0, 0], [0.42, 0.385, 0.39]);
  const eyes = [-1, 1].map((k) => {
    if (!full) put(head, soft, skin, [k * 0.41, 0.31, 0.02], [0, 0, 0], [0.05, 0.08, 0.06]);
    const eye = new T.Group(), brow = new T.Group();
    for (const g of [eye, brow]) { g.position.set(k * 0.15, 0.32, 0.352); g.rotation.y = k * 0.4; head.add(g); }
    put(eye, soft, "#2e1a14", [0, 0, 0], [0, 0, 0], [0.058, 0.08, 0.026]);
    put(eye, soft, new T.MeshBasicMaterial({ color: "#7a4a32" }), [0, -0.022, 0.012], [0, 0, 0], [0.042, 0.046, 0.016]); // tròng nâu sáng dần xuống dưới
    put(eye, soft, new T.MeshBasicMaterial({ color: "#d9a06e" }), [-0.004, -0.04, 0.02], [0, 0, 0], [0.026, 0.017, 0.008]);
    put(eye, soft, new T.MeshBasicMaterial({ color: "#fff" }), [0.018, 0.03, 0.024], [0, 0, 0], [0.022, 0.026, 0.008]); // đốm sáng long lanh
    put(eye, soft, new T.MeshBasicMaterial({ color: "#fff" }), [-0.02, -0.018, 0.024], [0, 0, 0], [0.01, 0.011, 0.006]);
    put(brow, new T.CapsuleGeometry(o.santa ? 0.022 : 0.011, 0.06, 3, 6), hair, [0, 0.125, 0], [0, 0, Math.PI / 2 + k * 0.12]);
    if (o.glasses) { put(brow, new T.TorusGeometry(0.1, 0.011, 8, 28), "#4a3b3a", [0, 0, 0.045]); put(brow, rod, "#4a3b3a", [k * -0.13, 0.01, 0.045], [0, 0, Math.PI / 2], [0.009, 0.07, 0.009]); }
    const cheek = new T.Mesh(new T.PlaneGeometry(0.19, 0.12), blush()), at = new T.Vector3(k * 0.25, 0.22, 0.31), n = at.clone().sub(new T.Vector3(0, 0.36, 0)).normalize();
    cheek.position.copy(at).addScaledVector(n, 0.012); cheek.lookAt(cheek.position.clone().add(n)); cheek.renderOrder = 2;
    head.add(cheek);
    return eye;
  });
  put(head, soft, "#f6b48f", [0, 0.265, 0.388], [0, 0, 0], [0.02, 0.015, 0.015]);
  const mouth = put(head, new T.TorusGeometry(0.044, 0.012, 10, 24, Math.PI), "#a3443a", [0, 0.218, 0.366], [0.2, 0, Math.PI]);
  mouth.castShadow = false;
  if (o.santa) {
    const white = lam("#fff", { emissive: "#8a93b0", emissiveIntensity: 0.4 });
    // râu bông: nhiều lọn tròn chồng lên nhau, ria cong hai bên
    for (const [x, y, z, r] of [[0, 0.1, 0.26, 0.17], [-0.14, 0.14, 0.24, 0.13], [0.14, 0.14, 0.24, 0.13], [-0.07, 0.02, 0.22, 0.12], [0.07, 0.02, 0.22, 0.12], [0, -0.06, 0.18, 0.1], [-0.24, 0.22, 0.16, 0.1], [0.24, 0.22, 0.16, 0.1]]) put(head, soft, white, [x, y, z], [0, 0, 0], r);
    for (const k of [-1, 1]) put(head, soft, white, [k * 0.09, 0.235, 0.385], [0, 0, k * -0.35], [0.11, 0.045, 0.05]);
    puffs(head, 0.385, 0.075, 22, 0.52, -0.12); // vành mũ lông
    put(head, new T.ConeGeometry(0.37, 0.62, 20), cloth, [0, 0.82, -0.05], [-0.22, 0, 0.12]);
    put(head, soft, white, [-0.06, 1.14, -0.14], [0, 0, 0], 0.09);
  } else {
    // tóc: chỏm cầu úp từ sau ra trước, mái chải lệch, một chỏm vểnh trên đỉnh
    put(head, new T.SphereGeometry(1, 56, 36, 0, 6.283, 0, full ? 1.85 : 1.6), lam(o.hair, { side: T.DoubleSide }), [0, 0.385, -0.035], [-0.42, 0, 0], [0.465, 0.43, 0.44]);
    for (const [x, y, z, r] of full ? [[-0.2, 0.56, 0.27, -0.5], [0.02, 0.6, 0.31, 0], [0.22, 0.56, 0.26, 0.5]] : [[-0.24, 0.57, 0.24, -0.75], [-0.04, 0.585, 0.315, -1.05], [0.17, 0.575, 0.275, -1.2]]) put(head, soft, hair, [x, y, z], [-0.35, 0, r], [0.1, 0.17, 0.07]);
    if (style === "bob" || style === "long") for (const k of [-1, 1]) put(head, soft, hair, [k * 0.385, 0.24, 0.02], [0, 0, k * 0.22], [0.085, 0.24, 0.17]);
    if (style === "long") put(head, soft, hair, [0, 0.12, -0.27], [0.12, 0, 0], [0.36, 0.42, 0.14]);
    if (style === "twin") for (const k of [-1, 1]) { put(head, soft, "#ff8fa8", [k * 0.43, 0.42, -0.08], [0, 0, 0], 0.055); put(head, soft, hair, [k * 0.53, 0.22, -0.08], [0, 0, k * 0.3], [0.1, 0.25, 0.1]); }
    if (style === "bun") { put(head, soft, hair, [0, 0.87, -0.12], [0, 0, 0], 0.16); put(head, new T.TorusGeometry(0.1, 0.03, 8, 18), "#ff8fa8", [0, 0.79, -0.1], [Math.PI / 2 - 0.2, 0, 0]); }
    if (o.ears) earsOf(o.ears, hair, head);
    else if (!o.gown && style !== "bun") for (const k of [-1, 1]) put(head, soft, hair, [k * 0.035, 0.85, -0.02], [0, 0, k * -0.7], [0.022, 0.07, 0.022]);
  }
  if (o.gown) {
    cap = capOf();
    cap.position.set(0, 0.7, -0.04);
    cap.rotation.x = -0.1;
    head.add(cap);
  }
  soften(root, o.santa ? 0.38 : 0.22);
  return { root, body, head, arms, legs, eyes, mouth, scarf, roll, cap };
}

// cánh hoa bay lả tả, cũng là giấy màu lúc Phú tung mũ
export const petals = () => {
  const m = scatter(new T.CircleGeometry(0.055, 5).scale(1, 0.65, 1), new T.MeshBasicMaterial({ side: T.DoubleSide }), Array.from({ length: 150 }, (_, i) => ({ p: [0, -9, 0] as V, c: new T.Color(["#ffc4d8", "#fff", "#ffe48a", "#cdb8ff", "#c6ee86"][i % 5]) })));
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  return m;
};

/** Nhường luồng chính một nhịp, để thiệp và mèo vẫn chuyển động trong lúc dựng đảo. */
export const breath = () => new Promise<void>((done) => setTimeout(done));
export async function build(scene: T.Scene, few: boolean, text: [string, string, string], font: string) {
  const moving = { spin: [] as T.Object3D[], ducks: [] as T.Object3D[], balloons: [] as T.Object3D[], kites: [] as T.Object3D[] };
  for (const part of [() => ground(), () => grass(few ? 15000 : 58000), () => flowers(few), () => trees(few), () => farm(moving.spin), () => pond(moving.ducks), () => corner(moving.balloons, text, font), () => kitesUp(moving.kites)]) { scene.add(part()); await breath(); }
  return moving;
}

// Điệu dancesport của Phú, mỗi nhịp một thế: [đánh hông, nghiêng người, xoay, tay trái, tay phải, tay trái vung trước/sau, tay phải, nháy mắt]
const STEPS: [number, number, number, number, number, number, number, number][] = [
  [0.12, 0, 0, 2.7, 0.45, 0, 0, 0], // tay trái vút lên, hông lắc sang phải
  [-0.12, 0, 0, 0.45, 2.7, 0, 0, 0], // đổi bên
  [0.14, 0.22, 0, 2.2, 2.2, -0.9, 0.9, 0], // vung chéo hai tay thật kịch
  [-0.14, -0.22, 0, 2.2, 2.2, 0.9, -0.9, 0],
  [0, 0, Math.PI, 1.5, 1.5, 0, 0, 0], // xoay một vòng
  [0, 0, Math.PI * 2, 1.5, 1.5, 0, 0, 0],
  [0.06, -0.4, Math.PI * 2, 2.95, 0.3, 0, -0.6, 1], // nghiêng người, một tay chỉ trời, nháy mắt
  [0.06, -0.4, Math.PI * 2, 2.95, 0.3, 0, -0.6, 1], // giữ thế kết thật điệu
];
/** Nhảy dancesport theo nhịp `b` (đếm nhịp, số thực). */
export const dance = (c: Chibi, b: number) => {
  const i = Math.floor(b) % STEPS.length, k = T.MathUtils.smootherstep(b % 1, 0, 0.7), A = STEPS[i], B = STEPS[(i + 1) % STEPS.length];
  const m = (n: number) => A[n] + ((n === 2 && B[2] < A[2] ? B[2] + Math.PI * 2 : B[n]) - A[n]) * k, kick = Math.sin(b * Math.PI);
  c.body.position.set(m(0) * 0.5, Math.abs(kick) * 0.07, 0); // nhún gối theo nhịp
  c.body.rotation.set(0.05, m(2), m(1) + m(0) * 0.9 * kick);
  c.arms[0].rotation.set(m(5), 0, -(m(3) + Math.sin(b * Math.PI * 2) * 0.12));
  c.arms[1].rotation.set(m(6), 0, m(4) + Math.sin(b * Math.PI * 2 + 1) * 0.12);
  c.legs.forEach((l, j) => { l.rotation.x = (j ? 1 : -1) * kick * 0.3; l.rotation.z = (j ? -1 : 1) * Math.max(0, m(0) * (j ? -1 : 1)) * 1.6; });
  c.head.rotation.set(Math.sin(b * Math.PI * 2) * 0.07, 0, -m(1) * 0.6 + m(0) * 0.8);
  c.eyes[1].scale.y = m(7) > 0.5 ? 0.2 : c.eyes[1].scale.y;
  c.mouth.scale.set(1.25, 1.9, 1); // cười toe
};
