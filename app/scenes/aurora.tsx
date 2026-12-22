// 15 · Aurora & Glassmorphism — ngày 26/12/2026 và tấm thiệp mời bằng kính mờ.
// Nền là bốn quầng sáng màu kề nhau trôi rất chậm. Thẻ kính: nền trắng 8%, viền sáng 1 nét ở mép trên trái, bên trong là chính nền ấy
// bị lệch đi một chút như nhìn qua kính dày. Một thấu kính trượt trên tờ lịch và phóng to đúng ngày 26. Mọi thứ chậm, không vội.
// Cảnh cuối đứng yên thành tấm thiệp lặp vô hạn (giờ không bị chặn ở 13 giây).
import { POSE, clamp, lerp, rnd, seg, type Pose } from "../motion.ts";
import { Puppet, SkinCtx, UttLogo, rr, type Skin } from "../paper.tsx";
import { EVENT } from "../config.ts";
import { PHU } from "./cast.ts";
import type { Scene } from "./index.tsx";

const slow = (u: number) => { const v = clamp(u); return v * v * v * (v * (v * 6 - 15) + 10); };
const GLASS: Skin = { mode: "ink", line: "#FFFFFF", w: 2.2, ink: "#2A1B4D", cheek: "blush" };
const BLOBS: [number, number, number, string][] = [[300, 220, 520, "#FF8A3D"], [980, 180, 480, "#E5489B"], [760, 560, 560, "#7B5CFF"], [200, 620, 440, "#1FC8C0"]];

function Aurora({ t, dx = 0, dy = 0, k = 1 }: { t: number; dx?: number; dy?: number; k?: number }) {
  return (
    <g>
      <rect x={-200} y={-200} width={1680} height={1120} fill="#120B2A" />
      {BLOBS.map(([x, y, r, c], i) => <circle key={c} cx={x + dx + Math.sin(t * 0.12 + i * 1.9) * 120} cy={y + dy + Math.cos(t * 0.1 + i * 1.3) * 80} r={r * k} fill={`url(#au-b${i})`} />)}
    </g>
  );
}
// thẻ kính mờ: nền lệch + màn trắng mỏng + viền sáng
function Glass({ id, x, y, w, h, r = 28, t, children, veil = 0.1 }: { id: string; x: number; y: number; w: number; h: number; r?: number; t: number; children?: React.ReactNode; veil?: number }) {
  return (
    <g>
      <defs><clipPath id={id}><path d={rr(x, y, w, h, r)} /></clipPath></defs>
      <path d={rr(x + 6, y + 14, w, h, r)} fill="#0A0520" opacity={0.28} filter="url(#au-soft)" />
      <g clipPath={`url(#${id})`}><Aurora t={t} dx={-46} dy={-30} k={1.25} /><rect x={x} y={y} width={w} height={h} fill="#FFFFFF" opacity={veil} /><rect x={x} y={y} width={w} height={h * 0.5} fill="url(#au-sheen)" /></g>
      <path d={rr(x + 0.5, y + 0.5, w - 1, h - 1, r)} fill="none" stroke="url(#au-edge)" strokeWidth={1.4} />
      {children}
    </g>
  );
}
const T = ({ x, y, s, w = 500, o = 1, a = "middle", ls = 0, children }: { x: number; y: number; s: number; w?: number; o?: number; a?: "start" | "middle" | "end"; ls?: number; children: React.ReactNode }) => <text className="geo" x={x} y={y} fontSize={s} fontWeight={w} fill="#fff" opacity={o} textAnchor={a} letterSpacing={ls}>{children}</text>;

// tờ lịch tháng 12/2026: ngày 1 rơi vào thứ Ba
function Calendar() {
  return (
    <g>
      <T x={640} y={196} s={22} w={700} ls={8} o={0.8}>THÁNG 12 · 2026</T>
      {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((d, i) => <T key={d} x={418 + i * 74} y={244} s={17} o={i === 5 ? 1 : 0.55} w={i === 5 ? 700 : 500}>{d}</T>)}
      {Array.from({ length: 31 }, (_, i) => { const c = (i + 1) % 7, r = Math.floor((i + 1) / 7), hot = i === 25; return <g key={i}>{hot && <circle cx={418 + c * 74} cy={282 + r * 54} r={25} fill="#FF8A3D" />}<T x={418 + c * 74} y={291 + r * 54} s={24} w={hot ? 900 : 500} o={hot ? 1 : 0.75}>{i + 1}</T></g>; })}
    </g>
  );
}

export const AuroraScene: Scene = ({ t, to }) => {
  const cal = slow(seg(t, 0.4, 1.8)), calOut = slow(seg(t, 4.4, 5.0));
  // thấu kính: trượt chậm tới ngày 26 (cột T7, hàng 4) rồi dừng
  const lu = slow(seg(t, 1.6, 3.6)), lx = lerp(330, 418 + 5 * 74, lu), ly = lerp(470, 282 + 3 * 54, lu) - Math.sin(lu * Math.PI) * 40, lr = 62;
  // Phú hiện rõ rồi mới tung mũ; tiêu đề tan hẳn rồi thiệp mới vào
  const hero = slow(seg(t, 4.9, 5.3)), card = slow(seg(t, 7.4, 8.6)), toss = t - 5.4, loop = t > 12 ? (t - 12) % 6 : -1;
  const capY = toss > 0 && toss < 1.6 ? Math.sin((toss / 1.6) * Math.PI) * 190 : loop > 4.4 && loop < 5.6 ? Math.sin(((loop - 4.4) / 1.2) * Math.PI) * 120 : 0;
  const phu: Pose = {
    ...POSE, x: lerp(640, 250, card), y: 640, s: lerp(1.55, 1.35, card), face: toss < 1.6 || (loop > 4.2 && loop < 5.8) ? "grin" : "proud",
    aR: toss > 0 && toss < 1.4 ? [160, -10] : [96 + Math.sin(t * 2.2) * 6, 24 + Math.sin(t * 4.4) * 26], aL: toss > 0 && toss < 1.4 ? [-160, 10] : POSE.aL,
    lift: toss > 0 && toss < 0.8 ? Math.sin((toss / 0.8) * Math.PI) * 40 : 0,
  };
  const [dd, mm, yy] = EVENT.date.split(", ")[1].split("/").map(Number), left = Math.ceil((new Date(yy, mm - 1, dd).getTime() - Date.now()) / 864e5);
  const chip = (i: number) => slow(seg(t, 8.6 + i * 0.5, 9.8 + i * 0.5)), guest = to || "bạn";
  return (
    <g>
      <defs>
        {BLOBS.map(([, , , c], i) => <radialGradient key={c} id={`au-b${i}`}><stop offset="0" stopColor={c} stopOpacity="0.95" /><stop offset="0.5" stopColor={c} stopOpacity="0.45" /><stop offset="1" stopColor={c} stopOpacity="0" /></radialGradient>)}
        <linearGradient id="au-edge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.75" /><stop offset="0.4" stopColor="#fff" stopOpacity="0.18" /><stop offset="1" stopColor="#fff" stopOpacity="0.32" /></linearGradient>
        <linearGradient id="au-sheen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.14" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <radialGradient id="au-halo"><stop offset="0" stopColor="#FFE0B0" stopOpacity="0.7" /><stop offset="1" stopColor="#FFE0B0" stopOpacity="0" /></radialGradient>
        <radialGradient id="au-lens" cx="0.35" cy="0.3" r="0.8"><stop offset="0.7" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#fff" stopOpacity="0.35" /></radialGradient>
        <filter id="au-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14" /></filter>
        <clipPath id="au-lensclip"><circle cx={lx} cy={ly} r={lr} /></clipPath>
      </defs>
      <Aurora t={t} />
      {/* bụi sáng trôi lên rất chậm */}
      {Array.from({ length: 26 }, (_, i) => <circle key={i} cx={rnd(i) * 1280 + Math.sin(t * 0.3 + i) * 20} cy={720 - ((t * (8 + rnd(i + 3) * 14) + rnd(i + 7) * 720) % 760)} r={1.5 + rnd(i + 11) * 3} fill="#fff" opacity={0.12 + rnd(i + 5) * 0.3} />)}

      {/* ---- tờ lịch kính và thấu kính */}
      {calOut < 1 && cal > 0 && (
        <g opacity={cal * (1 - calOut)} transform={`translate(0,${(1 - cal) * 50 - calOut * 40})`}>
          <Glass id="au-c1" x={350} y={140} w={580} h={440} t={t}><Calendar /></Glass>
          <T x={640} y={628} s={22} w={300} ls={6} o={0.75 * seg(t, 3.6, 4.4)}>THỨ BẢY · 10:30</T>
          {t > 1.5 && (
            <g opacity={seg(t, 1.5, 2)}>
              <circle cx={lx + 8} cy={ly + 14} r={lr} fill="#0A0520" opacity={0.3} filter="url(#au-soft)" />
              <g clipPath="url(#au-lensclip)">
                <g transform={`translate(${lx},${ly}) scale(1.75) translate(${-lx},${-ly})`}><Aurora t={t} dx={30} dy={20} k={1.2} /><rect x={350} y={140} width={580} height={440} fill="#fff" opacity={0.16} /><Calendar /></g>
              </g>
              <circle cx={lx} cy={ly} r={lr} fill="url(#au-lens)" /><circle cx={lx} cy={ly} r={lr} fill="none" stroke="url(#au-edge)" strokeWidth={3} />
              <path d={`M${lx - lr * 0.62},${ly - lr * 0.5}A${lr * 0.8},${lr * 0.8} 0 0 1 ${lx - lr * 0.1},${ly - lr * 0.8}`} fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={0.7} />
            </g>
          )}
        </g>
      )}

      {/* ---- Phú mặc lễ phục, quầng sáng sau lưng, mũ tung lên */}
      {hero > 0 && (
        <g opacity={hero}>
          <circle cx={phu.x} cy={430} r={300} fill="url(#au-halo)" opacity={0.6 + Math.sin(t * 0.8) * 0.1} />
          <g transform={`translate(0,${(1 - hero) * 40})`}>
            <SkinCtx.Provider value={GLASS}><Puppet p={phu} look={{ ...PHU.adult, gown: true, cap: capY > 0 ? [capY, capY * 1.4] : true }} shadow={false} /></SkinCtx.Provider>
          </g>
          {/* hoa giấy thành đốm sáng mềm, rơi chậm */}
          {toss > 0 && Array.from({ length: 30 }, (_, i) => { const k = clamp((toss - rnd(i) * 0.5) / 4.5); return k > 0 && k < 1 ? <circle key={i} cx={phu.x + (rnd(i + 2) - 0.5) * 760 * (0.3 + k)} cy={300 + (rnd(i + 13) - 0.5) * 170 - Math.sin(k * Math.PI * 0.7) * 260 + k * 520} r={5 + rnd(i + 8) * 9} fill={["#FFD9A8", "#FF9BC8", "#B9A6FF", "#8FF0E4", "#fff"][i % 5]} opacity={(1 - k) * 0.8} /> : null; })}
          {card < 1 && <g opacity={slow(seg(t, 5.5, 6.1)) * (1 - seg(t, 6.9, 7.3))} transform={`translate(0,${(1 - slow(seg(t, 5.5, 6.1))) * 8})`}><T x={640} y={130} s={24} w={500} ls={12} o={0.85}>TỐT NGHIỆP</T><T x={640} y={196} s={56} w={900}>{EVENT.major}</T></g>}
        </g>
      )}

      {/* ---- thiệp mời bằng kính */}
      {card > 0 && (
        <g opacity={card} transform={`translate(${(1 - card) * 60},0)`}>
          <Glass id="au-c2" x={500} y={74} w={720} h={430} t={t} veil={0.11}>
            <UttLogo x={544} y={110} w={64} fill="#fff" />
            <T x={628} y={128} s={17} w={700} ls={7} a="start" o={0.8}>THƯ MỜI DỰ LỄ TỐT NGHIỆP</T>
            <T x={628} y={152} s={15} w={300} a="start" o={0.7}>{EVENT.school}</T>
            <T x={544} y={236} s={54} w={900} a="start">Lễ tốt nghiệp của {EVENT.name}</T>
            <T x={544} y={278} s={22} w={300} a="start" o={0.85}>Cử nhân ngành {EVENT.major} · khoá 2022 – 2026</T>
            <path d="M544,312H1176" stroke="#fff" strokeWidth={1} opacity={0.3} />
            <T x={544} y={404} s={92} w={900} a="start">{EVENT.time}</T>
            <T x={842} y={366} s={26} w={500} a="start" o={0.95}>{EVENT.date.split(", ")[0]}</T>
            <T x={842} y={410} s={44} w={700} a="start">{EVENT.date.split(", ")[1]}</T>
            <T x={544} y={452} s={24} w={700} a="start" ls={1}>{EVENT.place.toUpperCase()}</T><T x={544} y={482} s={20} w={500} a="start" o={0.92}>{EVENT.campus}</T>
          </Glass>
          {/* các thẻ nhỏ hiện lần lượt */}
          <g opacity={chip(0)} transform={`translate(0,${(1 - chip(0)) * 24})`}>
            <Glass id="au-c3" x={500} y={526} w={440} h={96} r={24} t={t} veil={0.16}>
              <T x={532} y={562} s={15} w={700} ls={5} a="start" o={0.75}>KÍNH MỜI</T><T x={532} y={600} s={guest.length > 16 ? 26 : 34} w={900} a="start">{guest}</T>
            </Glass>
          </g>
          <g opacity={chip(1)} transform={`translate(0,${(1 - chip(1)) * 24})`}>
            <Glass id="au-c4" x={960} y={526} w={260} h={96} r={24} t={t} veil={0.16}>
              <T x={1090} y={562} s={15} w={700} ls={5} o={0.75}>{left > 0 ? "CÒN LẠI" : "LỄ TỐT NGHIỆP"}</T><text className="geo" x={1090} y={600} fontSize={30} fontWeight={900} fill="#fff" textAnchor="middle" suppressHydrationWarning>{left > 1 ? `${left} ngày nữa` : left === 1 ? "ngày mai" : left === 0 ? "hôm nay" : "đã diễn ra"}</text>
            </Glass>
          </g>
          <T x={860} y={672} s={guest.length > 14 ? 15 : 20} w={400} ls={guest.length > 14 ? 1 : 4} o={0.85 * chip(2)}>Sự có mặt của {to ? guest : "bạn"} là món quà lớn nhất.</T>
        </g>
      )}
    </g>
  );
};
