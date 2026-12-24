import { existsSync } from "node:fs";
import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { EVENT } from "../config";
import Chill from "./Chill";
import { cast } from "./guest";

// Ảnh hay video riêng cho khung bên phải tấm thiệp: thả file vào public/ là xong (dò một lần lúc khởi động hay lúc build)
const MEDIA = ["invite-media.mp4", "invite-media.webm", "invite-media.jpg", "invite-media.png", "invite-media.webp"].find((f) => existsSync(`public/${f}`));

export const metadata: Metadata = {
  title: "Gió cuốn mất mũ — cùng Phú tốt nghiệp",
  description: "Một hòn đảo nhỏ trên mây, gió cuốn mất mũ cử nhân của Phú ngay trước lễ tốt nghiệp. Vào tìm giúp nhé!",
  // chữ hiện cạnh ảnh khi dán link vào Zalo, Messenger; ảnh là opengraph-image.jpg cùng thư mục
  openGraph: { title: `Thiệp mời lễ tốt nghiệp của ${EVENT.name}`, description: `${EVENT.date} · ${EVENT.place}. Mở thiệp xem ${EVENT.name} nhắn gì nhé!`, locale: "vi_VN", type: "website" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" }; // tràn cả phần tai thỏ, nút tự né bằng safe-area

async function Guest({ searchParams }: Pick<PageProps<"/chill">, "searchParams">) {
  const who = cast(await searchParams);
  return <Chill key={JSON.stringify(who)} who={who} media={MEDIA ? `/${MEDIA}` : ""} />;
}

// Ví dụ: /chill?to=Lan&goi=chị&xung=em (các tham số khác xem guest.ts)
export default function Page({ searchParams }: PageProps<"/chill">) {
  return (
    <Suspense>
      <Guest searchParams={searchParams} />
    </Suspense>
  );
}
