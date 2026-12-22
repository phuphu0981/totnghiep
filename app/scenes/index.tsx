// Sổ đăng ký 15 chương: id trong script.ts → phần vẽ.
import type { FC } from "react";
import { GAP, SHOTS } from "../script.ts";
import { C } from "../paper.tsx";
import { Birth } from "./birth.tsx";
import { AuroraScene } from "./aurora.tsx";
import { Boil } from "./boil.tsx";
import { Flat } from "./flat.tsx";
import { Hud } from "./hud.tsx";
import { Crt } from "./crt.tsx";
import { Island } from "./island.tsx";
import { Line } from "./line.tsx";
import { Memphis } from "./memphis.tsx";
import { Liquid } from "./liquid.tsx";
import { Manga } from "./manga.tsx";
import { Morph } from "./morph.tsx";
import { Pixel } from "./pixel.tsx";
import { Dream } from "./bubble.tsx";
import { Sticker } from "./sticker.tsx";
import { Toon } from "./toon.tsx";

export type Scene = FC<{ t: number; to: string }>;

export const DRAW: Record<string, Scene> = {
  birth: Birth, boil: Boil, toon: Toon, hud: Hud, bubble: Dream, morph: Morph, memphis: Memphis, manga: Manga,
  flat: Flat, line: Line, island: Island, liquid: Liquid, pixel: Pixel, sticker: Sticker, crt: Crt, aurora: AuroraScene,
};

// Đầu cuộn phim: tựa ở đầu cuộn, trên mỗi ô là số chương và tên chương
export function PageHead() {
  return (
    <g>
      <text className="place" x={GAP} y={104} fontSize={104} fontWeight={800} letterSpacing={22} fill={C.ink}>PHÚ LỚN LÊN</text>
      <text className="print" x={GAP + 1180} y={100} fontSize={44} fontStyle="italic" fill={C.ink}>từ làng Phương Nhị tới Hội trường lớn UTT</text>
      {SHOTS.map((s, i) => <text key={s.id} className="place" x={s.x + 6} y={196} fontSize={44} fontWeight={800} letterSpacing={6} fill={C.ink}><tspan opacity={0.45}>{String(i + 1).padStart(2, "0")}</tspan>{"  " + s.title}</text>)}
    </g>
  );
}
// Bảng 15 style (?sheet=1): mỗi chương một khung đại diện, xếp 5 × 3
export function Sheet({ page: _ }: { page: number }) {
  const k = 0.153, w = 1280 * k, h = 720 * k;
  return (
    <g>
      <rect width={1280} height={720} fill="#16130F" />
      <text className="tall" x={40} y={54} fontSize={34} fill="#F1E8D2" letterSpacing={2}>PHÚ LỚN LÊN · {SHOTS.length} CHƯƠNG</text>
      {SHOTS.map((s, i) => {
        const x = 40 + (i % 6) * (w + 5), y = 84 + Math.floor(i / 6) * (h + 64), Draw = DRAW[s.id];
        return (
          <g key={s.id} transform={`translate(${x},${y})`}>
            <clipPath id={`sh-${s.id}`}><rect width={1280} height={720} /></clipPath>
            <g transform={`scale(${k})`} clipPath={`url(#sh-${s.id})`}><Draw t={s.poster} to="" /></g>
            <text className="tall" y={h + 26} fontSize={19} fill="#F69322">{String(i + 1).padStart(2, "0")}</text>
            <text className="tall" x={30} y={h + 26} fontSize={16} fill="#F1E8D2">{s.title}</text>
            <text className="place" y={h + 46} fontSize={10} fill="#F1E8D2" opacity={0.6} letterSpacing={0.5}>{s.style.toUpperCase()}</text>
          </g>
        );
      })}
    </g>
  );
}
