// Vẽ một cảnh gồm nhiều khối 3D (app/solid.ts) thành các lớp SVG: nền sân, bóng đổ, rồi các khối xếp từ xa tới gần.
import type { ReactNode } from "react";
import { solid, type Cam, type Tf } from "../solid.ts";

// m: tên khối trong models/phim.sculta. c: màu (cách tô do `paint` quyết định). sh: có đổ bóng không.
// bias: đẩy lớp vẽ ra trước (mét). pat: hoạ tiết phủ lên mặt trên. ink: false thì không viền (vật mảnh, hạt nhỏ).
// on: tên khối mà vật này gắn lên (ô kính trên tường, đồng hồ trên tháp): vẽ ngay sau khối đó thay vì xếp theo độ gần của riêng nó.
// ghost: chỉ đổ bóng, không vẽ (bóng mây lướt trên sân).
export type Item = { m: string; c: string; T?: Tf; sh?: boolean; bias?: number; pat?: string; ink?: boolean; on?: string; ghost?: boolean };

export function Solids({ cam, floor = [], items, paint, line, lw, shade, boil = 0 }: {
  cam: Cam; floor?: Item[]; items: Item[]; line: string; lw: number; boil?: number; // boil: hạt giống nét sôi
  paint: (c: string) => [string, string, string]; // màu của mặt trên, mặt nắng, mặt khuất
  shade?: (d: string, ground: string) => ReactNode; // d: bóng của mọi khối gộp lại; ground: mặt sân, để cắt bóng khỏi tràn ra ngoài
}) {
  const one = (it: Item, key: number, shadow: boolean) => ({ it, key, d: solid(it.m, cam, it.T, shadow, undefined, boil) });
  const base = floor.map((it, i) => one(it, i, false));
  const all = items.map((it, i) => one(it, i, !!shade && it.sh !== false)), host = new Map(all.map((a) => [a.it.m, a.d.z]));
  const key = (a: (typeof all)[number]) => (a.it.on ? host.get(a.it.on) ?? a.d.z : a.d.z) + (a.it.bias ?? 0);
  all.sort((a, b) => key(a) - key(b));
  const draw = ({ it, key, d }: (typeof all)[number]) => {
    const [top, lit, dark] = paint(it.c);
    return (
      <g key={key}>
        {d.dark && <path d={d.dark} fill={dark} />}
        {d.lit && <path d={d.lit} fill={lit} />}
        {d.top && <path d={d.top} fill={top} />}
        {it.pat && d.top && <path d={d.top} fill={it.pat} />}
        {it.ink !== false && <path d={d.ink} fill="none" stroke={line} strokeWidth={lw} strokeLinecap="round" />}
      </g>
    );
  };
  return (
    <g strokeLinejoin="round">
      {base.map(draw)}
      {shade?.(all.map((a) => a.d.shade).join(""), base[0]?.d.top ?? "")}
      {all.map((a) => !a.it.ghost && draw(a))}
    </g>
  );
}
