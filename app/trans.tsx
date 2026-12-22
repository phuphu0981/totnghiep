// Chuyển cảnh: lớp phủ trong hệ toạ độ màn hình 1280×720, kín khung đúng lúc cắt (u = 0).
// Mỗi kiểu làm bằng chất liệu của style sắp tới: giấy xé, cánh cổng xoáy, sóng chất lỏng, ô điểm ảnh…
// u: -1 → 0 là phủ dần lên cảnh cũ, 0 → 1 là tan dần để lộ cảnh mới.
import { clamp, lerp, rnd, seg, smooth } from "./motion.ts";
import type { Trans as Kind } from "./script.ts";

const out = (u: number) => 1 - (1 - u) ** 3; // văng ra nhanh rồi chậm dần
const poly = (pts: number[][]) => "M" + pts.map((p) => p.map((v) => +v.toFixed(1)).join(",")).join("L") + "Z";
const FLAT = ["#2B2BFF", "#F69322", "#FFC62B", "#2EE6A8"];

export function Transition({ kind, u, t }: { kind: Kind; u: number; t: number }) {
  const p = clamp(1 + u), q = clamp(u), on = u <= 0; // p: độ phủ lúc vào, q: độ tan lúc ra
  switch (kind) {
    case "tear": { // một dải giấy rách mép quét ngang khung
      const x = lerp(1340, -1560, (u + 1) / 2), edge = (x0: number, s: number) => Array.from({ length: 19 }, (_, i) => [x0 + (rnd(i * 7 + s) - 0.5) * 70, i * 40]);
      const d = poly([...edge(x, 1), ...edge(x + 1500, 9).reverse()]);
      return <g><path d={d} fill="#2B2219" opacity={0.3} transform="translate(-18,10)" /><path d={d} fill="#F1E8D2" /><path d={d} fill="none" stroke="#FBF5E6" strokeWidth={10} /></g>;
    }
    case "portal": { // cánh cổng xanh bạc hà phồng lên nuốt khung hình, rồi co lại nhả ra cảnh mới; vành lồi lõm sôi 12 lần một giây
      const k = on ? p * p : 1 - smooth(q), f = Math.floor(t * 12), R = 820 * k;
      const ring = (r: number) => "M" + Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * Math.PI * 2, m = r * (1 + (rnd(i * 3 + f) - 0.5) * 0.14); return `${(640 + Math.cos(a) * m).toFixed(0)},${(360 + Math.sin(a) * m).toFixed(0)}`; }).join("L") + "Z";
      return k > 0.01 ? (
        <g strokeLinejoin="round">
          <path d={ring(R + 26)} fill="#0E6E63" stroke="#1B1330" strokeWidth={10} /><path d={ring(R * 0.86)} fill="#17A58F" />
          {[0, 1, 2, 3].map((i) => <path key={i} d={`M0,0C${R * 0.3},${-R * 0.14} ${R * 0.7},${-R * 0.06} ${R * 0.8},${R * 0.26}C${R * 0.55},${R * 0.06} ${R * 0.3},${R * 0.06} 0,0Z`} fill="#7CFFD9" transform={`translate(640,360) rotate(${i * 90 + t * 260})`} />)}
          <circle cx={640} cy={360} r={R * 0.3} fill="#E9FFF8" />
        </g>
      ) : null;
    }
    case "scan": { // vạch quét màu lam chạy từ trên xuống, để lại màn hình tối
      const y = on ? smooth(p) * 720 : 0, y2 = on ? 0 : smooth(q) * 720, edge = on ? y : y2;
      return (
        <g>
          <rect y={y2} width={1280} height={on ? y : 720 - y2} fill="#031014" />
          <rect y={edge - 3} width={1280} height={6} fill="#00E5FF" /><rect y={edge - 26} width={1280} height={52} fill="#00E5FF" opacity={0.18} />
          {Array.from({ length: 12 }, (_, i) => <rect key={i} x={i * 110 + 20} y={edge + (on ? -60 : 14)} width={60} height={3} fill="#00E5FF" opacity={0.25 + rnd(i + Math.floor(t * 24)) * 0.6} />)}
        </g>
      );
    }
    case "flash": return <rect width={1280} height={720} fill="#FFF8F2" opacity={on ? p * p : 1 - smooth(q)} />;
    case "iris": // vầng trăng phồng lên nuốt cả khung, rồi tan vào nền cùng màu của cảnh mới
      return <g opacity={on ? 1 : 1 - smooth(seg(q, 0, 0.6))}><circle cx={640} cy={360} r={on ? 20 + 760 * p * p : 800} fill="#FFE9C9" /></g>;
    case "dot": // khung khép lại thành một chấm sáng: đầu bút của nét vẽ sắp tới
      return (
        <g opacity={on ? 1 : 1 - smooth(q)}>
          <path d={`M0,0H1280V720H0Z M640,360 m${-r0(p)},0 a${r0(p)},${r0(p)} 0 1 0 ${2 * r0(p)},0 a${r0(p)},${r0(p)} 0 1 0 ${-2 * r0(p)},0Z`} fill="#0B1320" fillRule="evenodd" />
          {p > 0.9 && <circle cx={640} cy={360} r={5} fill="#E9D7A5" />}
        </g>
      );
    case "frame": { // Memphis: giấy trắng ấm khép vào từ bốn phía quanh một cái lỗ hữu cơ; cảnh mới tự mọc khung ra từ tâm
      const k = on ? (1 - p) ** 2 : 0, hole = Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2, r = (Math.abs(Math.cos(a)) ** 4 + Math.abs(Math.sin(a)) ** 4) ** -0.25 * (1 + Math.sin(a * 5 + 1) * 0.02 + (rnd(i + Math.floor(t * 12) * 7) - 0.5) * 0.02); return [640 + Math.cos(a) * r * 760 * k, 360 + Math.sin(a) * r * 430 * k]; });
      return <path d={"M0,0H1280V720H0Z" + (k > 0.002 ? poly(hole) : "")} fill="#FFFCF6" fillRule="evenodd" opacity={on ? 1 : 1 - smooth(seg(q, 0, 0.5))} />;
    }
    case "tiles": { // các ô hình thoi màu phấn lật vào theo đường chéo
      const n = 8, m = 5, cols = ["#CDBBEA", "#BFE8D4", "#FFD6C2", "#B9DDF5", "#F6F1FF"];
      return (
        <g>
          {Array.from({ length: n * m }, (_, k) => {
            const i = k % n, j = Math.floor(k / n), delay = ((i + j) / (n + m)) * 0.6, s = on ? seg(p, delay, delay + 0.4) : 1 - seg(q, delay, delay + 0.4);
            if (s <= 0) return null;
            return <rect key={k} x={i * 160 + 80 - 80 * s} y={j * 160 - 40} width={160 * s + 0.6} height={160.6} fill={cols[(i * 3 + j * 2) % cols.length]} transform={`rotate(${(1 - s) * 90} ${i * 160 + 80} ${j * 160 + 40})`} />;
          })}
        </g>
      );
    }
    case "ink": { // manga: mấy vệt mực xiên quét kín trang theo chiều đọc, hai khung hình đảo màu, rồi mực rút đi để lộ trang mới
      const f = Math.floor(t * 12);
      return (
        <g>
          {[0, 1, 2, 3, 4].map((i) => {
            const d = i * 0.1, a = on ? out(seg(p, d, d + 0.6)) : 1, b = on ? 0 : seg(q, d * 0.8 + 0.12, d * 0.8 + 0.6) ** 2, y = i * 144;
            return <path key={i} d={`M${-90 + 1460 * b},${y - 4}H${-90 + 1460 * a}l60,152H${-30 + 1460 * b}Z`} fill="#121212" />;
          })}
          {!on && q < 0.12 && <rect width={1280} height={720} fill="#F3F0E8" />}
          {p > 0.75 && q < 0.5 && Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * Math.PI * 2 + rnd(i + f) * 0.1, r0 = 250 + rnd(i * 3 + f) * 170, w = 0.012 + rnd(i * 5 + f) * 0.022; return <path key={i} d={poly([[640 + Math.cos(a) * r0, 360 + Math.sin(a) * r0], [640 + Math.cos(a - w) * 1100, 360 + Math.sin(a - w) * 1100], [640 + Math.cos(a + w) * 1100, 360 + Math.sin(a + w) * 1100]])} fill={!on && q < 0.12 ? "#121212" : "#F3F0E8"} opacity={on ? 1 : 1 - seg(q, 0.12, 0.5)} />; })}
        </g>
      );
    }
    case "wipe": // mấy dải màu phẳng xiên trượt qua, lệch nhau vài khung
      return (
        <g>
          {FLAT.map((c, i) => {
            const d = i * 0.12, x = on ? lerp(-1700, -160, out(seg(p, d, d + 0.64))) : lerp(-160, 1500, seg(q, d, d + 0.64) ** 2);
            return <path key={c} d={`M${x},-20 h${1620 - i * 110} l-150,760 h${-(1620 - i * 110)}Z`} fill={c} />;
          })}
        </g>
      );
    case "wave": { // một con sóng chất lỏng tràn qua khung: mép trước có mấy chỗ phồng lệch pha
      const front = (x0: number, ph: number) => Array.from({ length: 25 }, (_, i) => [x0 + Math.sin(i * 0.55 + ph) * 60 + Math.sin(i * 1.3 + ph * 1.7) * 26, i * 30]);
      const x1 = on ? lerp(-140, 1420, out(p)) : 1440, x0 = on ? -200 : lerp(-140, 1420, q * q), d = poly([...front(x0, t * 3 + 2), ...front(x1, t * 4).reverse()]);
      return <g><path d={d} fill="#1B3FA8" /><path d={d} fill="none" stroke="#7FE3FF" strokeWidth={10} opacity={0.8} /><path d={poly([...front(x0 + 30, t * 3 + 2), ...front(x1 - 70, t * 4).reverse()])} fill="#2F6BE0" /></g>;
    }
    case "mosaic": { // các ô điểm ảnh hiện ra rồi biến mất theo thứ tự ngẫu nhiên
      const n = 32, m = 18, k = on ? p : 1 - q;
      return <g>{Array.from({ length: n * m }, (_, i) => (rnd(i * 1.37 + 5) < k * 1.02 ? <rect key={i} x={(i % n) * 40} y={Math.floor(i / n) * 40} width={40.5} height={40.5} fill={["#1B1F3B", "#2A2350", "#1B1F3B", "#F69322"][Math.floor(rnd(i + 3) * 3.2)]} /> : null))}</g>;
    }
    case "peel": { // một miếng dán viền trắng đập kín khung, rồi bị bóc đi từ góc dưới phải
      const k = out(p), d = "M-760,-450H760V450H-760Z";
      const tf = on ? `translate(640,360) scale(${lerp(2.6, 1.04, k)}) rotate(${lerp(-16, 0, k)})` : `translate(${640 - 1900 * q * q},${360 - 700 * q * q}) rotate(${-26 * q})`;
      return <g opacity={on ? clamp(p * 5) : 1}><path d={d} transform={tf + " translate(16,22)"} fill="#1B1B5E" opacity={0.25} /><path d={d} transform={tf} fill="#E9EDF2" stroke="#fff" strokeWidth={34} strokeLinejoin="round" /><g transform={tf}><circle r={150} fill="#F69322" /><path d="M-70,6L-20,58L78,-52" fill="none" stroke="#fff" strokeWidth={34} strokeLinecap="round" strokeLinejoin="round" /></g></g>;
    }
    case "power": { // tắt màn hình đèn hình: khung hình sập lại thành một vạch sáng, rồi một chấm; cảnh mới tự bật nguồn
      const e = on ? p * p : 1;
      return (
        <g opacity={on ? 1 : 1 - smooth(q)}>
          <rect width={1280} height={360 * e} fill="#0E0803" /><rect y={720 - 360 * e} width={1280} height={360 * e} fill="#0E0803" />
          {on && p > 0.25 && <rect x={640 - 640 * (1 - clamp((p - 0.82) / 0.18))} y={360 * e - 3} width={1280 * (1 - clamp((p - 0.82) / 0.18))} height={Math.max(6, 720 - 720 * e)} fill="#FFE6A8" opacity={clamp((p - 0.25) * 2)} />}
          {p > 0.97 && on && <circle cx={640} cy={360} r={8} fill="#fff" />}
        </g>
      );
    }
    case "glow": { // quầng sáng cam hồng loang kín khung rồi tan chậm
      const a = on ? smooth(p) : 1 - smooth(q);
      return <g opacity={a}><rect width={1280} height={720} fill="#120B2A" /><circle cx={420} cy={300} r={700} fill="url(#tr-glow1)" /><circle cx={940} cy={470} r={640} fill="url(#tr-glow2)" /></g>;
    }
  }
}
const r0 = (p: number) => Math.max(0.01, 760 * (1 - p) ** 2);

export const TransDefs = () => (
  <defs>
    <radialGradient id="tr-glow1"><stop offset="0" stopColor="#FF8A3D" /><stop offset="1" stopColor="#FF8A3D" stopOpacity="0" /></radialGradient>
    <radialGradient id="tr-glow2"><stop offset="0" stopColor="#E5489B" /><stop offset="1" stopColor="#E5489B" stopOpacity="0" /></radialGradient>
  </defs>
);
