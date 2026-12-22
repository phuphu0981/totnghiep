// 08 · Manga Panels — lớp 12A2 kể bằng một trang manga đen trắng biết cử động.
// Style "Manga Panels" trong Lemo-Opuscar của Lemomo (LemoLab): chỉ có mực và giấy, mọi sắc xám là chấm tông hoặc nét gạch;
// ô truyện là nhát cắt, mỗi phách một ô lên mực theo chiều đọc (tiếng Việt: trái sang phải); chữ tượng thanh đập xuống từng chữ.
// Một màu điểm duy nhất, cam UTT, chỉ nằm trên áo Phú. Trường, bàn học, xe khách là khối 3D dựng bằng sculta, in lại bằng mực và tông.
import type { ReactNode } from "react";
import { POSE, clamp, lerp, rnd, seg, type Pose } from "../motion.ts";
import { C, Puppet, SkinCtx, poly, type Look, type Skin } from "../paper.tsx";
import { lens, plane, type Cam, type V3 } from "../solid.ts";
import { BUD, PANTS, PHU } from "./cast.ts";
import type { Scene } from "./index.tsx";
import { Solids, type Item } from "./solids.tsx";

const PAPER = "#F3F0E8", INK = "#121212", ACC = C.orange, TONE = "url(#mg-tone)", LIGHT = "url(#mg-tone2)";
const B = 0.375; // một phách ở 160 nhịp một phút
export const ASK = 12 * B, BOOM = 14 * B, TRIP = 18 * B, STAMP = 23 * B;
const slam = (u: number) => (u <= 0 ? 0 : u < 0.6 ? lerp(1.8, 0.92, u / 0.6) : u < 1 ? lerp(0.92, 1, (u - 0.6) / 0.4) : 1); // 1,8× đập xuống, lún quá một chút rồi về 1
const ease = (u: number) => 1 - (1 - clamp(u)) ** 3;
const lum = (c: string) => 0.3 * parseInt(c.slice(1, 3), 16) + 0.59 * parseInt(c.slice(3, 5), 16) + 0.11 * parseInt(c.slice(5, 7), 16);
// in lại con rối bằng mực: tóc và mảng tối thành đen đặc, màu trung gian thành chấm tông, còn lại là giấy; riêng áo cam giữ màu
const MG: Skin = { mode: "ink", line: INK, w: 3.4, eye: "manga", cheek: "hatch", flat: true, map: (c) => (c === C.orange || c === C.orangeL ? ACC : !c.startsWith("#") ? c : lum(c) < 70 ? INK : lum(c) < 150 ? TONE : PAPER) };
const paint = (c: string): [string, string, string] => (c === "k" ? [INK, INK, INK] : c === "g" ? [LIGHT, TONE, INK] : [PAPER, PAPER, TONE]);
const GIRL: Look = { age: "teen", shirt: "#FFFFFF", pants: "#2E3B5C", hair: "#2E211A", cut: "bowl" }, PAL: Look = { ...BUD, age: "teen" }, ME: Look = { ...PHU.teen, bag: false };

// Một ô truyện: trước giờ lên mực là ô trống viền đứt; tới phách thì mực quét qua trong 0,1 giây, hình trong ô lao vào từ phía đọc rồi lắng lại.
function Panel({ id, pts, t, at, children, bg = PAPER }: { id: string; pts: number[][]; t: number; at: number; children: ReactNode; bg?: string }) {
  const d = poly(pts), xs = pts.map((p) => p[0]), x0 = Math.min(...xs), w = Math.max(...xs) - x0;
  if (t < at) return <path d={d} fill="none" stroke={INK} strokeWidth={3} strokeDasharray="10 12" opacity={0.45} />;
  return (
    <g>
      <clipPath id={`mg-${id}`}><path d={d} /></clipPath>
      <clipPath id={`mg-${id}w`}><rect x={x0 - 8} y={-10} width={(w + 16) * seg(t, at, at + 0.1)} height={740} /></clipPath>
      <g clipPath={`url(#mg-${id}w)`}>
        <g clipPath={`url(#mg-${id})`}><path d={d} fill={bg} /><g transform={`translate(${-80 * (1 - ease((t - at) / 0.22))},0)`}>{children}</g></g>
        <path d={d} fill="none" stroke={INK} strokeWidth={7} strokeLinejoin="miter" />
      </g>
    </g>
  );
}
// Chữ tượng thanh, chữ hét: từng chữ đập xuống lệch nhau, xoay ngẫu nhiên, ba lớp (viền mực, viền giấy, ruột), sôi 12 lần một giây
function Sfx({ t, at, x, y, text, size, rot = 0, fill = INK, gap = 0.6, boil = true }: { t: number; at: number; x: number; y: number; text: string; size: number; rot?: number; fill?: string; gap?: number; boil?: boolean }) {
  if (t < at) return null;
  const f = boil ? Math.floor(t * 12) : 0, n = text.length;
  return (
    <g transform={`translate(${x},${y}) rotate(${rot})`} className="sfx" textAnchor="middle" fontSize={size} strokeLinejoin="round">
      {[...text].map((ch, i) => {
        const k = slam((t - at - i * Math.min(0.05, 0.5 / n)) / 0.16);
        if (k <= 0 || ch === " ") return null;
        const tf = `translate(${(i - (n - 1) / 2) * size * gap + (rnd(i * 7 + f) - 0.5) * 3},${(rnd(i * 3 + 1) - 0.5) * size * 0.12 + (rnd(i * 5 + f + 2) - 0.5) * 3}) rotate(${(rnd(i * 11 + 3) - 0.5) * 18}) scale(${k})`;
        return <g key={i} transform={tf}><text stroke={INK} strokeWidth={size * 0.34} fill="none">{ch}</text><text stroke={PAPER} strokeWidth={size * 0.25} fill="none">{ch}</text><text fill={fill}>{ch}</text></g>;
      })}
    </g>
  );
}
// Ô dẫn chuyện: hộp giấy viền mực, bóng mực đặc lệch ra, chữ lên mực lần lượt
function Box({ t, at, x, y, text, size = 26, rot = 0 }: { t: number; at: number; x: number; y: number; text: string; size?: number; rot?: number }) {
  if (t < at) return null;
  const w = text.length * size * 0.54 + 30, h = size * 1.7, k = slam((t - at) / 0.14);
  return (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${Math.min(k, 1.15)})`}>
      <rect x={7} y={7} width={w} height={h} fill={INK} /><rect width={w} height={h} fill={PAPER} stroke={INK} strokeWidth={5} />
      <text className="print" x={15} y={h * 0.68} fontSize={size} fontWeight={900} fill={INK}>{text.slice(0, Math.ceil((t - at) * 46))}</text>
    </g>
  );
}
function Balloon({ t, at, end = 99, x, y, text, tail, size = 28 }: { t: number; at: number; end?: number; x: number; y: number; text: string; tail: [number, number]; size?: number }) {
  if (t < at || t >= end) return null;
  const rx = text.length * size * 0.31 + 34, ry = size * 1.35, k = Math.min(slam((t - at) / 0.14), 1.12), a = Math.atan2(tail[1] - y, tail[0] - x), n = [Math.cos(a + Math.PI / 2) * 16, Math.sin(a + Math.PI / 2) * 16];
  const tip = poly([[x + Math.cos(a) * rx * 0.7 + n[0], y + Math.sin(a) * ry * 0.7 + n[1]], tail, [x + Math.cos(a) * rx * 0.7 - n[0], y + Math.sin(a) * ry * 0.7 - n[1]]]);
  return (
    <g transform={`translate(${x},${y}) scale(${k}) translate(${-x},${-y})`}>
      <path d={tip} fill={PAPER} stroke={INK} strokeWidth={4} strokeLinejoin="round" /><ellipse cx={x} cy={y} rx={rx} ry={ry} fill={PAPER} stroke={INK} strokeWidth={4} /><path d={tip} fill={PAPER} />
      <text className="print" x={x} y={y + size * 0.34} textAnchor="middle" fontSize={size} fontWeight={900} fill={INK}>{text}</text>
    </g>
  );
}
// Nét tập trung: các nêm mực chĩa vào tâm, vẽ lại 12 lần một giây với hạt giống mới (dừng sôi là thời gian đứng lại)
const focus = (cx: number, cy: number, r0: number, f: number, n = 44, col = INK) => (
  <path fill={col} d={Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + rnd(i + f * 3) * 0.12, r = r0 * (0.8 + rnd(i * 3 + f) * 0.7), w = 0.008 + rnd(i * 5 + f) * 0.03; return poly([[cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.62], [cx + Math.cos(a - w) * 1500, cy + Math.sin(a - w) * 1500], [cx + Math.cos(a + w) * 1500, cy + Math.sin(a + w) * 1500]]); }).join("")} />
);
const speed = (x: number, y: number, w: number, h: number, f: number, n = 26) => (
  <path stroke={INK} strokeLinecap="round" fill="none" d={Array.from({ length: n }, (_, i) => { const yy = y + rnd(i * 3 + f) * h, l = w * (0.2 + rnd(i + f * 5) * 0.6), xx = x + rnd(i * 7 + f * 2) * (w - l); return `M${xx.toFixed(0)},${yy.toFixed(0)}h${l.toFixed(0)}`; }).join("")} strokeWidth={2.4} />
);
const spark = (x: number, y: number, r: number) => <path d={`M${x},${y - r}Q${x},${y} ${x + r},${y}Q${x},${y} ${x},${y + r}Q${x},${y} ${x - r},${y}Q${x},${y} ${x},${y - r}Z`} fill={PAPER} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />;

export const Manga: Scene = ({ t }) => {
  const f = Math.floor(t * 12), hush = t >= 10 * B && t < BOOM, spread = t >= BOOM && t < TRIP, trip = t >= TRIP;
  const flash = (t >= BOOM && t < BOOM + 2 / 24) || (t >= TRIP && t < TRIP + 2 / 24);

  // ---- ô 1: cổng trường nhìn từ dưới lên, máy quay 3D đẩy chậm
  const u1 = seg(t, B, BOOM), cam1: Cam = { az: lerp(-121, -104, ease(u1)), el: 5, zoom: lerp(27, 31, u1), cx: 420, cy: 236, at: [0, 0, 2.6], d: 30 };
  const school: Item[] = [
    { m: "m_truong", c: "w" }, { m: "m_mai", c: "g" }, { m: "m_sanh", c: "w", bias: 0.5 }, { m: "m_bien", c: "w", sh: false, bias: 0.6 },
    ...Array.from({ length: 24 }, (_, i): Item => ({ m: "p_o", c: "k", T: { s: [0.78, 1, 1.25], p: [-5.6 + 1.6 * (i % 8), -1.22, 1.2 + 1.9 * Math.floor(i / 8)] }, sh: false, on: "m_truong" })),
    ...[[-9.6, -3.5, 1.5], [9.4, -4.6, 1.8], [-11.5, -1, 1.9]].flatMap(([x, y, s], i): Item[] => [{ m: "p_than", c: "k", T: { s, p: [x, y, 0] } }, { m: "p_cau", c: "k", T: { s: [1.5 * s, 1.5 * s, 1.3 * s], p: [x, y, 2.6 * s], ry: Math.sin(t * 1.4 + i) * 2, o: [x, y, 0] } }]),
  ];
  // ---- ô 3: lớp học, ba bàn 3D; bạn bè đứng theo đúng chỗ chiếu của dãy bàn
  const cam3: Cam = { az: -84 + Math.sin(t * 0.7) * 1.5, el: 13, zoom: 92, cx: 312, cy: 604, at: [0, 0, 0.8], d: 9 }, L3 = lens(cam3);
  const seat = (x: number, s: number, over: Partial<Pose>): Pose => { const [sx, sy] = L3(x, 0.55, 0); return { ...POSE, x: sx, y: sy, s, ...over }; };
  const board = [[-2.6, 2.4, 1.0], [2.6, 2.4, 1.0], [2.6, 2.4, 2.5], [-2.6, 2.4, 2.5]].map((p) => L3(...(p as V3)).slice(0, 2));
  const asks = t >= 7 * B + 0.3 && t < 10 * B;
  // ---- trang 2, ô trên: xe khách 3D lao qua, bánh quay, núi lùi dần
  const ub = seg(t, TRIP, 10.2), bx = lerp(-7.5, 1.2, 1 - (1 - ub) ** 2), bob = Math.abs(Math.sin(t * 13)) * 0.06;
  const camB: Cam = { az: -64, el: 8, zoom: 66, cx: 600, cy: 214, at: [bx * 0.6, 0, 1.3], d: 17 }, car: V3 = [bx, 0, bob];
  const bus: Item[] = [
    { m: "m_xe", c: "w", T: { p: car } },
    ...[0, 1, 2, 3, 4].map((i): Item => ({ m: "p_o", c: "k", T: { s: [0.64, 1, 0.9], p: [bx - 2.3 + 1.1 * i, -0.88, 2.0 + bob] }, sh: false, on: "m_xe" })),
    { m: "p_o", c: "k", T: { s: [1.3, 1, 1], p: [bx + 2.98, 0, 1.95 + bob], rz: 90, o: [bx + 2.98, 0, 0] }, sh: false, on: "m_xe" },
    ...[-1.9, 1.9].flatMap((wx): Item[] => [{ m: "m_banh", c: "k", T: { p: [bx + wx, -1.0, 0.5], ry: -t * 520, o: [bx + wx, -1.0, 0.5] }, sh: false, bias: 0.4 }, { m: "m_vanh", c: "w", T: { p: [bx + wx, -1.02, 0.5], ry: -t * 520, o: [bx + wx, -1.02, 0.5] }, sh: false, bias: 0.5 }]),
    ...[[-34, 46, 13], [-12, 52, 18], [10, 44, 11], [30, 50, 16], [52, 47, 12]].map(([x, y, s]): Item => ({ m: "p_non", c: "w", T: { s: [s, s, s * 0.7], p: [x, y, 0] }, sh: false })),
  ];
  const phuJump: Pose = { ...POSE, x: 800, y: 660, s: 1.9, face: "grin", aR: [160, -16], aL: [-160, 16], lL: -22, lR: 20, lift: 60 + Math.abs(Math.sin((t - BOOM) * 9)) * 46 };

  return (
    <g>
      <defs>
        {/* tông in: chấm mực xoay 45 độ trên nền giấy; không có xám liền, không có chuyển màu */}
        <pattern id="mg-tone" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill={PAPER} /><circle cx="3.5" cy="3.5" r="2.05" fill={INK} /></pattern>
        <pattern id="mg-tone2" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill={PAPER} /><circle cx="3.5" cy="3.5" r="1.15" fill={INK} /></pattern>
        <pattern id="mg-line" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)"><rect width="6" height="2" fill={INK} /></pattern>
        {/* viền giấy quanh nhân vật thoát khỏi khung: một vành giấy rồi một nét mực */}
        <filter id="mg-halo" x="-20%" y="-20%" width="140%" height="140%">
          <feMorphology in="SourceAlpha" operator="dilate" radius="12" result="a" /><feFlood floodColor={INK} /><feComposite in2="a" operator="in" result="ink" />
          <feMorphology in="SourceAlpha" operator="dilate" radius="9" result="b" /><feFlood floodColor={PAPER} /><feComposite in2="b" operator="in" result="rim" />
          <feMerge><feMergeNode in="ink" /><feMergeNode in="rim" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <rect width={1280} height={720} fill={PAPER} />
      <SkinCtx.Provider value={MG}>
        {!spread && !trip && (
          <g>
            <Panel id="p1" t={t} at={B} pts={[[24, 24], [838, 24], [806, 318], [24, 318]]}>
              {/* trời: tông đậm dần lên cao, ba nấc chấm */}
              <rect x={0} y={0} width={860} height={90} fill={TONE} /><rect x={0} y={90} width={860} height={70} fill={LIGHT} />
              <path d="M0,300H860V330H0Z" fill="url(#mg-line)" opacity={0.9} />
              <Solids cam={cam1} items={school} paint={paint} line={INK} lw={2.6} shade={(d) => <path d={d} fill="url(#mg-line)" />} />
              <g transform={plane(cam1, [0, -3.16, 2.9], [0.01, 0, 0], [0, 0, -0.01])}><text className="geo" textAnchor="middle" y={15} fontSize={42} fontWeight={900} fill={INK}>THPT NGUYỄN DU</text></g>
              <Box t={t} at={B + 0.25} x={44} y={42} text="THPT Nguyễn Du – Thanh Oai" size={24} />
              <Box t={t} at={B + 0.7} x={64} y={92} text="Lớp 12A2." size={24} />
            </Panel>
            <Panel id="p2" t={t} at={4 * B} pts={[[862, 24], [1256, 24], [1256, 318], [830, 318]]} bg={LIGHT}>
              <Puppet p={{ ...POSE, x: 1050, y: 552, s: 2.3, face: "smile", hr: Math.sin(t * 2.2) * 2.5, sq: Math.sin(t * 2.6) * 0.012 }} look={ME} />
              <Box t={t} at={4 * B + 0.3} x={872} y={262} text="Phú. Ít nói nhất lớp." size={24} rot={-2} />
            </Panel>
            <Panel id="p3" t={t} at={7 * B} pts={[[24, 342], [608, 342], [640, 696], [24, 696]]}>
              <path d={poly(board)} fill="url(#mg-line)" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
              <path d={`M0,${L3(0, 2.4, 0)[1].toFixed(0)}H700`} stroke={INK} strokeWidth={3} />
              <Puppet look={GIRL} p={seat(-1.7, 1.02, { face: asks ? "talk" : "smile", hr: 10, aR: asks ? [70, 40] : POSE.aR, sq: Math.sin(t * 3.1) * 0.02 })} />
              <Puppet look={PAL} p={seat(0, 1.02, { face: asks ? "talk" : "smile", hr: 8, aR: asks ? [64, 30] : POSE.aR, sq: Math.sin(t * 2.7 + 1) * 0.02 })} />
              <Puppet look={ME} p={seat(1.75, 1.02, { face: hush ? "huh" : "smile", hr: hush ? -6 : Math.sin(t * 1.7) * 3 })} />
              <Solids cam={cam3} items={[-1.7, 0, 1.7].map((x) => ({ m: "m_ban", c: "w", T: { p: [x, 0, 0] as V3 } }))} paint={paint} line={INK} lw={3} shade={(d) => <path d={d} fill="url(#mg-line)" />} />
              <Balloon t={t} at={7 * B + 0.3} end={10 * B} x={236} y={392} text="Phú ơi, nói gì đi!" tail={[236, 470]} size={26} />
            </Panel>
            <Panel id="p4" t={t} at={10 * B} pts={[[632, 342], [1256, 342], [1256, 696], [664, 696]]} bg={TONE}>
              {/* thời gian đứng lại: tông bị lau đi từ một điểm, không còn gì sôi nữa */}
              <circle cx={960} cy={500} r={40 + 520 * ease((t - 10 * B - 0.2) / 1.1)} fill={PAPER} />
              <Puppet p={{ ...POSE, x: 950, y: 1130, s: 3.6, face: "huh" }} look={ME} />
              <g transform={`translate(1104,${440 + seg(t, 10 * B + 0.3, BOOM) * 130})`} opacity={seg(t, 10 * B + 0.3, 10 * B + 0.4)}><path d="M0,-34C22,0 22,22 0,26C-22,22 -22,0 0,-34Z" fill={PAPER} stroke={INK} strokeWidth={4} /><path d="M-8,6q2,10 8,12" stroke={INK} strokeWidth={2.5} fill="none" /></g>
              {[0, 1, 2].map((i) => t >= 10 * B + 0.35 + i * B && <circle key={i} cx={700 + i * 38} cy={452} r={10} fill={INK} />)}
              <Box t={t} at={11 * B} x={700} y={624} text="( im lặng tròn ba giây… )" size={23} />
            </Panel>
            <Balloon t={t} at={ASK} x={600} y={330} text="Đi chơi không?" tail={[742, 400]} size={34} />
          </g>
        )}

        {/* hai trang gộp làm một: cả lớp nhảy lên, Phú thoát khỏi khung */}
        {spread && (
          <g>
            <clipPath id="mg-sp"><rect x={24} y={24} width={1232} height={672} /></clipPath>
            <g clipPath="url(#mg-sp)">
              <rect width={1280} height={720} fill={PAPER} />{focus(800, 380, 300, f)}
              <Puppet look={GIRL} p={{ ...POSE, x: 190, y: 690, s: 1.5, face: "grin", aR: [150, 0], aL: [-150, 0], lift: Math.abs(Math.sin((t - BOOM) * 9 + 2)) * 40 }} />
              <Puppet look={PAL} p={{ ...POSE, x: 1090, y: 690, s: 1.5, dir: -1, face: "grin", aR: [150, 0], aL: [-150, 0], lift: Math.abs(Math.sin((t - BOOM) * 9 + 1)) * 40 }} />
            </g>
            <rect x={24} y={24} width={1232} height={672} fill="none" stroke={INK} strokeWidth={7} />
            <g filter="url(#mg-halo)"><Puppet look={ME} p={phuJump} /></g>
            <Sfx t={t} at={BOOM + 0.08} x={375} y={270} text="ĐI!!!" size={190} rot={-8} gap={0.5} />
            <Box t={t} at={BOOM + 0.75} x={90} y={600} text="(nhanh hơn cả điểm danh)" size={24} rot={-3} />
          </g>
        )}

        {/* trang 2: xe lăn bánh; ba ô cùng một bố cục, mỗi phách một chuyến đi */}
        {trip && (
          <g>
            <Panel id="b0" t={t} at={TRIP} pts={[[24, 24], [1256, 24], [1256, 356], [24, 388]]}>
              <rect width={1280} height={110} fill={LIGHT} />
              <Solids cam={camB} items={bus} paint={paint} line={INK} lw={2.8} shade={(d) => <path d={d} fill="url(#mg-line)" />} />
              <path d={`M0,${lens(camB)(0, -1.6, 0)[1].toFixed(0)}H1280`} stroke={INK} strokeWidth={3} />
              {speed(0, 70, 1280, 250, f, 22)}
              <Box t={t} at={TRIP + 0.25} x={44} y={42} text="Hễ lớp rủ đi chơi…" size={25} />
              <Sfx t={t} at={TRIP + 0.15} x={1010} y={120} text="VÈOOO" size={74} rot={-6} />
            </Panel>
            {["BIỂN", "NÚI", "TRÀ SỮA"].map((name, i) => {
              const x0 = 24 + i * 416, at = TRIP + (i + 1) * B, cx = x0 + 200;
              return (
                <Panel key={name} id={`b${i + 1}`} t={t} at={at} pts={[[x0, 412 - i * 10.5], [x0 + 392, 402 - i * 10.5], [x0 + 392, 696], [x0, 696]]} bg={i === 1 ? LIGHT : PAPER}>
                  {i === 0 && [0, 1, 2].map((r) => <path key={r} d={`M${x0 - 40 + ((t * 30 * (r + 1)) % 80)},${470 + r * 34}` + "q20,-16 40,0t40,0".repeat(7)} fill="none" stroke={INK} strokeWidth={4} />)}
                  {i === 1 && <path d={`M${x0},600L${x0 + 110},440L${x0 + 190},540L${x0 + 290},410L${x0 + 400},600Z`} fill={PAPER} stroke={INK} strokeWidth={5} strokeLinejoin="round" />}
                  {i === 2 && <g transform={`translate(${x0 + 310},520) rotate(8)`}><path d="M-34,-60H34L24,60H-24Z" fill={PAPER} stroke={INK} strokeWidth={5} strokeLinejoin="round" /><path d="M-28,-10H28L24,60H-24Z" fill={TONE} /><path d="M10,-60L26,-110" stroke={INK} strokeWidth={7} strokeLinecap="round" />{[0, 1, 2].map((b) => <circle key={b} cx={-12 + b * 12} cy={44 - (b % 2) * 12} r={6} fill={INK} />)}</g>}
                  <Puppet look={ME} p={{ ...POSE, x: cx - (i === 2 ? 50 : 0), y: 930, s: 2.2, face: "grin", aR: [150 + Math.sin(t * 7 + i) * 12, -10], aL: POSE.aL, lift: Math.abs(Math.sin(t * 6 + i)) * 16 }} />
                  <Box t={t} at={at + 0.2} x={x0 + 20} y={634} text={`${name} ✓`} size={24} />
                </Panel>
              );
            })}
            <Sfx t={t} at={STAMP} x={640} y={420} text="CHƯA VẮNG BUỔI NÀO!" size={74} rot={-2.5} gap={0.56} />
            {t >= STAMP + 0.4 && Array.from({ length: 9 }, (_, i) => { const k = ((t - STAMP - 0.4) * 0.6 + rnd(i)) % 1; return <g key={i}>{spark(80 + rnd(i + 20) * 1120, 660 - k * 180 - rnd(i + 5) * 200, (10 + rnd(i + 9) * 14) * Math.sin(k * Math.PI))}</g>; })}
          </g>
        )}
      </SkinCtx.Provider>
      {/* khung hình đảo màu giấy và mực trong hai khung ở mỗi nhát cắt lớn */}
      {flash && <g><rect width={1280} height={720} fill={INK} />{focus(640, 360, 240, f, 40, PAPER)}</g>}
    </g>
  );
};
