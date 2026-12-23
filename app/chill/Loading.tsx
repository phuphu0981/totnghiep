// Màn chờ: mèo Mỡ ngồi trên mây tung hứng mũ cử nhân, dấu chân sáng dần theo tiến độ.
// Mỗi thứ chuyển động là một <svg> riêng chỉ đổi transform/opacity, để vẫn chạy êm khi luồng chính bận dựng đảo. Dùng hai lần: lúc tải thiệp và lúc tải game.
import css from "./chill.module.css";

const INK = "#4a2c1d", FUR = "#ffb35c", DARK = "#ee8a2f", CREAM = "#fff4e0", PAWS = 8;
const Puff = ({ className }: { className: string }) => <svg className={className} viewBox="0 0 200 80" aria-hidden><path d="M30 70a24 24 0 0 1 2-48 34 34 0 0 1 60-8 30 30 0 0 1 50 12 23 23 0 0 1 28 44Z" fill="#fff" /></svg>;

export default function Loading({ hello, what, k, done, skip }: { hello: string; what: string; k: number; done: boolean; skip?: () => void }) {
  const pct = Math.round(k * 100);
  return (
    <div className={css.loading} data-done={done || undefined}>
      <Puff className={css.puff} /><Puff className={css.puff} /><Puff className={css.puff} />
      <div className={css.juggle} aria-hidden>
        <svg className={css.seat} viewBox="0 0 240 240"><path d="M48 226a26 26 0 0 1 0-52 40 40 0 0 1 62-14 44 44 0 0 1 72 12 27 27 0 0 1 10 54Z" fill="#fff" /><path d="M66 214q16 8 32 0M136 210q18 8 36 0" fill="none" stroke="#d6ebf5" strokeWidth="5" strokeLinecap="round" /></svg>
        <svg className={css.wag} viewBox="0 0 240 240" fill="none" strokeLinecap="round"><path d="M140 178q44 4 42-32-1-18 12-20" stroke={INK} strokeWidth="21" /><path d="M140 178q44 4 42-32-1-18 12-20" stroke={FUR} strokeWidth="14" /><path d="M182 142q0-14 12-16" stroke={DARK} strokeWidth="14" /></svg>
        <svg className={css.kitty} viewBox="0 0 240 240" stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <g transform="translate(120 192) scale(1.5)">
            <path d="M-15 -42 Q-27 -22 -23 -10 Q-19 -4 0 -4 Q19 -4 23 -10 Q27 -22 15 -42Z" fill={FUR} /><ellipse cy="-18" rx="13" ry="12" fill={CREAM} stroke="none" />
            <ellipse cx="-12" cy="-5" rx="10" ry="6.4" fill={CREAM} /><ellipse cx="12" cy="-5" rx="10" ry="6.4" fill={CREAM} />
            {[-1, 1].map((s) => <g key={s} transform={`scale(${s} 1)`}><path d="M8 -80 L27 -100 L32 -66Z" fill={FUR} /><path d="M16 -81 L25 -91 L28 -73Z" fill="#ff9c9c" stroke="none" /></g>)}
            <path d="M0 -86 Q27 -87 33 -64 Q37 -40 18 -35 Q0 -31.5 -18 -35 Q-37 -40 -33 -64 Q-27 -87 0 -86Z" fill={FUR} />
            <path d="M0 -85 v11 M-9 -84 l1.6 8 M9 -84 l-1.6 8" stroke={DARK} strokeWidth="3.8" />
            <path d="M0 -51 Q9 -55 15.5 -48 Q19 -39 9 -36 Q0 -33.6 -9 -36 Q-19 -39 -15.5 -48 Q-9 -55 0 -51Z" fill={CREAM} stroke="none" />
            <g fill="#ff7f7f" stroke="none"><ellipse cx="-23" cy="-46" rx="5.4" ry="3.4" /><ellipse cx="23" cy="-46" rx="5.4" ry="3.4" /></g>
            <path d="M-19.5 -54 Q-13 -64 -6.5 -54 M6.5 -54 Q13 -64 19.5 -54" fill="none" strokeWidth="3" />
            <path d="M-3.2 -50 Q0 -52 3.2 -50 Q1.6 -46.6 0 -46.6 Q-1.6 -46.6 -3.2 -50Z" fill="#f0727a" strokeWidth="1.4" />
            <path d="M-7.5 -45 Q0 -43 7.5 -45 Q6.5 -35.6 0 -35.6 Q-6.5 -35.6 -7.5 -45Z" fill="#a23b36" strokeWidth="2" />
            <path d="M-26 -42.5 L-39 -40 M-26 -46.5 L-40 -47.5 M26 -42.5 L39 -40 M26 -46.5 L40 -47.5" strokeWidth="1.5" />
          </g>
        </svg>
        <svg className={css.toss} viewBox="0 0 240 240" stroke="#1d2440" strokeWidth="2.4" strokeLinejoin="round"><path d="M96 52v12q0 8 24 8t24-8V52" fill="#28304f" /><path d="m120 28 46 17-46 17-46-17Z" fill="#3a4466" /><path d="M120 45l38 6v18" fill="none" stroke="#f69322" strokeWidth="3" /><circle cx="158" cy="72" r="4.5" fill="#ffd65a" stroke="#f69322" /></svg>
      </div>
      <p className={css.wait}>{hello}</p>
      <div className={css.paws} role="progressbar" aria-label={what} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        {Array.from({ length: PAWS }, (_, i) => <svg key={i} viewBox="0 0 24 24" data-on={k * PAWS > i || undefined} aria-hidden><ellipse cx="12" cy="16" rx="6" ry="4.8" /><circle cx="4.6" cy="10.6" r="2.4" /><circle cx="9.4" cy="6.4" r="2.6" /><circle cx="14.6" cy="6.4" r="2.6" /><circle cx="19.4" cy="10.6" r="2.4" /></svg>)}
      </div>
      <p className={css.pct}>{what}… {pct}%</p>
      {skip && <button onClick={skip}>Xem thiệp luôn</button>}
    </div>
  );
}
