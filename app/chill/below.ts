// Thế giới dưới mây: biển, bờ cát, đồng ruộng chia ô, rừng, sông, núi con, làng xóm lên đèn về đêm; nhìn thấy qua khe mây.
import * as T from "three";
import { COVER } from "./clouds.ts";
import { SKY_GLSL, mood } from "./sky.ts";
import { baked } from "./rock.ts";

export const GROUND = -124, SPAN = 860;

/** Thảm rừng quanh chân núi: núi và mặt đất cùng tô bằng hàm này nên không lộ đường giao. */
export const WOODS = `
  vec3 woods(vec2 p, vec3 L) { vec3 c = mix(vec3(.1, .27, .13), vec3(.28, .48, .2), smoothstep(.3, .72, texture2D(uNoise, p * .045).r * .6 + texture2D(uNoise, p * .19).g * .4)) * mix(shade * .95, lit * 1.12, .75);
    c *= 1. - .42 * cover(p + L.xz / L.y * 85.) * (1. - night); return mix(c, c * vec3(.3, .42, .85), night * .85); }`;

/** Bản đồ vẽ một lần: RGB màu đất (căn bậc hai), A độ cao; ảnh thứ hai R đèn làng, G nước. */
const LAND = (pass: number) => `
  vec3 cell(vec2 p) { vec2 i = floor(p), f = fract(p); float a = 9., b = 9.; vec2 id = vec2(0.);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)), r = o + vec2(h2(i + o), h2(i + o + 41.)) * .8 - f; float d = dot(r, r); if (d < a) { b = a; a = d; id = i + o; } else b = min(b, d); }
    return vec3(sqrt(b) - sqrt(a), h2(id + 7.), h2(id + 19.)); }
  void main() {
    vec2 u = q * 7. + 3.1; vec2 warp = vec2(fbm(u * .9, 999.), fbm(u * .9 + 17., 999.)) - .5;
    float h = fbm(u * .75 + warp * 1.5 + 2., 999.) + .05 * fbm(u * 9., 999.), sea = .475, up = h - sea;
    float mount = smoothstep(.12, .24, up) * (.35 + .65 * pow(1. - abs(fbm(u * 4. + warp, 999.) * 2. - 1.), 2.));
    float bed = abs(fbm(u * 1.15 + warp * .7 + 40., 999.) - .5), river = smoothstep(.0095, .0055, bed) * smoothstep(0., .02, up) * smoothstep(.2, .13, up);
    vec3 f = cell(q * 150. + warp * 3.), v = cell(q * 15.); float wood = smoothstep(.5, .58, fbm(u * 3.2 + 9., 999.)), farm = smoothstep(.02, .04, up) * smoothstep(.15, .11, up) * (1. - wood);
    vec3 c = mix(vec3(.36, .58, .24), vec3(.5, .68, .3), fbm(u * 5., 999.));
    vec3 crop = f.y < .25 ? vec3(.88, .75, .36) : f.y < .5 ? vec3(.62, .77, .33) : f.y < .72 ? vec3(.42, .64, .28) : f.y < .88 ? vec3(.74, .57, .36) : vec3(.93, .84, .5);
    crop *= .92 + .14 * step(.5, fract((f.z > .5 ? q.x : q.y) * 900.)); // luống cày
    c = mix(c, mix(vec3(.25, .43, .19), crop, smoothstep(.04, .11, f.x)), farm);
    c = mix(c, mix(vec3(.12, .32, .17), vec3(.24, .48, .22), smoothstep(.3, .7, vn(q * 420., 999.))), wood * smoothstep(.015, .03, up));
    c = mix(c, mix(vec3(.45, .4, .36), vec3(.66, .61, .55), vn(q * 160., 999.)), smoothstep(.3, .6, mount)); c = mix(c, vec3(.95, .97, 1.), smoothstep(.66, .82, mount));
    c = mix(vec3(.95, .87, .62), c, smoothstep(.006, .018, up));
    // làng: mái ngói cụm quanh tâm ô, gần sông hay ruộng, có đường nối
    float town = smoothstep(.35, .6, v.y) * smoothstep(.16, .5, v.x) * smoothstep(.02, .035, up) * smoothstep(.14, .1, up) * (1. - river);
    vec2 hp = q * 330., hi = floor(hp), hf = fract(hp) - .5; float roof = step(max(abs(hf.x), abs(hf.y) * 1.35), .3) * step(h2(hi + 3.), town * .8);
    vec3 tile = h2(hi) < .55 ? vec3(.85, .36, .24) : h2(hi) < .8 ? vec3(.93, .62, .32) : vec3(.95, .92, .84);
    float road = smoothstep(.028, .012, v.x) * smoothstep(.02, .03, up) * smoothstep(.16, .12, up);
    c = mix(c, vec3(.86, .77, .58), road * .85); c = mix(c, tile * (hf.y > 0. ? 1. : .78), roof);
    float wet = max(smoothstep(.006, -.002, up), river);
    vec3 deep = mix(vec3(.34, .78, .78), vec3(.07, .33, .56), smoothstep(0., -.1, up)); deep = mix(deep, vec3(.9, .98, .96), smoothstep(.016, .004, abs(up + .004 + .004 * vn(q * 300., 999.))) * .7);
    c = mix(c, mix(deep, vec3(.24, .6, .74), river), wet);
    ${pass ? "gl_FragColor = vec4(roof * step(.35, h2(hi + 11.)) + road * .7 * step(.93, h2(floor(q * 620.))), wet, 0., 1.);" : "gl_FragColor = vec4(sqrt(pow(c, vec3(2.2))), max(up, 0.) * 1.4 + mount * .5);"}
  }`;

export function below(bake: (w: number, h: number, body: string) => T.WebGLRenderTarget, few: boolean) {
  const n = few ? 1024 : 2048, map = bake(n, n, LAND(0)), info = bake(n, n, LAND(1)), grid = few ? 80 : 112;
  baked.uMap.value = map.texture;
  const mesh = new T.Mesh(new T.PlaneGeometry(SPAN, SPAN, grid, grid).rotateX(-Math.PI / 2), new T.ShaderMaterial({
    uniforms: { ...mood, ...baked, uInfo: { value: info.texture } } as unknown as Record<string, T.IUniform>,
    vertexShader: "uniform sampler2D uMap; varying vec2 q; varying vec3 w; void main() { q = uv; vec3 p = position; p.y = textureLod(uMap, uv, 2.).a * 46.; vec4 v = modelMatrix * vec4(p, 1.); w = v.xyz; gl_Position = projectionMatrix * viewMatrix * v; }",
    fragmentShader: `uniform sampler2D uMap, uInfo, uNoise, uFoot; uniform float uT, night, dusk; uniform vec3 lit, shade, sun, disc, low, mid, top; varying vec2 q; varying vec3 w; ${COVER} ${SKY_GLSL} ${WOODS}
      void main() {
        vec4 m = texture2D(uMap, q); vec2 e = vec2(${(1.5 / n).toFixed(7)}, 0.), k = texture2D(uInfo, q).rg;
        vec3 N = normalize(vec3(texture2D(uMap, q - e).a - texture2D(uMap, q + e).a, .055, texture2D(uMap, q + e.yx).a - texture2D(uMap, q - e.yx).a)), V = normalize(cameraPosition - w), D = normalize(vec3(disc.x, max(disc.y, .16), disc.z));
        vec3 L = normalize(mix(vec3(-.55, .7, .42), D, dusk));
        vec3 c = m.rgb * m.rgb * mix(shade * .95, lit * 1.12, smoothstep(.25, .95, dot(N, L) * .5 + .5));
        // nước: ánh trời và vệt nắng lấp lánh
        float wave = texture2D(uNoise, w.xz * .06 + uT * .012).g - texture2D(uNoise, w.xz * .043 - uT * .01).b; vec3 W = normalize(vec3(wave * .12, 1., -wave * .1));
        c = mix(c, c * .75 + skyAt(reflect(-V, W)) * (.22 + .3 * dusk) + sun * pow(max(dot(reflect(-V, W), D), 0.), 140.) * .4 * (1. - night), k.g);
        c *= 1. - .42 * cover(w.xz + L.xz / L.y * 85.) * (1. - night); // bóng mây trôi trên đồng
        c = mix(c, c * vec3(.3, .42, .85) * (1. - .45 * smoothstep(.25, .6, m.r * m.r) * (1. - k.r)), night * .85); // đêm: đường, bãi cát chìm xuống, chỉ còn đèn
        // chân núi: trên đất là rừng thưa dần, trên nước là dải bọt mềm ôm bờ
        float near = textureLod(uFoot, q, 1.5).r - w.y, n = texture2D(uNoise, w.xz * .03 + uT * .004).g, tree = smoothstep(-13., -2., max(near, textureLod(uFoot, q, 4.).r - w.y) + (texture2D(uNoise, w.xz * .11).r - .5) * 9.) * smoothstep(.36, .2, m.a); // lên tới sườn đá, tuyết thì thôi
        c = mix(c, woods(w.xz, L), tree * (1. - k.g)); k.r *= 1. - tree;
        c = mix(c, mix(lit, lit * vec3(.3, .42, .8), night * .8), smoothstep(-5., 1., near + (n - .55) * 9.) * k.g * .7);
        c += vec3(1., .68, .3) * k.r * (night * 2.4 + dusk * .5);
        c = mix(vec3(dot(c, vec3(.3, .6, .1))), c, 1. + .3 * dusk); float r = length(w.xz), haze = clamp(.08 * (1. - dusk) + smoothstep(140., 600., distance(w, cameraPosition)) * (.7 - .22 * dusk) + smoothstep(240., 420., r), 0., 1.);
        gl_FragColor = vec4(mix(c, skyAt(normalize(vec3(-V.x, .0, -V.z))), haze), 1.);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.position.y = GROUND; mesh.frustumCulled = false;
  return { mesh, dispose() { map.dispose(); info.dispose(); } };
}
