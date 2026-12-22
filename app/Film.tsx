"use client";

// Trình chiếu: giữ giờ phim, cắt cảnh giữa các ô truyện sau lớp chuyển cảnh, phát tiếng động và nhạc theo giờ phim.
// Hình nằm giữa hai dải đen: dải trên là dòng thời gian, dải dưới là năm, tên cảnh, phụ đề và tên style. Không có giọng đọc: hình kể chuyện, chữ chỉ đỡ thêm.
import { memo, useEffect, useRef, useState } from "react";
import { EVENT } from "./config.ts";
import { clamp } from "./motion.ts";
import { C, Clock } from "./paper.tsx";
import { DRAW, PageHead, Sheet } from "./scenes/index.tsx";
import { BACK_AT, CUES, END_AT, H, PAGE, SHAKE, SHOTS, STARTS, camAt, capAt, shotAt, transAt } from "./script.ts";
import { music, setMuted, setPaused, sfx, stopAll, unlock } from "./sound.ts";
import { TransDefs, Transition } from "./trans.tsx";

const q24 = (t: number) => Math.floor(t * 24) / 24;

const Panel = memo(function Panel({ i, t, to }: { i: number; t: number; to: string }) {
  const s = SHOTS[i], Draw = DRAW[s.id];
  return (
    <g transform={`translate(${s.x},${s.y})`}>
      <clipPath id={`cp-${s.id}`}><rect width={s.w} height={H} /></clipPath>
      <g clipPath={`url(#cp-${s.id})`}>
        <Clock.Provider value={t}><Draw t={t} to={to} /></Clock.Provider>
      </g>
      <rect width={s.w} height={H} fill="none" stroke={C.ink} strokeWidth={7} />
    </g>
  );
});

// mọi con số đổi sang mặt chữ số thẳng hàng
const withNums = (s: string) => s.split(/(\d[\d/:.]*\d|\d)/).map((p, i) => (i % 2 ? <span key={i} className="num">{p}</span> : p));

// Vân giấy: đốm loang, sợi xơ, hạt mịn; tạo một lần rồi phủ lên toàn màn hình.
function grain() {
  const n = 384, cv = document.createElement("canvas"), g = cv.getContext("2d")!;
  cv.width = cv.height = n;
  g.fillStyle = "#808080";
  g.fillRect(0, 0, n, n);
  for (let i = 0; i < 160; i++) {
    g.fillStyle = `rgba(${Math.random() > 0.5 ? 255 : 0},${Math.random() > 0.5 ? 240 : 0},${Math.random() > 0.5 ? 220 : 0},0.012)`;
    g.beginPath();
    g.arc(Math.random() * n, Math.random() * n, 20 + Math.random() * 70, 0, 7);
    g.fill();
  }
  for (let i = 0; i < 220; i++) {
    const x = Math.random() * n, y = Math.random() * n, a = Math.random() * 7;
    g.strokeStyle = Math.random() > 0.5 ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.12)";
    g.lineWidth = 0.6;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a) * 9 + 4, y + Math.sin(a) * 9, x + Math.cos(a) * 18, y + Math.sin(a) * 18);
    g.stroke();
  }
  const img = g.getImageData(0, 0, n, n), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const v = (Math.random() - 0.5) * 34; d[i] += v; d[i + 1] += v; d[i + 2] += v; }
  g.putImageData(img, 0, 0);
  return cv.toDataURL();
}

export default function Film({ to, at, from = 0, sheet }: { to: string; at?: number; from?: number; sheet?: number }) {
  const frozen = at !== undefined;
  const [t, setT] = useState(at ?? from);
  const [play, setPlay] = useState(false);
  const [started, setStarted] = useState(frozen);
  const [muted, setMute] = useState(false);
  const [paper, setPaper] = useState("");
  const last = useRef(t);

  // chỉ vẽ phim ở trình duyệt: số lẻ của hình học giữa server và client không cần khớp từng chữ số
  useEffect(() => setPaper(grain()), []);
  useEffect(() => {
    if (!play) return;
    let raf = 0, prev = performance.now();
    const f = (now: number) => {
      const dt = Math.min(0.1, (now - prev) / 1000);
      prev = now;
      setT((x) => x + dt);
      raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
    // chuyển tab thì dừng cả hình lẫn tiếng
    const hide = () => { if (document.hidden) { setPlay(false); setPaused(true); } };
    document.addEventListener("visibilitychange", hide);
    return () => { cancelAnimationFrame(raf); document.removeEventListener("visibilitychange", hide); };
  }, [play]);
  useEffect(() => {
    const a = last.current;
    last.current = t;
    if (!play) return;
    for (const [c, n] of CUES) if (c > a && c <= t && t - c < 0.5) sfx[n]();
    // nhạc khoá vào giờ phim: xếp trước các nốt rơi vào quãng vừa trôi qua, dịch sớm 0,1 giây cho kịp lên lịch
    if (t > a && t - a < 0.5) {
      const [i] = shotAt(t + 0.1);
      if (i >= 0) music(SHOTS[i].id, SHOTS[i].bpm, a + 0.1 - STARTS[i], t + 0.1 - STARTS[i], 0.1, t >= END_AT);
    }
  }, [t, play]);

  const begin = () => { unlock(); setStarted(true); setPlay(true); };
  const toggle = () => { setPaused(play); setPlay(!play); };
  const replay = () => { stopAll(); last.current = 0; setT(0); setPaused(false); setPlay(true); };
  const toggleMute = () => { setMuted(!muted); setMute(!muted); };

  // máy quay + rung theo cú đập
  const { c } = camAt(q24(t)); // máy quay cũng chạy 24 khung một giây: khung nào hình không đổi thì trình duyệt khỏi vẽ lại
  let [cx, cy] = c;
  const w = c[2], h = (w * 9) / 16, k = w / 1280;
  for (const [ct, n] of CUES) {
    const a = SHAKE[n], d = t - ct;
    if (a && d >= 0 && d < 0.5) { const e = a * Math.exp(-d * 9) * k; cx += Math.sin(d * 71) * e; cy += Math.cos(d * 53) * e; }
  }
  const cap = capAt(t);
  const [si, slt] = shotAt(t), s = SHOTS[si];
  const hud = t >= END_AT
    ? { year: EVENT.graduate, title: "THƯ MỜI TỐT NGHIỆP", sub: `${EVENT.time} · ${EVENT.date} · ${EVENT.place}` }
    : s
      ? { year: s.year(clamp(slt, 0, s.dur)), title: s.title, sub: cap }
      : { year: EVENT.born, title: "PHÚ LỚN LÊN", sub: "từ làng Phương Nhị tới Hội trường lớn UTT" };
  const done = t > END_AT + BACK_AT + 4;
  const tr = transAt(t), view = [cx - w / 2 - 60, cy - h / 2 - 60, cx + w / 2 + 60, cy + h / 2 + 60];
  // chỉ vẽ những ô lọt vào khung máy quay
  const seen = (s: (typeof SHOTS)[number]) => s.x < view[2] && s.x + s.w > view[0] && s.y < view[3] && s.y + H > view[1];
  const lastI = SHOTS.length - 1, cur = shotAt(t)[0];

  return (
    <main className="film">
      {paper && <svg className="stage" viewBox={sheet ? "0 0 1280 720" : `${cx - w / 2} ${cy - h / 2} ${w} ${h}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label="Phim truyện tranh giấy: Phú lớn lên">
        <defs>
          <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7" /></filter>
          {/* sáp màu: nét "sôi" qua ba hạt giống, sáp chỉ bám đỉnh hạt giấy. pixel: khảm ô 8 đơn vị */}
          {[0, 1, 2].map((s) => (
            <filter key={s} id={`cr${s}`} x="0" y="0" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed={s * 7 + 1} result="w" />
              <feDisplacementMap in="SourceGraphic" in2="w" scale="10" result="d" />
              <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" seed="3" result="g" />
              <feColorMatrix in="g" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -3 2.25" result="m" />
              <feComposite in="d" in2="m" operator="in" />
            </filter>
          ))}
          {/* ô điểm ảnh tính theo đơn vị bản vẽ: khi lùi máy ra cả trang, mỗi ô nhỏ hơn một điểm màn hình và bộ lọc trả về hình trống, nên lúc đó thay bằng bộ lọc rỗng */}
          {sheet || w > 2000 ? <filter id="pixel"><feOffset /></filter> : <filter id="pixel" x="0" y="0" width="100%" height="100%">
            <feFlood x="3" y="3" width="2" height="2" />
            <feComposite width="8" height="8" />
            <feTile result="a" />
            <feComposite in="SourceGraphic" in2="a" operator="in" />
            <feMorphology operator="dilate" radius="3.5" />
          </filter>}
          <pattern id="hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0,0V10" stroke={C.ink} strokeWidth="2.5" /></pattern>
        </defs>
        {sheet ? <Sheet page={sheet} /> : (
          <>
            <rect x={-6000} y={-6000} width={15000} height={15000} fill={C.table} />
            <rect x={22} y={30} width={PAGE.w} height={PAGE.h} fill={C.ink} opacity={0.35} />
            <rect width={PAGE.w} height={PAGE.h} fill={C.paper} />
            <PageHead />
            {/* lúc mở phim máy quay lướt ngang cả cuộn: mỗi ô hiện khung đại diện của chương mình */}
            {SHOTS.map((s, i) => seen(s) && <Panel key={s.id} i={i} to={to} t={(s.smooth ? (x: number) => x : q24)(i === cur ? (i === lastI ? t - STARTS[i] : clamp(t - STARTS[i], 0, s.dur)) : cur < 0 && i === 0 ? 0 : s.poster)} />)}
          </>
        )}
      </svg>}
      {paper && tr && !sheet && <svg className="stage over" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid meet" aria-hidden><TransDefs /><Transition kind={tr.kind} u={tr.u} t={t} /></svg>}
      {paper && <div className="grain" style={{ backgroundImage: `url(${paper})`, opacity: (s && t < END_AT ? s.grain : undefined) ?? 0.55 }} />}
      {started && (
        <>
          <header className="hud top">
            <span className="num">{EVENT.born} – {EVENT.graduate}</span><i />
            <span className="place">Phú lớn lên</span>
            <div className="line"><b style={{ left: `${clamp(t / END_AT) * 100}%` }} /></div>
          </header>
          <footer className="hud bot">
            <strong>{hud.year}</strong><i />
            <div><h2>{hud.title}</h2><p>{hud.sub ? withNums(hud.sub) : "\u00a0"}</p></div>
          </footer>
        </>
      )}

      {!started && (
        <div className="cover">
          <button className="go" onClick={begin}>▶ Xem chuyện Phú lớn lên</button>
          <small>Nên bật tiếng · chừng 3 phút</small>
        </div>
      )}
      {started && !frozen && (
        <div className="ctl">
          <button onClick={toggle} aria-label={play ? "Tạm dừng" : "Chạy tiếp"}>{play ? "❚❚" : "▶"}</button>
          <button onClick={toggleMute} aria-label={muted ? "Bật tiếng" : "Tắt tiếng"}>{muted ? "🔇" : "🔊"}</button>
        </div>
      )}
      {done && !frozen && <button className="again" onClick={replay}>↺ Xem lại</button>}
      <p className="turn">Xoay ngang điện thoại để xem rõ hơn</p>
    </main>
  );
}
