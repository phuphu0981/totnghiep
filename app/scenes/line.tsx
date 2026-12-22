// 10 · Line Art — 21 km từ Phương Nhị lên Triều Khúc bằng một nét liền.
// Một nét vàng, bề dày không đổi, không nhấc bút: nhà, trường Nguyễn Du, cầu Trắng, phố Hà Đông, đường sắt trên cao dọc Nguyễn Trãi, cổng trường.
// Máy quay bám theo đầu bút. Cuối đường nét khép thành vòng tròn, tô đầy màu cam, rồi máy quay lùi ra thấy cả chặng đường.
import { POSE, along, clamp, lerp, seg, smooth, twos, type Pose } from "../motion.ts";
import { Puppet, SkinCtx, UttLogo, poly } from "../paper.tsx";
import { PHU } from "./cast.ts";
import type { Scene } from "./index.tsx";

const NIGHT = "#0B1320", GOLD = "#E9D7A5", Y = 470, END = 3760;
// nét duy nhất: dựng bằng "con rùa", các cung tròn được chia nhỏ thành đoạn thẳng
const P: number[][] = [[-200, Y]];
const to = (x: number, y = Y) => P.push([x, y]);
const arc = (cx: number, cy: number, r: number, a0: number, a1: number, n = 24) => { for (let i = 0; i <= n; i++) { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; P.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
// 1. nhà ở Phương Nhị: tường, mái, ống khói
to(120); to(120, 390); to(100, 390); to(190, 320); to(225, 347); to(225, 322); to(245, 322); to(245, 363); to(280, 390); to(260, 390); to(260, Y);
// 2. cây đa đầu làng: thân, tán là một vòng tròn
to(400); to(400, 400); arc(400, 350, 50, 90, 450); to(400, Y);
// 3. trường THPT Nguyễn Du: hai tầng, cột cờ
to(640); to(640, 370); to(700, 370); to(700, 300); to(700, 240); to(745, 255); to(700, 270); to(700, 370); to(900, 370); to(900, Y);
// 4. cầu Trắng: ba nhịp vòm
to(1100); arc(1170, Y, 70, 180, 360, 16); arc(1310, Y, 70, 180, 360, 16); arc(1450, Y, 70, 180, 360, 16);
// 5. phố Hà Đông: dãy nhà cao thấp
to(1640);
[[1640, 330, 90], [1730, 250, 80], [1810, 380, 70], [1880, 200, 100], [1980, 310, 80], [2060, 270, 90]].forEach(([x, top, w]) => { to(x, top); to(x + w, top); });
to(2150, Y);
// 6. đường sắt trên cao dọc Nguyễn Trãi: dầm cầu trên các trụ, một đoàn tàu
to(2300); to(2300, 360);
[2420, 2540].forEach((x) => { to(x, 360); to(x, Y); to(x + 16, Y); to(x + 16, 360); });
to(2640, 360); to(2650, 318); to(2850, 318); to(2866, 360);
[2900, 3020].forEach((x) => { to(x, 360); to(x, Y); to(x + 16, Y); to(x + 16, 360); });
to(3120, 360); to(3120, Y);
// 7. cổng trường ở 54 Triều Khúc
to(3260); to(3260, 300); to(3240, 300); to(3240, 270); to(3520, 270); to(3520, 300); to(3500, 300); to(3500, Y);
// 8. nét cuối khép thành vòng tròn
to(END - 100); arc(END, 380, 90, 90, 450, 40);

const LABELS: [number, number, string, string?][] = [
  [190, 290, "PHƯƠNG NHỊ", "km 0"], [770, 210, "THPT NGUYỄN DU", "quốc lộ 21B"], [1310, 360, "CẦU TRẮNG", "sông Nhuệ"],
  [1900, 160, "HÀ ĐÔNG", "đường Quang Trung"], [2750, 280, "NGUYỄN TRÃI", "tàu Cát Linh – Hà Đông"], [3380, 230, "54 TRIỀU KHÚC", "km 21"],
];

export const Line: Scene = ({ t }) => {
  const u = smooth(seg(t, 0.05, 7.6)) * 0.6 + seg(t, 0.05, 7.6) * 0.4; // đầu bút: chậm lúc đặt bút và nhấc bút
  const [tx, ty, , done] = along(P, u), [ax] = along(P, clamp(u + 0.02)), [bx] = along(P, clamp(u - 0.02));
  const fill = smooth(seg(t, 7.7, 8.1)), dolly = smooth(seg(t, 8.1, 9.3));
  // máy quay: bám đầu bút (lấy trung bình trước sau cho êm), rồi lùi ra thấy cả nét
  const camX = clamp((ax + bx + tx) / 3 - 700, -60, END - 1000), k = lerp(1, 1280 / 4200, dolly), ox = lerp(-camX, 150, dolly), oy = lerp(0, 330, dolly);
  const walk = twos(t), wx = Math.min(tx - 70, END - 250), going = t > 0.05 && t < 7.5;
  const phu: Pose = { ...POSE, x: wx, y: Y - 3, s: 0.6, face: fill > 0 ? "grin" : "smile", lL: going ? Math.sin(walk * 9) * 28 : -4, lR: going ? -Math.sin(walk * 9) * 28 : 5, aR: fill > 0.5 ? [150, -10] : [going ? -Math.sin(walk * 9) * 24 : 6, 14], aL: [going ? Math.sin(walk * 9) * 24 : -8, -10] };
  return (
    <g>
      <rect width={1280} height={720} fill={NIGHT} />
      <g transform={`translate(${ox * k},${oy}) scale(${k})`}>
        {/* sao và trăng: chấm nhỏ đứng yên, làm mốc cho thấy máy quay đang trôi */}
        {Array.from({ length: 60 }, (_, i) => <circle key={i} cx={-100 + i * 70 + ((i * 37) % 50)} cy={40 + ((i * 97) % 190)} r={1.6} fill={GOLD} opacity={0.25 + ((i * 13) % 5) * 0.1} vectorEffect="non-scaling-stroke" />)}
        {/* sông dưới cầu: nét phụ mảnh, chỉ hiện khi bút đã đi qua */}
        <g fill="none" stroke={GOLD} strokeWidth={1.4 / k} opacity={0.4 * seg(tx, 1150, 1500)}>
          {[0, 1, 2].map((r) => <path key={r} d={"M1090," + (Y + 26 + r * 18) + Array.from({ length: 11 }, (_, i) => `q20,${(i + r) % 2 ? 8 : -8} 40,0`).join("")} transform={`translate(${Math.sin(t * 1.5 + r) * 8},0)`} />)}
        </g>
        {/* vòng tròn cuối tô đầy: nét thành mảng */}
        {/* Phú vẽ trước nét chính: nét vàng đi đè lên người, không bị thân người xoá mất */}
        {dolly < 0.6 && <g opacity={1 - dolly / 0.6}><SkinCtx.Provider value={{ mode: "line", line: GOLD, w: 5.3, bg: NIGHT }}><Puppet p={phu} look={{ ...PHU.teen, bag: true }} shadow={false} /></SkinCtx.Provider></g>}
        {fill > 0 && <g><circle cx={END} cy={380} r={90 * fill * (1 + 0.05 * Math.sin(t * 5) * dolly)} fill="#F69322" /><g opacity={seg(fill, 0.5, 1)}><UttLogo x={END - 60} y={352} w={120} fill={NIGHT} /></g></g>}
        <path d={poly(done, false)} fill="none" stroke={GOLD} strokeWidth={3.2 / k} strokeLinecap="round" strokeLinejoin="round" />
        {/* nét đã xong vẫn có một đốm sáng chạy lại cả chặng đường */}
        {dolly > 0.9 && (() => { const [gx, gy] = along(P, ((t - 9.2) * 0.42) % 1); return <g><circle cx={gx} cy={gy} r={46} fill={GOLD} opacity={0.2} /><circle cx={gx} cy={gy} r={17} fill="#FFF6DA" /></g>; })()}
        {/* đầu bút */}
        {u < 1 && <g><circle cx={tx} cy={ty} r={14} fill={GOLD} opacity={0.18} /><circle cx={tx} cy={ty} r={5} fill="#FFF6DA" /></g>}
        {/* chú thích: chữ mảnh, hiện khi bút đi qua */}
        {dolly < 0.5 && LABELS.map(([x, y, a, b]) => {
          const o = seg(tx, x - 40, x + 60) * (1 - dolly * 2) * (dolly > 0 ? 1 : seg(x - camX, 170, 290)); // mờ dần trước khi trôi ra mép trái
          return o > 0 ? <g key={a} opacity={o} transform={`translate(0,${(1 - o) * 10})`} className="geo" textAnchor="middle" fill={GOLD}><text x={x} y={y} fontSize={22} fontWeight={500} letterSpacing={6}>{a}</text>{b && <text x={x} y={y + 26} fontSize={17} fontWeight={300} letterSpacing={2} opacity={0.7}>{b}</text>}</g> : null;
        })}
      </g>
      {/* lùi ra: cả chặng đường là một nét, ghi số đo */}
      {dolly > 0.5 && (
        <g className="geo" fill={GOLD} opacity={seg(dolly, 0.5, 1)}>
          <text x={640} y={250} textAnchor="middle" fontSize={120} fontWeight={300} letterSpacing={4}>21 km</text>
          <text x={640} y={300} textAnchor="middle" fontSize={22} fontWeight={300} letterSpacing={10} opacity={0.75}>MỘT NÉT, KHÔNG NHẤC BÚT</text>
          <text x={110} y={548} fontSize={24} fontWeight={500} letterSpacing={4}>PHƯƠNG NHỊ · 2004</text>
          <text x={1170} y={548} textAnchor="end" fontSize={24} fontWeight={500} letterSpacing={4}>UTT · 2022</text>
          {/* thước cây số: 22 vạch mọc dần từ km 0 tới km 21 */}
          {Array.from({ length: 22 }, (_, i) => { const g = clamp((t - 9.2 - i * 0.035) * 8), x = 110 + i * (1060 / 21), big = i % 7 === 0; return <g key={i} opacity={g}><rect x={x - 1} y={610 - (big ? 26 : 12) * g} width={2} height={(big ? 26 : 12) * g} />{big && <text x={x} y={646} textAnchor="middle" fontSize={24} fontWeight={500} letterSpacing={1}>{i} km</text>}</g>; })}
          <rect x={110} y={609} width={1060 * clamp((t - 9.2) * 1.2)} height={2} />
        </g>
      )}
    </g>
  );
};
