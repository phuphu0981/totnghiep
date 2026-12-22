// Đồ nghề giấy dùng chung: bảng màu in, con rối ghim đinh tán, bong bóng thoại, thẻ năm,
// mảnh giấy đập xuống, kéo cắt, con dấu, ghim bản đồ, giấy vụn bay.
import { createContext, useContext, useId, type ReactNode } from "react";
import { BODY, SHOULDER, back, clamp, rnd, seg, smooth, type Age, type Face, type Pose } from "./motion.ts";

// Hai vai chính giữ màu suốt phim: Phú là xanh in, phố phường trường lớp là xám in. Còn lại là màu in nhạt.
export const C = {
  paper: "#F1E8D2", map: "#EEE2C4", rim: "#FBF5E6", ink: "#2B2219",
  blue: "#6E93D6", blueL: "#9DB8E6", blueD: "#5279C2", navy: "#2E3B5C",
  grey: "#5D6672", greyL: "#8C949E", sea: "#A6CCD3", seaD: "#86B4BE", seaL: "#C6DFE2",
  red: "#C8463A", brass: "#D9B158", cap: "#F5E9C4", table: "#7B6A57",
  sand: "#D9C49A", sage: "#A9BC8F", sageD: "#8AA170", brick: "#B5654A", ochre: "#C9A04A",
  skin: "#F0C8A0", hair: "#2E211A", wood: "#A97E55", pink: "#EBA99C",
  orange: "#F69322", orangeL: "#FBD1A5", // cam của logo UTT (đo từ banner trên utt.edu.vn)
};

// "Da" của mỗi ô truyện: cùng một con rối, cùng khuôn mặt, nhưng vẽ theo chất liệu của style ô đó.
// paper: bìa cắt viền kem có bóng (mặc định). ink: mảng màu phẳng với nét viền. line: chỉ có nét (phấn trên bảng).
// Nét mặt theo quy tắc nhân vật trong STYLE.md của từng style (lemo-opuscar): ink là màu nét mặt, eye là kiểu mắt mở,
// cheek là má, nose là mũi một nét, shine là vệt bóng trên tóc.
export type Skin = {
  mode: "paper" | "ink" | "line"; line: string; w: number; bg?: string; map?: (c: string) => string;
  ink?: string; eye?: "dot" | "manga" | "slit" | "almond" | "block" | "toon"; cheek?: "blush" | "hatch" | "none"; nose?: boolean; shine?: string;
  flat?: boolean; // không phủ mảng bóng (style chỉ có mực và giấy, hoặc hình bị khảm ô)
};
// Giờ của ô truyện đang vẽ: con rối tự chớp mắt, thở và rung chỏm tóc theo nó, cảnh không phải lo.
export const Clock = createContext(0);
const SHADE = "#2A1640"; // mảng bóng mép cứng, phủ mờ lên màu phẳng
export const SkinCtx = createContext<Skin>({ mode: "paper", line: "#2B2219", w: 3 });

// ---- đường vẽ
export const rr = (x: number, y: number, w: number, h: number, r: number) => {
  r = Math.min(r, w / 2, h / 2);
  return `M${x + r},${y}h${w - 2 * r}a${r},${r} 0 0 1 ${r},${r}v${h - 2 * r}a${r},${r} 0 0 1 ${-r},${r}h${2 * r - w}a${r},${r} 0 0 1 ${-r},${-r}v${2 * r - h}a${r},${r} 0 0 1 ${r},${-r}Z`;
};
export const ell = (cx: number, cy: number, rx: number, ry = rx) => `M${cx - rx},${cy}a${rx},${ry} 0 1 0 ${2 * rx},0a${rx},${ry} 0 1 0 ${-2 * rx},0Z`;
export const poly = (pts: number[][], close = true) => "M" + pts.map((p) => p.map((v) => +v.toFixed(1)).join(",")).join("L") + (close ? "Z" : "");
export const star = (cx: number, cy: number, r: number, n = 5) =>
  poly(Array.from({ length: n * 2 }, (_, i) => {
    const a = (i * Math.PI) / n - Math.PI / 2, k = i % 2 ? r * 0.45 : r;
    return [cx + Math.cos(a) * k, cy + Math.sin(a) * k];
  }));

export const cloud = (x: number, y: number, w: number) => ell(x, y, w * 0.32, w * 0.2) + ell(x - w * 0.28, y + w * 0.06, w * 0.22, w * 0.15) + ell(x + w * 0.3, y + w * 0.05, w * 0.24, w * 0.16) + ell(x, y + w * 0.1, w * 0.5, w * 0.12);

// Một mảnh bìa: bóng nhỏ đè lên mảnh bên dưới, viền kem như mép giấy cắt, rồi tới màu.
// solid: ở da "line" thì tô đặc bằng màu nét (mảng tóc bằng phấn), thay vì để rỗng.
export function Part({ d, fill, edge = 6, sh = 3, solid, children }: { d: string; fill: string; edge?: number; sh?: number; solid?: boolean; children?: ReactNode }) {
  const s = useContext(SkinCtx);
  if (s.mode !== "paper") {
    const f = s.mode === "line" ? (solid ? s.line : s.bg ?? "none") : s.map ? s.map(fill) : fill;
    return <><path d={d} fill={f} stroke={s.line} strokeWidth={s.w} strokeLinejoin="round" strokeLinecap="round" />{children}</>;
  }
  return (
    <>
      {sh > 0 && <path d={d} fill={C.ink} opacity={0.22} stroke={C.ink} strokeOpacity={0.22} strokeWidth={edge} strokeLinejoin="round" transform={`translate(${sh},${sh})`} />}
      <path d={d} fill={C.rim} stroke={C.rim} strokeWidth={edge} strokeLinejoin="round" />
      <path d={d} fill={fill} />
      {children}
    </>
  );
}

// Tay chân ngoài da "paper": một ống mềm uốn cong liền từ gốc tới ngọn (không gãy khúc ở khuỷu), đầu tròn.
// Vẽ hai lớp nét chồng nhau: nét viền rộng hơn nằm dưới, nét màu nằm trên. Da "line" không có nền thì chỉ còn một nét.
function Tube({ d, fill, wd, solid }: { d: string; fill: string; wd: number; solid?: boolean }) {
  const s = useContext(SkinCtx), p = { d, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (s.mode === "line" && !s.bg && !solid) return <path {...p} stroke={s.line} strokeWidth={s.w} />;
  const f = s.mode === "line" ? (solid ? s.line : s.bg!) : s.map ? s.map(fill) : fill;
  return <><path {...p} stroke={s.line} strokeWidth={wd + s.w * 2} /><path {...p} stroke={f} strokeWidth={wd} /></>;
}

// ---- con rối
export type Look = {
  age: Age; shirt: string; pants: string; hair?: string; cut?: "bowl"; // cut: kiểu tóc; mặc định là mái lệch có chỏm (dấu nhận dạng của Phú)
  gown?: boolean; bag?: boolean; helmet?: boolean; badge?: boolean; medal?: boolean; glasses?: boolean;
  cap?: [number, number] | boolean; // mũ cử nhân, hoặc [nhấc lên bao cao, xoay bao độ] khi mũ bật khỏi đầu
};
function Rivet({ x, y }: { x: number; y: number }) {
  return useContext(SkinCtx).mode === "paper" ? <circle cx={x} cy={y} r={3.4} fill={C.brass} stroke={C.ink} strokeWidth={1.2} /> : null;
}
const PIN = (x: number, y: number) => <Rivet x={x} y={y} />;

// Mặt nhìn thẳng, lệch nhẹ về hướng đang quay (fx). Mắt cách nhau 0.72 bán kính đầu, nằm dưới tâm đầu một chút.
const EX = 0.36, EY = 0.1;
function Eyes({ face, r, fx, seed }: { face: Face; r: number; fx: number; seed: number }) {
  const sk = useContext(SkinCtx), ink = sk.ink ?? sk.line, hi = sk.bg ?? "#fff", now = useContext(Clock);
  const blink = (now + seed * 1.7) % 3.3 > 3.18 && face !== "wow"; // chớp mắt: mỗi nhân vật một nhịp riêng
  const y = r * EY, e = [fx - r * EX, fx + r * EX], s = { stroke: ink, strokeWidth: r * 0.07, fill: "none", strokeLinecap: "round" as const };
  // mắt mở: mỗi style một kiểu
  const open = (x: number) => {
    switch (sk.eye) {
      case "manga": return (
        <g key={x}>
          <ellipse cx={x} cy={y} rx={r * 0.15} ry={r * 0.2} fill="#fff" stroke={ink} strokeWidth={r * 0.04} />
          <path d={`M${x - r * 0.18},${y - r * 0.1} Q${x},${y - r * 0.32} ${x + r * 0.18},${y - r * 0.1}`} {...s} strokeWidth={r * 0.09} />
          <ellipse cx={x} cy={y + r * 0.03} rx={r * 0.1} ry={r * 0.15} fill={ink} />
          <circle cx={x + r * 0.04} cy={y - r * 0.05} r={r * 0.05} fill="#fff" /><circle cx={x - r * 0.04} cy={y + r * 0.1} r={r * 0.025} fill="#fff" />
        </g>
      );
      case "slit": return <g key={x}><path d={`M${x - r * 0.15},${y + r * 0.03} Q${x},${y - r * 0.1} ${x + r * 0.15},${y + r * 0.03}`} {...s} strokeWidth={r * 0.06} /><circle cx={x} cy={y + r * 0.02} r={r * 0.045} fill={ink} /></g>;
      case "almond": return <path key={x} d={`M${x - r * 0.16},${y} Q${x},${y - r * 0.2} ${x + r * 0.16},${y} Q${x},${y + r * 0.12} ${x - r * 0.16},${y}Z`} fill={ink} />;
      case "block": return <rect key={x} x={x - r * 0.1} y={y - r * 0.14} width={r * 0.2} height={r * 0.28} fill={ink} />;
      // mắt trắng to sát nhau, con ngươi tí xíu trôi theo hướng nhìn: kiểu phim hoạt hình hài viễn tưởng
      case "toon": return <g key={x}><ellipse cx={x} cy={y - r * 0.02} rx={r * 0.27} ry={r * 0.3} fill="#fff" stroke={ink} strokeWidth={r * 0.06} /><circle cx={x + r * 0.07 + Math.sin(now * 0.9 + seed) * r * 0.05} cy={y + r * 0.02} r={r * 0.055} fill={ink} /></g>;
      // mặc định: mắt hạt đậu to, bóng, hai đốm sáng
      default: return <g key={x}><ellipse cx={x} cy={y} rx={r * 0.115} ry={r * 0.155} fill={ink} /><circle cx={x + r * 0.04} cy={y - r * 0.06} r={r * 0.048} fill={hi} /><circle cx={x - r * 0.04} cy={y + r * 0.07} r={r * 0.022} fill={hi} opacity={0.8} /></g>;
    }
  };
  if (blink && face !== "sleep" && face !== "grin" && face !== "proud") return <>{e.map((x) => <path key={x} d={`M${x - r * 0.14},${y} q${r * 0.14},${r * 0.08} ${r * 0.28},0`} {...s} />)}</>;
  if (face === "sleep") return <>{e.map((x) => <path key={x} d={`M${x - r * 0.13},${y} q${r * 0.13},${r * 0.11} ${r * 0.26},0`} {...s} />)}</>;
  if (face === "grin" || face === "proud") return <>{e.map((x) => <path key={x} d={`M${x - r * 0.13},${y + r * 0.05} q${r * 0.13},${-r * 0.18} ${r * 0.26},0`} {...s} />)}</>;
  if (face === "wow") return <>{e.map((x) => <g key={x}><circle cx={x} cy={y} r={r * 0.17} fill="#fff" stroke={ink} strokeWidth={r * 0.05} /><circle cx={x + r * 0.03} cy={y} r={r * 0.07} fill={ink} /></g>)}</>;
  if (face === "huh") return <>{open(e[0])}<path d={`M${e[1] - r * 0.12},${y} h${r * 0.24}`} {...s} /><path d={`M${e[1] - r * 0.14},${y - r * 0.26} q${r * 0.14},${-r * 0.12} ${r * 0.28},0`} {...s} /></>;
  const brow = sk.eye === "toon" ? 0.44 : 0.3, tilt = face === "talk" ? -0.05 : 0;
  return (
    <>
      {e.map(open)}
      {/* lông mày mang cảm xúc: ngắn, cong, nhướng lên khi nói */}
      {face !== "sad" && sk.eye !== "block" && e.map((x, i) => <path key={i} d={`M${x - r * 0.12},${y - r * (brow - (i ? 0 : tilt))} q${r * 0.12},${-r * 0.07} ${r * 0.24},${r * (i ? tilt : 0)}`} {...s} strokeWidth={r * 0.055} />)}
      {face === "sad" && e.map((x, i) => <path key={i} d={`M${x - r * 0.14},${y - r * (i ? 0.34 : 0.22)} L${x + r * 0.14},${y - r * (i ? 0.22 : 0.34)}`} {...s} />)}
    </>
  );
}
function Mouth({ face, r, fx }: { face: Face; r: number; fx: number }) {
  const sk = useContext(SkinCtx), ink = sk.ink ?? sk.line;
  const y = r * 0.5, s = { stroke: ink, strokeWidth: r * 0.07, fill: "none", strokeLinecap: "round" as const };
  switch (face) {
    case "talk": return <><path d={`M${fx - r * 0.17},${y - r * 0.08} q${r * 0.17},${-r * 0.05} ${r * 0.34},0 q${-r * 0.02},${r * 0.24} ${-r * 0.17},${r * 0.24} q${-r * 0.15},0 ${-r * 0.17},${-r * 0.24}Z`} fill={ink} /><rect x={fx - r * 0.1} y={y - r * 0.08} width={r * 0.2} height={r * 0.05} rx={r * 0.02} fill="#fff" /><ellipse cx={fx} cy={y + r * 0.1} rx={r * 0.08} ry={r * 0.045} fill={C.red} /></>;
    case "wow": return <ellipse cx={fx} cy={y} rx={r * 0.09} ry={r * 0.13} fill={ink} />;
    case "sleep": return <circle cx={fx} cy={y} r={r * 0.05} fill={ink} />;
    case "sad": return <><path d={`M${fx - r * 0.14},${y + r * 0.06} q${r * 0.14},${-r * 0.14} ${r * 0.28},0`} {...s} /><path d={`M${fx - r * EX},${r * 0.28} q${-r * 0.07},${r * 0.13} 0,${r * 0.18} q${r * 0.07},${-r * 0.05} 0,${-r * 0.18}`} fill="#7FC6E0" /></>;
    case "grin": return <><path d={`M${fx - r * 0.24},${y - r * 0.07} q${r * 0.24},${r * 0.05} ${r * 0.48},0 q${-r * 0.02},${r * 0.26} ${-r * 0.24},${r * 0.26} q${-r * 0.22},0 ${-r * 0.24},${-r * 0.26}Z`} fill={ink} /><path d={`M${fx - r * 0.18},${y - r * 0.045} q${r * 0.18},${r * 0.04} ${r * 0.36},0 v${r * 0.06} h${-r * 0.36}Z`} fill="#fff" /><ellipse cx={fx} cy={y + r * 0.13} rx={r * 0.1} ry={r * 0.045} fill={C.red} /></>;
    case "huh": return <path d={`M${fx - r * 0.12},${y + r * 0.03} L${fx + r * 0.14},${y - r * 0.03}`} {...s} />;
    default: return <path d={`M${fx - r * 0.17},${y - r * 0.02} q${r * 0.17},${r * 0.17} ${r * 0.34},0`} {...s} />;
  }
}

export function Puppet({ p, look, shadow = true }: { p: Pose; look: Look; shadow?: boolean }) {
  const skin = useContext(SkinCtx), now = useContext(Clock), id = useId(), seed = p.x * 0.013 + p.s;
  if (skin.mode !== "paper") shadow = false;
  const shade = skin.mode === "ink" && !skin.flat, breath = Math.sin(now * 2.4 + seed * 5) * 0.012; // nhịp thở: phồng xẹp quanh 1%
  const b = BODY[look.age], hip = -b.leg, nk = -b.leg - b.th, sh = nk + 12, aw = b.lw * 0.82, hr = b.hr;
  const top = look.gown ? C.navy : look.shirt, mc = (c: string) => (skin.map ? skin.map(c) : c), ink = skin.ink ?? skin.line;
  const soft = skin.mode !== "paper", rad = Math.PI / 180;
  const arm = ([a, e]: [number, number], far: boolean) => soft ? (() => {
    // khuỷu tay là điểm điều khiển của đường cong: tay uốn mềm, bàn tay vẫn ở đúng chỗ của khớp cũ
    const hx = b.fa * Math.sin(e * rad), hy = b.ua + b.fa * Math.cos(e * rad), k = look.gown ? 0.86 : 0.5, wd = aw * 0.8;
    const cx = 0, cy = b.ua * k, ex = 2 * k * (1 - k) * 0 + k * k * hx, ey = 2 * k * (1 - k) * b.ua + k * k * hy;
    return (
      <g transform={`translate(${(far ? -1 : 1) * b.tw * SHOULDER},${sh}) rotate(${-a})`}>
        <Tube d={`M0,0Q0,${b.ua} ${hx.toFixed(1)},${hy.toFixed(1)}`} fill={C.skin} wd={wd * 0.84} />
        {/* bàn tay tròn có ngón cái */}
        <Part d={ell(hx + aw * 0.4, hy - aw * 0.22, aw * 0.27) + ell(hx, hy, aw * 0.6)} fill={C.skin} />
        <Tube d={`M0,0Q${cx},${cy.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`} fill={top} wd={wd} />
        {/* tay trước: vai liền vào thân áo, không còn một vòng viền như khớp ghép */}
        {!far && skin.mode === "ink" && <circle r={wd / 2 + skin.w * 0.9} fill={mc(top)} />}
      </g>
    );
  })() : (
    <g transform={`translate(${(far ? -1 : 1) * b.tw * SHOULDER},${sh}) rotate(${-a})`}>
      <Part d={rr(-aw / 2, -aw / 2, aw, b.ua + aw, aw / 2)} fill={top} />
      <g transform={`translate(0,${b.ua}) rotate(${-e})`}>
        <Part d={rr(-aw * 0.42, -aw * 0.4, aw * 0.84, b.fa + aw * 0.4, aw * 0.42)} fill={look.gown ? C.navy : C.skin} />
        <Part d={ell(0, b.fa, aw * 0.66)} fill={C.skin} sh={2} />
        {PIN(0, 0)}
      </g>
      {PIN(0, 0)}
    </g>
  );
  const leg = (l: number, far: boolean) => soft ? (
    <g transform={`translate(${(far ? -1 : 1) * b.tw * 0.2},${hip}) rotate(${-l})`}>
      {/* ống quần hơi cong ra ngoài, giày là một hạt đậu tròn */}
      <Tube d={`M0,0Q${(far ? -1 : 1) * b.lw * 0.12},${b.leg * 0.5} 0,${b.leg - b.lw * 0.3}`} fill={look.pants} wd={b.lw * 0.9} />
      <Part d={`M${-b.lw * 0.42},${b.leg} q0,${-b.lw * 0.62} ${b.lw * 0.55},${-b.lw * 0.6} q${b.lw * 0.86},${b.lw * 0.04} ${b.lw * 0.9},${b.lw * 0.42} q0,${b.lw * 0.2} ${-b.lw * 0.3},${b.lw * 0.2} h${-b.lw * 0.9} q${-b.lw * 0.25},0 ${-b.lw * 0.25},${-b.lw * 0.02}Z`} fill="#3A302C">
        {/* đế giày sáng màu */}
        {shade && <path d={`M${-b.lw * 0.36},${b.leg - b.lw * 0.02} h${b.lw * 1.36}`} stroke="#fff" strokeWidth={b.lw * 0.13} strokeLinecap="round" opacity={0.7} />}
      </Part>
    </g>
  ) : (
    <g transform={`translate(${(far ? -1 : 1) * b.tw * 0.2},${hip}) rotate(${-l})`}>
      <Part d={rr(-b.lw / 2, -b.lw * 0.4, b.lw, b.leg + b.lw * 0.15, b.lw * 0.35)} fill={look.pants} />
      <Part d={ell(b.lw * 0.3, b.leg - b.lw * 0.15, b.lw * 0.74, b.lw * 0.38)} fill="#3A302C" sh={2} />
      {PIN(0, 0)}
    </g>
  );
  // thân: vai tròn, eo thon nhẹ, gấu áo cong; không còn cạnh thẳng nào
  const T = (x: number, y: number) => `${+(b.tw * x).toFixed(1)},${+(nk + b.th * y).toFixed(1)}`, hy = (hip + 8 - nk) / b.th;
  const torso = `M${T(-0.4, hy)} C${T(-0.5, hy * 0.6)} ${T(-0.56, 0.3)} ${T(-0.5, 0.16)} C${T(-0.5, 0.02)} ${T(-0.36, 0)} ${T(-0.26, 0)} Q${T(0, -0.04)} ${T(0.26, 0)} C${T(0.36, 0)} ${T(0.5, 0.02)} ${T(0.5, 0.16)} C${T(0.56, 0.3)} ${T(0.5, hy * 0.6)} ${T(0.4, hy)} Q${T(0, hy + 0.1)} ${T(-0.4, hy)}Z`;
  const capLift = Array.isArray(look.cap) ? look.cap : [0, 0];
  const lift = p.lift, shOff = 10 + lift * 0.12;
  // đầu: mặt bầu má, hai tai ló sau mảng tóc; tóc là một mảng liền phủ từ thái dương này sang thái dương kia
  const fx = hr * 0.1, hairC = look.hair ?? C.hair, H = (x: number, y: number) => `${+(hr * x).toFixed(1)},${+(hr * y).toFixed(1)}`;
  const skull = `M${H(-1, -0.1)} C${H(-1, -0.75)} ${H(-0.62, -1)} ${H(0, -1)} C${H(0.62, -1)} ${H(1, -0.75)} ${H(1, -0.1)} C${H(1, 0.55)} ${H(0.55, 0.92)} ${H(0, 0.92)} C${H(-0.55, 0.92)} ${H(-1, 0.55)} ${H(-1, -0.1)}Z`;
  const dome = `M${H(-1.04, 0.1)} C${H(-1.12, -0.72)} ${H(-0.62, -1.12)} ${H(0, -1.12)} C${H(0.62, -1.12)} ${H(1.12, -0.72)} ${H(1.04, 0.1)} L${H(0.88, 0)}`;
  const hair = look.cut === "bowl"
    ? `${dome} L${H(0.84, -0.34)} Q${H(0, -0.56)} ${H(-0.84, -0.34)} L${H(-0.88, 0)}Z`
    : `${dome} Q${H(0.8, -0.42)} ${H(0.42, -0.56)} Q${H(-0.34, -0.58)} ${H(-0.74, -0.1)} L${H(-0.9, 0.02)}Z`
      + (look.cap || look.helmet ? "" : `M${H(0.02, -1.06)} Q${H(0.06, -1.46)} ${H(0.46, -1.4)} Q${H(0.24, -1.28)} ${H(0.3, -1.02)}Z`);
  const up = p.aR[0] > 115; // tay giơ cao thì luồn sau cái đầu to, bàn tay ló ra bên cạnh chứ không che mặt
  return (
    <g>
      {shadow && (
        <ellipse cx={p.x + shOff} cy={p.y + 4} rx={b.tw * 0.8 * p.s * (1 + lift / 400)} ry={b.tw * 0.16 * p.s} fill={C.ink} opacity={clamp(0.26 - lift / 900, 0.08, 0.26)} />
      )}
      <g transform={`translate(${p.x},${p.y - lift}) scale(${p.dir * p.s * (1 + (p.sq + breath) * 0.07)},${p.s * (1 - (p.sq + breath) * 0.1)}) rotate(${p.r} 0 ${hip})`}>
        {look.bag && <Part d={rr(-b.tw / 2 - 16, nk + 10, 26, b.th * 0.68, 12)} fill={C.brick} />}
        {arm(p.aL, true)}
        {leg(p.lL, true)}
        {soft && <Tube d={`M0,${nk - 8}V${nk + 6}`} fill={C.skin} wd={b.tw * 0.26} />}
        <Part d={torso} fill={top} />
        {shade && (
          <g>
            <clipPath id={`${id}t`}><path d={torso} /></clipPath>
            {/* mảng bóng mép cứng: nửa thân khuất sáng và bóng của cái đầu to đổ xuống vai */}
            <g clipPath={`url(#${id}t)`} fill={SHADE} opacity={0.15}>
              <path d={`M${b.tw * 0.14},${nk - 10} H${b.tw} V${hip + 30} H${b.tw * 0.3} Q${b.tw * 0.02},${nk + b.th * 0.5} ${b.tw * 0.14},${nk - 10}Z`} />
              <ellipse cx={0} cy={nk + 3} rx={b.tw * 0.4} ry={b.th * 0.13} />
            </g>
            {/* cổ áo */}
            {!look.gown && <path d={`M${-b.tw * 0.2},${nk + 1} L0,${nk + b.th * 0.2} L${b.tw * 0.2},${nk + 1} Q0,${nk + b.th * 0.07} ${-b.tw * 0.2},${nk + 1}Z`} fill={mc("#FFFFFF")} stroke={skin.line} strokeWidth={skin.w * 0.8} strokeLinejoin="round" />}
          </g>
        )}
        {leg(p.lR, false)}
        {look.gown && (
          <Part d={`M${-b.tw * 0.44},${nk + 8} Q0,${nk - 2} ${b.tw * 0.44},${nk + 8} C${b.tw * 0.58},${nk + b.th * 0.5} ${b.tw * 0.66},${hip} ${b.tw * 0.78},${hip + b.leg * 0.7} Q0,${hip + b.leg * 0.86} ${-b.tw * 0.78},${hip + b.leg * 0.7} C${-b.tw * 0.66},${hip} ${-b.tw * 0.58},${nk + b.th * 0.5} ${-b.tw * 0.44},${nk + 8}Z`} fill={C.navy}>
            {/* khăn choàng chữ V */}
            <path d={poly([[-b.tw * 0.34, nk + 6], [-b.tw * 0.14, nk + 6], [0, nk + b.th * 0.5], [b.tw * 0.14, nk + 6], [b.tw * 0.34, nk + 6], [0, nk + b.th * 0.82]])} fill={mc(C.brass)} />
          </Part>
        )}
        {look.badge && <g transform={`translate(${-b.tw * 0.05},${nk + 22}) rotate(-6)`}><Part d={rr(0, 0, b.tw * 0.62, 18, 3)} fill={C.cap} sh={2} /><text className="place" x={b.tw * 0.31} y={13} textAnchor="middle" fontSize={10} fontWeight={800} fill={C.red}>LỚP TRƯỞNG</text></g>}
        {look.medal && <g><path d={`M${-b.tw * 0.3},${nk + 2} L${b.tw * 0.12},${nk + 40} L${b.tw * 0.4},${nk + 2}`} fill="none" stroke={C.blue} strokeWidth={6} /><Part d={ell(b.tw * 0.12, nk + 48, 13)} fill={C.brass} sh={2} /><text className="num" x={b.tw * 0.12} y={nk + 55} textAnchor="middle" fontSize={18} fontWeight={700} fill={C.ink}>2</text></g>}
        {up && arm(p.aR, false)}
        <g transform={`translate(0,${nk}) rotate(${p.hr}) scale(${1 + p.pop * 0.09}) translate(0,${-hr * 0.82})`}>
          <Part d={ell(-hr * 0.98, hr * 0.14, hr * 0.15, hr * 0.19) + ell(hr * 0.98, hr * 0.14, hr * 0.15, hr * 0.19)} fill={C.skin} sh={0} />
          <Part d={skull} fill={C.skin} />
          {shade && (
            <g>
              <clipPath id={`${id}h`}><path d={skull} /></clipPath>
              {/* bóng của mái tóc trên trán và má khuất sáng */}
              <g clipPath={`url(#${id}h)`} fill={SHADE} opacity={0.13}>
                {look.age !== "baby" && <path d={hair} transform={`translate(0,${hr * 0.1})`} />}
                <path d={`M${H(0.62, -1)} H${H(1.2, -1)} V${H(0, 1).split(",")[1]} H${H(0.1, 1)} Q${H(0.95, 0.5)} ${H(0.62, -1)}Z`} />
              </g>
            </g>
          )}
          {look.age === "baby" ? (
            <path d={`M${H(-0.08, -0.96)} q${H(0.25, -0.38)} ${H(0.32, -0.06)} q${H(-0.16, -0.06)} ${H(-0.1, 0.1)}`} fill="none" stroke={skin.mode === "line" ? skin.line : mc(hairC)} strokeWidth={hr * 0.09} strokeLinecap="round" />
          ) : (
            <Part d={hair} fill={hairC} sh={2} solid>
              {(skin.shine || shade) && <path d={`M${H(-0.62, -0.7)} Q${H(-0.2, -0.98)} ${H(0.3, -0.9)}`} fill="none" stroke={skin.shine ?? "#fff"} strokeWidth={hr * 0.08} strokeLinecap="round" opacity={skin.shine ? 1 : 0.3} />}
            </Part>
          )}
          {skin.cheek === "hatch"
            ? [-1, 1].map((k) => <path key={k} d={[-0.07, 0, 0.07].map((o) => `M${H(fx / hr + k * 0.6 + o + 0.03, 0.32)} l${H(-0.06, 0.12)}`).join("")} stroke={ink} strokeWidth={hr * 0.03} strokeLinecap="round" />)
            : skin.mode !== "line" && skin.cheek !== "none" && [-1, 1].map((k) => <circle key={k} cx={fx + k * hr * 0.62} cy={hr * 0.38} r={hr * 0.12} fill={mc(C.pink)} />)}
          <Eyes face={p.face} r={hr} fx={fx} seed={seed} />
          <Mouth face={p.face} r={hr} fx={fx} />
          {skin.nose && <path d={`M${H(fx / hr, 0.2)} l${H(-0.06, 0.14)} h${hr * 0.09}`} fill="none" stroke={ink} strokeWidth={hr * 0.05} strokeLinecap="round" strokeLinejoin="round" />}
          {look.glasses && <g fill="none" stroke={ink} strokeWidth={hr * 0.07}><circle cx={fx - hr * EX} cy={hr * EY} r={hr * 0.25} /><circle cx={fx + hr * EX} cy={hr * EY} r={hr * 0.25} /><path d={`M${fx - hr * 0.11},${hr * EY}h${hr * 0.22}M${fx - hr * 0.61},${hr * EY}L${-hr * 0.96},${hr * 0.04}M${fx + hr * 0.61},${hr * EY}L${hr * 0.96},${hr * 0.04}`} /></g>}
          {look.helmet && <Part d={`M${-hr * 1.14},${-hr * 0.2} A${hr * 1.14},${hr * 1.04} 0 0 1 ${hr * 1.14},${-hr * 0.2} Z`} fill="#7A8450"><path d={`M${-hr * 1.24},${-hr * 0.2} H${hr * 1.3}`} stroke="#5E6740" strokeWidth={7} strokeLinecap="round" /></Part>}
          {look.cap && (
            <g transform={`translate(0,${-capLift[0]}) rotate(${capLift[1]} 0 ${-hr * 0.9})`}>
              <Part d={`M${-hr * 0.72},${-hr * 0.6} Q0,${-hr * 0.4} ${hr * 0.72},${-hr * 0.6} L${hr * 0.66},${-hr * 1.0} L${-hr * 0.66},${-hr * 1.0} Z`} fill={C.navy} sh={2} />
              <Part d={poly([[-hr * 1.15, -hr * 1.0], [-hr * 0.1, -hr * 1.26], [hr * 1.15, -hr * 1.04], [hr * 0.1, -hr * 0.82]])} fill={C.navy} sh={2} />
              <path d={`M0,${-hr * 1.04} L${hr * 0.95},${-hr * 0.97} L${hr * 0.98},${-hr * 0.5}`} fill="none" stroke={mc(C.brass)} strokeWidth={3.5} />
              <rect x={hr * 0.9} y={-hr * 0.55} width={9} height={16} fill={mc(C.brass)} />
            </g>
          )}
        </g>
        {PIN(0, nk)}
        {!up && arm(p.aR, false)}
        {PIN(0, hip)}
      </g>
    </g>
  );
}

// ---- chữ
// Bong bóng thoại: chỉ lời nhân vật, ngắn, một dòng; đuôi mọc từ mép bong bóng, dừng ở mép đầu (to[2] là bán kính đầu) để khỏi che mặt.
export function Bubble({ t, at, end, x, y, to, text, shout, size = 34 }: {
  t: number; at: number; end: number; x: number; y: number; to: [number, number, number?]; text: string; shout?: boolean; size?: number;
}) {
  if (t < at || t >= end) return null;
  const k = back(seg(t, at, at + 0.22)), w = text.length * size * (shout ? 0.6 : 0.5) + size * 1.5, h = size * 1.75;
  const gap = to[2] ? Math.min(0.7, (to[2] * 1.15) / (Math.hypot(x - to[0], y - to[1]) || 1)) : 0.14;
  const tip: [number, number] = [to[0] + (x - to[0]) * gap, to[1] + (y - to[1]) * gap];
  const base = Math.min(w / 4, 22), bx = clamp(tip[0], x - w / 3, x + w / 3);
  const tail = poly([[bx - base, y], [tip[0], tip[1]], [bx + base, y]]);
  const body = shout
    ? poly(Array.from({ length: 22 }, (_, i) => {
        const a = (i / 22) * Math.PI * 2, m = i % 2 ? 1.18 : 1;
        return [x + Math.cos(a) * (w / 2) * 1.06 * m, y + Math.sin(a) * (h / 2) * 1.3 * m];
      }))
    : rr(x - w / 2, y - h / 2, w, h, h / 2);
  const both = body + tail;
  return (
    <g transform={`translate(${tip[0]},${tip[1]}) scale(${k}) translate(${-tip[0]},${-tip[1]})`}>
      <path d={both} fill={C.ink} opacity={0.22} transform="translate(5,6)" />
      <path d={both} fill="none" stroke={C.rim} strokeWidth={14} strokeLinejoin="round" />
      <path d={both} fill="none" stroke={C.ink} strokeWidth={6} strokeLinejoin="round" />
      <path d={tail} fill="#FFFDF6" /><path d={body} fill="#FFFDF6" />
      <text className={shout ? "shout" : "talk"} x={x} y={y + size * 0.36} textAnchor="middle" fontSize={size} fill={C.ink}>{text}</text>
    </g>
  );
}

// Biểu tượng UTT, vẽ lại theo logo trên utt.edu.vn: hai nhịp cầu vồng lên đỡ chữ U. Hộp 100×47.
export function UttLogo({ x, y, w, fill = C.orange }: { x: number; y: number; w: number; fill?: string }) {
  return (
    <g transform={`translate(${x},${y}) scale(${w / 100})`} fill={fill}>
      <path d="M21,0H33V10L50,14L67,10V0H79V13L50,19.5L21,13Z" />
      <path d="M0,32Q30,17 50,24Q70,17 100,32V46Q88,37 79,34V47H67V30Q58,28 50,30Q42,28 33,30V47H21V34Q12,37 0,46Z" />
    </g>
  );
}
export function Label({ x, y, text, size = 26, rot = 0, weight = 500 }: { x: number; y: number; text: string; size?: number; rot?: number; weight?: number }) {
  return <text className="place" x={x} y={y} fontSize={size} fontWeight={weight} letterSpacing={size * 0.18} textAnchor="middle" fill={C.ink} transform={rot ? `rotate(${rot} ${x} ${y})` : undefined}>{text}</text>;
}

// ---- hành động bằng giấy
// Mảnh giấy được cầm trên không (bóng to, mềm, lệch xa) rồi đập xuống (bóng chỉ còn mép giấy).
export function Patch({ t, at, d, c, fill, label, size = 30, from = [-60, -110], k = 1, dashed = true, children }: {
  t: number; at: number; d: string; c: [number, number]; fill: string; label?: string; size?: number;
  from?: [number, number]; k?: number; dashed?: boolean; children?: ReactNode;
}) {
  if (t < at - 0.7) return null;
  const e = smooth(seg(t, at - 0.7, at)), air = 1 - e, down = t >= at, [cx, cy] = c;
  const sh = down ? 4 * k : (30 + 18 * air) * k;
  return (
    <g>
      <path d={d} fill={C.ink} opacity={down ? 0.25 : 0.2} transform={`translate(${sh},${sh * 1.1})`} filter={down ? undefined : "url(#soft)"} />
      <g transform={`translate(${from[0] * air * k},${from[1] * air * k}) rotate(${-8 * air} ${cx} ${cy})`}>
        <path d={d} fill={C.rim} stroke={C.rim} strokeWidth={8 * k} strokeLinejoin="round" />
        <path d={d} fill={fill} />
        {dashed && <path d={d} fill="none" stroke={C.ink} strokeWidth={2 * k} strokeDasharray={`${9 * k} ${7 * k}`} transform={`translate(${cx},${cy}) scale(0.9) translate(${-cx},${-cy})`} />}
        {children}
        {label && <Label x={cx} y={cy + size * 0.35} text={label} size={size} weight={800} />}
      </g>
    </g>
  );
}

// Lúc đập: giấy vụn bay tứ tung, vạch mực toé ra.
export function Impact({ t, at, x, y, n = 10, r = 60, k = 1 }: { t: number; at: number; x: number; y: number; n?: number; r?: number; k?: number }) {
  const u = t - at;
  if (u < 0 || u > 0.8) return null;
  const cols = [C.paper, C.cap, C.blueL, C.sand];
  return (
    <g>
      {u < 0.25 && Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2 + 0.2, r0 = r * (0.9 + u * 2), r1 = r0 + (40 + 90 * u) * k;
        return <path key={i} d={`M${x + Math.cos(a) * r0},${y + Math.sin(a) * r0}L${x + Math.cos(a) * r1},${y + Math.sin(a) * r1}`} stroke={C.ink} strokeWidth={5 * k} strokeLinecap="round" />;
      })}
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 + rnd(i) * 0.6, sp = (220 + 260 * rnd(i + 9)) * k, s = (9 + 9 * rnd(i + 4)) * k;
        const px = x + Math.cos(a) * (r * 0.6 + sp * u), py = y + Math.sin(a) * (r * 0.6 + sp * u) + 700 * k * u * u;
        return <path key={i} d={poly([[0, -s], [s, s * 0.7], [-s * 0.8, s * 0.5]])} fill={cols[i % 4]} stroke={C.ink} strokeWidth={1.5} transform={`translate(${px},${py}) rotate(${u * 720 * (rnd(i + 2) - 0.5)})`} />;
      })}
    </g>
  );
}

export function Scissors({ x, y, ang, open }: { x: number; y: number; ang: number; open: number }) {
  const half = (s: number) => (
    <g transform={`rotate(${s * open})`}>
      <path d={`M-4,${-5 * s} L82,${-1 * s} L-4,${6 * s} Z`} fill="#C9CDD3" stroke={C.ink} strokeWidth={1.6} />
      <path d={`M0,0 L-26,${-8 * s}`} stroke={C.red} strokeWidth={9} strokeLinecap="round" />
      <ellipse cx={-42} cy={-12 * s} rx={17} ry={11} fill="none" stroke={C.red} strokeWidth={7} />
    </g>
  );
  return (
    <g transform={`translate(${x},${y}) rotate(${ang})`}>
      <g opacity={0.25} transform="translate(14,18)">{half(1)}{half(-1)}</g>
      {half(1)}
      {half(-1)}
      <circle r={5} fill={C.brass} stroke={C.ink} strokeWidth={1.4} />
    </g>
  );
}

export function Mark({ x, y, w, h, text, rot = -9, k = 1 }: { x: number; y: number; w: number; h: number; text: string; rot?: number; k?: number }) {
  return (
    <g transform={`rotate(${rot} ${x} ${y})`}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={6 * k} fill="none" stroke={C.red} strokeWidth={6 * k} />
      <rect x={x - w / 2 + 8 * k} y={y - h / 2 + 8 * k} width={w - 16 * k} height={h - 16 * k} rx={3 * k} fill="none" stroke={C.red} strokeWidth={2 * k} />
      <text className="place" x={x} y={y + h * 0.17} textAnchor="middle" fontSize={h * 0.46} fontWeight={800} letterSpacing={h * 0.04} fill={C.red}>{text}</text>
    </g>
  );
}

// Con dấu: hạ xuống, khựng lại run run, nện xuống, nhấc đi; để lại vết mực đỏ.
export function Stamp({ t, at, x, y, w, h, text, rot = -9, mark = true, k = 1 }: {
  t: number; at: number; x: number; y: number; w: number; h: number; text: string; rot?: number; mark?: boolean; k?: number;
}) {
  const u = t - at;
  let by: number | null = null;
  if (u >= -0.6 && u < -0.08) by = y - (90 + 260 * (1 - smooth(seg(u, -0.6, -0.35)))) * k + (u > -0.35 ? Math.sin(t * 90) * 3 * k : 0);
  else if (u >= -0.08 && u < 0) by = y - 90 * k * (1 - seg(u, -0.08, 0));
  else if (u >= 0 && u < 0.6) by = y - 420 * k * smooth(seg(u, 0.18, 0.6));
  const bw = Math.min(w * 0.8, 170 * k);
  return (
    <g>
      {mark && u >= 0 && <Mark x={x} y={y} w={w} h={h} text={text} rot={rot} k={k} />}
      {by !== null && (
        <g>
          <ellipse cx={x + 30 * k} cy={y + 20 * k} rx={bw * 0.6} ry={14 * k} fill={C.ink} opacity={0.2} filter="url(#soft)" />
          <g transform={`translate(${x},${by})`}>
            <Part d={rr(-bw / 2, -26 * k, bw, 26 * k, 4)} fill="#3A302C" />
            <Part d={rr(-bw / 2 + 8 * k, -62 * k, bw - 16 * k, 38 * k, 6)} fill={C.wood} />
            <Part d={rr(-12 * k, -120 * k, 24 * k, 60 * k, 8)} fill={C.wood} />
            <Part d={ell(0, -132 * k, 30 * k, 22 * k)} fill={C.brick} />
          </g>
        </g>
      )}
    </g>
  );
}

// Ghim bản đồ rơi xuống cắm vào giấy, rồi dán mẩu nhãn bên cạnh.
export function Pin({ t, at, x, y, label }: { t: number; at: number; x: number; y: number; label?: string }) {
  if (t < at - 0.45) return null;
  const air = 1 - smooth(seg(t, at - 0.45, at)), hy = y - 64 - air * 260, sh = 6 + air * 40;
  const lk = back(seg(t, at + 0.25, at + 0.5));
  return (
    <g>
      <ellipse cx={x + sh} cy={y + sh * 0.4} rx={10 + air * 8} ry={5 + air * 3} fill={C.ink} opacity={0.25} filter={air > 0 ? "url(#soft)" : undefined} />
      <path d={`M${x},${y} L${x},${hy}`} stroke={C.ink} strokeWidth={3} />
      <Part d={ell(x, hy, 17)} fill={C.brass}><circle cx={x - 5} cy={hy - 5} r={5} fill={C.rim} /></Part>
      {label && lk > 0 && (
        <g transform={`translate(${x + 26},${y - 40}) rotate(-3) scale(${lk})`}>
          <Part d={rr(0, -22, label.length * 12.5 + 28, 40, 3)} fill={C.cap} />
          <text className="print" x={14} y={6} fontSize={24} fontStyle="italic" fill={C.ink}>{label}</text>
        </g>
      )}
    </g>
  );
}

// Giấy vụn màu rơi lả tả (ăn mừng).
export function Confetti({ t, at, w, n = 36, k = 1, cols = [C.blue, C.blueL, C.brass, C.sage, C.pink, C.sand, C.brick] }: { t: number; at: number; w: number; n?: number; k?: number; cols?: string[] }) {
  if (t < at) return null;
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const u = t - at - rnd(i) * 1.5, y = -30 * k + ((u * (160 + 90 * rnd(i + 3)) * k) % (900 * k)), x = rnd(i + 7) * w + Math.sin(u * 2 + i) * 30 * k;
        if (u < 0) return null;
        return <rect key={i} x={-8 * k} y={-5 * k} width={16 * k} height={10 * k} fill={cols[i % cols.length]} stroke={C.ink} strokeWidth={1} transform={`translate(${x},${y}) rotate(${u * 200 + i * 40})`} />;
      })}
    </g>
  );
}
