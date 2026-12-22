// 02 · Frame-by-Frame · Line Boil — giấc mơ bắt đầu trên đống rơm.
// Vẽ tay từng khung: nét chì "sôi" (ba bản vẽ lại luân phiên, 8 lần một giây), nhân vật chạy 12 khung một giây, tô sáp lệch khỏi nét.
// Có khung nhoè khi máy bay vụt qua, co giãn khi ngồi phịch xuống, chữ viết tay cũng sôi theo.
import { POSE, back, clamp, lerp, rnd, seg, smooth, twos, type Pose } from "../motion.ts";
import { C, Puppet, SkinCtx, cloud, poly, star, type Skin } from "../paper.tsx";
import { PHU } from "./cast.ts";
import type { Scene } from "./index.tsx";

const INK = "#3A2E2A";
export const CEL: Skin = { mode: "ink", line: INK, w: 3.4, ink: INK };
// mảng sáp màu: tô lệch nét một chút, mép hơi lem
// Nét sôi: mỗi nét được "vẽ lại" ở mỗi khung sôi, lệch đi một hai điểm ảnh, xoay một phần độ, đậm nhạt khác đi một chút.
// Rung từng nét bằng phép dời hình thay cho bộ lọc méo cả khung: nhẹ hơn nhiều mà vẫn ra đúng cái run của nét vẽ tay.
let B = 0; // khung sôi hiện tại (0..2), đặt ở đầu mỗi lần vẽ
const wob = (d: string, amp: number) => { const k = d.length * 7 + d.charCodeAt(3) + B * 131; return `translate(${((rnd(k) - 0.5) * amp).toFixed(2)},${((rnd(k + 1) - 0.5) * amp).toFixed(2)}) rotate(${((rnd(k + 2) - 0.5) * amp * 0.09).toFixed(3)} 640 360)`; };
const Wax = ({ d, fill, o = 0.9, dx = 5, dy = 4 }: { d: string; fill: string; o?: number; dx?: number; dy?: number }) => <path d={d} fill={fill} opacity={o} transform={`translate(${dx},${dy}) ${wob(d + "w", 2)}`} />;
const Ink = ({ d, w = 3.4 }: { d: string; w?: number }) => <path d={d} fill="none" stroke={INK} strokeWidth={w * (0.92 + rnd(d.length + B * 3) * 0.2)} strokeLinecap="round" strokeLinejoin="round" transform={wob(d, 3.4)} />;
const PLANE = poly([[96, 0], [-78, -36], [-44, 0], [-78, 30]]), FOLD = poly([[96, 0], [-44, 0], [-62, 18]]);

export const Boil: Scene = ({ t: tt }) => {
  const t = twos(tt), b = Math.floor(tt * 8) % 3; // hình đi "on twos", nét sôi 8 lần một giây
  B = b;
  // máy bay giấy: liệng xuống, xúc Phú lên, lượn, rồi vọt lên trời
  const dive = smooth(seg(t, 2.2, 3.5)), cruise = seg(t, 3.5, 7.4), up = seg(t, 7.4, 8.5) ** 2;
  const px = t < 3.5 ? lerp(1400, 330, dive) : lerp(330, 760, smooth(cruise)) + up * 620;
  const py = t < 3.5 ? lerp(60, 470, dive) - Math.sin(dive * Math.PI) * 60 : lerp(470, 330, smooth(cruise)) + Math.sin(t * 2.4) * 16 - up * 520;
  const ang = t < 3.5 ? lerp(200, 176, dive) : lerp(-8, -4, cruise) + Math.cos(t * 2.4) * 5 - up * 34;
  const smear = t >= 3.24 && t < 3.42, scoop = t >= 3.4 && t < 3.58; // vụt qua: kéo dài thân và nhân bản mờ
  const sit = t >= 3.55, land = t - 3.6, sq = land > 0 && land < 0.5 ? Math.sin(land * 14) * Math.exp(-land * 7) * 0.3 : 0;
  const kid: Pose = sit
    ? { ...POSE, x: px - 12, y: py + 8, s: 0.82, r: ang * 0.5, face: t > 7.2 ? "wow" : "grin", lL: 80, lR: 88, aR: [128 + Math.sin(t * 7) * 16, -10], aL: [-60, -30], sq }
    : scoop ? { ...POSE, x: 290, y: 430, s: 0.82, r: -38, face: "wow", aR: [150, 10], aL: [-150, -10], lL: 40, lR: -30, sq: -0.2 }
    : { ...POSE, x: 250, y: 505, s: 0.82, r: -84, face: t > 2.3 ? "huh" : "sleep", aL: [10, 30], aR: t > 2.3 ? [100, 30] : [24, 50], lL: 2, lR: -4 };
  const night = smooth(seg(t, 5.2, 8.2)), sky = ["#F6D9B8", "#3B2F6B"], mix = (a: string, c: string, u: number) => "#" + [1, 3, 5].map((i) => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(c.slice(i, i + 2), 16), u)).toString(16).padStart(2, "0")).join("");
  const camY = lerp(0, 150, smooth(seg(t, 5, 8))); // máy quay ngước lên theo máy bay
  // chữ viết tay sôi: mỗi chữ cái lệch một chút theo từng khung sôi
  const Hand = ({ x, y, text, size, fill = INK, at }: { x: number; y: number; text: string; size: number; fill?: string; at: number }) => {
    const k = back(seg(t, at, at + 0.25));
    return k <= 0 ? null : <g transform={`translate(${x},${y}) scale(${k})`}>{[...text].map((ch, i) => <text key={i} className="talk" x={(i - (text.length - 1) / 2) * size * 0.54 + (rnd(i + b * 7) - 0.5) * 5} y={(rnd(i * 3 + b * 5) - 0.5) * 7} fontSize={size} fontWeight={800} textAnchor="middle" fill={fill} stroke="#FFF7EA" strokeWidth={size * 0.14} paintOrder="stroke" transform={`rotate(${(rnd(i + b) - 0.5) * 8})`}>{ch}</text>)}</g>;
  };
  return (
    <g>
      <defs>
        <pattern id="bo-wax" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0,2H9M0,6.5H9" stroke="#FFF7EA" strokeWidth="1.3" opacity="0.5" /></pattern>
      </defs>
      <rect width={1280} height={720} fill={mix(sky[0], sky[1], night)} />
      <g>
        <g transform={`translate(0,${camY})`}>
          {/* trời: mặt trời lặn, mây, rồi sao hiện dần khi lên cao */}
          <Wax d={`M940,${250}a90,90 0 1 0 180,0a90,90 0 1 0 -180,0Z`} fill={mix("#FF9B54", "#FFF2C4", night)} /><Ink d="M940,250a90,90 0 1 0 180,0a90,90 0 1 0 -180,0Z" />
          {[[230, 140, 200], [620, 60, 170], [1060, -40, 220], [380, -110, 180], [820, -180, 200]].map(([x, y, w], i) => { const d = cloud(x + Math.sin(t * 0.5 + i) * 14 - (sit ? cruise * 60 : 0), y, w); return <g key={i}><Ink d={d} w={7} /><path d={d} fill="#FFFDF6" /></g>; })}
          {Array.from({ length: 14 }, (_, i) => { const k = back(seg(t, 6.3 + i * 0.07, 6.6 + i * 0.07)), x = 80 + rnd(i) * 1120, y = -130 + rnd(i + 20) * 330; return k > 0 ? <g key={i} transform={`translate(${x},${y}) scale(${k}) rotate(${b * 12})`}><path d={star(0, 0, 13 + rnd(i + 4) * 9)} fill="#FFE27A" /><Ink d={star(0, 0, 13 + rnd(i + 4) * 9)} w={2.4} /></g> : null; })}
          {/* làng: rặng tre, mái nhà, cánh đồng, đống rơm */}
          <Wax d="M0,470C200,430 360,480 560,450S980,420 1280,470V560H0Z" fill="#B9CF9A" /><Ink d="M0,470C200,430 360,480 560,450S980,420 1280,470" w={3} />
          {[[700, 440], [770, 452], [1010, 436]].map(([x, y], i) => <g key={i}><Wax d={poly([[x, y], [x + 60, y], [x + 60, y - 34], [x + 30, y - 58], [x, y - 34]])} fill={i === 1 ? "#E9B872" : "#D98B6A"} /><Ink d={poly([[x, y], [x + 60, y], [x + 60, y - 34], [x + 30, y - 58], [x, y - 34]])} w={2.8} /></g>)}
          {[880, 910, 945].map((x, i) => <Ink key={x} d={`M${x},455q${-8 + i * 6},-70 ${6 + i * 4},-${120 - i * 14}m0,0q20,-6 34,6m-34,26q-18,-8 -32,2`} w={2.8} />)}
          <Wax d="M0,540C240,500 460,580 700,540S1080,510 1280,550V900H0Z" fill="#E7D08A" /><Ink d="M0,540C240,500 460,580 700,540S1080,510 1280,550" />
          {Array.from({ length: 26 }, (_, i) => <Ink key={i} d={`M${40 + i * 48 + rnd(i) * 20},${590 + rnd(i + 9) * 90}l${4 + b},-18`} w={2.2} />)}
          {/* đống rơm */}
          <Wax d="M96,600Q104,430 250,418Q396,430 404,600Z" fill="#F1C65B" /><path d="M96,600Q104,430 250,418Q396,430 404,600Z" fill="url(#bo-wax)" /><Ink d="M96,600Q104,430 250,418Q396,430 404,600Z" />
          {[150, 200, 250, 300, 350].map((x, i) => <Ink key={x} d={`M${x},${452 + (i % 2) * 10}q${-6 + b * 3},60 -10,128`} w={2.2} />)}
          <Ink d="M236,418q-4,-28 14,-40q10,22 0,40" w={2.6} />

          {/* khung nhoè: ba bản máy bay kéo dài, mờ dần về phía sau */}
          {t >= 2.2 && (
            <g>
              {smear && [1, 2, 3].map((i) => <g key={i} transform={`translate(${px + i * 70},${py - i * 26}) rotate(${ang}) scale(${1.6 + i * 0.7},1)`} opacity={0.5 - i * 0.13}><path d={PLANE} fill="#FFFDF6" /></g>)}
              <g transform={`translate(${px},${py}) rotate(${ang}) scale(${smear ? 2.3 : 1 + sq},${smear ? 0.8 : 1 - sq})`}>
                <Wax d={PLANE} fill="#FFFDF6" dx={3} dy={3} /><Wax d={FOLD} fill="#E7DCC6" dx={3} dy={3} /><Ink d={PLANE} /><Ink d={FOLD} w={2.6} />
              </g>
              {/* nét tốc độ sau đuôi */}
              {t >= 4 && [0, 1, 2].map((i) => { const x = px - 120 - i * 22 - b * 9, y = py - 14 + i * 15, l = 40 + rnd(i + b) * 46; return <Ink key={i} d={`M${x},${y}q${-l / 2},${-5 + i * 4} ${-l},${2 - b}`} w={2.8 - i * 0.6} />; })}
            </g>
          )}
          <g transform={wob("puppet", 2.6)}><SkinCtx.Provider value={{ ...CEL, w: 3.4 * (0.94 + b * 0.06) }}><Puppet p={kid} look={{ ...PHU.kid, bag: false }} shadow={false} /></SkinCtx.Provider></g>
          {/* cụm bụi vẽ tay phồng ra chỗ đống rơm */}
          {t >= 3.42 && t < 4.1 && [0, 1, 2, 3].map((i) => { const k = (t - 3.42) / 0.68, r = (16 + i * 7) * (0.5 + k), x = 190 + (i - 1.5) * 52 * (0.6 + k), y = 470 - Math.sin(k * Math.PI) * 26 - (i % 2) * 16; return <g key={i} opacity={1 - k * k}><path d={`M${x - r},${y}a${r},${r} 0 1 0 ${2 * r},0a${r},${r} 0 1 0 ${-2 * r},0Z`} fill="#FFFDF6" /><Ink d={`M${x - r},${y}a${r},${r} 0 1 1 ${2 * r},0`} w={2.6} /></g>; })}
          {/* bụi rơm tung lên lúc bị xúc đi */}
          {t >= 3.45 && t < 4.2 && Array.from({ length: 9 }, (_, i) => { const k = (t - 3.45) / 0.75, a = -0.4 - i * 0.3; return <Ink key={i} d={`M${250 + Math.cos(a) * k * 150},${470 + Math.sin(a) * k * 130 + k * k * 90}l${10 + b * 2},${-12 + i}`} w={3} />; })}
          {/* ngủ: z z z viết tay */}
          {t < 2.3 && [0, 1, 2].map((i) => { const ph = (t * 0.6 + i / 3) % 1; return <text key={i} className="talk" x={330 + ph * 60 + (b - 1) * 2} y={420 - ph * 110} fontSize={26 + ph * 26} fontWeight={800} fill={INK} opacity={1 - ph * 0.6}>z</text>; })}
        </g>
        {t < 5.3 && <Hand at={4.1} x={700} y={160} text="VÈO!" size={96} fill="#E8553A" />}
        {t >= 5.4 && t < 6.7 && <g opacity={1 - seg(t, 6.4, 6.7)} transform={`translate(930,640) scale(${back(seg(t, 5.4, 5.65))}) rotate(${(b - 1) * 1.2 - 3})`}><text className="talk" textAnchor="middle" fontSize={56} fontWeight={800} fill={INK} stroke="#FFF7EA" strokeWidth={9} paintOrder="stroke" x={(b - 1) * 1.5}>bay lên nào!</text></g>}
      </g>
      {/* mép khung giấy vẽ: vệt chì mờ quanh viền */}
      <rect x={14} y={14} width={1252} height={692} fill="none" stroke={INK} strokeWidth={2} opacity={0.25} transform={wob("frame", 4)} />
      <rect width={1280} height={720} fill={C.ink} opacity={clamp(up - 0.55) * 1.2} />
    </g>
  );
};
