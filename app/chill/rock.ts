// Đất đá dùng chung cho núi, đảo con và đáy đảo chính: texture đá vẽ bằng GPU, vật liệu tự tô đá, cỏ, tuyết, khối đảo bo tròn, dải thác.
import * as T from "three";
import { rng, smooth } from "./map.ts";
import { mood } from "./sky.ts";
import { COVER } from "./clouds.ts";
import { GROUND, SPAN, WOODS } from "./below.ts";

/** Ảnh nhiễu, ảnh đá, bản đồ mặt đất (màu + độ cao), độ cao chân núi nhìn từ trên xuống: sky() vẽ xong thì gắn vào, ai dùng vật liệu ở đây đều thấy. */
export const baked = { uNoise: { value: null as T.Texture | null }, uStone: { value: null as T.Texture | null }, uMap: { value: null as T.Texture | null }, uFoot: { value: null as T.Texture | null } };

// R: khối đá sáng tối, G: khe nứt (0 là khe), B: đốm cỏ, A: hạt mịn. Ảnh lặp liền mép.
export const STONE = `
  vec3 cells(vec2 p, vec2 w) { vec2 i = floor(p), f = fract(p); float a = 9., b = 9., id = 0.;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)), c = mod(i + o, w); float h = h2(c + .37);
      vec2 r = o + vec2(h, h2(c * 1.7 + 5.1)) * .86 - f; float d = max(abs(r.x) * .9 + abs(r.y) * .35, abs(r.y)); if (d < a) { b = a; a = d; id = h2(c + 9.3); } else b = min(b, d); }
    return vec3(a, b - a, id); }
  void main() {
    vec2 u = q + (vec2(fbm(q * 6., 6.), fbm(q * 6. + 3., 6.)) - .5) * .2;
    vec3 a = cells(u * vec2(5., 8.), vec2(5., 8.)), b = cells(u * vec2(13., 19.), vec2(13., 19.));
    float chip = fbm(q * 32., 32.), crack = mix(1., smoothstep(0., .13, a.y), .3 + .5 * smoothstep(.35, .65, chip)) * mix(1., smoothstep(0., .1, b.y), .22);
    float slab = a.z * .5 + b.z * .28 + (1. - a.x) * .22, tuft = fbm(q * 14. + 2., 14.) * .55 + fbm(q * 46., 46.) * .45;
    gl_FragColor = vec4(slab, crack, tuft, chip); }`;

/** Vật liệu đất đá. Màu lấy từ `color`; thuộc tính `kind`: 0 tô trơn (cây, thảm cỏ), 1 sườn núi (tự chia đá, cỏ, tuyết theo độ dốc), 2 đá. */
export const stone = () => new T.ShaderMaterial({
  uniforms: { ...mood, ...baked } as unknown as Record<string, T.IUniform>, vertexColors: true,
  vertexShader: `attribute float kind; varying vec3 n, m, o, w, c; varying float k; void main() {
    vec4 p = vec4(position, 1.); vec3 nn = normal; c = vec3(1.);
    #ifdef USE_COLOR
      c = color;
    #endif
    #ifdef USE_INSTANCING
      p = instanceMatrix * p; nn = mat3(instanceMatrix) * nn;
    #endif
    #ifdef USE_INSTANCING_COLOR
      c *= instanceColor;
    #endif
    k = kind; m = nn; o = p.xyz * length(modelMatrix[0].xyz); p = modelMatrix * p; w = p.xyz; n = normalize(mat3(modelMatrix) * nn);
    gl_Position = projectionMatrix * viewMatrix * p; }`,
  fragmentShader: `uniform float night, dusk; uniform vec3 mid, low, lit, shade, disc; uniform float uT; uniform sampler2D uNoise, uStone, uMap; varying vec3 n, m, o, w, c; varying float k; ${COVER} ${WOODS}
    vec4 tri(vec3 b, float s) { return texture2D(uStone, o.zy * s) * b.x + texture2D(uStone, o.xz * s) * b.y + texture2D(uStone, o.xy * s) * b.z; }
    void main() {
      vec3 S = normalize(n), F = normalize(cross(dFdx(w), dFdy(w))), V = normalize(cameraPosition - w); F *= sign(dot(F, S) + 1e-5);
      float rocky = step(.5, k), land = rocky * step(k, 1.5), dist = length(w.xz), foot = land * smoothstep(-84., -114., w.y);
      vec3 N = normalize(mix(S, F, rocky * mix(.22, .72 * (1. - foot * .75), land))), b = pow(abs(normalize(mix(m, F, land))), vec3(5.)); b /= b.x + b.y + b.z;
      vec4 A = tri(b, mix(.05, .016, land)), B = tri(b, mix(.17, .06, land));
      float body = A.r * .6 + B.r * .4, gap = min(A.g, .35 + .65 * B.g), up = mix(S.y, F.y, .6);
      // đá: khối sáng tối, khe nứt sẫm, vân tầng chạy ngang
      vec3 stoneC = mix(c, mix(vec3(.23, .19, .165), vec3(.43, .37, .31), A.b), land);
      vec3 rockC = stoneC * (.5 + .95 * body) * mix(.6, 1., gap) * (.88 + .24 * smoothstep(-.4, .6, sin(o.y * mix(.9, .3, land) + A.b * 5. + texture2D(uNoise, o.xz * .012).r * 6.)));
      rockC *= mix(vec3(.8, .86, 1.04), vec3(1.2, 1.07, .9), smoothstep(.35, .65, texture2D(uNoise, vec2(o.x + o.z, o.y * 1.6) * .0045).r)); // mảng màu lớn ấm lạnh
      rockC = mix(rockC, vec3(.17, .25, .08) * (.7 + .6 * B.b), rocky * smoothstep(.5, .8, A.b + S.y * .25) * .45); // rêu bám
      vec3 turf = c * (.78 + .44 * mix(B.b, texture2D(uNoise, o.xz * .05).r, .4));
      turf = mix(turf, mix(vec3(.12, .32, .17), vec3(.3, .5, .22), smoothstep(.25, .75, texture2D(uNoise, w.xz * .045).r * .6 + B.b * .4)) * (.7 + .5 * B.a), foot); // chân núi: rừng cùng tông với đất bên dưới
      float grass = land * smoothstep(-.03, .05, up - .6 + .34 * smoothstep(-62., -112., w.y) + (B.b - .5) * .42 + (A.r - .5) * .16);
      vec3 col = mix(turf, rockC, rocky * (1. - grass));
      float snow = land * smoothstep(40., 47., w.y + (A.b - .5) * 26.) * smoothstep(.3, .42, up + (B.r - .5) * .2);
      col = mix(col, vec3(.86, .9, .97), snow);
      vec3 L = normalize(mix(vec3(-.55, .6, .5), disc + vec3(0., .3, 0.), dusk));
      float l = dot(N, L) * .5 + .5 + rocky * (1. - snow) * (body - .5) * .16;
      col *= mix(shade * 1.08, lit * 1.12, smoothstep(.24, .8, l));
      col += lit * col * pow(1. - max(dot(N, V), 0.), 3.) * .5; // viền sáng mềm kiểu hoạt hình
      col = mix(col, col * vec3(.4, .5, .88), night * .72);
      float mist = clamp(clamp(dist / 270., 0., 1.) * (.24 + .1 * night) + smoothstep(-20., -80., w.y) * (1. - foot) * .24, 0., .7) * (1. - foot * .2);
      vec3 sky = mix(low, mid, .3);
      gl_FragColor = vec4(mix(col, sky, mist), 1.);
      if (foot > 0.) { // sát đất thì tan vào thảm rừng mà below.ts vẽ tiếp ra quanh chân núi
        vec2 g = vec2(w.x, -w.z) / ${SPAN}. + .5; float rise = w.y - ${GROUND}. - texture2D(uMap, g).a * 46.;
        gl_FragColor.rgb = mix(gl_FragColor.rgb, woods(w.xz, L), smoothstep(9., 1., rise + (B.b - .5) * 5.));
      }
      #include <colorspace_fragment>
    }`,
});

// ---- nhiễu trên CPU để nặn hình
const h3 = (x: number, y: number, z: number, s = 0) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683) ^ Math.imul(s, 974711); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const vn = (x: number, z: number, s = 0) => {
  const i = Math.floor(x), j = Math.floor(z), f = smooth(0, 1, x - i), g = smooth(0, 1, z - j), a = h3(i, j, 1, s), b = h3(i + 1, j, 1, s), c = h3(i, j + 1, 1, s), d = h3(i + 1, j + 1, 1, s);
  return a + (b - a) * f + (c + (d - c) * f - a - (b - a) * f) * g;
};
/** Khoảng cách tới nhân ô Voronoi gần nhất trong không gian: nặn ra những tảng đá tròn chen nhau. */
const lump = (x: number, y: number, z: number, s: number) => {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let a = 9;
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const u = X + i, v = Y + j, w = Z + k; a = Math.min(a, (u + h3(u, v, w, s) - x) ** 2 + (v + h3(u, v, w, s + 1) - y) ** 2 + (w + h3(u, v, w, s + 2) - z) ** 2); }
  return 1 - Math.min(1, a);
};

/** Đẩy mặt khối dọc pháp tuyến cho gồ lên thành từng tảng cỡ `size`. */
export function crag<G extends T.BufferGeometry>(g: G, size: number, amount: number, seed: number, weight: (i: number) => number = () => 1) {
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = (lump(x / size, y / size, z / size, seed) - 0.6 + (lump(x / size * 2.7, y / size * 2.7, z / size * 2.7, seed + 5) - 0.5) * 0.35) * amount * weight(i); p.setXYZ(i, x + n.getX(i) * k, y + n.getY(i) * k, z + n.getZ(i) * k); }
  g.computeVertexNormals();
  return g;
}

/** Tô một màu và gắn loại chất liệu cho cả khối, bỏ thuộc tính thừa để gộp được với khối khác. */
export function paint(g: T.BufferGeometry, color: T.ColorRepresentation, kind = 0) {
  const n = g.attributes.position.count, c = new T.Color(color), out = g.index ? g.toNonIndexed() : g, k = out.attributes.position.count;
  out.deleteAttribute("uv");
  if (!out.attributes.color || n === 0) out.setAttribute("color", new T.Float32BufferAttribute(Array.from({ length: k }, () => [c.r, c.g, c.b]).flat(), 3));
  if (!out.attributes.kind) out.setAttribute("kind", new T.Float32BufferAttribute(new Float32Array(k).fill(kind), 1));
  return out;
}
/** Lưới tròn xoay: `at(góc, hàng)` trả về [bán kính, cao, màu]. Mép nối liền nên pháp tuyến không lộ đường may. */
export function lathe(seg: number, rows: number, at: (a: number, row: number) => [r: number, y: number, c: T.Color], kind: number) {
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI * 2, [r, y, c] = at(a, j); pos.push(Math.cos(a) * r, y, Math.sin(a) * r); col.push(c.r, c.g, c.b); }
  for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + ((i + 1) % seg); idx.push(a, b, a + seg, b, b + seg, a + seg); }
  const g = new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(pos, 3)).setAttribute("color", new T.Float32BufferAttribute(col, 3)).setIndex(idx);
  g.setAttribute("kind", new T.Float32BufferAttribute(new Float32Array(pos.length / 3).fill(kind), 1));
  g.computeVertexNormals();
  return g;
}
const C = (c: string) => new T.Color(c), EARTH = [C("#7a5539"), C("#a97f57"), C("#c29a70"), C("#a08a78"), C("#8f8690"), C("#776f7e")];
/** Thân đá thuôn tròn dưới một hòn đảo: tảng to chen tảng nhỏ, tầng đất trên đá dưới. `size` là cỡ tảng. */
export const belly = (seed: number, edge: (a: number) => number, top: (a: number) => number, depth: number, size: number, seg = 96, rows = 26) => lathe(seg, rows, (a, j) => {
  const v = j / rows, R = edge(a), x = Math.cos(a), z = Math.sin(a), base = R * (1 - v ** 1.7) ** 0.85, y = -v * depth;
  const q = [x * base, y * 1.15, z * base], big = lump(q[0] / size, q[1] / size, q[2] / size, seed), small = lump(q[0] / size * 2.6, q[1] / size * 2.6, q[2] / size * 2.6, seed + 7), on = smooth(0, 0.1, v);
  const free = Math.max(0, base + on * size * ((big - 0.55) * 0.95 + (small - 0.5) * 0.24) * (1 - v ** 4)), r = Math.min(free, R - 0.13 * size + v * size * 1.6), sag = Math.sin(v * Math.PI) * depth * 0.16 * (vn(x * 2.2 + 9, z * 2.2, seed) - 0.5) * 2;
  const band = Math.min(EARTH.length - 1.001, v * 5 + (big - 0.5) * 1.1), i = Math.max(0, Math.floor(band)), c = EARTH[i].clone().lerp(EARTH[i + 1], smooth(0.35, 1, band - i)).multiplyScalar(0.62 + 0.5 * big);
  return [r, top(a) * (1 - v) + y + sag, c];
}, 2);
/** Độ dài vạt cỏ rủ ở mép theo hướng `a`, 0..1: từng múi tròn to nhỏ khác nhau. */
export const drip = (a: number, seed: number, n: number) => { const u = (a / (Math.PI * 2)) * n + 0.35 * Math.sin(a * 3 + seed), i = Math.floor(u), f = u - i; return Math.sqrt(Math.max(0, 1 - (f * 2 - 1) ** 2)) * (0.45 + 0.55 * h3(((i % n) + n) % n, seed, 3)); };

/** Dải nước dọc theo `path`, phồng nhẹ ở giữa. uv: ngang 0..1, dọc tính bằng mét; `end`: 0 ở miệng, 1 ở chân. */
export function ribbon(path: T.Vector3[], side: T.Vector3, out: T.Vector3, width: (k: number) => number) {
  const pos: number[] = [], uv: number[] = [], end: number[] = [], idx: number[] = [], M = 6, total = path.reduce((s, p, i) => s + (i ? p.distanceTo(path[i - 1]) : 0), 0); let len = 0;
  path.forEach((p, i) => {
    if (i) len += p.distanceTo(path[i - 1]);
    const k = len / total, w = width(k);
    for (let j = 0; j <= M; j++) { const s = (j / M) * 2 - 1, bow = (1 - s * s) * w * 0.22 * smooth(0.02, 0.2, k); pos.push(p.x + side.x * s * w + out.x * bow, p.y, p.z + side.z * s * w + out.z * bow); uv.push(j / M, len); end.push(k); }
    if (i) for (let j = 0; j < M; j++) { const a = (i - 1) * (M + 1) + j, b = a + M + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  });
  return new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(pos, 3)).setAttribute("uv", new T.Float32BufferAttribute(uv, 2)).setAttribute("end", new T.Float32BufferAttribute(end, 1)).setIndex(idx);
}
/** Nước đổ: vệt dài kéo xuống, bọt trắng ở miệng và hai mép, tan thành hơi nước dưới chân. Ghi độ sâu để mây phía sau không trùm lên. */
export const cascade = (grain: number, thin = false) => new T.ShaderMaterial({
  uniforms: { ...mood, ...baked } as unknown as Record<string, T.IUniform>, side: T.DoubleSide, transparent: true, depthWrite: !thin,
  vertexShader: "attribute float end; varying vec2 q; varying float e; varying vec3 w; void main() { q = uv; e = end; vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }",
  fragmentShader: `uniform float uT, night, dusk; uniform vec3 lit, sun, mid, low; uniform sampler2D uNoise; varying vec2 q; varying float e; varying vec3 w; void main() {
    float y = q.y * ${grain.toFixed(3)}, x = q.x * 2. - 1.;
    float slow = texture2D(uNoise, vec2(q.x * .55, uT * .16 - y * .32)).r, fast = texture2D(uNoise, vec2(q.x * 1.5 + slow * .12, uT * .34 - y * .2)).g, thread = texture2D(uNoise, vec2(q.x * 3.1, uT * .5 - y * .1)).b;
    float tear = .74 + .5 * slow - .3 * smoothstep(.4, 1., e), split = smoothstep(.06, .4, e) * smoothstep(.56, .36, texture2D(uNoise, vec2(q.x * 1.7 + .3, uT * .05 - y * .05)).r), shape = smoothstep(tear, tear - mix(.2, .6, e), abs(x)) * (1. - split * .8) * smoothstep(0., .012, e - x * x * .012); // mép nước xé sợi, càng xuống càng tơi
    float foam = smoothstep(.45, .8, fast * .6 + thread * .5) + smoothstep(.5, .85, abs(x)) * .5 + smoothstep(.08, 0., e) * .35 + smoothstep(.6, 1., e) * .5;
    vec3 c = mix(vec3(.2, .55, .72), vec3(.93, .98, 1.), clamp(${thin ? ".7" : ".25"} + foam * .7, 0., 1.)) * mix(vec3(1.), lit, .55) + sun * dusk * .12 * foam;
    c = mix(c, c * vec3(.42, .56, .98), night * .62);
    float far = clamp(length(w.xz) / 270., 0., 1.) * .3, a = shape * (.86 + .14 * foam) * smoothstep(1., .5, e);
    if (a < .04) discard;
    gl_FragColor = vec4(mix(c, mix(low, mid, .3), far), a);
    #include <colorspace_fragment>
  }`,
});

/** Cụm lá tròn: khối cầu nặn gồ ghề nhẹ, đỉnh sáng đáy sẫm. */
export function puff(x: number, y: number, z: number, r: number, color: string, seed: number) {
  const g = new T.SphereGeometry(r, 13, 9), p = g.attributes.position, c = C(color), col: number[] = [], t = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const X = p.getX(i) / r, Y = p.getY(i) / r, Z = p.getZ(i) / r, k = 0.86 + 0.26 * lump(X * 1.9, Y * 1.9, Z * 1.9, seed);
    p.setXYZ(i, x + X * r * k, y + Y * r * k * 0.92, z + Z * r * k);
    t.copy(c).multiplyScalar(0.62 + 0.5 * smooth(-0.8, 0.9, Y)); col.push(t.r, t.g, t.b);
  }
  g.computeVertexNormals();
  g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  return paint(g, color);
}
/** Các mảnh của một đảo nhỏ kiểu hoạt hình (chưa gộp): thảm cỏ bo tròn có vạt rủ, thân đá, đồ trang trí; `bare`: chừa chỗ cho cây cỏ thật (props.grove). Bán kính `R`, tâm mặt cỏ ở gốc toạ độ. */
export function islet(seed: number, R: number, depth: number, decor: number, bare = false) {
  const q = rng(seed), s = q() * 6, n = Math.round(9 + q() * 4), edge = (a: number) => R * (1 + 0.1 * Math.sin(a * 2 + s) + 0.07 * Math.sin(a * 3 + s * 2)), b = R * 0.13, dark = C("#5c9a36"), light = C("#9bd257"), deep = C("#417a2c");
  const top = (r: number, a: number) => R * 0.13 * (1 - (r / edge(a)) ** 2) + R * 0.03 * Math.sin(r * 2.2 / R * 3 + a * 2);
  const cap = lathe(84, 15, (a, j) => {
    const e = edge(a) - b, y0 = top(e, a), c = new T.Color();
    if (j <= 7) { const r = (j / 7) * e; return [r, top(r, a), c.copy(light).lerp(dark, vn(Math.cos(a) * r * 1.3 / R * 3 + 9, Math.sin(a) * r * 1.3 / R * 3, seed) * 0.8)]; }
    if (j <= 11) { const t = ((j - 7) / 4) * (Math.PI / 2); return [e + Math.sin(t) * b, y0 - (1 - Math.cos(t)) * b, c.copy(light).lerp(dark, 0.3 + t * 0.3)]; }
    const L = R * (0.05 + 0.24 * drip(a, seed, n)), t = (j - 11) / 4;
    return t < 1 ? [e + b * (1 - 0.12 * t), y0 - b - L * t, c.copy(dark).lerp(deep, t * 0.8)] : [e * 0.94, y0 - b - L * 0.7, c.copy(deep)];
  }, 0);
  const parts = [paint(cap, "#fff"), paint(belly(seed, (a) => edge(a) * 0.95, () => -b * 0.8, depth, R * 0.42, 64, 18), "#fff")];
  const on = (r: number, a: number): [number, number, number] => [Math.cos(a) * r, top(r, a), Math.sin(a) * r];
  for (let i = 0; i < (bare ? 0 : Math.round(decor * 1.2)); i++) { // cây bông tròn
    const a = (i / Math.max(1, Math.round(decor * 1.2))) * 6.28 + q() * 1.2 + s, [x, y, z] = on(R * (0.22 + q() * 0.38), a), h = R * (0.34 + q() * 0.16), r = R * (0.17 + q() * 0.05), kind = ["#ff9fc2", "#7fce4a", "#4fae4c", "#ffb9d2"][(i + seed) % 4];
    parts.push(paint(new T.CylinderGeometry(R * 0.028, R * 0.05, h + r, 7).translate(x, y + (h + r) / 2 - 0.05 * R, z), "#7a4d38"), puff(x, y + h + r, z, r * 1.15, kind, seed + i));
    for (let j = 0; j < 3; j++) { const o = j * 2.1 + a; parts.push(puff(x + Math.cos(o) * r * 0.8, y + h + r * (0.55 + 0.3 * q()), z + Math.sin(o) * r * 0.8, r * (0.72 + q() * 0.2), kind, seed + i * 5 + j)); }
  }
  for (let i = 0; i < decor * 2; i++) { const a = q() * 6.28, [x, y, z] = on(R * (0.35 + q() * 0.45), a), r = R * (0.05 + q() * 0.05); parts.push(i % 3 ? puff(x, y + r * 0.4, z, r * 1.2, i % 2 ? "#6dbb45" : "#8fd052", seed + i) : paint(new T.SphereGeometry(r, 9, 7).scale(1.25, 0.8, 1).translate(x, y + r * 0.2, z), "#a9a3ab", 2)); } // bụi cỏ, hòn đá
  for (let i = 0; i < (bare ? 0 : decor * 5); i++) { const a = q() * 6.28, [x, y, z] = on(R * (0.15 + q() * 0.68), a), r = R * 0.022; parts.push(paint(new T.SphereGeometry(r, 6, 5).scale(1, 0.7, 1).translate(x, y + r * 1.6, z), ["#fff4c9", "#ffd257", "#ff9ec4", "#c9b2ff"][i % 4])); } // hoa
  return { parts, edge, top };
}
