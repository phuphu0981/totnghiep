// 12 · Liquid Motion — "Vịnh Triều Khúc": mùa mưa, nước ngập quá mông.
// Mọi thứ là chất lỏng: các khối nước nhập vào nhau có cổ nối (làm nhoè rồi cắt ngưỡng độ trong), mặt sóng có mấy chỗ phồng lệch pha,
// chữ nổi lên từ dưới nước còn nhỏ giọt. Chuyển động trượt dài rồi hãm (đường cong 0,22 · 1 · 0,36 · 1).
import { POSE, clamp, lerp, rnd, seg, smooth, twos, type Pose } from "../motion.ts";
import { Puppet, SkinCtx, rr, type Skin } from "../paper.tsx";
import { PHU } from "./cast.ts";
import type { Scene } from "./index.tsx";

const glide = (u: number) => 1 - (1 - clamp(u)) ** 5; // gần với cubic-bezier(0.22, 1, 0.36, 1)
const DEEP = "#0B1554", WATER = "#2F6BE0", LIGHT = "#5DA8FF", FOAM = "#BFE9FF";
const WET: Skin = { mode: "ink", line: "#0B1554", w: 2.6, ink: "#0B1554" };

export const Liquid: Scene = ({ t }) => {
  // mực nước: dâng lên theo hai đợt, cuối cảnh dềnh thêm một con sóng
  const level = lerp(760, 452, glide(seg(t, 2.1, 3.6))) - 26 * Math.sin(seg(t, 8.1, 9.4) * Math.PI);
  const front = lerp(-200, 1500, glide(seg(t, 2.1, 3.4))); // đầu sóng tràn từ trái sang
  const surf = (x: number, ph = 0, amp = 1) =>
    level + amp * (13 * Math.sin(x * 0.011 + t * 2.1 + ph) + 7 * Math.sin(x * 0.027 - t * 3 + ph * 2)) +
    (x > front ? 400 : 0) - 46 * Math.exp(-(((x - front) / 120) ** 2)) * (t < 3.6 ? 1 : 0);
  const body = (ph: number, amp: number, dy = 0) => "M-40,760" + Array.from({ length: 34 }, (_, i) => `L${i * 40 - 20},${(surf(i * 40 - 20, ph, amp) + dy).toFixed(1)}`).join("") + "L1320,760Z";
  // Phú: lội (nước quá mông, ba lô giơ cao) rồi nhoài người bơi
  const go = seg(t, 5.3, 9.6), px = lerp(-120, 1380, go), swim = smooth(seg(t, 7.1, 7.6)), w = twos(t);
  const py = surf(px, 0, 1) + lerp(96, 76, swim) + Math.sin(t * 4) * 4;
  const phu: Pose = {
    ...POSE, x: px, y: py, s: 1.05, r: swim * 72, face: swim > 0.5 ? "grin" : "huh",
    aR: [lerp(165, 150 + Math.sin(w * 10) * 40, swim), lerp(-8, 10, swim)], aL: [lerp(-165, -150 - Math.cos(w * 10) * 40, swim), lerp(8, -10, swim)],
    lL: swim ? Math.sin(w * 12) * 26 * swim : Math.sin(w * 6) * 14, lR: swim ? -Math.sin(w * 12) * 26 * swim : -Math.sin(w * 6) * 14,
  };
  const rise = glide(seg(t, 4.4, 5.3)), sink = 0;
  return (
    <g>
      <defs>
        <linearGradient id="lq-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={DEEP} /><stop offset="1" stopColor="#1B3FA8" /></linearGradient>
        <linearGradient id="lq-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={LIGHT} /><stop offset="0.25" stopColor={WATER} /><stop offset="1" stopColor="#173B9E" /></linearGradient>
        {/* khối dính: nhoè rồi cắt ngưỡng độ trong, hai khối lại gần nhau sẽ mọc cổ nối */}
        <filter id="lq-goo" x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="11" result="b" />
          <feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 26 -11" />
        </filter>
        <filter id="lq-goo2" x="-5%" y="-20%" width="110%" height="150%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="b" />
          <feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" />
        </filter>
        <clipPath id="lq-above"><path d={"M-40,-400" + Array.from({ length: 34 }, (_, i) => `L${i * 40 - 20},${(surf(i * 40 - 20, 0, 1) + 8).toFixed(1)}`).reverse().join("") + "L-40,760Z"} transform="scale(1,1)" /></clipPath>
      </defs>
      <rect width={1280} height={720} fill="url(#lq-sky)" />
      {/* phố sau màn mưa: mấy khối nhà tối, cửa sổ vàng, biển tên phố */}
      <g opacity={0.9}>
        {[[40, 250, 150], [210, 330, 110], [340, 210, 170], [540, 300, 120], [690, 240, 160], [880, 320, 130], [1030, 200, 150], [1200, 290, 120]].map(([x, top, bw], i) => (
          <g key={i}><path d={rr(x, top, bw, 600, 14)} fill="#13247A" />{Array.from({ length: 8 }, (_, k) => <rect key={k} x={x + 18 + (k % 2) * (bw / 2 - 6)} y={top + 26 + Math.floor(k / 2) * 46} width={bw / 2 - 30} height={22} rx={6} fill="#FFD36B" opacity={rnd(i * 9 + k) > 0.45 ? 0.85 : 0.12} />)}</g>
        ))}
      </g>
      <g transform="translate(150,392)"><rect x={-6} y={0} width={12} height={300} rx={6} fill="#C9D6FF" /><path d={rr(-120, -44, 240, 60, 14)} fill="#1F8A5B" stroke="#C9D6FF" strokeWidth={5} /><text className="geo" textAnchor="middle" y={-4} fontSize={26} fontWeight={700} fill="#fff" letterSpacing={2}>TRIỀU KHÚC</text></g>
      {Array.from({ length: 60 }, (_, i) => { const x = rnd(i) * 1400 - 60, y = ((t * (700 + rnd(i + 5) * 300) + rnd(i + 9) * 900) % 900) - 100; return t < 10.4 ? <path key={i} d={`M${x},${y}q-1,18 -8,34`} stroke={FOAM} strokeWidth={2} strokeLinecap="round" opacity={0.3 * (1 - seg(t, 9.4, 10.4))} /> : null; })}

      {/* sóng sau: nhạt hơn, lệch pha, trôi chậm hơn */}
      <path d={body(1.7, 1.3, -18)} fill="#4C8DF0" opacity={0.55} />

      {/* chữ nổi lên từ dưới nước, chân chữ còn nhỏ giọt */}
      {rise > 0 && (
        <g transform={`translate(640,${lerp(560, 150, rise) + sink * 420 - 42 * smooth(seg(t, 7.1, 7.5))}) scale(${1 - 0.36 * smooth(seg(t, 7.1, 7.5))})`}>
          <g filter="url(#lq-goo2)" fill="#FFFFFF">
            <text className="shout" textAnchor="middle" fontSize={118} letterSpacing={2}>VỊNH TRIỀU KHÚC</text>
            {Array.from({ length: 9 }, (_, i) => { const k = (t * (0.5 + rnd(i) * 0.5) + rnd(i + 4)) % 1, x = -440 + i * 110 + rnd(i + 2) * 30; return <ellipse key={i} cx={x} cy={10 + k * 34} rx={7 - k * 3} ry={12 + k * 10} />; })}
          </g>
          <text className="geo" textAnchor="middle" y={72} fontSize={22} fontWeight={500} fill={FOAM} letterSpacing={8} opacity={seg(t, 5.2, 5.6) * (1 - seg(t, 7.2, 7.5))}>ĐẶC SẢN MÙA MƯA · NGẬP QUÁ MÔNG</text>
        </g>
      )}

      {/* Phú: phần trên mặt nước rõ, phần dưới nhìn qua làn nước */}
      {t > 5.2 && go < 1 && <SkinCtx.Provider value={WET}><Puppet p={phu} look={{ ...PHU.adult, bag: swim > 0.5 }} shadow={false} /></SkinCtx.Provider>}
      {t > 5.2 && go < 1 && swim < 0.5 && (
        <g transform={`translate(${px + 6},${py - 286 + Math.sin(t * 4) * 3})`}><path d={rr(-36, -30, 72, 64, 16)} fill="#F69322" stroke="#0B1554" strokeWidth={2.6} /><path d={rr(-22, -6, 44, 26, 8)} fill="#D97A12" /></g>
      )}

      {/* khối nước chính: thân sóng, giọt rơi, bọt bắn quanh người, tất cả dính vào nhau */}
      <g filter="url(#lq-goo)">
        <path d={body(0, 1)} fill="url(#lq-water)" opacity={0.9} />
        {/* năm giọt đầu rơi xuống, kéo dài thành cổ rồi nhập vào vũng */}
        {Array.from({ length: 5 }, (_, i) => {
          const at = 0.3 + i * 0.35, k = seg(t, at, at + 0.55), x = 200 + i * 220 + rnd(i) * 60, y = lerp(-60, 720, k * k);
          return t > at && t < 2.6 ? <g key={i}><ellipse cx={x} cy={y} rx={24 - k * 6} ry={34 + k * 30} fill={LIGHT} />{k >= 1 && <ellipse cx={x} cy={724} rx={60 + (t - at) * 60} ry={26 + (t - at) * 16} fill={LIGHT} />}</g> : null;
        })}
        {/* giọt tách khỏi đầu sóng */}
        {t > 2.1 && t < 3.8 && Array.from({ length: 6 }, (_, i) => { const k = seg(t, 2.3 + i * 0.16, 3 + i * 0.16); return k > 0 && k < 1 ? <circle key={i} cx={front + 30 + k * (60 + i * 16)} cy={level - 40 - Math.sin(k * Math.PI) * (90 + i * 12)} r={20 - k * 8} fill={LIGHT} /> : null; })}
        {/* bọt bắn theo nhịp bơi */}
        {t > 5.3 && go < 1 && Array.from({ length: 7 }, (_, i) => { const k = (t * 2.2 + i / 7) % 1; return <circle key={i} cx={px - 30 - k * (60 + i * 18) * (0.6 + swim)} cy={surf(px, 0, 1) - Math.sin(k * Math.PI) * (50 + (i % 3) * 30) * (0.5 + swim)} r={(15 - i) * (1 - k * 0.5)} fill={LIGHT} />; })}
        {/* con sóng cuối: vài khối phồng lên rồi rụng giọt */}
        {t > 8.1 && t < 9.6 && [300, 620, 980].map((x, i) => { const k = seg(t, 8.2 + i * 0.12, 9.3 + i * 0.12); return <circle key={x} cx={x} cy={level - 10 - Math.sin(k * Math.PI) * (60 + i * 12)} r={22 * (1 - k * 0.5)} fill={LIGHT} />; })}
      </g>
      {/* ánh sáng trên mặt nước: nét trắng mảnh chạy theo sóng */}
      {t > 3 && <g fill="none" stroke="#fff" strokeLinecap="round" opacity={0.55 * seg(t, 3, 3.6)}>
        {[[80, 300], [470, 220], [800, 340], [1160, 160]].map(([x, len], i) => <path key={i} strokeWidth={5} d={"M" + Array.from({ length: 8 }, (_, j) => { const xx = x + Math.sin(t * 0.6 + i) * 30 + (j / 7) * len; return `${xx.toFixed(1)},${(surf(xx, 0, 1) + 22).toFixed(1)}`; }).join("L")} />)}
        {[[240, 520], [700, 580], [1010, 500], [520, 650], [900, 670]].map(([x, y], i) => <path key={`s${i}`} strokeWidth={4} opacity={0.5} d={`M${x + Math.sin(t + i) * 40},${y}h${70 + i * 14}`} />)}
      </g>}
      {/* đồ vật trôi: dép tổ ong và mũ bảo hiểm, đứng ngoài lớp dính để giữ hình */}
      {t > 3.4 && [[420, 0.4, 0], [980, 2.1, 1], [760, 3.3, 0]].map(([x0, ph, kind], i) => {
        const x = x0 + Math.sin(t * 0.5 + ph) * 60, y = surf(x, 0, 1) + 4, a = Math.sin(t * 1.6 + ph) * 9, k = clamp((t - 3.4 - i * 0.2) * 3);
        return (
          <g key={i} transform={`translate(${x},${y}) rotate(${a}) scale(${k})`}>
            {kind ? <g><path d="M-44,0A44,40 0 0 1 44,0Z" fill="#FF7AA8" stroke="#0B1554" strokeWidth={2.6} /><rect x={-50} y={-4} width={100} height={10} rx={5} fill="#0B1554" /><path d="M-20,-30q20,-12 40,0" stroke="#fff" strokeWidth={4} fill="none" strokeLinecap="round" /></g>
              : <g><path d={rr(-40, -12, 80, 18, 9)} fill="#FFD36B" stroke="#0B1554" strokeWidth={2.6} /><path d="M-10,-12q14,-22 36,0" fill="none" stroke="#FFD36B" strokeWidth={9} /><path d="M-10,-12q14,-22 36,0" fill="none" stroke="#0B1554" strokeWidth={2.6} transform="translate(0,-4.5)" /></g>}
          </g>
        );
      })}
      {t > 7.4 && go < 1 && <g transform={`translate(${clamp(px - 300, 190, 1000)},${level - 205})`} opacity={seg(t, 7.4, 7.6) * (1 - seg(t, 9.2, 9.5))}><path d={rr(-170, -34, 340, 68, 34)} fill="#fff" /><path d="M110,26L160,62L140,18Z" fill="#fff" /><text className="talk" textAnchor="middle" y={11} fontSize={30} fontWeight={700} fill="#0B1554">Em bơi tới lớp ạ!</text></g>}
    </g>
  );
};
