import type { Metadata, Viewport } from "next";
import { Grandstander, Great_Vibes, Lobster, Philosopher, Quicksand, Rowdies } from "next/font/google";
import "./globals.css";

// Phông mở (SIL OFL) của Google Fonts, bộ nào cũng đủ dấu tiếng Việt. Muốn thay thì đổi ở đây, giữ nguyên tên biến --f-*.
// Đây là phông dùng chung; phông chỉ phim mới cần nằm ở page.tsx để /chill khỏi tải trước. Chữ in nhỏ, phụ đề: Philosopher nét thanh.
// Tiếng hét, nút, số ngày: Grandstander tròn mập kiểu hoạt hình. Lời nói thường: Quicksand.
const print = Philosopher({ weight: ["400", "700"], subsets: ["latin", "vietnamese"], style: ["normal", "italic"], variable: "--f-print" });
const shout = Grandstander({ weight: "900", subsets: ["latin", "vietnamese"], variable: "--f-shout" });
const talk = Quicksand({ weight: ["600", "700"], subsets: ["latin", "vietnamese"], variable: "--f-talk" });
// Tiếng động manga: Rowdies.
const sfxFont = Rowdies({ weight: "700", subsets: ["latin", "vietnamese"], variable: "--f-sfx" });
// Thiệp mời: nét bút lông mềm cho lời kính mời và câu chúc, chữ biển hiệu cho tên khách.
const script = Great_Vibes({ weight: "400", subsets: ["latin", "vietnamese"], variable: "--f-script" });
const plate = Lobster({ weight: "400", subsets: ["latin", "vietnamese"], variable: "--f-plate" });
const fonts = [print, shout, talk, sfxFont, script, plate];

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
