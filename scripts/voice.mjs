// Danh sách câu cần thu giọng cho mọi cách xưng hô có sẵn; scripts/voice.py gọi file này để lấy JSON.
import { pathToFileURL } from "node:url";
import { SELF, cast } from "../app/chill/guest.ts";
import { book } from "../app/chill/voice.ts";

const PAIRS = [["bạn", ""], ["các bạn", ""], ["bạn", "mình"], ["các bạn", "mình"], ["bạn", "tớ"], ["các bạn", "tớ"], ["cậu", "tớ"], ["cô", "em"], ...Object.entries(SELF)];
export const jobs = () => {
  const out = new Map(); // khoá là vai và lời đọc, để hai câu khác nhau trùng tên file thì test bắt được
  for (const [goi, xung] of PAIRS) for (const nv of ["nam", "nu"])
    for (const { role, text, file } of book(cast({ to: "A,B,C,D", goi, xung, nv: Array(4).fill(nv).join() }))) out.set(`${role}|${text}`, { role, text, file });
  return [...out.values()];
};
if (import.meta.url === pathToFileURL(process.argv[1]).href) console.log(JSON.stringify(jobs()));
