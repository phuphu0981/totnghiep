// 14 · Sticker Explainer — "Để có một tấm bằng, cần những gì?": bốn bảng số liệu trên một tấm bìa lớn.
// Mọi vật là hình dán: viền trắng dày 10, bóng đổ mềm, bật ra có vượt đà. Máy quay trượt giữa các bảng trên cùng một mặt phẳng lớn
// rồi lùi ra thấy tất cả. Số liệu chính xác: cột cao đúng tỉ lệ, số đếm lên rồi dừng ở giá trị thật.
import { POSE, back, clamp, lerp, seg, type Pose } from "../motion.ts";
import { Puppet, SkinCtx, UttLogo, rr, star, type Skin } from "../paper.tsx";
import { PHU } from "./cast.ts";
import type { Scene } from "./index.tsx";

const BG = "#E3E9F2", NAVY = "#1B2A4A", BLUE = "#2F6BFF", ORANGE = "#F69322", MINT = "#5B8CFF", PINK = "#3D5488", YEL = "#FFC83D";
const glide = (u: number) => 1 - (1 - clamp(u)) ** 4;
const pop = (t: number, at: number) => back(seg(t, at, at + 0.3));
const STK: Skin = { mode: "ink", line: NAVY, w: 2.6, ink: NAVY };

// hình dán: vẽ ba lần cùng một hình (bóng, viền trắng, hình thật), không cần bộ lọc
function St({ x, y, k = 1, rot = 0, children }: { x: number; y: number; k?: number; rot?: number; children: React.ReactNode }) {
  if (k <= 0) return null;
  return (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${k})`}>
      <g className="st-sh" transform="translate(5,9)">{children}</g><g className="st-edge">{children}</g>{children}
    </g>
  );
}
const Txt = ({ x = 0, y = 0, s = 28, w = 700, c = NAVY, a = "middle", children }: { x?: number; y?: number; s?: number; w?: number; c?: string; a?: "start" | "middle" | "end"; children: React.ReactNode }) => <text className="geo" x={x} y={y} fontSize={s} fontWeight={w} fill={c} textAnchor={a}>{children}</text>;
// đường dẫn chú thích: nét đứt mọc dần, đầu có chấm
const Lead = ({ t, at, d, x, y }: { t: number; at: number; d: string; x: number; y: number }) => (t < at ? null : <g><path d={d} fill="none" stroke={NAVY} strokeWidth={3} strokeLinecap="round" pathLength={1} strokeDasharray="0.03 0.03" strokeDashoffset={0} clipPath={undefined} opacity={seg(t, at, at + 0.25)} /><circle cx={x} cy={y} r={6} fill={NAVY} opacity={seg(t, at + 0.15, at + 0.3)} /></g>);

const BARS: [string, number, string][] = [["Tiểu học", 5, BLUE], ["THCS", 4, MINT], ["THPT", 3, PINK], ["Đại học", 4, ORANGE]];
const SUBJ: [string, string][] = [["Giải tích", BLUE], ["Cấu trúc dữ liệu", MINT], ["Cơ sở dữ liệu", PINK], ["Mạng máy tính", YEL], ["Lập trình C", ORANGE], ["Lập trình Web", BLUE], ["Quân sự", MINT], ["Đồ án tốt nghiệp", PINK]];
// máy quay: [giây bắt đầu trượt, tâm x, tâm y, bề rộng khung]
const CAM: [number, number, number, number][] = [[-1, 640, 360, 1280], [2.7, 2040, 360, 1280], [4.9, 2040, 1160, 1280], [6.9, 640, 1160, 1280], [9.4, 1340, 760, 2860]];

export const Sticker: Scene = ({ t }) => {
  let cam = CAM[0].slice(1);
  for (let i = 1; i < CAM.length; i++) { const u = glide(seg(t, CAM[i][0], CAM[i][0] + 0.7)); cam = cam.map((v, j) => (j === 2 ? Math.exp(lerp(Math.log(v), Math.log(CAM[i][3]), u)) : lerp(v, CAM[i][j + 1], u))); }
  const k = 1280 / cam[2], all = seg(t, 9.4, 10.1), tb = t + 0.7, ta = t < 1.2 ? t : 1.6 + (t - 1.2) * 1.22; // bảng A chạy nhanh hơn, bảng B và C sớm hơn 0,7 giây, nhường thời gian cho bảng D
  const phu: Pose = { ...POSE, x: 0, y: 150, s: 1.1, face: "proud", aR: [118, 30], hr: Math.sin(t * 1.5) * 3 };
  const fail = t >= 8.3 && t < 8.9, shake = fail ? Math.sin(t * 70) * 5 : 0;
  return (
    <g>
      <defs><pattern id="st-grid" width="40" height="40" patternUnits="userSpaceOnUse"><circle cx="20" cy="20" r="2" fill="#B9C4D6" /></pattern></defs>
      <rect width={1280} height={720} fill={BG} />
      <g transform={`translate(640,360) scale(${k}) translate(${-cam[0]},${-cam[1]})`}>
        <rect x={-800} y={-600} width={4300} height={2800} fill="url(#st-grid)" />

        {/* ---- bảng A: câu hỏi và các món cần có */}
        <g>
          <St x={380} y={110} k={pop(t, 0.3)} rot={-2}><path d={rr(-330, -62, 660, 124, 22)} fill={NAVY} /><Txt y={-10} s={40} w={900} c="#fff">Để có một tấm bằng,</Txt><Txt y={38} s={40} w={900} c={YEL}>cần những gì?</Txt></St>
          <St x={640} y={380} k={pop(t, 0.7)}>
            <circle r={150} fill="#fff" /><circle r={132} fill="#CFE0FF" />
            <SkinCtx.Provider value={STK}><Puppet p={phu} look={{ ...PHU.adult, gown: true, cap: true }} shadow={false} /></SkinCtx.Provider>
          </St>
          {([[270, 330, "1 chiếc mũ", -8, "M400,350Q460,340 500,372", 500, 372], [1010, 290, "1 ba lô sờn vai", 7, "M900,310Q830,320 786,350", 786, 350], [230, 570, "vài trăm cây bút", 5, "M352,560Q430,540 498,478", 498, 478], [1040, 560, "cơm mẹ nấu", -6, "M930,548Q850,530 786,470", 786, 470], [640, 652, "vé xe buýt tháng", 0, "", 0, 0]] as [number, number, string, number, string, number, number][]).map(([x, y, label, rot, lead, lx, ly], i) => (
            <g key={label}>
              {lead && <Lead t={ta} at={1.75 + i * 0.22} d={lead} x={lx} y={ly} />}
              <St x={x} y={y} k={pop(ta, 1.6 + i * 0.22)} rot={rot}>
                {i === 0 && <g><path d="M-70,-20L0,-52L70,-20L0,12Z" fill={NAVY} /><path d="M-40,-6V26Q0,48 40,26V-6L0,12Z" fill="#2F4270" /><path d="M0,-20L56,-8V30" fill="none" stroke={YEL} strokeWidth={6} strokeLinecap="round" /><circle cx={56} cy={36} r={9} fill={YEL} /></g>}
                {i === 1 && <g><path d={rr(-48, -50, 96, 104, 26)} fill={ORANGE} /><path d={rr(-30, -6, 60, 40, 10)} fill="#D97A12" /><path d="M-24,-50Q0,-86 24,-50" fill="none" stroke="#D97A12" strokeWidth={10} strokeLinecap="round" /></g>}
                {i === 2 && <g transform="rotate(-36)"><rect x={-70} y={-13} width={104} height={26} fill={YEL} /><path d="M34,-13L70,0L34,13Z" fill="#FFE2B0" /><path d="M58,-5L70,0L58,5Z" fill={NAVY} /><rect x={-88} y={-13} width={18} height={26} rx={5} fill={PINK} /></g>}
                {i === 3 && <g><path d="M-62,-6H62Q56,54 0,54Q-56,54 -62,-6Z" fill={BLUE} /><path d="M-52,-8Q-30,-52 0,-44Q34,-56 52,-8Z" fill="#fff" /><path d="M-10,-58q8,-12 0,-24M14,-60q8,-12 0,-24" fill="none" stroke={NAVY} strokeWidth={4} strokeLinecap="round" opacity={0.5} /></g>}
                {i === 4 && <g><path d={rr(-112, -34, 224, 68, 12)} fill={MINT} /><Txt y={-4} s={17} w={900} c="#fff">VÉ THÁNG · XE BUÝT</Txt><Txt y={20} s={15} w={500} c="#fff">Hà Đông ⇄ Triều Khúc</Txt></g>}
              </St>
              {i < 4 && <g opacity={seg(ta, 1.8 + i * 0.22, 2 + i * 0.22)}><Txt x={x} y={y + 92} s={22}>{label}</Txt></g>}
            </g>
          ))}
        </g>

        {/* ---- bảng B: 16 năm đi học, cột cao đúng 70 đơn vị mỗi năm */}
        <g transform="translate(1400,0)">
          <St x={340} y={96} k={pop(tb, 3.6)} rot={-2}><path d={rr(-270, -44, 540, 88, 20)} fill={NAVY} /><Txt y={14} s={40} w={900} c="#fff">Đi học bao nhiêu năm?</Txt></St>
          <g opacity={seg(tb, 3.7, 3.9)}>
            {[0, 1, 2, 3, 4, 5].map((v) => <g key={v}><path d={`M190,${600 - v * 70}H930`} stroke="#B9C4D6" strokeWidth={v ? 2 : 4} strokeDasharray={v ? "4 8" : undefined} /><Txt x={170} y={608 - v * 70} s={20} w={500} a="end">{v}</Txt></g>)}
            <Txt x={170} y={222} s={16} w={500} a="end">năm</Txt>
          </g>
          {BARS.map(([name, v, c], i) => {
            const g = glide(seg(tb, 3.9 + i * 0.3, 4.6 + i * 0.3)), h = v * 70 * g, x = 250 + i * 175;
            return (
              <g key={name}>
                <St x={x + 55} y={600} k={g > 0 ? 1 : 0}><path d={rr(-55, -h, 110, h + 12, 14)} fill={c} /></St>
                <rect x={x - 4} y={600} width={118} height={16} fill={BG} />
                <path d="M190,600H930" stroke={NAVY} strokeWidth={4} />
                <Txt x={x + 55} y={600 - h - 22} s={40} w={900} c={c}>{Math.round(v * g)}</Txt>
                <Txt x={x + 55} y={640} s={22}>{name}</Txt>
              </g>
            );
          })}
          <St x={1080} y={380} k={pop(tb, 5.0)} rot={5}>
            <circle r={112} fill={YEL} /><Txt y={-34} s={22}>5 + 4 + 3 + 4</Txt><Txt y={34} s={84} w={900}>{Math.round(16 * glide(seg(tb, 5, 5.5)))}</Txt><Txt y={70} s={24}>năm</Txt>
          </St>
        </g>

        {/* ---- bảng C: quãng đường 21 km */}
        <g transform="translate(1400,800)">
          <St x={300} y={96} k={pop(tb, 5.9)} rot={-2}><path d={rr(-230, -44, 460, 88, 20)} fill={NAVY} /><Txt y={14} s={40} w={900} c="#fff">Đi xa bao nhiêu?</Txt></St>
          <St x={640} y={400} k={pop(tb, 5.9)}>
            <path d={rr(-430, -210, 860, 420, 30)} fill="#F4F7EC" />
            <path d="M-320,-210q-40,120 20,210t-10,210h-60q60,-110 0,-210t-20,-210Z" fill="#A9D3F5" /><path d="M250,-210q30,100 -10,200t30,220h46q-50,-120 -6,-220t0,-200Z" fill="#A9D3F5" />
            <path d={rr(-200, -150, 120, 80, 14) + rr(40, 60, 150, 90, 14) + rr(-120, 80, 100, 70, 14)} fill="#D5EBC8" />
          </St>
          {tb >= 6.1 && (
            <g transform="translate(640,400)">
              <path d="M-360,120C-300,60 -260,40 -200,20S-60,-20 20,-60S180,-120 250,-130S330,-150 370,-160" fill="none" stroke={ORANGE} strokeWidth={10} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - glide(seg(tb, 6.1, 7.2))} />
              <path d="M-360,120C-300,60 -260,40 -200,20S-60,-20 20,-60S180,-120 250,-130S330,-150 370,-160" fill="none" stroke="#fff" strokeWidth={3} strokeDasharray="2 16" strokeLinecap="round" opacity={seg(tb, 7.1, 7.3)} />
            </g>
          )}
          {([[280, 520, "Phương Nhị", BLUE, 6.0], [1010, 240, "54 Triều Khúc", ORANGE, 7.1]] as [number, number, string, string, number][]).map(([x, y, name, c, at]) => (
            <St key={name} x={x} y={y} k={pop(tb, at)}><path d="M0,0C-40,-50 -46,-70 -46,-92A46,46 0 0 1 46,-92C46,-70 40,-50 0,0Z" fill={c} /><circle cy={-92} r={18} fill="#fff" /><path d={rr(-100, 16, 200, 44, 22)} fill="#fff" /><Txt y={46} s={22}>{name}</Txt></St>
          ))}
          <St x={660} y={300} k={pop(tb, 6.6)} rot={-4}><path d={rr(-120, -56, 240, 112, 26)} fill={NAVY} /><Txt y={22} s={64} w={900} c="#fff">{Math.round(21 * glide(seg(tb, 6.6, 7.2)))} km</Txt></St>
          {[["sông Đáy", 330, 232], ["sông Nhuệ", 905, 600]].map(([n, x, y]) => <g key={n} opacity={seg(tb, 6.2, 6.5)}><Txt x={x as number} y={y as number} s={17} w={500} c="#4A7FB5">{n}</Txt></g>)}
        </g>

        {/* ---- bảng D: các môn học, một môn phải thi lại */}
        <g transform="translate(0,800)">
          <St x={300} y={96} k={pop(t, 7.1)} rot={-2}><path d={rr(-240, -44, 480, 88, 20)} fill={NAVY} /><Txt y={14} s={37} w={900} c="#fff">Qua bao nhiêu môn?</Txt></St>
          {SUBJ.map(([name, c], i) => {
            const x = 220 + (i % 4) * 280, y = 300 + Math.floor(i / 4) * 230, isC = i === 4, at = 7.3 + i * 0.08, ok = isC ? t >= 8.9 : t >= at + 0.3;
            return (
              <St key={name} x={x + (isC ? shake : 0)} y={y} k={pop(t, at)} rot={isC && fail ? -4 : (i % 3) - 1}>
                <path d={rr(-116, -86, 232, 172, 26)} fill={isC && fail ? "#FF4D4D" : c} />
                <Txt y={-30} s={name.length > 13 ? 21 : 25} w={900} c={c === YEL && !(isC && fail) ? NAVY : "#fff"}>{name}</Txt>
                {isC && fail && <Txt y={30} s={38} w={900} c="#fff">TRƯỢT</Txt>}
                {ok && <g transform={`translate(0,30) scale(${pop(t, isC ? 8.9 : at + 0.3)})`}><circle r={30} fill="#fff" /><path d="M-13,1L-4,11L15,-10" fill="none" stroke={isC ? ORANGE : MINT} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" /></g>}
                {isC && t >= 8.9 && <g transform={`translate(78,-76) rotate(12) scale(${pop(t, 9)})`}><path d={rr(-66, -22, 132, 44, 22)} fill={NAVY} /><Txt y={8} s={20} w={900} c={YEL}>thi lại ×1</Txt></g>}
                {i === 6 && ok && <g transform={`translate(84,-70) scale(${pop(t, 9.05)})`}><path d={star(0, 0, 30)} fill={YEL} /><Txt y={7} s={19} w={900}>2</Txt></g>}
              </St>
            );
          })}
        </g>

        {/* ---- lùi ra: con số chốt nằm giữa bốn bảng */}
        <St x={1270} y={720} k={back(seg(t, 10, 10.35)) * 0.95 * (1 + 0.025 * Math.sin(t * 4))} rot={-5 + Math.sin(t * 2) * 1.5}>
          <path d={star(0, 0, 170, 14)} fill={ORANGE} /><circle r={128} fill="#fff" />
          <Txt y={32} s={128} w={900} c={ORANGE}>22</Txt><Txt y={72} s={24} w={900}>NĂM</Txt>
          <path d={rr(-190, 96, 380, 60, 14)} fill={NAVY} /><Txt y={136} s={26} w={900} c="#fff">cho một tấm bằng</Txt>
          <g transform="translate(0,-92)"><UttLogo x={-28} y={-12} w={56} fill={NAVY} /></g>
        </St>
        {/* nét nối bốn bảng thành một vòng */}
        <path d="M1180,360H1500M2040,640V900M1500,1160H1180M640,900V640" stroke={NAVY} strokeWidth={5} strokeDasharray="2 18" strokeLinecap="round" opacity={all * 0.6} />
      </g>
    </g>
  );
};
