"use client";
// Khung phải của thiệp khi chưa có ảnh riêng: sân khấu giấy cắt 2.5D, nhiều lớp trượt theo chuột (hoặc tự đung đưa),
// Phú nét vẽ tay nhảy giữa sân khấu. Bấm "Đổi điệu" để đổi bài. Toàn SVG và CSS, không cần three.js.
import { useState, type CSSProperties, type PointerEvent } from "react";
import css from "./chill.module.css";

const MOVES = [
  ["Cha-cha-cha", "Cha-cha-cha phiên bản cử nhân: lắc hông nhẹ thôi kẻo rơi mũ 💃"],
  ["Disco", "Disco tốt nghiệp: chỉ trời, chỉ đất, chỉ… bảng điểm ✨"],
  ["Xoay vòng", "Xoay vòng ăn mừng, chóng mặt cũng phải xoay 🌀"],
] as const;
const INK = "#3b2a22"; // nét viền như vẽ tay

export default function Dancer() {
  const [k, setK] = useState(0), [tilt, setTilt] = useState({ x: 0, y: 0 });
  const move = (e: PointerEvent<HTMLElement>) => { const b = e.currentTarget.getBoundingClientRect(); setTilt({ x: (e.clientX - b.left) / b.width - 0.5, y: (e.clientY - b.top) / b.height - 0.5 }); };
  return (
    <figure className={css.dancer} data-move={k} onPointerMove={move} onPointerLeave={() => setTilt({ x: 0, y: 0 })} style={{ "--px": tilt.x, "--py": tilt.y } as CSSProperties}>
      <div className={css.depth}>
        {/* lớp xa: trời, núi giấy, mây */}
        <svg className={css.layer} data-z="1" viewBox="0 0 300 300" preserveAspectRatio="xMidYMax meet" aria-hidden>
          <circle cx="226" cy="70" r="34" fill="#fff4cc" opacity=".9" />
          <path d="M0 190 L40 140 L70 162 L110 108 L150 160 L190 120 L230 158 L262 128 L300 170 V300 H0Z" fill="#e7c9a1" stroke={INK} strokeOpacity=".25" />
          <path d="M20 86c8-14 30-14 36 0 12-4 22 6 18 14H14c-6-6 0-14 6-14Z" fill="#fffaf0" stroke={INK} strokeOpacity=".3" />
          <path d="M180 46c6-10 22-10 26 0 9-3 16 4 13 10h-44c-4-4 0-10 5-10Z" fill="#fffaf0" stroke={INK} strokeOpacity=".3" />
        </svg>
        {/* lớp giữa: đồi cỏ, hội trường nhỏ, cờ dây */}
        <svg className={css.layer} data-z="2" viewBox="0 0 300 300" preserveAspectRatio="xMidYMax meet" aria-hidden>
          <path d="M0 214 Q60 180 120 204 T300 196 V300 H0Z" fill="#b7d38a" stroke={INK} strokeOpacity=".35" />
          <g transform="translate(196 150)" stroke={INK} strokeWidth="1.5">
            <rect x="0" y="16" width="70" height="44" fill="#fff6e6" /><path d="M-6 18 L35 -6 L76 18Z" fill="#f69322" />
            {[10, 28, 46].map((x) => <rect key={x} x={x} y="28" width="12" height="32" fill="#7cc6d8" />)}
            <text x="35" y="12" textAnchor="middle" fontSize="9" fontWeight="800" fill="#fff" stroke="none">UTT</text>
          </g>
          <path d="M0 40 Q75 74 150 44 T300 40" fill="none" stroke={INK} strokeWidth="1.2" />
          {Array.from({ length: 11 }, (_, i) => { const x = 14 + i * 27, y = 46 + Math.sin(i * 0.95) * 13; return <path key={i} d={`M${x - 7} ${y} L${x + 7} ${y} L${x} ${y + 15}Z`} fill={["#f69322", "#ffd65a", "#7cc6d8", "#ff8fa8"][i % 4]} stroke={INK} strokeWidth="1" />; })}
        </svg>
        {/* lớp sân khấu: thảm, đèn sân khấu */}
        <svg className={css.layer} data-z="3" viewBox="0 0 300 300" preserveAspectRatio="xMidYMax meet" aria-hidden>
          <ellipse cx="150" cy="262" rx="120" ry="26" fill="#d9603f" stroke={INK} strokeWidth="1.5" />
          <ellipse cx="150" cy="258" rx="104" ry="20" fill="#f08a5d" />
          <path d="M150 0 L96 262 H204Z" fill="#fff8d6" opacity=".35" />
        </svg>
        {/* Phú */}
        <svg className={`${css.layer} ${css.hero}`} data-z="4" viewBox="0 0 200 250" role="img" aria-label={`Phú đang nhảy ${MOVES[k][0]}`}>
          <ellipse cx="100" cy="238" rx="46" ry="7" fill="rgba(60,30,10,.22)" />
          <g className={css.notes} fill="#f69322" fontSize="20" fontWeight="800"><text x="32" y="80">♪</text><text x="158" y="60">♫</text><text x="150" y="140">♪</text></g>
          <g className={css.fig} stroke={INK} strokeWidth="2" strokeLinejoin="round">
            <rect x="83" y="190" width="14" height="40" rx="7" fill="#28304f" />
            <rect x="103" y="190" width="14" height="40" rx="7" fill="#28304f" />
            <ellipse cx="88" cy="231" rx="11" ry="6" fill="#3b2a22" /><ellipse cx="112" cy="231" rx="11" ry="6" fill="#3b2a22" />
            <g transform="translate(73 126)"><g className={css.armL}><rect x="-7" y="0" width="14" height="46" rx="7" fill="#28304f" /><circle cx="0" cy="50" r="8" fill="#ffd9c6" /></g></g>
            <g transform="translate(127 126)"><g className={css.armR}><rect x="-7" y="0" width="14" height="46" rx="7" fill="#28304f" /><circle cx="0" cy="50" r="8" fill="#ffd9c6" /><rect x="-4" y="44" width="8" height="24" rx="3" fill="#fffbea" stroke="#e2483d" /></g></g>
            <path d="M73 122 Q100 110 127 122 L142 202 Q100 216 58 202 Z" fill="#28304f" />
            <path d="M84 150 Q82 178 78 200 M116 150 Q118 178 122 200 M100 160 V208" fill="none" stroke="#3f4a72" strokeWidth="2.2" />
            <path d="M90 120 L86 172 M110 120 L114 172" stroke="#f69322" strokeWidth="9" strokeLinecap="round" />
            <path d="M86 168 L86 174 M114 168 L114 174" stroke="#ffe27a" strokeWidth="9" />
            <g className={css.head}>
              <circle cx="100" cy="82" r="40" fill="#ffd9c6" />
              <path d="M60 80 Q62 42 100 42 Q138 42 140 80 Q128 62 108 66 Q96 58 84 66 Q70 64 60 80 Z" fill="#2e211a" />
              <g stroke="none">
                <ellipse cx="86" cy="88" rx="6" ry="8" fill="#2e1a14" /><ellipse cx="114" cy="88" rx="6" ry="8" fill="#2e1a14" />
                <circle cx="88.5" cy="84.5" r="2.4" fill="#fff" /><circle cx="116.5" cy="84.5" r="2.4" fill="#fff" /><circle cx="84" cy="91" r="1.1" fill="#fff" /><circle cx="112" cy="91" r="1.1" fill="#fff" />
                <ellipse cx="76" cy="100" rx="8" ry="5" fill="#ff8f9c" opacity=".55" /><ellipse cx="124" cy="100" rx="8" ry="5" fill="#ff8f9c" opacity=".55" />
              </g>
              <path d="M92 101 Q100 110 108 101" strokeWidth="2.5" fill="#e56b5d" strokeLinecap="round" />
              <path d="M62 46 L100 32 L138 46 L100 60 Z" fill="#28304f" /><rect x="80" y="46" width="40" height="12" rx="3" fill="#1f2640" />
              <path d="M100 46 L134 52 L134 70" stroke="#f69322" strokeWidth="2.5" fill="none" /><circle cx="134" cy="72" r="3.5" fill="#f69322" stroke="none" />
            </g>
          </g>
        </svg>
        {/* lớp gần: hoa giấy rơi, khóm hoa trước sân khấu */}
        <svg className={css.layer} data-z="5" viewBox="0 0 300 300" preserveAspectRatio="xMidYMax meet" aria-hidden>
          {[[18, 292, "#ff8fa8"], [44, 298, "#ffd65a"], [258, 294, "#7cc6d8"], [282, 290, "#ff8fa8"]].map(([x, y, c], i) => <g key={i} transform={`translate(${x} ${y})`} stroke={INK} strokeWidth="1.2">{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} rx="5" ry="9" transform={`rotate(${a}) translate(0 -8)`} fill={c as string} />)}<circle r="4" fill="#fff6c8" /></g>)}
          <g className={css.petals}>{Array.from({ length: 9 }, (_, i) => <rect key={i} x={20 + i * 31} y={-10} width="7" height="10" rx="2" fill={["#f69322", "#ffd65a", "#ff8fa8", "#8fd06a"][i % 4]} style={{ animationDelay: `${-i * 0.7}s` } as CSSProperties} />)}</g>
        </svg>
      </div>
      <figcaption>
        <span key={k}>{MOVES[k][1]}</span>
        <button onClick={() => setK((k + 1) % MOVES.length)}>Đổi điệu · {MOVES[(k + 1) % MOVES.length][0]}</button>
      </figcaption>
    </figure>
  );
}
