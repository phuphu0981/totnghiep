// Bầu trời và giờ trong ngày: ngày, chiều, đêm trộn liền nhau. Vòm trời, sao, trăng, cực quang, cầu vồng, dãy núi, thác nước, đảo con. Mây ở clouds.ts, thế giới bên dưới ở below.ts.
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { SPRINGS, WOLF, edge, height, rng, smooth } from "./map.ts";
import { GROUND, SPAN, below } from "./below.ts";
import { STONE, baked, belly, cascade, crag, islet, paint, puff, ribbon, stone, vn } from "./rock.ts";

const C = (c: string) => new T.Color(c);
// mỗi dòng: ngày, chiều, đêm
const MOOD = {
  top: ["#3a8fd6", "#3b4a9c", "#070d2e"], mid: ["#74c0ea", "#c98bb0", "#16286a"], low: ["#cfe9ee", "#ffc98a", "#4a6cb0"],
  lit: ["#f7f6f2", "#ffcf9c", "#8ea6e8"], shade: ["#9db6e0", "#8a78bd", "#25346f"], // mây: mặt sáng, mặt tối
  fog: ["#bfe0e6", "#f0b89a", "#2b4487"], sun: ["#fff0cc", "#ffb066", "#a9c0ff"], air: ["#d9efff", "#c3a6ea", "#5b78d6"], soil: ["#8fbf78", "#a5805c", "#2d4c5c"],
  leaf: ["#ffffff", "#ffc39a", "#53699f"], rock: ["#8d93bd", "#a5738a", "#2a3468"],
} as const;
const LIGHT = { sun: [2.5, 2.5, 1.25], air: [2.1, 1.6, 1.8] };
const SUN_AT = [[-0.55, 0.75, 0.42], [0.2, 0.2, -0.96], [0.5, 0.62, -0.5]].map((v) => new T.Vector3(...(v as [number, number, number])).normalize()); // nguồn sáng đổ bóng
const DISC = [[-0.55, 0.75, 0.42], [0.16, 0.085, -0.98], [0.16, -0.3, -0.98]].map((v) => new T.Vector3(...(v as [number, number, number])).normalize()); // mặt trời trên trời
export const MOON = new T.Vector3(0.5, 0.2, -0.84).normalize();

type Key = keyof typeof MOOD;
export const mood = { time: { value: 0 }, night: { value: 0 }, dusk: { value: 0 }, uT: { value: 0 }, disc: { value: DISC[0].clone() }, sunAt: SUN_AT[0].clone(), power: { sun: 2.5, air: 2.1 }, ...(Object.fromEntries(Object.keys(MOOD).map((k) => [k, { value: C(MOOD[k as Key][0]) }])) as Record<Key, { value: T.Color }>) };
const PAL = Object.fromEntries(Object.entries(MOOD).map(([k, v]) => [k, v.map(C)])) as Record<Key, T.Color[]>;
/** t: 0 ngày, 1 chiều, 2 đêm; số lẻ là đang chuyển. */
export function setTime(time: number) {
  const t = Math.min(2, Math.max(0, time));
  const i = Math.min(1, Math.floor(t)), f = t - i, mix = (a: number[]) => a[i] + (a[i + 1] - a[i]) * f;
  for (const k of Object.keys(PAL) as Key[]) mood[k].value.copy(PAL[k][i]).lerp(PAL[k][i + 1], f);
  mood.time.value = t;
  mood.night.value = T.MathUtils.smoothstep(t, 1.15, 2);
  mood.dusk.value = 1 - Math.min(1, Math.abs(t - 1));
  mood.disc.value.copy(DISC[i]).lerp(DISC[i + 1], f).normalize();
  mood.sunAt.copy(SUN_AT[i]).lerp(SUN_AT[i + 1], f).normalize();
  mood.power.sun = mix(LIGHT.sun); mood.power.air = mix(LIGHT.air);
}

/** Màu trời theo hướng nhìn: vòm trời, mây xa, mặt nước và sương dưới đất cùng lấy ở đây nên chân trời liền một màu. */
export const SKY_GLSL = `
  vec3 skyAt(vec3 v) {
    vec3 c = mix(mix(low, mid, smoothstep(-.02, .24, v.y)), top, smoothstep(.12, .75, v.y)); float s = max(dot(v, disc), 0.);
    return c + sun * (pow(s, 6.) * .10 + pow(s, 40.) * .28) * (1. + dusk * .9) * (1. - night); }`;

const NOISE = `
  float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p, float w) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    vec2 a = mod(i, w), b = mod(i + 1., w);
    return mix(mix(h2(a), h2(vec2(b.x, a.y)), f.x), mix(h2(vec2(a.x, b.y)), h2(b), f.x), f.y); }
  float fbm(vec2 p, float w) { float s = 0., a = .5; for (int i = 0; i < 6; i++) { s += a * vn(p, w); p *= 2.; w *= 2.; a *= .5; } return s; }`;

/** Vẽ một lần bằng GPU rồi dùng như ảnh: cụm mây bông (R sáng, A độ đặc) và nhiễu lặp cho biển mây. */
function bake(gl: T.WebGLRenderer, w: number, h: number, body: string, wrap = false) {
  const target = new T.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, anisotropy: 4 });
  if (wrap) target.texture.wrapS = target.texture.wrapT = T.RepeatWrapping;
  const mat = new T.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: "varying vec2 q; void main() { q = uv; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: `varying vec2 q; ${NOISE} ${body}`, blending: T.NoBlending });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), mat), s = new T.Scene();
  quad.frustumCulled = false;
  s.add(quad);
  const eye = new T.Camera(), strips = Math.ceil((w * h) / 262144); // chia dải: một lượt vẽ quá lâu có thể bị trình duyệt cắt ngữ cảnh WebGL
  target.scissorTest = true;
  for (let i = 0; i < strips; i++) { target.scissor.set(0, Math.floor((h * i) / strips), w, Math.ceil(h / strips) + 1); gl.setRenderTarget(target); gl.render(s, eye); gl.getContext().flush(); }
  target.scissorTest = false;
  gl.setRenderTarget(null);
  quad.geometry.dispose(); mat.dispose();
  return target;
}

/** Một đảo con: trồng cây cỏ ở đâu được, chừa nhà nấm và dòng suối. */
export type Grove = { at: T.Object3D; R: number; rim: (a: number) => number; top: (r: number, a: number) => number; hut: boolean; stream: number | null; seed: number };
export function sky(gl: T.WebGLRenderer, scene: T.Scene, few: boolean) {
  const g = new T.Group(), rnd = rng(9), stoneTex = bake(gl, few ? 512 : 1024, few ? 512 : 1024, STONE, true), noiseTex = bake(gl, 512, 512, "void main() { float a = fbm(q * 5., 5.), b = 1. - abs(fbm(q * 9. + 3., 9.) * 2. - 1.); gl_FragColor = vec4(a, b, fbm(q * 24., 24.), 1.); }", true);
  baked.uNoise.value = noiseTex.texture; baked.uStone.value = stoneTex.texture;
  const all = { ...mood, uNoise: { value: noiseTex.texture }, uBow: { value: 0 }, uAura: { value: 1 } };
  const U = all as unknown as Record<string, T.IUniform>;
  const shader = (o: T.ShaderMaterialParameters) => new T.ShaderMaterial({ uniforms: U, depthWrite: false, transparent: true, ...o, fragmentShader: `uniform float night, dusk, uT, time; uniform vec3 top, mid, low, lit, shade, rock, sun, disc, fog; uniform sampler2D uNoise; ${o.fragmentShader}` });

  // ---- vòm trời: chuyển màu, quầng mặt trời, dải mây ti, dải ngân hà
  const dome = new T.Mesh(new T.SphereGeometry(380, 48, 24), shader({
    side: T.BackSide, transparent: false,
    vertexShader: "varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec3 d; ${SKY_GLSL} void main() {
      vec3 v = normalize(d); float h = v.y, s = max(dot(v, disc), 0.);
      vec3 c = skyAt(v) + sun * pow(s, 400.) * .7 * (1. + dusk * .9) * (1. - night);
      c = mix(c, vec3(1., .97, .86) * 1.25, smoothstep(.9987, .9992, s) * (1. - night));
      vec2 p = v.xz / (max(h, 0.) + .22);
      float ci = texture2D(uNoise, p * vec2(.10, .035) + uT * .0006).r * texture2D(uNoise, p * vec2(.03, .012) - uT * .0004).g;
      c = mix(c, mix(lit, shade, .25), smoothstep(.30, .62, ci) * smoothstep(.02, .2, h) * (.5 - .43 * night));
      float off = dot(v, normalize(vec3(.62, .5, .38))) * 3.6, band = exp(-off * off), dust = texture2D(uNoise, p * .22).r * texture2D(uNoise, p * .6 + .3).g;
      c += night * band * smoothstep(.1, .55, dust) * mix(vec3(.16, .24, .62), vec3(.46, .30, .56), texture2D(uNoise, p * .1).g) * smoothstep(0., .3, h) * .8;
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }`,
  }));
  dome.renderOrder = 10; // vẽ sau cảnh đặc để khỏi tô chỗ bị che
  g.add(dome);

  // ---- sao nhấp nháy
  const n = few ? 900 : 2000, at: number[] = [], look: number[] = [];
  for (let i = 0; i < n; i++) { const a = rnd() * 6.283, y = rnd() ** 1.3, r = Math.sqrt(1 - y * y); at.push(Math.cos(a) * r * 350, y * 350 + 4, Math.sin(a) * r * 350); look.push(rnd() ** 6 * 5 + 1.5, rnd() * 6.283, rnd()); }
  const stars = new T.Points(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(at, 3)).setAttribute("look", new T.Float32BufferAttribute(look, 3)), shader({
    blending: T.AdditiveBlending,
    vertexShader: `attribute vec3 look; uniform float uT, night; varying vec3 c; varying float a;
      void main() { a = night * (.55 + .45 * sin(uT * (.6 + look.z * 2.4) + look.y)) * smoothstep(0., 60., position.y); c = mix(vec3(.72, .84, 1.), vec3(1., .86, .68), step(.72, look.z)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_PointSize = look.x * ${(Math.min(devicePixelRatio, 2) * 1.25).toFixed(2)}; }`,
    fragmentShader: "varying vec3 c; varying float a; void main() { float r = length(gl_PointCoord - .5); gl_FragColor = vec4(c * 1.5, a * smoothstep(.5, .05, r)); }",
  }));
  g.add(stars);

  // ---- trăng tròn có quầng
  const moon = new T.Mesh(new T.PlaneGeometry(150, 150), shader({
    blending: T.AdditiveBlending,
    vertexShader: "varying vec2 q; void main() { q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec2 q; void main() {
      float r = length(q), m = smoothstep(.205, .2, r), sea = texture2D(uNoise, q * .55 + .2).r;
      vec3 c = mix(vec3(1., .96, .84), vec3(.74, .78, .9), smoothstep(.42, .62, sea)) * (.74 - .2 * pow(r / .2, 3.));
      float halo = exp(-r * 5.2) * .34 + .1 * smoothstep(1., .2, r) * smoothstep(1., .5, r);
      gl_FragColor = vec4(mix(vec3(.62, .74, 1.) * halo, c, m), 1.) * night * smoothstep(1., .9, r);
    }`,
  }));
  moon.position.copy(MOON).multiplyScalar(330);
  moon.lookAt(0, 0, 0);
  g.add(moon);

  // ---- cực quang: ba dải rèm sáng lượn phía sau cột đá
  for (let k = 0; k < (few ? 2 : 3); k++) {
    const geo = new T.PlaneGeometry(1, 1, 120, 1), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5, v = p.getY(i) + 0.5, a = -2.5 + u * 2.9 + k * 0.45, r = 260 + 34 * Math.sin(u * 9 + k * 2) + k * 18; p.setXYZ(i, Math.cos(a) * r, 34 + k * 20 + 10 * Math.sin(u * 7 + k) + v * (92 + 22 * k), Math.sin(a) * r); }
    geo.computeBoundingSphere();
    const m = shader({
      side: T.DoubleSide, blending: T.AdditiveBlending,
      // rèm uốn lượn chậm: gợn lớn trôi dọc rèm, gợn nhỏ rung rinh
      vertexShader: "varying vec2 q; uniform float uT; void main() { q = uv; vec3 p = position; float f = sin(uv.x * 9. + uT * .16) * .5 + sin(uv.x * 23. - uT * .31) * .25; p.xz *= 1. + .045 * f * (.4 + uv.y); p.y += 7. * sin(uv.x * 11. + uT * .25) + 4. * uv.y * sin(uv.x * 5. - uT * .2); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }",
      fragmentShader: `uniform float uAura; varying vec2 q; void main() {
        float fold = texture2D(uNoise, vec2(q.x * 1.7 + uT * .005, .13 + ${k}. * .21)).r;
        float rays = texture2D(uNoise, vec2(q.x * 15. + fold * 2.5 - uT * .012, .45 + ${k}. * .1)).g;
        float shimmer = .75 + .25 * sin(uT * 1.3 + q.x * 40. + fold * 9.);
        float lift = smoothstep(0., .05, q.y) * (.3 + .7 * exp(-q.y * 3.2)) * smoothstep(1., .5, q.y); // mép dưới sáng, mờ dần lên trời
        float body = smoothstep(.28, .75, fold) * (.4 + .85 * rays) * lift * shimmer * smoothstep(0., .12, q.x) * smoothstep(1., .88, q.x);
        vec3 c = mix(vec3(.16, 1., .62), vec3(.1, .82, .92), smoothstep(.04, .3, q.y));
        c = mix(c, vec3(.62, .38, 1.), smoothstep(.3, .66, q.y + ${k}. * .08));
        c = mix(c, vec3(1., .5, .82), smoothstep(.6, .95, q.y) * .7);
        gl_FragColor = vec4(c * body * night * uAura * .85, 1.);
      }`,
    });
    const s = new T.Mesh(geo, m);
    s.frustumCulled = false;
    g.add(s);
  }

  // ---- cầu vồng
  const bow = new T.Mesh(new T.RingGeometry(96, 112, 80, 1, 0, Math.PI), shader({
    side: T.DoubleSide, vertexShader: "varying float r; varying vec2 p; void main() { p = position.xy; r = (length(position.xy) - 96.) / 16.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "uniform float uBow; varying float r; varying vec2 p; void main() { vec3 c = clamp(abs(mod((1. - r) * 4.6 + vec3(0., 4., 2.), 6.) - 3.) - 1., 0., 1.); gl_FragColor = vec4(mix(c, vec3(1.), .35), uBow * .5 * sin(r * 3.1416) * smoothstep(0., 40., p.y) * (1. - night)); }",
  }));
  bow.position.set(34, -12, -170);
  g.add(bow);

  // ---- dãy núi: khối núi đá mọc từ thế giới bên dưới, xuyên qua biển mây; sống núi sắc, khe xẻ sâu, vách bậc, thác đổ trong khe
  const rocks = stone(), land = below((w, h, body) => bake(gl, w, h, body), few);
  g.add(land.mesh);
  type Peak = [x: number, z: number, h: number, s: number];
  const BASE = GROUND - 14, CLOUDS = -30; // chân núi chạm đất dưới kia; độ cao của đỉnh tính từ mặt mây
  // cá tính từng kiểu núi: đỉnh xoè cỡ nào, dốc cong cỡ nào, bao nhiêu sống núi, khe sâu cỡ nào, vách bậc cao bao nhiêu và rõ cỡ nào, rừng dày cỡ nào
  type Kind = "grand" | "sharp" | "gentle" | "mesa";
  const STYLE: Record<Kind, { wide: number; curve: number; ribs: number; carve: number; step: number; ledge: number; every: number }> = {
    grand: { wide: 2.7, curve: 1.25, ribs: 7, carve: 0.34, step: 13, ledge: 0.5, every: 5 },
    sharp: { wide: 3.3, curve: 1.45, ribs: 6, carve: 0.4, step: 10, ledge: 0.35, every: 8 },
    gentle: { wide: 2.1, curve: 0.95, ribs: 5, carve: 0.24, step: 9, ledge: 0.45, every: 3 },
    mesa: { wide: 2.2, curve: 0.8, ribs: 9, carve: 0.2, step: 15, ledge: 0.8, every: 5 }, // chóp bằng, sườn bậc thang
  };
  const sharpen = (x: number, z: number, k: number) => { let v = 0, a = 0.55, f = 1; for (let i = 0; i < 4; i++) { const n = 1 - Math.abs(vn(x * f, z * f, k + i) * 2 - 1); v += a * n * n; a *= 0.5; f *= 2.15; } return v; }; // nhiễu gãy nhọn: sống đá
  const bench = (h: number, s: number, soft: number) => { const q = h / s, f = q - Math.floor(q); return (Math.floor(q) + smooth(soft, 1, f)) * s; };
  /** Độ cao tại (u, v) trong hệ riêng của cụm núi: u dọc vành, v ra xa đảo. `gorge` là các khe thác, lòng khe nhẵn và đổ bậc cao. */
  const heightOf = (peaks: Peak[], span: number, k: number, st: (typeof STYLE)[Kind], gorge: [number, number][]) => (u: number, v: number) => {
    let m = 0, mild = 0;
    peaks.forEach(([pu, pv, h, sg], i) => {
      const du = u - pu + (vn(u * 0.05, v * 0.05, k + 20) - 0.5) * 12, dv = v - pv + (vn(u * 0.05, v * 0.05, k + 30) - 0.5) * 12, r = Math.hypot(du, dv), c = Math.max(0, 1 - r / (sg * st.wide)), rib = Math.abs(Math.sin((Math.atan2(dv, du) * st.ribs) / 2 + Math.sin(r * 0.07 + i + k) * 0.7));
      m = Math.max(m, h * c ** st.curve * (1 - st.carve * rib * Math.min(1, (1 - c) * 2.2)));
      mild = Math.max(mild, h * Math.max(0, 1 - Math.hypot(u - pu, v - pv) / (sg * st.wide)) ** st.curve);
    });
    const R = Math.hypot(u, v) / (span / 2), talus = 62 * Math.max(0, 1 - (R + (vn(u * 0.09, v * 0.09, k + 4) - 0.5) * 0.3) / 1.36) ** 1.25, foot = Math.max(talus, (CLOUDS - BASE) * smooth(0.98, 0.34, R + (vn(u * 0.05, v * 0.05, k) - 0.5) * 0.42) + talus * 0.12), on = 0.3 + 0.7 * smooth(1.05, 0.8, R), lift = (vn(u * 0.035, v * 0.035, k + 9) - 0.5) * st.step * 1.6;
    if (st === STYLE.mesa) m = Math.min(m, peaks[0][2] * 0.62 + (m - peaks[0][2] * 0.62) * 0.1);
    let y = foot + m + (sharpen(u * 0.045, v * 0.045, k) - 0.35) * 20 * on * smooth(1.3, 1, R);
    y += (bench(y + lift, st.step, 0.62) - lift - y) * st.ledge * on;
    for (const [at, wd] of gorge) {
      const gate = smooth(wd * 2.6, wd * 1.25, Math.abs(u - at)) * smooth(6, -4, v - peaks[0][1]);
      if (gate > 0) y += (Math.min(y, bench(foot + mild * 0.9, 30, 0.5) - 3) - y) * gate;
    }
    return BASE + y;
  };
  /** Các đỉnh của một cụm, bốc từ hạt giống cố định: [dọc theo vành, ra xa (+) hay vào gần đảo (-), cao, độ choãi]. */
  const shape = (kind: Kind, q: () => number): Peak[] => {
    if (kind === "grand") return [[0, 4, 88 + q() * 12, 20], [-26 + q() * 6, -10, 46 + q() * 12, 13], [27 - q() * 6, -4, 54 + q() * 12, 14], [(q() - 0.5) * 24, 26, 60, 15]];
    if (kind === "sharp") return [0, 1, 2].map((i): Peak => [(i - 1) * 24 + (q() - 0.5) * 8, (q() - 0.5) * 18, 58 + q() * 26 + (i === 1 ? 12 : 0), 11 + q() * 3]);
    if (kind === "gentle") return [0, 1, 2, 3].map((i): Peak => [(i - 1.5) * 23 + (q() - 0.5) * 8, (q() - 0.5) * 24, (i % 2 ? 58 : 38) + q() * 20, 15 + q() * 5]);
    return [[0, 0, 74 + q() * 8, 24], [(q() < 0.5 ? 1 : -1) * 34, 10, 40 + q() * 8, 16]];
  };
  const C = (h: string) => new T.Color(h);
  const GRASS = [C("#6fae45"), C("#9ccb5c")], ROCK = [C("#8e8579"), C("#6f675f")];
  const trees: { p: T.Vector3; s: number; c: T.Color }[] = [], marks: { name: string; at: T.Vector3 }[] = [], water = cascade(0.045);
  /** cascades: mỗi thác một cặp [lệch dọc vành, nửa bề rộng], đổ trong khe quay về phía đảo. */
  const bodies: T.Mesh[] = [];
  const massif = (a: number, d: number, kind: Kind, k: number, cascades: [number, number][] = [], given?: Peak[], span = 136) => {
    const st = STYLE[kind], peaks = given ?? shape(kind, rng(k * 131)), H = heightOf(peaks, span, k, st, cascades), sa = Math.sin(a), ca = Math.cos(a);
    const at = (u: number, v: number) => [sa * d + ca * u + sa * v, -ca * d + sa * u - ca * v] as const;
    // lưới toả tròn, mỗi tia chia điểm đều theo chiều dài sườn: vách đứng vẫn đủ đỉnh lưới để đục thành tảng
    const seg = few ? 96 : 132, rows = few ? 40 : 54, fine = 120, far = span * 0.68, q = rng(k * 17), pos: number[] = [], col: number[] = [], idx: number[] = [], soft: number[] = [], tmp = new T.Color();
    const rays = Array.from({ length: seg }, (_, i) => {
      const b = (i / seg) * Math.PI * 2, hs = Array.from({ length: fine + 1 }, (_, j) => H(Math.cos(b) * (j / fine) * far, Math.sin(b) * (j / fine) * far)), len = [0];
      for (let j = 1; j <= fine; j++) len.push(len[j - 1] + Math.hypot(far / fine, hs[j] - hs[j - 1]));
      return { b, hs, len };
    });
    for (let j = 0; j <= rows; j++) for (const { b, hs, len } of rays) {
      const want = (j / rows) * len[fine]; let f = 1; while (f < fine && len[f] < want) f++;
      const t = (want - len[f - 1]) / (len[f] - len[f - 1]), r = ((f - 1 + t) / fine) * far, u = Math.cos(b) * r, v = Math.sin(b) * r, [x, z] = at(u, v);
      pos.push(x, hs[f - 1] + (hs[f] - hs[f - 1]) * t, z); soft.push(1 - Math.max(0, ...cascades.map(([o, wd]) => smooth(wd * 3, wd * 1.5, Math.abs(u - o)) * smooth(8, 0, v))));
      tmp.copy(GRASS[0]).lerp(GRASS[1], vn(u * 0.07, v * 0.07, k + 3)); col.push(tmp.r, tmp.g, tmp.b);
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const o = j * seg + i, e = j * seg + ((i + 1) % seg); idx.push(o, o + seg, e, e, o + seg, e + seg); }
    const geo = new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(pos, 3)).setAttribute("color", new T.Float32BufferAttribute(col, 3)).setAttribute("kind", new T.Float32BufferAttribute(new Float32Array(soft.length).fill(1), 1)).setIndex(idx);
    geo.computeVertexNormals();
    crag(geo, 15, 11, k, (i) => soft[i] * smooth(BASE + 18, BASE + 52, pos[i * 3 + 1]) * (1 - 0.65 * smooth(5, 32, pos[i * 3 + 1])));
    const nr = geo.attributes.normal, p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { // thông mọc trên gờ, sườn thoải và chân núi, không mọc trên vách hay chóp tuyết
      const y = p.getY(i); if (y > -112 && y < 36 && nr.getY(i) > 0.6 && soft[i] > 0.9 && q() < (few ? 0.5 : 1) / st.every) trees.push({ p: new T.Vector3(p.getX(i), y - 0.4, p.getZ(i)), s: 1 + q() * 1.1, c: C(["#2f6b37", "#3c7d3f", "#55934a"][i % 3]) });
    }
    const body = new T.Mesh(geo, rocks); bodies.push(body); g.add(body);
    for (const [shift, wd] of cascades) {
      const path: T.Vector3[] = []; let y = 1e9;
      for (let v = peaks[0][1] - 4; v > -span / 2; v -= 0.7) { // chảy dọc lòng khe về phía đảo, không bao giờ chảy ngược lên
        const h = H(shift, v); if (h > 34) continue;
        y = Math.min(y, h); const [x, z] = at(shift, v - 1.3); path.push(new T.Vector3(x, y + 1.1, z)); if (y < BASE + 18) break;
      }
      if (path.length < 6) continue;
      if (marks.length < 2) marks.push({ name: "Thác nước", at: path[0].clone().setY(path[0].y + 3) });
      g.add(new T.Mesh(ribbon(path, new T.Vector3(ca, 0, sa), new T.Vector3(-sa, 0, ca), (t) => wd * (0.72 + 0.5 * t)), water));
    }
  };
  // a: hướng tính từ phía trước lúc xuất phát, dương là bên phải. Mỗi cụm một kiểu, hình dáng bốc từ hạt giống cố định nên lần nào cũng như nhau.
  massif(-0.7, 222, "grand", 11, [[-3, 5.5]]);
  massif(-1.55, 226, "mesa", 12, few ? [] : [[8, 4.5]]);
  massif(-2.3, 230, "sharp", 13);
  massif(2.72, 226, "gentle", 14);
  massif(2.05, 228, "grand", 15, [[4, 5]]);
  massif(1.2, 222, "sharp", 16);
  massif(-2.92, 230, "gentle", 17, few ? [] : [[-10, 3.6]]); // đồi thấp phía sau lưng lúc xuất phát
  // sau lưng mỏm đá sói: hai đỉnh dạt sang hai bên chừa khe cho trăng
  massif(WOLF.a, WOLF.d + 40, "sharp", 18, [], [[-26, 6, 62, 11], [27, 4, 56, 12], [0, 22, 30, 18]], 120);
  massif(0.152, 176, "mesa", 19, [], [[0, 0, 3, 24]], 90); // bệ đá đỡ cổng vòm
  const forest = new T.InstancedMesh(mergeGeometries([[1, 1.5, 0.75], [0.78, 1.35, 1.6], [0.52, 1.2, 2.4]].map(([r, h, y]) => new T.ConeGeometry(r, h, 8).translate(0, y, 0))), rocks, trees.length);
  trees.forEach(({ p, s: sc, c }, i) => { forest.setMatrixAt(i, new T.Matrix4().compose(p, new T.Quaternion(), new T.Vector3(sc, sc * (0.9 + (i % 5) * 0.08), sc))); forest.setColorAt(i, c); });
  forest.frustumCulled = false;
  g.add(forest);
  // mỏm đá chìa ra trước mặt trăng: phiến đá dài nhô khỏi sườn núi, đầu mỏm hơi hếch lên, mặt trên có cỏ; sói đứng ở mũi
  {
    const len = 17, ledge = new T.SphereGeometry(1, 48, 24), lp = ledge.attributes.position, q = rng(91);
    const k = [q() * 6, q() * 6];
    for (let i = 0; i < lp.count; i++) {
      let x = lp.getX(i), y = lp.getY(i), z = lp.getZ(i);
      const bump = 1 + 0.12 * Math.sin(x * 9 + k[0]) * Math.sin(z * 7 + k[1]) + 0.06 * Math.sin(y * 17 + x * 5);
      x *= len * bump; y *= (y > 0 ? 4.6 : 7.5) * bump; z *= 6.5 * bump; // đáy dày hơn mặt: nhìn từ đảo thấy hàm ếch nhô ra
      y += Math.max(0, -x - len * 0.5) * 0.18; // đầu mỏm hếch lên
      lp.setXYZ(i, x, y, z);
    }
    ledge.computeVertexNormals();
    const lc: number[] = [], lt = new T.Color();
    for (let i = 0; i < lp.count; i++) { lt.copy(GRASS[0]); lc.push(lt.r, lt.g, lt.b); }
    ledge.setAttribute("color", new T.Float32BufferAttribute(lc, 3)); ledge.setAttribute("kind", new T.Float32BufferAttribute(new Float32Array(lp.count).fill(1), 1));
    const m = new T.Mesh(ledge, rocks), out = new T.Vector3(Math.sin(WOLF.a), 0, -Math.cos(WOLF.a));
    // mũi mỏm (x = -len) đặt ngay dưới chân sói, thân mỏm kéo ra phía sau về dãy núi
    m.rotation.y = Math.atan2(-out.z, out.x);
    m.position.copy(out).multiplyScalar(WOLF.d + len * 0.86).setY(WOLF.top - 3.45);
    g.add(m);
    for (let s2 = 0; s2 < 3; s2++) { const r = new T.Mesh(crag(new T.SphereGeometry(1, 40, 36).scale(9 - s2 * 2, 16 + s2 * 6, 8 - s2), 6, 3.4, 30 + s2), rocks); r.position.copy(out).multiplyScalar(WOLF.d + 24 + s2 * 6).setY(WOLF.top - 18 - s2 * 6); r.geometry.setAttribute("color", new T.Float32BufferAttribute(Array.from({ length: r.geometry.attributes.position.count }, () => [ROCK[1].r, ROCK[1].g, ROCK[1].b]).flat(), 3)); r.geometry.setAttribute("kind", new T.Float32BufferAttribute(new Float32Array(r.geometry.attributes.position.count).fill(1), 1)); g.add(r); } // chân mỏm: khối đá đỡ phía dưới
  }
  // cổng vòm đá đúng chỗ mặt trời lặn
  const arch = new T.TorusGeometry(25, 8.5, 18, 48, Math.PI), ap = arch.attributes.position;
  for (let i = 0; i < ap.count; i++) { const x = ap.getX(i), y = ap.getY(i); ap.setY(i, y * 1.25 + 2 * Math.sin(x * 0.12)); }
  arch.computeVertexNormals(); crag(arch, 9, 4.2, 3);
  const gate = new T.Mesh(paint(arch, "#6fae45", 1), rocks);
  gate.position.set(26, -24, -170); gate.scale.y = 1.35;
  gate.rotation.y = -0.15;
  g.add(gate);

  // ---- đảo con bồng bềnh: thảm cỏ bo tròn rủ mép, thân đá tảng, cây bông, hoa; vài đảo có suối đổ xuống
  // chụp độ cao núi từ trên xuống, để mặt đất biết chỗ nào sát chân núi mà trồng rừng, vẽ bọt nước
  const footMap = new T.WebGLRenderTarget(1024, 1024, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
  {
    const top = new T.OrthographicCamera(-SPAN / 2, SPAN / 2, SPAN / 2, -SPAN / 2, 1, 600), above = new T.Scene(), was = gl.getClearColor(new T.Color()), alpha = gl.getClearAlpha();
    const tall = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: "varying float y; void main() { y = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "varying float y; void main() { gl_FragColor = vec4(y, 0., 0., 1.); }" });
    top.position.y = 300; top.up.set(0, 0, -1); top.lookAt(0, 0, 0); bodies.forEach((m) => above.add(new T.Mesh(m.geometry, tall)));
    above.background = null; gl.setRenderTarget(footMap); gl.setClearColor(new T.Color().setRGB(BASE - 6, 0, 0), 1); gl.clear(); const auto = gl.autoClear; gl.autoClear = false; gl.render(above, top); gl.autoClear = auto;
    gl.setRenderTarget(null); gl.setClearColor(was, alpha); tall.dispose(); baked.uFoot.value = footMap.texture;
  }
  const isles: T.Object3D[] = [], groves: Grove[] = [], stream = cascade(0.09, true);
  const float = (o: T.Object3D, x: number, y: number, z: number, k: number, bob: number) => { o.position.set(x, y, z); o.userData = { y, k, bob }; isles.push(o); g.add(o); };
  [[-0.28, 74, 9, 6.6], [0.95, 66, 4, 8], [1.9, 72, 10, 6.2], [-1.25, 70, 3, 7.4], [0.42, 100, 17, 5.6], [-2.3, 78, 8, 7]].forEach(([a, d, y, R], i) => {
    const isle = new T.Group(), { parts, edge: rim, top } = islet(40 + i * 7, R, R * 1.15, 4, true);
    if (i === 3) { // nhà nấm bé xíu trên một đảo
      const r = R * 0.17, h = top(0, 0);
      parts.push(paint(new T.CylinderGeometry(r * 0.75, r * 0.9, r * 1.5, 14).translate(0, h + r * 0.7, 0), "#fff1d6"), paint(new T.SphereGeometry(r * 1.45, 20, 10, 0, 6.2832, 0, 1.5).scale(1, 0.85, 1).translate(0, h + r * 1.35, 0), "#e8604c"), paint(new T.CapsuleGeometry(r * 0.28, r * 0.5, 4, 10).translate(0, h + r * 0.5, r * 0.72), "#8a5a3c"));
      for (let j = 0; j < 7; j++) { const b = j * 0.9, v = 0.45 + (j % 3) * 0.3; parts.push(paint(new T.SphereGeometry(r * 0.2, 8, 6).translate(Math.sin(b) * Math.sin(v) * r * 1.43, h + r * 1.35 + Math.cos(v) * r * 1.22, Math.cos(b) * Math.sin(v) * r * 1.43), "#fff6e6")); }
    }
    isle.add(new T.Mesh(mergeGeometries(parts), rocks));
    if (i % 2 === 0) { // suối nhỏ: chảy trên cỏ, qua mép rồi buông xuống
      const b = Math.PI * 0.5 + a, e = rim(b), ca = Math.cos(b), sb = Math.sin(b), path: T.Vector3[] = [], w = R * 0.17;
      for (let j = 0; j <= 6; j++) { const r = e * (0.35 + 0.1 * j); path.push(new T.Vector3(ca * r, top(r, b) + 0.06 - R * 0.06 * smooth(4, 6, j), sb * r)); }
      for (let j = 1; j <= 16; j++) { const t = j / 16, r = e * (0.96 + 0.1 * Math.sqrt(t)); path.push(new T.Vector3(ca * r, -R * 0.05 - R * 3 * t ** 1.6, sb * r)); }
      // hai dải bắt chéo để nhìn ngang vẫn thấy dày; vẽ sau mây (lớp 1) để nền phía sau nước là mây, không phải đất tối
      const across = new T.Vector3(-sb, 0, ca), out = new T.Vector3(ca, 0, sb);
      for (const m of [new T.Mesh(ribbon(path, across, out, (t) => w * (1 + 0.6 * t)), stream), new T.Mesh(ribbon(path.slice(7), out, across, (t) => w * (0.6 + 0.6 * t)), stream)]) { m.layers.set(1); isle.add(m); }
    }
    groves.push({ at: isle, R, rim, top, hut: i === 3, stream: i % 2 === 0 ? Math.PI * 0.5 + a : null, seed: 300 + i });
    float(isle, Math.sin(a) * d, y, -Math.cos(a) * d, a * 3, 0.9);
  });
  // hòn đảo tí hon sát quanh đảo chính
  for (let i = 0; i < (few ? 6 : 10); i++) {
    const q = rng(500 + i), a = (i + q() * 0.7) * 0.6283 * (few ? 1.66 : 1), d = 48 + q() * 24, R = 1.8 + q() * 1.9;
    const { parts, edge: rim, top } = islet(200 + i, R, R * (0.9 + q() * 0.5), q() < 0.6 ? 1 : 2, !few), rock = new T.Mesh(mergeGeometries(parts), rocks);
    if (!few) groves.push({ at: rock, R, rim, top, hut: false, stream: null, seed: 400 + i });
    float(rock, Math.cos(a) * d, -8 - q() * 12, Math.sin(a) * d, i * 1.7, 0.7);
  }

  // ---- đáy đảo chính: khối đá tảng thuôn tròn, kèm mấy chùm đá con treo dưới
  {
    const rim = (a: number) => edge(-a) + 0.35, under = [belly(5, rim, (a) => height(Math.cos(a) * edge(-a), Math.sin(a) * edge(-a)) - 1.1, 34, 7.5, few ? 96 : 150, few ? 24 : 36)], q = rng(61);
    for (let i = 0; i < 9; i++) { const a = i * 0.698 + q() * 0.4, d = 9 + q() * 13, r = 3 + q() * 3, v = (1 - (d / 38) ** 1.18) ** 0.59; under.push(belly(70 + i, () => r, () => 0, 7 + q() * 8, 2.6, 28, 11).translate(Math.cos(a) * d, -34 * v + 6.5, Math.sin(a) * d)); }
    g.add(new T.Mesh(mergeGeometries(under), rocks));
    const flow = cascade(0.05);
    SPRINGS.forEach(([a, w], i) => { // suối ngầm từ đầm sen trào ra mép đảo thành thác lớn
      const e = edge(-a), ca = Math.cos(a), sa = Math.sin(a), y0 = height(ca * e, sa * e), path: T.Vector3[] = [];
      for (let j = 0; j <= 8; j++) { const r = e - 5.4 + j * 0.78; path.push(new T.Vector3(ca * r, height(ca * r, sa * r) + 0.16, sa * r)); }
      for (let j = 1; j <= 34; j++) { const t = j / 34, r = e + 0.84 + 3.4 * Math.sqrt(t); path.push(new T.Vector3(ca * r, y0 + 0.1 - 58 * t ** 1.5, sa * r)); }
      g.add(new T.Mesh(ribbon(path, new T.Vector3(-sa, 0, ca), new T.Vector3(ca, 0, sa), (t) => w * (0.8 + 0.75 * t)), flow));
      const banks: T.BufferGeometry[] = [];
      for (let j = 0; j < 14; j++) { const sd = j % 2 ? 1 : -1, r = e - 5.6 + (j >> 1) * 1.02, o = w * (0.98 + q() * 0.25), s = 0.34 + q() * 0.4, x = ca * r - sa * sd * o, z = sa * r + ca * sd * o; banks.push(j % 5 === 4 ? puff(x, height(x, z) + 0.2, z, s * 1.3, "#7fce4a", j) : paint(new T.SphereGeometry(s, 10, 8).scale(1.2, 0.8, 1).translate(x, height(x, z) + 0.12, z), "#a39c9c", 2)); }
      g.add(new T.Mesh(mergeGeometries(banks), rocks));
      if (!i) marks.push({ name: "Thác Đảo Mây", at: new T.Vector3(ca * (e + 1), y0 + 1, sa * (e + 1)) });
    });
  }
  scene.add(g);

  let bowTo = 0;
  return {
    rainbow(v: number) { bowTo = v; },
    group: g,
    groves, // đảo con chờ trồng cây cỏ (props.grove)
    marks, // chỗ đáng chú ý ngoài đảo, để ghim trên bản đồ
    update(w: number, dt: number) {
      mood.uT.value = w;
      all.uBow.value += (bowTo - all.uBow.value) * Math.min(1, dt * 0.6);
      for (const o of isles) { o.position.y = o.userData.y + Math.sin(w * 0.35 + o.userData.k) * o.userData.bob; o.rotation.y = Math.sin(w * 0.08 + o.userData.k) * 0.2; }
      moon.visible = stars.visible = mood.night.value > 0.01;
    },
    dispose() { stoneTex.dispose(); noiseTex.dispose(); land.dispose(); footMap.dispose(); },
  };
}
