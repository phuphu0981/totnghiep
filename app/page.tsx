import { Suspense } from "react";
import { Dancing_Script, Lexend, Playfair_Display, Saira_Extra_Condensed, Space_Mono, VT323, Vollkorn_SC } from "next/font/google";
import Film from "./Film";
import { guest } from "./config";
import { SHOTS, STARTS } from "./script";

// Phông chỉ phim dùng (phông chung ở layout.tsx). Tên địa danh: serif khắc chữ in hoa nhỏ. Con số: Playfair số thẳng hàng.
const place = Vollkorn_SC({ weight: ["600", "900"], subsets: ["latin", "vietnamese"], variable: "--f-place" });
const nums = Playfair_Display({ weight: ["400", "700"], subsets: ["latin", "vietnamese"], variable: "--f-num" });
// Chữ điểm ảnh: giữ VT323 vì tranh ký tự ở crt.tsx xếp theo đúng bề rộng ô chữ của nó.
const pixel = VT323({ weight: "400", subsets: ["latin", "vietnamese"], variable: "--f-pixel" });
// Chữ hẹp đậm cho năm và tên cảnh trên thanh dưới.
const hud = Saira_Extra_Condensed({ weight: "800", subsets: ["latin", "vietnamese"], variable: "--f-hud" });
// Không chân hình học (Memphis, flat, sticker, aurora), đơn cách (HUD), chữ viết tay (đèn neon).
const geo = Lexend({ weight: ["300", "500", "700", "900"], subsets: ["latin", "vietnamese"], variable: "--f-geo" });
const mono = Space_Mono({ weight: ["400", "700"], subsets: ["latin", "vietnamese"], variable: "--f-mono" });
const neon = Dancing_Script({ weight: "700", subsets: ["latin", "vietnamese"], variable: "--f-neon" });
const fonts = [place, nums, pixel, hud, geo, mono, neon].map((f) => f.variable).join(" ");

async function Guest({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const { to, t, sheet, s, lt, from } = await searchParams;
  // ?t=42 dừng hình ở giây 42 (để soát từng khung hình)
  // ?s=toon&lt=2.5 dừng ở giây 2,5 của chương "toon"
  const si = SHOTS.findIndex((x) => x.id === s);
  const at = si >= 0 ? STARTS[si] + (typeof lt === "string" && !isNaN(+lt) ? +lt : 0) : typeof t === "string" && t !== "" && !isNaN(+t) ? +t : undefined;
  // ?from=liquid: phát từ đầu chương "liquid" (không dừng hình)
  const fi = SHOTS.findIndex((x) => x.id === from);
  // ?sheet=1: bảng 15 style, mỗi chương một khung đại diện
  const page = sheet === "1" ? 1 : undefined;
  return <Film to={guest(to)} at={page ? 0 : at} from={fi >= 0 ? STARTS[fi] : 0} sheet={page} />;
}

// Ví dụ: /?to=Lan
export default function Page({ searchParams }: PageProps<"/">) {
  return (
    <div className={fonts} style={{ display: "contents" }}>
      <Suspense>
        <Guest searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
