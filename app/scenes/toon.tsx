// 03 · Sci-Fi Sitcom Toon — trong mơ, lũ đĩa bay bắt mất con trâu; Phú lái chiến đấu cơ PHÚ 3000 đi đòi về.
// Style "Sci-Fi Sitcom Toon" trong Lemo-Opuscar của Lemomo (LemoLab): nét viền dày màu tím than luôn "sôi" 12 lần một giây,
// màu phẳng với mảng bóng mép cứng, mắt trắng to con ngươi tí xíu, đồ viễn tưởng dùng cho một việc vặt (đòi trâu).
// Sau mỗi hình ảnh vô lý là một cận cảnh phản ứng. Chỉ cánh cổng được phát sáng. Dàn nhân vật và cánh cổng đều tự nghĩ ra.
// Máy bay và đĩa bay là khối tròn xoay dựng bằng sculta, lượn và lộn vòng đủ khung; nhân vật và nét sôi đi 12 khung một giây.
import type { ReactNode } from "react";
import { POSE, back, clamp, lerp, rnd, seg, smooth } from "../motion.ts";
import { Puppet, SkinCtx, type Skin } from "../paper.tsx";
import { lens, type Cam, type V3 } from "../solid.ts";
import { PHU } from "./cast.ts";
import type { Scene } from "./index.tsx";
import { Solids, type Item } from "./solids.tsx";

const LINE = "#1B1330", GLOW = "#7CFFD9", SKY = ["#2B1B6B", "#3A2390", "#5230B8"], GOLD = "#FFC83D", PINK = "#FF6FB5", LILAC = "#B79CFF", CREAM = "#F4EFE2";
const CUT1 = 2.2, CUT2 = 3.3, FIGHT = 4.0, SHOTS_AT = [4.7, 5.4, 6.1], WIN = 7.2;
const ease = (u: number) => 1 - (1 - clamp(u)) ** 3;
// màu phẳng hai sắc: mặt trên và mặt nắng giữ màu gốc, mặt khuất là một mảng tối mép cứng
const dark = (hex: string) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (i === 5 ? 0.78 : 0.62)).toString(16).padStart(2, "0")).join("");
const paint = (c: string): [string, string, string] => [c, c, dark(c)];
// hình lồi lõm hữu cơ quanh một tâm (vành cổng, vệt nhớt nổ)
const lump = (cx: number, cy: number, r: number, seed: number, n = 18, amp = 0.16) => {
  const p = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, k = r * (1 + (rnd(i * 3.1 + seed) - 0.5) * 2 * amp); return [cx + Math.cos(a) * k, cy + Math.sin(a) * k]; });
  return "M" + p.map((q, i) => { const m = p[(i + 1) % n]; return `${i ? "" : `${((q[0] + p[n - 1][0]) / 2).toFixed(1)},${((q[1] + p[n - 1][1]) / 2).toFixed(1)}`}Q${q[0].toFixed(1)},${q[1].toFixed(1)} ${((q[0] + m[0]) / 2).toFixed(1)},${((q[1] + m[1]) / 2).toFixed(1)}`; }).join("") + "Z";
};

// Người ngoài hành tinh: vừa ghê vừa dễ thương, không nói tiếng người. mood: 0 vênh váo, 1 hoảng.
function Alien({ x, y, s, t, mood, hue = PINK, seed = 0 }: { x: number; y: number; s: number; t: number; mood: number; hue?: string; seed?: number }) {
  const f = Math.floor(t * 12), j = mood * 3, jx = (rnd(f + seed) - 0.5) * j, jy = (rnd(f + seed + 9) - 0.5) * j, lw = 7 / s;
  const eye = (ex: number, ey: number, r: number, i: number) => (
    <g key={i}><circle cx={ex} cy={ey} r={r} fill="#fff" stroke={LINE} strokeWidth={lw} /><circle cx={ex + (mood ? (rnd(f * 3 + i + seed) - 0.5) * r * 0.5 : Math.sin(t * 1.3 + i) * r * 0.3)} cy={ey + (mood ? (rnd(f * 5 + i) - 0.5) * r * 0.4 : r * 0.15)} r={r * (mood ? 0.14 : 0.2)} fill={LINE} />{!mood && <path d={`M${ex - r},${ey - r * 0.25}A${r},${r} 0 0 1 ${ex + r},${ey - r * 0.25}Z`} fill={hue} stroke={LINE} strokeWidth={lw} />}</g>
  );
  return (
    <g transform={`translate(${x + jx},${y + jy}) scale(${s})`} strokeLinejoin="round" strokeLinecap="round">
      {/* râu có quả cầu, hai tay vòi */}
      <path d={`M0,-44Q${8 + Math.sin(t * 5 + seed) * 6},-70 ${Math.sin(t * 3 + seed) * 10},-88`} fill="none" stroke={LINE} strokeWidth={lw} /><circle cx={Math.sin(t * 3 + seed) * 10} cy={-92} r={8} fill={GOLD} stroke={LINE} strokeWidth={lw} />
      {[-1, 1].map((k) => <path key={k} d={`M${k * 40},6Q${k * 66},${mood ? -30 : 20 + Math.sin(t * 4 + k) * 8} ${k * 62},${mood ? -52 + Math.sin(t * 30) * 4 : 34}`} fill="none" stroke={LINE} strokeWidth={lw + 9} />)}
      {[-1, 1].map((k) => <path key={k} d={`M${k * 40},6Q${k * 66},${mood ? -30 : 20 + Math.sin(t * 4 + k) * 8} ${k * 62},${mood ? -52 + Math.sin(t * 30) * 4 : 34}`} fill="none" stroke={hue} strokeWidth={9} />)}
      <path d="M-46,10C-52,-30 -30,-50 0,-50C30,-50 52,-30 46,10C44,40 24,48 0,48C-24,48 -44,40 -46,10Z" fill={hue} stroke={LINE} strokeWidth={lw} />
      <path d="M8,-49C32,-46 50,-26 46,10C44,38 28,46 8,48C30,30 34,-20 8,-49Z" fill={dark(hue)} />
      {[[-22, 30, 5], [16, 36, 4], [-34, -4, 3.5]].map(([wx, wy, r], i) => <circle key={i} cx={wx} cy={wy} r={r} fill={dark(hue)} />)}
      {eye(-17, -14, 15, 0)}{eye(15, -16, 13, 1)}{eye(0, -36, 8, 2)}
      {mood
        ? <g><ellipse cx={0} cy={22} rx={15} ry={13 + Math.sin(t * 24) * 2} fill={LINE} /><path d="M-10,13h20v5h-20Z" fill="#fff" /><ellipse cx={0} cy={29} rx={8} ry={4} fill="#E0457B" /></g>
        : <path d={`M-16,18Q0,${30 + Math.sin(t * 2) * 3} 18,14`} fill="none" stroke={LINE} strokeWidth={lw} />}
    </g>
  );
}
// Con trâu: việc vặt mà cả cuộc không chiến này xoay quanh
function Buffalo({ x, y, s, t, rot = 0 }: { x: number; y: number; s: number; t: number; rot?: number }) {
  const lw = 7 / s, c = "#8D8FA6";
  return (
    <g transform={`translate(${x},${y}) scale(${s}) rotate(${rot})`} stroke={LINE} strokeWidth={lw} strokeLinejoin="round" strokeLinecap="round">
      {[-26, -10, 12, 28].map((lx, i) => <path key={i} d={`M${lx},16v${18 + Math.sin(t * 9 + i * 2) * 4}`} stroke={LINE} strokeWidth={lw + 9} />)}
      {[-26, -10, 12, 28].map((lx, i) => <path key={i} d={`M${lx},16v${18 + Math.sin(t * 9 + i * 2) * 4}`} stroke={c} strokeWidth={9} />)}
      <path d={`M36,-4q${16 + Math.sin(t * 7) * 6},-6 14,16`} fill="none" />
      <path d="M-40,0C-42,-26 -16,-30 6,-28C32,-28 42,-16 40,4C40,22 20,26 0,26C-22,26 -40,22 -40,0Z" fill={c} />
      <path d="M4,-28C30,-28 42,-16 40,4C40,22 22,26 6,26C26,14 26,-14 4,-28Z" fill={dark(c)} stroke="none" />
      <g transform={`translate(-44,-12) rotate(${Math.sin(t * 3) * 5})`}>
        <path d="M-18,-16Q-40,-30 -30,-48Q-26,-30 -8,-24Z" fill={CREAM} /><path d="M16,-18Q38,-32 28,-50Q24,-32 8,-24Z" fill={CREAM} />
        <path d="M-24,-6C-26,-26 -10,-30 0,-30C12,-30 26,-26 24,-6C24,14 12,22 0,22C-12,22 -24,14 -24,-6Z" fill={c} />
        <ellipse cx={0} cy={11} rx={15} ry={9} fill="#C9B9C9" /><circle cx={-5} cy={11} r={2.2} fill={LINE} stroke="none" /><circle cx={5} cy={11} r={2.2} fill={LINE} stroke="none" />
        <circle cx={-9} cy={-9} r={8} fill="#fff" /><circle cx={9} cy={-9} r={8} fill="#fff" /><circle cx={-8} cy={-7} r={2} fill={LINE} stroke="none" /><circle cx={10} cy={-7} r={2} fill={LINE} stroke="none" />
      </g>
    </g>
  );
}
// Phụ đề của chính bộ phim hoạt hình: chữ tròn đậm màu trắng viền đen, bên trái có nhãn tên theo màu nhân vật
function Sub({ t, at, end, who, col, text }: { t: number; at: number; end: number; who: string; col: string; text: string }) {
  if (t < at || t >= end) return null;
  const w = text.length * 19 + who.length * 13 + 70, x0 = 640 - w / 2, pw = who.length * 13 + 26;
  return (
    <g>
      <rect x={x0} y={612} width={pw} height={36} rx={18} fill={col} stroke={LINE} strokeWidth={5} />
      <text className="talk" x={x0 + pw / 2} y={637} textAnchor="middle" fontSize={21} fill={LINE}>{who}</text>
      <text className="talk" x={x0 + pw + 14} y={642} fontSize={36} fill="#fff" stroke="#000" strokeWidth={9} strokeLinejoin="round" paintOrder="stroke">{text}</text>
    </g>
  );
}

export const Toon: Scene = ({ t }) => {
  const f = Math.floor(t * 12), b = f % 3, boil = (kids: ReactNode) => <g filter={`url(#tn-b${b})`}>{kids}</g>;
  const shot = t < CUT1 ? 0 : t < CUT2 ? 1 : t < FIGHT ? 2 : 3;
  // ---- không gian: trời là mấy dải màu phẳng, sao nhấp nháy theo bậc, vệt sao chạy ngược chiều bay
  const space = (speed: number) => (
    <g>
      <rect width={1280} height={720} fill={SKY[0]} /><path d="M0,250Q640,190 1280,270V720H0Z" fill={SKY[1]} /><path d="M0,470Q640,400 1280,500V720H0Z" fill={SKY[2]} />
      {Array.from({ length: 46 }, (_, i) => <circle key={i} cx={rnd(i) * 1280} cy={rnd(i + 50) * 720} r={rnd(i + 9) > 0.8 ? 3.2 : 1.8} fill="#fff" opacity={(f + i) % 7 ? 0.9 : 0.3} />)}
      <g transform="translate(180,210) scale(0.8)"><circle r={74} fill="#FF8A5B" stroke={LINE} strokeWidth={6} /><path d="M10,-73A74,74 0 0 1 10,73A110,74 0 0 0 10,-73Z" fill={dark("#FF8A5B")} /><ellipse rx={128} ry={24} fill="none" stroke={GOLD} strokeWidth={10} transform="rotate(-16)" /><path d="M-72,-16A74,74 0 0 1 72,-16" fill="none" stroke="#FF8A5B" strokeWidth={22} transform="rotate(-16) translate(0,-6)" /></g>
      {speed > 0 && Array.from({ length: 16 }, (_, i) => { const x = 1400 - ((t * speed * (0.6 + rnd(i) * 0.9) + rnd(i + 3) * 1600) % 1600), l = 60 + rnd(i + 7) * 150; return <path key={i} d={`M${x.toFixed(0)},${(rnd(i + 20) * 600 + 20).toFixed(0)}h${l.toFixed(0)}`} stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.5} />; })}
    </g>
  );

  // ---- cảnh rộng: máy quay, máy bay, ba đĩa bay
  const cam: Cam = { az: lerp(-76, -98, smooth(seg(t, FIGHT, 9))) + (shot === 0 ? lerp(-8, 0, ease(t / CUT1)) : 0), el: 13, zoom: 62, cx: 640, cy: 350, at: [0, 0, 0], d: 28 }, L = lens(cam);
  const enter = ease(seg(t, 0.55, 1.5)), roll = t < FIGHT ? Math.sin(t * 2.2) * 14 : 360 * smooth(seg(t, 4.15, 4.95)) + Math.sin(t * 2.6) * 12;
  const out = smooth(seg(t, 8.3, 9)), P: V3 = [lerp(-11, -4.6, enter) + (t >= FIGHT ? Math.sin((t - FIGHT) * 1.3) * 0.7 : 0) + out * 16, Math.sin(t * 0.9) * 0.5, Math.sin(t * 1.7) * 0.55 + (t >= FIGHT ? Math.sin((t - FIGHT) * 2.4) * 0.8 : 0) + out * 2.2];
  const fly = { p: P, o: P, rx: roll, ry: -Math.cos(t * 1.7) * 6 - out * 16, rz: Math.cos(t * 0.9) * 4 }, grow = shot === 0 ? lerp(0.25, 1, enter) : 1;
  const jet = (m: string, c: string, extra: Partial<Item> = {}): Item => ({ m, c, T: { ...fly, s: grow, p: P }, sh: false, ...extra });
  const part = (local: V3, m: string, c: string, s: number | V3, extra: Partial<Item> = {}): Item => ({ m, c, T: { ...fly, s, p: [P[0] + local[0] * grow, P[1] + local[1] * grow, P[2] + local[2] * grow] }, sh: false, on: "f_than", ...extra });
  const flame = 0.8 + rnd(Math.floor(t * 24)) * 0.5;
  const plane: Item[] = [
    jet("f_canh", "#F69322"), jet("f_ngang", "#F69322"), jet("f_than", CREAM), jet("f_duoi", "#F69322", { on: "f_than", bias: 0.02 }), jet("f_soc", "#F69322", { on: "f_than", bias: 0.01 }), jet("f_ong", "#4A4466", { on: "f_than", bias: -0.01 }),
    part([-2.55, 0, 0], "f_lua", GOLD, [flame * grow, grow, grow], { bias: -0.02 }), part([-2.55, 0, 0], "f_lua", "#fff", [flame * 0.5 * grow, 0.5 * grow, 0.5 * grow], { ink: false, bias: -0.015 }),
    part([-0.8, 2.7, -0.12], "f_ten", "#4A4466", grow, { on: "f_canh" }), part([-0.8, -2.7, -0.12], "f_ten", "#4A4466", grow, { on: "f_canh" }),
    // buồng lái mở: đầu Phú đội mũ cam ló lên
    part([0.7, 0, 0.62], "p_cau2", "#F7CFA6", 0.34 * grow, { bias: 0.03 }), part([0.66, 0, 0.74], "p_cau2", "#F69322", [0.37 * grow, 0.37 * grow, 0.26 * grow], { bias: 0.04 }),
  ];
  // đĩa bay: [x, y, z, cỡ, màu]; cái to ở giữa giữ con trâu
  const UFO: [number, number, number, number, string][] = [[4.4, 1.5, 2.7, 0.7, LILAC], [3.4, -1, -2.9, 0.7, "#7FD6FF"], [6.9, 0, 0.6, 1.1, PINK]];
  const saucers = UFO.map(([x, y, z, s, c], i) => {
    const dead = t - SHOTS_AT[i] - 0.12, arrive = back(seg(t, 1.1 + i * 0.18, 1.7 + i * 0.18)), wob = { rx: Math.sin(t * 2.1 + i * 2) * 9, ry: Math.sin(t * 1.6 + i) * 9 };
    const p: V3 = [x + (1 - arrive) * 12 + (dead > 0 ? dead * 3 : 0), y, z + Math.sin(t * 1.9 + i * 2.1) * 0.35 - (dead > 0 ? dead * dead * 7 : 0)], k = dead > 0 ? s * Math.max(0, 1 - dead * 0.55) : s * (1 - 0.2 * seg(t, SHOTS_AT[i], SHOTS_AT[i] + 0.06) * (1 - seg(t, SHOTS_AT[i] + 0.06, SHOTS_AT[i] + 0.12)));
    const T = { s: k, p, o: p, ...wob, rz: dead > 0 ? dead * 300 : 0 };
    const items: Item[] = [{ m: "u_dia", c, T, sh: false }, { m: "u_day", c: "#4A4466", T, sh: false, on: "u_dia", bias: -0.01 },
      // đèn chạy vòng quanh vành đĩa
      ...Array.from({ length: 8 }, (_, j): Item => { const a = (j / 8) * Math.PI * 2 + t * 2.4; return { m: "p_hoa", c: (j + f) % 2 ? GOLD : "#fff", T: { ...T, s: 0.14 * k, p: [p[0] + Math.cos(a) * 1.72 * k, p[1] + Math.sin(a) * 1.72 * k, p[2] + 0.02] }, sh: false, on: "u_dia", bias: 0.02 }; })];
    return { items, p, k, dead, i, c };
  });
  const scr = (p: V3): [number, number, number] => { const [x, y, w] = L(...p); return [x, y, cam.d! / (cam.d! - w)]; };
  const carried = t < SHOTS_AT[2] + 0.12, big = saucers[2], [bx, by, bk] = scr(big.p), fallU = seg(t, SHOTS_AT[2] + 0.12, WIN);
  const back3 = scr([P[0] - 0.4, P[1], P[2] + 0.75]), buf: [number, number, number] = carried ? [bx, by + 150 * bk + Math.sin(t * 3) * 6, 0.9 * bk] : t < WIN ? [lerp(bx, back3[0], smooth(fallU)), lerp(by + 150 * bk, back3[1] - 40, fallU * fallU) - Math.sin(fallU * Math.PI) * 60, lerp(0.9 * bk, 0.8 * back3[2], fallU)] : [back3[0], back3[1] - 40 * back3[2], 0.8 * back3[2]];
  const portalK = t < 0.2 ? 0 : t < 1.9 ? 1 + 0.12 * Math.sin(Math.min(1, (t - 0.2) / 0.3) * Math.PI) * (1 - seg(t, 0.2, 0.5)) - (1 - ease(seg(t, 0.2, 0.5))) : 1 - ease(seg(t, 1.9, 2.15)), [px, py] = scr([-8.4, 0, 0]);

  const TOON = (s: number): Skin => ({ mode: "ink", line: LINE, w: 7 / s, ink: LINE, eye: "toon", cheek: "none", map: (c) => (c === "#7A8450" ? "#F69322" : c === "#5E6740" ? CREAM : c) });
  return (
    <g>
      <defs>
        {/* nét sôi: ba bản vẽ xê dịch nhẹ, đổi 12 lần một giây */}
        {[0, 1, 2].map((s) => <filter key={s} id={`tn-b${s}`} x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="1" seed={s * 5 + 2} /><feDisplacementMap in="SourceGraphic" scale="4.5" /></filter>)}
      </defs>
      {shot === 0 || shot === 3 ? (
        <g>
          {space(t >= FIGHT ? 900 : 380)}
          {/* cánh cổng: thứ duy nhất được phát sáng. Vành lồi lõm viền dày, các nhánh xoáy quay, lõi nhạt, tia lửa bay quanh */}
          {shot === 0 && portalK > 0 && boil(
            <g transform={`translate(${px},${py}) scale(${portalK * 0.62},${portalK})`}>
              <circle r={250} fill={GLOW} opacity={0.14} /><circle r={205} fill={GLOW} opacity={0.2} />
              <path d={lump(0, 0, 170, f * 0.37, 20, 0.1)} fill="#0E6E63" stroke={LINE} strokeWidth={9} />
              <circle r={138} fill="#17A58F" />
              {[0, 1, 2, 3].map((i) => <path key={i} d="M0,0C50,-20 110,-10 128,40C90,10 50,10 0,0Z" fill={GLOW} transform={`rotate(${i * 90 + t * 200})`} />)}
              <circle r={44} fill="#E9FFF8" />
              {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={Math.cos(t * 3 + i) * (190 + (i % 2) * 20)} cy={Math.sin(t * 3 + i) * (190 + (i % 2) * 20)} r={6} fill={GLOW} stroke={LINE} strokeWidth={3} />)}
            </g>,
          )}
          {/* chùm kéo của đĩa bay to (màu nhạt, không phát sáng) và con trâu lơ lửng trong đó */}
          {carried && big.k > 0 && seg(t, 1.6, 1.9) > 0 && <path d={`M${bx - 22 * bk},${by + 16 * bk}L${bx - 78 * bk},${by + 200 * bk}H${bx + 78 * bk}L${bx + 22 * bk},${by + 16 * bk}Z`} fill="#E6DBFF" opacity={0.3 + (f % 2) * 0.1} />}
          <Solids cam={cam} items={[...plane, ...saucers.flatMap((s) => (s.k > 0.05 ? s.items : []))]} paint={paint} line={LINE} lw={6} boil={f + 1} />
          {/* người ngoài hành tinh ngồi trong vòm kính trên mỗi đĩa: hoảng khi bị ngắm, bung dù khi đĩa rơi */}
          {saucers.map((s) => {
            const [x, y, k] = scr([s.p[0], s.p[1], s.p[2] + 0.62 * s.k]), sz = 0.62 * s.k * k * (s.i === 2 ? 1 : 1.1), mood = t > CUT2 ? 1 : 0;
            if (s.dead > 0) { const u = s.dead, ex = x - 60 * u, ey = y - 150 * Math.sin(Math.min(1, u * 1.2) * 1.7) + u * u * 60; return u < 2.4 && <g key={s.i}>{boil(<g><path d={`M${ex - 46},${ey - 96}A46,40 0 0 1 ${ex + 46},${ey - 96}Q${ex + 23},${ey - 106} ${ex},${ey - 96}Q${ex - 23},${ey - 106} ${ex - 46},${ey - 96}Z`} fill={CREAM} stroke={LINE} strokeWidth={5} strokeLinejoin="round" /><path d={`M${ex - 46},${ey - 96}L${ex},${ey - 30}L${ex + 46},${ey - 96}M${ex},${ey - 96}V${ey - 30}`} fill="none" stroke={LINE} strokeWidth={3} /><Alien x={ex} y={ey} s={0.5} t={t} mood={1} hue={s.c} seed={s.i * 7} /></g>)}</g>; }
            return s.k > 0.05 && <g key={s.i}>{boil(<g><Alien x={x} y={y - 8 * sz} s={sz} t={t} mood={mood} hue={s.c} seed={s.i * 7} /><circle cx={x} cy={y - 22 * sz} r={78 * sz} fill="#C9F4FF" opacity={0.22} stroke="none" /><circle cx={x} cy={y - 22 * sz} r={78 * sz} fill="none" stroke={LINE} strokeWidth={6} /><path d={`M${x - 48 * sz},${y - 62 * sz}Q${x - 20 * sz},${y - 88 * sz} ${x + 8 * sz},${y - 90 * sz}`} fill="none" stroke="#fff" strokeWidth={7} strokeLinecap="round" /></g>)}</g>;
          })}
          {t > 1.75 && boil(<Buffalo x={buf[0]} y={buf[1]} s={buf[2]} t={t} rot={carried ? Math.sin(t * 2) * 8 : t < WIN ? fallU * 360 : 0} />)}
          {/* tia la-de và vệt nhớt nổ ở mỗi phát bắn */}
          {SHOTS_AT.map((at, i) => {
            const u = t - at, s = saucers[i], [sx, sy] = scr(s.p), [gx, gy] = scr([P[0] + 2.2, P[1], P[2]]);
            return u >= 0 && u < 0.9 && (
              <g key={i}>
                {u < 0.14 && <g strokeLinecap="round"><path d={`M${gx},${gy}L${sx},${sy}`} stroke={LINE} strokeWidth={22} /><path d={`M${gx},${gy}L${sx},${sy}`} stroke="#FF4D8D" strokeWidth={12} /><path d={`M${gx},${gy}L${sx},${sy}`} stroke="#fff" strokeWidth={4} /></g>}
                {u > 0.1 && boil(<g><path d={lump(sx, sy, 30 + 60 * ease((u - 0.1) / 0.3), i * 9, 14, 0.42)} fill={s.c} stroke={LINE} strokeWidth={7} strokeLinejoin="round" opacity={u > 0.6 ? 1 - (u - 0.6) / 0.3 : 1} />{[0, 1, 2, 3, 4].map((d) => <circle key={d} cx={sx + (rnd(d + i) - 0.5) * 220 * ease((u - 0.1) / 0.4)} cy={sy + (rnd(d + i + 5) - 0.5) * 120 + (u - 0.1) ** 2 * 500} r={9 - d} fill={s.c} stroke={LINE} strokeWidth={4} />)}</g>)}
              </g>
            );
          })}
          {shot === 0 && portalK > 0.3 && <rect width={1280} height={720} fill={GLOW} opacity={0.07} />}
          {/* tựa: chữ khối bật ra theo bậc 12 khung, vàng viền tím than, bóng khối lệch */}
          {t >= WIN + 0.4 && (() => { const k = [0.3, 1.25, 0.95, 1.05, 1][Math.min(4, Math.floor((t - WIN - 0.4) * 12))]; return boil(<g transform={`translate(640,150) rotate(-4) scale(${k})`} className="shout" textAnchor="middle" fontSize={120} strokeLinejoin="round"><text x={9} y={10} fill={LINE} stroke={LINE} strokeWidth={22}>PHÚ 3000</text><text fill="none" stroke={LINE} strokeWidth={22}>PHÚ 3000</text><text fill={GOLD}>PHÚ 3000</text></g>); })()}
        </g>
      ) : shot === 1 ? (
        // cận cảnh phản ứng: tên trùm đĩa bay vênh váo trong vòm kính
        <g>
          <rect width={1280} height={720} fill={SKY[1]} /><path d="M0,520Q640,440 1280,520V720H0Z" fill={PINK} stroke={LINE} strokeWidth={7} /><path d="M0,600Q640,540 1280,600V720H0Z" fill={dark(PINK)} />
          {[250, 460, 820, 1030].map((x, i) => <circle key={x} cx={x} cy={600 - Math.abs(640 - x) * 0.07} r={20} fill={(f + i) % 2 ? GOLD : "#fff"} stroke={LINE} strokeWidth={7} />)}
          {boil(<Alien x={640 + (t - CUT1) * 14} y={350} s={3.1 + (t - CUT1) * 0.12} t={t} mood={0} seed={14} />)}
          <path d="M150,520A490,470 0 0 1 1130,520" fill="#C9F4FF" fillOpacity={0.14} stroke={LINE} strokeWidth={7} /><path d="M300,270Q420,120 620,84" fill="none" stroke="#fff" strokeWidth={14} strokeLinecap="round" opacity={0.8} />
          {boil(<g transform={`translate(1010,${250 + Math.sin(t * 3) * 8})`}><Buffalo x={0} y={0} s={1.5} t={t} rot={Math.sin(t * 2) * 8} /></g>)}
          <Sub t={t} at={CUT1 + 0.15} end={CUT2} who="TRÙM ĐĨA" col={PINK} text="Bíp bíp. Trâu ngon." />
        </g>
      ) : (
        // cận cảnh Phú trong buồng lái: mặt tỉnh bơ, một tay gạt cần
        <g>
          {space(1400)}
          <path d="M-20,740V330Q640,-120 1300,330V740Z" fill="#3B3560" stroke={LINE} strokeWidth={7} /><path d="M90,740V380Q640,10 1190,380V740Z" fill={SKY[0]} stroke={LINE} strokeWidth={7} />
          <path d="M90,740V380Q640,10 1190,380V740Z" fill="#C9F4FF" opacity={0.1} /><path d="M250,330Q420,150 640,110" fill="none" stroke="#fff" strokeWidth={12} strokeLinecap="round" opacity={0.7} />
          <SkinCtx.Provider value={TOON(3.4)}>{boil(<Puppet p={{ ...POSE, x: 600, y: 850, s: 3.4, face: t > CUT2 + 0.4 ? "grin" : "huh", hr: t > CUT2 + 0.4 ? -4 : 0, aR: [lerp(40, 96, back(seg(t, CUT2 + 0.3, CUT2 + 0.5))), 30] }} look={{ ...PHU.kid, bag: false, helmet: true }} />)}</SkinCtx.Provider>
          <path d="M-20,740V600Q640,520 1300,600V740Z" fill="#4A4466" stroke={LINE} strokeWidth={7} />
          {boil(<g transform={`translate(980,610) rotate(${lerp(-24, 30, back(seg(t, CUT2 + 0.3, CUT2 + 0.5)))})`}><path d="M0,0V-130" stroke={LINE} strokeWidth={20} strokeLinecap="round" /><path d="M0,0V-130" stroke={CREAM} strokeWidth={8} strokeLinecap="round" /><circle cy={-140} r={26} fill="#FF4D8D" stroke={LINE} strokeWidth={7} /></g>)}
          {[0, 1, 2].map((i) => <circle key={i} cx={180 + i * 60} cy={650} r={16} fill={(f + i) % 3 ? "#7FD6FF" : GOLD} stroke={LINE} strokeWidth={6} />)}
          <Sub t={t} at={CUT2 + 0.1} end={FIGHT} who="PHÚ" col="#F69322" text="Trả trâu đây." />
        </g>
      )}
      {/* nhãn màn hình kiểu máy tính cũ: gõ từng ký tự, màu theo thế giới */}
      {(() => { const s = shot === 2 ? "KHOÁ MỤC TIÊU: 3 ĐĨA BAY" : t >= WIN ? "NHIỆM VỤ: ĐÒI TRÂU · XONG" : "THẾ GIỚI M-3000 · GIẤC MƠ CỦA PHÚ", t0 = shot === 2 ? CUT2 : t >= WIN ? WIN : 0.5, n = Math.floor((t - t0) * 30); return n > 0 && <g><rect x={36} y={34} width={Math.min(n, s.length) * 15.6 + 30} height={40} fill={LINE} opacity={0.85} /><text className="pixel" x={50} y={63} fontSize={30} fill={shot === 2 ? "#FF8FB8" : GOLD}>{s.slice(0, n)}{f % 2 ? "▌" : ""}</text></g>; })()}
      {shot === 3 && <Sub t={t} at={WIN + 0.2} end={8.9} who="PHÚ" col="#F69322" text="Xong. Về ăn cơm." />}
      {shot === 0 && <Sub t={t} at={1.75} end={CUT1} who="PHÚ" col="#F69322" text="Ê! Con trâu nhà tui!" />}
      {/* nhát cắt: loé trắng một khung */}
      {[CUT1, CUT2, FIGHT].some((c) => t >= c && t < c + 1 / 24) && <rect width={1280} height={720} fill="#fff" />}
    </g>
  );
};
