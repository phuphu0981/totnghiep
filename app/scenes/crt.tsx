// 15 · CRT ASCII Terminal — đêm Noel 25/12/2026 trên một màn hình đơn sắc: mai là lễ tốt nghiệp.
// Style "CRT ASCII Terminal" trong Lemo-Opuscar của Lemomo (LemoLab): mọi thứ trên màn là ký tự thật đặt trên lưới ô chữ
// (64 cột, ô 20 × 40) cho đầu ra của máy, sáng bằng phốt-pho hổ phách. Cây thông thì in trên lưới mịn gấp 8 lần bằng hàng vạn
// con chữ 1-2 điểm ảnh, đủ màu như màn hình màu: lá kim xanh, tuyết, quả châu, đèn, ngôi sao, quà. Chữ không bao giờ rời lưới.
// Máy quay duy nhất là cỡ chữ: cuối chương đẩy vào ngôi sao cho tới khi đọc được chữ lát nên nó.
// Phụ đề là đầu ra của máy: dải LOG ở đáy màn, nằm ngoài lưới bị thu phóng.
import type { ReactNode } from "react";
import { clamp, lerp, rnd, seg } from "../motion.ts";
import type { Scene } from "./index.tsx";

const CW = 20, CH = 40, COLS = 64, FS = 50; // VT323: ô chữ rộng 0,4 em, cao 0,8 em
const DIM = "#8F4C08", MID = "#FFB000", BOLD = "#FFE6A8", ICE = "#D6F6FF", GLASS = "#0E0803";
const LV = [DIM, MID, BOLD];

// ---- cây thông vi mô: một lưới chữ thứ hai, mịn gấp 7-10 lần (ô 2,8 × 4,2: hàng sát hơn cỡ chữ để nét các hàng liền nhau, mỗi con chữ chỉ 1-2 điểm ảnh), dựng một lần lúc nạp.
// Đứng xa thì chữ hoà thành ảnh: tầng lá kim xanh, tuyết đọng trên cành, quả châu, dây kim tuyến, đèn, ngôi sao, hộp quà trên nền tuyết.
// Mật độ nét của ký tự là độ sáng (" .:-=+*#%@"), màu là sắc độ; phía trái đón sáng, phía phải khuất.
const FS2 = 7, CW2 = 2.8, CH2 = 4.2, X0 = 500, NC = 272, NR = 153, CX = 880, SY = 74;
type Fine = [string, string, number]; // ký tự, màu, nhóm: 0 đứng yên, 1..3 đèn nháy lệch pha, 4 ngôi sao, 5 tia sáng
const FINE: (Fine | undefined)[] = new Array(NC * NR);
const put = (c: number, r: number, ch: string, col: string, g = 0) => { if (c >= 0 && c < NC && r >= 0 && r < NR) FINE[r * NC + c] = [ch, col, g]; };
const cellAt = (x: number, y: number) => [Math.floor((x - X0) / CW2), Math.floor(y / CH2)];
const shade = (h: string, k: number) => "#" + [1, 3, 5].map((i) => Math.round(clamp(parseInt(h.slice(i, i + 2), 16) * (k < 0 ? 1 + k : 1) + (k > 0 ? (255 - parseInt(h.slice(i, i + 2), 16)) * k : 0), 0, 255)).toString(16).padStart(2, "0")).join("");
const RAMP = ".:-=+*#%@", GREEN = ["#0E4424", "#186B35", "#25984A", "#46C464", "#9BEB98"], SNOW = ["#7F9CBB", "#C3DDF2", "#FFFFFF"];
const H = (i: number) => rnd(i * 1.37 + 11);
// tám tầng cành: tầng trên phủ lên tầng dưới; mép dưới mỗi tầng rủ xuống thành ngọn lá lượn sóng
const TIERS = Array.from({ length: 8 }, (_, i) => ({ ya: 100 + i * 50, yb: 158 + i * 54.6, wb: 46 + i * 36 }));
const inTree = (x: number, y: number, jit = 0) => {
  const dx = x - CX;
  for (let i = 0; i < TIERS.length; i++) {
    const { ya, yb, wb } = TIERS[i], edge = yb + 10 * (dx / wb) ** 2 - 7 * Math.abs(Math.sin(dx * 0.09 + i * 1.7));
    if (y < ya || y > edge) continue;
    const ry = (y - ya) / (edge - ya), hw = wb * (i ? 0.3 + 0.7 * ry : ry) ** 0.9 + jit;
    if (Math.abs(dx) <= hw) return { i, ry, hw, edge, nx: dx / hw };
  }
  return null;
};
// nền tuyết và bóng của cây đổ về bên phải
for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) {
  const x = X0 + (c + 0.5) * CW2, y = (r + 0.5) * CH2, e = ((x - CX) / 400) ** 2 + ((y - 604) / 50) ** 2, n = rnd(c * 13 + r * 7 + 3);
  if (y < 548 || (e > 1 && y < 616) || x > 1270) continue;
  const sh = y < 572 && x > CX - 120 && x < CX + 330 ? 0.35 : 0, L = clamp(0.75 - (y - 560) * 0.004 + (n - 0.5) * 0.5 - sh - (x - CX) * 0.0004);
  if (n < 0.12) continue;
  put(c, r, RAMP[Math.floor(L * 5)], L < 0.35 ? "#4D6A8C" : SNOW[Math.min(2, Math.floor(L * 3))]);
}
// thân cây: vỏ sần màu nâu
for (let y = 520; y < 570; y += CH2) for (let x = CX - 15; x < CX + 15; x += CW2) { const [c, r] = cellAt(x, y), n = rnd(c * 3 + r * 17); put(c, r, n > 0.5 ? "|" : n > 0.2 ? "#" : ":", x < CX - 4 ? "#9A5B2B" : x < CX + 6 ? "#7A4520" : "#4E2B14"); }
// tán lá kim và tuyết đọng
for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) {
  const x = X0 + (c + 0.5) * CW2, y = (r + 0.5) * CH2, n = rnd(c * 7 + r * 131 + 9), T = inTree(x, y, (n - 0.5) * 5);
  if (!T) continue;
  const { i, ry, hw, edge, nx } = T, dx = x - CX;
  const ridge = Math.sin((y - Math.abs(dx) * 0.5) * 0.32 + i * 2), snow = (hw - Math.abs(dx) < 4.5 && n > 0.3 && ry > 0.2) || (ridge > 0.8 && ry > 0.3 && n > 0.2) || (y > edge - 5 && n > 0.4);
  if (snow) { const L = clamp(0.55 - nx * 0.3 + rnd(c + r * 3) * 0.3); put(c, r, "'.:*o"[Math.floor(L * 4.99)], SNOW[Math.min(2, Math.floor(L * 3))]); continue; }
  const L = clamp(0.5 - nx * 0.32 + (ry - 0.45) * 0.9 + (n - 0.5) * 0.35 + Math.sin(dx * 0.7 + y * 1.3) * 0.08);
  put(c, r, n < 0.22 ? (dx < 0 ? "/" : "\\") : RAMP[Math.floor(L * 8.99)], GREEN[Math.floor(L * 4.99)]);
}
// quả châu: tròn, sáng ở góc trên trái, sẫm ở góc dưới phải, có móc treo vàng
const BAUB = ["#FF3B4E", "#FFC23D", "#3FA9FF", "#C77DFF", "#FF7AC0", "#FF8A2A", "#E8E8F0"];
for (let k = 0, n = 0; n < 40 && k < 3000; k++) {
  const x = CX + (H(k) - 0.5) * 560, y = 120 + H(k + 999) * 420, T = inTree(x, y), R = 5 + H(k + 77) * 4;
  if (!T || T.hw - Math.abs(x - CX) < R + 4) continue;
  const col = BAUB[n++ % BAUB.length];
  for (let yy = y - R; yy <= y + R; yy += CH2 * 0.5) for (let xx = x - R; xx <= x + R; xx += CW2 * 0.5) {
    const d = Math.hypot(xx - x, (yy - y) * 0.9) / R, [c, r] = cellAt(xx, yy);
    if (d > 1) continue;
    const hi = xx < x && yy < y && d < 0.55, lo = xx > x && yy > y && d > 0.5;
    put(c, r, hi ? "*" : d < 0.45 ? "@" : d < 0.8 ? "O" : "o", hi ? "#FFFFFF" : lo ? shade(col, -0.45) : col);
  }
  const [c, r] = cellAt(x, y - R - 2); put(c, r, "n", "#FFD86B");
}
// dây kim tuyến quấn chéo, đèn nhỏ đính dọc dây và rải trong tán: ba nhóm nháy lệch pha
const LIGHTS = ["#FF4D5E", "#FFD84D", "#5EC8FF", "#7DFF8A", "#FF8AD8"];
let li = 0;
for (let j = 0; j < 6; j++) for (let x = CX - 320; x < CX + 320; x += CW2) {
  const y = 170 + j * 66 + 0.24 * (x - CX) + 7 * Math.cos((x - CX) * 0.025), T = inTree(x, y);
  if (!T || T.hw - Math.abs(x - CX) < 3) continue;
  const [c, r] = cellAt(x, y), step = Math.round((x - CX) / CW2);
  if (step % 6 === 0) put(c, r, "*", LIGHTS[li % 5], 1 + (li++ % 3));
  else put(c, r, step % 3 ? "~" : "o", step % 3 ? "#E8B04A" : "#FFE08A");
}
for (let k = 0, n = 0; n < 90 && k < 4000; k++) { const x = CX + (H(k + 5000) - 0.5) * 600, y = 115 + H(k + 7000) * 430, T = inTree(x, y); if (!T || T.hw - Math.abs(x - CX) < 3) continue; const [c, r] = cellAt(x, y); put(c, r, n % 2 ? "o" : "*", LIGHTS[n % 5], 1 + (n++ % 3)); }
// ngôi sao trên ngọn: hình sao năm cánh lát bằng chữ của ngày mai, đọc được khi máy đẩy vào; tia sáng toả ra tám hướng
const MSG = [..."26/12 TỐT NGHIỆP · "];
const inStar = (px: number, py: number) => {
  const P = Array.from({ length: 10 }, (_, i) => { const a = (i * 36 - 90) * (Math.PI / 180), R = i % 2 ? 19 : 46; return [CX + Math.cos(a) * R, SY + Math.sin(a) * R]; });
  let inside = false;
  for (let i = 0, j = 9; i < 10; j = i++) if ((P[i][1] > py) !== (P[j][1] > py) && px < ((P[j][0] - P[i][0]) * (py - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) inside = !inside;
  return inside;
};
for (let r = 0; r < 30; r++) for (let c = 0; c < NC; c++) {
  const x = X0 + (c + 0.5) * CW2, y = (r + 0.5) * CH2, d = Math.hypot(x - CX, y - SY);
  // chữ chỉ ở hàng chẵn: hàng sát nhau làm dấu mũ của hàng dưới đè lên hàng trên; hàng lẻ là vạch sáng lót giữa
  if (inStar(x, y)) put(c, r, r % 2 ? "-" : MSG[(c + r * 3) % MSG.length], d < 12 ? "#FFF6C8" : d < 26 ? "#FFD24A" : "#E89A1E", 4);
}
for (let k = 0; k < 8; k++) for (let d = 52; d < 52 + (k % 2 ? 22 : 44); d += 2.6) {
  const a = (k * 45 - 90) * (Math.PI / 180), [c, r] = cellAt(CX + Math.cos(a) * d, SY + Math.sin(a) * d * 0.9);
  if (!FINE[r * NC + c]) put(c, r, "|/-\\|/-\\"[k], "#FFF1B5", 5);
}
// hộp quà: mặt trước có hoa văn giấy gói, mặt nóc sáng, mặt hông sẫm, ruy băng chữ thập và nơ; xếp từ sau ra trước
const GIFTS: [number, number, number, number, string, string][] = [
  [1040, 600, 86, 44, "#FF8A2A", "#3FA9FF"], [715, 606, 48, 70, "#3E8EF0", "#FFFFFF"], [985, 612, 64, 56, "#2FB36A", "#FF3B4E"], [640, 616, 70, 46, "#E8384F", "#FFD84D"],
  [1150, 620, 54, 34, "#FF6FB5", "#FFFFFF"], [790, 626, 90, 38, "#9B59F0", "#FFC23D"], [575, 630, 40, 28, "#22B8C8", "#FF6FB5"], [895, 634, 62, 30, "#FFC23D", "#E8384F"],
];
GIFTS.forEach(([cx, by, w, h, col, rib], gi) => {
  const dep = w * 0.36, ddx = dep * 0.6, ddy = -dep * 0.42, top = by - h, L = cx - w / 2, R = cx + w / 2;
  for (let y = top + ddy; y < by + 6; y += CH2) for (let x = L - 4; x < R + ddx + 12; x += CW2) {
    const [c, r] = cellAt(x, y), n = rnd(c * 5 + r * 19 + gi);
    if (y >= by && y < by + 6 && x > L && x < R + ddx + 8) { put(c, r, ".", "#4D6A8C"); continue; } // bóng hộp trên tuyết
    if (x >= L && x <= R && y >= top && y < by) { // mặt trước
      const rb = Math.abs(x - cx) < w * 0.07 || Math.abs(y - (top + h / 2)) < h * 0.07;
      const pat = gi % 3 === 0 ? (c + r) % 7 < 2 : gi % 3 === 1 ? (c % 6 === 0 && r % 3 === 0) : r % 4 === 0;
      put(c, r, rb ? (Math.abs(x - cx) < w * 0.07 ? "|" : "=") : pat ? (gi % 3 === 1 ? "o" : "/") : "#", rb ? rib : pat ? shade(col, 0.35) : col);
    } else if (x > R && x <= R + ddx && y >= top + ddy * ((x - R) / ddx) && y < by + ddy * ((x - R) / ddx)) { // mặt hông
      const s = (x - R) / ddx, rb = Math.abs(y - (top + h / 2 + ddy * s)) < h * 0.07;
      put(c, r, rb ? "=" : "%", rb ? shade(rib, -0.3) : shade(col, -0.4));
    } else if (y < top && y >= top + ddy) { // mặt nóc
      const s = (y - top) / ddy, xl = L + ddx * s;
      if (x < xl || x > xl + w) continue;
      const rb = Math.abs(x - (cx + ddx * s)) < w * 0.07 || Math.abs(s - 0.5) < 0.14;
      put(c, r, rb ? "+" : n > 0.8 ? "*" : ":", rb ? rib : n > 0.8 ? "#FFFFFF" : shade(col, 0.3));
    }
  }
  // nơ: hai vòng tròn dẹt hai bên tâm nóc và hai đuôi
  const bx = cx + ddx / 2, byy = top + ddy / 2;
  for (let y = byy - 9; y < byy + 6; y += CH2 * 0.5) for (let x = bx - 12; x < bx + 12; x += CW2 * 0.5) {
    const [c, r] = cellAt(x, y), lo = Math.hypot((x - bx + 5.5) / 6, (y - byy + 3) / 4), ro = Math.hypot((x - bx - 5.5) / 6, (y - byy + 3) / 4);
    if (lo < 1 || ro < 1) put(c, r, Math.min(lo, ro) > 0.6 ? "8" : "&", Math.min(lo, ro) > 0.6 ? rib : shade(rib, -0.25));
  }
});
// gom thành từng lớp chữ: mỗi màu một dòng chữ cho mỗi hàng (ô khác màu để trống), nhóm nào riêng nhóm nấy.
// Ngôi sao có chữ tiếng Việt mà phông VT323 thiếu dấu: chữ mượn phông khác lệch bước, nên đặt từng ký tự vào đúng ô của nó.
const LAYERS: ReactNode[][] = [[], [], [], [], [], []];
{
  const rows = new Map<string, { g: number; col: string; r: number; c0: number; s: string[] }>();
  FINE.forEach((f, i) => {
    if (!f) return;
    const r = Math.floor(i / NC), c = i % NC, key = `${f[2]}|${f[1]}|${r}`;
    let row = rows.get(key);
    if (!row) rows.set(key, (row = { g: f[2], col: f[1], r, c0: c, s: [] }));
    while (row.c0 + row.s.length < c) row.s.push(" ");
    row.s.push(f[0]);
  });
  for (const { g, col, r, c0, s } of rows.values()) LAYERS[g].push(<text key={`${col}${r}`} x={g === 4 ? s.map((_, i) => +(X0 + (c0 + i) * CW2).toFixed(1)).join(" ") : X0 + c0 * CW2} y={r * CH2 + CH2 * 0.8} fill={col} xmlSpace="preserve">{s.join("")}</text>);
}
const FIELD = <g fontSize={FS2}>{LAYERS[0]}</g>, STARG = <g fontSize={FS2}>{LAYERS[4]}</g>, RAYS = <g fontSize={FS2}>{LAYERS[5]}</g>;
const TWINKLE = [1, 2, 3].map((g) => <g key={g} fontSize={FS2}>{LAYERS[g]}</g>);

// một đoạn chữ trên lưới: quầng loé của tia điện tử là nét viền mờ cùng màu vẽ dưới con chữ
const Run = ({ c, r, s, col, o }: { c: number; r: number; s: string; col: string; o?: number }) => (
  <text x={c * CW} y={r * CH + 31} fill={col} stroke={col} strokeOpacity={0.2} strokeWidth={5} paintOrder="stroke" opacity={o} xmlSpace="preserve">{s}</text>
);
// gõ: máy in đều và nhanh, người gõ thì lúc dồn lúc ngập ngừng
const typed = (s: string, t: number, at: number, per: number, human = false) => {
  if (t < at) return "";
  if (!human) return s.slice(0, Math.floor((t - at) / per));
  let n = 0, clock = at;
  while (n < s.length && (clock += per * (0.5 + rnd(n * 3 + at * 10) * 1.3 + (s[n] === " " ? 1.2 : 0))) <= t) n++;
  return s.slice(0, n);
};

export const Crt: Scene = ({ t }) => {
  const f3 = Math.floor(t * 3), LIGHT = 5.0, PUSH = 6.9;
  // ---- máy quay là cỡ chữ: đẩy vào ô của ngôi sao cho tới khi ô đó cao bằng cả vùng hình
  const u = seg(t, PUSH, 9.1), k = Math.exp(Math.log(20) * (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2));
  const sx = CX, sy = SY, ox = lerp(sx, 640, clamp((k - 1) / 6)), oy = lerp(sy, 320, clamp((k - 1) / 6));
  // ---- đầu ra của máy ở cột trái
  const LINES: [number, number, string, number, boolean?][] = [ // [hàng, giờ, chữ, mức sáng, người gõ]
    [1, 0.6, "PHU-OS 26.12 · READY", 0], [3, 1.0, "> date", 1, true], [4, 1.55, "25/12/2026 · THỨ SÁU", 2], [6, 1.8, "> run noel.txt", 1, true],
    [7, 2.75, "IN CÂY THÔNG...", 1], [10, 4.6, "> lights on", 1, true], [11, 5.0, "NGÔI SAO: BẬT", 2], [13, 5.6, "> date +1", 1, true], [14, 6.3, "26/12/2026 · THỨ BẢY", 2], [15, 6.55, "10:30 LỄ TỐT NGHIỆP", 2],
  ];
  const runs: ReactNode[] = [];
  let last: [number, number] = [2, 1];
  LINES.forEach(([r, at, s, lv, human], i) => {
    const shown = typed(s, t, at, human ? 0.075 : 0.014, human);
    if (t >= at) last = [2 + shown.length, r];
    if (shown) runs.push(<Run key={`l${i}`} c={2} r={r} s={shown} col={LV[lv]} />);
  });
  // thanh tiến độ nhảy từng nấc theo số hàng cây đã in
  const P0 = 2.3, ROW = 0.17, printed = clamp(Math.floor((t - P0) / ROW), 0, 12);
  if (t >= 2.9) { const n = Math.round((printed / 12) * 14); runs.push(<Run key="bar" c={2} r={8} s={`[${"#".repeat(n)}${".".repeat(14 - n)}] ${String(Math.round((printed / 12) * 100)).padStart(3)}%`} col={printed === 12 ? BOLD : MID} />); }
  // ---- cây in ra từng hàng mịn như máy điện báo, khớp với thanh tiến độ; tuyết rơi nhảy từng ô của lưới mịn
  const reveal = Math.floor((clamp((t - P0) / (12 * ROW)) * 640) / CH2) * CH2;
  const flakes: ReactNode[] = [];
  if (t > 0.8) for (let i = 0; i < 260; i++) {
    const sp = 0.4 + rnd(i) * 0.9, y = ((t * 60 * sp + rnd(i + 20) * 700) % 700) - 30, x = rnd(i * 5 + 1) * 1280 + Math.sin(t * 1.3 + i) * 6 * sp;
    flakes.push(<text key={i} x={Math.round(x / CW2) * CW2} y={Math.round(y / CH2) * CH2} fontSize={sp > 1.1 ? FS2 * 2 : FS2} fill={i % 7 ? "#DDEBFF" : "#FFFFFF"} opacity={0.35 + sp * 0.45}>{i % 3 ? "." : i % 2 ? "*" : "'"}</text>);
  }
  const lit = t >= LIGHT, blink = Math.floor(t * 2.5) % 2 === 0;
  // ---- dải LOG: gõ từng từ, chữ hoa
  const logLine = t < 5.2 ? "25/12 · ĐÊM NOEL · CÂY THÔNG LÊN ĐÈN" : "MAI 26/12 · 10:30 · LỄ TỐT NGHIỆP CỦA PHÚ", words = logLine.split(" "), lt = t < 5.2 ? t - 0.7 : t - 5.4;
  const log = words.slice(0, clamp(Math.floor(lt / 0.16), 0, words.length)).join(" ");
  // bật nguồn: một chấm, một vạch ngang, rồi mở ra cả khung
  const on1 = seg(t, 0.05, 0.25), on2 = seg(t, 0.25, 0.5), flick = 0.985 + rnd(Math.floor(t * 24)) * 0.015;
  return (
    <g>
      <defs>
        <pattern id="crt-scan" width={4} height={4} patternUnits="userSpaceOnUse"><rect width={4} height={1} y={3} fill="#000" opacity={0.18} /></pattern>
        <radialGradient id="crt-vig" cx="0.5" cy="0.5" r="0.72"><stop offset="0.55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.78" /></radialGradient>
        <radialGradient id="crt-warm" cx="0.5" cy="0.45" r="0.7"><stop offset="0" stopColor="#3A1C02" stopOpacity="0.55" /><stop offset="1" stopColor="#3A1C02" stopOpacity="0" /></radialGradient>
        <linearGradient id="crt-refl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.05" /><stop offset="0.3" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <clipPath id="crt-pic"><rect width={1280} height={640} /></clipPath>
        <clipPath id="crt-print"><rect width={1280} height={reveal} /></clipPath>
        <filter id="crt-bloom" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation={1.6} /></filter>
        <radialGradient id="crt-halo"><stop offset="0" stopColor="#FFF3C0" stopOpacity="0.55" /><stop offset="1" stopColor="#FFC94A" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width={1280} height={720} fill={GLASS} /><rect width={1280} height={720} fill="url(#crt-warm)" opacity={on2} />
      <g className="pixel" fontSize={FS} opacity={flick * on2}>
        <g clipPath="url(#crt-pic)">
          <g transform={`translate(${ox.toFixed(2)},${oy.toFixed(2)}) scale(${k.toFixed(4)}) translate(${-sx},${-sy})`}>
            {runs}
            {blink && k < 1.05 && <rect x={last[0] * CW} y={last[1] * CH + 4} width={CW - 2} height={CH - 8} fill={MID} />}
            <g clipPath="url(#crt-print)">
              {FIELD}
              {/* đèn: trước giờ bật chỉ là chấm mờ; bật rồi thì ba nhóm thay nhau sáng, có quầng loé */}
              {TWINKLE.map((g, i) => { const o = lit ? ((f3 + i) % 3 ? 1 : 0.3) : 0.28; return <g key={i} opacity={o}>{lit && o === 1 && <g filter="url(#crt-bloom)" opacity={0.9}>{g}</g>}{g}</g>; })}
              {lit && <circle cx={CX} cy={SY} r={70} fill="url(#crt-halo)" opacity={0.75 + Math.sin(t * 4) * 0.15} />}
              {lit && <g filter="url(#crt-bloom)">{STARG}</g>}
              <g opacity={lit ? 1 : 0.55}>{STARG}</g>
              {lit && <g opacity={0.5 + 0.5 * Math.abs(Math.sin(t * 2.2))}>{RAYS}</g>}
              {lit && t < LIGHT + 0.12 && <circle cx={CX} cy={SY} r={60} fill={ICE} opacity={0.8} />}
            </g>
            {flakes}
          </g>
        </g>
        {/* dải LOG nằm ngoài lưới bị thu phóng, như dòng trạng thái: vạch ngăn mờ, nhãn đảo màu, dấu nhắc và câu chữ hoa */}
        <Run c={0} r={15.95} s={"-".repeat(COLS)} col={DIM} />
        <rect x={2 * CW - 6} y={670} width={5 * CW + 12} height={40} fill={MID} /><text x={2 * CW} y={702} fill={GLASS} xmlSpace="preserve">{" LOG "}</text>
        <Run c={8.5} r={16.78} s={`> ${log}${blink ? "_" : ""}`} col={BOLD} />
      </g>
      {/* kính: sọc quét, mép tối bo tròn, bóng phản chiếu mờ */}
      <rect width={1280} height={720} fill="url(#crt-scan)" /><rect width={1280} height={720} fill="url(#crt-vig)" /><rect width={1280} height={720} fill="url(#crt-refl)" />
      <path d="M0,0H1280V720H0ZM46,0Q0,0 0,46V674Q0,720 46,720H1234Q1280,720 1280,674V46Q1280,0 1234,0Z" fill="#000" fillRule="evenodd" />
      {on2 < 1 && <g><rect width={1280} height={360 * (1 - on2)} fill={GLASS} /><rect y={720 - 360 * (1 - on2)} width={1280} height={360 * (1 - on2)} fill={GLASS} />{on1 > 0 && <rect x={640 - 600 * on1} y={357 - on2 * 0} width={1200 * on1} height={6} rx={3} fill={BOLD} opacity={1 - on2} />}{t > 0.02 && on1 < 1 && <circle cx={640} cy={360} r={7} fill="#fff" opacity={1 - on1} />}</g>}
    </g>
  );
};
