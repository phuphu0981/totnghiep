// 06 · Shape Morph — sáu năm tuổi thơ trong tám giây: trăng → bóng → diều → bút chì → cặp sách → trường → ô vuông.
// Mỗi hình là một hàm bán kính theo góc (96 điểm) nên hình nào cũng biến được sang hình nào; biến qua hình tròn trung gian,
// bẹp 12% ở giữa chừng, tăng tốc mạnh rồi hãm mạnh. Nền đổi màu bằng một mảng màu loang ra từ chính hình đang biến.
import { clamp, lerp, seg } from "../motion.ts";
import type { Scene } from "./index.tsx";

const N = 96, TAU = Math.PI * 2;
const ease = (u: number) => (u < 0.5 ? 8 * u ** 4 : 1 - 8 * (1 - u) ** 4); // gần với cubic-bezier(0.7, 0, 0.3, 1)
// bán kính của một đa giác lồi theo từng góc: bắn tia từ tâm, lấy giao điểm gần nhất
function radial(pts: number[][]): number[] {
  return Array.from({ length: N }, (_, i) => {
    const a = (i / N) * TAU, dx = Math.cos(a), dy = Math.sin(a);
    let best = 1e9;
    pts.forEach(([x1, y1], j) => {
      const [x2, y2] = pts[(j + 1) % pts.length], ex = x2 - x1, ey = y2 - y1, den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-9) return;
      const s = (x1 * ey - y1 * ex) / den, u = (x1 * dy - y1 * dx) / den;
      if (s > 0 && u >= -1e-6 && u <= 1 + 1e-6) best = Math.min(best, s);
    });
    return best;
  });
}
const rot = (pts: number[][], deg: number) => pts.map(([x, y]) => { const a = (deg * Math.PI) / 180; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; });
const box = (w: number, h: number, n = 5) => Array.from({ length: N }, (_, i) => { const a = (i / N) * TAU; return 1 / (Math.abs(Math.cos(a) / w) ** n + Math.abs(Math.sin(a) / h) ** n) ** (1 / n); });
const CIRC = (r: number) => Array.from({ length: N }, () => r);

type Shape = { r: number[]; fill: string; bg: string; at: [number, number]; name: string; age: number; dark?: boolean };
const mix = (a: string, c: string, u: number) => "#" + [1, 3, 5].map((i) => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(c.slice(i, i + 2), 16), u)).toString(16).padStart(2, "0")).join("");
const SHAPES: Shape[] = [
  { r: CIRC(120), fill: "#FFE9C9", bg: "#1F2A5C", at: [640, 330], name: "", age: 3 },
  { r: radial([[-185, -30], [-45, -30], [0, -185], [45, -30], [185, -30], [110, 80], [-110, 80]]), fill: "#FF5A4E", bg: "#FFD166", at: [430, 410], name: "thuyền giấy", age: 3, dark: true },
  { r: radial([[0, -185], [125, -30], [0, 200], [-125, -30]]), fill: "#2EC4B6", bg: "#FF9F68", at: [820, 300], name: "cánh diều", age: 4, dark: true },
  { r: radial(rot([[-44, -215], [44, -215], [44, 135], [0, 215], [-44, 135]], 38)), fill: "#FFC43D", bg: "#3A6EE8", at: [470, 350], name: "bút chì", age: 5 },
  { r: box(135, 150), fill: "#F69322", bg: "#22B88F", at: [800, 380], name: "cặp sách", age: 6 },
  { r: radial([[-215, 150], [-215, -30], [0, -175], [215, -30], [215, 150]]), fill: "#FFF4E0", bg: "#E84A5F", at: [640, 370], name: "trường học", age: 6 },
  { r: box(140, 140, 14), fill: "#E03C31", bg: "#F1E9DA", at: [640, 360], name: "", age: 6, dark: true },
];
const path = (r: number[], sx = 1, sy = 1) => "M" + r.map((v, i) => `${(Math.cos((i / N) * TAU) * v * sx).toFixed(1)},${(Math.sin((i / N) * TAU) * v * sy).toFixed(1)}`).join("L") + "Z";

export const Morph: Scene = ({ t }) => {
  // lần biến thứ k chạy từ giây k+1 tới k+1,45
  const k = clamp(Math.floor(t - 1), 0, 5), u = t < 1 ? 0 : ease(seg(t, k + 1, k + 1.45)), a = SHAPES[t < 1 ? 0 : k], b = SHAPES[t < 1 ? 0 : k + 1];
  const cur = u >= 1 ? b : a, settle = seg(t, k + 1.45, k + 1.62) * (t < 1 ? 0 : 1);
  // qua hình tròn: nửa đầu A → tròn, nửa sau tròn → B
  const mean = (r: number[]) => r.reduce((x, y) => x + y, 0) / N, mid = CIRC((mean(a.r) + mean(b.r)) / 2 * 0.86);
  const r = u < 0.5 ? a.r.map((v, i) => lerp(v, mid[i], u * 2)) : mid.map((v, i) => lerp(v, b.r[i], u * 2 - 1));
  const sq = Math.sin(u * Math.PI) * 0.12, x = lerp(a.at[0], b.at[0], u), y = lerp(a.at[1], b.at[1], u) - Math.sin(u * Math.PI) * 70;
  const intro = 1 - (1 - seg(t, 0, 0.7)) ** 3, grow = k === 5 ? seg(t, 7.1, 8) ** 3 * 5 : 0; // cuối cảnh ô vuông đỏ phồng kín khung
  const fill = mix(a.fill, b.fill, u), age = cur.age, spin = Math.sin(u * Math.PI) * 32 * (k % 2 ? 1 : -1), ink = cur.dark ? "#2B2219" : "#fff";
  const det = (i: number) => (cur === SHAPES[i] && (u >= 1 || t < 1) ? settle : u < 0.25 && a === SHAPES[i] ? 1 - u * 4 : 0); // chi tiết hiện sau khi hình đã yên
  return (
    <g>
      <rect width={1280} height={720} fill={a.bg} />
      {/* mảng màu mới loang ra từ tâm hình */}
      {t >= 1 && <circle cx={x} cy={y} r={1500 * ease(seg(t, k + 1.05, k + 1.6))} fill={b.bg} />}
      {t < 0.7 && <circle cx={640} cy={330} r={lerp(900, 120, intro)} fill="#FFE9C9" />}
      {/* tuổi: con số lớn nằm sau, đổi theo nhịp */}
      <text className="geo" x={1210} y={650} textAnchor="end" fontSize={230} fontWeight={900} fill="#000" opacity={t > 1.2 && t < 7 ? 0.13 : 0}>{age}</text>
      <text className="geo" x={1214} y={690} textAnchor="end" fontSize={26} fontWeight={700} letterSpacing={6} fill="#000" opacity={t > 1.2 && t < 7 ? 0.4 : 0}>TUỔI</text>

      <g transform={`translate(${x},${y}) scale(${1 + grow}) rotate(${spin})`}>
        {t >= 0.7 && <path d={path(r, 1 + sq, 1 - sq)} fill="#000" opacity={0.14} transform="translate(14,18)" />}
        <path d={path(r, 1 + sq, 1 - sq)} fill={fill} />
        {/* thuyền giấy: nếp gấp, và mấy gợn nước dưới đáy */}
        {det(1) > 0 && <g opacity={det(1)}><path d="M0,-185V-30M-45,-30H45M-110,80L-45,-30M110,80L45,-30" fill="none" stroke="#FFF4E0" strokeWidth={7} strokeLinecap="round" /><path d="M0,-185L45,-30H0Z" fill="#D9412F" />{[0, 1].map((i) => <path key={i} d={`M${-210 + i * 40},${112 + i * 30}q35,${-16 + 8 * Math.sin(t * 6 + i)} 70,0t70,0t70,0t70,0t70,0`} fill="none" stroke="#3A6EE8" strokeWidth={8} strokeLinecap="round" />)}</g>}
        {/* diều: nan chéo, đuôi phấp phới */}
        {det(2) > 0 && (
          <g fill="none" stroke="#FFF4E0" strokeWidth={7} strokeLinecap="round" opacity={det(2)}>
            <path d="M0,-175V190M-112,-30H112" />
            <path d={`M0,198 q${30 * Math.sin(t * 5)},40 0,80 q${-34 * Math.sin(t * 5 + 1)},40 0,${80 * det(2)}`} stroke="#FF5A4E" strokeWidth={8} />
            {[0, 1].map((i) => <path key={i} d={`M-14,${250 + i * 70}l28,14l-28,14Z`} fill="#FFD166" stroke="none" />)}
          </g>
        )}
        {/* bút chì: đầu gỗ, ruột chì, dải kim loại */}
        {det(3) > 0 && (
          <g transform="rotate(38)" opacity={det(3)}>
            <path d="M-44,135L0,215L44,135Z" fill="#FFE2B0" /><path d="M-15,188L0,215L15,188Z" fill="#2B2219" />
            <rect x={-44} y={-215} width={88} height={48} fill="#FF7A8A" /><rect x={-44} y={-170} width={88} height={22} fill="#C9CED6" />
            <path d="M-14,-140V128M16,-140V128" stroke="#E0A21F" strokeWidth={5} />
          </g>
        )}
        {/* cặp sách: nắp, khoá, quai */}
        {det(4) > 0 && (
          <g opacity={det(4)}>
            <path d="M-134,-40Q0,30 134,-40V-110Q0,-170 -134,-110Z" fill="#D9741A" />
            <rect x={-24} y={-22} width={48} height={56} rx={8} fill="#FFF4E0" /><rect x={-10} y={-2} width={20} height={20} rx={4} fill="#D9741A" />
            <path d="M-60,-150Q0,-225 60,-150" fill="none" stroke="#D9741A" strokeWidth={16} strokeLinecap="round" />
          </g>
        )}
        {/* trường: mái, cửa, cửa sổ, cờ, tên trường */}
        {det(5) > 0 && (
          <g opacity={det(5)}>
            <path d="M-215,-30L0,-175L215,-30Z" fill="#E84A5F" stroke="#FFF4E0" strokeWidth={8} strokeLinejoin="round" />
            <rect x={-38} y={50} width={76} height={100} fill="#3A6EE8" />
            {[-150, -95, 95, 150].map((wx) => <rect key={wx} x={wx - 20} y={20} width={40} height={52} fill="#FFD166" />)}
            <path d="M0,-175V-255" stroke="#2B2219" strokeWidth={6} /><path d={`M0,-255 q26,${-8 + 6 * Math.sin(t * 6)} 52,0 v30 q-26,${8 - 6 * Math.sin(t * 6)} -52,0Z`} fill="#E03C31" />
            <text className="geo" textAnchor="middle" y={-8} fontSize={25} fontWeight={900} fill="#2B2219" letterSpacing={2}>TH HỒNG DƯƠNG</text>
          </g>
        )}
      </g>
      {/* ô vuông cuối là viên gạch đầu tiên của trường học: chữ "LỚP 1" và ba hình cơ bản báo trước chương sau */}
      {k === 5 && u >= 1 && grow < 0.4 && (
        <g transform={`translate(${x},${y})`} opacity={settle * (1 - grow * 2.5)}>
          <text className="geo" textAnchor="middle" y={-20} fontSize={64} fontWeight={900} fill="#F1E9DA">LỚP 1</text>
          <circle cx={-66} cy={62} r={26 * settle} fill="#F2B705" /><rect x={-26} y={36} width={52 * settle} height={52} fill="#1E4FA3" /><path d="M40,88L66,36L92,88Z" fill="#111" opacity={settle} />
        </g>
      )}
      {/* nhãn đồ vật: chữ thường, đậm, nằm góc dưới trái */}
      {cur.name && <text className="geo" x={80} y={650} fontSize={58} fontWeight={900} fill={ink} opacity={(u >= 1 ? settle : 1 - u * 4) * 0.95} transform={`translate(${(1 - (u >= 1 ? settle : 1)) * -30},0)`}>{cur.name}</text>}
    </g>
  );
};
