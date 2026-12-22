import { notFound } from "next/navigation";
import Reel from "./Reel";

// Trang dựng video cho khung thiệp: chỉ dùng khi phát triển (scripts/reel.mjs chụp từng khung rồi ghép bằng ffmpeg).
export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Reel />;
}
