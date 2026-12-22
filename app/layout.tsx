import type { Metadata, Viewport } from "next";
import { Dancing_Script, Grandstander, Great_Vibes, Lexend, Lobster, Philosopher, Playfair_Display, Quicksand, Rowdies, Saira_Extra_Condensed, Space_Mono, VT323, Vollkorn_SC } from "next/font/google";
import "./globals.css";

// Phông mở (SIL OFL) của Google Fonts, bộ nào cũng đủ dấu tiếng Việt. Muốn thay thì đổi ở đây, giữ nguyên tên biến --f-*.
// Tên địa danh: serif khắc chữ in hoa nhỏ. Chữ in nhỏ, phụ đề: Philosopher nét thanh. Con số: Playfair số thẳng hàng.
// Tiếng hét, nút, số ngày: Grandstander tròn mập kiểu hoạt hình. Lời nói thường: Quicksand.
const place = Vollkorn_SC({ weight: ["600", "900"], subsets: ["latin", "vietnamese"], variable: "--f-place" });
const print = Philosopher({ weight: ["400", "700"], subsets: ["latin", "vietnamese"], style: ["normal", "italic"], variable: "--f-print" });
const nums = Playfair_Display({ weight: ["400", "700"], subsets: ["latin", "vietnamese"], variable: "--f-num" });
const shout = Grandstander({ weight: "900", subsets: ["latin", "vietnamese"], variable: "--f-shout" });
const talk = Quicksand({ weight: ["600", "700"], subsets: ["latin", "vietnamese"], variable: "--f-talk" });
// Chữ điểm ảnh: giữ VT323 vì tranh ký tự ở crt.tsx xếp theo đúng bề rộng ô chữ của nó. Tiếng động manga: Rowdies.
const pixel = VT323({ weight: "400", subsets: ["latin", "vietnamese"], variable: "--f-pixel" });
const sfxFont = Rowdies({ weight: "700", subsets: ["latin", "vietnamese"], variable: "--f-sfx" });
// Chữ hẹp đậm cho năm và tên cảnh trên thanh dưới.
const hud = Saira_Extra_Condensed({ weight: "800", subsets: ["latin", "vietnamese"], variable: "--f-hud" });
// Không chân hình học (Memphis, flat, sticker, aurora), đơn cách (HUD), chữ viết tay (đèn neon).
const geo = Lexend({ weight: ["300", "500", "700", "900"], subsets: ["latin", "vietnamese"], variable: "--f-geo" });
const mono = Space_Mono({ weight: ["400", "700"], subsets: ["latin", "vietnamese"], variable: "--f-mono" });
const neon = Dancing_Script({ weight: "700", subsets: ["latin", "vietnamese"], variable: "--f-neon" });
// Thiệp mời: nét bút lông mềm cho lời kính mời và câu chúc, chữ biển hiệu cho tên khách.
const script = Great_Vibes({ weight: "400", subsets: ["latin", "vietnamese"], variable: "--f-script" });
const plate = Lobster({ weight: "400", subsets: ["latin", "vietnamese"], variable: "--f-plate" });
const fonts = [place, print, nums, shout, talk, pixel, sfxFont, hud, geo, mono, neon, script, plate];

export const metadata: Metadata = {
  title: "Phú lớn lên — thư mời tốt nghiệp",
  description: "Phú từ làng Phương Nhị tới ngày tốt nghiệp UTT, 26/12/2026: 16 chương, mỗi chương một style motion design.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={fonts.map((f) => f.variable).join(" ")}>
      <body>{children}</body>
    </html>
  );
}
