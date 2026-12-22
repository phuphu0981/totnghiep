// Toán chuyển động thuần, không đụng React hay DOM, để test được bằng node.

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const smooth = (u: number) => u * u * (3 - 2 * u);
// nảy quá đích rồi dội về, kiểu lò xo của con rối giấy
export const back = (u: number) => {
  if (u >= 1) return 1;
  const s = 1.9, v = u - 1;
  return 1 + v * v * ((s + 1) * v + s);
};
// con rối diễn "on twos": 12 tư thế mỗi giây
export const twos = (t: number) => Math.floor(t * 12 + 1e-6) / 12;
export const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const D = Math.PI / 180;

export type Face = "smile" | "talk" | "wow" | "sleep" | "sad" | "grin" | "huh" | "proud";
export type Age = "baby" | "kid" | "teen" | "adult";
// Góc tính bằng độ. Tay [vai, khuỷu] và chân: 0 là buông thẳng xuống, dương là đưa về phía trước rồi lên trên.
// r: xoay cả người quanh hông (độ, chiều kim đồng hồ). lift: độ cao so với mặt đất (bóng đổ theo nó).
export type Pose = {
  x: number; y: number; r: number; dir: number; s: number; face: Face; hr: number;
  aL: [number, number]; aR: [number, number]; lL: number; lR: number; lift: number; sq: number; pop: number;
};
export const POSE: Pose = {
  x: 0, y: 0, r: 0, dir: 1, s: 1, face: "smile", hr: 0,
  aL: [-8, -8], aR: [6, 8], lL: -4, lR: 5, lift: 0, sq: 0, pop: 0,
};

// Đầu to tròn, người nhỏ: tỉ lệ của bốn độ tuổi.
export const BODY: Record<Age, { hr: number; tw: number; th: number; ua: number; fa: number; leg: number; lw: number }> = {
  baby: { hr: 44, tw: 46, th: 42, ua: 17, fa: 15, leg: 22, lw: 15 },
  kid: { hr: 42, tw: 48, th: 60, ua: 26, fa: 24, leg: 42, lw: 16 },
  teen: { hr: 40, tw: 54, th: 80, ua: 34, fa: 32, leg: 64, lw: 18 },
  adult: { hr: 40, tw: 58, th: 88, ua: 38, fa: 36, leg: 72, lw: 19 },
};

// Một điểm trong hệ của con rối ra toạ độ khung tranh (xoay quanh hông, lật theo hướng, phóng theo cỡ).
function world(p: Pose, age: Age, x: number, y: number): [number, number] {
  const hip = -BODY[age].leg, R = p.r * D, dy = y - hip;
  const rx = x * Math.cos(R) - dy * Math.sin(R), ry = hip + x * Math.sin(R) + dy * Math.cos(R);
  return [p.x + p.dir * rx * p.s, p.y - p.lift + ry * p.s];
}
export const SHOULDER = 0.34; // vai cách trục giữa người bao nhiêu phần bề ngang thân
export function hand(p: Pose, age: Age, near = true): [number, number] {
  const b = BODY[age], [a, e] = near ? p.aR : p.aL, sy = -b.leg - b.th + 12;
  return world(p, age, (near ? 1 : -1) * b.tw * SHOULDER + Math.sin(a * D) * b.ua + Math.sin((a + e) * D) * b.fa, sy + Math.cos(a * D) * b.ua + Math.cos((a + e) * D) * b.fa);
}
// [tâm đầu x, y, bán kính đầu]: đuôi bong bóng thoại chỉ về tâm đầu và dừng ở mép đầu
export function head(p: Pose, age: Age): [number, number, number] {
  const b = BODY[age];
  return [...world(p, age, 0, -b.leg - b.th - b.hr * 0.82), b.hr * p.s];
}

// Khoá hình: [thời điểm bắt đầu chuyển, tư thế đích]. Chuyển trong d giây (mặc định 0.3) bằng lò xo nảy;
// hop > 0 thì nhảy vòng cung cao hop, co chân giữa chừng và nhún khi chạm đất. Đổi mặt thì đầu phồng lên một nhịp.
export type Key = [number, Partial<Pose> & { hop?: number; d?: number }];
const strip = ({ hop: _h, d: _d, ...r }: Key[1]) => r;
export function track(t: number, keys: Key[], base: Pose = POSE): Pose {
  const tt = t; // khoá hình chạy liền khung (trước đây 12 tư thế một giây); cảnh nào muốn giật "on twos" thì tự gọi twos()
  let from: Pose = { ...base, ...strip(keys[0][1]) }, out: Pose = { ...from };
  for (let i = 1; i < keys.length; i++) {
    const [k, kp] = keys[i];
    if (tt < k) break;
    const hop = kp.hop ?? 0, d = kp.d ?? (hop ? 0.42 : 0.3);
    const to: Pose = { ...from, ...strip(kp), sq: 0, pop: 0 };
    const ul = clamp((tt - k) / d), u = hop ? smooth(ul) : back(ul), arc = Math.sin(Math.PI * ul);
    out = {
      ...to,
      x: lerp(from.x, to.x, u), y: lerp(from.y, to.y, u), r: lerp(from.r, to.r, u), s: lerp(from.s, to.s, u),
      hr: lerp(from.hr, to.hr, u), lift: lerp(from.lift, to.lift, u),
      aL: [lerp(from.aL[0], to.aL[0], u), lerp(from.aL[1], to.aL[1], u)],
      aR: [lerp(from.aR[0], to.aR[0], u), lerp(from.aR[1], to.aR[1], u)],
      lL: lerp(from.lL, to.lL, u), lR: lerp(from.lR, to.lR, u),
    };
    if (hop) {
      out.lift += hop * arc;
      out.lL = lerp(out.lL, -30, arc);
      out.lR = lerp(out.lR, 26, arc);
      if (tt >= k + d) out.sq = Math.max(0, 1 - (tt - k - d) / 0.17);
    }
    if (kp.face && kp.face !== from.face && tt - k < 0.17) out.pop = 1;
    from = to;
  }
  return out;
}

// Điểm trên đường gấp khúc theo tỉ lệ u (0..1): [x, y, góc độ, các điểm đã đi qua]
export function along(pts: number[][], u: number): [number, number, number, number[][]] {
  const len = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let left = clamp(u) * len.reduce((a, b) => a + b, 0);
  for (let i = 0; i < len.length; i++) {
    const [a, b] = [pts[i], pts[i + 1]];
    if (left <= len[i] || i === len.length - 1) {
      const v = len[i] ? Math.min(1, left / len[i]) : 0, x = lerp(a[0], b[0], v), y = lerp(a[1], b[1], v);
      return [x, y, Math.atan2(b[1] - a[1], b[0] - a[0]) / D, [...pts.slice(0, i + 1), [x, y]]];
    }
    left -= len[i];
  }
  return [pts[0][0], pts[0][1], 0, [pts[0]]];
}
