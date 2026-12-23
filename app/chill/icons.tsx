// Bộ icon nét bo tròn cho giao diện /chill: cùng khung 24, nét 2, mảng màu ấm nhạt phía sau.
import type { ReactNode, SVGProps } from "react";

const Svg = ({ children, ...p }: SVGProps<SVGSVGElement> & { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false" {...p}>{children}</svg>
);
const WARM = "#ffd65a", CAM = "#f69322", PINK = "#ff9fb0";

export const Gear = () => <Svg><path d="M4 7h9M18.5 7H20M4 17h1.5M11 17h9" /><circle cx="15.5" cy="7" r="2.6" fill={WARM} /><circle cx="8.3" cy="17" r="2.6" fill={WARM} /></Svg>;
export const Hand = () => <Svg><path d="M8 12.5V6.3a1.6 1.6 0 0 1 3.2 0V11V4.6a1.6 1.6 0 0 1 3.2 0V11V6a1.6 1.6 0 0 1 3.2 0v8.2c0 3.8-2.3 6.3-5.8 6.3-2.6 0-4.1-1-5.4-3.2l-2.2-3.7a1.6 1.6 0 0 1 2.7-1.7Z" fill={WARM} fillOpacity={0.6} /></Svg>;
export const Sun = () => <Svg><circle cx="12" cy="12" r="4.2" fill={WARM} /><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M5.5 18.5l1.4-1.4M17.1 6.9l1.4-1.4" /></Svg>;
export const Dusk = () => <Svg><path d="M5.5 16a6.5 6.5 0 0 1 13 0" fill={CAM} fillOpacity={0.55} /><path d="M3 16h18M6 19.5h12M12 4.5v2.2M5.2 8.2l1.5 1.5M18.8 8.2l-1.5 1.5" /></Svg>;
export const Moon = () => <Svg><path d="M19.5 14.6A7.8 7.8 0 0 1 9.4 4.5a7.8 7.8 0 1 0 10.1 10.1Z" fill={WARM} fillOpacity={0.7} /><path d="M17 3.5v2.4M15.8 4.7h2.4" strokeWidth={1.6} /></Svg>;
export const Letter = () => <Svg><rect x="3" y="5.5" width="18" height="13" rx="3" fill="#fff6e3" /><path d="m4 7.5 8 5.6 8-5.6" /><path d="M12 17.2s-2.6-1.6-2.6-3.2a1.4 1.4 0 0 1 2.6-.7 1.4 1.4 0 0 1 2.6.7c0 1.6-2.6 3.2-2.6 3.2Z" fill={PINK} stroke={CAM} strokeWidth={1.2} /></Svg>;
export const Sound = () => <Svg><path d="M4 9.5h3l4.5-3.8v12.6L7 14.5H4Z" fill={WARM} fillOpacity={0.6} /><path d="M15 9.2a4 4 0 0 1 0 5.6M17.8 6.6a7.6 7.6 0 0 1 0 10.8" /></Svg>;
export const Mute = () => <Svg><path d="M4 9.5h3l4.5-3.8v12.6L7 14.5H4Z" fill="#e7dfcf" /><path d="m15.5 9.5 5 5M20.5 9.5l-5 5" /></Svg>;
export const Star = (p: SVGProps<SVGSVGElement>) => <Svg {...p}><path d="m12 3.2 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.6l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8Z" fill={WARM} /></Svg>;
export const Jump = () => <Svg><path d="M5 19.5h14" /><path d="M8 15.5c0-5.5 2-9 4-11 2 2 4 5.5 4 11" fill={WARM} fillOpacity={0.45} /><path d="m9.5 7.5 2.5-3 2.5 3" /></Svg>;
export const Dash = () => <Svg><path d="M3.5 8.5h9.5a2.6 2.6 0 1 0-2.6-2.6M3.5 12.5h14a2.8 2.8 0 1 1-2.8 2.8M3.5 16.5h6" /></Svg>;
export const Cap = () => <Svg><path d="m12 4.5 9.5 4.5-9.5 4.5L2.5 9Z" fill="#3a4466" stroke="#28304f" /><path d="M6.5 11v4.2c0 1.4 2.5 2.8 5.5 2.8s5.5-1.4 5.5-2.8V11" fill="#28304f" stroke="#28304f" /><path d="M21.5 9v5.5" stroke={CAM} /><circle cx="21.5" cy="15.6" r="1.1" fill={CAM} stroke="none" /></Svg>;
export const Arrow = () => <Svg strokeWidth={2.2}><path d="M12 3.5 18.5 19 12 15.2 5.5 19Z" fill="currentColor" /></Svg>;
export const Close = () => <Svg><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" /></Svg>;
export const Pin = () => <Svg><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" fill={WARM} fillOpacity={0.55} /><circle cx="12" cy="10" r="2.4" /></Svg>;
export const Calendar = () => <Svg><rect x="3.5" y="5" width="17" height="15.5" rx="3" fill="#fff6e3" /><path d="M3.5 10h17M8 3v4M16 3v4" /><circle cx="12" cy="15" r="1.6" fill={CAM} stroke="none" /></Svg>;
export const Check = () => <Svg strokeWidth={2.6}><path d="m5 12.5 4.5 4.5L19 7.5" /></Svg>;
export const Full = () => <Svg><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" /></Svg>;
export const Map = () => <Svg><path d="M3.5 6.5 9 4l6 2.5L20.5 4v13.5L15 20l-6-2.5L3.5 20Z" fill="#fff6e3" /><path d="M9 4v13.5M15 6.5V20" /><circle cx="15" cy="11" r="1.8" fill={CAM} stroke="none" /></Svg>;
/** Hoa văn góc sớ: mây cuộn và lá sen, nét mảnh như vẽ tay. */
export const Corner = (p: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 96 96" width="96" height="96" fill="none" stroke="currentColor" strokeLinecap="round" aria-hidden {...p}>
    <path d="M6 90V30C6 16 16 6 30 6h60" strokeWidth="2.2" />
    <path d="M14 90V34c0-11 9-20 20-20h56" strokeWidth="1" opacity=".7" />
    <path d="M24 24c6-8 18-6 18 3 0 6-8 8-10 3-1-3 2-5 4-4" strokeWidth="1.8" />
    <path d="M42 18c6-4 14-1 14 5M18 42c-4 6-1 14 5 14" strokeWidth="1.4" />
    <path d="M30 40c4-6 12-6 14 0-4 4-10 4-14 0Z" fill="currentColor" fillOpacity=".18" strokeWidth="1.2" />
    <circle cx="62" cy="10" r="2" fill="currentColor" stroke="none" /><circle cx="10" cy="62" r="2" fill="currentColor" stroke="none" />
    <path d="M72 10h10M10 72v10" strokeWidth="1.4" strokeDasharray="1 4" />
  </svg>
);

/** Logo UTT (vẽ lại như UttLogo ở paper.tsx), dùng trên thiệp và màn bìa. */
export const Utt = (p: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 100 47" width="2.13em" height="1em" fill="currentColor" role="img" aria-label="UTT" {...p}>
    <path d="M21,0H33V10L50,14L67,10V0H79V13L50,19.5L21,13Z" />
    <path d="M0,32Q30,17 50,24Q70,17 100,32V46Q88,37 79,34V47H67V30Q58,28 50,30Q42,28 33,30V47H21V34Q12,37 0,46Z" />
  </svg>
);
