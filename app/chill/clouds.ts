// Biển mây thể tích: dò tia qua một lớp mây 3D thật (dày mỏng, có khe hở nhìn xuống thế giới bên dưới), tính ở độ phân giải thấp rồi ghép lên cảnh theo độ sâu.
import * as T from "three";
import { FullScreenQuad, Pass } from "three/addons/postprocessing/Pass.js";
import { SKY_GLSL, mood } from "./sky.ts";
import { baked } from "./rock.ts";
import { WOLF } from "./map.ts";

/** Độ phủ mây nhìn từ trên xuống (0 trời quang, 1 dày); mặt đất bên dưới dùng lại để đổ bóng mây. */
export const COVER = `
  float cover(vec2 p) {
    float a = textureLod(uNoise, p * .0023 + uT * vec2(.0009, .0004), 0.).r, b = textureLod(uNoise, p * .0081 - uT * vec2(.0006, .0011), 0.).r, r = length(p);
    float m = a * .55 + b * .45 + .05 * smoothstep(120., 230., r) - .07 * smoothstep(75., 40., r); // quanh đảo thoáng hơn, xa dày dần
    m = smoothstep(.46, .66, m); return m * (2. - m); } // nở nhanh ở rìa cho cụm mây tròn vai, không nhọn như chóp nón
`;

/** Khối nhiễu 3D lặp liền mép: R bông to, G bông nhỏ. */
function puffs(gl: T.WebGLRenderer, n: number) {
  const target = new T.WebGL3DRenderTarget(n, n, n, { depthBuffer: false, format: T.RGBAFormat });
  Object.assign(target.texture, { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, wrapR: T.RepeatWrapping, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
  const mat = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { z: { value: 0 } }, vertexShader: "varying vec2 q; void main() { q = uv; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: `varying vec2 q; uniform float z;
    vec3 h(vec3 p) { p = fract(p * vec3(.1031, .1130, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
    float w(vec3 p, float n) { p *= n; vec3 i = floor(p), f = p - i; float d = 1.; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int k = -1; k <= 1; k++) { vec3 o = vec3(float(x), float(y), float(k)), r = o + h(mod(i + o, n) + 1.7) - f; d = min(d, dot(r, r)); } return 1. - sqrt(d); }
    void main() { vec3 p = vec3(q, z); gl_FragColor = vec4(w(p, 4.) * .62 + w(p, 8.) * .26 + w(p, 16.) * .12, w(p, 8.) * .6 + w(p, 16.) * .4, 0., 1.); }` });
  const quad = new FullScreenQuad(mat);
  for (let i = 0; i < n; i++) { mat.uniforms.z.value = (i + 0.5) / n; gl.setRenderTarget(target, i); quad.render(gl); }
  gl.setRenderTarget(null); quad.dispose(); mat.dispose();
  return target;
}

/** Vẽ cả cảnh: vật đặc trước, mây ở giữa, rồi khói, đốm sáng (lớp 1) sau cùng để mây xa không trùm lên chúng. */
export class CloudPass extends Pass {
  private noise: T.WebGL3DRenderTarget; private low = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false }); private march: FullScreenQuad; private blend: T.Mesh; private u; private scale: number;
  private scene: T.Scene; private cam: T.PerspectiveCamera;
  constructor(gl: T.WebGLRenderer, scene: T.Scene, cam: T.PerspectiveCamera, few: boolean) {
    super();
    this.scene = scene; this.cam = cam; this.scale = few ? 0.28 : 0.31; this.needsSwap = false;
    this.noise = puffs(gl, few ? 48 : 64);
    const u = this.u = { ...mood, ...baked, uPuff: { value: this.noise.texture }, tDepth: { value: null as T.Texture | null }, tCloud: { value: this.low.texture }, eye: { value: cam.position }, back: { value: new T.Matrix4() }, size: { value: new T.Vector2() }, near: { value: cam.near }, farZ: { value: cam.far } };
    const vertexShader = "varying vec2 q; void main() { q = uv; gl_Position = vec4(position.xy, 0., 1.); }", uniforms = u as unknown as Record<string, T.IUniform>;
    this.march = new FullScreenQuad(new T.ShaderMaterial({ uniforms, vertexShader, depthTest: false, depthWrite: false, blending: T.NoBlending, fragmentShader: `precision highp sampler3D;
      varying vec2 q; uniform sampler3D uPuff; uniform sampler2D tDepth, uNoise; uniform vec3 eye, lit, shade, low, mid, top, sun, disc; uniform mat4 back; uniform float uT, night, dusk;
      ${COVER} ${SKY_GLSL}
      const float Y0 = -50., Y1 = 58.;
      // tháp mây cao dựng ở vòng ngoài, chừa hướng trăng, sói và mặt trời lặn
      float tall(vec2 p) { float r = length(p); return smoothstep(105., 190., r) * smoothstep(.44, .82, textureLod(uNoise, p * .0044 + .31 + uT * .0005, 0.).r) * smoothstep(.93, .7, dot(p / r, vec2(${Math.sin(0.36).toFixed(4)}, ${(-Math.cos(0.36)).toFixed(4)}))) * smoothstep(.999, .97, dot(p / r, vec2(${Math.sin(WOLF.a).toFixed(4)}, ${(-Math.cos(WOLF.a)).toFixed(4)}))); }
      float thick(vec2 p) { return 31. + 89. * tall(p); }
      vec2 sway(vec3 p) { return p.xz + 8. * vec2(sin(p.y * .19 + p.z * .047), cos(p.y * .16 + p.x * .053)); } // xô ngang theo độ cao: thân mây cuộn chứ không thẳng tuột như cột
      float den(vec3 p, float cov, float T0, bool fine) {
        float t = (p.y - Y0) / T0; if (t <= 0. || t >= 1. || cov <= 0.) return 0.;
        vec3 s = p * .0125 + vec3(uT * .0022, -uT * .0009, uT * .0011);
        float n = textureLod(uPuff, s, 0.).r; if (fine) n = n * .66 + textureLod(uPuff, s * 3.1 + n * .12, 0.).g * .34;
        float d = cov * 1.12 - pow(t, 1.7) * 1.12 - (1. - n) * (.72 + .3 * smoothstep(-18., 10., p.y)) + .2; // càng lên cao càng thót lại thành chỏm bông
        return clamp(d * 5.5, 0., 1.) * smoothstep(0., .1, t - (1. - n) * .3); }
      void main() {
        vec4 f = back * vec4(q * 2. - 1., 1., 1.); vec3 d = normalize(f.xyz / f.w - eye);
        float z = textureLod(tDepth, q, 0.).r, reach = 420.;
        if (z < 1.) { vec4 h = back * vec4(vec3(q, z) * 2. - 1., 1.); reach = min(reach, distance(h.xyz / h.w, eye)); }
        float a = (Y0 - eye.y) / d.y, b = (Y1 - eye.y) / d.y, t0 = max(min(a, b), 0.), t1 = min(max(a, b), reach);
        gl_FragColor = vec4(0.); if (t1 <= t0) return;
        vec3 L = normalize(mix(mix(vec3(-.55, .62, .42), vec3(disc.x, .26, disc.z), dusk), vec3(.5, .5, -.6), night));
        float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), s = t0 + max(2., t0 * .015) * ign + .2, T1 = 1.; vec3 sum = vec3(0.); float seenAt = 0.;
        float toSun = max(dot(d, normalize(vec3(disc.x, .1, disc.z))), 0.), glow = pow(toSun, 9.);
        for (int i = 0; i < ${few ? 44 : 76}; i++) {
          if (s > t1 || T1 < .04) break;
          vec3 p = eye + d * s; float dt = max(1.3, s * .0155), r = length(p.xz);
          if (r > 400.) { s += dt * 3.; continue; }
          float cov = cover(sway(p)), T0 = thick(p.xz), t = (p.y - Y0) / T0;
          if (cov * 1.12 + .2 < pow(t, 1.7) * 1.12 + .1) { s += dt * 2.2; continue; } // chắc chắn trống: bước dài
          float k = den(p, cov, T0, true) * smoothstep(400., 330., r);
          if (k > .01) {
            float sh = den(p + L * 5., cov, T0, false) + den(p + L * 13., cov, T0, false) * 1.2;
            float light = exp(-sh * 1.4), h = clamp(t * 1.25, 0., 1.), powder = 1. - exp(-k * 3.);
            vec3 c = mix(shade * (.78 + .5 * h), lit * 1.04, clamp(light * (.55 + .45 * powder) * (.35 + .8 * h), 0., 1.));
            c += sun * (dusk * .85 + .1) * glow * light * (1. - night) * .8 + lit * light * h * .1;
            c = mix(c, c * vec3(.8, .88, 1.2), night * .45);
            float al = 1. - exp(-k * dt * .34); sum += T1 * al * c; seenAt += T1 * al * s; T1 *= 1. - al;
          }
          s += dt * (k > .01 ? .85 : 1.35);
        }
        float al = 1. - T1; if (al < .004) return;
        float haze = smoothstep(110., 400., seenAt / al) * .82; // xa thì tan vào màu trời
        gl_FragColor = vec4(mix(sum, skyAt(normalize(vec3(d.x, max(d.y, .0), d.z))) * al, haze), al);
      }` }));
    // ghép: lấy chín điểm thấp quanh đó, điểm nào khác độ sâu thì bỏ, nên mép đảo và cây không bị viền mây lem
    this.blend = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms, vertexShader, depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, fragmentShader: `
      varying vec2 q; uniform sampler2D tCloud, tDepth; uniform vec2 size; uniform float near, farZ;
      float far(vec2 p) { float z = textureLod(tDepth, p, 0.).r; return min(near * farZ / (farZ - z * (farZ - near)), 420.); }
      void main() {
        float z = far(q), W = 0.; vec4 c = vec4(0.); vec2 g = q * size - .5, i = floor(g - .5), f = g - i;
        for (int y = 0; y < 3; y++) for (int x = 0; x < 3; x++) { vec2 o = vec2(float(x), float(y)), p = (i + o + .5) / size, r = o - f; float w = exp(-dot(r, r) * .62) * (1e-4 + exp(-abs(far(p) - z) * 14. / z)); c += textureLod(tCloud, p, 0.) * w; W += w; }
        gl_FragColor = c / W; }` }));
    // nằm trong lượt vẽ lớp 1, trước mọi thứ khác: bớt được một lần giải khử răng cưa
    this.blend.layers.set(1); this.blend.renderOrder = -1e6; this.blend.frustumCulled = false; scene.add(this.blend);
  }
  setSize(w: number, h: number) { const a = Math.max(1, Math.round(w * this.scale)), b = Math.max(1, Math.round(h * this.scale)); this.low.setSize(a, b); this.u.size.value.set(a, b); }
  render(gl: T.WebGLRenderer, _write: T.WebGLRenderTarget, read: T.WebGLRenderTarget) {
    const { cam, scene, u } = this, auto = gl.autoClear;
    cam.layers.set(0);
    gl.setRenderTarget(read); gl.autoClear = true; gl.render(scene, cam);
    u.tDepth.value = read.depthTexture; u.back.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); u.farZ.value = cam.far;
    gl.setRenderTarget(this.low); this.march.render(gl);
    gl.autoClear = false;
    gl.setRenderTarget(read); cam.layers.set(1); scene.matrixWorldAutoUpdate = false; gl.render(scene, cam); scene.matrixWorldAutoUpdate = true;
    cam.layers.set(0); gl.autoClear = auto;
  }
  dispose() { this.noise.dispose(); this.low.dispose(); (this.march.material as T.Material).dispose(); this.march.dispose(); }
}
