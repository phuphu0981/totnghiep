// Giọng đọc tiếng Việt miền Bắc, thu sẵn bằng VieNeu-TTS thành public/chill/voice/*.mp3 (scripts/voice.py), nên máy nào cũng nghe như nhau.
// Mỗi câu tải lúc cần. Cách xưng hô lạ chưa thu thì câu có xưng hô im lặng.
import { decode, talk } from "../sound.ts";
import { say, type Cast } from "./guest.ts";
import { SPEECH, SPOKEN, type Who } from "./story.ts";

/** Bỏ emoji, đổi dấu ba chấm thành chỗ ngắt cho giọng đọc tự nhiên. */
export const clean = (s: string) => s.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, "").replace(/[“”"]/g, "").replace(/…/g, ", ").replace(/\s+([,.!?])/g, "$1").replace(/\s+/g, " ").trim().replace(/,$/, ".");

/** Vai đọc: Phú và lời dẫn có một giọng, khách và từng bạn đi cùng có giọng nam, giọng nữ theo hình dáng nhân vật. */
const roleOf = (c: Cast, who: Who | "tell") => (who === "phu" || who === "tell" ? who : `${who}-${c.friends[who === "me" ? 0 : +who.slice(1)]?.look.style === "short" ? "nam" : "nu"}`);
const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0)!, 16777619); return (h >>> 0).toString(36); };

/** Mọi câu có tiếng của nhóm khách này: câu hiện trên màn hình, vai đọc, lời đọc, tên file. */
export const book = (c: Cast) => SPEECH.map(([who, line]) => {
  const role = roleOf(c, who), text = clean(say({ ...c, ai: c.goi }, SPOKEN[line] ?? line));
  return { key: `${who}|${clean(say(c, line))}`, role, text, file: hash(`${role}|${text}`) };
});

let lines: ReturnType<typeof book> = [], muted = false, turn = 0, stop: (() => void) | null = null;
const loaded = new Map<string, Promise<AudioBuffer | null>>();
const load = (file: string) => {
  let p = loaded.get(file);
  if (!p) loaded.set(file, p = fetch(`/chill/voice/${file}.mp3`).then((r) => (r.ok ? r.arrayBuffer().then(decode) : null)).catch(() => { loaded.delete(file); return null; })); // rớt mạng thì lần sau tải lại
  return p;
};

/** Gọi một lần khi khách bấm vào game: lập danh sách câu, tải trước lời dẫn mở đầu. */
export function warm(c: Cast) { lines = book(c); lines.filter((l) => l.role === "tell").slice(0, 3).forEach((l) => load(l.file)); }
export const hush = () => { turn++; stop?.(); stop = null; };
export function setVoiceMuted(m: boolean) { muted = m; if (m) hush(); }

/** Đọc một câu, cắt câu đang đọc dở để không chồng giọng; tải sẵn câu kế tiếp. */
export async function speak(text: string, who: Who | "tell") {
  hush();
  const i = lines.findIndex((l) => l.key === `${who}|${clean(text)}`), mine = turn;
  if (muted || i < 0) return;
  const sound = load(lines[i].file);
  if (lines[i + 1]) load(lines[i + 1].file);
  const b = await sound;
  if (b && mine === turn) stop = talk(b);
}
