// 07 · Memphis Diorama — chín năm ở Hồng Dương dựng thành một sa bàn để trên bàn.
// Style "Memphis Diorama" của EianLu, trong Lemo-Opuscar của Lemomo (LemoLab): một nơi chốn chứ không phải một nhân vật.
// Giấy trắng ấm, khung hữu cơ mép hạt mọc ra từ giữa; bên trong là sân trường 3D (dựng bằng sculta) tô màu phẳng ba sắc độ,
// viền mực chàm, bóng cứng ngả tím có chấm in. Máy quay lượn chậm dần; mỗi năm học tiếng trống làm một ô cửa lớp sáng đèn.
// Hình chạy đủ khung (không "on twos"); chỉ mép khung sôi 12 lần một giây.
import { EVENT } from "../config.ts";
import { back, clamp, lerp, rnd, seg, smooth } from "../motion.ts";
import { lens, place, plane, tones, type Cam, type Tf, type V3 } from "../solid.ts";
import type { Scene } from "./index.tsx";
import { Solids, type Item } from "./solids.tsx";

const PAPER = "#FFFCF6", INK = "#25214A", SKY = "#C4EBFF";
const YEL = "#FFD234", PINK = "#FF7EB3", BLUE = "#5CC8FF", MINT = "#5EDFB0", LILAC = "#B9A0FF", PEACH = "#FF9C6B", COBALT = "#2F5BFF", CORAL = "#FF5A5F", GREEN = "#2FCB7A", WHITE = "#FFF6E6", WARM = "#FFD36E";
const FX = 640, FY = 306, FW = 548, FH = 256; // tâm và nửa bề rộng, nửa bề cao của khung
const BEAT = (i: number) => 2 + i * 0.5, WAVE = 6.5, DOOR: V3 = [4.1, 1.5, 0], DRUM: V3 = [-5.2, -3.4, 0], POOL: V3 = [-0.2, -1.6, 0];

// Nhún xuống rồi bật lên: báo trước một thay đổi (lấy đà, vượt đà, lắng lại)
const squash = (u: number, a: number): V3 => { if (u <= 0) return [1, 1, 1]; const k = a * Math.exp(-5.5 * u) * Math.cos(15 * u) * smooth(seg(u, 0, 0.07)); return [1 + k * 0.5, 1 + k * 0.5, 1 - k]; };
// Khung hữu cơ: hình chữ nhật bo tròn có mép gợn, gợn đổi 12 lần một giây
function blob(k: number, seed: number, grow = 0) {
  const n = 64, pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), r = (Math.abs(c) ** 4 + Math.abs(s) ** 4) ** -0.25;
    const w = 1 + (rnd(i * 3.7 + seed) - 0.5) * 0.02 + Math.sin(a * 5 + 1) * 0.012 + Math.sin(a * 3 + 4) * 0.016;
    return [FX + c * r * w * (FW * k + grow), FY + s * r * w * (FH * k + grow)];
  });
  return "M" + pts.map((p, i) => { const q = pts[(i + 1) % n]; return `${i ? "" : `${((p[0] + pts[n - 1][0]) / 2).toFixed(1)},${((p[1] + pts[n - 1][1]) / 2).toFixed(1)}`}Q${p[0].toFixed(1)},${p[1].toFixed(1)} ${((p[0] + q[0]) / 2).toFixed(1)},${((p[1] + q[1]) / 2).toFixed(1)}`; }).join("") + "Z";
}

// Cây: [x, y, cỡ, kiểu tán, màu mùa học, màu mùa phượng]. Ít nhất năm kiểu tán, không cây nào giống cây nào.
const TREES: [number, number, number, "round" | "cone" | "egg" | "cloud" | "column", string, string][] = [
  [-7.7, 3.7, 1.25, "round", GREEN, CORAL], [-6.0, 5.6, 1.0, "cone", MINT, PINK], [7.7, 4.4, 1.1, "column", GREEN, CORAL],
  [8.0, -0.9, 1.15, "cloud", MINT, PEACH], [-8.0, -3.6, 0.95, "egg", GREEN, PINK], [7.6, -4.3, 0.9, "cone", GREEN, CORAL], [-2.6, 5.6, 0.85, "egg", MINT, CORAL],
];
// các thuỳ của tán: [x, y, z, rộng, cao] tính theo cỡ cây, z đo từ ngọn thân
const CROWN: Record<string, number[][]> = {
  round: [[0, 0, 0.7, 1.15, 1.05], [0.75, 0.1, 0.35, 0.7, 0.65], [-0.65, -0.25, 0.3, 0.75, 0.7]],
  egg: [[0, 0, 0.95, 0.85, 1.3]],
  cloud: [[0, 0, 0.55, 1.0, 0.75], [0.8, 0.2, 0.5, 0.75, 0.6], [-0.8, 0.1, 0.45, 0.7, 0.55], [0.1, -0.1, 1.05, 0.7, 0.6]],
  column: [[0, 0, 1.2, 0.6, 1.6]],
};
// Lối bọn trẻ đi: một vòng bo góc quanh thảm cỏ; u là quãng đường đã đi (mét)
function lap(u: number): [number, number, number] {
  const w = 3.9, h = 1.9, r = 0.9, a = 2 * (w - r), b = 2 * (h - r), q = (Math.PI / 2) * r, len = 2 * a + 2 * b + 4 * q;
  let s = ((u % len) + len) % len;
  const side: [number, number, number, number][] = [[-w + r, -h, 0, a], [w, -h + r, 90, b], [w - r, h, 180, a], [-w, h - r, 270, b]];
  for (const [x, y, dir, l] of side) {
    const c = Math.cos((dir * Math.PI) / 180), sn = Math.sin((dir * Math.PI) / 180);
    if (s <= l) return [-0.2 + x + c * s, -1.6 + y + sn * s, dir];
    s -= l;
    if (s <= q) { const t = s / r, ex = x + c * l, ey = y + sn * l; return [-0.2 + ex - sn * r + sn * r * Math.cos(t) + c * r * Math.sin(t), -1.6 + ey + c * r - c * r * Math.cos(t) + sn * r * Math.sin(t), dir + (t * 180) / Math.PI]; }
    s -= q;
  }
  return [0, 0, 0];
}
const KIDS: [number, number, string, number][] = [[0, 1.45, "#F69322", 1], [6.5, 1.2, PINK, 0.95], [12.8, 1.3, WHITE, 1.05], [17.4, 1.1, LILAC, 0.9]]; // [xuất phát, tốc độ, màu áo, cỡ]; đứa đầu là Phú, áo cam UTT

function Pill({ at, k, main, sub, lift = 46, a = 1 }: { at: [number, number]; k: number; main: string; sub?: string; lift?: number; a?: number }) {
  if (k <= 0 || a <= 0) return null;
  const w = Math.max(main.length * 11.5, (sub?.length ?? 0) * 7.6) + 30, h = sub ? 46 : 30;
  return (
    <g opacity={a}>
      <path d={`M${at[0]},${at[1]}V${at[1] - lift * k}`} stroke={INK} strokeWidth={2} />
      <circle cx={at[0]} cy={at[1]} r={4} fill={WHITE} stroke={INK} strokeWidth={2} />
      <g transform={`translate(${at[0]},${at[1] - lift * k - h / 2}) scale(${k})`}>
        <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} fill={WHITE} stroke={INK} strokeWidth={2} />
        <text className="geo" textAnchor="middle" y={sub ? -2 : 6} fontSize={17} fontWeight={700} fill={INK}>{main}</text>
        {sub && <text className="mono" textAnchor="middle" y={15} fontSize={11.5} fill={INK} opacity={0.7}>{sub}</text>}
      </g>
    </g>
  );
}

export const Memphis: Scene = ({ t }) => {
  const B = EVENT.born, n = clamp(Math.floor((t - 2) / 0.5) + 1, 0, 9), f12 = Math.floor(t * 12);
  const grow = back(seg(t, 0.15, 1.05)), u = seg(t, 0, 10), late = t >= WAVE;
  // máy quay lượn quanh sân, chậm dần để cuối cảnh đứng lại ở bố cục chính diện
  const cam: Cam = { az: lerp(-128, -66, 1 - (1 - u) ** 2.2), el: 33, zoom: lerp(35.5, 38, smooth(u)), cx: FX, cy: FY + 30, at: [0, 0, 1.7] };
  const L = lens(cam), G = plane(cam, [0, 0, 0.02], [1, 0, 0], [0, 1, 0]);
  const pt = (p: V3): [number, number] => { const [x, y] = L(...p); return [x, y]; };
  const hit = Math.max(0, ...Array.from({ length: 9 }, (_, i) => (t >= BEAT(i) ? i : -1))), since = t - BEAT(hit);
  // sóng mùa hè lan từ cửa trường: vật nào bị vòng sóng chạm tới thì đổi sang trạng thái mới
  const reach = (x: number, y: number) => t - WAVE - 0.15 - Math.hypot(x - DOOR[0], y - DOOR[1]) / 9;
  const school: Tf = { q: squash(t - WAVE, 0.16), o: [0, 3.4, 0.25] }, drum: Tf = { p: DRUM, q: squash(t >= 2 ? since : 0, 0.2), o: DRUM };

  const items: Item[] = [
    { m: "t_bac", c: WHITE }, { m: "t_nha", c: PINK, T: school }, { m: "t_dai", c: WHITE, T: school, sh: false, on: "t_nha", bias: 0.02 }, { m: "t_bon", c: CORAL, T: school, sh: false, on: "t_nha", bias: 0.03 },
    { m: "t_mai", c: COBALT, T: school, pat: "url(#md-dot)" }, { m: "t_noc", c: YEL, T: school },
    { m: "t_thap", c: LILAC, T: school }, { m: "t_vien", c: WHITE, T: school }, { m: "t_chop", c: CORAL, T: school }, { m: "t_cua", c: COBALT, T: school, sh: false, on: "t_thap" },
    { m: "t_them", c: WHITE, sh: false }, { m: "t_hien", c: YEL, T: school, on: "t_thap", bias: 0.02 }, { m: "t_dongho", c: WHITE, T: school, sh: false, on: "t_thap" },
    { m: "t_cot", c: WHITE }, { m: "t_de", c: LILAC }, { m: "t_tru", c: BLUE }, { m: "t_xa", c: YEL }, { m: "t_vom", c: PINK },
    { m: "t_be", c: WHITE }, { m: "t_nuoc", c: BLUE, sh: false, on: "t_be", bias: -0.01 }, { m: "t_tru2", c: YEL, sh: false, bias: 0.4 }, { m: "t_den", c: COBALT }, { m: "t_rao", c: WHITE }, { m: "t_thanh", c: WHITE, sh: false },
    { m: "t_ghe", c: MINT }, { m: "t_chan", c: COBALT, sh: false },
    { m: "t_gia", c: COBALT, T: { p: DRUM } }, { m: "p_trong", c: CORAL, T: { ...drum, p: [DRUM[0], DRUM[1], 1.2] } }, { m: "p_vanh", c: YEL, T: { ...drum, p: [DRUM[0], DRUM[1], 1.2] }, sh: false },
  ];
  // chín ô cửa lớp: năm nào tới thì ô đó sáng đèn và bật ra một nhịp
  for (let i = 0; i < 9; i++) {
    const p: V3 = [-3.4 + 2.5 * (i % 3), 2.37, 0.85 + 1.4 * Math.floor(i / 3)], on = t >= BEAT(i) + 0.05, k = on ? lerp(0.7, 1, back(seg(t, BEAT(i) + 0.05, BEAT(i) + 0.3))) : 1;
    items.push({ m: "p_kinh", c: on ? WARM : COBALT, T: { ...school, s: [k, 1, k], p }, sh: false, on: "t_nha" }, { m: "p_song", c: WHITE, T: { ...school, p: [p[0], p[1] - 0.03, p[2]] }, sh: false, on: "t_nha", bias: 0.01 });
    for (let j = 0; j < 3; j++) items.push({ m: "p_hoa", c: [YEL, PINK, WHITE][(i + j) % 3], T: { ...school, s: 0.11 + 0.02 * Math.sin(t * 2 + i + j * 2), p: [p[0] - 0.4 + j * 0.4, 1.96, p[2] - 0.23] }, sh: false, ink: false, on: "t_nha", bias: 0.04 });
  }
  // cờ bay: xoay quanh cột theo gió, ngôi sao đi cùng
  const flag: Tf = { p: [-6.56, -1.2, 4.8], rz: -18 + Math.sin(t * 2.3) * 9 + Math.sin(t * 5.1) * 3, o: [-6.6, -1.2, 0] };
  items.push({ m: "p_co", c: "#F0323C", T: flag }, { m: "p_sao", c: YEL, T: flag, sh: false, on: "p_co" });
  // cây: tán đung đưa mỗi cây một pha; sóng tới thì tán nhún rồi đổi màu phượng
  TREES.forEach(([x, y, s, kind, c1, c2], i) => {
    const r = reach(x, y), c = r > 0.12 ? c2 : c1, q = squash(r, 0.3), o: V3 = [x, y, 0], sway = { rx: Math.sin(t * 1.3 + i * 1.7) * 2.2, ry: Math.sin(t * 1.1 + i * 2.3) * 2.6, o };
    items.push({ m: "p_than", c: "#B4633F", T: { s: [s, s, s], p: o } });
    if (kind === "cone") { items.push({ m: "p_non", c, T: { s: [s * 0.95, s * 0.95, s * 1.15], p: [x, y, s * 0.9], q, ...sway } }); return; }
    CROWN[kind].forEach(([lx, ly, lz, w, h], j) => items.push({ m: "p_cau2", c, T: { s: [w * s, w * s, h * s], p: [x + lx * s, y + ly * s, (1.5 + lz) * s], q, ...sway }, bias: j * 0.01 }));
    // thuỳ sáng hơn ở phía nắng
    const [, , lz, w, h] = CROWN[kind][0];
    items.push({ m: "p_cau", c: tones(c)[0], T: { s: [w * s * 0.55, w * s * 0.55, h * s * 0.5], p: [x - 0.4 * w * s, y - 0.45 * w * s, (1.5 + lz + h * 0.42) * s], q, ...sway }, sh: false, ink: false, bias: 0.6 });
  });
  // quả cầu đèn, bụi cây tròn, tia nước đài phun: mỗi giọt một pha
  [[-7.8, -4.6], [1.0, -4.6], [6.9, 1.2], [-5.2, 1.4]].forEach(([x, y]) => items.push({ m: "p_cau2", c: WARM, T: { s: 0.27, p: [x, y, 2.45] }, sh: false }));
  [[-8.2, -1.2, 0.7], [-7.4, 1.6, 0.55], [8.3, 2.2, 0.65], [6.4, -2.6, 0.6], [-3.2, -4.7, 0.5], [0.3, 5.9, 0.6]].forEach(([x, y, s], i) => items.push({ m: "p_cau2", c: i % 2 ? MINT : GREEN, T: { s: [s * 1.3, s * 1.1, s], p: [x, y, s * 0.7], q: squash(reach(x, y), 0.3), o: [x, y, 0] } }));
  for (let i = 0; i < 12; i++) { const k = (t * 0.9 + i / 12) % 1, a = i * 2.4, r = 0.85 * k; items.push({ m: "p_hoa", c: i % 3 ? "#DFF6FF" : BLUE, T: { s: 0.07, p: [POOL[0] + Math.cos(a) * r, POOL[1] + Math.sin(a) * r, 1.4 + 1.5 * k - 2.5 * k * k] }, sh: false, ink: false, bias: 0.5 }); }
  // bọn trẻ: nhỏ và ở xa, chỉ đi bộ. Phú áo cam, mỗi năm cao thêm một chút
  const kids = KIDS.map(([u0, v, c, s0], i) => {
    const d = u0 + t * v, [x, y, dir] = lap(d), s = i ? s0 : 0.82 + 0.055 * n, z = Math.abs(Math.sin(d * 3.4)) * 0.07 * s;
    items.push({ m: "p_nguoi", c, T: { s, p: [x, y, z] } }, { m: "p_cau", c: "#F7CFA6", T: { s: 0.2 * s, p: [x, y, z + 0.8 * s] }, sh: false }, { m: "p_cau", c: INK, T: { s: [0.21 * s, 0.21 * s, 0.14 * s], p: [x, y, z + 0.88 * s] }, sh: false, ink: false, bias: 0.02 });
    if (!i) items.push({ m: "p_cap", c: COBALT, T: { s, p: [x, y, z], rz: dir + 180, o: [x, y, 0] }, sh: false });
    return [x, y, z + 1.05 * s] as V3;
  });
  // bóng mây lướt trên sân (mây ở ngoài khung hình)
  [[0, 4.5, 7.6, 1], [9, -3.5, 8.3, 0.8]].forEach(([x0, y, z, s], i) => {
    const x = ((x0 + t * 0.85) % 24) - 12;
    [[0, 0, 0, 1.5, 0.6], [1.3, 0.2, -0.05, 1.0, 0.45], [-1.2, -0.1, -0.05, 1.1, 0.5]].forEach(([lx, ly, lz, w, h]) => items.push({ m: "p_cau", c: "#FFFFFF", T: { s: [w * s, w * s * 0.8, h * s], p: [x + lx * s, y + ly, z + lz + Math.sin(t * 0.8 + i) * 0.1] }, ghost: true }));
  });

  const win = (i: number): V3 => [-3.4 + 2.5 * (i % 3), 2.1, 1.6 + 1.4 * Math.floor(i / 3)];
  const ring = (c: V3, r: number, a: number, w: number, col: string) => a > 0 && r > 0 && <circle cx={c[0]} cy={c[1]} r={r} fill="none" stroke={col} strokeWidth={w} opacity={a} />;
  const frame = blob(grow, f12 * 7.3), ta = seg(t, 0.7, 1.3), hand = (deg: number, len: number, w: number) => <path d={`M0,0L${(Math.sin(deg * (Math.PI / 180)) * len).toFixed(3)},${(-Math.cos(deg * (Math.PI / 180)) * len).toFixed(3)}`} stroke={INK} strokeWidth={w} strokeLinecap="round" />;

  return (
    <g>
      <rect width={1280} height={720} fill={PAPER} />
      <defs>
        <clipPath id="md-frame"><path d={frame} /></clipPath>
        {/* hoạ tiết nằm trên mặt sân: tính theo mét trong không gian của sa bàn nên bám theo vật khi máy quay lượn */}
        <pattern id="md-fleck" width={2.4} height={2.4} patternUnits="userSpaceOnUse" patternTransform={G}>
          <rect x={0.3} y={0.4} width={0.34} height={0.14} fill={PINK} transform="rotate(30 0.4 0.4)" /><rect x={1.5} y={0.9} width={0.3} height={0.13} fill={COBALT} transform="rotate(-40 1.6 0.9)" />
          <rect x={0.8} y={1.7} width={0.3} height={0.13} fill={WHITE} transform="rotate(70 0.9 1.7)" /><circle cx={1.9} cy={2.0} r={0.09} fill={MINT} /><circle cx={0.2} cy={1.2} r={0.07} fill={WHITE} />
        </pattern>
        <pattern id="md-dot" width={0.7} height={0.7} patternUnits="userSpaceOnUse" patternTransform={G}><circle cx={0.18} cy={0.18} r={0.09} fill="#fff" opacity={0.55} /><circle cx={0.53} cy={0.53} r={0.09} fill="#fff" opacity={0.55} /></pattern>
        <pattern id="md-stripe" width={0.8} height={0.8} patternUnits="userSpaceOnUse" patternTransform={G}><rect width={0.8} height={0.3} fill="#fff" opacity={0.6} /></pattern>
        <pattern id="md-half" width={0.5} height={0.5} patternUnits="userSpaceOnUse" patternTransform={G}><circle cx={0.12} cy={0.12} r={0.085} fill="#EBDDFF" /><circle cx={0.37} cy={0.37} r={0.085} fill="#EBDDFF" /></pattern>
      </defs>

      <g clipPath="url(#md-frame)">
        <rect width={1280} height={720} fill={SKY} />
        <Solids
          cam={cam} line={INK} lw={2.1} paint={tones}
          floor={[{ m: "t_san", c: "#FFDFB6", pat: "url(#md-fleck)" }, { m: "t_luong", c: late && reach(-0.2, -1.6) > 0 ? MINT : GREEN, pat: "url(#md-dot)" }, { m: "t_loi", c: LILAC, pat: "url(#md-stripe)" }]}
          items={items}
          shade={(d, ground) => (
            <g>
              <clipPath id="md-ground"><path d={ground} /></clipPath>
              <g clipPath="url(#md-ground)">
                {/* bóng cứng ngả tím, trong bóng có chấm in sáng hơn */}
                <path d={d} fill="#5A3CC8" opacity={0.34} /><path d={d} fill="url(#md-half)" opacity={0.5} />
                {/* vòng sóng chạy trên mặt sân: mỗi tiếng trống một vòng nhỏ, hè về một vòng lớn */}
                <g transform={G}>
                  {t >= 2 && ring(DRUM, since * 7, 1 - seg(since, 0.1, 0.45), 0.12, "#fff")}
                  {late && ring(DOOR, (t - WAVE - 0.15) * 9, 1 - seg(t, WAVE + 1.2, WAVE + 1.9), 0.32, "#fff")}
                  {late && ring(DOOR, (t - WAVE - 0.3) * 9, 0.7 * (1 - seg(t, WAVE + 1.2, WAVE + 1.9)), 0.12, YEL)}
                </g>
              </g>
            </g>
          )}
        />
        {/* chữ và kim đồng hồ dán lên mặt tường: cùng một phép chiếu với các khối */}
        <g transform={plane(cam, [3.9, -5.96, 3.0], [0.01, 0, 0], [0, 0, -0.01])}><text className="geo" textAnchor="middle" y={11} fontSize={31} fontWeight={900} letterSpacing={2} fill={INK}>TRƯỜNG HỒNG DƯƠNG</text></g>
        <g transform={plane(cam, place(school)(4.1, 1.93, 4.5), [1, 0, 0], [0, 0, -1])}>{hand(t * 36, 0.36, 0.05)}{hand(40 + t * 3, 0.24, 0.07)}<circle r={0.05} fill={CORAL} /></g>
        {/* cánh phượng rơi sau khi hè về: hạt nhỏ, không viền */}
        {late && Array.from({ length: 30 }, (_, i) => {
          const life = (t - WAVE - 0.5 - rnd(i) * 1.6) / 2.6;
          if (life <= 0 || life >= 1) return null;
          const [x, y] = pt([lerp(-8, 8, rnd(i + 9)) + Math.sin(t * 2 + i) * 0.4, lerp(-5, 5, rnd(i + 40)), 6.5 * (1 - life)]);
          return <ellipse key={i} cx={x} cy={y} rx={4} ry={2.4} fill={[CORAL, PINK, PEACH][i % 3]} transform={`rotate(${t * 140 + i * 50} ${x} ${y})`} />;
        })}
        {/* nhãn: bật ra khỏi sa bàn rồi tan khi xong việc */}
        {t >= 2 && !late && <Pill at={pt(win(hit))} k={back(seg(since, 0.06, 0.28))} main={`LỚP ${hit + 1}`} sub={`${B + 6 + hit} – ${B + 7 + hit}`} lift={40 + (hit % 3) * 4} />}
        <Pill at={pt(kids[0])} k={back(seg(t, 1.1, 1.4))} a={1 - seg(t, WAVE - 0.3, WAVE)} main="Phú" lift={24} />
        <Pill at={pt([-0.9, 3.4, 5.6])} k={back(seg(t, WAVE + 0.5, WAVE + 0.85))} main="CHÍN NĂM, CHÍN LỚP" sub={`${B + 6} – ${B + 15} · HÈ VỀ, PHƯỢNG NỞ`} lift={22} />
      </g>
      {/* mép khung tan thành hạt: mấy vòng chấm màu giấy gặm vào hình, đổi theo nhịp sôi */}
      {[[7, 11, -8, PAPER], [4.4, 8, -2, PAPER], [4, 10, 4, SKY], [2.4, 9, 10, SKY]].map(([w, gap, off, col], i) => <path key={i} d={blob(grow, f12 * 7.3, off as number)} fill="none" stroke={col as string} strokeWidth={w} strokeLinecap="round" strokeDasharray={`0.1 ${gap}`} strokeDashoffset={i * 2.3 + f12 * 3.1} />)}

      {/* ba dòng chữ dưới khung, dưới ba dấu Memphis: chấm vàng, tam giác hồng, dích dắc lam */}
      <g opacity={ta}>
        <circle cx={604} cy={588} r={6} fill={YEL} stroke={INK} strokeWidth={1.6} /><path d="M631,594L640,580L649,594Z" fill={PINK} stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
        <path d="M664,592l6,-9l6,9l6,-9l6,9" fill="none" stroke={COBALT} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <text className="geo" x={640} y={623} textAnchor="middle" fontSize={25} fontWeight={700} fill={INK} opacity={ta}>Trường Hồng Dương</text>
      {([[0.7, WAVE, "Một tiếng trống, một ô cửa lớp sáng đèn."], [WAVE, 99, "Hè về: phượng nở lan ra từ cửa trường."]] as [number, number, string][]).map(([a, b, s]) => <text key={s} className="geo" x={640} y={650} textAnchor="middle" fontSize={18} fontWeight={500} fill="#6F6A86" opacity={Math.min(seg(t, a, a + 0.4), 1 - seg(t, b - 0.4, b))}>{s}</text>)}
      <text className="mono" x={640} y={674} textAnchor="middle" fontSize={14} fill="#9A95B0" opacity={ta} letterSpacing={1}>{late ? `CẤP 1 · CẤP 2 · ${B + 6} – ${B + 15}` : n ? `LỚP ${n} · NĂM HỌC ${B + 5 + n} – ${B + 6 + n}` : "PHƯƠNG NHỊ · HỒNG DƯƠNG"}</text>
    </g>
  );
};

