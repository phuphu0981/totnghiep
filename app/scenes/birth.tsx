// 01 · Collage / Cut-out — làng Phương Nhị
import { along, back, head, rnd, seg, track } from "../motion.ts";
import { Bubble, C, Impact, Label, Part, Patch, Pin, Puppet, Scissors, ell, poly, rr } from "../paper.tsx";
import { PHU } from "./cast.ts";

// ---- bản đồ in kiểu khắc đồng
function Grat({ w }: { w: number }) {
  return (
    <g stroke={C.ink} strokeWidth={1} strokeDasharray="3 9" opacity={0.55}>
      {Array.from({ length: Math.ceil(w / 160) }, (_, i) => <path key={`v${i}`} d={`M${80 + i * 160},0V720`} />)}
      {[120, 280, 440, 600].map((y) => <path key={y} d={`M0,${y}H${w}`} />)}
    </g>
  );
}
// sông: mấy đường khắc chạy dọc hai bờ, bên trong mặt nước
function River({ d, w }: { d: string; w: number }) {
  const s = { d, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <g>
      <path {...s} stroke={C.ink} strokeWidth={w + 4} />
      <path {...s} stroke={C.sea} strokeWidth={w} />
      {[1, 2, 3].map((i) => (
        <g key={i}>
          <path {...s} stroke={C.ink} strokeWidth={w - i * 11} />
          <path {...s} stroke={C.sea} strokeWidth={w - i * 11 - 2.4} />
        </g>
      ))}
    </g>
  );
}
function Pond({ x, y, rx, ry }: { x: number; y: number; rx: number; ry: number }) {
  return (
    <g>
      <path d={ell(x, y, rx + 2, ry + 2)} fill={C.ink} />
      <path d={ell(x, y, rx, ry)} fill={C.sea} />
      {[8, 16, 24].map((k) => <path key={k} d={ell(x, y, rx - k, ry - k * 0.65)} fill="none" stroke={C.ink} strokeWidth={1.2} />)}
    </g>
  );
}
// mảng màu in: viền trong nhạt hơn, như bản in ăn mực mỏng ở mép; ruộng thì có luống kẻ
function Field({ id, pts, fill, light, rows = true }: { id: string; pts: number[][]; fill: string; light: string; rows?: boolean }) {
  const d = poly(pts);
  return (
    <g>
      <clipPath id={id}><path d={d} /></clipPath>
      <path d={d} fill={fill} />
      <g clipPath={`url(#${id})`}>
        <path d={d} fill="none" stroke={light} strokeWidth={22} />
        {rows && Array.from({ length: 30 }, (_, i) => <path key={i} d={`M${pts[0][0] - 200 + i * 16},${pts[0][1] - 100}l120,300`} stroke={C.ink} strokeWidth={0.9} opacity={0.5} />)}
      </g>
      <path d={d} fill="none" stroke={C.ink} strokeWidth={1.6} />
    </g>
  );
}
function Road({ d }: { d: string }) {
  return <g fill="none" strokeLinecap="round"><path d={d} stroke={C.ink} strokeWidth={12} /><path d={d} stroke={C.map} strokeWidth={7} /></g>;
}
function Compass({ x, y, r = 44 }: { x: number; y: number; r?: number }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <circle r={r} fill="none" stroke={C.ink} strokeWidth={1.5} />
      <circle r={r - 6} fill="none" stroke={C.ink} strokeWidth={0.8} />
      {[0, 90, 180, 270].map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <path d={`M0,${-r - 8}L${r * 0.16},0L0,0Z`} fill={C.ink} />
          <path d={`M0,${-r - 8}L${-r * 0.16},0L0,0Z`} fill={C.rim} stroke={C.ink} strokeWidth={1} />
        </g>
      ))}
      <text className="place" y={-r - 14} textAnchor="middle" fontSize={22} fontWeight={800} fill={C.ink}>B</text>
    </g>
  );
}
function Houses({ pts }: { pts: number[][] }) {
  return (
    <g>
      {pts.map(([x, y], i) => (
        <g key={i}>
          <Part d={rr(x - 11, y - 8, 22, 15, 1)} fill={i % 3 ? C.sand : C.cap} sh={2} edge={3} />
          <Part d={poly([[x - 14, y - 7], [x, y - 20], [x + 14, y - 7]])} fill={C.brick} sh={0} edge={3} />
        </g>
      ))}
    </g>
  );
}

// ================= 1. Làng Phương Nhị: kéo cắt theo đường chấm, mảnh xanh đập xuống, ghim nơi Phú ra đời
const VILLAGE = [[520, 350], [610, 318], [720, 332], [792, 388], [772, 470], [680, 508], [562, 492], [500, 430]];
const HOUSES = [[560, 380], [606, 352], [656, 364], [706, 352], [748, 398], [604, 412], [694, 408]];
// bàn tay cắt từ ảnh in nửa tông: đập mảnh giấy xuống rồi rút đi
function Hand({ t, at, x, y }: { t: number; at: number; x: number; y: number }) {
  const u = t - at;
  if (u < -0.3 || u > 0.55) return null;
  const k = u < 0 ? 1 - (u + 0.3) / 0.3 : u < 0.2 ? 0 : (u - 0.2) / 0.35, hx = x + 330 * k, hy = y + 280 * k;
  const d = "M-36,-30C-60,-74 -34,-92 -16,-52C-22,-104 8,-112 10,-56C16,-104 46,-98 38,-50C52,-86 76,-72 60,-28C86,-40 96,-12 66,10L44,60L250,300H60L-30,84C-62,60 -66,6 -36,-30Z";
  return (
    <g transform={`translate(${hx},${hy}) rotate(${-24 + k * 16})`}>
      <path d={d} fill={C.ink} opacity={0.22} transform="translate(10,14)" />
      <path d={d} fill="#D8CDB4" stroke={C.rim} strokeWidth={12} strokeLinejoin="round" /><path d={d} fill="#D8CDB4" /><path d={d} fill="url(#b-half2)" opacity={0.55} />
      <path d="M96,116L44,60L-4,140L60,300H250Z" fill={C.ink} opacity={0.78} /><path d="M40,66L100,112" stroke={C.rim} strokeWidth={7} />
      <path d="M-16,-52C-12,-20 -8,0 -6,14M10,-56C12,-24 14,-6 16,10M38,-50C36,-24 36,-8 36,8" fill="none" stroke={C.ink} strokeWidth={2} opacity={0.5} />
    </g>
  );
}
// dải giấy xé: mép răng cưa, chữ in đậm
function Strip({ t, at, x, y, w, text, sub, rot = -3 }: { t: number; at: number; x: number; y: number; w: number; text: string; sub?: string; rot?: number }) {
  const k = back(seg(t, at, at + 0.22));
  if (k <= 0) return null;
  const top = Array.from({ length: 21 }, (_, i) => [-w / 2 + (i / 20) * w, -44 + (rnd(i + 3) - 0.5) * 10]), bot = Array.from({ length: 21 }, (_, i) => [w / 2 - (i / 20) * w, 44 + (rnd(i + 31) - 0.5) * 12]);
  const d = poly([...top, ...bot]);
  return (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${k})`}>
      <path d={d} fill={C.ink} opacity={0.22} transform="translate(6,8)" /><path d={d} fill={C.ink} stroke={C.rim} strokeWidth={10} strokeLinejoin="round" /><path d={d} fill={C.ink} />
      <text className="shout" textAnchor="middle" y={sub ? 4 : 16} fontSize={42} fill={C.cap}>{text}</text>
      <rect x={-w / 2 - 26} y={-22} width={58} height={22} fill="#E8D9A0" opacity={0.85} transform={`rotate(-38 ${-w / 2} -10)`} /><rect x={w / 2 - 30} y={-4} width={58} height={22} fill="#E8D9A0" opacity={0.85} transform={`rotate(-30 ${w / 2} 8)`} />
      {sub && <text className="place" textAnchor="middle" y={32} fontSize={17} letterSpacing={4} fill={C.brass}>{sub}</text>}
    </g>
  );
}

export function Birth({ t: tt }: { t: number }) {
  // dựng lại nhịp: đoạn dán bản đồ và cắt viền làng chạy nhanh gấp rưỡi để em bé xuất hiện sớm (giây 3,7 thay vì 5,4)
  const t = tt < 0.6 ? tt * (0.8 / 0.6) : tt < 1.9 ? 0.8 + (tt - 0.6) * (2.3 / 1.3) : tt < 2.5 ? 3.1 + (tt - 1.9) * (1.1 / 0.6) : tt + 1.7, jf = Math.floor(tt * 6), jit = (i: number) => `translate(${((rnd(i + jf * 3) - 0.5) * 4).toFixed(1)},${((rnd(i * 5 + jf) - 0.5) * 4).toFixed(1)})`; // mảnh dán giật nhẹ 6 lần một giây
  const paste = (i: number) => { const u = seg(t, 0.1 + i * 0.12, 0.3 + i * 0.12); return `translate(0,${((1 - back(u)) * -70).toFixed(1)}) ${jit(i)}`; };
  const on = (i: number) => (t >= 0.1 + i * 0.12 ? 1 : 0);
  const [sx, sy, sa, done] = along([...VILLAGE, VILLAGE[0]], seg(t, 0.8, 3.1));
  const baby = track(t, [
    [0, { x: 400, y: 664, s: 1.3, face: "sleep", aL: [24, 20], aR: [-10, 30] }],
    [6.6, { face: "wow", hop: 40 }],
    [7.5, { face: "talk", aL: [-115, -25], aR: [112, 25] }], [7.8, { hr: -11 }], [8.1, { hr: 11 }], [8.4, { hr: -11 }], [8.7, { hr: 11 }], [9, { hr: 0 }],
    [9.3, { face: "grin", aR: [122, -28], aL: [20, 20] }],
    [9.7, { aR: [138, 8] }], [10.1, { aR: [122, -28] }], [10.5, { aR: [138, 8] }],
  ]);
  return (
    <g>
      <defs><pattern id="b-half2" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="3.5" cy="3.5" r="2.3" fill={C.ink} opacity="0.7" /></pattern><pattern id="b-half" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="4.5" cy="4.5" r="2.1" fill={C.ink} opacity="0.2" /></pattern></defs>
      <rect width={1280} height={720} fill={C.map} />
      <Grat w={1280} />
      {/* vị trí thật theo OpenStreetMap, bắc ở trên: QL 21B chạy bắc–nam cách làng chừng 0,5 km về phía tây, sông Đáy 3,6 km phía tây,
          sông Nhuệ 5,5 km phía đông, đường liên thôn Ngô Đồng – Ba Dư – Phương Nhị xuyên qua làng. Khoảng cách trên hình không theo tỉ lệ. */}
      <g transform={paste(0)} opacity={on(0)}><Field id="b-f1" pts={[[150, 320], [330, 300], [345, 420], [165, 445]]} fill={C.sage} light="#C2D1AC" /></g>
      <g transform={paste(1)} opacity={on(1)}><Field id="b-f2" pts={[[900, 290], [1110, 275], [1125, 390], [915, 405]]} fill={C.sage} light="#C2D1AC" /></g>
      <g transform={paste(2)} opacity={on(2)}><Field id="b-f3" pts={[[880, 520], [1150, 500], [1170, 585], [900, 590]]} fill={C.sand} light="#E8DAB8" /></g>
      <g transform={paste(3)} opacity={on(3)}><Field id="b-f4" pts={[[150, 480], [340, 470], [355, 575], [165, 590]]} fill={C.sand} light="#E8DAB8" /></g>
      <g transform={paste(4)} opacity={on(4)}><River d="M70,-20 C10,160 130,330 60,500 S90,680 50,740" w={44} /></g>
      <g transform={paste(5)} opacity={on(5)}><River d="M1232,-20 C1290,180 1195,380 1250,560 S1222,700 1240,740" w={38} /></g>
      <path d="M150,320L330,300L345,420L165,445ZM900,290L1110,275L1125,390L915,405Z" fill="url(#b-half)" opacity={on(1)} />
      <Road d="M450,-10 C430,180 470,330 440,470 S420,650 440,730" />
      <Road d="M442,505 C480,500 500,485 520,470 S800,430 1010,465 S1200,505 1300,490" />
      <Pond x={840} y={300} rx={40} ry={26} />
      <Label x={248} y={388} text="ĐỒNG LÀNG" size={20} rot={-6} />
      <Label x={1012} y={350} text="ĐỒNG HỒNG DƯƠNG" size={17} rot={-4} />
      <Label x={128} y={190} text="SÔNG ĐÁY" size={17} rot={-80} />
      <Label x={1188} y={330} text="SÔNG NHUỆ" size={16} rot={82} />
      <Label x={404} y={150} text="QL 21B" size={17} rot={-86} />
      <Label x={640} y={66} text="↑ THPT NGUYỄN DU 2 KM · HÀ ĐÔNG" size={15} />
      <Label x={960} y={446} text="ĐƯỜNG LIÊN THÔN" size={14} rot={4} />
      <Label x={1010} y={645} text="THANH OAI · HÀ NỘI" size={24} weight={800} />
      <Label x={1010} y={676} text="XÃ HỒNG DƯƠNG CŨ, NAY LÀ XÃ DÂN HÒA" size={13} />
      <Label x={840} y={262} text="AO" size={16} />
      <Compass x={1100} y={120} />
      <Houses pts={HOUSES} />
      {t >= 3.15 && t < 4.2 && <><path d={poly(VILLAGE)} fill={C.greyL} /><path d={poly(VILLAGE)} fill="url(#hatch)" /></>}
      {t >= 0.8 && t < 4.2 && <path d={poly(done, false)} fill="none" stroke={C.ink} strokeWidth={3} strokeDasharray="11 8" />}
      <Patch t={t} at={4.2} d={poly(VILLAGE)} c={[650, 415]} fill={C.blueL} />
      {t >= 4.2 && <><Houses pts={HOUSES} /><Label x={650} y={478} text="PHƯƠNG NHỊ" size={28} weight={800} /></>}
      <Impact t={t} at={4.2} x={650} y={415} r={130} n={12} />
      {t >= 0.6 && t < 3.3 && <Scissors x={sx} y={sy} ang={sa} open={16 * Math.abs(Math.sin(t * 21))} />}
      <Pin t={t} at={4.85} x={600} y={405} label="Phú ra đời" />
      {/* bàn tay đặt em bé xuống bản đồ */}
      {t >= 5.4 && <g transform={`translate(${baby.x},${baby.y}) scale(${back(seg(t, 5.4, 5.6))}) translate(${-baby.x},${-baby.y})`}><Puppet p={baby} look={PHU.baby} /></g>}
      <Bubble t={t} at={7.6} end={9.3} x={650} y={600} to={head(baby, "baby")} text="Oe oe!" shout />
      <Hand t={t} at={4.2} x={700} y={440} />
      <Hand t={t} at={5.4} x={470} y={560} />
      <Hand t={t} at={9.6} x={520} y={270} />
      {/* mẩu báo cắt dán: ảnh in nửa tông, dòng chữ in, băng keo giấy ở hai góc */}
      {t >= 9.95 && (
        <g transform={`translate(650,628) rotate(${4 + (rnd(jf) - 0.5) * 1.2}) scale(${back(seg(t, 9.95, 10.15))})`}>
          <path d="M-150,-66H150V66H-150Z" fill={C.ink} opacity={0.2} transform="translate(6,8)" />
          <path d="M-150,-66L-120,-62L-60,-68L20,-63L90,-67L150,-64V66H-150Z" fill="#E9E2CF" stroke={C.rim} strokeWidth={8} strokeLinejoin="round" /><path d="M-150,-66L-120,-62L-60,-68L20,-63L90,-67L150,-64V66H-150Z" fill="#E9E2CF" />
          <rect x={-138} y={-52} width={92} height={74} fill="#8C8474" /><rect x={-138} y={-52} width={92} height={74} fill="url(#b-half2)" />
          <circle cx={-92} cy={-18} r={22} fill="#E9E2CF" opacity={0.75} /><path d="M-124,22Q-92,-12 -60,22Z" fill="#E9E2CF" opacity={0.75} />
          <text className="num" x={-34} y={-30} fontSize={21} fontWeight={700} fill={C.ink}>TIN VUI ĐẦU LÀNG</text>
          <text className="print" x={-34} y={-6} fontSize={15} fontStyle="italic" fill={C.ink}>Nhà có thêm bé Phú, 2004</text>
          {[0, 1, 2, 3].map((i) => <rect key={i} x={-34} y={8 + i * 12} width={[170, 150, 166, 96][i]} height={3.4} fill={C.ink} opacity={0.45} />)}
          {[0, 1, 2].map((i) => <rect key={i} x={-138} y={32 + i * 10} width={[92, 80, 60][i]} height={3} fill={C.ink} opacity={0.4} />)}
          <rect x={-176} y={-82} width={64} height={24} fill="#E8D9A0" opacity={0.85} transform="rotate(-24 -144 -70)" /><rect x={110} y={-80} width={64} height={24} fill="#E8D9A0" opacity={0.85} transform="rotate(18 142 -68)" />
        </g>
      )}
      <Strip t={t} at={9.6} x={450} y={196} w={590} text="PHÚ · SINH NĂM 2004" sub="LÀNG PHƯƠNG NHỊ · THANH OAI" />
    </g>
  );
}

