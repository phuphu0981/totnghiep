// Vòng lặp game: điều khiển (phím, chuột, chạm), máy quay, hoạt cảnh theo kịch bản, trò chuyện, ngày đêm.
import * as T from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { EVENT } from "../config.ts";
import { music, sfx, sparkle } from "../sound.ts";
import { say, type Cast, type Luc } from "./guest.ts";
import { life, load, type Pet } from "./life.ts";
import { BENCH, DOCK, FOX, LAMPS, LANTERN, PHU, POND, RAIL, SEAT, SIGN, STARS, START, SWING, TALK, TOWER, TREES, WATER, arrived, bearing, blocked, plan, underTrain, floor, height, inHouse, rng, walk, type P } from "./map.ts";
import { breath, build, capOf, chibi, clock, dance, dim, grove, petals, type Chibi } from "./props.ts";
import { CloudPass } from "./clouds.ts";
import { mood, setTime, sky } from "./sky.ts";
import { BENCH_TALE, BONK, CHATTER, CHATTER_GROUP, CHEER, PARTY_GROUP, RIDE_GROUP, RIDE_TALE, SWING_TALE, WOLF_GROUP, WOLF_QUIP, IDS, INTRO, ITEMS, SKY, after, lines, pick, type ItemId, type Line, type Step } from "./story.ts";

const DASH = { len: 0.24, speed: 12, wait: 1.4 }; // lướt: bao lâu, nhanh cỡ nào, nghỉ bao lâu mới lướt tiếp
export const LUC: Record<Luc, number> = { ngay: 0, chieu: 1, dem: 2 };
const KEYS: Record<string, [number, number]> = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)); // góc gọn về -π..π
const wrap = (v: number, n: number) => T.MathUtils.euclideanModulo(v, n) - n / 2;
const ease01 = (a: number, b: number, v: number) => T.MathUtils.smootherstep(v, a, b);
const BONKED = 1.2; // bị tàu hất: bay bao lâu thì bật dậy
// chỗ đứng của bạn đi cùng sau lưng người chơi: [lệch ngang, lùi sau]
const SLOTS: P[] = [[-1.25, 0.45], [1.25, 0.45], [-2.5, 0.9], [2.5, 0.9], [-3.7, 1.4], [3.7, 1.4]]; // đi hàng ngang hai bên, máy quay phía sau vẫn thấy người chơi
const any = <X,>(a: readonly X[]) => a[Math.floor(Math.random() * a.length)];

/** Những gì giao diện cần vẽ; chỉ gửi phần thay đổi. */
export type Ui = {
  film: boolean; caption: string; // đang chiếu hoạt cảnh, lời dẫn
  line: { who: Line[0]; text: string } | null;
  step: Step; got: ReadonlySet<ItemId>;
  memory: { id: ItemId; text: string } | null;
  prompt: string; toast: { text: string; look: boolean; voice?: "phu" } | null; // voice: Phú nói câu này, đọc thành tiếng
  chat: Record<number, string>; card: boolean; luc: Luc;
  stars: number; dash: number; fox: number; // ánh sao đã nhặt, số lần lướt (để chạy lại vòng hồi chiêu), số lần cáo bỏ chạy
  auto: boolean; ride: boolean; view: number; map: boolean; // tự làm nhiệm vụ, đang đi tàu, góc nhìn trên tàu, đang xem bản đồ
};
export type Tags = { me: HTMLElement; phu: HTMLElement; bubble: HTMLElement; friends: HTMLElement[]; pet: HTMLElement; pins: HTMLElement; arrow: { current: HTMLElement | null } }; // la bàn chỉ có khi đang chơi, mỗi lần hiện lại là phần tử mới

export async function createWorld(canvas: HTMLCanvasElement, tags: Tags, who: Cast, on: (u: Partial<Ui>) => void, progress: (k: number) => void, gone: () => boolean) {
  const few = matchMedia("(pointer: coarse)").matches, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const models = await load((a, b) => progress((a / b) * 0.7)); // phần còn lại của thanh tiến độ là dựng hình và biên dịch shader
  if (gone()) return null;
  const gl = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  let sharp = Math.min(devicePixelRatio, few ? 1.5 : 2), slow = 0, beat = 0.016, fresh = 3; // fresh: số khung còn phải vẽ cho có nền trước khi thiệp che được đứng hình
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = T.PCFShadowMap;
  gl.shadowMap.autoUpdate = false; // bóng đổ vẽ cách khung cho nhẹ
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(42, 1, 0.1, 760), fog = new T.Fog("#cfe8df", 34, 190);
  scene.fog = fog;
  const air = new T.HemisphereLight("#fff", "#fff", 2), sun = new T.DirectionalLight("#fff", 2.5);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(few ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -37, right: 37, top: 37, bottom: -37, near: 5, far: 130 });
  sun.shadow.normalBias = 0.06;
  sun.shadow.radius = 2.5;
  scene.add(air, sun);

  const font = getComputedStyle(document.documentElement).getPropertyValue("--f-shout") || "sans-serif";
  const moving = await build(scene, few, ["Chúc mừng tốt nghiệp", EVENT.name, `UTT · ${EVENT.date.split(", ").pop()}`], font), heaven = sky(gl, scene, few);
  await breath();
  heaven.groves.forEach((g) => grove(g, few));
  await breath();
  const me = chibi(who.friends[0].look), phu = chibi({ hair: "#2E211A", shirt: "#28304f", pants: "#28304f", gown: true });
  const pals = who.friends.slice(1).map((f) => ({ c: chibi(f.look), pace: 0, step: 0, lost: 0 }));
  me.root.position.set(START[0], height(...START), START[1]);
  me.root.rotation.y = Math.PI;
  phu.root.position.set(PHU[0], height(...PHU), PHU[1]);
  pals.forEach(({ c }, i) => { const [x, z]: P = [START[0] + SLOTS[i][0], START[1] + SLOTS[i][1]]; c.root.position.set(x, height(x, z), z); c.root.rotation.y = Math.PI; });
  const group = who.friends.length >= 4, v = Math.floor(Math.random() * 6); // nhóm đông có kịch bản riêng; v: bốc kịch bản cho lần chơi này
  const bits = petals(), ring = new T.Mesh(new T.RingGeometry(0.2, 0.28, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: "#fff", transparent: true, depthTest: false }));
  ring.visible = false;
  scene.add(me.root, phu.root, ...pals.map((p) => p.c.root), bits, ring);
  let gazeAt: (() => T.Vector3) | null = null, gaze = -9, toastEnd = 0;
  const toast = (text: string, at?: () => T.Vector3, long = 7, voice?: "phu") => { gazeAt = at ?? null; toastEnd = t + long; on({ toast: { text, look: !!at, voice } }); };
  const buzz = (p: number | number[]) => { if (few) navigator.vibrate?.(p); }; // rung nhẹ trên điện thoại khi có chuyện lớn
  let wolfSeen = -99, quipAt = 0;
  const alive = life(scene, models, few, (what, at) => { if (what === "wolf") wolfSeen = t; if (playing && !film) toast(SKY[what], at); });

  // ---- mũ cử nhân trên đầu con cáo, có cột sáng chỉ chỗ
  const beamMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uT: mood.uT }, vertexShader: "varying vec2 q; void main() { q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "uniform float uT; varying vec2 q; void main() { float s = .6 + .4 * sin(q.x * 25.1 + uT * 1.6) * sin(q.x * 12.6 - uT); gl_FragColor = vec4(vec3(1., .78, .36) * pow(max(1. - q.y, 0.), 1.7) * smoothstep(0., .04, q.y) * s * .75, 1.); }" });
  const drops = Object.fromEntries(IDS.map((id) => {
    const g = new T.Group(), item = capOf(), beam = new T.Mesh(new T.CylinderGeometry(0.75, 0.42, 9, 24, 1, true).translate(0, 4.5, 0), beamMat);
    item.scale.setScalar(0.9);
    g.add(item, beam);
    g.visible = false;
    scene.add(g);
    return [id, { g, item, beam }];
  })) as unknown as Record<ItemId, { g: T.Group; item: T.Group; beam: T.Mesh }>;

  // ---- ánh sao để nhặt, tia lấp lánh bung ra, bóng tròn dưới chân
  const outline = new T.Shape();
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, r = i % 2 ? 0.15 : 0.34; if (i) outline.lineTo(Math.sin(a) * r, Math.cos(a) * r); else outline.moveTo(0, r); }
  const stars = new T.InstancedMesh(new T.ExtrudeGeometry(outline, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1 }).center(), new T.MeshLambertMaterial({ color: "#ffd65a", emissive: "#ff9f1a", emissiveIntensity: 0.95 }), STARS.length);
  const sparks = new T.InstancedMesh(new T.OctahedronGeometry(0.07), new T.MeshBasicMaterial({ toneMapped: false }), 72);
  const fx = Array.from({ length: sparks.count }, (_, i) => { sparks.setColorAt(i, new T.Color()); return { t0: -9, from: new T.Vector3(), v: new T.Vector3() }; });
  const blob = new T.Mesh(new T.CircleGeometry(0.42, 24).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 0.45 } }, vertexShader: "varying vec2 q; void main() { q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "uniform float k; varying vec2 q; void main() { gl_FragColor = vec4(.05, .07, .12, k * smoothstep(1., .25, length(q - .5) * 2.)); }" }));
  [stars, sparks].forEach((m) => { m.frustumCulled = false; m.castShadow = false; });
  blob.renderOrder = 1;
  scene.add(stars, sparks, blob);
  let sparkN = 0;
  const burst = (at: T.Vector3, n: number, color: string, power = 1) => {
    const c = new T.Color(color);
    for (let k = 0; k < n; k++) { const s = fx[(sparkN = (sparkN + 1) % fx.length)]; s.t0 = t; s.from.copy(at); s.v.set(Math.random() - 0.5, Math.random() * 0.9 + 0.3, Math.random() - 0.5).normalize().multiplyScalar((2 + Math.random() * 2.6) * power); sparks.setColorAt(sparkN, c); }
    sparks.instanceColor!.needsUpdate = true;
  };
  // dải gió: những vệt trắng mảnh uốn lượn bay ngang, chỉ hiện khi có gió giật (clock.uG)
  const wind = (() => {
    const s: number[] = [], side: number[] = [], seed: number[] = [], idx: number[] = [], N = 10, M = 48, r = rng(5);
    for (let k = 0; k < N; k++) { const q = r(); for (let i = 0; i <= M; i++) for (const sd of [-1, 1]) { s.push(i / M); side.push(sd); seed.push(q); } const o = k * (M + 1) * 2; for (let i = 0; i < M; i++) idx.push(o + i * 2, o + i * 2 + 1, o + i * 2 + 2, o + i * 2 + 1, o + i * 2 + 3, o + i * 2 + 2); }
    const geo = new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(new Float32Array(s.length * 3), 3)).setAttribute("s", new T.Float32BufferAttribute(s, 1)).setAttribute("side", new T.Float32BufferAttribute(side, 1)).setAttribute("seed", new T.Float32BufferAttribute(seed, 1)).setIndex(idx);
    const m = new T.Mesh(geo, new T.ShaderMaterial({
      uniforms: { uT: clock.uT, uG: clock.uG }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
      vertexShader: `attribute float s, side, seed; uniform float uT, uG; varying float a; void main() {
        float L = 7. + seed * 8., head = mod(uT * (6.5 + seed * 3.) + seed * 97., 64.) - 32., x = head - s * L;
        float y = .9 + fract(seed * 13.7) * 4.2 + sin(x * .28 + seed * 20. + uT * .9) * .55, z = (fract(seed * 7.31) - .5) * 26. + sin(x * .21 + seed * 9.) * 1.4;
        float curl = smoothstep(.6, .95, fract(seed * 3.3 + uT * .05)) * .75; // thỉnh thoảng một dải cuộn tròn
        vec3 p = vec3(x + cos(s * 9.) * curl, y + sin(s * 9.) * curl + side * (.016 + .022 * sin(s * 3.1416)) * cos(x * .5 + seed * 4.), z);
        vec4 wp = modelMatrix * vec4(p, 1.);
        a = sin(s * 3.1416) * smoothstep(32., 22., abs(x)) * uG * smoothstep(3., 8., distance(wp.xyz, cameraPosition)); // sát ống kính thì mờ đi, khỏi thành vệt to
        gl_Position = projectionMatrix * viewMatrix * wp; }`,
      fragmentShader: "varying float a; void main() { gl_FragColor = vec4(vec3(1.), a * .42); }",
    }));
    m.frustumCulled = false;
    scene.add(m);
    return m;
  })();
  // ghim bản đồ: người, thú, chỗ chơi; người chơi tô đậm
  const v3 = (x: number, y: number, z: number) => { const o = new T.Vector3(x, y, z); return () => o; };
  const lift = (o: T.Object3D, up: number) => () => probe.copy(o.position).setY(o.position.y + up);
  const pins = ([
    [who.friends[0].name, lift(me.root, 2.4), "me"], ...pals.map((p, i) => [who.friends[i + 1].name, lift(p.c.root, 2.4), "pal"]), [EVENT.name, lift(phu.root, 2.6), "phu"],
    ...alive.pets.filter((p) => ["Cậu Vàng", "Cáo Lém", "Mỡ"].includes(p.name)).map((p) => [p.name, lift(p.root, p.tall + 0.6), "pet"]),
    ["Sói hú trăng", () => alive.wolf.head(), "far"], ...heaven.marks.map((m) => [m.name, () => m.at, "far"]),
    ["Tàu hơi nước", lift(alive.train.cars[0], 3.2), "spot"], ["Đầm sen", v3(POND.x, 1, POND.z), "spot"], ["Ghế đá", v3(BENCH[0], 1.6, BENCH[1]), "spot"], ["Xích đu", v3(SWING[0], 3, SWING[1]), "spot"], ["Cối xay gió", v3(TOWER.x, 9, TOWER.z), "spot"], ["Thả đèn trời", v3(LANTERN[0], 1.6, LANTERN[1]), "spot"],
  ] as [string, () => T.Vector3, string][]).map(([name, at, kind]) => { const el = document.createElement("span"); el.textContent = name; el.dataset.kind = kind; tags.pins.append(el); return { el, at }; });
  const dizzy = new T.Group(); // sao quay quanh đầu khi bị tàu hất
  for (let i = 0; i < 3; i++) { const m = new T.Mesh(stars.geometry, stars.material); m.scale.setScalar(0.42); m.position.set(Math.cos(i * 2.094) * 0.36, Math.sin(i * 2.1) * 0.07, Math.sin(i * 2.094) * 0.36); dizzy.add(m); }
  dizzy.visible = false;
  scene.add(dizzy);
  const taken = new Set<number>();
  let combo = 0, lastStar = -9;
  const starAt = (i: number, v: T.Vector3) => v.set(STARS[i][0], floor(...STARS[i]) + 0.85 + Math.sin(t * 2 + i) * 0.1, STARS[i][1]);
  function collect(i: number) {
    taken.add(i);
    combo = t - lastStar < 6 ? combo + 1 : 1; lastStar = t;
    sparkle(combo - 1); burst(starAt(i, new T.Vector3()), 14, "#ffe27a");
    on({ stars: taken.size });
    if (taken.size === STARS.length) { toast(`🌟 Đủ ${STARS.length} ánh sao! Pháo hoa thưởng nè`); alive.fireworks(t, pos.clone(), yaw, 5); sfx.applause(); buzz([40, 60, 90]); }
    else if (combo > 1) toast(`✨ Chuỗi ${combo} ánh sao!`, undefined, 2.5);
    else buzz(15);
  }

  // khói, đốm sáng, tia nắng không ghi độ sâu: xếp vào lớp 1 để vẽ sau mây (xem clouds.ts); đèn phải soi cả hai lớp
  for (const top of scene.children) if (top !== heaven.group) top.traverse((o) => { const m = (o as T.Mesh).material as T.Material | undefined; if (m && !Array.isArray(m) && m.transparent && !m.depthWrite) o.layers.set(1); });
  scene.traverse((o) => { if ((o as T.Light).isLight) o.layers.enable(1); }); // hai lượt vẽ phải cùng bộ đèn, lệch là three dựng lại mọi vật liệu mỗi khung

  // ---- hậu kỳ: quầng sáng mềm rồi chỉnh màu, tối góc
  const target = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: 2, depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType) }), clouds = new CloudPass(gl, scene, cam, few), post = new EffectComposer(gl, target), bloom = new UnrealBloomPass(new T.Vector2(1, 1), 0.3, 0.75, 0.82);
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, night: mood.night, dusk: mood.dusk, fade: { value: 0 } },
    vertexShader: "varying vec2 q; void main() { q = uv; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: `uniform sampler2D tDiffuse; uniform float night, dusk, fade; varying vec2 q; void main() {
      vec3 c = texture2D(tDiffuse, q).rgb;
      c = c / (1. + max(c - .82, 0.) * .55);
      float l = dot(c, vec3(.2126, .7152, .0722));
      c = mix(vec3(l), c, 1.02 + .08 * dusk + .08 * night);
      c += mix(vec3(-.004, .006, .016), vec3(.020, .008, -.012), smoothstep(.05, .6, l)) * (1. - night * .6);
      c *= 1. - .34 * pow(length((q - .5) * vec2(.95, 1.)) * 1.32, 3.2);
      gl_FragColor = vec4(max(c, 0.) * (1. - fade), 1.);
      #include <colorspace_fragment>
    }`,
  });
  // `mood` là bảng uniform dùng chung; ShaderPass nhân bản uniform nên phải nối lại
  grade.uniforms.night = mood.night; grade.uniforms.dusk = mood.dusk;
  post.addPass(clouds); post.addPass(bloom); post.addPass(grade);

  const pos = me.root.position, held = new Set<string>(), joy = { x: 0, y: 0, live: false }, off = new AbortController(), sig = { signal: off.signal };
  let playing = false, goal: T.Vector3 | null = null, stuck = 0, vy = 0, fall = 0, pace = 0, step = 0, cheer = -9, t = 0, began = 0, last = performance.now(), raf = 0;
  let yaw = 0.06, pitch = 0.13, dist = 8, zoom = 7.5, dragged = -9, near = false, ticks = 0, still = 0, own = false; // still: đứng yên bao lâu, own: người chơi vừa tự xoay máy quay
  const bonkV = new T.Vector3();
  let mapOn = false, mapK = 0, mapYaw = 0.4, mapDist = 150, mapPitch = 0.3; // đủ xa và đủ thấp để thấy cả dãy núi phía bên kia lẫn đáy đảo
  let riding = false, view = 0, boostTill = 0, tootAt = 0, clackAt = 0, auto = false, aside = false, nextLine = 0, moveNow = 0, quackAt = 0, gustT = -99, gustAt = 35, swingA = 0, creakSide = 0;
  type Perch = "bench" | "swing" | "train" | null;
  let perch: Perch = null, phuSit: Perch = null, phuGo: { to: P; then: () => void } | null = null, phuHome = true, phuStep = 0;
  let bonkT = -9, dashT = -9, dashA = 0, dashN = 0, heading = Math.PI, landT = -9, foxRuns = 0, meter = -1;
  let tod = LUC[who.luc], luc = who.luc, spell = 0, chapter: Step = "meet", got: ReadonlySet<ItemId> = new Set(), turnNo = 0, talkNow: Line[] = [], line = -1, seated = false, prompt = "", wearing = -1, memoryEnd = 0, bowEnd = 0, rainEnd = 0, chatAt = 12, chatEnd = 0;
  setTime(tod);

  // ---- hoạt cảnh: trong lúc chiếu thì máy quay theo phim, người chơi chưa điều khiển
  type Film = { t0: number; dur: number; skip: boolean; shot: (s: number, dt: number) => void; done: () => void };
  let film: Film | null = null;
  const halt = () => { held.clear(); joy.x = joy.y = 0; joy.live = false; }; // nhả hết phím và cần điều khiển: phải chạm lại cần mới đi tiếp
  const roll = (dur: number, skip: boolean, shot: Film["shot"], done: () => void) => { halt(); goal = null; pace = 0; film = { t0: t, dur, skip, shot, done }; on({ film: true, prompt: "" }); prompt = ""; };
  const cut = () => { const f = film; film = null; on({ film: false, caption: "" }); f?.done(); };
  const eye = new T.Vector3(), see = new T.Vector3();
  const frameAt = (px: number, py: number, pz: number, lx: number, ly: number, lz: number) => { eye.set(px, py, pz); see.set(lx, ly, lz); };

  // ---- trò chuyện
  const speak = (i: number) => { line = i; const [by, text] = talkNow[i]; nextLine = t + 2.4 + text.length * 0.05; on({ line: { who: by, text: say(who, text) } }); sfx.pop(); };
  const hush = () => { line = -1; aside = false; on({ line: null }); };
  /** Chuyện bên lề (lúc ngồi cùng, lúc đi tàu): tự sang câu, không đụng tới mạch nhiệm vụ. */
  const tale = (ls: Line[]) => { talkNow = ls; speak(0); aside = true; };
  const chat = () => {
    talkNow = lines(chapter, got, turnNo, v, group);
    if (chapter === "back") wearing = t;
    speak(0);
  };
  const next = () => {
    if (film || line < 0) return;
    if (line + 1 < talkNow.length) return speak(line + 1);
    if (aside) return hush();
    const was = chapter;
    hush();
    if (was === "back") return party();
    if (was === "free" && turnNo % (CHEER + 1) === CHEER) toss(6);
    turnNo++;
    chapter = after(chapter);
    if (chapter !== was) { on({ step: chapter }); if (chapter === "hunt") hunt(); }
  };
  const toss = (dur: number) => { cheer = t; sfx.shimmer(); sfx.applause(); alive.fireworks(t, phu.root.position, yaw, dur); };
  const hunt = () => {
    turnNo = 0;
    drops.mu.g.visible = true; drops.mu.item.visible = false;
    alive.fox.armed = true;
    sfx.chime();
  };
  /** dove: vồ trúng lúc cáo đang chạy, phim mở đầu bằng cú bay người vồ. */
  function found(id: ItemId, dove = false) {
    const { g, item, beam } = drops[id];
    let landed = false;
    ({ got, step: chapter } = pick(got, id));
    beam.visible = false; item.visible = true; item.position.y = 0;
    if (id === "mu") { alive.fox.taken = true; alive.fox.hat.visible = false; }
    on({ got, step: chapter });
    sfx.coin(); sfx.chime(); buzz([25, 40, 50]); burst(g.position.clone().setY(g.position.y + 0.9), 36, "#fff2b0", 1.3);
    const a0 = me.root.rotation.y, from = pos.clone(), fox = alive.fox.root.position.clone(), to = fox.clone().sub(from).setY(0).setLength(Math.max(0, fox.distanceTo(from) - 0.75)).add(from), lead = dove ? 0.9 : 0; // đáp ngay trước mũi cáo
    roll(4.2 + lead, false, (s) => {
      if (s < lead) { // bay người vồ: lao tới, hai tay chồm ra trước, đáp xuống ôm gọn mũ
        const k = s / lead, base = floor(pos.x, pos.z);
        pos.lerpVectors(from, to, Math.min(1, k * 1.1)); pos.y = base + Math.sin(Math.min(1, k * 1.1) * Math.PI) * 0.75;
        me.body.rotation.x = 1.25 * Math.sin(Math.min(1, k) * Math.PI * 0.9); me.arms.forEach((m) => m.rotation.set(-2.6, 0, 0)); me.legs.forEach((l, i) => (l.rotation.x = i ? 0.6 : 0.3));
        frameAt(from.x + (to.x - from.x) * 0.5 + Math.sin(a0 + 1.4) * 5, from.y + 1.6, from.z + (to.z - from.z) * 0.5 + Math.cos(a0 + 1.4) * 5, pos.x, pos.y + 0.8, pos.z);
        g.position.copy(fox).setY(fox.y + 0.55 + Math.sin(k * Math.PI) * 0.4); // mũ bật khỏi đầu cáo
        if (k > 0.85 && !landed) { landed = true; landT = t; sfx.land(); burst(probe.set(pos.x, base + 0.2, pos.z), 16, "#efe2c4", 0.8); }
        return;
      }
      s -= lead;
      const a = a0 + 0.55 - s * 0.16;
      frameAt(pos.x + Math.sin(a) * (4.3 - s * 0.12), pos.y + 1.3, pos.z + Math.cos(a) * (4.3 - s * 0.12), pos.x, pos.y + 1.62, pos.z);
      me.arms.forEach((m, i) => m.rotation.set(0, 0, (i ? 1 : -1) * 2.75)); // giơ món đồ lên đầu
      me.eyes.forEach((e) => (e.scale.y = 0.35)); // cười tít mắt
      g.position.set(pos.x, pos.y + 2.12 + Math.sin(s * 3) * 0.04, pos.z);
      g.rotation.y = a0 + s * 1.4; item.rotation.x = 0;
    }, () => { g.visible = false; yaw = a0 + Math.PI; });
    on({ memory: { id, text: ITEMS[id].memory.map((m) => say(who, m)).join(" ") } });
    memoryEnd = t + 14;
    alive.flock(t, pos, a0 + Math.PI);
    alive.rain(true); sfx.rainOn(); rainEnd = t + 9;
  }

  // ---- lên phim mở đầu: đảo trên mây, Phú mặc thử áo, gió giật bay hết đồ
  const wear = (n: number) => { phu.scarf!.visible = n > 0; phu.roll!.visible = n > 1; phu.cap!.visible = n > 2; };
  wear(2); // khăn và bằng còn trên người, chỉ thiếu mũ
  function intro() {
    let cue = -1, gusted = false;
    wear(3);
    const [X, Z] = PHU, Y = phu.root.position.y, far: Record<ItemId, [number, number, number]> = { mu: [-8, 10, 6] };
    roll(13, true, (s) => {
      const c = INTRO.findLastIndex(([at]) => s >= at);
      if (c !== cue) { cue = c; on({ caption: say(who, INTRO[c][1]) }); }
      if (s < 5) { const a = 0.75 - s * 0.085, d = 92 - s * 7; frameAt(Math.sin(a) * d, 33 - s * 2.6, Math.cos(a) * d, 0, 1.5 + s * 0.4, 0); }
      else if (s < 8.6) { const k = s - 5; frameAt(X - 1.5 + k * 0.32, Y + 1.05 + k * 0.04, Z + 4 - k * 0.28, X + 0.1, Y + 0.98, Z); phu.root.rotation.y = -0.15 + Math.sin(k * 1.7) * 0.35; phu.arms[1].rotation.z = 0.4 + 2 * ease01(1.2, 1.8, k) + Math.sin(k * 8) * 0.2 * ease01(1.6, 2, k); }
      else {
        const k = s - 8.6, u = Math.max(0, k - 0.8);
        if (!gusted) { gusted = true; sfx.gust(); }
        clock.uG.value = ease01(0, 0.7, k) * (1 - ease01(3, 4.4, k));
        frameAt(X - 0.5 - u * 0.4, Y + 1.15 + u * 0.1, Z + 4.6 + u * 1.1, X, Y + 1.1 + u * 0.62, Z);
        phu.root.rotation.y = Math.sin(k * 9) * 0.22;
        phu.arms.forEach((m, i) => (m.rotation.z = (i ? 1 : -1) * (0.5 + 2.1 * ease01(0.5, 1.1, k) + Math.sin(k * 15 + i) * 0.22)));
        phu.body.position.y = u > 0 ? Math.abs(Math.sin(u * 6)) * 0.2 : 0;
        IDS.forEach((id, i) => {
          const f = u - i * 0.28, { g, item, beam } = drops[id];
          if (f < 0) return;
          if (!g.visible) { g.visible = true; beam.visible = false; item.visible = true; phu.cap!.visible = false; sfx.whoosh(); }
          const q = Math.min(1, f / 3.1), [x, y, z] = far[id];
          g.position.set(X + x * q * q + Math.sin(f * 5 + i) * 0.5 * q, Y + 1.3 + y * q + Math.sin(f * 4) * 0.4 * q, Z + z * q * q);
          g.rotation.set(f * 4, f * 5 + i, f * 3);
        });
      }
      grade.uniforms.fade.value = Math.max(1 - s / 0.8, 1 - Math.abs(s - 5) / 0.28, ease01(12.6, 13, s), 0);
    }, () => {
      IDS.forEach((id) => { drops[id].g.visible = false; drops[id].g.rotation.set(0, 0, 0); drops[id].beam.visible = true; });
      wear(2); clock.uG.value = 0; grade.uniforms.fade.value = 0;
      yaw = 0.06; pitch = 0.2; eye.set(pos.x, pos.y + 3, pos.z + 9);
    });
  }

  // ---- cao trào: chiều xuống, cả nhóm nhảy lên, tung mũ, pháo hoa, rồi mở thiệp
  function party() {
    chapter = "free"; turnNo = 0;
    if (luc === "ngay") setLuc("chieu");
    const [X, Z] = PHU, Y = phu.root.position.y, crew = [me, ...pals.map((p) => p.c)], wide = crew.length > 3 ? 2.6 : 0; // nhóm đông: lùi máy quay cho vừa cả hàng
    const spots: P[] = crew.map((_, i) => [X + (i % 2 ? 1 : -1) * (1.45 + Math.floor(i / 2) * 1.1), Z + 0.35 + Math.floor(i / 2) * 0.75]);
    crew.forEach((c, i) => { const [x, z] = spots[i]; c.root.position.set(x, floor(x, z), z); c.root.rotation.y = 0; });
    let boom = false, cue = false;
    roll(11, false, (s) => {
      frameAt(X - 2 + s * 0.24, Y + 0.72 + s * 0.03 + wide * 0.3, Z + 6.2 + wide + s * 0.12, X, Y + 1.55 + ease01(1, 3, s) * 0.75, Z);
      if (group && s > 2.5 && !cue) { cue = true; on({ caption: say(who, PARTY_GROUP[v % PARTY_GROUP.length]) }); }
      phu.root.rotation.y = -0.1;
      if (s > 1 && !boom) { boom = true; yaw = 0.05; sfx.fanfare(); toss(9); buzz([60, 50, 120]); }
      if (boom) crew.forEach((c, i) => { if (i % 2 && s > 3.4) return dance(c, s * 2.4 + i * 0.5); const h = Math.max(0, Math.sin(s * 5.4 + i * 1.3)); c.root.position.y = floor(c.root.position.x, c.root.position.z) + h * 0.42; c.arms.forEach((m, j) => (m.rotation.z = (j ? 1 : -1) * (2.3 + h * 0.4))); }); // nửa nhóm nhảy theo Phú, nửa nhảy tưng tưng
    }, () => { on({ step: "free", card: true }); pitch = 0.12; yaw = 0.05; near = true; });
  }

  // ---- chỗ tương tác: ghế, đèn trời, thú
  const gap2 = (x: number, z: number) => Math.hypot(pos.x - x, pos.z - z);
  type Spot = { label: string; go: () => void };
  // ngồi ghế đá hay xích đu: Phú bỏ chỗ đứng, đi tới ngồi cạnh rồi kể chuyện
  const side = (k: number): P => [BENCH[0] + Math.cos(SEAT) * k, BENCH[1] - Math.sin(SEAT) * k]; // hai chỗ trên ghế đá
  const seatAt = (i: number, v: T.Vector3) => alive.swing.seats[i].localToWorld(v.set(0, -1.83, 0)); // mặt ghế xích đu thứ i
  const visit = (to: P, then: () => void) => { phuGo = { to, then }; phuHome = false; phuSit = null; if (near) { near = false; if (line >= 0) hush(); } };
  const goHome = () => { if (phuHome && !phuGo) return; if (aside) hush(); visit(PHU, () => { phuHome = true; }); };
  const sit = (where: "bench" | "swing") => {
    seated = true; perch = where; goal = null; halt(); setAuto(false); own = false; pitch = -0.05; sfx.thunk();
    if (where === "bench") { const [x, z] = side(-0.42); pos.set(x, height(...BENCH) + 0.14, z); me.root.rotation.y = SEAT; yaw = SEAT + Math.PI; }
    else { me.root.rotation.y = alive.swing.root.rotation.y; yaw = me.root.rotation.y + Math.PI + 0.5; sfx.creak(); }
    if (line >= 0 && !aside) hush();
    visit(where === "bench" ? side(1.6) : [SWING[0] + 1.6, SWING[1] + 1.2], () => { phuSit = where; tale(any(where === "bench" ? BENCH_TALE : SWING_TALE)); });
  };
  const stand = () => {
    const was = perch;
    seated = false; perch = null; pitch = 0.2;
    if (was === "bench") { pos.x = BENCH[0] + Math.sin(SEAT) * 1.35; pos.z = BENCH[1] + Math.cos(SEAT) * 1.35; }
    if (was === "swing") { const a = alive.swing.root.rotation.y; pos.x = SWING[0] + Math.sin(a) * 1.7; pos.z = SWING[1] + Math.cos(a) * 1.7; }
    goHome();
  };
  // lên tàu: ngồi nóc toa, Phú nhảy lên ngồi cùng
  const board = () => { setAuto(false); own = false; seated = true; perch = "train"; riding = true; goal = null; halt(); view = 0; phuGo = null; phuHome = false; phuSit = "train"; sfx.toot(); sfx.thunk(); if (line >= 0) hush(); near = false; tale(group ? RIDE_GROUP : any(RIDE_TALE)); on({ ride: true, view }); };
  const alight = () => {
    const a = Math.atan2(pos.z, pos.x);
    for (const r of [RAIL.r - 2.3, RAIL.r - 3.4, RAIL.r - 4.6]) { pos.set(Math.cos(a) * r, 0, Math.sin(a) * r); if (!blocked(pos.x, pos.z)) break; }
    pos.y = floor(pos.x, pos.z); seated = false; perch = null; riding = false; alive.train.speed(1); bonkT = t - BONKED; // xuống rồi cho chạy ra khỏi ray đã
    if (aside) hush();
    phuSit = null; phuGo = null; phuHome = true; phu.root.position.set(PHU[0], height(...PHU), PHU[1]);
    on({ ride: false });
  };
  const toggleMap = () => { mapOn = !mapOn; halt(); goal = null; if (mapOn) { setAuto(false); dragged = -9; } on({ map: mapOn }); };
  const setAuto = (v: boolean) => { if (auto === v) return; auto = v; on({ auto: v }); if (v) { if (riding) alight(); else if (seated) stand(); } };
  const stroke = (p: Pet) => ({ label: `Vuốt ve ${p.name}`, go: () => { p.hop = t; sfx[p.cry](); sfx.ding(); toast(p.say); } });
  function spotNow(): Spot | null {
    if (riding) return { label: "Xuống tàu", go: alight };
    if (line >= 0 && !aside) return null;
    if (near) return { label: "Trò chuyện với Phú", go: chat };
    if (seated) return { label: "Đứng dậy", go: stand };
    // chỗ nào gần nhất thì hiện chỗ đó: mèo nằm sát ghế vẫn bấm được
    const all: [number, Spot][] = [];
    if (pos.y > DOCK.y - 0.2) all.push([gap2(...LANTERN) - 0.3, { label: "Thả đèn trời", go: () => { const l = alive.wish(t, who.friends.map((f) => f.name).join(" · ")); sfx.lift(); toast("🏮 Đèn mang tên bạn đang bay lên", () => l.position); look(); } }]);
    all.push([gap2(...BENCH), { label: "Ngồi ngắm trời cùng Phú", go: () => sit("bench") }], [gap2(...SWING) - 0.5, { label: "Ngồi xích đu cùng Phú", go: () => sit("swing") }]);
    const car = alive.train.cars.reduce((b, c) => Math.min(b, gap2(c.position.x, c.position.z)), 1e9);
    all.push([car - 1.4, { label: "Lên tàu đi một vòng", go: board }]);
    for (const q of alive.pets) if (q.root !== alive.fox.root || alive.fox.taken || !alive.fox.armed) all.push([gap2(q.root.position.x, q.root.position.z) - 0.1, stroke(q)]);
    const best = all.reduce((b, o) => (o[0] < b[0] ? o : b), [1.9, null as Spot | null] as [number, Spot | null]);
    return best[1];
  }
  let spot: Spot | null = null;
  const act = () => { if (!film && playing) { if (line >= 0 && !(aside && seated)) next(); else spot?.go(); } }; // đang ngồi nghe chuyện: E là đứng dậy, chuyện tự sang câu
  const look = () => { if (gazeAt) { gaze = t + 5.5; on({ toast: null }); if (t - wolfSeen < 12) quipAt = t + 1.8; } }; // ngắm sói thì Phú bình luận
  const setLuc = (l: Luc) => { luc = l; spell = 0; on({ luc: l }); };

  // ---- điều khiển
  const jump = () => { if (riding) return toot(); if (playing && !film && fall === 0 && !seated) { vy = 4.6; fall = 0.001; sfx.jump(); } };
  const toot = () => { if (t > tootAt) { tootAt = t + 1.3; sfx.toot(); } };
  const turnView = () => { view = (view + 1) % 3; on({ view }); };
  // tàu tông: hất văng nhẹ khỏi ray, xoay vòng trên không, sao quay quanh đầu rồi bật dậy cười (không thua)
  const bonk = () => {
    bonkT = t;
    const a = Math.atan2(pos.z, pos.x), out = Math.hypot(pos.x, pos.z) > RAIL.r + 0.4 ? 1 : -1; // hất về phía đang đứng, theo chiều tàu chạy
    bonkV.set(Math.cos(a) * out * 4.6 - Math.sin(a) * 3, 0, Math.sin(a) * out * 4.6 + Math.cos(a) * 3);
    vy = 6; fall = 0.001;
    sfx.whistle(); sfx.slap(); sfx.boing(); buzz([30, 40, 80]);
    burst(probe.set(pos.x, pos.y + 1.2, pos.z), 22, "#fff2b0", 1.2);
    toast(BONK[Math.floor(Math.random() * BONK.length)], undefined, 3.5);
    if (pals.length) { chatEnd = t + 3; on({ chat: Object.fromEntries(pals.map((_, i) => [i, any(["Trời ơi! 😆", "Có sao không?", "Bay đẹp đó!", "Ha ha ha"])])) }); }
  };
  // lướt: phóng một đoạn ngắn theo hướng đang đi; lướt trúng con cáo đang chạy là vồ được mũ
  const dash = () => {
    if (!playing || film || seated || t - dashT < DASH.wait) return;
    dashT = t; dashA = heading;
    sfx.dash(); buzz(12); burst(probe.set(pos.x, pos.y + 0.15, pos.z), 8, "#efe2c4", 0.55);
    on({ dash: ++dashN });
  };
  addEventListener("keydown", (e) => {
    if (!playing || e.ctrlKey || e.metaKey || e.altKey || document.querySelector("dialog[open]")) return;
    if (e.code === "KeyM" && !e.repeat && !film) return toggleMap();
    if (mapOn) { if (e.code === "Escape") toggleMap(); return; } // đang xem bản đồ: phím đi không có tác dụng
    if (film) { if (film.skip && (e.code === "Space" || e.code === "Escape" || e.code === "Enter") && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); cut(); } return; }
    if (KEYS[e.code] || e.code.startsWith("Shift")) { held.add(e.code); if (KEYS[e.code]) { e.preventDefault(); if (riding) return; goal = null; setAuto(false); if (seated) stand(); } }
    else if (e.code === "Space" && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); if (!e.repeat) jump(); }
    else if (e.code === "KeyE" && !e.repeat) act();
    else if (e.code === "KeyF" && !e.repeat) look();
    else if (e.code === "KeyQ" && !e.repeat) dash();
    else if (e.code === "KeyV" && !e.repeat && riding) turnView();
  }, sig);
  addEventListener("keyup", (e) => held.delete(e.code), sig);
  addEventListener("blur", halt, sig);
  // một ngón hay chuột: chạm để đi, kéo để xoay; hai ngón hay con lăn: phóng to nhỏ
  const fingers = new Map<number, { x: number; y: number }>();
  let moved = 0;
  const span = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  canvas.addEventListener("pointerdown", (e) => { if (!playing || film) return; canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = fingers.size > 1 ? 99 : 0; }, sig);
  canvas.addEventListener("pointermove", (e) => {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    const dx = e.clientX - f.x, dy = e.clientY - f.y, before = fingers.size === 2 ? span() : 0;
    f.x = e.clientX; f.y = e.clientY;
    if (before) { if (mapOn) mapDist = T.MathUtils.clamp((mapDist * before) / Math.max(span(), 1), 45, 200); else zoom = T.MathUtils.clamp((zoom * before) / Math.max(span(), 1), 3.5, 14); return; }
    moved += Math.hypot(dx, dy);
    if (moved < 7) return;
    if (mapOn) { mapYaw -= dx * 0.005; mapPitch = T.MathUtils.clamp(mapPitch + dy * 0.003, 0.02, 1.35); dragged = t; return; }
    yaw -= dx * 0.005; pitch = T.MathUtils.clamp(pitch + dy * 0.004, -0.75, 1.1); dragged = t; own = true; gaze = -9;
  }, sig);
  const ray = new T.Raycaster();
  canvas.addEventListener("pointerup", (e) => {
    if (!fingers.delete(e.pointerId) || moved >= 7 || film || riding || mapOn) return;
    const b = canvas.getBoundingClientRect(), hit = new T.Vector3();
    ray.setFromCamera(new T.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), cam);
    if (ray.ray.distanceToPoint(phu.root.position.clone().setY(phu.root.position.y + 0.8)) < 0.7) { if (near) act(); else goal = phu.root.position.clone(); }
    else if (e.pointerType !== "touch" && ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -floor(pos.x, pos.z)), hit) && hit.distanceTo(pos) < 60) goal = hit;
    if (goal) { setAuto(false); if (seated) stand(); ring.position.set(goal.x, floor(goal.x, goal.z) + 0.06, goal.z); stuck = 0; }
  }, sig);
  canvas.addEventListener("pointercancel", (e) => fingers.delete(e.pointerId), sig);
  canvas.addEventListener("wheel", (e) => { e.preventDefault(); if (mapOn) { mapDist = T.MathUtils.clamp(mapDist * Math.exp(e.deltaY * 0.001), 45, 200); return; } zoom = T.MathUtils.clamp(zoom * Math.exp(e.deltaY * 0.001), 3.5, 14); }, { ...sig, passive: false });

  const fit = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    fresh = 3; gl.setPixelRatio(sharp); gl.setSize(w, h, false); post.setPixelRatio(sharp); post.setSize(w, h);
    bloom.setSize((w * sharp) / 2, (h * sharp) / 2); // quầng sáng vốn mờ, tính ở nửa độ nét là đủ
    cam.aspect = w / h; cam.fov = w < h ? 58 : 44; cam.updateProjectionMatrix();
  };
  const seen = new ResizeObserver(fit);
  seen.observe(canvas);
  fit();

  // máy quay không chui vào tán cây, nhà, cối xay: dò từ người ra, chạm thì dừng
  const focus = new T.Vector3(pos.x, pos.y + 1, pos.z), ahead = new T.Vector3(), dir = new T.Vector3(), probe = new T.Vector3(), aim = new T.Vector3(), aimNow = new T.Vector3();
  const hidden = (p: T.Vector3) => p.y < floor(p.x, p.z) + 0.3 || (p.y < 5.6 && inHouse(p.x, p.z, 0.8)) || (p.y < 9 && Math.hypot(p.x - TOWER.x, p.z - TOWER.z) < TOWER.r + 0.4)
    || (p.y < 2.8 && Math.hypot(p.x - SIGN[0], p.z - SIGN[1]) < 1.5) || (p.y < height(p.x, p.z) + 9 && Math.hypot(p.x, p.z) > RAIL.r + 3) || (p.y < height(p.x, p.z) + 2.4 && LAMPS.some(([x, z]) => Math.hypot(p.x - x, p.z - z) < 0.9)) || TREES.some(([x, z, s]) => Math.hypot(p.x - x, (p.y - height(x, z) - 3.2 * s) * 1.1, p.z - z) < 2.6 * s);
  const tag = (el: HTMLElement, c: Chibi, up: number) => {
    probe.copy(c.root.position).setY(c.root.position.y + up).project(cam);
    const w = canvas.clientWidth, side = el === tags.bubble ? Math.min(180, w / 2) : 0; // bong bóng thoại luôn nằm trọn trong màn hình
    el.style.transform = `translate(${T.MathUtils.clamp(((probe.x + 1) / 2) * w, side || -99, w - (side || -99))}px, ${Math.max(((1 - probe.y) / 2) * canvas.clientHeight, side ? 150 : -99)}px)`;
    el.style.visibility = probe.z < 1 && !film ? "visible" : "hidden";
  };
  // p: 0 đứng, 1 đi, tới 1,75 là chạy
  const gait = (c: Chibi, p: number, phase: number, seed = 0) => {
    const w = Math.min(1, p), run = Math.max(0, p - 1), idle = 1 - w;
    c.legs.forEach((l, i) => { l.rotation.x = Math.sin(phase + i * Math.PI) * (0.85 + 0.3 * run) * w; l.rotation.z = 0; });
    c.arms.forEach((a, i) => a.rotation.set(Math.sin(phase + (1 - i) * Math.PI) * (0.75 + 0.45 * run) * w, 0, (i ? 1 : -1) * (0.28 + 0.12 * w + 0.12 * run + idle * Math.sin(t * 1.3 + i + seed) * 0.05)));
    c.body.position.set(0, Math.abs(Math.sin(phase)) * (0.06 + 0.06 * run) * w, 0); // nảy tưng tưng theo bước
    c.body.rotation.set(0.08 * w + 0.16 * run, 0, Math.sin(phase) * 0.05 * w + idle * Math.sin(t * 1.1 + seed) * 0.025);
    c.body.scale.y = 1 + Math.sin(t * 2.2 + phase) * 0.014 * idle; // thở
    c.head.rotation.set(0, idle * Math.sin(t * 0.37 + seed * 2) * 0.2, Math.sin(phase) * -0.05 * w + idle * Math.sin(t * 0.9 + seed * 2) * 0.06); // đứng yên thì nghiêng đầu ngó quanh
    c.mouth.scale.set(1, 1, 1);
    const b = (t + seed * 1.7) % 3.9; // chớp mắt
    c.eyes.forEach((e) => (e.scale.y = b < 0.14 ? Math.max(0.08, Math.abs(b / 0.07 - 1)) : 1));
  };
  const talkMouth = (c: Chibi, on: boolean) => c.mouth.scale.set(1, on ? 1 + Math.abs(Math.sin(t * 13)) * 1.5 : 1, 1);

  // mỗi cánh hoa có đường bay riêng; lúc tung mũ thì bung ra từ chỗ Phú
  const rnd = rng(77), fly = Array.from({ length: 150 }, () => [rnd(), rnd(), rnd(), rnd()]), dummy = new T.Object3D();
  function drift() {
    const boom = t - cheer, c = film ? eye : pos, g = clock.uG.value;
    fly.forEach(([a, b, k, d], i) => {
      if (i < 60) dummy.position.set(c.x + wrap(a * 30 + t * (0.5 + k * 0.5) + g * 3 * k - c.x, 30), c.y + wrap(b * 6 - t * (0.22 + d * 0.25), 6) + 2.5 - +!!film, c.z + wrap(k * 30 - c.z + Math.sin(t * 0.8 + a * 9) * 0.6, 30));
      else if (boom < 5) { const v = boom * Math.exp(-boom * 0.35) * 2.2, w = a * 6.283; dummy.position.set(PHU[0] + Math.cos(w) * v * k * 1.3, phu.root.position.y + 1.6 + (1.5 + b * 4.2) * boom * Math.exp(-boom * 0.9) * 1.6 - boom * boom * 0.13, PHU[1] + Math.sin(w) * v * k * 1.3); }
      else dummy.position.set(0, -30, 0);
      dummy.rotation.set(t * (1 + a) + b * 6, t * (0.7 + b) + a * 6, 0);
      dummy.scale.setScalar(i < 60 ? 1 : 1.5);
      dummy.updateMatrix();
      bits.setMatrixAt(i, dummy.matrix);
    });
    bits.instanceMatrix.needsUpdate = true;
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const real = T.MathUtils.clamp((now - last) / 1000, 0, 0.5), dt = Math.min(real, 0.05);
    last = now;
    const tune = tod > 1.5 ? (["lofiNight", 72] as const) : (["lofi", 72] as const), rhythm = ((t - began) * tune[1] * 2) / 60; // nhảy theo nhịp nhạc, gấp đôi cho rộn ràng
    if (playing) music(tune[0], tune[1], t - began, t - began + real, 0.12);
    t += real;
    // thiệp đang che: có nền rồi thì đứng hình ngay, nhường máy cho thiệp và video; cũng không tính vào chuyện hạ độ nét
    if (document.querySelector("dialog[open]")) { beat = 0.016; slow = 0; if (fresh <= 0) return; }
    fresh--;
    // máy yếu: khung hình trung bình cứ dưới 51 fps thì giảm dần độ nét; tính theo giây chứ không theo khung, máy càng giật càng phải hạ nhanh
    beat += (Math.min(real, 0.05) - beat) * 0.03;
    slow = beat > 0.0195 ? slow + dt : 0;
    if (slow > 1.2 && sharp > 0.6) { slow = 0; sharp = Math.max(0.55, sharp * (beat > 0.03 ? 0.7 : 0.88)); beat = 0.016; fit(); }
    const ease = (k: number) => 1 - Math.exp(-k * dt);

    // giờ trong ngày trôi từ từ; kỷ niệm "tấm bằng" mượn trời đêm một lúc
    const want = t < spell ? 2 : film && chapter === "free" ? 1.5 : LUC[luc]; // lúc tung mũ trời sẫm hơn chiều một chút cho rõ pháo hoa
    if (tod !== want) { tod += Math.sign(want - tod) * Math.min(Math.abs(want - tod), dt * (t < spell || spell || film ? 0.6 : 0.3)); setTime(tod); }
    const night = mood.night.value;
    sun.color.copy(mood.sun.value); sun.intensity = mood.power.sun; sun.position.copy(mood.sunAt).multiplyScalar(65);
    air.color.copy(mood.air.value); air.groundColor.copy(mood.soil.value); air.intensity = mood.power.air;
    fog.color.copy(mood.fog.value); dim.leaf.color.copy(mood.leaf.value);
    dim.glass.forEach((g) => (g.emissiveIntensity = Math.max(night, mood.dusk.value * 0.6) * 1.25));
    bloom.strength = 0.1 + 0.36 * night + 0.16 * mood.dusk.value;
    fog.near = 34 + Math.max(0, cam.position.length() - 26) + mapK * 70; fog.far = fog.near + 156 + mapK * 160; // xem bản đồ: sương lùi xa cho rõ núi và đáy đảo

    // đi: phím theo hướng máy quay, hoặc tới chỗ vừa chạm
    let mx = 0, mz = 0;
    for (const k of held) if (KEYS[k]) { mx += KEYS[k][0]; mz += KEYS[k][1]; }
    mx += joy.x; mz += joy.y;
    let vx = mx * Math.cos(yaw) - mz * Math.sin(yaw), vz = -mx * Math.sin(yaw) - mz * Math.cos(yaw);
    const bonked = t - bonkT; // bị tàu hất thì chưa tự đi được
    if (bonked < BONKED) { held.clear(); goal = null; vx = vz = 0; }
    if (auto && playing && !film && bonked > BONKED) { // Auto: tự đi gặp Phú, đuổi vồ cáo, mang mũ về
      const f = alive.fox.root.position, p = plan(chapter, [pos.x, pos.z], [phu.root.position.x, phu.root.position.z], got.has("mu") ? null : [f.x, f.z], alive.fox.running(), line >= 0 && !aside, alive.fox.runs());
      if (p.talk) { if (t > nextLine - 1) next(); }
      else if (p.to) { (goal ??= new T.Vector3()).set(p.to[0], 0, p.to[1]); ring.position.set(goal.x, floor(goal.x, goal.z) + 0.06, goal.z); }
      else if (chapter === "free") setAuto(false);
      if (p.dash) { heading = Math.atan2(f.x - pos.x, f.z - pos.z); dash(); }
    }
    if (goal) { vx = goal.x - pos.x; vz = goal.z - pos.z; if (arrived([pos.x, pos.z], [goal.x, goal.z], [phu.root.position.x, phu.root.position.z]) || stuck > 0.35) { goal = null; vx = vz = 0; } }
    if (riding || mapOn) { vx = vz = 0; goal = null; }
    const len = Math.hypot(vx, vz), run = held.has("ShiftLeft") || held.has("ShiftRight") || Math.hypot(joy.x, joy.y) > 0.85 || (goal && (len > 7 || auto));
    pace += ((len > 0.01 ? (run ? 5.4 : 3.1) : 0) - pace) * ease(12);
    if (len > 0.01) {
      still = 0; own = false; gaze = -9;
      const face = (heading = Math.atan2(vx, vz)), [x, z] = walk(pos.x, pos.z, (vx / len) * pace * dt, (vz / len) * pace * dt);
      const went = Math.hypot(x - pos.x, z - pos.z);
      stuck = went < pace * dt * 0.3 ? stuck + dt : 0;
      moveNow += (went / Math.max(dt, 1e-4) - moveNow) * ease(14); // bước chân theo quãng đi thật: vướng thì không chạy tại chỗ
      pos.x = x; pos.z = z;
      me.root.rotation.y += turn(face - me.root.rotation.y) * ease(11);
      if (t - dragged > 1 && !fingers.size) { yaw += Math.sin(face - yaw - Math.PI) * dt * 0.9; pitch += (Math.max(pitch, 0.12) - pitch) * ease(1); } // máy quay lười biếng xoay theo
    }
    const dashing = t - dashT < DASH.len;
    if (dashing) { const [x, z] = walk(pos.x, pos.z, Math.sin(dashA) * DASH.speed * dt, Math.cos(dashA) * DASH.speed * dt); pos.x = x; pos.z = z; me.root.rotation.y += turn(dashA - me.root.rotation.y) * ease(20); goal = null; }
    if (len < 0.01) moveNow += (0 - moveNow) * ease(14);
    if (len < 0.01 && !dashing) heading = me.root.rotation.y;
    if (near && line >= 0 && !seated && len < 0.01) me.root.rotation.y += turn(Math.atan2(phu.root.position.x - pos.x, phu.root.position.z - pos.z) - me.root.rotation.y) * ease(6); // nói chuyện thì nhìn nhau
    const base = floor(pos.x, pos.z);
    // xích đu đung đưa khi có người ngồi, kẽo kẹt mỗi lần đổi chiều
    swingA += ((perch === "swing" || phuSit === "swing" ? 0.42 : 0.04) - swingA) * ease(0.8);
    alive.swing.seats.forEach((s, i) => (s.rotation.x = swingA * Math.sin(t * 2.1 - i * 0.5)));
    if (swingA > 0.15 && Math.sign(Math.cos(t * 2.1)) !== creakSide) { creakSide = Math.sign(Math.cos(t * 2.1)); sfx.creak(); }
    const car = alive.train.cars[1], ca = Math.atan2(car.position.z, car.position.x), fwd = ahead.set(-Math.sin(ca), 0, Math.cos(ca)); // toa khách và hướng tàu chạy
    if (perch === "train") { pos.copy(car.position).addScaledVector(fwd, -0.9); pos.y += alive.train.roof - 0.32; me.root.rotation.y = Math.atan2(fwd.x, fwd.z); }
    if (riding) { alive.train.speed(held.has("ShiftLeft") || held.has("ShiftRight") || t < boostTill ? 2.3 : 1); if ((clackAt -= dt * (t < boostTill || held.has("ShiftLeft") ? 2.3 : 1)) < 0) { clackAt = 0.5; sfx.clack(); } }
    if (perch === "bench") pos.y = height(...BENCH) + 0.14;
    if (perch === "swing") { seatAt(0, pos).y -= 0.33; me.root.rotation.x = alive.swing.seats[0].rotation.x; } else me.root.rotation.x = 0;
    if (seated) { /* chỗ ngồi đã đặt vị trí ở trên */ } else if (fall) { fall += dt; vy -= 13 * dt; pos.y += vy * dt; if (pos.y <= base && vy < 0) { if (fall > 0.3) { landT = t; sfx.land(); burst(probe.set(pos.x, base + 0.1, pos.z), 6, "#efe2c4", 0.45); } pos.y = base; fall = vy = 0; } } else pos.y += (base - pos.y) * ease(16);
    const was = Math.sin(step);
    step += moveNow * dt * 3.1;
    if (playing && !fall && moveNow > 1 && Math.sign(was) !== Math.sign(Math.sin(step))) sfx.tread();
    if (playing && !film && !seated && bonked > BONKED + 1.5 && underTrain(pos.x, pos.z, alive.train.at(), alive.train.nose, alive.train.tail)) bonk();
    if (bonked < BONKED) { const [x, z] = walk(pos.x, pos.z, bonkV.x * dt, bonkV.z * dt); pos.x = x; pos.z = z; bonkV.multiplyScalar(1 - Math.min(1, dt * 1.6)); }
    gait(me, seated ? 0 : moveNow / 3.1, step);
    talkMouth(me, line >= 0 && talkNow[line]?.[0] === "me");
    if (fall) { me.arms.forEach((a, i) => (a.rotation.z = (i ? 1 : -1) * 2.3)); me.legs.forEach((l, i) => (l.rotation.x = i ? 0.7 : -0.5)); } // nhảy: giơ hai tay, co chân
    if (bonked < BONKED) { me.root.rotation.y += dt * 15; me.body.rotation.z = Math.sin(bonked * 9) * 0.6; me.eyes.forEach((e) => (e.scale.y = 0.2)); } // xoay vòng trên không, nhắm tịt mắt
    else if (bonked < BONKED + 1.6) { const k = bonked - BONKED; me.arms.forEach((a, i) => (a.rotation.z = (i ? 1 : -1) * (2.4 + Math.sin(k * 14) * 0.25))); me.eyes.forEach((e) => (e.scale.y = 0.35)); me.mouth.scale.set(1.2, 1.8, 1); } // bật dậy cười hì hì
    dizzy.visible = bonked > 0.3 && bonked < BONKED + 1.4;
    if (dizzy.visible) { dizzy.position.set(pos.x, pos.y + 2 * who.friends[0].look.size, pos.z); dizzy.rotation.y += dt * 7; }
    { // nảy: lúc bay vươn dài, lúc chạm đất bẹt ra rồi bật lại
      const k = t - landT, sq = k < 0.5 ? Math.exp(-k * 10) * 0.24 * Math.cos(k * 14) : 0, st = fall ? 0.07 : dashing ? 0.1 : 0;
      me.body.scale.set(1 + sq * 0.55 - st * 0.5, me.body.scale.y * (1 - sq + st), 1 + sq * 0.55 - st * 0.5);
      if (dashing) me.body.rotation.x = 0.4;
    }
    blob.visible = !seated;
    blob.position.set(pos.x, base + 0.04, pos.z);
    blob.scale.setScalar(who.friends[0].look.size * (1 - Math.min(pos.y - base, 2) * 0.2));
    (blob.material as T.ShaderMaterial).uniforms.k.value = 0.42 * (1 - Math.min(pos.y - base, 2) * 0.3);
    if (seated) { me.legs.forEach((l, i) => (l.rotation.x = -1.35 + Math.sin(t * 1.6 + i * 2) * 0.12)); me.head.rotation.x = -0.14; } else me.head.rotation.x = 0;
    ring.visible = !!goal;
    ring.scale.setScalar(1 + Math.sin(t * 6) * 0.12);

    // bạn đồng hành: lững thững theo sau, lạc xa quá thì đi tắt tới
    pals.forEach((p, i) => {
      const q = p.c.root.position, [side, back] = SLOTS[i], a = me.root.rotation.y, gather = near && line >= 0 && !aside; // đang nói chuyện với Phú: cả nhóm đứng vây quanh Phú, mặt hướng về người chơi
      const b = Math.atan2(phu.root.position.x - pos.x, phu.root.position.z - pos.z) + (i % 2 ? 1 : -1) * (0.85 + Math.floor(i / 2) * 0.5);
      const tx = gather ? phu.root.position.x + Math.sin(b) * (1.9 + (i >> 1) * 0.35) : pos.x - Math.sin(a) * back + Math.cos(a) * side, tz = gather ? phu.root.position.z + Math.cos(b) * (1.9 + (i >> 1) * 0.35) : pos.z - Math.cos(a) * back - Math.sin(a) * side;
      const dx = tx - q.x, dz = tz - q.z, d = Math.hypot(dx, dz), go = d > (p.pace > 0.4 ? 0.5 : 1.5) && !film ? Math.min(5.8, 1.6 + d * 1.3) : 0;
      p.pace += (go - p.pace) * ease(8);
      if (go) {
        const [x, z] = walk(q.x, q.z, (dx / d) * p.pace * dt, (dz / d) * p.pace * dt);
        p.lost = Math.hypot(x - q.x, z - q.z) < p.pace * dt * 0.3 ? p.lost + dt : 0;
        q.x = x; q.z = z;
        p.c.root.rotation.y += turn(Math.atan2(dx, dz) - p.c.root.rotation.y) * ease(9);
        if ((d > 11 || p.lost > 2.5) && !blocked(tx, tz)) { q.x = tx; q.z = tz; p.lost = 0; }
      } else if (gather) p.c.root.rotation.y += turn(Math.atan2(pos.x - q.x, pos.z - q.z) - p.c.root.rotation.y) * ease(5);
      if (!film) q.y += (floor(q.x, q.z) - q.y) * ease(16);
      p.step += p.pace * dt * 3.1;
      gait(p.c, p.pace / 3.1, p.step, i + 2);
      talkMouth(p.c, line >= 0 && talkNow[line]?.[0] === `p${i + 1}`);
      if (chapter === "free" && !film && p.pace < 0.4 && Math.hypot(q.x - PHU[0], q.z - PHU[1]) < 7) { // đứng xem Phú nhảy: lắc lư cổ vũ theo nhịp
        const k = Math.sin(rhythm * Math.PI + i);
        p.c.body.rotation.z = k * 0.13; p.c.body.position.y = Math.abs(k) * 0.05;
        p.c.arms.forEach((a, j) => (a.rotation.z = (j ? 1 : -1) * (2.3 + Math.sin(rhythm * Math.PI * 2 + j) * 0.3)));
        p.c.mouth.scale.set(1.15, 1.6, 1);
      }
    });
    if (pals.length && playing && !film) {
      if (t > chatEnd && chatEnd) { chatEnd = 0; on({ chat: {} }); }
      if (t > chatAt) { chatAt = t + 11 + Math.random() * 9; chatEnd = t + 4; on({ chat: { [Math.floor(Math.random() * pals.length)]: say(who, any(group && Math.random() < 0.6 ? CHATTER_GROUP : CHATTER)) } }); }
    }

    // Phú: đứng vẫy khách, quay mặt theo khi lại gần, tung mũ thì nhảy lên
    const dx = pos.x - phu.root.position.x, dz = pos.z - phu.root.position.z, gap = Math.hypot(dx, dz), hop = t - cheer;
    if (playing && !film && phuHome && !aside && near !== gap < (near ? TALK + 0.8 : TALK)) { near = !near; if (near) { goal = null; stuck = 0; chat(); } else if (line >= 0) hush(); } // tới nơi là dừng hẳn rồi mới nói
    if (!film && phuHome) phu.root.rotation.y += turn((gap < 9 ? Math.atan2(dx, dz) : 0.1) - phu.root.rotation.y) * ease(4);
    gait(phu, phuGo ? 1.6 : 0, phuStep, 1);
    if (phuGo) { // Phú đi bộ tới chỗ hẹn (đường thẳng, quãng ngắn không vướng gì)
      const q = phu.root.position, ex = phuGo.to[0] - q.x, ez = phuGo.to[1] - q.z, d = Math.hypot(ex, ez), v = Math.min(d, (d > 5 ? 4.8 : 2.8) * dt); // xa thì chạy lúp xúp cho khách khỏi chờ
      q.x += (ex / Math.max(d, 1e-4)) * v; q.z += (ez / Math.max(d, 1e-4)) * v; q.y = floor(q.x, q.z); phuStep += v * 3.1;
      phu.root.rotation.y += turn(Math.atan2(ex, ez) - phu.root.rotation.y) * ease(8);
      if (d < 0.05) { const go = phuGo; phuGo = null; go.then(); }
    }
    if (phuSit === "bench") { const [x, z] = side(0.42); phu.root.position.set(x, height(...BENCH) + 0.14, z); phu.root.rotation.y = SEAT; }
    if (phuSit === "swing") { seatAt(1, phu.root.position).y -= 0.33; phu.root.rotation.set(alive.swing.seats[1].rotation.x, alive.swing.root.rotation.y, 0); } else phu.root.rotation.x = 0;
    if (phuSit === "train") { phu.root.position.copy(car.position).addScaledVector(fwd, 0.9); phu.root.position.y += alive.train.roof - 0.32; phu.root.rotation.y = Math.atan2(fwd.x, fwd.z); }
    if (phuSit) { phu.legs.forEach((l, i) => (l.rotation.x = -1.35 + Math.sin(t * 1.7 + i * 2) * 0.14)); phu.head.rotation.y = turn(Math.atan2(dx, dz) - phu.root.rotation.y) * 0.5; } // ngồi đung đưa chân, ngoái nhìn khách
    talkMouth(phu, line >= 0 && talkNow[line]?.[0] === "phu");
    const wave = !phuHome ? 0 : gap < 9 ? 1 : 0.5 + 0.5 * Math.sign(Math.sin(t * 0.7));
    phu.arms[1].rotation.z += (2.35 + Math.sin(t * 8) * 0.28 - 0.28) * (near && hop > 3 ? 0 : wave);
    phu.head.rotation.z = Math.sin(t * 1.3) * 0.05;
    phu.cap!.position.y = 0.7;
    phu.cap!.rotation.y = 0;
    if (wearing > 0) { // mặc lại từng món, món nào nảy món đó
      const s = t - wearing;
      const o = phu.cap!, k = s - 0.5;
      if (k > 0 && !o.visible) { o.visible = true; sfx.ding(); }
      o.scale.setScalar(k < 0 ? 0.01 : 1 + Math.exp(-k * 5) * Math.sin(k * 16) * 0.5);
      if (s > 2.5) { wearing = -1; o.scale.setScalar(1); }
    }
    if (hop < 2.4) {
      phu.body.position.y = Math.abs(Math.sin(hop * 5.2)) * 0.28 * (1 - hop / 2.4);
      phu.arms.forEach((a, i) => (a.rotation.z = (i ? 1 : -1) * 2.6));
      const u = Math.min(1, hop / 1.7);
      phu.cap!.position.y += 4 * u * (1 - u) * 2.1;
      phu.cap!.rotation.y = u * 12.566;
    }
    phu.scarf!.rotation.x = -clock.uG.value * (0.45 + 0.2 * Math.sin(t * 11)); // khăn bay theo gió
    if (chapter === "free" && phuHome && !phuGo && line < 0 && hop >= 2.4 && wearing < 0) dance(phu, rhythm); // xong việc: Phú quẩy dancesport

    // đi tìm đồ
    if (chapter === "hunt" && !film) {
      if (!got.has("mu")) {
        const f = alive.fox.root.position, fox = alive.fox;
        drops.mu.g.position.copy(f);
        if (fox.runs() !== foxRuns) { foxRuns = fox.runs(); on({ fox: foxRuns }); if (foxRuns === 1) toast(`🦊 Cáo chạy rồi! ${few ? "Bấm 💨" : "Bấm Q"} để lướt tới vồ`, undefined, 5); }
        if (!film && fox.running() && t - dashT < DASH.len + 0.15 && gap2(f.x, f.z) < 2.4) { fox.pounce(); toast("Vồ trúng rồi! 🦊", undefined, 6); buzz(40); found("mu", true); }
        else if (fox.calm() && gap2(f.x, f.z) < 1.9 && !film) found("mu");
      }
    }
    if (memoryEnd && t > memoryEnd) { memoryEnd = 0; on({ memory: null }); }
    if (rainEnd && t > rainEnd) { rainEnd = 0; bowEnd = t + 45; alive.rain(false); sfx.rainOff(); heaven.rainbow(1); }
    if (bowEnd && t > bowEnd) { bowEnd = 0; heaven.rainbow(0); }
    if (toastEnd && t > toastEnd) { toastEnd = 0; on({ toast: null }); if (t > gaze) gazeAt = null; }
    // gió chill thỉnh thoảng thổi qua: cỏ cây rạp, dải gió bay ngang, hoa lá bay theo
    if (playing && !film && t > gustAt) { gustAt = t + 38 + Math.random() * 22; gustT = t; sfx.gust(); if (!toastEnd) toast(SKY.gust, undefined, 4); }
    if (!film) { const k = t - gustT; clock.uG.value = k < 5.5 ? ease01(0, 1.1, k) * (1 - ease01(3.6, 5.5, k)) * 0.8 : 0; }
    wind.visible = clock.uG.value > 0.01; wind.position.set(film ? see.x : pos.x, film ? see.y - 1.5 : pos.y, film ? see.z : pos.z);
    if (aside && line >= 0 && !film && t > nextLine) next(); // chuyện bên lề tự sang câu
    if (quipAt && t > quipAt) { quipAt = 0; toast(`Phú: “${say(who, group && Math.random() < 0.4 ? WOLF_GROUP : any(WOLF_QUIP))}”`, undefined, 8, "phu"); }
    if (playing && t > quackAt && moving.ducks.some((d) => gap2(d.position.x, d.position.z) < 3.4)) { quackAt = t + 6 + Math.random() * 6; sfx.quack(); }
    { // bảng tên con thú gần nhất
      const p = alive.pets.reduce<[number, Pet | null]>((b, q) => { const d = gap2(q.root.position.x, q.root.position.z); return d < b[0] ? [d, q] : b; }, [4.5, null])[1];
      tags.pet.hidden = !p || !playing || !!film;
      if (p && !tags.pet.hidden) {
        if (tags.pet.textContent !== p.name) tags.pet.textContent = p.name;
        probe.copy(p.root.position).setY(p.root.position.y + p.tall).project(cam);
        tags.pet.style.transform = `translate(${((probe.x + 1) / 2) * canvas.clientWidth}px, ${((1 - probe.y) / 2) * canvas.clientHeight}px)`;
        tags.pet.style.visibility = probe.z < 1 ? "visible" : "hidden";
      }
    }
    // ánh sao: xoay, nhấp nhô; đi ngang qua là nhặt
    STARS.forEach((_, i) => {
      if (taken.has(i)) dummy.scale.setScalar(0);
      else { starAt(i, dummy.position); dummy.rotation.set(0, t * 2.2 + i, 0); dummy.scale.setScalar(1 + Math.sin(t * 4 + i) * 0.06); if (playing && !film && gap2(dummy.position.x, dummy.position.z) < 0.95 && Math.abs(pos.y + 0.6 - dummy.position.y) < 1.1) collect(i); }
      dummy.updateMatrix(); stars.setMatrixAt(i, dummy.matrix);
    });
    stars.instanceMatrix.needsUpdate = true;
    fx.forEach((s, i) => {
      const k = t - s.t0;
      if (k > 0.9) dummy.scale.setScalar(0);
      else { dummy.position.copy(s.from).addScaledVector(s.v, k); dummy.position.y -= 4.5 * k * k; dummy.rotation.set(k * 9, k * 7, 0); dummy.scale.setScalar(1.2 * (1 - k / 0.9)); }
      dummy.updateMatrix(); sparks.setMatrixAt(i, dummy.matrix);
    });
    sparks.instanceMatrix.needsUpdate = true;
    if (playing && !film) { spot = spotNow(); const p = spot?.label ?? ""; if (p !== prompt) on({ prompt: (prompt = p) }); }

    // cảnh vật
    const w = calm ? 0 : t;
    clock.uT.value = w;
    clock.uP.value.copy(pos);
    heaven.update(w, dt);
    alive.update(t, dt, pos, yaw, playing && !film);
    moving.spin.forEach((o) => (o.rotation.z = -w * 0.45));
    moving.ducks.forEach((o, i) => { const a = w * 0.13 - i * 0.2, r = 5.4 - 0.15 * i; o.position.set(POND.x + Math.cos(a) * r, WATER + Math.sin(t * 2 + i) * 0.015, POND.z + 0.9 + Math.sin(a) * r * 0.85); o.rotation.y = -a; });
    moving.balloons.forEach((o, i) => (o.rotation.x = (i % 2 ? 0.16 : -0.14) + Math.sin(w * 1.1 + i) * 0.05));
    moving.kites.forEach((o, i) => { o.position.set(o.userData.x + Math.sin(w * 0.35 + i * 2) * 1.6, o.userData.y + Math.sin(w * 0.6 + i) * 0.8, o.position.z); o.rotation.z = Math.sin(w * 0.5 + i * 1.7) * 0.22 + 0.15; });
    if (!calm || hop < 5) drift();

    // máy quay
    if (film) {
      const s = t - film.t0;
      film.shot(Math.min(s, film.dur), dt);
      cam.position.copy(eye); cam.lookAt(see);
      if (s >= film.dur) { aimNow.copy(see); cut(); }
    } else {
      if (!playing && !calm) yaw = 0.06 + Math.sin(t * 0.12) * 0.16;
      if (riding && !own) { // trên tàu: 0 bám sau lưng, 1 ngang hông, 2 trên cao nhìn cả vòng ray
        const want = view === 1 ? Math.atan2(-Math.cos(ca), -Math.sin(ca)) : Math.atan2(-fwd.x, -fwd.z); // 1: từ phía trong đảo nhìn ra đoàn tàu và biển mây
        yaw += turn(want - yaw) * ease(2.2); pitch += ([0.3, 0.16, 0.8][view] - pitch) * ease(2);
      }
      const chatting = near && line >= 0 && !own && (still += dt) > 0.4; // đứng lại nói chuyện: máy quay lách sang bên để thấy mặt Phú
      if (chatting) {
        const a = Math.atan2(dx, dz), far = (k: number) => Math.hypot(PHU[0] + dx / 2 + Math.sin(a + k) * 4 - SIGN[0], PHU[1] + dz / 2 + Math.cos(a + k) * 4 - SIGN[1]); // đứng phía nào không bị tấm biển che
        yaw += turn(a + (far(0.95) > 3 ? 0.95 : -0.95) - yaw) * ease(2.2); pitch += (0.16 - pitch) * ease(2.2);
      }
      probe.set(pos.x, (seated ? pos.y : base) + (playing ? 1.15 : 1.7), pos.z);
      if (chatting) probe.lerp(phu.root.position, 0.5).setY(base + 1.15);
      focus.lerp(probe, ease(chatting ? 3 : 8));
      const low = Math.max(pitch, 0.07); // nhìn lên trời: máy quay nằm sát đất, chỉ ngửa ống kính
      dir.set(Math.sin(yaw) * Math.cos(low), Math.sin(low), Math.cos(yaw) * Math.cos(low));
      let clear = 1.6;
      const far = riding ? [7.5, 10, 17][view] : chatting ? Math.min(zoom, 5) : seated ? Math.min(zoom, 5.5) : zoom;
      while (clear < far && !hidden(probe.copy(focus).addScaledVector(dir, clear + 0.25))) clear += 0.25;
      dist += (Math.min(clear, far) - dist) * ease(clear < dist ? 14 : 3);
      cam.position.copy(focus).addScaledVector(dir, dist);
      cam.position.y = Math.max(cam.position.y, floor(cam.position.x, cam.position.z) + 0.3);
      aim.copy(focus); aim.y += Math.tan(low - pitch) * dist;
      if (t < gaze && gazeAt) { const g = gazeAt(); aim.copy(g).sub(cam.position).normalize().multiplyScalar(dist).add(cam.position); const a = Math.atan2(cam.position.x - g.x, cam.position.z - g.z); yaw += turn(a - yaw) * ease(1.6); }
      aimNow.lerp(aim, ease(t < gaze || t - gaze < 1 ? 3 : 30));
      cam.lookAt(aimNow);
    }
    // bản đồ: máy quay bay lên cao nhìn trọn đảo, tự lượn chậm; tắt thì lướt về sau lưng người chơi
    mapK += (+(mapOn && !film) - mapK) * ease(2.4);
    if (mapK > 0.001) {
      if (t - dragged > 2) { mapYaw += dt * 0.04; mapPitch += (0.3 + 0.2 * Math.sin(t * 0.07) - mapPitch) * ease(0.3); } // tự lượn: lúc ngóc lên thấy mặt đảo, lúc hạ thấp thấy đáy đảo bay trên mây
      const k = ease01(0, 1, mapK);
      probe.set(Math.sin(mapYaw) * Math.cos(mapPitch), Math.sin(mapPitch), Math.cos(mapYaw) * Math.cos(mapPitch)).multiplyScalar(mapDist);
      cam.position.lerp(probe, k);
      cam.lookAt(dir.copy(aimNow).lerp(probe.set(0, -9, 0), k));
    }
    cam.updateMatrixWorld(); // lookAt chỉ đổi hướng, ma trận phải tính lại trước khi chiếu bảng tên lên màn hình
    // ghim trên bản đồ
    tags.pins.hidden = mapK < 0.25;
    if (!tags.pins.hidden) {
      const placed: [number, number][] = []; // ghim chồng lên nhau thì đẩy cái sau lên trên một nấc cho đọc được
      pins.forEach(({ el, at }) => {
        probe.copy(at()).project(cam);
        const seen = probe.z < 1 && Math.abs(probe.x) < 1.05 && Math.abs(probe.y) < 1.05, x = ((probe.x + 1) / 2) * canvas.clientWidth;
        let y = ((1 - probe.y) / 2) * canvas.clientHeight;
        if (seen && (y < 30 || (y < 78 && x > innerWidth - 400))) { el.style.opacity = "0"; return; } // đừng chui dưới hàng nút hay bị cắt ở mép trên
        if (seen) { const hit = () => placed.some(([px, py]) => Math.abs(px - x) < 112 && Math.abs(py - y) < 27); for (let k = 0; k < 3 && hit(); k++) y -= 27; if (hit()) { el.style.opacity = "0"; return; } placed.push([x, y]); } // tối đa ba nấc, vẫn đè thì giấu: phóng to hay xoay là hiện
        el.style.transform = `translate(${x}px, ${y}px)`;
        el.style.opacity = seen ? String(Math.min(1, (mapK - 0.25) * 2)) : "0";
      });
    }
    // la bàn: chỉ về món gần nhất, về Phú, hay ánh sao gần nhất khi dạo chơi
    {
      const aims: P[] = chapter === "meet" || chapter === "back" ? [PHU] : chapter === "hunt" ? (got.has("mu") ? [] : [[alive.fox.root.position.x, alive.fox.root.position.z] as P]) : STARS.filter((_, i) => !taken.has(i));
      const best = aims.reduce<[number, P | null]>((b, p) => { const d = gap2(...p); return d < b[0] ? [d, p] : b; }, [1e9, null]), m = Math.round(best[0]), show = playing && !film && !!best[1] && best[0] > 2.5;
      const el = tags.arrow.current;
      if (el) {
        el.hidden = !show;
        if (show) {
          (el.firstElementChild as HTMLElement).style.transform = `rotate(${bearing(yaw, best[1]![0] - pos.x, best[1]![1] - pos.z)}rad)`;
          if (m !== meter || !el.lastElementChild!.textContent) { meter = m; el.lastElementChild!.textContent = `${m} m`; }
        }
      }
    }
    pals.forEach((p) => (p.c.root.visible = !!film || cam.position.distanceTo(probe.copy(p.c.root.position).setY(p.c.root.position.y + 1)) > 2.7)); // bạn đi cùng không đứng che ống kính
    gl.shadowMap.needsUpdate = ++ticks % (few ? 3 : 2) === 0;
    post.render(dt);
    tag(tags.me, me, 1.85 * (who.friends[0].look.size)); tag(tags.phu, phu, 2.1);
    const by = line >= 0 ? talkNow[line][0] : "phu", pal = by[0] === "p" && by !== "phu" ? pals[+by.slice(1) - 1]?.c : undefined; // ai đang nói thì bong bóng nằm trên đầu người đó
    tag(tags.bubble, by === "me" ? me : pal ?? phu, by === "me" || pal ? 2.15 : 2.35);
    pals.forEach((p, i) => tags.friends[i] && tag(tags.friends[i], p.c, 1.85));
  }
  progress(0.9);
  // biên dịch shader song song trước khi vẽ khung đầu, không thì trang đứng hình vài giây; phải chọn đúng nơi vẽ thì three mới dựng đúng bản
  gl.setRenderTarget(target); const warmed = gl.compileAsync(scene, cam); gl.setRenderTarget(null); await warmed;
  last = performance.now(); raf = requestAnimationFrame(frame);
  while (fresh > 0 && !gone()) await new Promise(requestAnimationFrame); // mấy khung đầu nặng nhất (đẩy texture, bóng đổ): vẽ xong mới báo sẵn sàng
  progress(1);

  const api = {
    start() { playing = true; began = t; pitch = 0.2; canvas.focus(); on({ luc }); if (!calm) intro(); },
    next, act, look, setLuc, jump, dash,
    /** Cần điều khiển trên điện thoại: x sang phải, y lên trên, độ dài tối đa 1; start là lúc vừa đặt ngón tay. */
    stick(x: number, y: number, start = false) {
      if (start) joy.live = playing && !film && !riding && !mapOn;
      if (!joy.live) return;
      if (Math.hypot(x, y) < 0.15) { joy.x = joy.y = 0; return; }
      joy.x = x; joy.y = y; goal = null; setAuto(false);
      if (seated) stand();
    },
    auto() { setAuto(!auto); },
    map() { if (!film) toggleMap(); },
    boost() { boostTill = t + 3; },
    toot, turnView,
    skip() { if (film?.skip) cut(); },
    dispose() {
      cancelAnimationFrame(raf);
      off.abort();
      seen.disconnect();
      scene.traverse((o) => { if (o instanceof T.Mesh || o instanceof T.Points || o instanceof T.LineSegments || o instanceof T.Sprite) { o.geometry.dispose(); for (const m of [o.material].flat() as (T.Material & { map?: T.Texture })[]) { m.map?.dispose(); m.dispose(); } } });
      heaven.dispose(); clouds.dispose(); post.dispose(); target.dispose();
      gl.dispose();
    },
  };
  // chỉ khi phát triển: nhảy tới chỗ bất kỳ để soát hình
  if (process.env.NODE_ENV !== "production") (window as unknown as { chill: unknown }).chill = { ...api, go: (x: number, z: number, y = yaw, p = pitch) => { pos.x = x; pos.z = z; yaw = y; pitch = p; own = true; }, cam, orbit: (a: number, up: number, d: number) => { mapYaw = a; mapPitch = up; mapDist = d; mapK = 1; dragged = t + 1e6; mapOn = true; on({ map: true }); }, gust: () => { gustAt = 0; }, howl: () => alive.wolf.head(), get: () => ({ map: mapOn, move: moveNow, perch, riding, auto, phu: phu.root.position.toArray(), phuSit, pos: pos.toArray(), chapter, got: [...got], line, film: !!film, tod, yaw, fox: alive.fox.root.position.toArray(), calls: gl.info.render.calls, tris: gl.info.render.triangles }), heaven, clouds, alive, time: () => t, mood, FOX, party, hunt: () => { chapter = "hunt"; hunt(); on({ step: "hunt" }); } };
  return api;
}
export type World = NonNullable<Awaited<ReturnType<typeof createWorld>>>;
