// 11 · Low-poly Isometric Island — Triều Khúc mọc lên quanh Phú như một hòn đảo mô hình giữa biển.
// Style "Low-poly Isometric Island" trong Lemo-Opuscar của Lemomo (LemoLab): mọi thứ là khối ít mặt tô phẳng (cột lục giác,
// nhà hộp mái lăng trụ, cây nón và cây khối hai mươi mặt), nhìn qua ống kính trực giao; không phối cảnh, không đường chân trời:
// phía xa tan vào dải màu trời. Không nét viền, không màu đen: chỉ ánh sáng kể giờ. Mặt trời hạ dần, từng mặt đổi màu;
// đêm xuống thì chỉ cửa sổ và đèn đường còn giữ màu ấm, sáng lên từng ô một.
// Thứ gì xuất hiện cũng đến bằng một cú nảy: ô đất trồi lên khỏi mặt nước, nhà rơi xuống rồi nhún, cây bật ra.
// Rồi mây kéo tới, mưa rơi, nước dâng nuốt dần bãi cát: báo trước chương sau.
import { POSE, clamp, lerp, rnd, seg, smooth } from "../motion.ts";
import { Puppet, SkinCtx, type Skin } from "../paper.tsx";
import { PHU } from "./cast.ts";
import { lens, plane, solid, type Cam, type Tf, type V3 } from "../solid.ts";
import type { Scene } from "./index.tsx";

const BANDS = 6, R3 = Math.sqrt(3), D = Math.PI / 180;
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (v: number[]) => "#" + v.map((x) => Math.round(clamp(x, 0, 255)).toString(16).padStart(2, "0")).join("");
const mix = (a: string, b: string, u: number) => { const A = rgb(a), B = rgb(b); return hex(A.map((v, i) => lerp(v, B[i], u))); };
const mix3 = <T,>(f: (a: T, b: T, u: number) => T, day: T, dusk: T, night: T, u1: number, u2: number) => f(f(day, dusk, u1), night, u2);
const vmix = (a: number[], b: number[], u: number) => a.map((v, i) => lerp(v, b[i], u));
// đường cong xuất hiện: trồi/bật quá đích chừng một phần tư rồi lắng; rơi nhanh dần rồi nảy tắt
const pop = (u: number, k = 8, w = 14) => (u <= 0 ? 0 : 1 - Math.exp(-k * u) * Math.cos(w * u));
const drop = (u: number) => (u < 0 ? 9 : u < 0.18 ? 5 * (1 - (u / 0.18) ** 2) : Math.abs(Math.sin((u - 0.18) * 15)) * 0.34 * Math.exp(-(u - 0.18) * 7));
const squash = (u: number) => (u < 0.18 ? 0 : 0.2 * Math.exp(-(u - 0.18) * 9) * Math.cos((u - 0.18) * 22));

// ---- đảo: ô lục giác đỉnh bằng, toạ độ trục (q, r) → x = 1,5q, y = √3(r + q/2). Độ cao nói chất liệu: cát thấp, cỏ, lối đi, đá cao nhất.
type Tile = { q: number; r: number; x: number; y: number; d: number; h: number; top: string; side: string; at: number; lane: boolean; rock: boolean };
const LANE = ["0,0", "1,-1", "2,-2"], UTT = "-1,1";
const TILES: Tile[] = [];
for (let q = -3; q <= 3; q++) for (let r = Math.max(-3, -q - 3); r <= Math.min(3, -q + 3); r++) {
  const d = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
  if (d === 3 && (q === 0 || r === 0 || q + r === 0)) continue; // bỏ sáu góc cho đảo tròn trịa
  const x = 1.5 * q, y = R3 * (r + q / 2), lane = LANE.includes(`${q},${r}`), rock = d === 3 && x - y < -4.4, j = (rnd(q * 7 + r * 13 + 40) - 0.5) * 0.09; // xê dịch độ sáng vài phần trăm cho nền khỏi đều như bảng tính
  const base = lane ? "#DDD3EC" : rock ? "#B9B4CC" : d === 3 ? "#F4DFB2" : rnd(q + r * 5 + 3) > 0.5 ? "#A9DCA4" : "#98D2A4";
  TILES.push({
    q, r, x, y, d, lane, rock, h: lane ? 0.62 : rock ? 1 + rnd(q * 3 + r) * 0.5 : d === 3 ? 0.3 : d === 2 ? 0.52 + rnd(q + r * 9) * 0.14 : 0.7,
    top: mix(base, j > 0 ? "#ffffff" : "#6B6090", Math.abs(j)), side: mix(lane ? "#B9ACD0" : rock ? "#9792B2" : d === 3 ? "#DDBE8C" : "#C7A98C", "#6B6090", 0.04), at: 0,
  });
}
// ô giữa trồi lên trước, rồi lan ra từng vòng
TILES.sort((a, b) => a.d - b.d || Math.atan2(a.y, a.x) - Math.atan2(b.y, b.x)).forEach((t, i) => { t.at = 0.3 + i * 0.062; });
const tileAt = (k: string) => TILES.find((t) => `${t.q},${t.r}` === k)!;

const WALL = ["#F7CDBD", "#F5E6B8", "#CDDCF3", "#DCCDF0", "#C4E6D6"], ROOF = ["#EC9480", "#82A9DC", "#A08FD4", "#F1BC6E"];
type House = { t: Tile; w: number; d: number; h: number; wall: string; roof: string; flat: boolean; at: number; i: number };
const HOUSES: House[] = TILES.filter((t) => t.d >= 1 && t.d <= 2 && !t.lane && `${t.q},${t.r}` !== UTT && (t.d === 1 || (t.q * 7 + t.r * 3 + 21) % 3 !== 0))
  .sort((a, b) => a.x - a.y - (b.x - b.y)) // xa trước, gần sau: cú rơi nào cũng thấy
  .map((t, i) => {
    const k = t.q * 5 + t.r * 11 + 60, front = t.x - t.y > 1.5;
    return { t, i, w: 0.82 + rnd(k) * 0.2, d: 0.72 + rnd(k + 1) * 0.16, h: front ? 1 + rnd(k + 2) * 0.35 : 1.35 + rnd(k + 2) * 1.1 + (t.x - t.y < -1.5 ? 0.5 : 0), wall: WALL[i % 5], roof: ROOF[(i * 3 + 1) % 4], flat: i % 3 === 1, at: 1.8 + i * 0.25 };
  });
const TREES = TILES.filter((t) => t.d === 2 && !t.lane && (t.q * 7 + t.r * 3 + 21) % 3 === 0).map((t, i) => ({ t, i, pine: i % 2 === 0, at: 2.05 + i * 0.5 }));
const UTT_AT = 4.9, BIG = tileAt(UTT), HOME = tileAt("0,0");
// bãi cát: đá cuội và dù đi biển; ô cây: thêm bụi thấp
const BEACH = TILES.filter((t) => t.d === 3 && !t.rock).map((t, i) => ({ t, i, umb: i % 4 === 1, at: 2.6 + i * 0.09 }));
// hạt cát, đốm cỏ: hoa văn chấm nhỏ phủ lên nắp ô đất (sáng và sẫm xen nhau)
const GRAIN = Array.from({ length: 70 }, (_, i) => [rnd(i * 3 + 1) * 96, rnd(i * 3 + 2) * 96, 0.6 + rnd(i * 3 + 3) * 1.3, i % 2]);

// g: thuộc lớp nền (ô đất, bọt, thuyền) vẽ trước bóng đổ; top: nắp ô đất, nơi bóng được phép nằm; sh: khối đổ bóng xuống mặt phẳng z = sh
type It = { m: string; c: string; T: Tf; key: number; glow?: string; o?: number; g?: boolean; top?: boolean; sh?: number; ao?: boolean };

export const Island: Scene = ({ t }) => {
  // ---- giờ trong ngày là một bộ màu có khoá: ngày thoáng và mát, chiều ấm chân trời, đêm ngả lam tím
  const dusk = smooth(seg(t, 5.6, 7.0)), night = smooth(seg(t, 7.0, 8.3));
  const tod = (day: string, du: string, ni: string) => mix3(mix, day, du, ni, dusk, night);
  const amb = mix3(vmix, [0.66, 0.7, 0.82], [0.6, 0.47, 0.6], [0.27, 0.3, 0.52], dusk, night), sunC = mix3(vmix, [0.5, 0.46, 0.36], [0.7, 0.42, 0.22], [0.1, 0.12, 0.2], dusk, night);
  const sa = lerp(-172, -136, smooth(seg(t, 0, 7))) * D, se = lerp(52, 15, smooth(seg(t, 4.6, 7.2))) * D + night * 0.4;
  const sun: V3 = [Math.cos(sa) * Math.cos(se), Math.sin(sa) * Math.cos(se), Math.sin(se)];
  const tint = (c: string, k: number) => { const v = rgb(c); return hex(v.map((x, i) => x * (amb[i] + sunC[i] * k))); };
  // ---- máy quay trực giao: xoay bàn xoay chậm, lùi ra bằng thu phóng thuần (không đổi phối cảnh), dí vào một nhịp khi toà nhà chính rơi xuống
  const zoom = lerp(124, 74, 1 - (1 - seg(t, 0.3, 2.2)) ** 3) + (t > UTT_AT ? 7 * Math.exp(-(t - UTT_AT) * 2.2) : 0);
  const cam: Cam = { az: lerp(-63, -30, smooth(t / 10)), el: 35.26, zoom, cx: 640, cy: 400, at: [0, 0, 1.1] }, L = lens(cam);
  const ca = Math.cos(cam.az * D), sn = Math.sin(cam.az * D), depth = (x: number, y: number) => ca * x + sn * y;
  // ---- nước: dâng dần khi mưa
  const wl = lerp(0, 0.44, smooth(seg(t, 7.4, 10))), wave = (x: number, y: number) => 0.5 * Math.sin(x * 0.5 + t * 1.3) + 0.35 * Math.sin(y * 0.7 - t * 1.1 + x * 0.2) + 0.2 * Math.sin((x + y) * 1.1 + t * 2);
  const deep = tod("#78C2E6", "#6C70C2", "#20265E"), shallow = tod("#B4EAF0", "#EAA6A8", "#4A4F9C");
  const sea = Array<string>(7).fill(""), N = 9, CELL = 1.9;
  const grid: [number, number, number][][] = [];
  for (let i = -N; i <= N; i++) { const row: [number, number, number][] = []; for (let j = -N; j <= N; j++) { const x = i * CELL + (j % 2 ? 0.5 : 0), y = j * CELL, h = wave(x, y), [sx, sy] = L(x, y, wl + h * 0.1); row.push([sx, sy, h]); } grid.push(row); }
  for (let i = 0; i < 2 * N; i++) for (let j = 0; j < 2 * N; j++) {
    const a = grid[i][j], b = grid[i + 1][j], c = grid[i + 1][j + 1], d = grid[i][j + 1], near = Math.hypot((i - N + 0.5) * CELL, (j - N + 0.5) * CELL);
    // mỗi tam giác lấp lánh riêng theo độ dốc của nó; quanh đảo nước nông nên sáng hơn
    [[a, b, c], [a, c, d]].forEach(([p, q, r], k) => {
      const s = (q[2] - p[2]) * 0.9 + (r[2] - p[2]) * 0.6 + (k ? 0.12 : -0.12);
      sea[clamp(Math.round(2.4 + s * 2.6 + (near < 5.4 ? 2 : near < 7 ? 1 : 0)), 0, 6)] += `M${p[0].toFixed(1)},${p[1].toFixed(1)}L${q[0].toFixed(1)},${q[1].toFixed(1)}L${r[0].toFixed(1)},${r[1].toFixed(1)}Z`;
    });
  }
  // ---- gom mọi khối: khoá xếp lớp là độ gần của ô đất nó đứng lên, cộng một chút cho từng tầng đồ vật trên ô đó
  const items: It[] = [], glows: [number, number, number][] = [], pools: [number, number, number, number][] = [], warm = "#FFD27A"; // pools: vũng sáng đèn hắt xuống mặt đất [x, y, z, bán kính]
  const topOf = (tl: Tile) => lerp(-0.7, tl.h, pop(t - tl.at));
  TILES.forEach((tl) => {
    const top = topOf(tl), key = depth(tl.x, tl.y), u = t - tl.at;
    if (top - wl < 0.06) return; // còn dưới nước (chưa trồi, hoặc đã bị nước dâng nuốt)
    // vành bọt ở mép nước, vòng sóng toé lúc ô đất vừa phá mặt nước
    items.push({ m: "i_luc", c: "", g: true, glow: mix(shallow, "#ffffff", 0.75), T: { s: [1.07, 1.07, 0.02], p: [tl.x, tl.y, wl] }, key: key - 0.004 });
    if (u > 0 && u < 0.5) items.push({ m: "i_luc", c: "", g: true, glow: "#ffffff", o: 1 - u / 0.5, T: { s: [1.1 + u * 1.6, 1.1 + u * 1.6, 0.01], p: [tl.x, tl.y, wl] }, key: key - 0.006 });
    // cột đất màu sẫm, thụt xuống dưới nắp một chút để khỏi trùng mặt; nắp mỏng màu sáng đậy lên trên
    if (top - wl > 0.12) items.push({ m: "i_luc", c: tl.side, g: true, T: { s: [0.93, 0.93, top - 0.1 - wl], p: [tl.x, tl.y, wl] }, key });
    items.push({ m: "i_luc", c: tl.top, g: true, top: true, T: { s: [0.955, 0.955, 0.1], p: [tl.x, tl.y, top - 0.1] }, key: key + 0.001 });
  });
  const house = (tl: Tile, w: number, d: number, h: number, wall: string, at: number, wi: number) => {
    const u = t - at, z = topOf(tl) + drop(u), q = squash(u), key = depth(tl.x, tl.y) + 0.002, o: V3 = [tl.x, tl.y, z];
    if (u < 0) return null;
    items.push({ m: "i_hop", c: wall, sh: topOf(tl), ao: true, T: { s: [w, d, h], p: o, q: [1 + q * 0.5, 1 + q * 0.5, 1 - q], o }, key });
    // cửa sổ: mỗi ô một khối mỏng có màu riêng để tự sáng; ban ngày là kính nhạt, đêm xuống thì bật lên từng ô một
    if (u > 0.5) {
      let n = 0;
      for (let f = 0; 0.32 + f * 0.52 + 0.3 < h; f++) [-1, 1].forEach((sd) => [0, 1].forEach((face) => {
        const lit = t > 6.7 + ((wi * 5 + n * 7) % 31) * 0.075 && (wi + n) % 5 !== 0, zz = z + 0.32 + f * 0.52, k = pop(u - 0.5 - n * 0.02, 12, 18);
        n++;
        items.push({
          m: "i_hop", c: "", glow: lit ? warm : tod("#EAF6FF", "#F2D2C8", "#3B3F78"), key: key + 0.0004,
          T: face ? { s: [0.03, 0.2 * k, 0.26 * k], p: [tl.x + w / 2 + 0.012, tl.y + sd * d * 0.23, zz] } : { s: [0.2 * k, 0.03, 0.26 * k], p: [tl.x + sd * w * 0.23, tl.y - d / 2 - 0.012, zz] },
        });
      }));
      if (night > 0.05) { const [gx, gy] = L(tl.x, tl.y, z + h * 0.5); glows.push([gx, gy, 46 + h * 14]); }
      // cửa ra vào, ban công dưới mỗi hàng cửa sổ, cục nóng điều hoà bên hông: đủ để đọc ra nhà ống Hà Nội
      const k = pop(u - 0.6, 12, 18);
      items.push({ m: "i_hop", c: "#7C6F9E", T: { s: [0.18, 0.03, 0.28 * k], p: [tl.x, tl.y - d / 2 - 0.012, z] }, key: key + 0.0004 });
      if (wi % 2 === 0) for (let f = 1; 0.32 + f * 0.52 + 0.3 < h; f++) items.push({ m: "i_hop", c: "#FFFFFF", T: { s: [w * 0.74 * k, 0.09, 0.035], p: [tl.x, tl.y - d / 2 - 0.045, z + 0.29 + f * 0.52] }, key: key + 0.0005 });
      if (h > 1.2) items.push({ m: "i_hop", c: "#E4E6F0", T: { s: [0.07, 0.13 * k, 0.09 * k], p: [tl.x + w / 2 + 0.035, tl.y, z + 0.92] }, key: key + 0.0005 });
    }
    return { u, z, key, o };
  };
  HOUSES.forEach((b) => {
    const r = house(b.t, b.w, b.d, b.h, b.wall, b.at, b.i);
    if (!r) return;
    // mái rơi sau thân nhà một nhịp nhỏ: lăng trụ ngói, hoặc mái bằng có bồn nước inox
    const ur = r.u - 0.14, zr = r.z + b.h + drop(ur), qr = squash(ur);
    if (ur < 0) return;
    if (b.flat) {
      items.push({ m: "i_hop", c: b.roof, sh: topOf(b.t), T: { s: [b.w + 0.1, b.d + 0.1, 0.1], p: [b.t.x, b.t.y, zr] }, key: r.key + 0.001 });
      items.push({ m: "i_tru", c: "#C9D2E6", T: { s: [0.13, 0.13, 0.24 * pop(ur - 0.3)], p: [b.t.x + 0.16, b.t.y + 0.12, zr + 0.1] }, key: r.key + 0.0012 });
    } else items.push({ m: "i_mai", c: b.roof, sh: topOf(b.t), T: { s: [b.w + 0.14, b.d + 0.14, 0.9 * (1 - qr)], p: [b.t.x, b.t.y, zr] }, key: r.key + 0.001 });
  });
  // Tòa nhà đa năng 11 tầng ở 54 Triều Khúc (lưới dựng bằng sculta, xem i_utt_* trong models/phim.sculta): mảnh ghép chính, rơi sau cùng.
  // Thân rơi trước, các lớp mặt tiền bám theo cùng cú nảy; mái tum, lan can, biển chữ rơi sau một nhịp.
  const bu = t - UTT_AT;
  if (bu >= 0) {
    const bz = topOf(BIG), z = bz + drop(bu), q = squash(bu), key = depth(BIG.x, BIG.y) + 0.002, o: V3 = [BIG.x, BIG.y + 0.06, z];
    const T: Tf = { p: o, q: [1 + q * 0.4, 1 + q * 0.4, 1 - q], o }, glass = tod("#9CCBEE", "#D6A6C0", "#353A78");
    ([["i_utt_than", "#F7A04A", 2], ["i_utt_kinh", glass, 1], ["i_utt_hong", glass], ["i_utt_lam", "#F3F4FA"], ["i_utt_san", "#FFFFFF"], ["i_utt_sanh", "#5E6FA8"], ["i_utt_mai", "#FFFFFF", 1], ["i_utt_cot", "#E9E4F2"]] as [string, string, number?][])
      .forEach(([m, c, sh], i) => items.push({ m, c, T, key: key + i * 0.0001, sh: sh ? bz : undefined, ao: sh === 2 }));
    // vệt nắng phản chiếu lướt qua mặt kính: hai dải xiên, mỗi tầng một đoạn để không tràn ra ngoài tấm kính
    if (bu > 0.5 && night < 0.9) [[0.16, 0.5], [0.06, 0.75]].forEach(([w, a], j) => { for (let f = 0; f < 10; f++) {
      const x = ((t * 0.32 + j * 0.22) % 2.4) - 1.5 + f * 0.11;
      if (Math.abs(x) < 0.58 - w / 2) items.push({ m: "i_hop", c: "", glow: "#FFFFFF", o: a * (1 - night), T: { s: [w, 0.006, 0.27], p: [o[0] + x, o[1] - 0.522, z + 0.46 + f * 0.3] }, key: key + 0.00022 });
    } });
    // đêm xuống, từng tầng bật đèn sau tấm kính, từ dưới lên
    if (bu > 0.5) for (let f = 1; f <= 10; f++) if (t > 6.6 + f * 0.09 && f !== 7) items.push({ m: "i_hop", c: "", glow: warm, o: 0.85, T: { s: [1.08, 0.01, 0.2], p: [o[0], o[1] - 0.523, z + 0.47 + f * 0.3] }, key: key + 0.00025 });
    const ur = bu - 0.16, zr = bz + drop(ur);
    if (ur >= 0) {
      const R: Tf = { p: [o[0], o[1], zr], q: [1, 1, 1 - squash(ur)], o: [o[0], o[1], zr + 3.42] };
      ([["i_utt_tum", "#FFE3C6", 1], ["i_utt_lan", "#F7A04A"], ["i_utt_bien", "#2F3A6B"], ["i_utt_chu", night > 0.3 ? "#FFE49A" : "#FFFFFF"]] as [string, string, number?][])
        .forEach(([m, c, sh], i) => items.push({ m, c, T: R, key: key + 0.001 + i * 0.0001, sh: sh ? bz : undefined }));
    }
    if (night > 0.05 && bu > 0.5) { const [gx, gy] = L(o[0], o[1], z + 1.8); glows.push([gx, gy, 110]); pools.push([o[0], o[1] - 0.9, bz, 0.8]); }
  }
  TREES.forEach(({ t: tl, i, pine, at }) => {
    const k = pop(t - at), z = topOf(tl), key = depth(tl.x, tl.y) + 0.002, sway = Math.sin(t * 1.6 + i) * 2.5;
    if (k <= 0) return;
    [[-0.34, 0.1, 1], [0.3, -0.24, 0.78]].forEach(([dx, dy, s], j) => {
      const x = tl.x + dx, y = tl.y + dy, o: V3 = [x, y, z];
      items.push({ m: "i_tru", c: "#B08968", sh: z, T: { s: [0.06 * s, 0.06 * s, 0.34 * s * k], p: o }, key: key + j * 0.0001 });
      items.push(pine !== !!j
        ? { m: "i_non", c: "#6FBF9A", sh: z, T: { s: [0.34 * s * k, 0.34 * s * k, 0.95 * s * k], p: [x, y, z + 0.26 * s * k], ry: sway, o }, key: key + 0.0002 + j * 0.0001 }
        : { m: "p_hoa", c: "#8AD4A0", sh: z, T: { s: 0.4 * s * k, p: [x, y, z + 0.66 * s * k], ry: sway, o }, key: key + 0.0002 + j * 0.0001 });
    });
  });
  TREES.forEach(({ t: tl, i, at }) => [[0.4, 0.42, 0.17], [-0.1, -0.5, 0.13], [-0.55, -0.3, 0.11]].forEach(([dx, dy, r], j) => {
    const k = pop(t - at - 0.2 - j * 0.08), z = topOf(tl);
    if (k > 0) items.push({ m: "p_hoa", c: j === 1 ? "#F2A7B8" : "#7CC79A", sh: z, T: { s: [r * k, r * k, r * 0.8 * k], p: [tl.x + dx, tl.y + dy, z + r * 0.5 * k] }, key: depth(tl.x, tl.y) + 0.0019 + j * 0.00001 });
  }));
  BEACH.forEach(({ t: tl, i, umb, at }) => {
    const k = pop(t - at), z = topOf(tl), key = depth(tl.x, tl.y) + 0.002, x = tl.x + (rnd(i + 70) - 0.5) * 0.6, y = tl.y + (rnd(i + 80) - 0.5) * 0.6;
    if (k <= 0 || z - wl < 0.05) return;
    items.push({ m: "i_luc", c: "#C9BFD8", sh: z, T: { s: [0.1 * k, 0.08 * k, 0.06 * k], p: [x + 0.3, y - 0.2, z], rz: i * 40 }, key });
    if (!umb) return;
    items.push({ m: "i_tru", c: "#FFFFFF", sh: z, T: { s: [0.015, 0.015, 0.42 * k], p: [x, y, z] }, key: key + 0.0001 });
    items.push({ m: "i_non", c: i % 8 === 1 ? "#EC9480" : "#82A9DC", sh: z, T: { s: [0.3 * k, 0.3 * k, 0.12 * k], p: [x, y, z + 0.36 * k], rz: t * 20 }, key: key + 0.0002 });
  });
  // đèn đường dọc lối đi: đêm xuống là thứ sáng đầu tiên
  LANE.map(tileAt).forEach((tl, i) => {
    const k = pop(t - 3.6 - i * 0.28), z = topOf(tl), x = tl.x - 0.52, y = tl.y - 0.3, on = t > 6.4 + i * 0.12;
    if (k <= 0) return;
    items.push({ m: "i_tru", c: "#8F88AC", sh: z, T: { s: [0.03, 0.03, 0.62 * k], p: [x, y, z] }, key: depth(tl.x, tl.y) + 0.0021 });
    items.push({ m: "p_hoa", c: "#FFF6DA", glow: on ? "#FFE49A" : undefined, T: { s: 0.085 * k, p: [x, y, z + 0.68 * k] }, key: depth(tl.x, tl.y) + 0.0022 });
    if (on) { const [gx, gy] = L(x, y, z + 0.68); glows.push([gx, gy, 34]); pools.push([x, y, z, 0.62]); }
  });
  // Phú: cưỡi ô đất đầu tiên trồi lên khỏi mặt nước, rồi đứng giữa lối đi nhìn phố mọc quanh mình
  // Phú là hình vẽ mềm (không phải khối ghép) dựng đứng tại ô giữa; màu theo giờ trong ngày như mọi thứ khác, không nét viền
  const pz = topOf(HOME), [phx, phy] = L(0.1, 0.1, pz), PSKIN: Skin = { mode: "ink", line: tint("#8A6A8C", 0.5), w: 0.01, ink: tint("#4A3560", 0.4), cheek: "blush", map: (c) => (c.startsWith("#") && c.length === 7 ? tint(c, 0.62) : c) };
  // con thuyền nhỏ lượn quanh đảo, dập dềnh theo đúng hàm sóng của mặt nước
  { const a = -0.75 + t * 0.045, bx = Math.cos(a) * 6.2, by = Math.sin(a) * 6.2, o: V3 = [bx, by, wl + wave(bx, by) * 0.1 - 0.05], rz = a / D + 90, T = { p: o, o, rz, rx: Math.sin(t * 2) * 5 };
    items.push({ m: "i_thuyen", c: "#EC9480", g: true, T, key: depth(bx, by) }, { m: "i_buom", c: "#FFFDF6", g: true, T: { ...T, p: [o[0], o[1], o[2] + 0.3] as V3 }, key: depth(bx, by) + 0.001 }); }
  // mây ít mặt kéo tới từ phía xa
  const cloud = smooth(seg(t, 5.8, 7.6));
  if (cloud > 0) [[-4.5, 4.5, 6.2, 1.3], [1.5, 5.8, 6.8, 1], [-1, -1.5, 7.3, 1.15]].forEach(([x, y, z, s], i) => {
    const cx = x - (1 - cloud) * 15 + Math.sin(t * 0.4 + i) * 0.3;
    [[0, 0, 0, 1.2], [1.1, 0.2, -0.1, 0.85], [-1, -0.2, -0.12, 0.8], [0.3, 0.5, 0.3, 0.7]].forEach(([dx, dy, dz, k], j) =>
      items.push({ m: "p_hoa", c: "#F6F2FF", T: { s: [1.25 * k * s, 1.05 * k * s, 0.62 * k * s], p: [cx + dx * s, y + dy * s, z + dz * s] }, key: 900 + i + j * 0.01 }));
  });
  items.sort((a, b) => a.key - b.key);
  // vẽ hai lượt: nền trước, rồi bóng đổ (chỉ nằm trên nắp ô đất), rồi mọi thứ đứng trên nền
  const drawn = items.map((it) => ({ it, d: solid(it.m, cam, it.T, it.sh ?? false, sun, 0, BANDS) }));
  // bóng tiếp xúc (ambient occlusion): vệt sẫm sát chân khối lớn, có cả ban đêm vì không phụ thuộc mặt trời
  const ao = drawn.filter(({ it }) => it.ao).map(({ it }) => solid(it.m, cam, it.T, it.sh ?? 0, [0, 0, 1]).shade).join("");
  const shadeOp = lerp(0.34, 0.45, dusk) * (1 - night), shades = shadeOp > 0.01 ? drawn.map(({ d }) => d.shade).join("") : "", tops = drawn.filter(({ it }) => it.top).map(({ d }) => d.facet!.join("")).join("");
  const paint = ({ it, d }: (typeof drawn)[number], i: number) => it.glow
    ? <path key={i} d={d.facet!.join("")} fill={it.glow} opacity={it.o} />
    : <g key={i}>{d.facet!.map((p, k) => p && <path key={k} d={p} fill={tint(it.c, k / (BANDS - 1))} />)}</g>;
  const rain = seg(t, 6.4, 7.3), f24 = Math.floor(t * 24), [lx, ly] = L(BIG.x, BIG.y, topOf(BIG) + 4.45), label = pop(t - UTT_AT - 0.45, 9, 15);
  const TITLE = "TRIỀU KHÚC".split("");
  const sunUp = (0.55 + dusk * 0.6) * (1 - night) * (1 - cloud * 0.75), sx0 = lerp(120, 60, dusk), sy0 = lerp(-30, 90, dusk);
  // sấm chớp giữa cơn mưa: hai nháy sáng liền nhau, tia sét hiện cùng nháy đầu
  const flash = Math.max(0, 1 - Math.abs(t - 8.2) / 0.06) + 0.6 * Math.max(0, 1 - Math.abs(t - 8.42) / 0.05), bolt = "M980,-10L948,92L972,96L930,210L956,214L905,340";
  return (
    <g>
      <defs>
        <linearGradient id="is-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={tod("#BCE2FF", "#7B6CC6", "#191D48")} /><stop offset="1" stopColor={tod("#FDF1E4", "#FFB68C", "#4B4A90")} /></linearGradient>
        {/* phía xa tan vào dải màu trời: không có đường chân trời */}
        <linearGradient id="is-haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={tod("#BCE2FF", "#7B6CC6", "#191D48")} /><stop offset="0.16" stopColor={tod("#D9EBF8", "#C58FB0", "#2C2E66")} stopOpacity="0.96" /><stop offset="0.5" stopColor={tod("#FDF1E4", "#FFB68C", "#4B4A90")} stopOpacity="0" /></linearGradient>
        <radialGradient id="is-glow"><stop offset="0" stopColor="#FFD27A" stopOpacity="0.5" /><stop offset="1" stopColor="#FFD27A" stopOpacity="0" /></radialGradient>
        <clipPath id="is-water"><rect width={1280} height={150} /></clipPath>
        <pattern id="is-tex" width={96} height={96} patternUnits="userSpaceOnUse">{GRAIN.map(([x, y, r, l], i) => <circle key={i} cx={x} cy={y} r={r} fill={l ? "#FFFFFF" : "#5A4E8C"} opacity={l ? 0.32 : 0.16} />)}</pattern>
        <filter id="is-soft" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation={1.3} /></filter>
        <filter id="is-soft2" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation={zoom * 0.05} /></filter>
        <radialGradient id="is-pool"><stop offset="0" stopColor="#FFD98A" stopOpacity="0.75" /><stop offset="0.5" stopColor="#FFB45E" stopOpacity="0.28" /><stop offset="1" stopColor="#FFB45E" stopOpacity="0" /></radialGradient>
        <linearGradient id="is-ray" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={tod("#FFF4D6", "#FFC27A", "#FFC27A")} stopOpacity="0.9" /><stop offset="1" stopColor="#FFE0B0" stopOpacity="0" /></linearGradient>
        <radialGradient id="is-sun"><stop offset="0" stopColor="#FFFBEA" stopOpacity="0.95" /><stop offset="0.25" stopColor={tod("#FFF1C8", "#FFC48A", "#FFC48A")} stopOpacity="0.6" /><stop offset="1" stopColor={tod("#FFF1C8", "#FF9F7A", "#FF9F7A")} stopOpacity="0" /></radialGradient>
      </defs>
      <rect width={1280} height={720} fill="url(#is-sky)" />
      {sea.map((d, i) => d && <path key={i} d={d} fill={i === 6 ? mix(shallow, "#ffffff", 0.35 * (1 - night * 0.85)) : mix(deep, shallow, (i / 5.5) * (1 - night * 0.35))} />)}
      {/* nắng lấp lánh trên mặt biển: những ngôi sao bốn cánh nhỏ chớp tắt */}
      {night < 0.9 && Array.from({ length: 30 }, (_, i) => { const x = rnd(i + 500) * 1280, y = 260 + rnd(i + 600) * 460, a = Math.max(0, Math.sin(t * (2 + rnd(i) * 3) + i * 2.1)) ** 6, r = 3 + rnd(i + 7) * 5; return a > 0.02 && <path key={i} d={`M${(x - r).toFixed(1)},${y.toFixed(1)}Q${x.toFixed(1)},${y.toFixed(1)} ${x.toFixed(1)},${(y - r).toFixed(1)}Q${x.toFixed(1)},${y.toFixed(1)} ${(x + r).toFixed(1)},${y.toFixed(1)}Q${x.toFixed(1)},${y.toFixed(1)} ${x.toFixed(1)},${(y + r).toFixed(1)}Q${x.toFixed(1)},${y.toFixed(1)} ${(x - r).toFixed(1)},${y.toFixed(1)}Z`} fill="#FFFFFF" opacity={a * (1 - night) * (1 - rain * 0.7)} />; })}
      {/* mưa rơi xuống biển: gợn tròn loang ra */}
      {rain > 0 && Array.from({ length: 24 }, (_, i) => { const u = (t * 1.3 + rnd(i + 900)) % 1, c = Math.floor(t * 1.3 + rnd(i + 900)), x = rnd(i * 7 + c * 13) * 1280, y = 300 + rnd(i * 5 + c * 11) * 420; return <ellipse key={i} cx={x} cy={y} rx={4 + u * 26} ry={2 + u * 11} fill="none" stroke="#EAF0FF" strokeWidth={1.3} opacity={rain * (1 - u) * 0.6} />; })}
      <rect width={1280} height={720} fill="url(#is-haze)" />
      {/* mặt trời ở góc trên trái và những dải nắng xiên chiếu qua cảnh: mạnh nhất lúc chiều tà, tắt khi đêm và khi mây kéo tới */}
      {sunUp > 0.01 && <g style={{ mixBlendMode: "screen" }} opacity={sunUp}>
        <circle cx={sx0} cy={sy0} r={210} fill="url(#is-sun)" />
        {[[-0.06, 0.05], [0.14, 0.08], [0.3, 0.04], [0.47, 0.07], [0.66, 0.035]].map(([a, w], i) => { const b = a + Math.sin(t * 0.5 + i) * 0.02, L1 = 1500; return <path key={i} d={`M${sx0},${sy0}L${(sx0 + Math.cos(b - w) * L1).toFixed(1)},${(sy0 + Math.sin(b - w) * L1).toFixed(1)}L${(sx0 + Math.cos(b + w) * L1).toFixed(1)},${(sy0 + Math.sin(b + w) * L1).toFixed(1)}Z`} fill="url(#is-ray)" opacity={0.16 + 0.08 * Math.sin(t * 1.1 + i * 2)} />; })}
      </g>}
      {night > 0.05 && Array.from({ length: 36 }, (_, i) => <circle key={i} cx={rnd(i + 4) * 1280} cy={rnd(i + 90) * 190} r={1 + rnd(i) * 1.6} fill="#FFF6DA" opacity={night * ((f24 + i * 5) % 17 < 3 ? 0.3 : 0.9) * (1 - rnd(i + 90) * 0.6)} />)}
      {/* đàn chim lượn vòng */}
      {dusk < 0.9 && [0, 1, 2].map((i) => { const a = t * 0.7 + i * 0.5, x = 260 + Math.cos(a) * 90 + i * 26, y = 170 + Math.sin(a) * 34 + i * 12, w = 7 + Math.sin(t * 9 + i) * 3; return <path key={i} d={`M${(x - 9).toFixed(1)},${(y - w).toFixed(1)}L${x.toFixed(1)},${y.toFixed(1)}L${(x + 9).toFixed(1)},${(y - w).toFixed(1)}`} fill="none" stroke={tod("#7A86B8", "#5A4E8C", "#5A4E8C")} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" opacity={1 - dusk} />; })}
      {drawn.filter(({ it }) => it.g).map(paint)}
      <clipPath id="is-gnd"><path d={tops} /></clipPath>
      {/* bóng đổ một màu, cả nhóm cùng độ trong để chỗ chồng nhau không sẫm gấp đôi; chiều tà nắng thấp nên bóng dài ra */}
      <rect width={1280} height={720} clipPath="url(#is-gnd)" fill="url(#is-tex)" opacity={0.55} />
      <g clipPath="url(#is-gnd)" fill={tod("#4B4C8E", "#5B3570", "#1A1C48")}>
        <path d={ao} stroke={tod("#4B4C8E", "#5B3570", "#1A1C48")} strokeWidth={zoom * 0.09} strokeLinejoin="round" opacity={0.3} filter="url(#is-soft2)" />
        <g opacity={shadeOp} filter="url(#is-soft)">
          <path d={shades} />
          {pz > wl && <ellipse cx={phx + 9} cy={phy + 2} rx={zoom * 0.2} ry={zoom * 0.08} />}
        </g>
        {/* vũng sáng ấm dưới đèn đường và trước sảnh trường, nằm phẳng trên mặt đất */}
        {night > 0.05 && pools.map(([x, y, z, r], i) => <circle key={i} r={1} fill="url(#is-pool)" opacity={night} style={{ mixBlendMode: "screen" }} transform={plane(cam, [x, y, z + 0.01], [r, 0, 0], [0, r, 0])} />)}
      </g>
      {/* mưa rơi xuống mặt đất: vòng tóe nhỏ trên nắp ô đất */}
      {rain > 0 && TILES.map((tl, i) => { const u = (t * 1.7 + rnd(i + 200)) % 1, z = topOf(tl), [x, y] = L(tl.x + (rnd(i + Math.floor(t * 1.7 + rnd(i + 200)) * 9) - 0.5) * 1.1, tl.y + (rnd(i + 300 + Math.floor(t * 1.7)) - 0.5) * 1.1, z); return z > wl + 0.05 && <ellipse key={i} cx={x} cy={y} rx={u * zoom * 0.14} ry={u * zoom * 0.07} fill="none" stroke="#F2F4FF" strokeWidth={1.4} opacity={rain * (1 - u) * 0.8} />; })}
      {drawn.filter(({ it }) => !it.g).map(paint)}
      {pz > wl && <SkinCtx.Provider value={PSKIN}><Puppet shadow={false} look={{ ...PHU.adult, bag: true }} p={{ ...POSE, x: phx, y: phy - Math.abs(Math.sin(t * 3.1)) * 3, s: zoom / 180, face: t > UTT_AT && t < 6.4 ? "wow" : "smile", hr: Math.sin(t * 0.9) * 8, aR: t > UTT_AT + 0.3 && t < 6.6 ? [150 + Math.sin(t * 9) * 12, 20] : POSE.aR }} /></SkinCtx.Provider>}
      {/* quầng ấm quanh thứ gì tự phát sáng: trong đêm chỉ chúng còn giữ màu */}
      {glows.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="url(#is-glow)" opacity={night * 0.55} />)}
      {rain > 0 && Array.from({ length: 70 }, (_, i) => { const x = (rnd(i) * 1500 + t * 90) % 1500 - 100, y = ((rnd(i + 30) * 800 + t * (900 + rnd(i + 5) * 400)) % 800) - 40; return <path key={i} d={`M${x.toFixed(0)},${y.toFixed(0)}l-7,26`} stroke="#E6EEFF" strokeWidth={2} strokeLinecap="round" opacity={rain * 0.5} />; })}
      {flash > 0 && <g><rect width={1280} height={720} fill="#E8ECFF" opacity={flash * 0.45} style={{ mixBlendMode: "screen" }} /><path d={bolt} fill="none" stroke="#B9C4FF" strokeWidth={9} opacity={flash * 0.5} strokeLinejoin="round" /><path d={bolt} fill="none" stroke="#FFFFFF" strokeWidth={3} opacity={flash} strokeLinejoin="round" /></g>}
      {/* nhãn của toà nhà chính: bật ra sau cú rơi */}
      {label > 0 && (
        <g transform={`translate(${lx.toFixed(1)},${ly.toFixed(1)}) scale(${label.toFixed(3)})`}>
          <path d="M-128,-44h256a22,22 0 0 1 0,44h-112l-16,18l-16,-18h-112a22,22 0 0 1 0,-44Z" fill="#2F3A6B" opacity={0.25} transform="translate(0,5)" />
          <path d="M-128,-44h256a22,22 0 0 1 0,44h-112l-16,18l-16,-18h-112a22,22 0 0 1 0,-44Z" fill="#FFFAF0" />
          <text className="geo" textAnchor="middle" y={-13} fontSize={25} fontWeight={700} letterSpacing={3.5} fill="#3D4780">54 TRIỀU KHÚC</text>
        </g>
      )}
      {/* tựa cư xử như ô đất: từng chữ trồi lên khỏi mép nước, quá đích rồi lắng, sau đó chìm lại */}
      <g clipPath="url(#is-water)" className="geo" fontSize={52} fontWeight={700} textAnchor="middle">
        {TITLE.map((ch, i) => { const up = pop(t - 0.7 - i * 0.07, 9, 15), down = smooth(seg(t, 3.3 + i * 0.05, 3.7 + i * 0.05)), y = 134 + (1 - up) * 80 + down * 80, x = 640 + (i - (TITLE.length - 1) / 2) * 50; return up > 0 && down < 1 && <g key={i}><text x={x} y={y + 4} fill="#2F3A6B" opacity={0.55}>{ch}</text><text x={x} y={y} fill="#FFF8EC">{ch}</text></g>; })}
      </g>
    </g>
  );
};
