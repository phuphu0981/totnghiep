// Kịch bản con mèo Mỡ đập bảng tên gỗ lên thiệp, viết thành một hàm thuần theo thời gian: pose(t) -> tư thế.
// Không đụng DOM nên test được bằng node và chụp được khung hình ở bất cứ giây nào.
// Đơn vị: 1 = một đơn vị trong SVG mèo; gốc toạ độ là điểm giữa hai bàn chân khi mèo đứng giữ bảng; y dương là xuống.
import type { Snd } from "../script.ts";

export type Eyes = "open" | "happy" | "squeeze" | "wide" | "fierce";
export type Mouth = "w" | "o" | "smile" | "grit";
type P = [x: number, y: number];
export type Pose = {
  x: number; y: number; rot: number; sx: number; sy: number; // cả người
  head: { x: number; y: number; rot: number }; ears: number; tail: number;
  feet: [P, P]; // lệch so với chỗ đứng
  paws: [P, P]; grab: number; // hai tay khi rảnh (toạ độ trong người mèo); grab 0..1: 1 là đang bám mép bảng
  eyes: Eyes; look: P; lid: number; mouth: Mouth; blush: number;
  board: { on: boolean; swing: number; x: number; y: number; size: number; drop: number; squash: number }; // swing: độ dựng của bảng quanh đầu phải; drop: đầu phải tụt xuống bao nhiêu quanh đinh trái
  nail: number; // giây kể từ lúc đinh phải văng ra, <0: còn đóng
  hit: number; // giây kể từ cú đập, <0: chưa đập
  sweat: number; // 0..1 giọt mồ hôi đang rơi, <0: không có
  say: string;
};

export const AT = { peek: 0, hide: 1.55, walk: 2.35, ready: 3.6, jump: 4.75, hit: 5.17, proud: 5.75, creak: 7.35, pop: 8.35, caught: 8.62, up: 9.5, hold: 9.9 };
const SAG = 7.2; // mỗi chừng ấy giây lại đuối tay một lần rồi rướn lên
export const HOLD = AT.hold + 1.2; // tư thế tĩnh cho máy tắt chuyển động

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const inOut = (u: number) => u * u * (3 - 2 * u), out = (u: number) => 1 - (1 - u) ** 3, into = (u: number) => u * u * u;
const back = (u: number) => 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2; // vọt quá đà rồi về
type Key = [at: number, v: number, ease?: (u: number) => number];
/** Nội suy theo các mốc; ease của mốc nào thì dùng cho đoạn đi tới mốc đó. */
const track = (t: number, keys: Key[]) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const [a, v] = keys[i - 1], [b, w, e = inOut] = keys[i]; return v + (w - v) * e((t - a) / (b - a)); }
  return keys[keys.length - 1][1];
};
const during = (t: number, a: number, b: number) => t >= a && t < b;
const blink = (t: number) => { const u = t % 3.1; return u < 0.14 ? Math.abs(u / 0.07 - 1) : 1; };

/** Mèo nói gì; {goi} được điền theo link. */
export const SAYS = { huh: "Ủa, ai đây?", noise: "lạch cạch…", mine: "Để Mỡ!", done: "Chuẩn tên luôn!", uh: "Ơ…", hold: "{Goi} nhớ tới nha… Mỡ mỏi tay lắm rồi!", poke: "Meo! Đừng chọc, rơi bảng giờ!" };

/** Tiếng động đi kèm, theo giây của kịch bản. */
export const CUES: [number, Snd][] = [[0.1, "pop"], [0.75, "meow"], [1.75, "clack"], [2.05, "clack"], [4.8, "whoosh"], [AT.hit, "bigslap"], [6.05, "slap"], [6.3, "slap"], [6.6, "ding"], [AT.creak, "creak"], [7.85, "creak"], [AT.pop, "pop"], [AT.caught, "boing"], [9.2, "squeak"]];

/**
 * t: giây của kịch bản. edge: từ chỗ mèo đứng tới mép che khuất bên phải (khung video, hay mép giấy).
 * poke: số giây từ lần cuối bị chọc (Infinity: chưa bị chọc).
 */
export function pose(t: number, edge = 120, poke = Infinity): Pose {
  const off = edge + 62, beat = Math.max(0, t - AT.hold), idle = clamp(beat); // idle: đung đưa vào từ từ

  // ---- đi lại
  const x = track(t, [[0, off], [0.4, edge - 16, back], [1.25, edge - 20], [AT.hide, off, into], [AT.walk, off], [AT.ready, 0, (u) => u], [AT.hit, 0], [5.85, 0], [6.1, 13, out], [AT.pop, 13], [AT.caught, 0, out]]);
  const walking = during(t, AT.walk, AT.ready), step = ((t - AT.walk) / (AT.ready - AT.walk)) * Math.PI * Math.round(off / 30); // đường càng xa bước càng nhanh, khỏi trượt băng
  const hop = walking ? Math.abs(Math.sin(step)) : 0;
  const wiggle = during(t, 4.2, AT.jump) ? Math.sin((t - 4.2) * 34) : 0; // lắc mông lấy đà như mèo rình mồi
  const air = track(t, [[AT.jump, 0], [5.02, -40, out], [AT.hit, 0, into]]);

  // ---- bảng tuột rồi được đỡ lên, sau đó đuối dần và rướn lại
  const cyc = beat % SAG, tired = track(cyc, [[0, 0], [5.6, 1], [6, 1.15], [6.35, -0.25, out], [SAG, 0]]);
  const heave = beat > 0 && cyc > 5.6 && cyc < 6.5;
  const poked = poke < 1.5 && t > AT.hold, jolt = poked ? track(poke, [[0, 0], [0.16, 1, out], [0.6, 0.85], [1.05, -0.15, out], [1.5, 0]]) : 0;
  const drop = track(t, [[AT.creak, 0], [7.5, 4, back], [7.85, 4], [8, 9, back], [AT.pop, 9], [AT.caught, 46, into], [8.72, 40, out], [8.95, 44], [AT.up, 1, back], [AT.hold, 3]]) + (beat > 0 ? tired * 6 : 0) + jolt * 26;
  const grab = track(t, [[AT.hide, 0], [AT.walk, 1], [5.52, 1], [5.74, 0], [AT.pop + 0.04, 0], [AT.pop + 0.18, 1, out]]);
  const load = t < AT.pop ? 0 : Math.max(0, drop - 3) * clamp((t - AT.pop - 0.1) / 0.1); // sức nặng đè xuống người
  const shake = t > AT.caught && (load > 4 || heave) ? Math.sin(t * 47) * Math.min(1, load / 14 + 0.25) : 0;

  // ---- co giãn: ép xuống lấy đà, vươn dài khi bật, bẹp lúc chạm đất
  const flat = track(t, [[0, 1], [0.4, 1.06], [0.6, 1], [AT.ready, 1], [3.72, 0.9, out], [3.95, 1, back], [4.2, 1], [4.4, 0.8, out], [AT.jump, 0.78], [4.88, 1.2, out], [5.08, 1.1], [AT.hit, 0.66, out], [5.42, 1.1, out], [5.6, 1], [AT.pop, 1], [AT.caught, 1.02]]);
  const sy = Math.max(0.58, flat - hop * -0.05 - load * 0.0098 + Math.sin(t * 2.6) * 0.012);

  // ---- hai tay: tự do lúc ló ra và lúc khoe công, còn lại bám bảng
  let paws: Pose["paws"];
  if (t < AT.walk) paws = [[-20 - 5 * Math.sin(t * 5), -40], [18, -26]];
  else {
    const clap = Math.abs(Math.sin((t - 5.95) * Math.PI * 4)) * 11, u = track(t, [[6.55, 0], [6.8, 1, back]]), v = track(t, [[AT.creak + 0.3, 0], [7.95, 1]]);
    const hipL: P = [-22, -21], hipR: P = [22, -21]; // chống nạnh
    paws = [[-3 - clap, -36], [3 + clap, -36]];
    paws = paws.map(([a, b], i) => { const h = i ? hipR : hipL, cheek: P = [i ? 21 : -21, -48]; return [a + (h[0] - a) * u + (cheek[0] - h[0]) * v, b + (h[1] - b) * u + (cheek[1] - h[1]) * v]; }) as [P, P];
  }

  // ---- nét mặt
  const eyes: Eyes = poked ? (poke < 0.4 ? "wide" : "squeeze")
    : during(t, 4.05, 5.1) ? "fierce" : during(t, 5.1, 5.45) ? "squeeze" : during(t, 6.55, AT.creak + 0.1) ? "happy" : during(t, 7.95, AT.caught) ? "wide" : during(t, AT.caught, AT.up + 0.15) || heave ? "squeeze" : beat > 0 && cyc < 1.5 ? "happy" : "open";
  const mouth: Mouth = poked ? (poke < 0.4 ? "o" : "grit")
    : during(t, 0.55, 1.2) || during(t, 7.6, AT.caught) ? "o" : during(t, AT.jump, 5.45) || during(t, 6.55, AT.creak + 0.1) ? "smile" : during(t, AT.caught, AT.up + 0.25) || heave ? "grit" : beat > 0 && cyc < 1.5 ? "smile" : "w";
  const look: P = during(t, 0.35, AT.hide) ? [-3, 0.5] : walking ? [-2.4, 0] : during(t, AT.ready, 4.05) ? [-2.6, -2.4] : during(t, AT.creak + 0.1, AT.caught) ? [-2.2, -2.6] : beat > 0 && cyc > 3.4 ? [-1.8, -2.4] : [0, 0];
  const say = poked ? SAYS.poke : during(t, 0.55, 1.35) ? SAYS.huh : during(t, 1.7, 2.3) ? SAYS.noise : during(t, 3.7, 4.6) ? SAYS.mine : during(t, 6.55, 7.4) ? SAYS.done : during(t, 7.6, AT.caught) ? SAYS.uh : beat > 0 && beat < 5.2 ? SAYS.hold : "";

  const carry = track(t, [[AT.jump, 1], [5, 0, out]]); // 1: vác ngang vai, 0: giơ qua đầu
  return {
    x: x + wiggle * 1.6 + shake * 0.7, y: air - hop * 5,
    rot: track(t, [[0, -16], [0.4, -13], [1.25, -13], [AT.hide, 0], [AT.walk, 0]]) + (walking ? Math.sin(step) * 6 : 0) + wiggle * 2.5 + Math.sin(t * 1.3) * 0.8 * idle,
    sx: 1 + (1 - sy) * 0.55, sy,
    head: {
      x: track(t, [[AT.creak, 0], [7.6, -3], [AT.caught, 0]]), y: load * 0.42 + Math.sin(t * 2.6 - 0.6) * 0.7,
      rot: track(t, [[0.5, 0], [0.75, -11, back], [1.2, -11], [1.4, 0], [AT.ready, 0], [3.8, -9, back], [4.1, -9], [4.3, 0], [6.5, 0], [6.75, 7, back], [AT.creak, 7], [7.6, -10, back], [AT.pop, -10], [AT.caught, 0]]) + (walking ? -Math.sin(step) * 4 : 0) + Math.sin(t * 1.1) * 2.4 * idle + shake,
    },
    ears: track(t, [[AT.creak, 0], [7.5, -12, back], [AT.pop, -8], [AT.caught, 30, out], [AT.up, 24], [AT.hold, 0]]) + (heave || poked ? 18 : 0) + (t % 4.3 < 0.16 ? 9 : 0),
    tail: during(t, 7.95, AT.up) ? Math.sin(t * 30) * 5 : Math.sin(t * (during(t, 4.1, AT.jump) ? 14 : 3.2)) * 15,
    feet: walking ? [[Math.cos(step) * 5, -Math.max(0, Math.sin(step)) * 7], [-Math.cos(step) * 5, -Math.max(0, -Math.sin(step)) * 7]] : air < -1 ? [[-3, 4], [3, 4]] : load > 4 ? [[-4, 0], [4, 0]] : [[0, 0], [0, 0]],
    paws, grab, eyes, look, lid: eyes === "open" ? blink(t) : 1, mouth, blush: during(t, AT.caught, AT.up) || heave ? 1 : 0.6,
    board: {
      on: t >= AT.walk,
      swing: track(t, [[AT.ready, 97], [4.3, 97], [4.55, 106, out], [5, 108], [AT.hit, 0, into]]) + (walking ? Math.sin(step - 0.7) * 5 : 0) + wiggle * 1.5,
      x: t < AT.hit ? x + 28 * carry : 0, y: t < AT.hit ? air - hop * 5 + 70 * carry : 0,
      size: track(t, [[AT.ready, 0.8], [4.75, 0.8], [5.05, 1.16, out], [AT.hit, 1, into]]),
      drop: drop + shake * 0.5,
      squash: t >= AT.hit ? Math.exp(-(t - AT.hit) * 9) * Math.cos((t - AT.hit) * 38) : 0,
    },
    nail: t - AT.pop, hit: t - AT.hit,
    sweat: beat > 0 && cyc > 3 && cyc < 6 ? ((cyc - 3) % 1.5) / 1.1 : during(t, AT.caught, AT.up) ? ((t - AT.caught) % 0.45) / 0.45 : -1,
    say,
  };
}
