// Những thứ tự chuyển động trong thế giới nhỏ: tàu, thú, chim, bướm, đom đóm, đèn, lửa trại, sao băng, ông già Noel, pháo hoa, mưa.
// File model .glb nằm ở public/chill, nguồn và giấy phép ghi trong public/chill/CREDITS.txt.
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { sfx } from "../sound.ts";
import type { Snd } from "../script.ts";
import { PETS } from "./story.ts";
import { BENCH, DOCK, FIRE, FOX, GAZEBO, LAMPS, LANTERN, NOEL, POND, R, RAIL, SWING, WATER, WOLF, blocked, floor, height, rng, walk, type P } from "./map.ts";
import { ball, box, capOf, chibi, lam, put, rod, soften, type V } from "./props.ts";
import { mood } from "./sky.ts";

const NAMES = ["stag", "deer", "fox", "shiba", "sheep", "rabbit", "cat", "owl", "loco", "coach", "balloon", "boat", "gazebo", "lamp", "fire", "noel", "gifts"] as const;
type Name = (typeof NAMES)[number];
export type Models = Record<Name, { scene: T.Group; clips: T.AnimationClip[] }>;

/** Tải hết model một lượt; đổi sang vật liệu Lambert cho hợp tông và nhẹ máy. */
export async function load(tick: (done: number, all: number) => void): Promise<Models> {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  let done = 0;
  const all = await Promise.all(NAMES.map(async (n) => {
    const { scene, animations } = await loader.loadAsync(`/chill/${n}.glb`), seen = new Map<T.Material, T.MeshLambertMaterial>();
    scene.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      const old = o.material as T.MeshStandardMaterial;
      if (!seen.has(old)) seen.set(old, lam(old.color, { name: old.name, map: old.map, vertexColors: old.vertexColors, transparent: old.transparent, alphaTest: old.transparent ? 0.4 : 0 }));
      o.material = seen.get(old)!;
      o.castShadow = o.receiveShadow = true;
    });
    if (["fox", "shiba", "deer", "stag", "sheep"].includes(n)) seen.forEach((x) => x.color.multiplyScalar(1.55)); // lông thú tối hơn cảnh, nâng sáng lên
    tick(++done, NAMES.length);
    return [n, { scene, clips: animations }] as const;
  }));
  return Object.fromEntries(all) as Models;
}

/** Bản sao đã co về đúng cỡ, đứng chân trên mặt đất, quay mặt về +z sau khi xoay `yaw`. */
function model(m: Models, n: Name, size: number, by: "x" | "y" | "z" = "y", yaw = 0) {
  const inner = new T.Group().add(clone(m[n].scene)), out = new T.Group(), turn = new T.Group();
  if (n === "balloon" || n === "rabbit") inner.rotation.x = -Math.PI / 2; // hai file này lấy z làm trục đứng
  inner.updateMatrixWorld(true);
  const b = new T.Box3().setFromObject(inner), s = b.getSize(new T.Vector3()), k = size / s[by], c = b.getCenter(new T.Vector3());
  inner.position.add(new T.Vector3(-c.x, -b.min.y, -c.z));
  turn.add(inner);
  turn.scale.setScalar(k);
  turn.rotation.y = yaw;
  out.add(turn);
  return out;
}
const put3 = (o: T.Object3D, [x, z]: P, y = height(x, z), yaw = 0) => { o.position.set(x, y, z); o.rotation.y = yaw; return o; };
const wrapTurn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

const radial = (stops: [number, string][], size = 128) => {
  const cv = document.createElement("canvas"), c = cv.getContext("2d")!, g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  cv.width = cv.height = size;
  stops.forEach(([k, s]) => g.addColorStop(k, s));
  c.fillStyle = g; c.fillRect(0, 0, size, size);
  const t = new T.CanvasTexture(cv);
  t.colorSpace = T.SRGBColorSpace;
  return t;
};
const pointSize = () => (Math.min(devicePixelRatio, 2) * innerHeight).toFixed(0);

export type Tell = (what: "birds" | "shower" | "santa" | "lanterns" | "train" | "wolf", at: () => T.Vector3) => void;
/** Thú vuốt ve được: tên, câu nói, tiếng kêu, cao chừng nào (để đặt bảng tên). */
export type Pet = { root: T.Object3D; name: string; say: string; hop: number; cry: Snd; tall: number };
const CRY: Record<string, Snd> = { shiba: "woof", cat: "meow", deer: "bleat", sheep: "baa", rabbit: "squeak", fox: "yip", owl: "hoot" };
type Actor = { pet?: Pet; step: (w: number, dt: number, me: T.Vector3) => void };

export function life(scene: T.Scene, m: Models, few: boolean, tell: Tell) {
  const g = new T.Group(), rnd = rng(41), glow = radial([[0, "rgba(255,255,255,1)"], [0.18, "rgba(255,255,255,.55)"], [0.5, "rgba(255,255,255,.12)"], [1, "rgba(255,255,255,0)"]]);
  const lamps: { mat: T.Material & { opacity: number }; k: number }[] = []; // chỉ sáng khi trời tối
  const halo = (parent: T.Object3D, p: V, size: number, color: string, k = 1, night = true) => {
    const mat = new T.SpriteMaterial({ map: glow, color, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false, opacity: night ? 0 : k }), s = new T.Sprite(mat);
    s.position.set(...p); s.scale.setScalar(size);
    parent.add(s);
    if (night) lamps.push({ mat, k });
    return s;
  };
  const pool = ([x, z]: P, r: number, color = "#ffb45e", k = 0.55) => { // vũng sáng dưới chân đèn, áp theo mặt đất
    const geo = new T.CircleGeometry(r, 24, 0).rotateX(-Math.PI / 2), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, floor(p.getX(i) + x, p.getZ(i) + z) + 0.05);
    const mat = new T.MeshBasicMaterial({ map: glow, color, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false }), d = new T.Mesh(geo, mat);
    d.position.set(x, 0, z);
    lamps.push({ mat, k });
    g.add(d);
  };
  const actors: Actor[] = [], mixers: T.AnimationMixer[] = [];
  const count: Record<string, number> = {};
  const naming = (n: string) => PETS[n][(count[n] = (count[n] ?? -1) + 1) % PETS[n].length];

  // ---- đường ray và đoàn tàu
  const rails = [-0.52, 0.52].map((k) => new T.TorusGeometry(RAIL.r + k, 0.055, 5, 220).rotateX(Math.PI / 2).translate(0, RAIL.y + 0.1, 0));
  const steel = new T.Mesh(mergeGeometries(rails), lam("#8d97a5")), ties = new T.InstancedMesh(box, lam("#7a5238"), 236), M4 = new T.Object3D();
  for (let i = 0; i < 236; i++) { const a = (i / 236) * 6.2832; M4.position.set(Math.cos(a) * RAIL.r, RAIL.y, Math.sin(a) * RAIL.r); M4.rotation.y = -a; M4.scale.set(1.75, 0.12, 0.3); M4.updateMatrix(); ties.setMatrixAt(i, M4.matrix); }
  ties.receiveShadow = steel.castShadow = true;
  g.add(steel, ties);
  const train = new T.Group(), glassy = (o: T.Object3D) => o.traverse((c) => { if (c instanceof T.Mesh && (c.material as T.Material).name === "Windows") { c.material = windows; } });
  const windows = lam("#9fd0e8", { emissive: "#ffc46b", emissiveIntensity: 0 });
  const cars = [model(m, "loco", 6.2, "x", Math.PI), ...[0, 1, 2].map(() => model(m, "coach", 6.4, "x"))], gaps = [0, 6.1, 12.6, 19.1];
  cars.forEach((c) => { glassy(c); soften(c, 0.18); train.add(c); });
  const lampFront = halo(cars[0], [3.1, 1.9, 0], 3.4, "#ffe2a0", 1);
  const steam = Array.from({ length: 18 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: radial([[0, "rgba(255,255,255,.95)"], [0.55, "rgba(255,255,255,.6)"], [1, "rgba(255,255,255,0)"]], 64), transparent: true, depthWrite: false })); train.add(s); return s; });
  g.add(train);
  const onRail = (a: number, o: T.Object3D) => { o.position.set(Math.cos(a) * RAIL.r, RAIL.y + 0.14, Math.sin(a) * RAIL.r); o.rotation.y = -a - Math.PI / 2; };
  const roof = new T.Box3().setFromObject(cars[1]).max.y; // nóc toa: chỗ khách ngồi khi đi tàu
  let trainAt = 2.2, puff = 0, tooted = -99, speed = 1;
  const puffs = steam.map(() => ({ p: new T.Vector3(0, -50, 0), age: 9, v: 0 }));
  actors.push({ step(w, dt, me) {
    trainAt += ((5.4 * speed) / RAIL.r) * dt;
    cars.forEach((c, i) => { onRail(trainAt - gaps[i] / RAIL.r, c); c.position.y += Math.sin(w * 14 + i * 2) * 0.008; });
    const head = cars[0].position;
    if ((puff += dt) > 0.28) { puff = 0; const q = puffs.reduce((a, b) => (a.age > b.age ? a : b)); q.age = 0; q.v = 0.6 + Math.random() * 0.5; q.p.copy(head).add(new T.Vector3(-Math.sin(trainAt) * 2.1, 3, Math.cos(trainAt) * 2.1)); }
    puffs.forEach((q, i) => { q.age += dt; q.p.y += (1.5 - q.age * 0.18) * dt; q.p.x += 0.5 * dt; const s = steam[i], k = q.age / 4.6; s.position.copy(q.p); s.scale.setScalar((0.8 + q.age * 0.95) * q.v); s.material.opacity = Math.max(0, 1 - k) * 0.85; s.material.color.copy(mood.lit.value).lerp(mood.shade.value, 0.15 + k * 0.4); });
    if (w - tooted > 40 && head.distanceTo(me) < 17) { tooted = w; sfx.toot(); tell("train", () => cars[0].position); }
  } });

  // ---- đồ vật tĩnh từ model
  g.add(put3(model(m, "gazebo", 4.6, "y"), GAZEBO, height(...GAZEBO) - 0.05, 3.6));
  halo(g, [GAZEBO[0], height(...GAZEBO) + 2.2, GAZEBO[1]], 4, "#ffb765", 0.5);
  pool(GAZEBO, 4.5);
  // xích đu dựng bằng code để hai ghế đung đưa được: khung chữ A, hai ghế treo dây
  const swing = put3(new T.Group(), SWING, height(...SWING), 0.5), wood = lam("#9a6440"), cord = lam("#efe0bf");
  for (const x of [-1.25, 1.25]) for (const k of [-1, 1]) put(swing, rod, wood, [x, 1.2, k * 0.28], [k * -0.225, 0, 0], [0.07, 2.46, 0.07]);
  put(swing, rod, wood, [0, 2.4, 0], [0, 0, Math.PI / 2], [0.08, 2.75, 0.08]);
  const seats = [-0.55, 0.55].map((x, i) => {
    const pivot = new T.Group();
    pivot.position.set(x, 2.38, 0);
    for (const k of [-1, 1]) put(pivot, rod, cord, [k * 0.2, -0.925, 0], [0, 0, 0], [0.018, 1.85, 0.018]);
    put(pivot, box, lam(i ? "#7cc6d8" : "#f4a06b"), [0, -1.86, 0], [0, 0, 0], [0.56, 0.06, 0.3]);
    swing.add(pivot);
    return pivot;
  });
  g.add(swing);
  const boat = model(m, "boat", 3, "z"); g.add(boat);
  g.add(put3(model(m, "fire", 1.7, "x"), FIRE, height(...FIRE) - 0.02));
  for (const [x, z, a] of [[-15.1, 5.4, 0.9], [-12.4, 6, -0.6], [-15, 3.3, 2.2]] as const) { const l = put(g, rod, "#8a5a3c", [x, height(x, z) + 0.18, z], [Math.PI / 2, 0, a], [0.2, 1.3, 0.2]); put(l, rod, "#e0b98a", [0, 0, 0], [0, 0, 0], [0.9, 1.01, 0.9]); }
  const tree = put3(model(m, "noel", 4.4, "y"), NOEL, height(...NOEL) - 0.05); g.add(tree);
  g.add(put3(model(m, "gifts", 1.9, "x"), [NOEL[0] - 1.1, NOEL[1] + 1.4], undefined, 0.4));
  const bulbs = Array.from({ length: 26 }, (_, i) => { const t = i / 26, a = t * 19, r = 1.45 * (1 - t) + 0.1; return halo(tree, [Math.cos(a) * r, 0.9 + t * 3, Math.sin(a) * r], 0.75, ["#ff6b5e", "#ffd45c", "#7be08a", "#7cc4ff", "#ff9ad5"][i % 5], 1); });
  pool(NOEL, 5, "#ff9f6e", 0.5);
  const owl = model(m, "owl", 0.5, "y"); put3(owl, [3.5, -6.6], height(3.5, -6.6) + 1.98, -0.3); g.add(owl);
  const [owlName, owlSay] = naming("owl"), owlPet: Pet = { root: owl, name: owlName, say: owlSay, hop: -9, cry: "hoot", tall: 0.7 };

  // ---- sói trên mũi núi trước mặt trăng: cáo nhuộm xám, to ra, đêm đêm ngẩng đầu hú
  const wolf = model(m, "fox", 3.4, "y", 0), wolfAt = new T.Vector3(Math.sin(WOLF.a) * WOLF.d, WOLF.top, -Math.cos(WOLF.a) * WOLF.d);
  wolf.traverse((o) => { if (o instanceof T.Mesh) { o.material = lam("#2a3150", { emissive: "#3c4a7a", emissiveIntensity: 0.35, fog: false }); o.castShadow = false; } });
  wolf.position.copy(wolfAt); wolf.rotation.y = Math.atan2(Math.sin(WOLF.a), -Math.cos(WOLF.a)) + 1.25; // đứng nghiêng cho thấy dáng, mặt hướng trăng
  const neck = wolf.getObjectByName("Neck1"), head = wolf.getObjectByName("Head"), neck0 = neck?.rotation.x ?? 0, head0 = head?.rotation.x ?? 0;
  const rings = [0, 1].map(() => { const s = new T.Sprite(new T.SpriteMaterial({ map: glow, color: "#bcd4ff", blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false, opacity: 0 })); g.add(s); return s; });
  const wolfHead = new T.Vector3();
  let howlAt = -99, nextHowl = 14;
  g.add(wolf);
  const lampMat = (m.lamp.scene.getObjectByProperty("isMesh", true) as T.Mesh).material as T.MeshLambertMaterial; // ảnh màu kính vàng nhân màu phát sáng: chỉ kính là sáng rõ
  lampMat.emissiveMap = lampMat.map; lampMat.emissive.set("#ff9c3a");
  lampMat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", "vec3 pane = texture2D(emissiveMap, vEmissiveMapUv).rgb; totalEmissiveRadiance *= pane * smoothstep(.3, .75, pane.r);"); };
  LAMPS.forEach((p, i) => {
    const l = put3(model(m, "lamp", 1.95, "y"), p, height(...p) - 0.05, i * 1.9 + 0.4);
    g.add(l);
    const a = l.rotation.y, at: P = [p[0] + Math.sin(a) * 0.27, p[1] + Math.cos(a) * 0.27]; // đèn treo lệch một bên cột
    halo(g, [at[0], l.position.y + 1.02, at[1]], 2.6, "#ffb55c", 0.8);
    pool(at, 3.4);
  });
  for (const x of [5.9, 8.4, 10.6]) { halo(g, [x, DOCK.y + 0.75, -2.3], 1.1, "#ffc46b", 0.9); put(g, ball, lam("#ffe2a6", { emissive: "#ffb54d", emissiveIntensity: 0.5 }), [x, DOCK.y + 0.72, -2.3], [0, 0, 0], 0.09); }

  // ---- lửa trại: ba lưỡi lửa, tàn lửa, ánh sáng ấm
  const flame = new T.ShaderMaterial({
    uniforms: { uT: mood.uT }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
    vertexShader: "uniform float uT; varying vec2 q; void main() { q = uv; vec3 p = position; p.x += sin(uT * 9. + uv.y * 5. + position.z * 9.) * .1 * uv.y; p.z += cos(uT * 7. + uv.y * 4.) * .08 * uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }",
    fragmentShader: "uniform float uT; varying vec2 q; void main() { float w = abs(q.x - .5) * 2., y = q.y + .06 * sin(uT * 13. + q.x * 8.), b = smoothstep(1. - y, .1 - y * .3, w) * smoothstep(1., .5, y); vec3 c = mix(vec3(1., .85, .35), vec3(1., .28, .04), smoothstep(.1, .85, y + w * .4)); gl_FragColor = vec4(c * b * 1.5, b); }",
  });
  const fireAt = new T.Vector3(FIRE[0], height(...FIRE) + 0.12, FIRE[1]);
  for (let i = 0; i < 3; i++) { const f = new T.Mesh(new T.PlaneGeometry(0.75, 1.25, 1, 8).translate(0, 0.6, 0), flame); f.position.copy(fireAt); f.rotation.y = i * 1.05; g.add(f); }
  const warm = new T.PointLight("#ff9a45", 0, 11, 1.6);
  warm.position.copy(fireAt).y += 1;
  g.add(warm);
  pool(FIRE, 5.5, "#ff8a3c", 0.8);
  const ember = halo(g, [fireAt.x, fireAt.y + 0.5, fireAt.z], 4.5, "#ff9040", 0.8);

  // ---- thú: đi loanh quanh quanh nhà mình, dừng gặm cỏ, vuốt thì nhảy lên
  function animal(n: Name, size: number, yaw: number, home: P, roam: number, gait: { go?: string; rest?: string[]; hop?: number; speed: number }) {
    const [name, say] = naming(n), root = model(m, n, size, "y", yaw), pet: Pet = { root, name, say, hop: -9, cry: CRY[n], tall: size + 0.35 };
    put3(root, home, undefined, rnd() * 6);
    g.add(root);
    const mix = new T.AnimationMixer(root), act = (s?: string) => { const c = s && m[n].clips.find((x) => x.name === s); return c ? mix.clipAction(c) : undefined; };
    const go = act(gait.go), rest = (gait.rest ?? []).map(act).filter((x) => !!x);
    let goal: P | null = null, wait = 1 + rnd() * 5, now: T.AnimationAction | undefined;
    const play = (a?: T.AnimationAction) => { if (a === now) return; a?.reset().setEffectiveWeight(1).play(); if (now && a) a.crossFadeFrom(now, 0.35, false); now = a; };
    play(rest[0]);
    if (m[n].clips.length) mixers.push(mix);
    actors.push({ pet, step(w, dt, me) {
      const p = root.position, close = Math.hypot(me.x - p.x, me.z - p.z) < 2.2, joy = w - pet.hop;
      if (close && goal) { goal = null; wait = 2; play(rest[0]); }
      if (goal) {
        const dx = goal[0] - p.x, dz = goal[1] - p.z, d = Math.hypot(dx, dz), face = Math.atan2(dx, dz), [x, z] = walk(p.x, p.z, (dx / d) * gait.speed * dt, (dz / d) * gait.speed * dt);
        if (d < 0.3 || Math.hypot(x - p.x, z - p.z) < gait.speed * dt * 0.4) { goal = null; wait = 2.5 + rnd() * 7; play(rest[Math.floor(rnd() * rest.length)]); }
        p.x = x; p.z = z;
        root.rotation.y += wrapTurn(face - root.rotation.y) * Math.min(1, dt * 5);
      } else if ((wait -= dt) < 0 && roam) { const a = rnd() * 6.28, r = rnd() * roam, q: P = [home[0] + Math.cos(a) * r, home[1] + Math.sin(a) * r]; if (!blocked(...q) && Math.hypot(...q) < R - 1) { goal = q; play(go); } }
      else if (close) root.rotation.y += wrapTurn(Math.atan2(me.x - p.x, me.z - p.z) - root.rotation.y) * Math.min(1, dt * 3);
      const y = floor(p.x, p.z), hop = gait.hop && goal ? Math.abs(Math.sin(w * 7)) * gait.hop : 0;
      p.y = y + hop + (joy < 1.4 ? Math.abs(Math.sin(joy * 6.7)) * 0.35 * (1 - joy / 1.4) : 0);
    } });
    return root;
  }
  animal("shiba", 0.95, 0, [4.6, 7], 3.5, { go: "Walk", rest: ["Idle", "Idle_2"], speed: 0.9 });
  animal("deer", 1.75, 0, [-17, -6.5], 4.5, { go: "Walk", rest: ["Idle", "Eating", "Eating"], speed: 0.8 });
  animal("deer", 1.4, 0, [-19, -2], 3.5, { go: "Walk", rest: ["Eating", "Idle"], speed: 0.75 });
  for (const [p, s] of [[[8, 18.5], 1], [[10.4, 16.8], 0.86], [[6.6, 20.4], 0.7]] as [P, number][]) animal("sheep", s * 1.1, 0, p, 3, { hop: 0.09, speed: 0.5 });
  for (const p of [[-5.6, 12.8], [-8.8, 8.4]] as P[]) animal("rabbit", 0.5, 0, p, 3.2, { hop: 0.22, speed: 1.1 });
  animal("cat", 0.42, 0, [BENCH[0] - 1.5, BENCH[1] + 0.6], 0, { speed: 0 });

  // ---- con cáo đội mũ cử nhân
  const fox = model(m, "fox", 0.95, "y", 0), foxMix = new T.AnimationMixer(fox), clip = (n: string) => foxMix.clipAction(m.fox.clips.find((c) => c.name === n)!), hat = capOf();
  mixers.push(foxMix);
  put3(fox, FOX[0], undefined, 1);
  const skull = fox.getObjectByName("Head") ?? fox;
  g.add(fox);
  let leg = 0, foxGo = false, foxNow = clip("Idle").play();
  const foxPlay = (n: string) => { const a = clip(n); if (a === foxNow) return; a.reset().play().crossFadeFrom(foxNow, 0.2, false); foxNow = a; };
  hat.scale.setScalar(0.62);
  g.add(hat);
  const [foxName, foxSay] = naming("fox"), foxPet: Pet = { root: fox, name: foxName, say: foxSay, hop: -9, cry: "yip", tall: 1.2 }, skullAt = new T.Vector3();
  const foxy = {
    hat, root: fox, armed: false, taken: false, /** Cáo đã chịu ngồi yên chưa. */ calm: () => leg >= FOX.length - 1 && !foxGo,
    runs: () => leg, running: () => foxGo,
    /** Bị vồ trúng giữa đường: ngồi phịch xuống, thôi chạy. */ pounce() { leg = FOX.length - 1; foxGo = false; foxPlay("Idle_2"); sfx.yip(); },
  };
  actors.push({ pet: foxPet, step(w, dt, me) {
    const p = fox.position, d = Math.hypot(me.x - p.x, me.z - p.z), joy = w - foxPet.hop;
    if (foxy.armed && !foxy.taken && !foxGo && d < 3.4 && leg < FOX.length - 1) { leg++; foxGo = true; foxPlay("Gallop"); sfx.boing(); sfx.yip(); }
    if (foxGo) {
      const [gx, gz] = FOX[leg], dx = gx - p.x, dz = gz - p.z, r = Math.hypot(dx, dz), v = Math.min(5.6 * dt, r);
      p.x += (dx / r) * v; p.z += (dz / r) * v;
      fox.rotation.y += wrapTurn(Math.atan2(dx, dz) - fox.rotation.y) * Math.min(1, dt * 9);
      if (r < 0.1) { foxGo = false; foxPlay("Idle_2"); }
    } else if (d < 6) fox.rotation.y += wrapTurn(Math.atan2(me.x - p.x, me.z - p.z) - fox.rotation.y) * Math.min(1, dt * 4);
    p.y = floor(p.x, p.z) + (joy < 1.4 ? Math.abs(Math.sin(joy * 6.7)) * 0.35 * (1 - joy / 1.4) : 0);
    if (!foxy.taken) { skull.getWorldPosition(skullAt); hat.position.copy(skullAt); hat.position.y += 0.26; hat.rotation.set(0, fox.rotation.y, Math.sin(w * 5) * 0.05); }
  } });

  // ---- chim và bướm: một lần vẽ, cánh vỗ trong shader
  const wings = (tip: string, mid: string, body: string, len: number) => {
    const v: number[] = [], c: number[] = [], tri = (pts: number[][], cols: string[]) => pts.forEach((p, i) => { v.push(...p); const k = new T.Color(cols[i]); c.push(k.r, k.g, k.b); });
    for (const k of [-1, 1]) { tri([[0, 0, 0.16 * len], [k * 0.5 * len, 0, 0.1 * len], [0, 0, -0.14 * len]], [mid, mid, mid]); tri([[0, 0, -0.14 * len], [k * 0.5 * len, 0, 0.1 * len], [k * 0.46 * len, 0, -0.12 * len]], [mid, mid, mid]); tri([[k * 0.5 * len, 0, 0.1 * len], [k * len, 0, -0.14 * len], [k * 0.46 * len, 0, -0.12 * len]], [mid, tip, mid]); }
    tri([[0, 0.03 * len, 0.34 * len], [0.055 * len, 0, 0], [-0.055 * len, 0, 0]], [body, body, body]); tri([[0.055 * len, 0, 0], [0, 0, -0.4 * len], [-0.055 * len, 0, 0]], [body, body, body]);
    const geo = new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(v, 3)).setAttribute("color", new T.Float32BufferAttribute(c, 3));
    return geo;
  };
  const flap = (speed: number, lift: number) => { const mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }); mat.onBeforeCompile = (s) => { s.uniforms.uT = mood.uT; s.vertexShader = "uniform float uT;\n" + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\n float ph = uT * ${speed.toFixed(1)} + instanceMatrix[3].x * .4 + float(gl_InstanceID) * 1.9; transformed.y += abs(position.x) * ${lift.toFixed(2)} * (sin(ph) + .25) + pow(abs(position.x), 2.) * .3 * sin(ph - .9);`); }; return mat; };
  const BIRDS = 13, birds = new T.InstancedMesh(wings("#5c6a86", "#ffffff", "#f4f1ea", 1), flap(7.5, 0.75), BIRDS), spot = Array.from({ length: BIRDS }, (_, i) => [Math.ceil(i / 2) * (i % 2 ? 1 : -1) * 1.5 + rnd() * 0.5, rnd() * 0.8, -Math.ceil(i / 2) * 1.35 + rnd() * 0.5]);
  birds.frustumCulled = false; birds.visible = false;
  const flock = { from: new T.Vector3(), to: new T.Vector3(), bend: 0, t0: -99, dur: 13, rest: 5 }, FLOCK = new T.Vector3();
  function fly(w: number, me: T.Vector3, yaw: number, near = false) { // bay chéo qua khung hình
    const side = rnd() < 0.5 ? 1 : -1, f = new T.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)), r = new T.Vector3(-f.z, 0, f.x).multiplyScalar(side), far = near ? 10 : 34 + rnd() * 14;
    flock.from.copy(me).addScaledVector(f, far * 0.7).addScaledVector(r, near ? -4 : -40); flock.from.y = me.y + (near ? 0.5 : 7 + rnd() * 4);
    flock.to.copy(me).addScaledVector(f, far * 1.5).addScaledVector(r, near ? 34 : 44); flock.to.y = me.y + 13 + rnd() * 8;
    flock.t0 = w; flock.dur = near ? 8 : 14; flock.bend = (rnd() - 0.5) * 8; flock.rest = 12 + rnd() * 16;
    birds.visible = true;
  }
  const BFLY = few ? 10 : 18, bfly = new T.InstancedMesh(wings("#ffffff", "#ffffff", "#5a4636", 0.11), flap(13, 1.1), BFLY), seat = Array.from({ length: BFLY }, () => [rnd(), rnd(), rnd(), rnd()]);
  seat.forEach(([a], i) => bfly.setColorAt(i, new T.Color(["#ffb3d4", "#fff1a8", "#b8d8ff", "#ffd0a0", "#d9c2ff"][Math.floor(a * 5)])));
  bfly.frustumCulled = false;
  g.add(birds, bfly);

  // ---- đom đóm và bụi nắng: hạt lơ lửng quanh người chơi
  const FLIES = few ? 70 : 150;
  const motes = new T.Points(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(Array.from({ length: FLIES * 3 }, () => rnd()), 3)), new T.ShaderMaterial({
    uniforms: { uT: mood.uT, night: mood.night, dusk: mood.dusk, me: { value: new T.Vector3() } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `uniform float uT, night, dusk; uniform vec3 me; varying float a; varying vec3 c; void main() {
      vec3 box = vec3(34., 4.2, 34.), p = position * box + vec3(sin(uT * .5 + position.y * 40.), .6 * sin(uT * .8 + position.x * 50.), cos(uT * .43 + position.z * 40.)) * 1.2;
      p = mod(p - me + box * .5, box) - box * .5 + me; p.y = me.y + .25 + abs(p.y - me.y) * 1.2;
      a = mix(.16 + .5 * dusk, pow(.5 + .5 * sin(uT * (1. + position.x * 2.) + position.z * 60.), 3.) * 1.3, night);
      c = mix(vec3(1., .93, .7), mix(vec3(.75, 1., .35), vec3(1., .85, .4), step(.6, position.x)), night);
      vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = min(${pointSize()}. * mix(.045, .2, night) / -v.z, 34.); }`,
    fragmentShader: "varying float a; varying vec3 c; void main() { float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(c * 1.3, a * (smoothstep(1., 0., r) * .35 + smoothstep(.32, .1, r))); }",
  }));
  motes.frustumCulled = false;
  g.add(motes);

  // ---- khinh khí cầu ban ngày
  const balloons = ([[0.35, 92, 25, 1], [-0.5, 118, 33, 1.1], [1.5, 100, 28, 0.9], [2.8, 95, 22, 1]] as const).map(([a, d, y, s]) => { const b = model(m, "balloon", 11 * s, "y"); b.traverse((c) => { if (c instanceof T.Mesh) { c.castShadow = false; c.material = (c.material as T.MeshLambertMaterial).clone(); (c.material as T.MeshLambertMaterial).fog = false; } }); halo(b, [0, 5, 0], 15, "#ff9a4a", 0.55); g.add(b); return { b, a, d, y }; });

  // ---- sao băng
  const streak = new T.PlaneGeometry(1, 1).translate(-0.5, 0, 0), meteors = Array.from({ length: 9 }, () => {
    const mat = new T.ShaderMaterial({ uniforms: { k: { value: 0 } }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: "varying vec2 q; void main() { q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "uniform float k; varying vec2 q; void main() { float w = abs(q.y - .5) * 2., t = q.x * q.x; float b = t * smoothstep(1., 0., w / max(.06, q.x)) + smoothstep(.09, 0., length((q - vec2(.965, .5)) * vec2(1., .12))) * 1.6; gl_FragColor = vec4(mix(vec3(.45, .65, 1.), vec3(1., .97, .88), t) * b * k * 1.6, 1.); }" });
    const s = new T.Mesh(streak, mat);
    s.frustumCulled = false; s.visible = false;
    g.add(s);
    return { s, mat, t0: -9, from: new T.Vector3(), v: new T.Vector3(), dur: 1 };
  });
  let nextStar = 3, shower = 0, nextShower = 34;
  const MX = new T.Matrix4(), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3();
  function meteor(w: number, yaw: number) {
    const q = meteors.find((x) => w - x.t0 > x.dur);
    if (!q) return;
    const a = -yaw + (Math.random() - 0.5) * 1.1, e = 0.12 + Math.random() * 0.3, d = 250;
    q.from.set(Math.sin(a) * d, Math.tan(e) * d, -Math.cos(a) * d);
    const side = Math.random() < 0.7 ? -1 : 1;
    q.v.set(Math.cos(a) * side, -0.42 - Math.random() * 0.25, Math.sin(a) * side).normalize().multiplyScalar(95 + Math.random() * 60);
    q.t0 = w; q.dur = 0.9 + Math.random() * 0.6;
    q.s.visible = true;
  }

  // ---- ông già Noel: xe trượt, sáu tuần lộc phi nước đại, vệt bụi sao
  const santa = new T.Group(), red = lam("#d8323a"), gold = lam("#ffcf5a", { emissive: "#a86a10", emissiveIntensity: 0.5 }), sled = new T.Group();
  const side = new T.Shape(); side.moveTo(-1.5, 0.35); side.bezierCurveTo(-1.75, 1, -1.7, 1.7, -1.35, 1.95); side.bezierCurveTo(-1.1, 1.5, -0.9, 1.15, -0.2, 1.05); side.bezierCurveTo(0.5, 1, 0.75, 1.05, 1.1, 1.5); side.bezierCurveTo(1.5, 1.2, 1.5, 0.6, 1.15, 0.35); side.closePath();
  put(sled, new T.ExtrudeGeometry(side, { depth: 1.3, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 }).translate(0, 0, -0.65), red);
  for (const k of [-0.62, 0.62]) {
    put(sled, new T.TubeGeometry(new T.CatmullRomCurve3([[-1.9, 0.12], [-1, 0.02], [0.6, 0.02], [1.6, 0.1], [2.05, 0.55], [1.75, 0.85]].map(([x, y]) => new T.Vector3(x, y, k))), 24, 0.055, 6), gold);
    for (const x of [-1, 0.8]) put(sled, rod, gold, [x, 0.2, k], [0, 0, 0], [0.04, 0.4, 0.04]);
    put(sled, new T.TubeGeometry(new T.CatmullRomCurve3([[-1.38, 1.97], [-0.9, 1.2], [-0.2, 1.08], [0.6, 1.1], [1.1, 1.52]].map(([x, y]) => new T.Vector3(x, y, k * 1.1))), 20, 0.06, 6), gold);
  }
  const claus = chibi({ hair: "#ffffff", shirt: "#d8323a", pants: "#d8323a", santa: true });
  claus.root.position.set(0.15, 0.7, 0); claus.root.rotation.y = Math.PI / 2; claus.root.scale.setScalar(1.2);
  put(sled, ball, "#8a5a3c", [-0.8, 1.6, 0], [0, 0, 0], [0.6, 0.75, 0.55]);
  put(sled, box, "#4fa86a", [-0.55, 2.2, 0.2], [0.3, 0.4, 0.2], 0.38); put(sled, box, "#ffcf5a", [-1, 2.25, -0.1], [0.1, 0.8, 0.3], 0.32); put(sled, box, "#6fb4e8", [-0.7, 2.35, -0.3], [0.5, 0.2, 0.1], 0.3);
  sled.add(claus.root);
  santa.add(sled);
  const herd = Array.from({ length: 7 }, (_, i) => {
    const lead = i === 6, d = model(m, "stag", 2.3, "y", 0), mix = new T.AnimationMixer(d);
    d.rotation.y = Math.PI / 2;
    d.position.set(lead ? 10.6 : 3.4 + Math.floor(i / 2) * 2.4, 0.1, lead ? 0 : i % 2 ? 0.62 : -0.62);
    mix.clipAction(m.stag.clips[0]).play(); mix.setTime(i * 0.17);
    if (lead) halo(d, [0, 1.62, 1.12], 1.3, "#ff3a2a", 1, false);
    put(d, new T.TorusGeometry(0.3, 0.05, 6, 16), red, [0, 1.15, 0.5], [0.5, 0, 0]);
    santa.add(d);
    return { d, mix };
  });
  for (const k of [-0.3, 0.3]) put(santa, new T.TubeGeometry(new T.CatmullRomCurve3([[0.5, 1.5], [2.4, 1.15], [5, 1.3], [8, 1.25], [10.8, 1.4]].map(([x, y]) => new T.Vector3(x, y, k))), 24, 0.025, 4), "#8a3b2a");
  santa.traverse((o) => { if (o instanceof T.Mesh) { o.castShadow = false; const a = o.material as T.MeshLambertMaterial; if (a instanceof T.MeshLambertMaterial) { const b = (o.material = a.clone()); b.fog = false; b.emissive.copy(a.vertexColors ? new T.Color("#7a5236") : a.color).multiplyScalar(a.vertexColors ? 0.55 : 0.5); } } });
  halo(santa, [3, 1.5, 0], 22, "#ffd9a0", 0.22, false);
  // đèn lồng vàng treo đầu xe, sáng dịu
  const lantern = new T.Group(); lantern.position.set(2.15, 1.25, 0);
  put(lantern, rod, gold, [0, 0.35, 0], [0, 0, 0], [0.015, 0.4, 0.015]);
  put(lantern, new T.CylinderGeometry(0.16, 0.2, 0.34, 12), lam("#ffe7a8", { emissive: "#ffb347", emissiveIntensity: 1.6, fog: false }));
  for (const y of [-0.19, 0.19]) put(lantern, new T.CylinderGeometry(0.22, 0.22, 0.05, 12), gold, [0, y, 0]);
  halo(lantern, [0, 0, 0], 3.2, "#ffc46b", 0.9, false);
  sled.add(lantern);
  soften(santa, 0.32);
  santa.visible = false; santa.scale.setScalar(1.7);
  const DUST = 260, dustAge = new Float32Array(DUST).fill(9), dustAt = new Float32Array(DUST * 3), dust = new T.Points(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(dustAt, 3)).setAttribute("age", new T.BufferAttribute(dustAge, 1)), new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: mood.uT },
    vertexShader: `attribute float age; uniform float uT; varying float a; varying float k; void main() { k = fract(float(gl_VertexID) * .37); a = max(0., 1. - age / 4.) * (.55 + .45 * sin(uT * 14. + float(gl_VertexID))); vec4 v = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; gl_PointSize = ${pointSize()}. * (.55 + k * .8) / -v.z; }`,
    fragmentShader: "varying float a, k; void main() { vec2 p = abs(gl_PointCoord - .5) * 2.; float s = smoothstep(1., 0., length(p)) * .4 + smoothstep(.12, 0., p.x * p.y * 4.) * smoothstep(1., .1, max(p.x, p.y)); gl_FragColor = vec4(mix(vec3(1., .82, .4), vec3(.7, .85, 1.), step(.6, k)) * s * a * 1.4, 1.); }",
  }));
  dust.frustumCulled = false;
  g.add(santa, dust);
  let ride = -99, nextRide = 9, rideYaw = 0, dustN = 0, jingle = 0;
  const RIDE = 24, rideFrom = new T.Vector3(), tmp = new T.Vector3(), rideAt = (u: number, o: T.Vector3) => { const a = -rideYaw - 1.15 + 2.3 * u, d = 64 - 12 * Math.sin(u * Math.PI); return o.set(rideFrom.x + Math.sin(a) * d, rideFrom.y + 9 + 9 * u + 2.4 * Math.sin(u * 9), rideFrom.z - Math.cos(a) * d); };

  // ---- đèn trời: cụm đèn xa tự bay lên, và đèn ghi tên khách thả ở cuối cầu
  const paper = (name?: string) => {
    const l = new T.Group(), cv = document.createElement("canvas"), c = cv.getContext("2d")!;
    cv.width = 512; cv.height = 160;
    const f = c.createLinearGradient(0, 0, 0, 160); f.addColorStop(0, "#ff9a3c"); f.addColorStop(1, "#fff0b0"); c.fillStyle = f; c.fillRect(0, 0, 512, 160);
    if (name) { c.fillStyle = "#a8381c"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `58px ${getComputedStyle(document.documentElement).getPropertyValue("--f-shout") || "sans-serif"}`; c.fillText(name, 128, 84, 220); c.fillText(name, 384, 84, 220); }
    const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace;
    const skin = new T.Mesh(new T.CylinderGeometry(0.42, 0.3, 0.85, 14, 1, true), new T.MeshBasicMaterial({ map: t, side: T.DoubleSide, fog: false })), top = new T.Mesh(new T.SphereGeometry(0.42, 14, 5, 0, 6.2832, 0, 1.5708).scale(1, 0.35, 1), new T.MeshBasicMaterial({ color: "#f58a34", fog: false }));
    top.position.y = 0.42;
    l.add(skin, top);
    halo(l, [0, 0, 0], 2.6, "#ffa548", 0.6, false);
    return l;
  };
  const lights = Array.from({ length: few ? 10 : 20 }, () => { const l = paper(); l.visible = false; g.add(l); return { l, t0: -999, x: 0, z: 0, y: 0, k: rnd() * 6 }; });
  const wishes: { l: T.Group; t0: number; from: T.Vector3 }[] = [];
  let nextLights = 16;
  function release(w: number, yaw: number) { lights.forEach((q, i) => { const a = -yaw + (rnd() - 0.5) * 1.5, d = 48 + rnd() * 46; q.x = Math.sin(a) * d; q.z = -Math.cos(a) * d; q.y = -12 - rnd() * 5; q.t0 = w + i * 0.5; q.l.scale.setScalar(1.6 + rnd()); }); tell("lanterns", () => tmp.set(-Math.sin(yaw) * 60, 13, -Math.cos(yaw) * 60).clone()); }

  // ---- pháo hoa
  const BURST = few ? 90 : 170, shells = Array.from({ length: 9 }, () => {
    const dir: number[] = [], kk: number[] = []; for (let i = 0; i < BURST; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - u * u); dir.push(Math.cos(a) * r, u, Math.sin(a) * r); kk.push(Math.random()); }
    const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { age: { value: 9 }, c1: { value: new T.Color() }, c2: { value: new T.Color() } },
      vertexShader: `uniform float age; attribute float k; varying float a, j; void main() { j = k; float e = 1. - exp(-age * 2.1); vec3 p = normal * e * (6.2 + 2.2 * k) ; p.y -= age * age * .95; a = smoothstep(2.6, .9, age + k * .5) * (.6 + .4 * sin(age * 40. * k + k * 90.)); vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = ${pointSize()}. * .74 * (1. - .22 * age) / -v.z; }`,
      fragmentShader: "uniform vec3 c1, c2; varying float a, j; void main() { float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(mix(c1, c2, step(.6, j)) * (smoothstep(1., 0., r) * .6 + smoothstep(.45, 0., r)) * a * 2.8, 1.); }" });
    const p = new T.Points(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(dir, 3)).setAttribute("normal", new T.Float32BufferAttribute(dir, 3)).setAttribute("k", new T.Float32BufferAttribute(kk, 1)), mat);
    p.frustumCulled = false; p.visible = false;
    g.add(p);
    return { p, mat, t0: -9, loud: true };
  });
  let showEnd = -9, nextShell = 0, showYaw = 0;
  const showFrom = new T.Vector3();

  // ---- mưa rào lất phất
  const DROPS = few ? 260 : 620, rainPos: number[] = []; for (let i = 0; i < DROPS; i++) { const x = rnd(), y = rnd(), z = rnd(); rainPos.push(x, y, z, x, y + 0.045, z); }
  const rain = new T.LineSegments(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(rainPos, 3)), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: mood.uT, me: { value: new T.Vector3() }, k: { value: 0 } }, vertexShader: "uniform float uT; uniform vec3 me; void main() { vec3 b = vec3(22., 12., 22.), p = position * b; float top = step(.0001, fract(position.y)) ; p.y = mod(position.y * b.y - uT * 13., b.y); p.x = mod(p.x - me.x, b.x) - b.x * .5 + me.x; p.z = mod(p.z - me.z, b.z) - b.z * .5 + me.z; p.y += me.y - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }", fragmentShader: "uniform float k; void main() { gl_FragColor = vec4(.86, .95, 1., k * .5); }" }));
  rain.frustumCulled = false; rain.visible = false;
  g.add(rain);
  let raining = 0;

  scene.add(g);
  const o = new T.Object3D(), ahead = new T.Vector3(), back = new T.Vector3();

  return {
    fox: foxy,
    /** Đoàn tàu đang ở góc nào trên vòng ray; đầu tàu tới trước `nose`, toa cuối lùi sau `tail` (radian). */
    train: { at: () => trainAt, nose: 3.3 / RAIL.r, tail: (gaps[3] + 3.4) / RAIL.r, cars, roof, speed(k: number) { speed = k; } },
    pets: [...actors.flatMap((a) => a.pet ?? []), owlPet],
    swing: { root: swing, seats },
    /** Sói ngẩng đầu hú lúc nào; đầu sói ở đâu (để máy quay ngắm). */
    wolf: { head: () => (head ?? wolf).getWorldPosition(wolfHead), howl: () => howlAt },
    flock(w: number, me: T.Vector3, yaw: number) { fly(w, me, yaw, true); },
    shower() { shower = 9; },
    rain(on: boolean) { raining = on ? 1 : 0; },
    fireworks(w: number, me: T.Vector3, yaw: number, dur: number) { showEnd = w + dur; nextShell = w; showYaw = yaw; showFrom.copy(me); },
    wish(w: number, name: string) { const l = paper(name), from = new T.Vector3(LANTERN[0] + 0.4, DOCK.y + 1.5, LANTERN[1] + 0.3); g.add(l); l.scale.setScalar(0.9); wishes.push({ l, t0: w, from }); if (wishes.length > 6) g.remove(wishes.shift()!.l); nextLights = Math.min(nextLights, 2.5); return l; },
    /** w: giờ của thế giới, yaw: hướng máy quay (để hoạt cảnh rơi vào tầm mắt), live: đã vào chơi chưa */
    update(w: number, dt: number, me: T.Vector3, yaw: number, live: boolean) {
      const night = mood.night.value;
      mixers.forEach((x) => x.update(dt));
      actors.forEach((a) => a.step(w, dt, me));
      lamps.forEach(({ mat, k }) => (mat.opacity = k * Math.max(night, mood.dusk.value * 0.45)));
      windows.emissiveIntensity = night * 1.3; lampMat.emissiveIntensity = Math.max(night, mood.dusk.value * 0.5) * 2.2;
      bulbs.forEach((b, i) => (b.material.opacity *= 0.55 + 0.45 * Math.sin(w * 3 + i * 2.3)));
      const flick = 0.85 + 0.15 * Math.sin(w * 11) * Math.sin(w * 7.3);
      warm.intensity = (4 + 22 * night) * flick;
      ember.material.opacity *= flick;
      lampFront.material.opacity = 0.25 + 0.75 * night;
      boat.position.set(POND.x - 1.9, WATER + 0.02 + Math.sin(w * 1.1) * 0.03, POND.z + 4.1); boat.rotation.set(Math.sin(w * 0.9) * 0.03, 0.9 + Math.sin(w * 0.2) * 0.1, Math.sin(w * 1.3) * 0.03);
      owl.rotation.y = -0.3 + Math.sin(w * 0.4) * 0.7 * +(Math.sin(w * 0.23) > 0);
      balloons.forEach(({ b, a, d, y }, i) => { const q = a + w * 0.0035; b.position.set(Math.sin(q) * d, y + Math.sin(w * 0.22 + i * 2) * 1.8, -Math.cos(q) * d); b.rotation.y = w * 0.05 + i; });

      // chim
      const u = (w - flock.t0) / flock.dur;
      if (u < 1) {
        FLOCK.lerpVectors(flock.from, flock.to, u); FLOCK.y += Math.sin(u * 3.14) * 2.5;
        const face = Math.atan2(flock.to.x - flock.from.x, flock.to.z - flock.from.z) + Math.sin(u * 3) * 0.2;
        spot.forEach(([x, y, z], i) => { const sway = Math.sin(w * 1.3 + i) * 0.25; o.position.set(FLOCK.x + Math.cos(face) * (x + sway) + Math.sin(face) * z, FLOCK.y + y + Math.sin(w * 1.7 + i * 2) * 0.2, FLOCK.z - Math.sin(face) * (x + sway) + Math.cos(face) * z); o.rotation.set(-0.12, face, Math.sin(w + i) * 0.12); o.scale.setScalar(0.9); o.updateMatrix(); birds.setMatrixAt(i, o.matrix); });
        birds.instanceMatrix.needsUpdate = true;
      } else { birds.visible = false; if (live && night < 0.5 && (flock.rest -= dt) < 0) { fly(w, me, yaw); tell("birds", () => FLOCK); } }
      bfly.visible = night < 0.6;
      if (bfly.visible) { seat.forEach(([a, b, c, d], i) => { const q = w * (0.22 + d * 0.2) + a * 60, cx = (a - 0.5) * 30, cz = (b - 0.5) * 34 + 2, x = cx + Math.sin(q) * 1.8 + Math.sin(q * 2.7) * 0.5, z = cz + Math.cos(q * 1.3) * 1.8, nx = cx + Math.sin(q + 0.05) * 1.8 + Math.sin((q + 0.05) * 2.7) * 0.5, nz = cz + Math.cos((q + 0.05) * 1.3) * 1.8; o.position.set(x, Math.max(height(x, z), WATER) + 0.75 + c * 0.6 + Math.sin(q * 5) * 0.2, z); o.rotation.set(0, Math.atan2(nx - x, nz - z), 0); o.scale.setScalar(1); o.updateMatrix(); bfly.setMatrixAt(i, o.matrix); }); bfly.instanceMatrix.needsUpdate = true; }
      (motes.material.uniforms.me.value as T.Vector3).copy(me);

      // sói: chỉ hiện ban đêm; ngẩng đầu hú, vòng sáng lan ra quanh đầu
      wolf.visible = night > 0.3;
      const hw = w - howlAt, up = hw < 0 ? 0 : Math.min(1, hw / 0.6) * (1 - Math.max(0, Math.min(1, (hw - 3.2) / 0.8)));
      if (neck) neck.rotation.x = neck0 - up * 0.75; if (head) head.rotation.x = head0 - up * 0.45 + Math.sin(w * 22) * 0.02 * up;
      rings.forEach((s, i) => { const k = (hw - 0.5 - i * 1.1) / 1.8; s.visible = wolf.visible && k > 0 && k < 1; if (s.visible) { s.position.copy((head ?? wolf).getWorldPosition(wolfHead)); s.scale.setScalar(4 + k * 18); s.material.opacity = (1 - k) * 0.55 * night; } });

      // trời đêm
      if (live && night > 0.85) {
        if ((nextHowl -= dt) < 0) { nextHowl = 48; howlAt = w; sfx.howl(); tell("wolf", () => (head ?? wolf).getWorldPosition(wolfHead)); }
        if ((nextStar -= dt) < 0) { nextStar = 2.5 + Math.random() * 5; meteor(w, yaw); }
        if ((nextShower -= dt) < 0) { nextShower = 55; shower = 6; }
        if ((nextRide -= dt) < 0) { nextRide = 62; ride = w; rideYaw = yaw; rideFrom.copy(me); santa.visible = true; jingle = 0; tell("santa", () => santa.position); }
        if ((nextLights -= dt) < 0) { nextLights = 70; release(w, yaw); }
      }
      if (shower > 0) { if (shower === 6 || shower === 9) tell("shower", () => tmp.set(-Math.sin(yaw) * 100, 34, -Math.cos(yaw) * 100).clone()); const was = shower; shower -= dt; if (Math.floor(was * 4) !== Math.floor(shower * 4)) meteor(w, yaw); }
      for (const q of meteors) {
        const k = (w - q.t0) / q.dur;
        if (k >= 1) { q.s.visible = false; continue; }
        const len = 46 * Math.min(1, k * 3);
        X.copy(q.v).normalize(); Z.copy(q.from).normalize().negate(); Y.crossVectors(Z, X).normalize(); Z.crossVectors(X, Y);
        MX.makeBasis(X, Y, Z); q.s.quaternion.setFromRotationMatrix(MX);
        q.s.position.copy(q.from).addScaledVector(q.v, k * q.dur); q.s.scale.set(Math.max(1, len), 2.1, 1);
        q.mat.uniforms.k.value = Math.sin(Math.PI * Math.min(1, k * 1.05)) * Math.max(night, 0.6);
      }

      // Noel
      const r = (w - ride) / RIDE;
      if (santa.visible) {
        if (r >= 1) santa.visible = false;
        else {
          rideAt(r, santa.position); rideAt(r + 0.006, ahead).sub(santa.position); rideAt(r - 0.006, back);
          santa.rotation.set(0, Math.atan2(-ahead.z, ahead.x), 0); santa.rotateZ(Math.atan2(ahead.y, Math.hypot(ahead.x, ahead.z)));
          herd.forEach(({ d, mix }, i) => { mix.update(dt * 1.25); d.position.y = 0.1 + Math.sin(w * 5 - i * 0.6) * 0.16; });
          sled.rotation.z = Math.sin(w * 2.4) * 0.05;
          claus.arms[1].rotation.z = 2.5 + Math.sin(w * 8) * 0.35; claus.head.rotation.z = Math.sin(w * 2) * 0.08;
          for (let i = 0; i < 2; i++) { dustN = (dustN + 1) % DUST; dustAge[dustN] = 0; tmp.set((Math.random() - 0.4) * 9, Math.random() * 1.2, (Math.random() - 0.5) * 1.6).applyQuaternion(santa.quaternion).add(santa.position); dustAt.set([tmp.x, tmp.y, tmp.z], dustN * 3); }
          if ((jingle -= dt) < 0) { jingle = 0.9; sfx.bells(); }
        }
      }
      dust.visible = r < 1.25;
      if (dust.visible) { for (let i = 0; i < DUST; i++) { dustAge[i] += dt; dustAt[i * 3 + 1] -= dt * 0.55; } dust.geometry.attributes.position.needsUpdate = dust.geometry.attributes.age.needsUpdate = true; }

      // đèn trời
      for (const q of lights) { const a = w - q.t0; q.l.visible = a > 0 && a < 55 && night > 0.1; if (q.l.visible) { q.l.position.set(q.x + Math.sin(a * 0.2 + q.k) * 2.5, q.y + a * 1.05, q.z + Math.cos(a * 0.17 + q.k) * 2); q.l.rotation.y = a * 0.2 + q.k; } }
      for (const q of wishes) { const a = w - q.t0, up = a < 1.2 ? 0 : (a - 1.2) ** 1.25 * 0.42; q.l.position.set(q.from.x + up * 0.28 + Math.sin(a * 0.5) * Math.min(1.4, up * 0.2), q.from.y + up, q.from.z - up * 0.42); q.l.rotation.y = a * 0.35; q.l.visible = up < 90; }

      // pháo hoa
      if (w < showEnd && w > nextShell) {
        const s = shells.find((x) => w - x.t0 > 2.7);
        nextShell = w + 0.28 + Math.random() * 0.42;
        if (s) { const a = -showYaw + (Math.random() - 0.5) * 0.9, d = 38 + Math.random() * 16, c = [["#ff6f7d", "#ffe08a"], ["#ffb13d", "#fff3c4"], ["#63d0ff", "#e8f7ff"], ["#b98aff", "#ffc2f0"], ["#7bea9a", "#f7ffb8"]][Math.floor(Math.random() * 5)]; s.t0 = w; s.p.visible = true; s.p.position.set(showFrom.x + Math.sin(a) * d, showFrom.y + 9 + Math.random() * 9, showFrom.z - Math.cos(a) * d); s.mat.uniforms.c1.value.set(c[0]); s.mat.uniforms.c2.value.set(c[1]); sfx.burst(); }
      }
      for (const s of shells) { const a = w - s.t0; s.mat.uniforms.age.value = a; if (a > 2.7) s.p.visible = false; }

      const k = rain.material.uniforms.k; k.value += (raining - k.value) * Math.min(1, dt * 1.6);
      rain.visible = k.value > 0.02; (rain.material.uniforms.me.value as T.Vector3).copy(me);
    },
  };
}
export type Life = ReturnType<typeof life>;
