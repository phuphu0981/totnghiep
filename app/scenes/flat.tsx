// 09 · Flat Vector — giấy báo trúng tuyển về tới làng.
// Chỉ mảng màu phẳng, không viền, không đổ bóng. Vật thể bật ra có vượt đà (đường cong 0,34 · 1,56 · 0,64 · 1), lệch nhau 3 khung;
// cắt cảnh bằng mảng màu: một hình tròn loang kín khung rồi thành nền của cảnh sau.
import { POSE, back, clamp, lerp, rnd, seg, type Pose } from "../motion.ts";
import { C, Puppet, SkinCtx, UttLogo, cloud, rr, type Skin } from "../paper.tsx";
import { PHU } from "./cast.ts";
import type { Scene } from "./index.tsx";

const CREAM = "#FFF3E0", BLUE = "#2B2BFF", ORANGE = "#F69322", YEL = "#FFC62B", MINT = "#2EE6A8", NAVY = "#1B1B5E", PINK = "#FF7AA8";
const FLAT: Skin = { mode: "ink", line: NAVY, w: 0.01, ink: NAVY, cheek: "none", map: (c) => (c === C.brick ? YEL : c === "#2E211A" ? NAVY : c === "#3D4F7A" ? BLUE : c === "#F0C8A0" ? "#FFCFA8" : c) };
const pop = (t: number, at: number, d = 0.36) => back(seg(t, at, at + d));
const out = (u: number) => 1 - (1 - clamp(u)) ** 3;
const S = ({ k, x, y, children }: { k: number; x: number; y: number; children: React.ReactNode }) => (k <= 0 ? null : <g transform={`translate(${x},${y}) scale(${k})`}>{children}</g>);

export const Flat: Scene = ({ t }) => {
  const wipe1 = out(seg(t, 4.6, 5.2)), wipe2 = out(seg(t, 7.4, 7.9));
  // người đưa thư đạp xe vào rồi dừng trước hòm thư
  const ride = out(seg(t, 2.6, 3.5)), bx = lerp(-200, 470, ride), spin = bx * 2.2, stop = t > 3.5 ? Math.sin(clamp((t - 3.5) * 4) * Math.PI) : 0; // dừng xe: thân chúi tới rồi bật lại
  // phong thư bay ra giữa khung, lớn dần
  const fly = out(seg(t, 3.6, 4.5)), ex = lerp(540, 640, fly), ey = lerp(470, 330, fly) - Math.sin(fly * Math.PI) * 150, es = lerp(0.25, 1, fly) * pop(t, 3.6, 0.3) * (1 + 0.25 * wipe1);
  const open = out(seg(t, 5.4, 5.9)), up = out(seg(t, 5.6, 6.2));
  const hop = Math.abs(Math.sin((t - 7.85) * 7)), amp = Math.max(0.3, 1 - (t - 7.85) * 0.7);
  const phu: Pose = { ...POSE, x: 400, y: 560 - hop * 46 * amp, sq: (0.5 - hop) * 0.2 * amp, s: 1.15, face: "grin", aR: [152, -12], aL: [-152, 12] };
  return (
    <g>
      <rect width={1280} height={720} fill={CREAM} />
      {/* một hình tròn rơi xuống, nảy, rồi dẹt ra thành ngọn đồi */}
      <S k={pop(t, 0.35, 0.5)} x={640} y={lerp(300, 1250, out(seg(t, 0.9, 1.35)))}><circle r={lerp(90, 900, out(seg(t, 0.9, 1.35)))} fill={MINT} /></S>
      <S k={pop(t, 1.3)} x={1040} y={150}><circle r={70} fill={YEL} /></S>
      <S k={pop(t, 1.42)} x={300} y={170}><path d={cloud(0, 0, 220)} fill="#fff" /></S>
      {/* làng: nhà, cây, tre, hòm thư bật lên lệch nhau 3 khung */}
      <S k={pop(t, 1.54)} x={880} y={520}><rect x={-110} y={-120} width={220} height={120} fill={ORANGE} /><path d="M-140,-120L0,-220L140,-120Z" fill={NAVY} /><rect x={-30} y={-80} width={60} height={80} fill={NAVY} /><rect x={50} y={-90} width={40} height={40} fill={YEL} /></S>
      <S k={pop(t, 1.66)} x={1120} y={540}><rect x={-10} y={-90} width={20} height={90} fill={NAVY} /><circle cy={-130} r={70} fill={BLUE} /><circle cx={-40} cy={-90} r={40} fill={BLUE} /></S>
      <S k={pop(t, 1.78)} x={170} y={560}>{[0, 1, 2].map((i) => <g key={i} transform={`translate(${i * 34},0) rotate(${-6 + i * 6})`}><rect x={-6} y={-230 + i * 30} width={12} height={230 - i * 30} fill={NAVY} /><path d={`M0,${-200 + i * 30}q50,-40 90,-10q-50,-10 -90,10ZM0,${-150 + i * 30}q-50,-40 -90,-10q50,-10 90,10Z`} fill="#17B383" /></g>)}</S>
      <S k={pop(t, 1.9)} x={640} y={560}><rect x={-8} y={-90} width={16} height={90} fill={NAVY} /><path d={rr(-46, -150, 92, 66, 14)} fill={PINK} /><rect x={-26} y={-126} width={52} height={8} fill={NAVY} /></S>

      {/* người đưa thư: thân người và xe đều là hình cơ bản */}
      {t >= 2.6 && (
        <g transform={`translate(${bx},560)`}>
          {[-70, 70].map((wx) => <g key={wx} transform={`translate(${wx},-46) rotate(${spin})`}><circle r={46} fill={NAVY} /><circle r={30} fill={CREAM} /><rect x={-3} y={-44} width={6} height={88} fill={NAVY} /><rect x={-44} y={-3} width={88} height={6} fill={NAVY} /></g>)}
          <path d="M-70,-46L-10,-120H60L70,-46M-10,-120L20,-46" stroke={BLUE} strokeWidth={12} fill="none" strokeLinejoin="round" strokeLinecap="round" />
          {/* hai chân đạp theo vòng quay bánh xe, một tay cầm ghi đông */}
          {[0, 1].map((i) => { const a = ((spin * 0.6 + i * 180) * Math.PI) / 180, px = 20 + Math.cos(a) * 22, py = -46 + Math.sin(a) * 22; return <g key={i}><path d={`M0,-124L${px + 24},${(py - 124) / 2 - 6}L${px},${py}`} stroke={i ? NAVY : "#34349A"} strokeWidth={15} fill="none" strokeLinecap="round" strokeLinejoin="round" /><rect x={px - 14} y={py - 4} width={30} height={10} rx={5} fill={i ? YEL : "#D9A51E"} /></g>; })}
          <g transform={`rotate(${stop * 9} 0 -120) scale(${1 + stop * 0.06},${1 - stop * 0.06})`}>
            <rect x={-66} y={-176} width={44} height={50} rx={8} fill={YEL} />
            <rect x={-26} y={-200} width={52} height={84} rx={20} fill={NAVY} /><circle cx={0} cy={-232} r={30} fill="#FFCFA8" /><path d="M-34,-240a34,30 0 0 1 68,0Z" fill={BLUE} /><rect x={20} y={-246} width={36} height={10} rx={5} fill={BLUE} />
            <path d="M6,-178L62,-124" stroke="#FFCFA8" strokeWidth={13} strokeLinecap="round" />
          </g>
          {ride < 1 && [0, 1, 2].map((i) => <rect key={i} x={-190 - i * 40} y={-150 + i * 40} width={60 - i * 10} height={8} rx={4} fill={NAVY} opacity={0.3} />)}
        </g>
      )}

      {/* mảng màu loang ra từ phong thư thành nền mới */}
      {wipe1 > 0 && <circle cx={640} cy={330} r={1000 * wipe1} fill={BLUE} />}
      {t >= 4.6 && t < 8 && Array.from({ length: 14 }, (_, i) => <circle key={i} cx={rnd(i) * 1280} cy={rnd(i + 20) * 720} r={6 + rnd(i + 3) * 12} fill="#fff" opacity={0.12 * wipe1} />)}

      {t >= 3.6 && wipe2 < 1 && (
        <g transform={`translate(${ex},${ey + 150 * wipe1}) scale(${es}) rotate(${lerp(-24, 0, fly)})`}>
          {open > 0.5 && <path d={`M-170,-100L0,${lerp(30, -210, open)}L170,-100Z`} fill="#D6CFFF" />}
          {/* tờ giấy báo trượt lên khỏi phong thư */}
          {up > 0 && (
            <g transform={`translate(0,${lerp(0, -236, up)})`}>
              <rect x={-150} y={-120} width={300} height={220} rx={10} fill="#fff" />
              <UttLogo x={-128} y={-104} w={56} fill={ORANGE} />
              <text className="geo" x={-60} y={-80} fontSize={17} fontWeight={900} fill={NAVY}>ĐH CÔNG NGHỆ GTVT</text>
              {[0, 1, 2].map((i) => <rect key={i} x={-128} y={-40 + i * 24} width={[256, 210, 170][i] * out(seg(t, 5.75 + i * 0.1, 6 + i * 0.1))} height={9} rx={4.5} fill="#C9CCF5" />)}
              <text className="geo" x={-128} y={62} fontSize={25} fontWeight={900} fill={BLUE} opacity={seg(t, 6.05, 6.15)}>TRÚNG TUYỂN</text>
              <g transform={`translate(118,52) scale(${pop(t, 6.1, 0.3)})`}><circle r={22} fill={MINT} /><path d="M-12,0L-3,10L13,-9" stroke={NAVY} strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - seg(t, 6.15, 6.4)} /></g>
            </g>
          )}
          <path d={rr(-170, -100, 340, 220, 14)} fill={up > 0 ? "#E9E4FF" : "#fff"} />
          <path d="M-170,120L0,-10L170,120Z" fill="#fff" /><path d="M-170,-86L-40,20L-170,120ZM170,-86L40,20L170,120Z" fill="#F4F1FF" />
          {/* nắp thư lật lên */}
          {open <= 0.5 && <path d={`M-170,-100L0,${lerp(30, -210, open)}L170,-100Z`} fill={ORANGE} />}
          {open < 0.5 && <circle cy={8} r={22} fill={NAVY} />}
        </g>
      )}
      {/* hoa giấy hình học bắn ra khi thấy chữ "trúng tuyển" */}
      {t >= 6.9 && t < 8 && Array.from({ length: 22 }, (_, i) => {
        const k = clamp((t - 6.9) / 1.2), a = (i / 22) * Math.PI * 2 + rnd(i), d = 230 + out(k) * (60 + rnd(i + 4) * 260), c = [YEL, MINT, PINK, ORANGE, "#fff"][i % 5];
        const x = 640 + Math.cos(a) * d, y = 280 + Math.sin(a) * d * 0.8 + k * k * 160, r = 10 + rnd(i + 9) * 10;
        return i % 3 === 0 ? <circle key={i} cx={x} cy={y} r={r * (1 - k * 0.4)} fill={c} /> : i % 3 === 1 ? <rect key={i} x={x - r} y={y - r} width={2 * r} height={2 * r} fill={c} transform={`rotate(${k * 300 + i * 30} ${x} ${y})`} /> : <path key={i} d={`M${x},${y - r}L${x + r},${y + r}H${x - r}Z`} fill={c} transform={`rotate(${k * 200} ${x} ${y})`} />;
      })}

      {/* mảng cam cuối: tên trường và Phú nhảy lên */}
      {wipe2 > 0 && (
        <g>
          <circle cx={640} cy={360} r={1000 * wipe2} fill={ORANGE} />
          <S k={pop(t, 7.75, 0.45)} x={400} y={590}><ellipse rx={90} ry={16} fill={NAVY} opacity={0.25} /></S>
          {t >= 7.75 && <g transform={`translate(400,560) scale(${pop(t, 7.75, 0.45)}) translate(-400,-560)`}><SkinCtx.Provider value={FLAT}><Puppet p={phu} look={{ ...PHU.teen, shirt: "#fff", bag: true }} shadow={false} /></SkinCtx.Provider></g>}
          {/* thẻ cuối vẫn sống: hoa giấy hình học rơi chậm, biểu trưng thở nhẹ */}
          {t >= 8 && Array.from({ length: 12 }, (_, i) => { const y = ((t - 8) * (60 + rnd(i) * 50) + rnd(i + 5) * 760) % 760 - 20, x = 40 + rnd(i + 2) * 1200 + Math.sin(t * 1.5 + i) * 16, r = 8 + rnd(i + 9) * 8, c = [YEL, MINT, PINK, "#fff"][i % 4]; return i % 2 ? <circle key={i} cx={x} cy={y} r={r} fill={c} opacity={0.85} /> : <rect key={i} x={x - r} y={y - r} width={2 * r} height={2 * r} fill={c} opacity={0.85} transform={`rotate(${t * 90 + i * 40} ${x} ${y})`} />; })}
          <S k={pop(t, 7.62, 0.45) * (1 + 0.02 * Math.sin(t * 3))} x={830} y={270}><UttLogo x={-120} y={-56} w={240} fill="#fff" /></S>
          <S k={pop(t, 7.72, 0.45)} x={830} y={400}><text className="geo" textAnchor="middle" fontSize={40} fontWeight={900} fill={NAVY}>ĐẠI HỌC CÔNG NGHỆ</text><text className="geo" textAnchor="middle" y={50} fontSize={40} fontWeight={900} fill={NAVY}>GIAO THÔNG VẬN TẢI</text></S>
          <S k={pop(t, 7.84, 0.45)} x={830} y={520}><path d={rr(-170, -34, 340, 68, 34)} fill={NAVY} /><text className="geo" textAnchor="middle" y={11} fontSize={28} fontWeight={700} fill="#fff">Khoá 2022 · CNTT</text></S>
        </g>
      )}
    </g>
  );
};
