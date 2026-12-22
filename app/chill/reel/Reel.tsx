"use client";
// Phú nhảy dancesport trên sân khấu 3D, dựng theo thời gian t (giây) để chụp từng khung hình: window.renderFrame(t).
// Vòng lặp khít sau LOOP giây (mọi chuyển động đều tuần hoàn theo LOOP).
import { useEffect, useRef } from "react";
import * as T from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { chibi, dance } from "../props.ts";

const LOOP = 6.4, BEATS = 16, W = 720, H = 900;
const gradient = (stops: [number, string][]) => {
  const c = document.createElement("canvas"), x = c.getContext("2d")!;
  c.width = 4; c.height = 512;
  const g = x.createLinearGradient(0, 0, 0, 512);
  stops.forEach(([p, col]) => g.addColorStop(p, col));
  x.fillStyle = g; x.fillRect(0, 0, 4, 512);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  return t;
};
const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; })();

export default function Reel() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const gl = new T.WebGLRenderer({ canvas: ref.current!, antialias: true, preserveDrawingBuffer: true });
    gl.setPixelRatio(1); gl.setSize(W, H, false);
    gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
    gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.2;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, W / H, 0.1, 120);
    scene.background = gradient([[0, "#ffe7b8"], [0.55, "#f9b57a"], [1, "#a84a5a"]]);
    scene.fog = new T.Fog("#f2a074", 22, 52);

    scene.add(new T.HemisphereLight("#fff0d6", "#b0583e", 0.85));
    const key = new T.SpotLight("#fff1cf", 40, 40, 0.5, 0.6, 1.2); key.position.set(2.5, 9, 4.5); key.target.position.set(0, 1, 0);
    key.castShadow = true; key.shadow.mapSize.setScalar(2048); key.shadow.bias = -0.0004; key.shadow.radius = 4;
    const rim = new T.SpotLight("#7fd3ee", 22, 40, 0.7, 0.8, 1.2); rim.position.set(-5, 5, -5); rim.target.position.set(0, 1.2, 0);
    const warm = new T.PointLight("#ff8a4c", 6, 14, 1.6); warm.position.set(3.4, 1.2, 2.6);
    scene.add(key, key.target, rim, rim.target, warm);

    // sân khấu tròn: thảm cam, viền sáng, vòng đèn
    const stage = new T.Group(); scene.add(stage);
    const disc = new T.Mesh(new T.CylinderGeometry(2.5, 2.7, 0.3, 80), new T.MeshStandardMaterial({ color: "#d9603f", roughness: 0.55 })); disc.position.y = -0.15; disc.receiveShadow = true; stage.add(disc);
    const top = new T.Mesh(new T.CylinderGeometry(2.2, 2.2, 0.02, 80), new T.MeshStandardMaterial({ color: "#f08a5d", roughness: 0.4 })); top.position.y = 0.01; top.receiveShadow = true; stage.add(top);
    const ring = new T.Mesh(new T.TorusGeometry(2.55, 0.05, 12, 120), new T.MeshBasicMaterial({ color: "#ffe9a8" })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.0; stage.add(ring);
    const bulbs: T.Mesh[] = [];
    for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, b = new T.Mesh(new T.SphereGeometry(0.06, 12, 8), new T.MeshBasicMaterial({ color: "#fff2b8" })); b.position.set(Math.cos(a) * 2.55, 0.02, Math.sin(a) * 2.55); stage.add(b); bulbs.push(b); }
    // vòm hoa giấy phía sau
    const arch = new T.Mesh(new T.TorusGeometry(3.3, 0.14, 16, 120, Math.PI), new T.MeshStandardMaterial({ color: "#f69322", roughness: 0.5 })); arch.position.set(0, 0, -3.2); arch.castShadow = true; scene.add(arch);
    for (let i = 0; i < 26; i++) { const a = (i / 25) * Math.PI, b = new T.Mesh(new T.SphereGeometry(0.075, 12, 8), new T.MeshBasicMaterial({ color: ["#fff2b8", "#ff8fa8", "#7cc6d8"][i % 3] })); b.position.set(Math.cos(a) * 3.3, Math.sin(a) * 3.3, -3.1); scene.add(b); bulbs.push(b); }
    // chùm sáng
    const beam = new T.Mesh(new T.CylinderGeometry(0.4, 2.4, 9, 48, 1, true).translate(0, 4.5, 0), new T.MeshBasicMaterial({ map: gradient([[0, "rgba(255,244,200,0)"], [1, "rgba(255,244,200,.1)"]]), transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.BackSide }));
    beam.position.y = 0; scene.add(beam);
    // bokeh phía xa
    const bokeh = Array.from({ length: 28 }, () => { const m = new T.Mesh(new T.CircleGeometry(1, 28), new T.MeshBasicMaterial({ color: ["#fff3c0", "#ffc4a0", "#ff9fb4", "#bfe9f4"][Math.floor(rnd() * 4)], transparent: true, opacity: 0.22 + rnd() * 0.25, depthWrite: false, blending: T.AdditiveBlending })); m.scale.setScalar(0.2 + rnd() * 0.45); m.position.set((rnd() - 0.5) * 16, rnd() * 7, -9 - rnd() * 4); m.userData = { x: m.position.x, y: m.position.y, ph: rnd(), r: 0.2 + rnd() * 0.4 }; scene.add(m); return m; });
    // hoa giấy rơi (tuần hoàn theo LOOP)
    const N = 170, conf = new T.InstancedMesh(new T.PlaneGeometry(0.1, 0.16), new T.MeshBasicMaterial({ side: T.DoubleSide }), N);
    const cdata = Array.from({ length: N }, (_, i) => ({ r: 1 + rnd() * 4.2, a: rnd() * 6.28, ph: rnd(), cyc: 1 + (i % 2), sp: 1 + Math.floor(rnd() * 3), sw: rnd() * 6.28 }));
    cdata.forEach((_, i) => conf.setColorAt(i, new T.Color(["#f69322", "#ffd65a", "#ff8fa8", "#7cc6d8", "#8fd06a", "#fff"][i % 6])));
    scene.add(conf);

    // logo UTT phát sáng sau lưng, giữa vòm
    const lc = document.createElement("canvas"), lx = lc.getContext("2d")!; lc.width = 800; lc.height = 376;
    lx.scale(8, 8); lx.fillStyle = "#fff";
    ["M21,0H33V10L50,14L67,10V0H79V13L50,19.5L21,13Z", "M0,32Q30,17 50,24Q70,17 100,32V46Q88,37 79,34V47H67V30Q58,28 50,30Q42,28 33,30V47H21V34Q12,37 0,46Z"].forEach((d) => lx.fill(new Path2D(d)));
    const logo = new T.Mesh(new T.PlaneGeometry(2.3, 1.08), new T.MeshBasicMaterial({ map: new T.CanvasTexture(lc), color: "#f69322", transparent: true, opacity: 1, depthWrite: false, fog: false }));
    logo.position.set(0, 4.45, -3.3); scene.add(logo);

    const phu = chibi({ hair: "#2E211A", shirt: "#28304f", pants: "#28304f", gown: true });
    phu.root.scale.setScalar(1.75); phu.root.position.y = 0.02;
    phu.root.traverse((o) => { if ((o as T.Mesh).isMesh) (o as T.Mesh).castShadow = true; });
    scene.add(phu.root);

    const comp = new EffectComposer(gl); comp.setSize(W, H);
    comp.addPass(new RenderPass(scene, cam));
    comp.addPass(new UnrealBloomPass(new T.Vector2(W, H), 0.22, 0.5, 0.92));
    comp.addPass(new OutputPass());

    const dummy = new T.Object3D(), TAU = Math.PI * 2;
    const frame = (t: number) => {
      const u = (t % LOOP) / LOOP, b = u * BEATS;
      dance(phu, b);
      // thêm độ mềm: thân nhún theo nhịp, đầu và tay trễ nhẹ phía sau thân
      const bounce = Math.abs(Math.sin(b * Math.PI)); phu.body.scale.set(1 + bounce * 0.025, 1 - bounce * 0.03, 1 + bounce * 0.025);
      phu.root.position.x = Math.sin(u * TAU * 2) * 0.3; phu.root.rotation.z = Math.sin(b * Math.PI) * 0.035; // lướt ngang sân khấu, lắc hông
      logo.scale.setScalar(1 + Math.sin(u * TAU * 4) * 0.02);
      phu.root.position.y = 0.02 + Math.max(0, Math.sin(b * Math.PI * 2 - 0.6)) * 0.035;
      phu.head.rotation.x += Math.sin(u * TAU * 4 - 0.7) * 0.05;
      phu.arms.forEach((a, i) => { a.rotation.x += Math.sin(u * TAU * 4 + i) * 0.1; });
      bulbs.forEach((m, i) => ((m.material as T.MeshBasicMaterial).color.setScalar(0.65 + 0.35 * Math.sin(u * TAU * 4 + i * 0.7)).multiply(new T.Color(i % 3 ? "#fff2b8" : "#ffd0a0"))));
      // máy quay: quanh sân khấu chậm, đẩy vào rồi lùi ra, khớp vòng lặp
      const az = Math.sin(u * TAU) * 0.42, r = 12.8 - Math.sin(u * TAU * 2 - 1) * 0.9, h = 1.9 + Math.sin(u * TAU + 0.8) * 0.28;
      cam.position.set(Math.sin(az) * r, h, Math.cos(az) * r); cam.lookAt(0, 1.75 + Math.sin(u * TAU * 2) * 0.03, 0);
      beam.rotation.y = u * TAU; beam.scale.setScalar(1 + Math.sin(u * TAU * 4) * 0.03);
      bokeh.forEach((m) => { const d = m.userData; m.position.set(d.x + Math.sin(u * TAU + d.ph * 6.28) * d.r, d.y + Math.cos(u * TAU + d.ph * 6.28) * d.r, m.position.z); });
      cdata.forEach((c, i) => {
        const f = (c.ph + u * c.sp) % 1, y = 7.5 - f * 8, a = c.a + Math.sin(u * TAU * c.cyc + c.sw) * 0.4;
        dummy.position.set(Math.cos(a) * c.r, y, Math.sin(a) * c.r - 0.6); dummy.rotation.set(u * TAU * c.cyc * 2 + i, u * TAU * c.cyc + c.sw, 0); dummy.updateMatrix(); conf.setMatrixAt(i, dummy.matrix);
      });
      conf.instanceMatrix.needsUpdate = true;
      comp.render();
    };
    Object.assign(window, { renderFrame: frame, REEL: { LOOP, W, H }, reelReady: true });
    frame(0);
    return () => { comp.dispose(); gl.dispose(); };
  }, []);
  return <canvas ref={ref} width={W} height={H} style={{ width: W, height: H, display: "block" }} />;
}
