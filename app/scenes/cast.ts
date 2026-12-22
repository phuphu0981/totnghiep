// Dàn diễn viên: Phú luôn mặc màu cam UTT ở mọi style (như linh vật giữ nguyên màu), thằng bạn thân tóc nâu úp nồi, đeo kính, áo xanh rêu.
import { C, type Look } from "../paper.tsx";

export const PANTS = "#3D4F7A";
export const PHU = {
  baby: { age: "baby", shirt: C.orangeL, pants: C.orangeL },
  kid: { age: "kid", shirt: C.orange, pants: PANTS, bag: true },
  teen: { age: "teen", shirt: C.orange, pants: PANTS },
  adult: { age: "adult", shirt: C.orange, pants: PANTS },
} satisfies Record<string, Look>;
export const BUD = { shirt: C.sageD, pants: "#4A4440", hair: "#5A3E2B", glasses: true, cut: "bowl" as const };
