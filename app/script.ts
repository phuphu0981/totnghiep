// Kịch bản phim: 16 chương, mỗi chương một style (phần lớn từ bộ "15 Motion Design Styles", mg-styles-15, và Lemo-Opuscar).
// Ở đây giữ vị trí từng ô trên trang, thời lượng, đường máy quay, kiểu chuyển cảnh, phụ đề, tiếng động và nhạc.
// Phần vẽ nằm ở app/scenes/, theo cùng mốc giờ ở đây.
import { EVENT } from "./config.ts";
import { lerp, seg, smooth } from "./motion.ts";

export type Snd =
  | "slap" | "bigslap" | "snip" | "tear" | "step" | "whistle" | "stamp" | "pin" | "pop" | "splash"
  | "chime" | "zzz" | "fanfare" | "applause" | "whoosh" | "rainOn" | "rainOff"
  | "boing" | "ding" | "scratch" | "beep" | "lock" | "alarm" | "static" | "gloop" | "drip" | "coin" | "jump"
  | "drum" | "click" | "tick" | "shimmer" | "thud" | "squish" | "swell" | "laser" | "snare" | "riser" | "pen" | "hit" | "tread" | "bells" | "toot" | "burst" | "gust" | "dash" | "yip" | "land"
  | "woof" | "meow" | "squeak" | "baa" | "bleat" | "hoot" | "quack" | "thunk" | "creak" | "lift" | "clack" | "howl"
  | `tr-${Trans}`;
// Chuyển cảnh: một lớp phủ kín khung hình đúng lúc cắt, làm bằng chất liệu của style sắp tới.
export type Trans = "tear" | "portal" | "scan" | "flash" | "iris" | "frame" | "ink" | "wipe" | "dot" | "tiles" | "wave" | "mosaic" | "peel" | "power" | "glow";
export type Shot = {
  id: string; x: number; y: number; w: number; dur: number;
  trans?: Trans; // cách đi vào ô này (ô đầu thì máy quay đẩy từ cả trang vào)
  year: (t: number) => number;
  title: string; style: string; // dòng tên cảnh và tên style trên thanh dưới
  smooth?: boolean; // hình chạy đủ khung của màn hình thay vì 24 khung một giây (cảnh 3D lượn máy)
  bpm: number; grain?: number; // nhịp nhạc của chương (nhạc khoá vào giờ phim); độ đậm vân giấy phủ lên chương
  cuts?: [number, number, number, number, number][]; // cận cảnh [từ, tới, tâm x, tâm y, rộng], toạ độ trong ô
  caps: [number, number, string][]; cues: [number, Snd][];
 poster: number; };

export const H = 720, W = 1280, GAP = 40;
// Trang truyện là một cuộn phim nằm ngang: 16 ô nối nhau thành một hàng.
const N = 16;
export const PAGE = { w: GAP + N * (W + GAP), h: 220 + H + GAP + 20 };
const B = EVENT.born;
const every = (from: number, step: number, n: number, s: Snd) => Array.from({ length: n }, (_, i) => [from + i * step, s] as [number, Snd]);
const at = (i: number) => ({ x: GAP + i * (W + GAP), y: 220, w: W });

export const SHOTS: Shot[] = ([
  {
    id: "birth", poster: 9.1, title: "LÀNG PHƯƠNG NHỊ", style: "Collage / Cut-out", dur: 9.6, bpm: 92, year: () => B,
    cuts: [[3.15, 3.75, 620, 410, 640], [5.8, 7.6, 480, 470, 800]],
    caps: [[0.4, 3.7, "Ngày xửa ngày xưa, ở làng Phương Nhị…"], [3.7, 9.6, "…có một cậu bé tên Phú cất tiếng khóc chào đời."]],
    cues: [...every(0.08, 0.09, 6, "click"), ...every(0.65, 0.18, 7, "snip"), [2.5, "bigslap"], [3.15, "pin"], ...every(3.9, 0.5, 3, "step"), [5.9, "pop"], [7.9, "slap"], [8.25, "tear"]],
  },
  {
    id: "boil", poster: 4.6, title: "GIẤC MƠ BẮT ĐẦU", style: "Frame-by-Frame · Line Boil", dur: 8.5, bpm: 100, trans: "tear", year: () => B + 3,
    caps: [[0.3, 4, "Hồi bé, Phú hay ngủ quên trên đống rơm."], [4, 8.5, "Và mơ cưỡi máy bay giấy bay thật cao."]],
    cues: [[0.5, "zzz"], [1.4, "zzz"], [2.2, "chime"], [2.6, "whoosh"], [3.6, "boing"], [4.1, "pop"], [5.2, "whoosh"], [6.4, "pop"], [6.5, "chime"], [7.6, "riser"]],
  },
  {
    id: "toon", poster: 5.6, title: "PHÚ 3000", style: "Sci-Fi Sitcom Toon", dur: 9, bpm: 120, trans: "portal", grain: 0.15, smooth: true, year: () => 3000,
    caps: [[0.4, 4.0, "Trong mơ, lũ đĩa bay bắt mất con trâu của nhà."], [4.0, 9, "Máy bay giấy hoá chiến đấu cơ PHÚ 3000, bay đi đòi trâu."]],
    cues: [[0.2, "swell"], [0.55, "whoosh"], [1.75, "boing"], [2.2, "pop"], [3.3, "pop"], [3.6, "click"], [4.0, "hit"], [4.15, "whoosh"], [4.7, "laser"], [4.82, "squish"], [5.4, "laser"], [5.52, "squish"], [6.1, "laser"], [6.22, "squish"], [7.2, "boing"], [7.6, "stamp"], [7.5, "whoosh"], [8.3, "riser"]],
  },
  {
    id: "hud", poster: 6.8, title: "DÒ TÌM TƯƠNG LAI", style: "Cyberpunk HUD / FUI", dur: 9.5, bpm: 96, trans: "scan", grain: 0.2, year: () => 3000,
    caps: [[0.4, 5.2, "Buồng lái dò tìm một thứ ở rất xa: tương lai."], [5.2, 9.5, "Đã khoá mục tiêu: 54 Triều Khúc. Giờ đến: 2022."]],
    cues: [...every(0.3, 0.16, 6, "tick"), [1.6, "beep"], [2.4, "beep"], [3.2, "beep"], ...every(3.6, 0.5, 3, "beep"), [5.1, "lock"], [5.8, "alarm"], [7.2, "beep"], [8.9, "riser"]],
  },
  {
    id: "bubble", poster: 4.2, title: "BAY TRONG MƠ", style: "Dreamy Bubble", dur: 9, bpm: 96, trans: "flash", grain: 0.15, smooth: true, year: () => B + 3,
    caps: [[0.4, 4.6, "Trong mơ, Phú dang tay bay qua xứ bong bóng và đồ chơi."], [4.6, 9, "Rồi mẹ gọi. Bong bóng vỡ, chỉ lời hứa ở lại."]],
    cues: [[0.2, "swell"], [0.85, "pop"], [0.9, "chime"], [2.1, "whoosh"], ...every(2.5, 0.3, 8, "tick"), [3.9, "boing"], [4.8, "chime"], [5.6, "whoosh"], [7.0, "ding"], [7.4, "ding"], ...every(7.45, 0.22, 6, "pop"), [8.3, "shimmer"]],
  },
  {
    id: "morph", poster: 4.9, title: "LỚN LÊN", style: "Shape Morph", dur: 8, bpm: 120, trans: "iris", grain: 0.3, year: (t) => B + [3, 3, 4, 5, 6, 6, 6][t < 1.45 ? 0 : Math.min(6, Math.floor(t - 1.45) + 1)],
    caps: [[0.3, 8, "Chớp mắt, thuyền giấy thành cánh diều, thành cặp sách."]],
    cues: [...every(1, 1, 6, "whoosh"), ...every(1.4, 1, 6, "pop")],
  },
  {
    id: "memphis", poster: 9.4, title: "TRƯỜNG HỒNG DƯƠNG", style: "Memphis Diorama", dur: 10, bpm: 120, trans: "frame", grain: 0.2, smooth: true, year: (t) => (t >= 6.5 ? B + 15 : B + 6 + Math.max(0, Math.min(8, Math.floor((t - 2) / 0.5)))),
    caps: [[0.3, 6.4, "Trường Hồng Dương: mỗi năm một lớp, đều như nhịp trống."], [6.4, 10, "Chín năm, chín lớp. Hè về, phượng nở kín sân trường."]],
    cues: [[0.2, "swell"], [1.1, "pop"], ...every(2, 0.5, 9, "drum"), ...every(2.06, 0.5, 9, "ding"), [6.5, "boing"], [6.65, "swell"], [7.0, "pop"], [7.3, "chime"], [8.4, "shimmer"]],
  },
  {
    id: "manga", poster: 5.9, title: "THPT NGUYỄN DU · 12A2", style: "Manga Panels", dur: 10, bpm: 160, trans: "ink", grain: 0.5, year: (t) => B + (t >= 6.75 ? 18 : 17),
    caps: [[0.3, 5.25, "Cấp 3 Nguyễn Du, lớp 12A2. Phú ít nói lắm."], [5.25, 10, "Nhưng hễ cả lớp rủ đi chơi là chưa vắng bao giờ."]],
    // mỗi ô lên mực là một tiếng cọ, đi trước phách một chút; 160 nhịp một phút nên mỗi phách 0,375 giây
    cues: [[0.3, "pen"], [1.42, "pen"], [2.55, "pen"], [2.95, "pop"], [3.68, "pen"], [4.1, "drip"], [4.5, "pop"], [5.25, "hit"], [5.33, "boing"], [6.75, "hit"], [6.85, "whoosh"], [7.05, "pen"], [7.42, "pen"], [7.8, "pen"], [8.625, "stamp"], [9.05, "shimmer"]],
  },
  {
    id: "flat", poster: 8.7, title: "GIẤY BÁO TRÚNG TUYỂN", style: "Flat Vector", dur: 9.5, bpm: 120, trans: "wipe", grain: 0.2, year: () => B + 18,
    caps: [[0.3, 9.5, "Rồi một phong thư đổi đời: trúng tuyển UTT."]],
    cues: [[0.35, "boing"], ...every(1.3, 0.12, 6, "pop"), [2.6, "whoosh"], [3.6, "pop"], [4.6, "ding"], [5.4, "whoosh"], [6.0, "pen"], [6.5, "ding"], [6.1, "ding"], [6.9, "pop"], [7.4, "whoosh"], [7.75, "boing"], [8.1, "coin"]],
  },
  {
    id: "line", poster: 10.2, title: "LÊN HÀ NỘI · 21 KM", style: "Line Art", dur: 11, bpm: 66, trans: "dot", grain: 0.3, year: () => B + 18,
    caps: [[0.3, 6, "Mười tám tuổi, một nét vẽ liền từ Phương Nhị…"], [6, 11, "…qua cầu Trắng, Hà Đông, tới Triều Khúc. 21 km."]],
    cues: [[0.05, "pen"], [1, "tick"], [2.1, "tick"], [2.4, "pen"], [3.2, "tick"], [4.3, "tick"], [4.6, "pen"], [5.6, "tick"], [6.4, "pen"], [6.9, "tick"], [7.7, "chime"], [8.1, "swell"], ...every(9.25, 0.25, 4, "tick")],
  },
  {
    id: "island", poster: 5.6, title: "TRIỀU KHÚC", style: "Low-poly Isometric Island", dur: 10, bpm: 108, trans: "tiles", grain: 0, smooth: true, year: () => B + 18,
    caps: [[0.3, 5.6, "Triều Khúc mọc lên quanh Phú: ngõ nhỏ, nhà cao."], [5.6, 10, "Rồi mây kéo tới. Mùa mưa Hà Nội bắt đầu."]],
    cues: [...every(0.3, 0.19, 8, "drip"), ...every(1.8, 0.25, 12, "step"), ...every(2.05, 0.5, 4, "pop"), [4.9, "thud"], [5.06, "ding"], [5.35, "pop"], [6.2, "rainOn"], [6.4, "swell"], ...every(6.7, 0.3, 6, "pin"), [9.4, "gloop"]],
  },
  {
    id: "liquid", poster: 6.4, title: "VỊNH TRIỀU KHÚC", style: "Liquid Motion", dur: 11, bpm: 90, trans: "wave", grain: 0.2, year: () => B + 18,
    caps: [[0.3, 5.4, "Triều Khúc mùa mưa: nước ngập quá mông."], [5.4, 11, "Có hôm Phú bơi tới lớp, ba lô giơ cao khỏi đầu."]],
    cues: [...every(0.3, 0.35, 5, "drip"), [2.2, "gloop"], [3, "gloop"], [3.4, "pop"], [4.4, "splash"], [4.5, "swell"], [6.2, "pop"], [7.2, "gloop"], [8.2, "splash"], [9.4, "drip"], [10.4, "rainOff"]],
  },
  {
    id: "pixel", poster: 14.3, title: "NHỮNG NĂM Ở UTT", style: "Pixel Art", dur: 15, bpm: 140, trans: "mosaic", grain: 0.15, year: (t) => B + 18 + (t < 4.5 ? 0 : t < 9.5 ? 1 : t < 12.5 ? 2 : 3),
    caps: [
      [0.3, 4.5, "Lên đại học, tự dưng thành… lớp trưởng."],
      [4.5, 9.5, "Trượt môn lập trình C một lần, thi lại thì qua."],
      [9.5, 15, "Học quân sự: chạy vũ trang được giải nhì. Ảo thật."],
    ],
    cues: [[1.4, "coin"], [1.8, "jump"], [4.8, "laser"], [5.4, "hit"], [6.4, "jump"], [7, "laser"], [7.8, "coin"], [8.2, "jump"], [8.8, "jump"], [9.5, "jump"], [11.6, "coin"], [12, "coin"], [12.1, "chime"]],
  },
  {
    id: "sticker", poster: 2.5, title: "PHÚ BẰNG SỐ LIỆU", style: "Sticker Explainer", dur: 11.5, bpm: 110, trans: "peel", year: () => EVENT.graduate,
    caps: [[0.3, 4.9, "Để có một tấm bằng, cần những gì?"], [4.9, 11.5, "22 năm, 16 năm đi học, 21 km, 1 lần thi lại."]],
    cues: [[0.3, "slap"], ...every(1.2, 0.18, 5, "pop"), [2.7, "whoosh"], ...every(3.2, 0.1, 14, "tick"), [4.9, "whoosh"], [5.4, "pen"], [6.9, "whoosh"], ...every(7.3, 0.08, 8, "click"), [8.3, "beep"], [8.9, "ding"], [9.4, "whoosh"], [10, "thud"]],
  },
  {
    id: "crt", poster: 6.3, title: "ĐÊM NOEL 25/12", style: "CRT ASCII Terminal", dur: 9.6, bpm: 100, trans: "power", grain: 0, year: () => EVENT.graduate,
    caps: [[0.5, 5, "25/12/2026: đêm Noel, cây thông lên đèn."], [5, 9.6, "Ngủ một giấc nữa thôi: mai là lễ tốt nghiệp."]],
    cues: [[0.05, "thud"], [0.35, "beep"], ...every(1.0, 0.09, 6, "click"), ...every(1.8, 0.08, 12, "click"), ...every(2.3, 0.17, 12, "tick"), ...every(4.6, 0.08, 9, "click"), [5.0, "ding"], ...every(5.6, 0.09, 8, "click"), [6.3, "beep"], [6.9, "riser"]],
  },
  {
    id: "aurora", poster: 11, title: "LỄ TỐT NGHIỆP", style: "Aurora & Glassmorphism", dur: 13, bpm: 60, trans: "glow", grain: 0.35, year: () => EVENT.graduate,
    caps: [[0.4, 5.2, "Và rồi, ngày 26/12/2026…"], [5.2, 13, "Phú tốt nghiệp Công nghệ thông tin. Mời bạn tới dự."]],
    cues: [[0.4, "shimmer"], [2.2, "tick"], [3.2, "tick"], [4.2, "whistle"], [5.4, "fanfare"], [5.6, "applause"], [7.4, "shimmer"], [9.6, "tick"], [10.4, "ding"]],
  },
] satisfies Omit<Shot, "x" | "y" | "w">[]).map((s, i) => ({ ...s, ...at(i) }));

// ---- dòng thời gian: lướt ngang cả cuộn phim tới ô cuối, quay về ô 1, đẩy vào, rồi các chương nối nhau không nghỉ
export const SCROLL = 6, HOLD = 0.7, OPEN = 8, PUSH = 1.4, T_IN = 0.42, T_OUT = 0.5; // lớp chuyển cảnh phủ dần trong T_IN giây trước nhát cắt, tan trong T_OUT giây sau
export const STARTS: number[] = [];
let clock = OPEN + PUSH;
for (const s of SHOTS) { STARTS.push(clock); clock += s.dur; }
export const END_AT = clock; // lùi ra nhìn mấy ô cuối cuộn phim, rồi quay lại tấm thiệp ở ô cuối
export const END_CUES: [number, Snd][] = [[0.1, "whoosh"], [2.6, "chime"], [4.4, "whoosh"], [6.4, "shimmer"]];
export const BACK_AT = 6.6; // sau chừng này giây kể từ END_AT, máy quay đã về lại tấm thiệp

export const CUES: [number, Snd][] = [
  ...SHOTS.flatMap((s, i) => s.cues.map(([t, n]) => [STARTS[i] + t, n] as [number, Snd])),
  // mỗi lớp chuyển cảnh có tiếng riêng, bắt đầu cùng lúc lớp phủ bắt đầu che cảnh cũ
  ...SHOTS.flatMap((s, i) => (s.trans ? [[STARTS[i] - T_IN, `tr-${s.trans}`] as [number, Snd]] : [])),
  ...END_CUES.map(([t, n]) => [END_AT + t, n] as [number, Snd]),
  ...([[0.1, "whoosh"], [SCROLL + HOLD, "whoosh"], [OPEN, "pop"]] as [number, Snd][]),
].sort((a, b) => a[0] - b[0]);
// rung máy theo sức nặng của cú đập
export const SHAKE: Partial<Record<Snd, number>> = { slap: 5, bigslap: 13, stamp: 14, pin: 3, hit: 9, thud: 7 };

// ---- máy quay: [tâm x, tâm y, bề rộng], khung luôn 16:9
export type Rect = [number, number, number];
// hai đầu cuộn phim lúc lướt: khung rộng chừng hai ô
const VIEW = 2800, MID = 220 + H / 2 - 40;
export const FIRST: Rect = [VIEW / 2 - 110, MID, VIEW], LASTV: Rect = [PAGE.w - VIEW / 2 + 110, MID, VIEW];
const rectOf = (s: Shot): Rect => [s.x + s.w / 2, s.y + (s.w * 9) / 32, s.w];
const inout = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);
const mixRect = (a: Rect, b: Rect, u: number): Rect => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), Math.exp(lerp(Math.log(a[2]), Math.log(b[2]), u))];

// Trong chương: đẩy chậm vào, thỉnh thoảng cắt cận theo `cuts`. Giữa hai chương là nhát cắt thẳng nấp sau lớp chuyển cảnh.
export function camAt(t: number): { c: Rect } {
  const i = shotAt(t)[0], e = t - END_AT, last = rectOf(SHOTS[SHOTS.length - 1]);
  if (i < 0) return { c: t < SCROLL + HOLD ? mixRect(FIRST, LASTV, smooth(seg(t, 0.3, SCROLL))) : t < OPEN ? mixRect(LASTV, FIRST, inout(seg(t, SCROLL + HOLD, OPEN))) : mixRect(FIRST, rectOf(SHOTS[0]), inout(seg(t, OPEN, OPEN + PUSH))) };
  if (e >= 0) return { c: e < 3.4 ? mixRect(last, LASTV, inout(seg(e, 0, 2.6))) : mixRect(LASTV, last, inout(seg(e, 4.4, BACK_AT))) };
  const s = SHOTS[i], lt = t - STARTS[i], r = rectOf(s);
  const cut = s.cuts?.find(([a, b]) => lt >= a && lt < b);
  if (cut) return { c: [s.x + cut[2], s.y + cut[3], cut[4] * (1 - 0.04 * seg(lt, cut[0], cut[1]))] };
  return { c: [r[0], r[1], r[2] * (1 - 0.03 * smooth(seg(lt, 0, s.dur)))] };
}

// chương đang chiếu: chỉ số và giờ trong chương
export function shotAt(t: number): [number, number] {
  for (let i = SHOTS.length - 1; i >= 0; i--) if (t >= STARTS[i]) return [i, t - STARTS[i]];
  return [-1, 0];
}
// lớp chuyển cảnh: u chạy từ -1 (bắt đầu phủ) qua 0 (phủ kín, đúng lúc cắt) tới 1 (tan hết)
export function transAt(t: number): { kind: Trans; u: number; i: number } | null {
  for (let i = 1; i < SHOTS.length; i++) {
    const d = t - STARTS[i], kind = SHOTS[i].trans;
    if (kind && d > -T_IN && d < T_OUT) return { kind, u: d < 0 ? d / T_IN : d / T_OUT, i };
  }
  return null;
}
export function capAt(t: number): string {
  const [i, lt] = shotAt(t);
  if (i < 0 || t >= END_AT) return "";
  return SHOTS[i].caps.find(([a, b]) => lt >= a && lt < b)?.[2] ?? "";
}
