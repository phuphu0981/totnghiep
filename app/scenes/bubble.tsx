// 05 · Dreamy Bubble — giấc mơ thứ ba: Phú dang tay bay qua xứ bong bóng.
// Mọi thứ trẻ con thích đều trôi ngang qua: diều, ô tô đồ chơi, mèo, gấu bông, rô-bốt, vịt cao su, bi ve, bóng bay,
// một đứa bạn ngồi trong quả bong bóng, và một chuyến tàu lượn siêu tốc lộn vòng giữa trời.
// Cảnh rõ nét (không làm mờ): màu phấn phẳng, nét viền tím mềm; bong bóng là vòng viền óng ánh cầu vồng với hai vệt sáng.
// Đất trôi về phía sau theo ba lớp xa gần để thấy mình đang bay. Mẹ gọi thì bong bóng vỡ dần, giấc mơ sáng trắng ra.
import type { ReactNode } from "react";
import { POSE, back, clamp, lerp, rnd, seg, smooth, type Pose } from "../motion.ts";
import { Bubble as Say, Puppet, SkinCtx, rr, type Skin } from "../paper.tsx";
import { BUD, PHU } from "./cast.ts";
import type { Scene } from "./index.tsx";

const LINE = "#5A3F96", DREAM: Skin = { mode: "ink", line: LINE, w: 2.6, ink: "#3D2A66", cheek: "blush" };
const PINK = "#FF8FB8", YEL = "#FFD45E", MINT = "#7FE0C4", SKYB = "#8EC9FF", LILAC = "#B9A2FF", RED = "#FF6B6B", CREAM = "#FFF7E8";
const st = { stroke: LINE, strokeWidth: 3, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const n = (v: number) => +v.toFixed(1);
const SPEED = 250; // đất trôi bao nhiêu điểm ảnh một giây ở lớp gần nhất
const WAKE = 7.2; // từ đây bong bóng vỡ dần

// Quả bong bóng: lòng trong veo hơi ửng màu, viền óng ánh, một vệt sáng cong và một đốm sáng. pop: giây kể từ lúc vỡ (âm là chưa vỡ).
function Orb({ x, y, r, hue = 0, pop = -1, children }: { x: number; y: number; r: number; hue?: number; pop?: number; children?: ReactNode }) {
  if (pop >= 0) {
    if (pop > 0.32) return null;
    const u = pop / 0.32;
    return (
      <g transform={`translate(${n(x)},${n(y)})`} opacity={1 - u}>
        <circle r={n(r * (1 + u * 0.35))} fill="none" stroke="#fff" strokeWidth={3 * (1 - u)} />
        {Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2 + hue; return <circle key={i} cx={n(Math.cos(a) * r * (1 + u * 0.7))} cy={n(Math.sin(a) * r * (1 + u * 0.7))} r={n(Math.max(1.5, r * 0.06))} fill={[PINK, SKYB, YEL, MINT][i % 4]} />; })}
      </g>
    );
  }
  return (
    <g transform={`translate(${n(x)},${n(y)})`}>
      <circle r={r} fill={`url(#bb-in${hue % 3})`} />
      {children}
      <circle r={r} fill="none" stroke="url(#bb-rim)" strokeWidth={Math.max(2, r * 0.055)} transform={`rotate(${hue * 70})`} />
      <circle r={r} fill="none" stroke="#fff" strokeWidth={1.2} opacity={0.8} />
      <path d={`M${n(-r * 0.74)},${n(-r * 0.2)}A${n(r * 0.78)},${n(r * 0.78)} 0 0 1 ${n(-r * 0.2)},${n(-r * 0.74)}`} fill="none" stroke="#fff" strokeWidth={Math.max(2, r * 0.075)} strokeLinecap="round" opacity={0.92} />
      <circle cx={n(r * 0.48)} cy={n(r * 0.52)} r={n(r * 0.07)} fill="#fff" opacity={0.85} />
    </g>
  );
}

// ---- đồ chơi: mỗi món vẽ quanh gốc (0,0), cỡ chừng 100 điểm ảnh
const Car = ({ spin, c = RED }: { spin: number; c?: string }) => (
  <g {...st}>
    <path d="M-52,6Q-54,-12 -34,-14L-22,-36Q-18,-42 -8,-42L20,-42Q30,-42 35,-34L44,-14Q58,-12 56,6Q56,14 48,14L-46,14Q-52,14 -52,6Z" fill={c} />
    <path d="M-15,-34L-22,-15H5V-34Z" fill="#CFF1FF" /><path d="M12,-34V-15H36L28,-31Q26,-34 22,-34Z" fill="#CFF1FF" />
    <path d="M-44,-2H-34" stroke="#fff" strokeWidth={5} /><circle cx={50} cy={-2} r={5} fill={YEL} />
    <path d="M-10,-8H26" stroke="#fff" strokeWidth={4} opacity={0.6} />
    {[-28, 30].map((x) => <g key={x} transform={`translate(${x},14) rotate(${n(spin)})`}><circle r={15} fill="#4A3B6B" /><circle r={7} fill={CREAM} /><path d="M-7,0H7M0,-7V7" strokeWidth={2} /></g>)}
  </g>
);
const Cat = ({ t }: { t: number }) => (
  <g {...st}>
    <path d={`M26,30Q${n(60 + Math.sin(t * 3) * 10)},${n(26 + Math.cos(t * 3) * 6)} ${n(52 + Math.sin(t * 3) * 14)},-8`} fill="none" strokeWidth={15} /><path d={`M26,30Q${n(60 + Math.sin(t * 3) * 10)},${n(26 + Math.cos(t * 3) * 6)} ${n(52 + Math.sin(t * 3) * 14)},-8`} fill="none" stroke="#FFB45E" strokeWidth={9} />
    <path d="M-32,44Q-40,4 -14,-6H18Q40,6 34,44Z" fill="#FFB45E" /><path d="M-14,44Q-16,18 2,14Q18,18 16,44Z" fill={CREAM} stroke="none" />
    <path d="M-36,-20L-34,-52L-12,-38M36,-20L34,-52L12,-38" fill="#FFB45E" /><path d="M-30,-30L-29,-44L-19,-37ZM30,-30L29,-44L19,-37Z" fill={PINK} stroke="none" />
    <ellipse cy={-14} rx={38} ry={31} fill="#FFB45E" /><path d="M-8,-44L-4,-32M0,-45V-32M8,-44L4,-32" strokeWidth={2.4} stroke="#E0822A" />
    <ellipse cx={-15} cy={-16} rx={5} ry={7 * (Math.sin(t * 1.3) > 0.96 ? 0.15 : 1)} fill="#3D2A66" stroke="none" /><ellipse cx={15} cy={-16} rx={5} ry={7 * (Math.sin(t * 1.3) > 0.96 ? 0.15 : 1)} fill="#3D2A66" stroke="none" />
    <circle cx={-13} cy={-19} r={1.8} fill="#fff" stroke="none" /><circle cx={17} cy={-19} r={1.8} fill="#fff" stroke="none" />
    <path d="M-4,-6H4L0,-1Z" fill={PINK} strokeWidth={1.6} /><path d="M0,-1Q-6,7 -12,1M0,-1Q6,7 12,1" fill="none" strokeWidth={2.2} />
    <path d="M-24,-6L-46,-10M-24,-1L-46,3M24,-6L46,-10M24,-1L46,3" strokeWidth={1.6} /><circle cx={-22} cy={-2} r={6} fill={PINK} stroke="none" opacity={0.6} /><circle cx={22} cy={-2} r={6} fill={PINK} stroke="none" opacity={0.6} />
    <ellipse cx={-14} cy={44} rx={11} ry={7} fill={CREAM} /><ellipse cx={14} cy={44} rx={11} ry={7} fill={CREAM} />
  </g>
);
const Bear = ({ t }: { t: number }) => (
  <g {...st}>
    <circle cx={-30} cy={-44} r={13} fill="#C98B5E" /><circle cx={30} cy={-44} r={13} fill="#C98B5E" /><circle cx={-30} cy={-44} r={6} fill="#F3CFA8" stroke="none" /><circle cx={30} cy={-44} r={6} fill="#F3CFA8" stroke="none" />
    <g transform={`rotate(${n(Math.sin(t * 4) * 16)} -28 4)`}><ellipse cx={-40} cy={2} rx={10} ry={17} fill="#C98B5E" transform="rotate(40 -40 2)" /></g><ellipse cx={40} cy={8} rx={10} ry={17} fill="#C98B5E" transform="rotate(-30 40 8)" />
    <ellipse cx={-17} cy={46} rx={13} ry={10} fill="#C98B5E" /><ellipse cx={17} cy={46} rx={13} ry={10} fill="#C98B5E" />
    <ellipse cy={18} rx={30} ry={32} fill="#C98B5E" /><ellipse cy={22} rx={17} ry={19} fill="#F3CFA8" stroke="none" />
    <circle cy={-24} r={33} fill="#C98B5E" /><ellipse cy={-14} rx={15} ry={12} fill="#F3CFA8" stroke="none" />
    <circle cx={-13} cy={-28} r={4} fill="#3D2A66" stroke="none" /><circle cx={13} cy={-28} r={4} fill="#3D2A66" stroke="none" /><ellipse cy={-18} rx={5} ry={3.6} fill="#3D2A66" stroke="none" /><path d="M0,-15Q-5,-7 -10,-11M0,-15Q5,-7 10,-11" fill="none" strokeWidth={2.2} />
    <path d="M-14,4L0,10L-14,16ZM14,4L0,10L14,16Z" fill={RED} strokeWidth={2} /><circle cy={10} r={4} fill={RED} strokeWidth={2} />
  </g>
);
const Robot = ({ t }: { t: number }) => (
  <g {...st}>
    <path d="M0,-52V-64" /><circle cy={-68} r={5} fill={Math.floor(t * 4) % 2 ? RED : YEL} />
    <path d={`M-30,0L-48,${n(-12 + Math.sin(t * 5) * 14)}M30,0L48,${n(12 - Math.sin(t * 5) * 14)}`} strokeWidth={8} stroke={LINE} /><path d={`M-30,0L-48,${n(-12 + Math.sin(t * 5) * 14)}M30,0L48,${n(12 - Math.sin(t * 5) * 14)}`} strokeWidth={3} stroke="#B9C6E8" />
    <path d={rr(-28, -52, 56, 40, 10)} fill={SKYB} /><path d={rr(-30, -8, 60, 46, 9)} fill="#B9C6E8" /><path d={rr(-22, 38, 16, 18, 5) + rr(6, 38, 16, 18, 5)} fill={SKYB} />
    <circle cx={-12} cy={-34} r={7} fill="#fff" /><circle cx={12} cy={-34} r={7} fill="#fff" /><circle cx={-12 + Math.sin(t * 2) * 2} cy={-34} r={3} fill="#3D2A66" stroke="none" /><circle cx={12 + Math.sin(t * 2) * 2} cy={-34} r={3} fill="#3D2A66" stroke="none" />
    <path d="M-10,-20H10" strokeWidth={2.4} /><path d={rr(-18, 0, 36, 22, 4)} fill={CREAM} strokeWidth={2} />
    {[0, 1, 2].map((i) => <circle key={i} cx={-10 + i * 10} cy={11} r={3.4} fill={[RED, YEL, MINT][(i + Math.floor(t * 3)) % 3]} stroke="none" />)}
  </g>
);
const Duck = () => (
  <g {...st}>
    <path d="M-44,6Q-52,-14 -30,-10Q-8,-12 6,-2Q44,-6 40,18Q36,40 0,40Q-40,40 -44,6Z" fill={YEL} /><path d="M-20,12Q0,2 18,14Q4,28 -20,12Z" fill="#FFBE3B" strokeWidth={2.2} />
    <circle cx={18} cy={-26} r={24} fill={YEL} /><path d="M38,-30L58,-24L40,-16Z" fill="#FF8A3D" /><circle cx={24} cy={-32} r={4} fill="#3D2A66" stroke="none" /><circle cx={25.5} cy={-33.5} r={1.4} fill="#fff" stroke="none" /><circle cx={14} cy={-20} r={5} fill={PINK} stroke="none" opacity={0.6} />
  </g>
);
// viên bi ve: cầu thuỷ tinh, bên trong một dải xoắn màu
const Marble = ({ r, c, rot }: { r: number; c: string; rot: number }) => (
  <g>
    <circle r={r} fill={`url(#bb-glass)`} stroke={LINE} strokeWidth={2.4} />
    <g transform={`rotate(${n(rot)})`}><path d={`M${-r * 0.55},${-r * 0.2}Q0,${-r * 0.9} ${r * 0.55},${-r * 0.1}Q0,${r * 0.1} ${-r * 0.5},${r * 0.45}Q${-r * 0.1},${-r * 0.1} ${-r * 0.55},${-r * 0.2}Z`} fill={c} /></g>
    <path d={`M${-r * 0.62},${-r * 0.2}A${r * 0.66},${r * 0.66} 0 0 1 ${-r * 0.2},${-r * 0.62}`} fill="none" stroke="#fff" strokeWidth={r * 0.16} strokeLinecap="round" />
  </g>
);
const Kite = ({ t }: { t: number }) => (
  <g {...st}>
    {/* đuôi diều: một sợi dây lượn sóng có ba cái nơ */}
    <path d={"M0,62" + [1, 2, 3, 4, 5, 6].map((i) => `T${n(Math.sin(t * 4 - i) * 14 - i * 6)},${62 + i * 20}`).join("")} fill="none" strokeWidth={2.4} />
    {[2, 4, 6].map((i) => <path key={i} d="M-9,-5L9,5V-5L-9,5Z" fill={[PINK, YEL, MINT][i / 2 - 1]} strokeWidth={2} transform={`translate(${n(Math.sin(t * 4 - i) * 14 - i * 6)},${62 + i * 20}) rotate(${n(Math.cos(t * 4 - i) * 30)})`} />)}
    <path d="M0,-70L46,-10L0,62L-46,-10Z" fill={YEL} /><path d="M0,-70L46,-10H0Z" fill={RED} stroke="none" /><path d="M0,62L-46,-10H0Z" fill={SKYB} stroke="none" /><path d="M0,-70L46,-10L0,62L-46,-10Z" fill="none" />
    <path d="M0,-70V62M-46,-10H46" strokeWidth={2.2} />
    <circle cx={-12} cy={-22} r={3.6} fill="#3D2A66" stroke="none" /><circle cx={14} cy={-22} r={3.6} fill="#3D2A66" stroke="none" /><path d="M-8,-8Q1,2 10,-8" fill="none" strokeWidth={2.4} />
  </g>
);
const Cloud = ({ x, y, s, c = "#fff" }: { x: number; y: number; s: number; c?: string }) => (
  <path d="M-70,20Q-98,18 -92,-6Q-88,-26 -64,-24Q-56,-52 -24,-46Q-4,-70 26,-52Q56,-58 64,-30Q94,-28 92,-2Q90,20 66,20Z" fill={c} stroke={LINE} strokeWidth={3 / s} strokeLinejoin="round" transform={`translate(${n(x)},${n(y)}) scale(${s})`} />
);

// ---- tàu lượn: đường ray lượn sóng có một vòng lộn; s chạy 0 → 1 từ trái sang phải
const LOOP = [0.52, 0.7], LR = 92;
const track = (s: number): [number, number] => {
  const k = seg(s, LOOP[0], LOOP[1]), phi = k * Math.PI * 2;
  return [-140 + 1560 * s + LR * Math.sin(phi) - (LOOP[1] - LOOP[0]) * 1560 * k * 0.6, 318 + 62 * Math.sin(s * 8.2 + 0.6) * (1 - Math.sin(k * Math.PI) * 0.7) - LR * (1 - Math.cos(phi))];
};
const RAIL = "M" + Array.from({ length: 181 }, (_, i) => track(i / 180).map(n).join(",")).join("L");
const POSTS = [0.06, 0.2, 0.34, 0.46, 0.76, 0.9].map(track);
// mặt đất lớp gần: đồi lượn sóng, trôi theo scroll
const hill = (x: number, scroll: number) => 622 + 24 * Math.sin((x + scroll) / 170) + 11 * Math.sin((x + scroll) / 63 + 1);
const BUBBLES = Array.from({ length: 34 }, (_, i) => ({ i, r: 9 + rnd(i * 3 + 1) ** 2 * 44, x: rnd(i * 7 + 2) * 1500, y: rnd(i * 5 + 3) * 760, v: 30 + rnd(i + 9) * 90, w: 0.6 + rnd(i + 4) * 1.2 }));
// đồ chơi trôi trong bong bóng: [món, x lúc đầu, y, tốc độ, bán kính]
const TOYS: [string, number, number, number, number][] = [["cat", 1010, 452, 62, 84], ["bear", 1236, 118, 12, 70], ["robot", 1720, 486, 150, 70], ["duck", 700, 540, 58, 52], ["kid", 1560, 300, 128, 92]];

export const Dream: Scene = ({ t }) => {
  const scroll = t * SPEED, wake = smooth(seg(t, 8.1, 9)), f12 = Math.floor(t * 12);
  // ---- Phú: nổi lên trong một quả bong bóng, bong bóng vỡ, dang tay bay; nghiêng cánh lượn theo nhịp
  const POP = 0.85, rise = smooth(seg(t, 0, POP)), bank = Math.sin(t * 1.15) * 9, swoop = Math.sin(t * 0.9 + 0.5) * 26;
  const fx = lerp(330, 420, smooth(seg(t, POP, 2.2))) + Math.sin(t * 0.6) * 18, fy = lerp(640, 372, rise) + (t > POP ? swoop - back(seg(t, POP, POP + 0.5)) * 14 : 0);
  const fly = clamp((t - POP) / 0.25), call = t >= 7, vow = t >= 4.7 && t < 6.6, flap = Math.sin(t * 3.2) * 7;
  const kid: Pose = {
    ...POSE, x: fx, y: fy + 96, s: 1.08, r: lerp(0, 30, fly) + (fly ? bank : 0), dir: 1, hr: fly ? -14 - bank * 0.4 : Math.sin(t * 4) * 5,
    face: call ? "huh" : vow ? "talk" : t < POP ? "wow" : "grin", aR: [lerp(40, 96 + flap, fly), lerp(30, -4, fly)], aL: [lerp(-40, -96 - flap, fly), lerp(-30, 4, fly)],
    lL: lerp(-4, -16 + Math.sin(t * 6) * 7, fly), lR: lerp(5, 12 - Math.sin(t * 6) * 7, fly), sq: Math.sin(t * 2.6) * 0.04,
  };
  // ---- tàu lượn bay ngang trời
  const run = lerp(-0.12, 1.16, seg(t, 2.1, 5.9)), tx = -t * 7;
  const cars = [0, 1, 2, 3].map((i) => { const s = run - i * 0.036, [x, y] = track(s), [x2, y2] = track(s + 0.004); return { i, s, x, y, a: Math.atan2(y2 - y, x2 - x) * 57.3 }; });
  // ---- ô tô đồ chơi chạy trên đồi, bi ve nảy theo sau
  const cx = 1120 - 84 * t, cy = hill(cx, scroll), ca = Math.atan2(hill(cx + 30, scroll) - hill(cx - 30, scroll), 60) * 57.3;
  const hills = (base: number, amp: number, k: number, sc: number) => `M-10,730L-10,${base}` + Array.from({ length: 34 }, (_, i) => { const x = i * 40; return `L${x},${n(base + amp * Math.sin((x + sc) / k) + amp * 0.45 * Math.sin((x + sc) / (k * 0.37) + 1))}`; }).join("") + "L1290,730Z";
  const popAt = (i: number) => WAKE + rnd(i * 13 + 5) * 1.3;
  return (
    <g>
      <defs>
        <linearGradient id="bb-sky" x1="0" y1="0" x2="0.25" y2="1"><stop offset="0" stopColor="#8E7BF0" /><stop offset="0.42" stopColor="#C9A6F5" /><stop offset="0.78" stopColor="#FFC2D9" /><stop offset="1" stopColor="#FFE3B8" /></linearGradient>
        <linearGradient id="bb-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FF8FD0" /><stop offset="0.3" stopColor="#FFE27A" /><stop offset="0.55" stopColor="#7FF0D8" /><stop offset="0.8" stopColor="#8EC9FF" /><stop offset="1" stopColor="#C9A2FF" /></linearGradient>
        {["#CFF4FF", "#FFE0F0", "#EDE2FF"].map((c, i) => <radialGradient key={c} id={`bb-in${i}`} cx="0.5" cy="0.5" r="0.5"><stop offset="0.55" stopColor={c} stopOpacity="0.1" /><stop offset="0.9" stopColor={c} stopOpacity="0.42" /><stop offset="1" stopColor="#fff" stopOpacity="0.7" /></radialGradient>)}
        <radialGradient id="bb-glass" cx="0.38" cy="0.32" r="0.8"><stop offset="0" stopColor="#fff" /><stop offset="0.5" stopColor="#DDF3FF" /><stop offset="1" stopColor="#9CC8EE" /></radialGradient>
        <radialGradient id="bb-sun" cx="0.5" cy="0.5" r="0.5"><stop offset="0.5" stopColor="#FFF6C9" /><stop offset="0.52" stopColor="#FFF6C9" stopOpacity="0.4" /><stop offset="1" stopColor="#FFF6C9" stopOpacity="0" /></radialGradient>
        <linearGradient id="bb-rain" x1="0" y1="0" x2="0" y2="1">{[RED, "#FFA94D", YEL, MINT, SKYB, LILAC].map((c, i) => [<stop key={c} offset={i / 6} stopColor={c} />, <stop key={c + "b"} offset={(i + 1) / 6} stopColor={c} />])}</linearGradient>
        <radialGradient id="bb-wake"><stop offset="0" stopColor="#FFF4DC" /><stop offset="1" stopColor="#FFF4DC" stopOpacity="0.7" /></radialGradient>
      </defs>
      <rect width={1280} height={720} fill="url(#bb-sky)" />
      {Array.from({ length: 30 }, (_, i) => <path key={i} d="M0,-6L1.6,-1.6L6,0L1.6,1.6L0,6L-1.6,1.6L-6,0L-1.6,-1.6Z" fill="#fff" opacity={(f12 + i * 3) % 9 ? 0.85 : 0.3} transform={`translate(${n((rnd(i + 2) * 1400 - t * 6 + 1400) % 1400 - 60)},${n(rnd(i + 70) * 330)}) scale(${n(0.6 + rnd(i) * 1.1)})`} />)}
      <circle cx={1030} cy={150} r={150} fill="url(#bb-sun)" />
      {/* cầu vồng xa và mây: lớp trôi chậm nhất */}
      <path d={`M${n(120 - t * 9)},640A330,330 0 0 1 ${n(780 - t * 9)},640`} fill="none" stroke="url(#bb-rain)" strokeWidth={54} opacity={0.75} transform={`rotate(-6 ${n(450 - t * 9)} 640)`} />
      {[[220, 250, 1.1], [690, 120, 0.8], [1140, 300, 1.25], [1560, 170, 0.9]].map(([x, y, s], i) => <Cloud key={i} x={((x - t * 22 + 1900) % 1900) - 200} y={y + Math.sin(t * 0.5 + i) * 6} s={s} c={i % 2 ? "#FFF0F6" : "#fff"} />)}

      {/* đường ray tàu lượn: hai lớp nét, tà vẹt chấm, mỗi cột đỡ là một chùm bóng bay */}
      <g transform={`translate(${n(tx)},0)`}>
        {POSTS.map(([x, y], i) => (
          <g key={i} {...st} strokeWidth={2.4}>
            <path d={`M${n(x)},${n(y)}L${n(x - 8)},${n(y - 60)}M${n(x)},${n(y)}L${n(x + 14)},${n(y - 70)}`} fill="none" />
            <ellipse cx={n(x - 10 + Math.sin(t * 1.4 + i) * 3)} cy={n(y - 82)} rx={17} ry={21} fill={[PINK, YEL, MINT][i % 3]} /><ellipse cx={n(x + 17 + Math.sin(t * 1.4 + i + 1) * 3)} cy={n(y - 92)} rx={17} ry={21} fill={[SKYB, LILAC, RED][i % 3]} />
          </g>
        ))}
        <path d={RAIL} fill="none" stroke={LINE} strokeWidth={13} strokeLinejoin="round" /><path d={RAIL} fill="none" stroke="#FFE9A8" strokeWidth={7} strokeLinejoin="round" /><path d={RAIL} fill="none" stroke={LINE} strokeWidth={7} strokeDasharray="3 13" opacity={0.55} />
        {/* đoàn tàu: bốn toa, mỗi toa hai đứa trẻ giơ tay */}
        {cars.map((c) => c.s > -0.03 && c.s < 1.03 && (
          <g key={c.i} transform={`translate(${n(c.x)},${n(c.y)}) rotate(${n(c.a)})`} {...st} strokeWidth={2.6}>
            {[-11, 11].map((hx, j) => <g key={j}><path d={`M${hx - 6},-30L${hx - 13},${n(-46 + Math.sin(t * 14 + c.i + j) * 4)}M${hx + 6},-30L${hx + 13},${n(-46 - Math.sin(t * 14 + c.i + j) * 4)}`} fill="none" /><circle cx={hx} cy={-30} r={9} fill="#F7CFA6" /><path d={`M${hx - 9},-32a9,9 0 0 1 18,0Z`} fill={["#3D2A66", "#8A4B1F", "#E0457B", "#2E7A66"][(c.i + j) % 4]} strokeWidth={2} /></g>)}
            <path d="M-27,-22H27L23,-4Q22,0 16,0H-16Q-22,0 -23,-4Z" fill={[RED, YEL, MINT, SKYB][c.i]} /><path d="M-20,-14H20" stroke="#fff" strokeWidth={3} opacity={0.7} />
            <circle cx={-14} cy={2} r={5.5} fill="#4A3B6B" /><circle cx={14} cy={2} r={5.5} fill="#4A3B6B" />
          </g>
        ))}
      </g>

      {/* đồi xa có mấy nóc nhà đồ chơi, đồi giữa, rồi đồi gần có cây kẹo mút */}
      <path d={hills(596, 16, 260, scroll * 0.3)} fill="#B7A6F2" stroke={LINE} strokeWidth={3} strokeLinejoin="round" />
      {Array.from({ length: 6 }, (_, i) => { const x = ((i * 290 + 80 - scroll * 0.3) % 1740 + 1740) % 1740 - 160; return <g key={i} transform={`translate(${n(x)},${n(590 + 16 * Math.sin((x + scroll * 0.3) / 260))})`} {...st} strokeWidth={2.4}><path d="M-18,0V-22H18V0Z" fill={[CREAM, "#FFE0F0", "#DFF6FF"][i % 3]} /><path d="M-24,-22L0,-44L24,-22Z" fill={[RED, SKYB, YEL][i % 3]} /><path d="M-5,0V-12H5V0" fill={LILAC} /></g>; })}
      <path d={hills(626, 20, 200, scroll * 0.6)} fill="#FFB3CF" stroke={LINE} strokeWidth={3} strokeLinejoin="round" />
      <path d={"M-10,730L-10," + n(hill(-10, scroll)) + Array.from({ length: 34 }, (_, i) => `L${i * 40},${n(hill(i * 40, scroll))}`).join("") + "L1290,730Z"} fill="#8FE3C0" stroke={LINE} strokeWidth={3} strokeLinejoin="round" />
      {Array.from({ length: 7 }, (_, i) => { const x = ((i * 260 + 40 - scroll) % 1820 + 1820) % 1820 - 200, y = hill(x, scroll); return <g key={i} transform={`translate(${n(x)},${n(y)})`} {...st} strokeWidth={2.6}><path d="M0,4V-44" stroke={CREAM} strokeWidth={7} /><path d="M0,4V-44" /><circle cy={-62} r={24} fill={[PINK, YEL, SKYB, LILAC][i % 4]} /><path d="M0,-62m-13,0a13,13 0 1 1 13,13a7,7 0 1 1 -7,-7" fill="none" stroke="#fff" strokeWidth={3} /></g>; })}
      {Array.from({ length: 12 }, (_, i) => { const x = ((i * 151 + 90 - scroll) % 1812 + 1812) % 1812 - 200; return <g key={i} transform={`translate(${n(x)},${n(hill(x, scroll) + 22 + (i % 3) * 16)})`}><circle r={7} fill={[YEL, "#fff", PINK][i % 3]} stroke={LINE} strokeWidth={2} /><circle r={2.4} fill={RED} /></g>; })}
      {/* ô tô đồ chơi chạy trên sống đồi, sáu viên bi ve nảy theo sau */}
      {[0, 1, 2, 3, 4, 5].map((i) => { const x = cx + 110 + i * 44, b = Math.abs(Math.sin(t * 5.2 + i * 0.9)), r = 13 + (i % 3) * 3; return <g key={i} transform={`translate(${n(x)},${n(hill(x, scroll) - r - b * (26 + i * 5))})`}><Marble r={r} c={[RED, MINT, YEL, PINK, SKYB, LILAC][i]} rot={-t * 300 - i * 50} /></g>; })}
      <g transform={`translate(${n(cx)},${n(cy - 29 - Math.abs(Math.sin(t * 9)) * 3)}) rotate(${n(ca)}) scale(-1,1)`}><Car spin={-t * 500} /></g>

      {/* bong bóng nền: trôi về sau, nổi dần lên; lúc mẹ gọi thì vỡ từng quả */}
      {BUBBLES.filter((b) => b.r < 26).map((b) => <Orb key={b.i} x={((b.x - t * b.v) % 1500 + 1500) % 1500 - 110} y={((b.y - t * 14 * b.w) % 760 + 760) % 760 - 20 + Math.sin(t * b.w + b.i) * 8} r={b.r} hue={b.i} pop={t - popAt(b.i)} />)}
      {/* cánh diều ở góc trời, dây thả xuống đất */}
      <path d={`M${n(190 + Math.sin(t * 0.7) * 26)},${n(190 + Math.cos(t * 0.9) * 14)}Q120,470 -20,560`} fill="none" stroke={LINE} strokeWidth={2} />
      <g transform={`translate(${n(190 + Math.sin(t * 0.7) * 26)},${n(128 + Math.cos(t * 0.9) * 14)}) rotate(${n(-18 + Math.sin(t * 1.4) * 8)})`}><Kite t={t} /></g>
      {/* đồ chơi và đứa bạn trong bong bóng */}
      {TOYS.map(([kind, x0, y0, v, r], i) => {
        const x = x0 - v * t, y = y0 + Math.sin(t * 1.3 + i * 2) * 12, rot = Math.sin(t * 0.9 + i) * 7, s = r / 78;
        return (
          <Orb key={kind} x={x} y={y} r={r} hue={i + 1} pop={t - (WAKE + 0.25 + i * 0.22)}>
            <g transform={`rotate(${n(rot)}) scale(${n(s)})`}>
              {kind === "cat" ? <Cat t={t} /> : kind === "bear" ? <Bear t={t} /> : kind === "robot" ? <Robot t={t} /> : kind === "duck" ? <g transform="scale(0.9)"><Duck /></g>
                : <SkinCtx.Provider value={DREAM}><Puppet p={{ ...POSE, x: 0, y: 56, s: 0.62, face: "grin", aR: [140 + Math.sin(t * 8) * 16, 20], lL: 40, lR: -40, hr: Math.sin(t * 2) * 6 }} look={{ age: "kid", ...BUD }} shadow={false} /></SkinCtx.Provider>}
            </g>
          </Orb>
        );
      })}

      {/* Phú và chiếc máy bay giấy bay kèm */}
      {t > POP && [0, 1, 2, 3, 4].map((i) => { const u = (t * 1.6 + i / 5) % 1; return <path key={i} d="M0,-7L2,-2L7,0L2,2L0,7L-2,2L-7,0L-2,-2Z" fill={[YEL, "#fff", PINK][i % 3]} stroke={LINE} strokeWidth={1.4} opacity={1 - u} transform={`translate(${n(fx - 50 - u * 150)},${n(fy + 70 + Math.sin(i * 2.4) * 34 + u * 20)}) scale(${n(1.4 - u)})`} />; })}
      {t > POP && <g transform={`translate(${n(fx + 190 + Math.sin(t * 1.7) * 30)},${n(fy - 10 + Math.cos(t * 2.3) * 24)}) rotate(${n(-8 + Math.cos(t * 1.7) * 10)})`} {...st} strokeWidth={2.6}><path d="M-56,14L50,0L-10,-6Z" fill="#E7DDFB" /><path d="M-56,14L50,0L-22,22Z" fill="#fff" /><path d="M-56,14L-10,-6L-22,22Z" fill="#CDBDF2" /></g>}
      <SkinCtx.Provider value={DREAM}><Puppet p={kid} look={{ ...PHU.kid, bag: false }} shadow={false} /></SkinCtx.Provider>
      <Orb x={fx} y={fy - 14} r={lerp(96, 128, rise)} hue={2} pop={t - POP} />
      {/* bong bóng to ở tiền cảnh: trôi nhanh hơn, rõ nét */}
      {BUBBLES.filter((b) => b.r >= 26).map((b) => <Orb key={b.i} x={((b.x - t * b.v * 1.8) % 1560 + 1560) % 1560 - 140} y={((b.y - t * 20 * b.w) % 820 + 820) % 820 - 50} r={b.r} hue={b.i} pop={t - popAt(b.i)} />)}

      <Say t={t} at={4.7} end={6.6} x={560} y={150} to={[fx + 30, fy - 60, 52]} text="Lớn lên con sẽ bay thật cao!" size={36} />
      <Say t={t} at={7.0} end={9} x={930} y={300} to={[1330, 250]} text="Phú ơi! Dậy ăn cơm!" shout size={36} />
      {t >= 7.3 && <text className="talk" x={930} y={372} textAnchor="middle" fontSize={22} fill="#fff" stroke={LINE} strokeWidth={5} paintOrder="stroke" strokeLinejoin="round">(tiếng mẹ, từ ngoài giấc mơ)</text>}
      <rect width={1280} height={720} fill="url(#bb-wake)" opacity={wake * 0.88} />
    </g>
  );
};
