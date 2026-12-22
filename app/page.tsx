import { Suspense } from "react";
import Film from "./Film";
import { guest } from "./config";
import { SHOTS, STARTS } from "./script";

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
    <Suspense>
      <Guest searchParams={searchParams} />
    </Suspense>
  );
}
