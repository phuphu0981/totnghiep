// 04 · Cyberpunk HUD / FUI — giấc mơ viễn tưởng thứ hai: buồng lái dò tìm tương lai và khoá mục tiêu vào đúng toạ độ UTT.
// Dựng theo lớp: khung dây mọc ra lệch khung → số liệu sống dậy → thấy tín hiệu → ngoặc khoá co từ 1,4 về 1,0 → cả màn hình lật sang cam báo động.
import { POSE, clamp, lerp, rnd, seg, smooth, type Pose } from "../motion.ts";
import { Puppet, SkinCtx } from "../paper.tsx";
import { PHU } from "./cast.ts";
import type { Scene } from "./index.tsx";

const CY = "#00E5FF", AL = "#FF6A00", BG = "#031014", GX = 640, GY = 352, R = 178, D = Math.PI / 180;
const TARGET = [20.98, 105.8]; // 54 Triều Khúc
// đường viền Việt Nam vẽ gọn: biên giới bắc, bờ biển chữ S, mũi Cà Mau, rồi vòng lên theo biên giới tây
const VN = [[22.4, 102.2], [22.8, 103.9], [23.3, 105.3], [22.9, 106.6], [21.5, 108], [20.7, 106.8], [19.8, 105.9], [18.3, 106.3], [17, 107.2], [16.1, 108.3], [14.5, 109.1], [12.5, 109.4], [11.3, 108.9], [10.5, 107.3], [9.3, 106.3], [8.6, 104.8], [10.1, 104.5], [10.9, 106.1], [12.3, 107.5], [14.6, 107.5], [16.2, 106.8], [17.6, 105.6], [19.1, 104.2], [20.4, 104.6], [21.2, 103], [22.4, 102.2]];

// chiếu trực giao quả địa cầu: kinh độ tâm l0, nghiêng 18 độ
function proj(lat: number, lon: number, l0: number): [number, number, number] {
  const p = lat * D, l = (lon - l0) * D, T = 18 * D, x = Math.cos(p) * Math.sin(l), y0 = Math.sin(p), z0 = Math.cos(p) * Math.cos(l);
  return [GX + R * x, GY - R * (y0 * Math.cos(T) - z0 * Math.sin(T)), y0 * Math.sin(T) + z0 * Math.cos(T)];
}
const line = (pts: [number, number, number][], front: boolean) => {
  let d = "", pen = false;
  for (const [x, y, z] of pts) { if (z > 0 === front) { d += `${pen ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`; pen = true; } else pen = false; }
  return d;
};
// nét mọc dần: u chạy 0 → 1
const draw = (u: number) => ({ pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - clamp(u) });
const hexes = Array.from({ length: 13 * 9 }, (_, k) => { const i = k % 13, j = Math.floor(k / 13), x = i * 104 + (j % 2 ? 52 : 0) - 20, y = j * 90 - 10; return `M${x},${y - 34}l30,17v34l-30,17l-30,-17v-34Z`; }).join("");

export const Hud: Scene = ({ t }) => {
  const f = Math.floor(t * 24), alert = t >= 5.8 && !(t < 6.0 && f % 2), col = alert ? AL : CY;
  const l0 = lerp(TARGET[1] - 230, TARGET[1], smooth(seg(t, 0.6, 4.9))) + (t > 4.9 ? Math.sin((t - 4.9) * 0.8) * 1.5 : 0);
  const grid: [number, number, number][][] = [
    ...Array.from({ length: 18 }, (_, i) => Array.from({ length: 31 }, (_, j) => proj(-90 + j * 6, i * 20, l0))),
    ...[-60, -40, -20, 0, 20, 40, 60].map((la) => Array.from({ length: 46 }, (_, j) => proj(la, j * 8, l0))),
  ];
  const vn = VN.map(([a, b]) => proj(a, b, l0)), [tx, ty, tz] = proj(TARGET[0], TARGET[1], l0);
  const zoom = 1 + 0.12 * smooth(seg(t, 7.2, 9.5)), lock = seg(t, 5.1, 5.34), found = t >= 3.6 && tz > 0;
  // số nhảy loạn 4 khung rồi đứng ở giá trị thật
  const roll = (v: string, at: number, i = 0) => (t < at ? "" : t < at + 0.17 ? v.replace(/[0-9A-Z]/g, (_, k) => "0123456789ABCDEF"[Math.floor(rnd(k + f * 7 + i) * 16)]) : v);
  const type = (s: string, at: number) => (t < at ? "" : s.slice(0, Math.floor((t - at) * 30)) + (Math.floor((t - at) * 30) < s.length || f % 12 < 6 ? "▌" : ""));
  const pilot: Pose = { ...POSE, x: 156, y: 676, s: 0.9, face: t > 5.1 ? "wow" : t > 3.6 ? "huh" : "smile", hr: Math.sin(t * 1.4) * 4, aR: t > 5.8 ? [132, -12] : POSE.aR };
  const B = (u: number) => clamp(u); // độ hiện của từng lớp
  return (
    <g>
      <defs>
        <filter id="hd-glow" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="3.2" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        <pattern id="hd-scan" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="3" height="1" fill="#000" opacity="0.28" /></pattern>
        <radialGradient id="hd-vig"><stop offset="0.55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.7" /></radialGradient>
        <clipPath id="hd-radar"><circle cx={1096} cy={176} r={92} /></clipPath>
        <clipPath id="hd-globe"><circle cx={GX} cy={GY} r={R + 2} /></clipPath>
      </defs>
      <rect width={1280} height={720} fill={BG} />
      <path d={hexes} fill="none" stroke={col} strokeWidth={1} opacity={0.2 * B(t * 2)} />
      {/* quầng sáng: vẽ chính lớp này thêm một lần với nét rộng và mờ (rẻ hơn bộ lọc làm nhoè cả khung) */}
      {[true, false].map((halo) => (
      <g key={String(halo)} className={halo ? "hd-halo" : undefined} opacity={halo ? 0.22 : 1}>
      <g stroke={col} fill="none" strokeWidth={1.6} className="mono">
        {/* khung ngoài và các góc */}
        <path d="M40,60V36H330l14,14H936l14,-14H1240V60M40,660V684H420l14,-14H846l14,14H1240V660" {...draw(t / 0.7)} strokeWidth={2} />
        {[[40, 36], [1240, 36], [40, 684], [1240, 684]].map(([x, y], i) => <path key={i} d={`M${x - 8},${y}h16M${x},${y - 8}v16`} opacity={B((t - 0.5) * 4)} strokeWidth={2.5} />)}

        {/* quả địa cầu khung dây và các vòng quay */}
        <g transform={`translate(${GX},${GY}) scale(${zoom}) translate(${-lerp(GX, tx, seg(t, 7.2, 9.5))},${-lerp(GY, ty, seg(t, 7.2, 9.5))})`}>
          <g opacity={B((t - 0.1) * 2.5)}>
            <circle cx={GX} cy={GY} r={R} strokeWidth={2} {...draw((t - 0.1) / 0.7)} />
            {grid.map((g, i) => <path key={i} d={line(g, false)} opacity={0.14} strokeWidth={1} />)}
            {grid.map((g, i) => <path key={`f${i}`} d={line(g, true)} opacity={0.6} strokeWidth={1.1} />)}
            <path d={line(vn, true)} strokeWidth={3.2} stroke={found ? AL : col} strokeLinejoin="round" strokeLinecap="round" />
            <g clipPath="url(#hd-globe)">{Array.from({ length: 3 }, (_, i) => <rect key={i} x={GX - R} y={GY - R + ((t * 90 + i * 130) % (2 * R))} width={2 * R} height={3} fill={col} stroke="none" opacity={0.35} />)}</g>
          </g>
          <g opacity={B((t - 0.4) * 2)}>
            <circle cx={GX} cy={GY} r={R + 30} strokeDasharray="2 10" strokeWidth={5} transform={`rotate(${t * 14} ${GX} ${GY})`} opacity={0.8} />
            <circle cx={GX} cy={GY} r={R + 56} strokeDasharray="90 26 8 26" strokeWidth={2} transform={`rotate(${-t * 22} ${GX} ${GY})`} />
            <circle cx={GX} cy={GY} r={R + 78} strokeDasharray="1 31.6" strokeWidth={12} transform={`rotate(${t * 6} ${GX} ${GY})`} opacity={0.5} />
            <path d={`M${GX - R - 100},${GY}h40M${GX + R + 60},${GY}h40M${GX},${GY - R - 100}v40M${GX},${GY + R + 60}v40`} strokeWidth={2} />
          </g>
          {/* thấy tín hiệu: chấm nhấp nháy, rồi ngoặc khoá co lại ôm lấy mục tiêu */}
          {found && (
            <g stroke={AL}>
              <circle cx={tx} cy={ty} r={5} fill={AL} opacity={f % 8 < 5 ? 1 : 0.3} />
              {t < 5.1 && <circle cx={tx} cy={ty} r={8 + ((t * 40) % 34)} opacity={1 - ((t * 40) % 34) / 34} strokeWidth={2} />}
              {lock > 0 && (
                <g transform={`translate(${tx},${ty}) scale(${lerp(1.4, 1, 1 - (1 - lock) ** 3) * 1.35}) rotate(${(1 - lock) * 45})`} strokeWidth={3.5} strokeLinecap="square">
                  {[0, 90, 180, 270].map((a) => <path key={a} d="M-40,-22V-40H-22" transform={`rotate(${a})`} />)}
                  <path d="M-58,0h-22M58,0h22M0,-58v-22M0,58v22" strokeWidth={2} />
                  <circle r={26} strokeDasharray="6 8" strokeWidth={1.5} transform={`rotate(${t * 60})`} />
                </g>
              )}
            </g>
          )}
        </g>

        {/* cột số liệu bên trái */}
        <g opacity={B((t - 0.4) * 3)}>
          <path d="M60,118H360M60,118V392" {...draw((t - 0.3) / 0.6)} />
          <g stroke="none" fill={col} fontSize={19}>
            <text x={74} y={106} fontSize={18} letterSpacing={2} fill={col} stroke="none">NHẬT KÝ TÀU · PN-2004</text>
            {[["PHI CÔNG", "PHÚ"], ["TUỔI", "03"], ["TỐC ĐỘ", "3000 KM/H"], ["ĐỘ CAO", "88 204 M"], ["NHIÊN LIỆU", "SỮA 98%"], ["GIỜ NGỦ CÒN", "02:41:07"], ["TÍN HIỆU", found ? "TƯƠNG LAI" : "ĐANG DÒ…"]].map(([k, v], i) => (
              <g key={k} opacity={B((t - 0.6 - i * 0.1) * 6)}>
                <text x={74} y={152 + i * 36} fill={col} stroke="none">{k}</text>
                <text x={346} y={152 + i * 36} textAnchor="end" fontWeight={700} fill={i === 6 && found ? AL : col}>{i === 5 ? `02:41:${String(59 - Math.floor(t * 2)).padStart(2, "0")}` : roll(v, 0.7 + i * 0.1, i)}</text>
              </g>
            ))}
          </g>
        </g>

        {/* ra-đa: quạt quét hình nón, chấm mục tiêu */}
        <g opacity={B((t - 0.5) * 3)}>
          <circle cx={1096} cy={176} r={92} {...draw((t - 0.4) / 0.6)} strokeWidth={2} /><circle cx={1096} cy={176} r={60} opacity={0.5} /><circle cx={1096} cy={176} r={28} opacity={0.5} />
          <path d="M1004,176H1188M1096,84V268" opacity={0.4} />
          <g clipPath="url(#hd-radar)" transform={`rotate(${t * 150} 1096 176)`} stroke="none">
            {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M1096,176L${1096 + 96 * Math.cos(-i * 0.09)},${176 + 96 * Math.sin(-i * 0.09)}L${1096 + 96 * Math.cos(-(i + 1) * 0.09)},${176 + 96 * Math.sin(-(i + 1) * 0.09)}Z`} fill={col} opacity={0.5 * (1 - i / 14)} />)}
          </g>
          {[[1130, 140, 0.4], [1062, 212, 1.7], [1116, 204, 2.9]].map(([x, y, ph], i) => <circle key={i} cx={x} cy={y} r={4} fill={i === 2 && t > 3.6 ? AL : col} stroke="none" opacity={clamp(1.3 - ((t * 2.5 + ph) % 2.5))} />)}
          <text x={1096} y={296} textAnchor="middle" fontSize={18} letterSpacing={2} fill={col} stroke="none" opacity={0.95}>RA-ĐA GIẤC MƠ</text>
        </g>

        {/* đồ thị và thước đo bên phải */}
        <g opacity={B((t - 0.8) * 3)}>
          <path d="M930,392H1220M1220,392V620" {...draw((t - 0.6) / 0.6)} />
          {[0, 1].map((r) => <path key={r} d={"M940," + (450 + r * 70) + Array.from({ length: 28 }, (_, i) => `L${940 + i * 10},${450 + r * 70 - 26 * Math.sin(i * 0.6 + t * (2 + r) + r) * rnd(i + r * 9 + Math.floor(t * 3)) - (found && i > 20 ? 14 : 0)}`).join("")} {...draw((t - 1.5 - r * 0.2) / 0.7)} strokeWidth={2} />)}
          {Array.from({ length: 16 }, (_, i) => <rect key={i} x={940 + i * 17.5} y={570} width={11} height={34} fill={i < 3 + ((t * 5 + rnd(i) * 3) % 12) ? col : "none"} strokeWidth={1} opacity={0.85} />)}
          <text x={940} y={420} fontSize={18} letterSpacing={2} fill={col} stroke="none" opacity={0.95}>NHỊP TIM PHI CÔNG</text>
        </g>

        {/* phi công trong khung camera */}
        <g opacity={B((t - 1) * 3)}>
          <path d="M60,430H250V684" {...draw((t - 0.8) / 0.5)} />
          <SkinCtx.Provider value={{ mode: "line", line: col, w: 2.4, bg: BG }}><Puppet p={pilot} look={{ ...PHU.kid, bag: false }} shadow={false} /></SkinCtx.Provider>
          <text x={74} y={452} fontSize={18} letterSpacing={2} fill={col} stroke="none" opacity={0.95}>CAM · GHẾ LÁI</text>
        </g>

        {/* dòng trạng thái gõ từng chữ */}
        <g stroke="none" fill={col} fontSize={19}>
          <text x={430} y={78}>{type("> HỆ THỐNG MƠ MỘNG: SẴN SÀNG", 0.5)}</text>
          <text x={430} y={104} opacity={0.8}>{type("> ĐANG DÒ TÌM: TƯƠNG LAI", 1.8)}</text>
          {t > 3.6 && <text x={430} y={130} fill={AL}>{type("> THẤY TÍN HIỆU Ở HÀ NỘI", 3.6)}</text>}
        </g>
        <g stroke="none" fill={col} fontSize={26} fontWeight={700} textAnchor="middle" opacity={B((t - 2) * 3)}>
          <text x={GX} y={654}>{t < 5.1 ? `N${String(Math.floor(rnd(f) * 90)).padStart(2, "0")}°${String(Math.floor(rnd(f + 1) * 60)).padStart(2, "0")}′  E${String(Math.floor(rnd(f + 2) * 180)).padStart(3, "0")}°${String(Math.floor(rnd(f + 3) * 60)).padStart(2, "0")}′` : "N20°59′  E105°48′"}</text>
        </g>
      </g>
      </g>
      ))}

      {/* báo động: băng chữ cam, lệch màu nhẹ */}
      {t >= 5.8 && (
        <g transform={`translate(${GX},${GY}) scale(${lerp(1.25, 1, 1 - (1 - seg(t, 5.8, 6.0)) ** 3)})`} opacity={f % 24 < 20 || t > 7 ? 1 : 0.55}>
          <rect x={-262} y={-178} width={524} height={80} fill={BG} stroke={AL} strokeWidth={3} opacity={0.94} />
          <path d="M-262,-178h30l-30,30ZM262,-98h-30l30,-30Z" fill={AL} />
          <text className="mono" textAnchor="middle" x={-3} y={-124} fontSize={42} fontWeight={700} fill="#00E5FF" opacity={0.6}>ĐÃ KHOÁ MỤC TIÊU</text>
          <text className="mono" textAnchor="middle" y={-124} fontSize={42} fontWeight={700} fill={AL} filter="url(#hd-glow)">ĐÃ KHOÁ MỤC TIÊU</text>
          <g className="mono" textAnchor="middle" fill={AL} fontSize={22} opacity={seg(t, 6.3, 6.5)}>
            <rect x={-250} y={116} width={500} height={72} fill={BG} opacity={0.9} />
            <text y={144} fontWeight={700}>54 TRIỀU KHÚC · HÀ NỘI</text>
            <text y={174} opacity={0.85}>NĂM ĐẾN DỰ KIẾN: {Math.round(lerp(3000, 2022, smooth(seg(t, 6.5, 7.4))))}</text>
          </g>
        </g>
      )}
      {/* đường bay: vạch từ rìa địa cầu tới mục tiêu, một đốm sáng chạy theo, số cây số đếm lùi */}
      {t >= 7.2 && (() => { const u = smooth(seg(t, 7.2, 8.6)), x0 = GX - 300, y0 = GY + 170, qx = GX - 210, qy = GY - 150, bx = (1 - u) ** 2 * x0 + 2 * u * (1 - u) * qx + u * u * tx, by = (1 - u) ** 2 * y0 + 2 * u * (1 - u) * qy + u * u * ty; return (
        <g fill="none" stroke={AL}>
          <path d={`M${x0},${y0}Q${qx},${qy} ${tx},${ty}`} strokeWidth={3} {...draw(u)} />
          <circle cx={x0} cy={y0} r={7} fill={AL} /><circle cx={bx} cy={by} r={9 + (f % 6 < 3 ? 3 : 0)} fill="#FFF3D6" stroke="none" />
          <text className="mono" x={x0 - 14} y={y0 + 34} fontSize={20} fill={AL} stroke="none">CÒN {String(Math.round(21 * (1 - u))).padStart(2, "0")} KM · {u >= 1 ? "TỚI NƠI" : "ĐANG BAY"}</text>
        </g>); })()}
      <rect width={1280} height={720} fill="url(#hd-scan)" /><rect width={1280} height={720} fill="url(#hd-vig)" />
      {[2.9, 5.78, 7.9].map((g) => t >= g && t < g + 0.09 && <rect key={g} y={rnd(g) * 600} width={1280} height={30 + rnd(g + 1) * 60} fill={col} opacity={0.14} />)}
    </g>
  );
};
