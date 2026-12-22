// Giọng đọc tiếng Việt bằng Web Speech API. Máy không có giọng tiếng Việt thì im lặng chứ không đọc bằng giọng tiếng Anh.
export type Kind = "phu" | "me" | "pal" | "tell"; // Phú nói, khách nói, bạn đi cùng nói, lời dẫn

/** Bỏ emoji, đổi dấu ba chấm thành chỗ ngắt cho giọng đọc tự nhiên. */
export const clean = (s: string) => s.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, "").replace(/[“”"]/g, "").replace(/…/g, ", ").replace(/\s+([,.!?])/g, "$1").replace(/\s+/g, " ").trim().replace(/,$/, ".");

/** Chọn giọng tiếng Việt, ưu tiên giọng tự nhiên (online, natural). */
export const pickVoice = <V extends { lang: string; name: string }>(voices: readonly V[]) => {
  const vi = voices.filter((v) => /^vi([-_]|$)/i.test(v.lang));
  return vi.find((v) => /natural|online|google/i.test(v.name)) ?? vi[0] ?? null;
};

const synth = () => (typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null);
let voice: SpeechSynthesisVoice | null = null, muted = false;

/** Gọi một lần khi vào game: danh sách giọng có thể tới sau. */
export function warm() {
  const s = synth();
  if (!s) return;
  const load = () => { voice = pickVoice(s.getVoices()); };
  load();
  s.addEventListener?.("voiceschanged", load);
}
export const hush = () => synth()?.cancel();
export function setVoiceMuted(m: boolean) { muted = m; if (m) hush(); }

/** Đọc một câu, cắt câu đang đọc dở để không chồng giọng. */
export function speak(text: string, kind: Kind) {
  const s = synth(), line = clean(text);
  if (!s || muted || !voice || !line) return;
  s.cancel();
  const u = new SpeechSynthesisUtterance(line);
  u.voice = voice; u.lang = voice.lang;
  u.rate = kind === "tell" ? 0.95 : 1.05;
  u.pitch = kind === "phu" ? 1.15 : kind === "me" ? 0.92 : kind === "pal" ? 1.3 : 1;
  u.volume = 0.95;
  s.speak(u);
}
