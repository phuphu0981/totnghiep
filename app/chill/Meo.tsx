"use client";
// Mèo Mỡ vác bảng gỗ khắc tên khách ra đập lên chữ "Người giấu tên" rồi đứng đỡ cho bảng khỏi rơi.
// Kịch bản theo giây nằm ở meo.ts; ở đây chỉ vẽ con mèo bằng SVG và đặt từng bộ phận theo tư thế.
import { useEffect, useRef } from "react";
import { sfx, unlock } from "../sound.ts";
import { ANON, say, type Cast } from "./guest.ts";
import { AT, CUES, HOLD, pose, type Pose } from "./meo.ts";
import css from "./chill.module.css";

const INK = "#4a2c1d", FUR = "#ffb35c", DARK = "#ee8a2f", CREAM = "#fff4e0", PINK = "#ff9c9c";
const VIEW = 120, REACH = 108, GRIP = 38, HAND = 19; // khung SVG; tầm với tới mép bảng; tâm mèo cách đầu phải bảng; hai tay cách tâm
const rad = Math.PI / 180;
const DELAY = 2.3, PATIENCE = 6; // chờ thiệp trải xong; chờ đảo 3D dựng xong nhưng không quá mấy giây (lúc đang dựng thì máy giật)
const EYES = ["open", "happy", "squeeze", "wide", "fierce"] as const, MOUTHS = ["w", "o", "smile", "grit"] as const;

export default function Meo({ who, name, busy }: { who: Cast; name: string; busy: boolean }) {
  const root = useRef<HTMLSpanElement>(null), parts = useRef<Record<string, SVGElement | HTMLElement>>({}), poke = useRef(() => {}), wait = useRef(busy);
  const r = (k: string) => (el: SVGElement | HTMLElement | null) => { if (el) parts.current[k] = el; };
  useEffect(() => { wait.current = busy; }, [busy]);

  useEffect(() => {
    const sign = root.current!, el = parts.current, page = sign.closest("article")!, sheet = page.parentElement!, stage = sheet.querySelector("aside");
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches, chars = [...sign.querySelectorAll<HTMLElement>("[data-char]")];
    let W = 1, H = 1, s = 1, edge = 120, roof = -999, wall = 0, over = 0, words = "", bw = 0, bh = 0;
    let clock = 0, t = still ? HOLD : -1, poked = Infinity, last = 0, id = 0;
    const put = (k: string, tf: string) => el[k].setAttribute("transform", tf);
    const show = (k: string, on: boolean) => { el[k].style.display = on ? "" : "none"; };

    const measure = () => {
      const z = sign.getBoundingClientRect().width / sign.offsetWidth || 1; // thiệp có thể đang bị zoom
      W = sign.offsetWidth; H = sign.offsetHeight; s = parseFloat(getComputedStyle(sign).getPropertyValue("--s")) || 1;
      const box = sign.getBoundingClientRect(), home = box.right - GRIP * s * z, feet = box.bottom + REACH * s * z, a = stage?.getBoundingClientRect(), b = sheet.getBoundingClientRect();
      const beside = a && a.width && a.left > home && a.top < feet && a.bottom > feet; // khung video nằm bên phải thì mèo nấp sau khung, không thì nấp ngoài mép giấy
      wall = (sign.closest("h2")!.getBoundingClientRect().right - box.left) / z + 16; // đứng giữ bảng thì lời nói nằm trong cột của mình, không che ngày giờ
      over = (sign.closest("h2")!.previousElementSibling as HTMLElement).offsetHeight; // lời nói nằm trên dòng "Trân trọng kính mời", không đè lên
      roof = (b.top - box.top) / z + 6;
      edge = ((beside ? a.left : b.right) - home) / z / s;
    };

    const draw = () => {
      const p: Pose = pose(Math.max(0, t), edge, poked), X = W - GRIP * s, Y = H + REACH * s; // chỗ mèo đứng
      sign.dataset.on = t > 0 ? "1" : "0";
      // bảng gỗ: trước cú đập quay quanh tay nắm, sau cú đập quay quanh đinh trái
      const b = p.board, before = p.hit < 0, px = before ? X : 16, py = before ? H : H / 2;
      const ang = before ? b.swing : (Math.asin(Math.min(0.9, (b.drop * s) / (W - 16))) / rad) + b.squash * 1.6;
      const kx = b.size * (1 + b.squash * 0.05), ky = b.size * (1 - b.squash * 0.12), c = Math.cos(ang * rad), n = Math.sin(ang * rad), tx = b.x * s, ty = b.y * s;
      const onBoard = (x: number, y: number): [number, number] => { const u = (x - px) * kx, v = (y - py) * ky; return [px + tx + u * c - v * n, py + ty + u * n + v * c]; };
      el.board.style.visibility = b.on ? "visible" : "hidden";
      el.board.style.transformOrigin = `${px}px ${py}px`;
      el.board.style.transform = `translate(${tx}px, ${ty}px) rotate(${ang}deg) scale(${kx}, ${ky})`;
      el.nail.style.opacity = p.nail < 0 ? "1" : "0";

      // mèo: cả người co giãn quanh hai bàn chân, tay thì nối từ vai tới chỗ bám nên không bao giờ rời bảng
      const cr = Math.cos(p.rot * rad), sr = Math.sin(p.rot * rad);
      const body = (x: number, y: number): [number, number] => { const u = x * p.sx, v = y * p.sy; return [p.x + u * cr - v * sr, p.y + u * sr + v * cr]; };
      const local = ([x, y]: [number, number]): [number, number] => [(x - X) / s, (y - Y) / s];
      put("cat", `translate(${X} ${Y}) scale(${s})`);
      const whole = `translate(${p.x} ${p.y}) rotate(${p.rot}) scale(${p.sx} ${p.sy})`;
      put("body", whole); put("top", whole);
      put("tail", `rotate(${p.tail} 17 -12)`);
      p.feet.forEach(([x, y], i) => put(`foot${i}`, `translate(${x} ${y})`));
      put("head", `translate(${p.head.x} ${p.head.y}) rotate(${p.head.rot} 0 -36)`);
      put("earL", `rotate(${-p.ears} -19 -76)`); put("earR", `rotate(${p.ears} 19 -76)`);
      [-1, 1].forEach((side, i) => {
        const from = body(side * 16, -34), free = body(...p.paws[i]), held = local(onBoard(X + side * HAND * s, H - 2)), to = [0, 1].map((k) => free[k] + (held[k] - free[k]) * p.grab);
        const far = Math.hypot(to[0] - from[0], to[1] - from[1]), up = Math.min(1, Math.max(0, (from[1] - to[1]) / 60)), bend = 8 + up * 22 + Math.max(0, 20 - far) * 0.4;
        const d = `M${from[0]} ${from[1]} Q${(from[0] + to[0]) / 2 + side * bend} ${(from[1] + to[1]) / 2 + 4} ${to[0]} ${to[1]}`;
        el[`arm${i}`].setAttribute("d", d); el[`fur${i}`].setAttribute("d", d);
        put(`paw${i}`, `translate(${to[0]} ${to[1]}) rotate(${side * 8 * p.grab})`);
      });
      EYES.forEach((k) => show(`eyes-${k}`, p.eyes === k)); MOUTHS.forEach((k) => show(`mouth-${k}`, p.mouth === k));
      put("eyes-open", `translate(${p.look[0]} ${p.look[1]}) translate(0 -57) scale(1 ${Math.max(0.08, p.lid)}) translate(0 57)`);
      put("pupils", `translate(${p.look[0]} ${p.look[1]})`);
      el.blush.style.opacity = String(p.blush);
      show("sweat", p.sweat >= 0); put("sweat", `translate(${34 + p.sweat * 9} ${-74 + p.sweat * p.sweat * 34}) scale(${0.7 + p.sweat * 0.4})`); el.sweat.style.opacity = String(p.sweat < 0.7 ? 1 : (1 - p.sweat) * 3.3);
      put("shade", `translate(${p.x} 1) scale(${Math.max(0.5, 1 + p.y / 90)})`);

      // chữ cũ vỡ tung, sao nổ, bụi, tiếng "BỤP!"
      const h = p.hit; el.old.style.display = h < 0.85 ? "" : "none"; // bay xong thì bỏ hẳn, kẻo chữ vô hình rơi mãi làm thiệp cuộn dài ra
      if (h < 0.85)       chars.forEach((ch, i) => {
        if (h < 0) { ch.style.transform = ""; ch.style.opacity = "1"; return; }
        const k = i - (chars.length - 1) / 2, vx = k * 46 + ((i * 53) % 40) - 20, vy = -230 - ((i * 71) % 130);
        ch.style.transform = `translate(${vx * h}px, ${vy * h + 620 * h * h}px) rotate(${(((i * 97) % 500) - 250) * h}deg)`; ch.style.opacity = String(Math.max(0, 1 - h / 0.85));
      });
      const boom = h >= 0 && h < 0.5; show("burst", boom); show("dust", h >= 0 && h < 0.8); show("bam", h >= 0 && h < 0.85);
      if (boom) { const g = 1 - (1 - h / 0.5) ** 3; put("burst", `translate(${W / 2} ${H / 2}) scale(${(W / 200) * (0.75 + g * 0.45)} ${(H / 62) * (0.8 + g * 0.55)}) rotate(${g * 5})`); el.burst.style.opacity = String(Math.min(1, (1 - h / 0.5) * 2)); }
      if (h >= 0 && h < 0.8) [...el.dust.children].forEach((d, i) => { const g = 1 - (1 - h / 0.8) ** 3, side = i % 2 ? 1 : -1, lane = Math.floor(i / 2); d.setAttribute("transform", `translate(${W / 2 + side * (W / 2 - 14 + g * (14 + lane * 13))} ${H - 4 - lane * 9 - g * (8 + lane * 7)}) scale(${(0.5 + g) * (1 - lane * 0.16)})`); (d as SVGElement).style.opacity = String(1 - h / 0.8); });
      if (h >= 0 && h < 0.85) { const g = Math.min(1, h / 0.12); put("bam", `translate(${W * 0.2} ${-12 - h * 10}) rotate(-12) scale(${(1.5 - g * 0.5) * s})`); el.bam.style.opacity = String(Math.min(1, (0.85 - h) * 5)); }
      page.style.translate = h >= 0 && h < 0.45 ? `${Math.sin(h * 90) * 5 * (1 - h / 0.45)}px ${Math.cos(h * 75) * 7 * (1 - h / 0.45)}px` : "";
      // đinh văng
      const u = p.nail, fly = u >= 0 && u < 0.9; show("pin", fly);
      if (fly) { put("pin", `translate(${W - 14 + 70 * u} ${H / 2 - 190 * u + 420 * u * u}) rotate(${u * 900})`); el.pin.style.opacity = String(Math.min(1, (0.9 - u) * 4)); }

      // bong bóng lời: neo trên đầu mèo (hoặc trên bảng), không tràn qua mép
      const line = still || t <= 0 ? "" : p.say;
      if (line !== words) { words = line; if (line) { el.text.textContent = say(who, line); ({ offsetWidth: bw, offsetHeight: bh } = el.say as HTMLElement); el.say.dataset.on = "1"; } else delete el.say.dataset.on; }
      if (line) {
        const cx = X + p.x * s, limit = Math.min(X + edge * s - 8, p.hit > 0 ? wall : Infinity), left = Math.max(-X, Math.min(cx - 12, limit - bw)), top = Math.max(roof, (p.hit > 0 ? 2 - over : Y - 112 * s) - bh - 10);
        el.say.style.transform = `translate(${left}px, ${top}px)`; el.say.style.setProperty("--tip", `${Math.min(bw - 20, Math.max(14, cx - left + 4))}px`);
      }
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0), old = t; // khung hình đứng lâu thì kịch bản đứng theo, không nhảy cóc qua cú đập
      last = now; clock += dt;
      if (t >= 0) t += dt; else if (clock > DELAY && (!wait.current || clock > PATIENCE)) t = 0;
      poked += dt;
      if (navigator.userActivation?.hasBeenActive) for (const [at, snd] of CUES) if (old < at && t >= at) { unlock(); sfx[snd](); }
      draw(); id = requestAnimationFrame(loop);
    };
    poke.current = () => { if (still || t < AT.hold || poked < 1.5) return; poked = 0; unlock(); sfx.meow(); };
    // chỉ chạy khi nhìn thấy: đóng thiệp thì dừng, mở lại thì diễn tiếp chỗ đang dở
    const eye = new IntersectionObserver(([e]) => { cancelAnimationFrame(id); if (!e.isIntersecting) return; measure(); draw(); if (!still) { last = performance.now(); id = requestAnimationFrame(loop); } });
    const size = new ResizeObserver(() => { if (sign.offsetWidth) { measure(); draw(); } });
    eye.observe(sign); size.observe(sign); size.observe(sheet);
    return () => { cancelAnimationFrame(id); eye.disconnect(); size.disconnect(); page.style.translate = ""; };
  }, [who]);

  const ear = (side: 1 | -1) => <g ref={r(side < 0 ? "earL" : "earR")}><path d={`M${side * 29} -70 Q${side * 33} -96 ${side * 27} -102 Q${side * 13} -97 ${side * 7} -83Z`} fill={FUR} /><path d={`M${side * 25} -78 Q${side * 28} -92 ${side * 25} -95 Q${side * 17} -91 ${side * 14} -84Z`} fill={PINK} stroke="none" /></g>;
  return (
    <span ref={root} className={css.plank} data-long={name.length > 22 || undefined}>
      <svg className={css.fx} aria-hidden>
        <g ref={r("burst")} style={{ display: "none" }}><path d={STAR} fill="#ffd65a" stroke={INK} strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" /><path d={STAR} transform="scale(.82)" fill="#fff8df" /></g>
      </svg>
      <span ref={r("old")} className={css.anon} aria-hidden>{[...ANON].map((c, i) => <i key={i} data-char>{c === " " ? "\u00a0" : c}</i>)}</span>
      <span ref={r("board")} className={css.board}>
        <svg className={css.wood} viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden>
          <defs><linearGradient id="go" x2="0" y2="1"><stop offset="0" stopColor="#dda05c" /><stop offset=".5" stopColor="#c98544" /><stop offset="1" stopColor="#ad6a31" /></linearGradient></defs>
          <path d="M4 4 L60 2 L118 4 L196 2 L198 16 L194 24 L199 34 L196 58 L140 56 L72 59 L3 57 L1 42 L5 33 L1 22Z" fill="url(#go)" stroke={INK} strokeWidth="3" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          <path d="M5 6 L60 4.4 L118 6.4 L195 4.4" fill="none" stroke="#f3c78b" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
          <g fill="none" stroke="#8f5423" strokeWidth="1.6" strokeLinecap="round" opacity=".55">{["M10 15 Q50 10 92 15 T188 13", "M22 25 Q34 18 46 25 T84 24", "M120 26 Q150 21 192 27", "M7 38 Q60 43 110 37 T190 41", "M16 49 Q50 45 86 50 T186 49", "M27 25 Q34 22 41 25 Q34 28 27 25"].map((d) => <path key={d} d={d} vectorEffect="non-scaling-stroke" />)}</g>
          <path d="M150 2.6 L153 12 L150.5 18 M58 58 L55 50 L57 46" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <b>{name}</b>
        <i className={css.nail} /><i ref={r("nail")} className={css.nail} data-side="r" />
      </span>
      <svg className={css.fx} aria-hidden>
        <g ref={r("dust")} style={{ display: "none" }} fill="#fff6e2" stroke={INK} strokeWidth="1.6">{Array.from({ length: 8 }, (_, i) => <path key={i} d="M-11 5 Q-16 -3 -8 -6 Q-5 -13 2 -9 Q10 -11 10 -4 Q16 1 10 6 Q0 10 -11 5Z" />)}</g>
        <g ref={r("cat")} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round">
          <ellipse ref={r("shade")} rx="30" ry="4.5" fill="rgba(110, 66, 24, .22)" stroke="none" />
          <g ref={r("body")}>
            <g ref={r("tail")} fill="none"><path d="M17 -12 Q42 -8 41 -30 Q40 -44 49 -46" strokeWidth="13.5" /><path d="M17 -12 Q42 -8 41 -30 Q40 -44 49 -46" stroke={FUR} strokeWidth="8.6" /><path d="M41.4 -33 Q41 -43.5 49 -46" stroke={DARK} strokeWidth="8.6" /></g>
            <g ref={r("foot0")}><ellipse cx="-12" cy="-5" rx="10" ry="6.4" fill={CREAM} /><path d="M-15 -3 v3 M-10 -3 v3" strokeWidth="1.6" /></g>
            <g ref={r("foot1")}><ellipse cx="12" cy="-5" rx="10" ry="6.4" fill={CREAM} /><path d="M15 -3 v3 M10 -3 v3" strokeWidth="1.6" /></g>
            <path d="M-15 -42 Q-27 -22 -23 -10 Q-19 -4 0 -4 Q19 -4 23 -10 Q27 -22 15 -42Z" fill={FUR} />
            <ellipse cx="0" cy="-18" rx="13" ry="12" fill={CREAM} stroke="none" />
            <path d="M-23.5 -22 l7 1 M-23.6 -15 l6 0 M23.5 -22 l-7 1 M23.6 -15 l-6 0" stroke={DARK} strokeWidth="3.4" />
          </g>
          {[0, 1].map((i) => <g key={i} fill="none"><path ref={r(`arm${i}`)} strokeWidth="13.5" /><path ref={r(`fur${i}`)} stroke={FUR} strokeWidth="8.6" /></g>)}
          <g ref={r("top")}>
            <path d="M-15 -37 Q0 -29 15 -37 L13 -31 Q8 -28.5 5 -29 L0 -19 L-5 -29 Q-8 -28.5 -13 -31Z" fill="#28304f" />
            <circle cx="0" cy="-28" r="4.2" fill="#ffd65a" strokeWidth="1.8" /><path d="M0 -27 v2.4" strokeWidth="1.5" />
            <g ref={r("head")}>
              {ear(-1)}{ear(1)}
              <path d="M0 -86 Q27 -87 33 -64 Q37 -40 18 -35 Q0 -31.5 -18 -35 Q-37 -40 -33 -64 Q-27 -87 0 -86Z" fill={FUR} />
              <path d="M0 -85 v11 M-9 -84 l1.6 8 M9 -84 l-1.6 8 M-33 -58 l7 1.4 M-33.6 -51 l6.4 0 M33 -58 l-7 1.4 M33.6 -51 l-6.4 0" stroke={DARK} strokeWidth="3.8" />
              <path d="M0 -51 Q9 -55 15.5 -48 Q19 -39 9 -36 Q0 -33.6 -9 -36 Q-19 -39 -15.5 -48 Q-9 -55 0 -51Z" fill={CREAM} stroke="none" />
              <g ref={r("blush")} fill="#ff7f7f" stroke="none"><ellipse cx="-23" cy="-46" rx="5.4" ry="3.4" /><ellipse cx="23" cy="-46" rx="5.4" ry="3.4" /></g>
              <g ref={r("eyes-open")} stroke="none">{[-13, 13].map((x) => <g key={x}><ellipse cx={x} cy="-57" rx="6.4" ry="8" fill="#2e1a14" /><ellipse cx={x} cy="-53" rx="4.2" ry="3" fill="#8a4b25" /><circle cx={x + 2.2} cy="-60.4" r="2.7" fill="#fff" /><circle cx={x - 2.4} cy="-54.6" r="1.2" fill="#fff" /></g>)}</g>
              <g ref={r("eyes-happy")} fill="none" strokeWidth="3" style={{ display: "none" }}><path d="M-19.5 -54 Q-13 -64 -6.5 -54 M6.5 -54 Q13 -64 19.5 -54" /></g>
              <g ref={r("eyes-squeeze")} fill="none" strokeWidth="3" style={{ display: "none" }}><path d="M-19 -63 L-7 -57 L-19 -51.5 M19 -63 L7 -57 L19 -51.5" /></g>
              <g ref={r("eyes-wide")} style={{ display: "none" }}><circle cx="-13" cy="-58" r="9" fill="#fff" strokeWidth="2.2" /><circle cx="13" cy="-58" r="9" fill="#fff" strokeWidth="2.2" /><g ref={r("pupils")} fill="#2e1a14" stroke="none"><circle cx="-13" cy="-58" r="2.6" /><circle cx="13" cy="-58" r="2.6" /></g></g>
              <g ref={r("eyes-fierce")} style={{ display: "none" }}><path d="M-20 -62 L-7 -57 Q-7 -49 -13.5 -49.5 Q-20 -51 -20 -62Z M20 -62 L7 -57 Q7 -49 13.5 -49.5 Q20 -51 20 -62Z" fill="#2e1a14" stroke="none" /><path d="M-22 -66 L-6 -59.5 M22 -66 L6 -59.5" strokeWidth="3.2" /><circle cx="-11.5" cy="-55" r="1.8" fill="#fff" stroke="none" /><circle cx="14" cy="-55" r="1.8" fill="#fff" stroke="none" /></g>
              <path d="M-3.2 -50 Q0 -52 3.2 -50 Q1.6 -46.6 0 -46.6 Q-1.6 -46.6 -3.2 -50Z" fill="#f0727a" strokeWidth="1.4" />
              <g ref={r("mouth-w")} fill="none" strokeWidth="2.1"><path d="M0 -46.6 Q-1 -41 -7 -43 M0 -46.6 Q1 -41 7 -43" /></g>
              <g ref={r("mouth-o")} style={{ display: "none" }}><ellipse cx="0" cy="-41" rx="3.8" ry="4.4" fill="#a23b36" strokeWidth="2" /></g>
              <g ref={r("mouth-smile")} style={{ display: "none" }}><path d="M-7.5 -45 Q0 -43 7.5 -45 Q6.5 -35.6 0 -35.6 Q-6.5 -35.6 -7.5 -45Z" fill="#a23b36" strokeWidth="2" /><path d="M-4 -38.4 Q0 -41.4 4 -38.4 Q2.4 -36.6 0 -36.6 Q-2.4 -36.6 -4 -38.4Z" fill="#ff8f8f" stroke="none" /></g>
              <g ref={r("mouth-grit")} style={{ display: "none" }}><rect x="-8" y="-45" width="16" height="7" rx="3.4" fill="#fff" strokeWidth="2" /><path d="M-3.6 -44.6 v6.2 M0 -44.6 v6.2 M3.6 -44.6 v6.2 M-7.6 -41.5 h15.2" strokeWidth="1.1" /></g>
              <path d="M-26 -42.5 L-39 -40 M-26 -46.5 L-40 -47.5 M26 -42.5 L39 -40 M26 -46.5 L40 -47.5" strokeWidth="1.5" />
            </g>
          </g>
          <path ref={r("sweat")} d="M0 -6 Q5 1 3 4 Q0 7 -3 4 Q-5 1 0 -6Z" fill="#9adcf5" strokeWidth="1.6" style={{ display: "none" }} />
          {[0, 1].map((i) => <g key={i} ref={r(`paw${i}`)}><circle r="7.6" fill={CREAM} /><path d="M-2.6 -6.6 v3.6 M2.6 -6.6 v3.6" strokeWidth="1.6" /></g>)}
        </g>
        <path ref={r("pin")} d="M-5 -7 h10 v3 h-3 l-2 13 l-2 -13 h-3Z" fill="#c9ced6" stroke={INK} strokeWidth="1.6" style={{ display: "none" }} />
        <text ref={r("bam")} className={css.bam} style={{ display: "none" }}>BỤP!</text>
      </svg>
      <span ref={r("say")} className={css.meow} aria-hidden><span ref={r("text")} /></span>
      <button className={css.poke} onClick={() => poke.current()} aria-label="Chọc mèo Mỡ" />
    </span>
  );
}

// sao nổ kiểu truyện tranh quanh gốc toạ độ
const STAR = `M${Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2, k = i % 2 ? 1 : 1.24 + ((i * 7) % 5) * 0.045; return `${(Math.cos(a) * 104 * k).toFixed(1)} ${(Math.sin(a) * 40 * k).toFixed(1)}`; }).join("L")}Z`;
