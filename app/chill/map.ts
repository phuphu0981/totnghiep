// Mặt bằng khuôn viên, thuần số (không đụng three.js) để test được bằng node. Đơn vị: một nhân vật cao khoảng 1,6.
export type P = [x: number, z: number];

export const R = 24; // bán kính vùng cỏ hoa giữa đảo
export const START: P = [0.8, 14];
export const PHU: P = [1.4, -4.6];
export const SIGN: P = [3.5, -6.6];
export const BENCH: P = [4.2, 4.4], SEAT = 2.55; // ghế đá và hướng nó nhìn (ra đầm, về phía trăng lên)
export const HOUSE = { x: -5, z: -14, w: 7.4, d: 4.6 };
export const TOWER = { x: -10.4, z: -14, r: 2.3 };
export const POND = { x: 13, z: -3, r: 7 };
export const WATER = -0.25;
export const DOCK = { y: 0.42, parts: [[4.9, -3.9, 11.2, -2.3], [10.8, -5.4, 14.6, -0.8]] }; // [x1, z1, x2, z2]
// x, z, cỡ, loại tán
export const TREES: [number, number, number, "green" | "lime" | "pink"][] = [
  [-15, -5, 1.25, "green"], [-17.5, 4, 1, "lime"], [6.5, -15, 1.1, "pink"], [12, 9.5, 1, "pink"], [-12, 13, 0.95, "green"],
];
export const RAIL = { r: 28.6, y: 0.75 }; // đường tàu vòng quanh đảo
export const WALK = RAIL.r + 2.3; // bán kính đi được: lên hẳn đường tàu, chưa tới vành cây ngoài
/** Người đứng ở (x, z) có nằm trong thân tàu không. Tàu ở góc `at` trên vòng ray, chạy theo chiều góc tăng; đầu tàu tới trước `nose`, toa cuối lùi sau `tail` (radian). */
export const underTrain = (x: number, z: number, at: number, nose: number, tail: number) => {
  if (Math.abs(Math.hypot(x, z) - RAIL.r) > 1.35) return false;
  const a = Math.atan2(z, x) - at, d = Math.atan2(Math.sin(a), Math.cos(a));
  return d < nose && d > -tail;
};
export const edge = (a: number) => 38.5 + 1.6 * Math.sin(a * 3 + 0.6) + 0.9 * Math.sin(a * 7); // mép đảo theo hướng a
export const SPRINGS: [a: number, w: number][] = [[0.42, 2.1], [2.35, 1.8], [4.45, 1.9]]; // thác đổ từ mép đảo: hướng (atan2(z, x)) và nửa bề rộng; nằm ngoài đường tàu
/** 1 giữa lòng suối dẫn ra thác, 0 ở ngoài. */
export const gully = (x: number, z: number) => { const d = Math.hypot(x, z); return d < WALK + 1 ? 0 : Math.max(...SPRINGS.map(([a, w]) => { const o = Math.atan2(z, x) - a, u = Math.abs(Math.atan2(Math.sin(o), Math.cos(o))) * d; return smooth(w + 0.7, w - 0.5, u) * smooth(WALK + 1.2, WALK + 2.4, d); })); };
export const GAZEBO: P = [14.6, 14.4];
export const SWING: P = [-6.6, 17];
export const FIRE: P = [-13.6, 4.4];
export const NOEL: P = [12.6, -16.4];
export const LAMPS: P[] = [[2.7, 9.6], [-3.2, 10.6], [2.5, 3.6], [-1.6, -3.2], [-6, -9.6], [4.4, -1.5], [-10.4, 5.2], [11.6, 13.2]];
export const LANTERN: P = [13.9, -1.7]; // chỗ thả đèn trời, cuối cầu
export const FOX: P[] = [[-15.4, 1], [-16.8, 9.6], [-9.2, 20.2]]; // cáo chạy hai chặng rồi mới chịu ngồi yên
export const STARS: P[] = [ // ánh sao rải quanh đảo: nhặt thêm cho vui, không cần để mở thiệp
  [0.8, 19.5], [-6, 13.6], [6.4, 12.2], [10.4, 6], [-9, 8.6], [-13.6, -2.2], [-8, -5], [-1.6, -11], [7, -9], [8.6, -3.2], [18, 2], [-18, 12],
];
// Mũi tên la bàn: góc trên màn hình (0 là thẳng lên, dương là lệch phải) khi máy quay nhìn theo yaw
export const bearing = (yaw: number, dx: number, dz: number) => {
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw); // hướng máy quay nhìn; bên phải là (-fz, fx)
  return Math.atan2(-dx * fz + dz * fx, dx * fx + dz * fz);
};
export const TALK = 3; // đứng gần Phú chừng này thì Phú bắt chuyện
export const WOLF = { a: 0.56, d: 150, top: 26 }; // mũi núi có sói: hướng mặt trăng (a tính như cột đá trong sky.ts), xa, cao
/** Đi tới đích bấm chuột đã xong chưa: tới nơi, hoặc đích là Phú và đã đứng trong tầm nói chuyện (khỏi cố chen vào chỗ Phú đứng). */
export const arrived = (me: P, goal: P, phu: P) => Math.hypot(me[0] - goal[0], me[1] - goal[1]) < 0.15 || (Math.hypot(goal[0] - phu[0], goal[1] - phu[1]) < 1.5 && Math.hypot(me[0] - phu[0], me[1] - phu[1]) < TALK - 0.4);
/** Chế độ Auto: lúc này nên đi đâu, có lướt không, có bấm qua câu thoại không. */
/** runs: cáo đã bỏ chạy mấy lần; Auto để nó thoát một lần cho kịch tính, lần chạy thứ hai mới lướt vồ. */
export function plan(step: "meet" | "hunt" | "back" | "free", me: P, phu: P, fox: P | null, foxRunning: boolean, talking: boolean, runs = 2) {
  if (talking) return { to: null, dash: false, talk: true };
  if (step === "meet" || step === "back") return { to: phu, dash: false, talk: false };
  if (step === "hunt" && fox) return { to: fox, dash: foxRunning && runs >= 2 && Math.hypot(me[0] - fox[0], me[1] - fox[1]) < 4.4, talk: false };
  return { to: null, dash: false, talk: false }; // xong nhiệm vụ: trả quyền chơi tay
}
export const PATHS: P[][] = [
  [[1.4, 23], [0.8, 17], [-1.8, 12], [-1.2, 7], [1, 3], [0.2, -1.5], [-2.6, -5.5], [-4.4, -8.5], [-4.5, -11.2]],
  [[0.8, 0.6], [2.4, -1.6], [5, -3.1]],
  [[-1.2, 7], [-4.5, 5.6], [-8.5, 5.2], [-12, 3]],
  [[-1.8, 12], [3, 11.6], [8, 12.6], [12.4, 12.6]],
];

export const rng = (s: number) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// Đường lát đá: nội suy Catmull-Rom thành các điểm dày
export const trail = (ps: P[], n = 14): P[] => ps.slice(0, -1).flatMap((b, i) => {
  const a = ps[i - 1] ?? b, c = ps[i + 1], d = ps[i + 2] ?? c;
  return Array.from({ length: n }, (_, k) => {
    const t = k / n;
    return [0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)) as P;
  });
});
const SPOTS = PATHS.flatMap((p) => trail(p));
export const pathDist = (x: number, z: number) => Math.sqrt(SPOTS.reduce((m, [a, b]) => Math.min(m, (a - x) ** 2 + (b - z) ** 2), 1e9));

// Khoảng cách tới bờ đầm: âm là dưới nước. Bờ hơi méo cho tự nhiên.
export const shore = (x: number, z: number) => {
  const a = Math.atan2(z - POND.z, x - POND.x);
  return Math.hypot(x - POND.x, z - POND.z) - POND.r - 0.5 * Math.sin(a * 3 + 1) - 0.25 * Math.sin(a * 5);
};
export const height = (x: number, z: number) => {
  const d = Math.hypot(x, z);
  const wave = 0.4 + 0.28 * Math.sin(x * 0.21 + 1) * Math.cos(z * 0.17), bed = smooth(RAIL.r - 3, RAIL.r - 1.4, d) * smooth(RAIL.r + 4, RAIL.r + 1.6, d);
  const base = wave + (RAIL.y - 0.12 - wave) * bed + 0.5 * smooth(RAIL.r + 2, 37, d);
  const dip = smooth(1.2, -1.6, shore(x, z));
  return base * (1 - dip) - 1.3 * dip - 0.6 * gully(x, z);
};

const onDock = (x: number, z: number, m = 0) => DOCK.parts.some(([a, b, c, d]) => x > a + m && x < c - m && z > b + m && z < d - m);
export const floor = (x: number, z: number) => (onDock(x, z) ? DOCK.y : height(x, z));

const ROUND: [number, number, number][] = [
  ...TREES.map(([x, z, s]) => [x, z, 0.55 * s] as [number, number, number]),
  [...PHU, 1], [...SIGN, 0.9], [...BENCH, 0.95], [TOWER.x, TOWER.z, TOWER.r],
  [...GAZEBO, 1.9], [...SWING, 1.1], [...FIRE, 0.75], [...NOEL, 1.1], ...LAMPS.map((p) => [...p, 0.12] as [number, number, number]),
];
const ME = 0.3; // bán kính người chơi
export const inHouse = (x: number, z: number, m = 0) => Math.abs(x - HOUSE.x) < HOUSE.w / 2 + m && Math.abs(z - HOUSE.z) < HOUSE.d / 2 + m;
export const blocked = (x: number, z: number) =>
  Math.hypot(x, z) > WALK || inHouse(x, z, ME) || (shore(x, z) < 0.2 && !onDock(x, z, 0.15)) || ROUND.some(([a, b, r]) => Math.hypot(x - a, z - b) < r + ME);

// Một bước đi: vướng thì trượt dọc theo vật cản; gặp cột tròn chắn giữa mặt thì lách sang bên
export const walk = (x: number, z: number, dx: number, dz: number): P => {
  const enough = 0.35 * Math.hypot(dx, dz), turned = [0.6, -0.6, 1.1, -1.1, 1.5, -1.5, 1.9, -1.9].map((a): P => [(dx * Math.cos(a) - dz * Math.sin(a)) * 0.7, (dx * Math.sin(a) + dz * Math.cos(a)) * 0.7]);
  const tries: P[] = [[dx, dz], ...(Math.abs(dx) > enough ? [[dx, 0] as P] : []), ...(Math.abs(dz) > enough ? [[0, dz] as P] : []), ...turned];
  const ok = tries.find(([a, b]) => !blocked(x + a, z + b));
  return ok ? [x + ok[0], z + ok[1]] : [x, z];
};
