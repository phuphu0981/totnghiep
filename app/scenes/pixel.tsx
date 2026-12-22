// 13 · Pixel Art — những năm ở UTT
import { POSE, back, clamp, lerp, seg, track, twos, type Pose } from "../motion.ts";
import { C, cloud, Puppet, SkinCtx, UttLogo, ell, star, type Look, type Skin } from "../paper.tsx";
import { BUD, PHU } from "./cast.ts";

// ================= 8. Những năm ở UTT — style Pixel RPG: kể như một trò chơi kể. Hộp thoại, nhạc nhận đồ,
// màn đánh trùm "Môn Lập Trình C", thanh máu, bảng xếp hạng. Hình đi qua bộ lọc ô vuông, chữ là chữ điểm ảnh.
const NIGHT = "#1B1F3B", PXL = "#F4F1E6";
const PIX: Skin = { mode: "ink", line: "#1A1A2E", w: 6, eye: "block", cheek: "none", flat: true }; // mắt là ô vuông cho khỏi vỡ khi khảm ô
function Dialog({ t, at, end, lines }: { t: number; at: number; end: number; lines: string[] }) {
  if (t < at || t >= end) return null;
  let n = Math.floor((t - at) * 90);
  return (
    <g>
      <rect x={130} y={462} width={1020} height={126} fill={NIGHT} stroke={PXL} strokeWidth={6} />
      <rect x={142} y={474} width={996} height={102} fill="none" stroke="#7C83C4" strokeWidth={3} />
      {lines.map((l, i) => { const s = l.slice(0, Math.max(0, n)); n -= l.length; return <text key={i} className="pixel" x={170} y={518 + i * 44} fontSize={44} fill={PXL}>{s}</text>; })}
      {Math.floor(t * 3) % 2 === 0 && <path d="M1096,548h24l-12,14Z" fill={PXL} />}
    </g>
  );
}
function Bar({ x, y, name, v, c }: { x: number; y: number; name: string; v: number; c: string }) {
  return (
    <g>
      <rect x={x} y={y} width={380} height={74} fill={NIGHT} stroke={PXL} strokeWidth={5} />
      <text className="pixel" x={x + 16} y={y + 32} fontSize={34} fill={PXL}>{name}</text>
      <rect x={x + 16} y={y + 42} width={348} height={18} fill="#3A3F66" /><rect x={x + 16} y={y + 42} width={348 * clamp(v)} height={18} fill={c} />
    </g>
  );
}
export function Pixel({ t }: { t: number }) {
  const tw = twos(t), beat = t < 4.5 ? 0 : t < 9.5 ? 1 : 2, ph = Math.floor(tw * 6) % 2 ? 1 : -1;
  const runPose = (p: Pose, k: number): Pose => ({ ...p, r: 8, lL: 40 * ph * k, lR: -40 * ph * k, aL: [-50 * ph * k, 70], aR: [50 * ph * k, 70], lift: Math.abs(Math.sin(tw * 9.4)) * 10 });
  const look: Look = { ...PHU.adult, badge: t >= 1.4, helmet: t >= 9.5, medal: t >= 11.6 };
  const hit = t >= 7 && t < 7.6, cHp = 1 - seg(t, 7, 7.6), fall = seg(t, 7.6, 8.3);
  let phu: Pose, bud: Pose;
  if (beat === 0) {
    phu = track(t, [[0, { x: 560, y: 430 }], [1.4, { face: "wow", hop: 30 }], [1.9, { face: "huh", hr: -8 }]]);
    bud = track(t, [[0, { x: 720, y: 430, dir: -1 }], [0.6, { aR: [95, 0], face: "talk" }], [2.2, { face: "grin", aR: [132, -12] }], [2.6, { hop: 30 }], [3.2, { hop: 30 }]]);
  } else if (beat === 1) {
    phu = track(t, [[0, { x: 330, y: 440, s: 1.25 }], [4.8, { face: "wow", x: 300 }], [5.4, { face: "sad", r: 90, x: 300, y: 452, d: 0.25 }], [6.4, { r: 0, x: 330, y: 440, hop: 50, face: "huh" }], [7, { x: 470, face: "talk", aR: [95, 0], d: 0.15 }], [7.5, { x: 330 }], [7.7, { face: "grin", aR: [132, -12], aL: [150, 10] }], [8.2, { hop: 40 }], [8.8, { hop: 40 }]]);
    bud = track(t, [[0, { x: 150, y: 470, s: 1.05, face: "wow" }], [5.4, { face: "sad" }], [7.7, { face: "grin", hop: 40, aR: [132, -12] }], [8.5, { hop: 40 }]]);
  } else {
    phu = runPose(track(t, [[0, { x: 640, y: 430 }], [11.6, { face: "wow" }], [12, { face: "grin" }]]), 1);
    bud = runPose(track(t, [[0, { x: 360, y: 430, face: "talk" }]]), -1);
  }
  const scroll = (n: number, sp: number, w: number) => ((n * w - t * sp) % (w * 18) + w * 18) % (w * 18) - w;
  return (
    <g>
      <g filter="url(#pixel)">
        <SkinCtx.Provider value={PIX}>
          {beat === 0 && (
            <g>
              <rect width={1280} height={720} fill="#7DB36B" />
              {Array.from({ length: 60 }, (_, i) => <rect key={i} x={(i * 173) % 1280} y={(i * 97) % 720} width={40} height={40} fill="#6CA35C" />)}
              <rect y={410} width={1280} height={60} fill="#D8C48A" />
              <rect x={820} y={120} width={380} height={290} fill="#C9CED6" stroke="#1A1A2E" strokeWidth={8} />
              <rect x={824} y={124} width={372} height={40} fill={C.orange} /><UttLogo x={940} y={176} w={140} />
              <rect x={960} y={290} width={100} height={120} fill="#5B6B8C" />
              {[850, 1090].map((x) => <rect key={x} x={x} y={170} width={80} height={80} fill="#8FB8D8" />)}
              <rect x={120} y={200} width={90} height={210} fill="#6B4A2E" /><rect x={60} y={90} width={210} height={170} fill="#3E8A4A" />
            </g>
          )}
          {beat === 1 && (
            <g>
              <rect width={1280} height={720} fill="#2A2350" />
              {Array.from({ length: 12 }, (_, i) => <rect key={i} y={i * 60} width={1280} height={30} fill={i % 2 ? "#332A60" : "#2A2350"} />)}
              <path d={ell(330, 450, 230, 40) + ell(930, 400, 250, 44)} fill="#453A80" />
              <g transform={`translate(${930 + (hit ? Math.sin(t * 80) * 14 : 0)},${290 + fall * 500}) rotate(${fall * 70})`}>
                <text className="sfx" textAnchor="middle" y={90} fontSize={300} fill={hit && Math.floor(t * 20) % 2 ? PXL : "#E4572E"} stroke="#1A1A2E" strokeWidth={14} paintOrder="stroke">C</text>
                <path d="M-62,-52 l40,18 M30,-34 l40,-18" stroke="#1A1A2E" strokeWidth={12} /><rect x={-48} y={-30} width={22} height={22} fill={PXL} /><rect x={36} y={-30} width={22} height={22} fill={PXL} />
                {[0, 1, 2].map((i) => { const a = t * 2.4 + i * 2.1; return <text key={i} className="pixel" x={Math.cos(a) * 190} y={Math.sin(a) * 120 + 20} fontSize={90} fill="#FFD23F">*</text>; })}
              </g>
              {t >= 4.8 && t < 5.4 && [0, 1, 2].map((i) => <text key={i} className="pixel" x={lerp(820, 380, seg(t, 4.8 + i * 0.1, 5.3 + i * 0.1))} y={330 + i * 40} fontSize={80} fill="#FFD23F">**p</text>)}
            </g>
          )}
          {beat === 2 && (
            <g>
              <rect width={1280} height={720} fill="#8FC7E8" />
              {[120, 520, 980].map((x, i) => <path key={x} d={cloud(((x - t * 40) % 1500 + 1500) % 1500 - 100, 110 + i * 40, 200)} fill={PXL} />)}
              <rect y={300} width={1280} height={110} fill="#6CA35C" />
              <rect y={410} width={1280} height={310} fill="#C98B5A" />
              {Array.from({ length: 18 }, (_, i) => <rect key={i} x={scroll(i, 700, 80)} y={446} width={44} height={10} fill={PXL} />)}
              {t > 10.6 && t < 12.2 && <g transform={`translate(${lerp(1400, -200, seg(t, 10.6, 12.2))},0)`}><rect x={0} y={180} width={16} height={250} fill={PXL} /><rect x={16} y={180} width={150} height={60} fill="#E4572E" /></g>}
              <Puppet p={runPose({ ...POSE, x: lerp(900, 1010, seg(t, 9.5, 12)), y: 430 }, 1)} look={{ age: "adult", shirt: C.grey, pants: "#4A4440", helmet: true }} />
            </g>
          )}
          <Puppet p={bud} look={{ ...BUD, age: "adult", helmet: beat === 2 }} />
          <Puppet p={phu} look={look} />
          {t >= 1.4 && t < 4.5 && <path d={star(phu.x + 10, 180 - Math.sin(seg(t, 1.4, 1.8) * Math.PI) * 40, 34)} fill="#FFD23F" stroke="#1A1A2E" strokeWidth={6} />}
        </SkinCtx.Provider>
      </g>
      {beat === 1 && <><Bar x={40} y={74} name="PHÚ" v={t < 5.4 ? 1 : t < 6.4 ? 0.02 : 0.45} c="#6FD38A" /><Bar x={860} y={74} name="MÔN LẬP TRÌNH C" v={cHp} c="#E4572E" /></>}
      {beat === 2 && t >= 11.6 && <g transform={`translate(1080,128) scale(${back(seg(t, 11.6, 11.85)) * 0.8})`}><rect x={-150} y={-60} width={300} height={120} fill={NIGHT} stroke="#FFD23F" strokeWidth={6} /><text className="pixel" textAnchor="middle" y={22} fontSize={78} fill="#FFD23F">HẠNG 2</text></g>}
      <Dialog t={t} at={1.4} end={4.5} lines={["Phú nhận được [CHỨC LỚP TRƯỞNG]!", "Phú không hiểu chuyện gì vừa xảy ra."]} />
      <Dialog t={t} at={4.5} end={5.4} lines={["MÔN C tung chiêu CON TRỎ **p!"]} />
      <Dialog t={t} at={5.4} end={6.75} lines={["Phú chịu 9999 sát thương.", "Kết quả: THI LẠI."]} />
      <Dialog t={t} at={6.75} end={7.8} lines={["Phú dùng HỌC LẠI TỪ ĐẦU!"]} />
      <Dialog t={t} at={7.8} end={9.5} lines={["MÔN LẬP TRÌNH C gục ngã. QUA MÔN!", "Phú nhận được 3 tín chỉ."]} />
      <Dialog t={t} at={12} end={15.1} lines={["CHẠY VŨ TRANG: Phú về NHÌ.", "Chính Phú cũng thấy ảo."]} />
      {/* màn hình đèn hình: dòng quét, tối góc, một vệt sáng trôi xuống */}
      <defs>
        <pattern id="px-scan" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="2" fill="#000" opacity="0.2" /></pattern>
        <radialGradient id="px-vig" r="0.75"><stop offset="0.62" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.5" /></radialGradient>
      </defs>
      <rect width={1280} height={720} fill="url(#px-scan)" /><rect width={1280} height={720} fill="url(#px-vig)" />
      <rect y={((t * 160) % 900) - 90} width={1280} height={70} fill="#fff" opacity={0.04} />
      <g className="pixel" fill="#fff" fontSize={30}><text x={36} y={50} opacity={0.85}>{["1-1  NHẬP HỌC", "1-2  TRÙM LẬP TRÌNH C", "1-3  QUÂN SỰ"][beat]}</text><text x={1244} y={50} textAnchor="end" opacity={0.85}>TÍN CHỈ ×{String(Math.min(140, Math.floor(t * 9.4))).padStart(3, "0")}</text></g>
    </g>
  );
}

