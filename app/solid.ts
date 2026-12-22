// Chiếu lưới 3D (dựng bằng sculta, xem models/phim.sculta) ra đường SVG: mảng phẳng ba sắc độ, nét viền mực, bóng đổ cứng.
// Toán thuần, không đụng React hay DOM, để test được bằng node. Trục Z hướng lên, đơn vị mét.
import data from "./models.gen.json" with { type: "json" };

export type V3 = [number, number, number];
export type Mesh = { v: number[]; f: number[][]; e: number[] };
export const MESH = data as unknown as Record<string, Mesh>;

// Máy quay nhìn về điểm `at` từ hướng az (độ, quanh trục Z; -90 là đứng ở phía -Y) và độ cao el.
// zoom: số đơn vị bản vẽ cho một mét. d: khoảng cách tới `at` (mét) nếu muốn phối cảnh; bỏ trống là chiếu song song.
export type Cam = { az: number; el: number; zoom: number; cx: number; cy: number; at?: V3; d?: number };
// Đặt một khối vào cảnh: phóng s quanh gốc của khối mẫu, dời tới p, rồi bẹp q và xoay rx, ry, rz (độ) quanh chốt o.
export type Tf = { s?: number | V3; p?: V3; q?: V3; rx?: number; ry?: number; rz?: number; o?: V3 };

const D = Math.PI / 180, r1 = (n: number) => Math.round(n * 10) / 10;
export const SUN: V3 = [-0.45, -0.62, 0.64]; // hướng về phía mặt trời, cả phim không đổi

// [x màn hình, y màn hình, độ gần máy quay (mét)]
export function lens(c: Cam): (x: number, y: number, z: number) => V3 {
  const a = c.az * D, e = c.el * D, [ox, oy, oz] = c.at ?? [0, 0, 0];
  const ca = Math.cos(a), sa = Math.sin(a), ce = Math.cos(e), se = Math.sin(e);
  return (x, y, z) => {
    x -= ox; y -= oy; z -= oz;
    const w = ce * ca * x + ce * sa * y + se * z, k = c.zoom * (c.d ? c.d / Math.max(0.5, c.d - w) : 1);
    return [c.cx + k * (-sa * x + ca * y), c.cy - k * (-se * ca * x - se * sa * y + ce * z), w];
  };
}

export function place(t: Tf): (x: number, y: number, z: number) => V3 {
  const [sx, sy, sz] = typeof t.s === "number" ? [t.s, t.s, t.s] : t.s ?? [1, 1, 1], [px, py, pz] = t.p ?? [0, 0, 0];
  const [qx, qy, qz] = t.q ?? [1, 1, 1], [ox, oy, oz] = t.o ?? [0, 0, 0];
  const cx = Math.cos((t.rx ?? 0) * D), snx = Math.sin((t.rx ?? 0) * D), cy = Math.cos((t.ry ?? 0) * D), sny = Math.sin((t.ry ?? 0) * D), cz = Math.cos((t.rz ?? 0) * D), snz = Math.sin((t.rz ?? 0) * D);
  return (x, y, z) => {
    x = (x * sx + px - ox) * qx; y = (y * sy + py - oy) * qy; z = (z * sz + pz - oz) * qz;
    [y, z] = [y * cx - z * snx, y * snx + z * cx];
    [x, z] = [x * cy + z * sny, -x * sny + z * cy];
    [x, y] = [x * cz - y * snz, x * snz + y * cz];
    return [x + ox, y + oy, z + oz];
  };
}

// Ma trận SVG đưa toạ độ phẳng (u, v) của một mặt phẳng trong không gian ra màn hình: để dán hoạ tiết, chữ, kim đồng hồ lên tường và sân.
// Chiếu song song thì khớp tuyệt đối; có phối cảnh thì chỉ là xấp xỉ quanh điểm o.
export function plane(c: Cam, o: V3, u: V3, v: V3): string {
  const L = lens(c), [x, y] = L(...o), [ux, uy] = L(o[0] + u[0], o[1] + u[1], o[2] + u[2]), [vx, vy] = L(o[0] + v[0], o[1] + v[1], o[2] + v[2]);
  return `matrix(${[ux - x, uy - y, vx - x, vy - y, x, y].map((n) => +n.toFixed(3)).join(",")})`;
}

// Bao lồi của một đám điểm 2D (để vẽ bóng đổ của một khối)
export function hull(pts: number[][]): number[][] {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cross = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (src: number[][]) => { const h: number[][] = []; for (const q of src) { while (h.length >= 2 && cross(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return p.length < 3 ? p : [...half(p), ...half(p.reverse())];
}

// top: mặt ngửa lên trời (sáng nhất). lit: mặt đứng quay về phía nắng. dark: mặt khuất nắng. ink: nét viền và nếp gấp.
// z: độ gần máy quay của cả khối (để xếp lớp). shade: bóng của khối đổ xuống mặt đất z = 0 (shadow là số: xuống mặt phẳng z = số đó).
export type Drawn = { top: string; lit: string; dark: string; ink: string; z: number; shade: string; facet?: string[] };

// boil: hạt giống làm nét "sôi" (xê dịch mỗi đỉnh chừng 1,5 đơn vị trên màn hình); 0 là nét đứng yên.
// bands > 0: tô phẳng theo từng mặt (low-poly). Mỗi mặt nhận một bậc sáng theo góc với mặt trời; facet[k] gom các mặt cùng bậc k.
export function solid(name: string, cam: Cam, tf: Tf = {}, shadow: boolean | number = true, sun: V3 = SUN, boil = 0, bands = 0): Drawn {
  const m = MESH[name];
  if (!m) throw new Error(`không có khối "${name}" trong models.gen.json`);
  const L = lens(cam), P = place(tf), n = m.v.length / 3;
  const gz = typeof shadow === "number" ? shadow : 0, W = new Float64Array(n * 3), S = new Float64Array(n * 2), ground: number[][] = [];
  let z = 0;
  for (let i = 0; i < n; i++) {
    const [x, y, zz] = P(m.v[i * 3], m.v[i * 3 + 1], m.v[i * 3 + 2]), [sx, sy, w] = L(x, y, zz);
    W[i * 3] = x; W[i * 3 + 1] = y; W[i * 3 + 2] = zz; S[i * 2] = sx; S[i * 2 + 1] = sy; z += w / n;
    if (boil) { const h = Math.sin(i * 127.1 + boil * 311.7) * 43758.5453, g = Math.sin(i * 269.5 + boil * 183.3) * 43758.5453; S[i * 2] += (h - Math.floor(h) - 0.5) * 3; S[i * 2 + 1] += (g - Math.floor(g) - 0.5) * 3; }
    if (shadow !== false) { const k = Math.max(0, zz - gz) / sun[2], g = L(x - sun[0] * k, y - sun[1] * k, gz); ground.push([g[0], g[1]]); }
  }
  const out = ["", "", ""], front = new Uint8Array(m.f.length), facet = bands ? Array<string>(bands).fill("") : undefined, sl = Math.hypot(sun[0], sun[1], sun[2]);
  m.f.forEach((f, fi) => {
    let area = 0, nx = 0, ny = 0, nz = 0, d = "";
    for (let i = 0; i < f.length; i++) {
      const a = f[i], b = f[(i + 1) % f.length];
      area += S[a * 2] * S[b * 2 + 1] - S[b * 2] * S[a * 2 + 1];
      nx += (W[a * 3 + 1] - W[b * 3 + 1]) * (W[a * 3 + 2] + W[b * 3 + 2]); ny += (W[a * 3 + 2] - W[b * 3 + 2]) * (W[a * 3] + W[b * 3]); nz += (W[a * 3] - W[b * 3]) * (W[a * 3 + 1] + W[b * 3 + 1]);
      d += (i ? "L" : "M") + r1(S[a * 2]) + "," + r1(S[a * 2 + 1]);
    }
    if (area >= 0) return; // trục y màn hình hướng xuống: mặt quay về máy quay thì đi theo chiều kim đồng hồ
    front[fi] = 1;
    const l = Math.hypot(nx, ny, nz) || 1;
    out[nz / l > 0.7 ? 0 : nz / l > -0.7 && nx * sun[0] + ny * sun[1] > 0 ? 1 : 2] += d + "Z";
    if (facet) facet[Math.round(Math.max(0, (nx * sun[0] + ny * sun[1] + nz * sun[2]) / (l * sl)) * (bands - 1))] += d + "Z";
  });
  let ink = "";
  for (let i = 0; i < m.e.length; i += 5) {
    const a = m.e[i], b = m.e[i + 1], fa = front[m.e[i + 2]], fb = front[m.e[i + 3]];
    if (fa !== fb || (m.e[i + 4] && fa)) ink += "M" + r1(S[a * 2]) + "," + r1(S[a * 2 + 1]) + "L" + r1(S[b * 2]) + "," + r1(S[b * 2 + 1]);
  }
  const h = shadow !== false ? hull(ground) : [];
  return { top: out[0], lit: out[1], dark: out[2], ink, z, shade: h.length < 3 ? "" : "M" + h.map((p) => r1(p[0]) + "," + r1(p[1])).join("L") + "Z", facet };
}

// Ba sắc độ của một màu: mặt trên sáng hơn, mặt nắng giữ màu gốc, mặt khuất ngả tím (Memphis: không bao giờ ngả xám).
const memo = new Map<string, [string, string, string]>();
export function tones(hex: string): [string, string, string] {
  let t = memo.get(hex);
  if (!t) {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), css = (v: number[]) => "#" + v.map((n) => Math.round(n).toString(16).padStart(2, "0")).join("");
    memo.set(hex, t = [css(c.map((v) => v + (255 - v) * 0.3)), hex, css([c[0] * 0.76, c[1] * 0.66, c[2] * 0.9])]);
  }
  return t;
}
