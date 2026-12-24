// Toàn bộ âm thanh tổng hợp bằng WebAudio, không cần file: tiếng động theo chất liệu (giấy, nước, máy, trò chơi)
// và 15 bài nhạc nền ngắn, mỗi chương một thể loại đúng với style của nó. Nhạc xếp theo giờ phim nên luôn khớp hình.
import type { Snd } from "./script.ts";

let ctx: AudioContext | null = null;
let master: GainNode, bus: GainNode, noiseBuf: AudioBuffer;
let rain: { src: AudioBufferSourceNode; g: GainNode } | null = null;

function ac() {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.connect(ctx.destination);
    bus = ctx.createGain(); // nhạc nền nhỏ hơn tiếng động
    bus.gain.value = 0.5;
    bus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return ctx;
}
export const unlock = () => void ac().resume();
export const setPaused = (p: boolean) => { if (ctx) void (p ? ctx.suspend() : ctx.resume()); };
/** Giọng đọc (file mp3) đi chung AudioContext với tiếng động nên điện thoại chỉ cần mở khoá một lần. */
export const decode = (b: ArrayBuffer) => ac().decodeAudioData(b);
export function talk(b: AudioBuffer) { const s = ac().createBufferSource(); s.buffer = b; s.connect(master); s.start(); return () => s.stop(); }
export const setMuted = (m: boolean) => { ac(); master.gain.value = m ? 0 : 1; };

function tone(f: number, dur: number, type: OscillatorType, vol: number, at = 0, slide?: number, dest: AudioNode = master) {
  const c = ac(), t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(Math.min(f, c.sampleRate / 2), t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.01, dur / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(dest);
  o.start(t);
  o.stop(t + dur + 0.02);
}
// tiếng xì lọc qua một dải; sweep: tần số lọc trượt tới đó trong lúc kêu
function noise(dur: number, vol: number, f: number, type: BiquadFilterType = "bandpass", at = 0, sweep?: number, q = 1) {
  const c = ac(), t = c.currentTime + at, src = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
  src.buffer = noiseBuf;
  fl.type = type;
  fl.Q.value = q;
  fl.frequency.setValueAtTime(f, t);
  if (sweep) fl.frequency.exponentialRampToValueAtTime(sweep, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.008, dur / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(fl).connect(g).connect(master);
  src.start(t, Math.random() * 1.5);
  src.stop(t + dur + 0.02);
}
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
// mộc cầm: thanh gỗ gõ, tắt nhanh
const xylo = (f: number, at = 0, v = 0.2, dest?: AudioNode) => { tone(f, 0.3, "sine", v, at, undefined, dest); tone(f * 3.93, 0.07, "sine", v * 0.35, at, undefined, dest); };
// hộp nhạc / chuông glockenspiel: ngân dài, có bồi âm kim loại
const glock = (f: number, at = 0, v = 0.1, dur = 1.5, dest?: AudioNode) => { tone(f, dur, "sine", v, at, undefined, dest); tone(f * 2.76, dur * 0.35, "sine", v * 0.25, at, undefined, dest); tone(f * 5.4, dur * 0.15, "sine", v * 0.1, at, undefined, dest); };

let stepN = 0;
// sói hú: giọng trượt lên, rung nhẹ rồi trôi xuống, qua lọc mềm và một lớp vọng cho xa xăm
let echo: GainNode | null = null;
function howl() { // trầm, mềm, vọng xa: giọng chính trượt chậm, một giọng phụ lệch nhẹ ở xa phía sau
  const c = ac(), t = c.currentTime;
  if (!echo) {
    echo = c.createGain();
    const d = c.createDelay(1.5), fb = c.createGain(), lp = c.createBiquadFilter(), d2 = c.createDelay(1.5), g2 = c.createGain();
    d.delayTime.value = 0.46; d2.delayTime.value = 0.83; fb.gain.value = 0.42; g2.gain.value = 0.22; lp.type = "lowpass"; lp.frequency.value = 850;
    echo.connect(d).connect(lp).connect(fb).connect(d); lp.connect(master); echo.connect(d2).connect(g2).connect(lp);
  }
  const voice = (start: number, k: number, v: number) => {
    const o = c.createOscillator(), o2 = c.createOscillator(), lfo = c.createOscillator(), depth = c.createGain(), soft = c.createBiquadFilter(), g = c.createGain(), g2 = c.createGain(), at = t + start;
    o.type = "sine"; o2.type = "triangle"; soft.type = "lowpass"; soft.frequency.value = 950; soft.Q.value = 0.4; g2.gain.value = 0.06;
    for (const [x, m] of [[o, 1], [o2, 2]] as const) { const f = 220 * k * m; x.frequency.setValueAtTime(f, at); x.frequency.exponentialRampToValueAtTime(f * 1.78, at + 0.95); x.frequency.setValueAtTime(f * 1.78, at + 2); x.frequency.exponentialRampToValueAtTime(f * 1.2, at + 4); }
    lfo.frequency.value = 4.2; depth.gain.value = 5; lfo.connect(depth); depth.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(v, at + 0.9); g.gain.setValueAtTime(v, at + 2.6); g.gain.exponentialRampToValueAtTime(0.0001, at + 4.3);
    o.connect(soft); o2.connect(g2).connect(soft); soft.connect(g); g.connect(master); g.connect(echo!);
    [o, o2, lfo].forEach((x) => { x.start(at); x.stop(at + 4.4); });
  };
  voice(0, 1, 0.075);
  voice(0.35, 0.97, 0.03); // con thứ hai đáp lại từ xa
}
const STAR = [0, 2, 4, 7, 9]; // ngũ cung: nhặt liền tay thì nốt leo dần
export const sparkle = (k: number) => { const m = 79 + STAR[k % 5] + 12 * Math.min(2, Math.floor(k / 5)); glock(hz(m), 0, 0.09, 1.1); glock(hz(m + 7), 0.07, 0.04, 0.8); };
const STEP = [72, 74, 76, 79, 81, 84].map(hz);

export const sfx: Record<Snd, () => void> = {
  // tiếng giấy đập: tách cao, thân giấy, bịch trầm
  slap: () => { noise(0.02, 0.45, 4200, "highpass"); noise(0.12, 0.35, 900); tone(120, 0.16, "sine", 0.4, 0, 55); },
  bigslap: () => { noise(0.03, 0.7, 3500, "highpass"); noise(0.22, 0.5, 700); tone(85, 0.42, "sine", 0.7, 0, 38); noise(0.5, 0.15, 300, "lowpass"); },
  // kéo: hai tiếng kim loại khép lưỡi và một tiếng ngân ngắn
  snip: () => { noise(0.012, 0.3, 6500, "highpass"); noise(0.012, 0.3, 5200, "highpass", 0.06); tone(4300, 0.22, "sine", 0.04, 0.06); },
  tear: () => { for (let i = 0; i < 18; i++) noise(0.035, 0.12 + Math.random() * 0.2, 1400 + Math.random() * 2800, "bandpass", i * 0.028 + Math.random() * 0.015, undefined, 2.5); },
  step: () => xylo(STEP[stepN++ % STEP.length]),
  // còi trượt: mũ bật lên rồi rơi xuống
  whistle: () => { tone(520, 0.38, "sine", 0.13, 0, 1600); tone(1600, 0.34, "sine", 0.11, 0.4, 480); },
  stamp: () => { sfx.bigslap(); tone(55, 0.6, "sine", 0.5, 0.01); },
  pin: () => { noise(0.01, 0.3, 5000, "highpass"); glock(hz(91), 0.02, 0.07, 0.8); },
  pop: () => tone(650, 0.07, "sine", 0.14, 0, 1300),
  splash: () => { noise(0.7, 0.45, 2600, "lowpass", 0, 280); for (let i = 0; i < 6; i++) tone(350 + Math.random() * 700, 0.06, "sine", 0.05, 0.08 + i * 0.05, 1000); },
  chime: () => [84, 88, 91, 96].forEach((m, i) => glock(hz(m), i * 0.07, 0.06, 1)),
  zzz: () => tone(240, 0.6, "sine", 0.04, 0, 180),
  // kèn chào mừng: trống dồn rồi hợp âm Đô trưởng ngân dài
  fanfare: () => {
    [0, 0.07, 0.14].forEach((at) => noise(0.06, 0.18, 1200, "bandpass", at));
    [60, 64, 67].forEach((m, i) => tone(hz(m), 0.13, "sawtooth", 0.05, 0.22 + i * 0.09));
    [60, 64, 67, 72].forEach((m) => { tone(hz(m), 1.3, "sawtooth", 0.035, 0.5); tone(hz(m) * 1.004, 1.3, "triangle", 0.07, 0.5); });
    [96, 100, 103, 108].forEach((m, i) => glock(hz(m), 0.55 + i * 0.05, 0.04, 0.6));
  },
  applause: () => { for (let i = 0; i < 110; i++) noise(0.03, 0.04 + Math.random() * 0.06, 900 + Math.random() * 2000, "bandpass", Math.random() * 3 * (0.15 + i / 110)); },
  // gần như im lặng trước cú đập lớn nhất: một tiếng vĩ cầm rung rất mỏng
  whoosh: () => noise(0.45, 0.28, 400, "bandpass", 0, 2600),
  // ---- 15 style mới
  boing: () => { tone(190, 0.28, "sine", 0.2, 0, 560); tone(380, 0.2, "triangle", 0.06, 0.02, 900); },
  ding: () => { glock(hz(96), 0, 0.09, 1.2); glock(hz(103), 0.01, 0.05, 1); },
  scratch: () => { noise(0.09, 0.3, 2600, "bandpass", 0, 500, 3); noise(0.12, 0.3, 500, "bandpass", 0.1, 2800, 3); },
  beep: () => tone(1760, 0.07, "square", 0.035),
  lock: () => { [1175, 1397, 1760].forEach((f, i) => tone(f, 0.07, "square", 0.04, i * 0.08)); tone(2349, 0.5, "sine", 0.06, 0.26); noise(0.03, 0.25, 4000, "highpass", 0.26); },
  alarm: () => { for (let i = 0; i < 4; i++) tone(i % 2 ? 660 : 880, 0.16, "square", 0.045, i * 0.18); },
  static: () => { noise(0.7, 0.16, 5000, "highpass"); noise(0.7, 0.1, 900, "bandpass", 0, 2400); tone(60, 0.7, "sawtooth", 0.03); },
  gloop: () => { tone(320, 0.2, "sine", 0.22, 0, 85); tone(110, 0.16, "sine", 0.18, 0.14, 300); },
  drip: () => { tone(1500, 0.07, "sine", 0.12, 0, 520); tone(700, 0.1, "sine", 0.05, 0.06, 1300); },
  coin: () => { tone(988, 0.07, "square", 0.05); tone(1319, 0.3, "square", 0.05, 0.07); },
  jump: () => tone(280, 0.14, "square", 0.05, 0, 760),
  click: () => { noise(0.008, 0.3, 5000, "highpass"); tone(2100, 0.03, "sine", 0.06); },
  tick: () => tone(3100, 0.018, "square", 0.03),
  shimmer: () => [96, 100, 103, 107, 110, 115].forEach((m, i) => glock(hz(m), i * 0.05, 0.035, 1.4)),
  drum: () => { tone(150, 0.32, "sine", 0.42, 0, 62); tone(300, 0.09, "triangle", 0.1, 0, 170); noise(0.07, 0.16, 900, "bandpass"); }, // trống trường: không rung máy
  thud: () => { tone(95, 0.34, "sine", 0.5, 0, 38); noise(0.2, 0.2, 260, "lowpass"); },
  squish: () => { noise(0.13, 0.16, 500, "bandpass", 0, 1700, 2); tone(150, 0.16, "sine", 0.14, 0, 260); },
  swell: () => {
    const c = ac(), t = c.currentTime;
    [48, 55, 60, 64, 67].forEach((m, i) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = i ? "triangle" : "sine"; o.frequency.value = hz(m) * (1 + (i - 2) * 0.002);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 1.3); g.gain.linearRampToValueAtTime(0.0001, t + 2.6);
      o.connect(g).connect(master); o.start(t); o.stop(t + 2.7);
    });
  },
  laser: () => tone(1900, 0.2, "sawtooth", 0.05, 0, 180),
  snare: () => { noise(0.3, 0.4, 1900, "bandpass", 0, undefined, 0.7); tone(210, 0.1, "triangle", 0.2, 0, 120); },
  riser: () => { noise(0.85, 0.12, 300, "bandpass", 0, 6000, 2); tone(220, 0.85, "sawtooth", 0.02, 0, 880); },
  pen: () => noise(1.3, 0.035, 3200, "bandpass", 0, 4200, 1.5),
  hit: () => { tone(70, 0.5, "sine", 0.6, 0, 34); noise(0.25, 0.4, 900); [57, 64, 69, 72].forEach((m) => tone(hz(m), 0.9, "sawtooth", 0.03)); noise(1.2, 0.12, 7000, "highpass"); },
  tread: () => noise(0.07, 0.05, 650 + Math.random() * 300, "bandpass", 0, 300), // bước chân trên cỏ
  // dạo chơi /chill: chuông xe tuần lộc, còi tàu hơi nước, pháo hoa nổ xa, tiếng vuốt thú, gió giật
  bells: () => [0, 0.15, 0.3, 0.45, 0.6, 0.75].forEach((at, i) => { glock(hz(i % 2 ? 100 : 103), at, 0.022, 0.35); noise(0.03, 0.012, 9000, "highpass", at); }),
  toot: () => [[0, 0.35], [0.5, 1.1]].forEach(([at, d]) => [349, 440, 523].forEach((f) => { tone(f, d, "triangle", 0.045, at, f * 0.97); noise(d, 0.012, f * 4, "bandpass", at, undefined, 4); })),
  burst: () => { tone(90, 0.45, "sine", 0.16, 0, 40); noise(0.5, 0.07, 900, "bandpass", 0, 300); for (let i = 0; i < 7; i++) noise(0.02, 0.03, 5000, "highpass", 0.15 + Math.random() * 0.7); },
  dash: () => { noise(0.28, 0.32, 450, "bandpass", 0, 3200, 1.4); tone(260, 0.16, "triangle", 0.06, 0, 820); }, // lướt
  yip: () => { tone(1050, 0.08, "triangle", 0.09, 0, 1500); tone(1200, 0.1, "triangle", 0.08, 0.12, 1750); }, // cáo cười khúc khích
  land: () => { tone(140, 0.12, "sine", 0.16, 0, 70); noise(0.08, 0.08, 520); },
  gust: () => { noise(3.2, 0.34, 240, "bandpass", 0, 1600, 1.1); noise(2.2, 0.14, 900, "bandpass", 0.4, 2800, 2); noise(1.6, 0.05, 2400, "bandpass", 0.9, 1200, 6); }, // gió: tiếng ù, tiếng rít mỏng lướt qua
  // tiếng thú: ngắn, cao, dễ thương
  woof: () => [0, 0.2].forEach((at, i) => { tone(560 + i * 60, 0.1, "triangle", 0.12, at, 300); noise(0.06, 0.08, 900, "bandpass", at); }),
  meow: () => { tone(640, 0.18, "triangle", 0.08, 0, 960); tone(960, 0.32, "triangle", 0.07, 0.17, 560); },
  squeak: () => { tone(1800, 0.06, "sine", 0.05, 0, 2500); tone(2100, 0.06, "sine", 0.04, 0.09, 2700); },
  baa: () => { for (let i = 0; i < 7; i++) tone(310 - i * 4, 0.08, "sawtooth", 0.03, i * 0.065, 290); },
  bleat: () => { tone(880, 0.24, "triangle", 0.06, 0, 620); tone(1760, 0.12, "sine", 0.015, 0, 1300); },
  hoot: () => { tone(420, 0.24, "sine", 0.12, 0, 380); tone(400, 0.42, "sine", 0.12, 0.32, 350); },
  quack: () => [0, 0.16].forEach((at) => { tone(620, 0.11, "sawtooth", 0.035, at, 380); noise(0.09, 0.05, 1300, "bandpass", at, 700, 4); }),
  // đồ vật
  thunk: () => { tone(180, 0.14, "sine", 0.2, 0, 90); noise(0.05, 0.1, 1200); }, // ngồi xuống ghế gỗ
  creak: () => { noise(0.38, 0.05, 1900, "bandpass", 0, 900, 14); tone(230, 0.36, "sawtooth", 0.01, 0, 190); }, // xích đu kẽo kẹt
  lift: () => { noise(1.4, 0.14, 300, "bandpass", 0, 1500, 1.4); [91, 96, 100].forEach((m, i) => glock(hz(m), 0.3 + i * 0.12, 0.04, 1.2)); }, // đèn trời được gió nâng
  clack: () => { noise(0.03, 0.09, 2200, "highpass"); noise(0.03, 0.08, 1800, "highpass", 0.1); tone(90, 0.06, "sine", 0.07); tone(90, 0.06, "sine", 0.06, 0.1); }, // bánh tàu qua mối ray
  howl: () => howl(),
  rainOn: () => {
    if (rain) return;
    const c = ac(), src = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    src.buffer = noiseBuf; src.loop = true;
    fl.type = "bandpass"; fl.frequency.value = 2400; fl.Q.value = 0.4;
    g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.exponentialRampToValueAtTime(0.09, c.currentTime + 0.8);
    src.connect(fl).connect(g).connect(master);
    src.start();
    rain = { src, g };
  },
  rainOff: () => {
    if (!rain || !ctx) return;
    rain.g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.3);
    rain.src.stop(ctx.currentTime + 1.5);
    rain = null;
  },
  // ---- tiếng chuyển cảnh (bắt đầu T_IN giây trước nhát cắt, đỉnh rơi đúng nhát cắt)
  "tr-tear": () => { sfx.tear(); noise(0.5, 0.2, 300, "bandpass", 0.1, 1800); tone(90, 0.3, "sine", 0.3, 0.42, 45); },
  // cánh cổng mở: tiếng rung trượt lên, "bụp" một cái, rồi rơi xuống
  "tr-portal": () => { tone(160, 0.44, "sine", 0.14, 0, 1300); tone(164, 0.44, "triangle", 0.07, 0, 1340); noise(0.4, 0.1, 500, "bandpass", 0.05, 3500, 3); tone(90, 0.16, "sine", 0.3, 0.44, 40); tone(1300, 0.5, "sine", 0.09, 0.46, 300); },
  // máy quét: hai nốt dò lên, tiếng quét trượt xuống, một tiếng "bíp" xác nhận
  // tắt đèn hình: tiếng rít tụt xuống, "tạch" rơ-le, tiếng ù tắt dần
  "tr-power": () => { tone(2400, 0.4, "sawtooth", 0.035, 0, 90); noise(0.02, 0.3, 3000, "highpass", 0.41); tone(60, 0.5, "sine", 0.25, 0.42, 48); tone(120, 0.4, "sine", 0.06, 0.42); },
  "tr-scan": () => { tone(300, 0.42, "sine", 0.1, 0, 3200); tone(3200, 0.45, "sine", 0.08, 0.42, 260); [0.42, 0.52, 0.62].forEach((at, i) => tone(1568 + i * 392, 0.05, "square", 0.04, at)); noise(0.5, 0.06, 6000, "highpass", 0.3); },
  // bừng tỉnh: tụ đèn nạp rít lên, nổ trắng, rồi chuông gió tan dần
  "tr-flash": () => { tone(2000, 0.4, "sine", 0.05, 0, 9000); noise(0.06, 0.5, 6000, "highpass", 0.4); tone(60, 0.5, "sine", 0.35, 0.4, 30); [103, 100, 96, 91].forEach((m, i) => glock(hz(m), 0.46 + i * 0.09, 0.05, 1.2)); },
  // trăng khép lại: tiếng "u" tròn trượt xuống, một giọt hộp nhạc rơi đúng lúc khép kín
  "tr-iris": () => { tone(620, 0.42, "sine", 0.16, 0, 150); tone(930, 0.42, "sine", 0.05, 0, 225); glock(hz(79), 0.42, 0.1, 1.4); tone(150, 0.5, "sine", 0.14, 0.44, 520); },
  // khối mô-đun lật: năm tiếng gỗ đều nhịp, đúng một hợp âm ba cơ bản
  // khung giấy khép lại rồi mọc ra: mộc cầm rải lên, một hơi gió nhẹ
  "tr-frame": () => { [60, 64, 67, 72, 76, 79].forEach((m, i) => xylo(hz(m), i * 0.07, 0.11)); noise(0.5, 0.06, 1400, "bandpass", 0, 3200); glock(hz(84), 0.44, 0.07, 1.2); },
  // sân khấu tạp kỹ: trống dồn, chũm choẹ, rồi kèn "tèn ten"
  // mực quét qua trang giấy: tiếng cọ sột soạt sớm một nhịp, rồi cú đập của khung hình đảo màu
  "tr-ink": () => { for (let i = 0; i < 4; i++) noise(0.13, 0.2, 2400 - i * 300, "bandpass", i * 0.09, 900, 0.8); tone(82, 0.34, "sine", 0.5, 0.42, 36); noise(0.16, 0.28, 1300, "bandpass", 0.42, undefined, 0.7); },
  // mảng màu phẳng trượt qua: còi kéo vút lên rồi "pốp" bật lại
  "tr-wipe": () => { tone(260, 0.4, "triangle", 0.16, 0, 1300); noise(0.4, 0.1, 500, "bandpass", 0, 3000); tone(880, 0.09, "sine", 0.2, 0.42, 1760); tone(1320, 0.12, "sine", 0.12, 0.52, 660); },
  // chấm bút: ngòi chì kéo một vòng khép lại, gõ nhẹ xuống giấy
  "tr-dot": () => { noise(0.42, 0.08, 2600, "bandpass", 0, 5200, 2); noise(0.015, 0.35, 4500, "highpass", 0.42); tone(1200, 0.05, "sine", 0.08, 0.42); glock(hz(88), 0.46, 0.06, 1.6); },
  // phố xếp hình: mộc cầm chạy lên sáu bậc như xếp gạch, chuông chốt
  "tr-tiles": () => { [60, 64, 67, 71, 74, 79].forEach((m, i) => { xylo(hz(m + 12), i * 0.075, 0.16); noise(0.01, 0.2, 4000, "highpass", i * 0.075); }); glock(hz(96), 0.5, 0.08, 1.2); },
  // sóng ập: nước rút lấy đà, đổ ập, rồi bong bóng sủi lên
  "tr-wave": () => { noise(0.45, 0.25, 2400, "lowpass", 0, 300); noise(0.9, 0.5, 300, "lowpass", 0.4, 3200); tone(110, 0.5, "sine", 0.3, 0.42, 50); for (let i = 0; i < 9; i++) tone(300 + Math.random() * 900, 0.07, "sine", 0.06, 0.6 + i * 0.06, 1400 + Math.random() * 600); },
  // máy trò chơi khởi động: hợp âm rải 8-bit chạy lên, một tiếng "ting" đồng xu
  "tr-mosaic": () => { [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => tone(hz(m), 0.06, "square", 0.05, i * 0.06)); tone(hz(48), 0.42, "triangle", 0.14, 0, hz(36)); tone(988, 0.07, "square", 0.06, 0.44); tone(1319, 0.35, "square", 0.06, 0.51); },
  // miếng dán: đập bẹp xuống, rồi tiếng bóc keo rin rít kéo dài
  "tr-peel": () => { tone(700, 0.3, "sine", 0.06, 0.1, 180); noise(0.03, 0.6, 3800, "highpass", 0.4); tone(110, 0.2, "sine", 0.5, 0.4, 50); for (let i = 0; i < 14; i++) noise(0.03, 0.1 + i * 0.012, 1800 + i * 260, "bandpass", 0.5 + i * 0.03, undefined, 6); tone(520, 0.08, "sine", 0.12, 0.95, 1040); },
  // lễ tốt nghiệp: hợp âm ấm dâng lên như hé cửa hội trường, chuông ngân
  "tr-glow": () => { [57, 64, 69, 73, 76].forEach((m, i) => { const c = ac(), o = c.createOscillator(), g = c.createGain(), t = c.currentTime; o.type = "sine"; o.frequency.value = hz(m); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.07, t + 0.5 + i * 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2); o.connect(g).connect(master); o.start(t); o.stop(t + 2.3); }); noise(1.2, 0.05, 800, "bandpass", 0, 5000); [93, 97, 100, 105].forEach((m, i) => glock(hz(m), 0.5 + i * 0.12, 0.04, 1.6)); },
};
export const stopAll = () => { sfx.rainOff(); };

// ---- nhạc nền: mỗi chương một bài, viết trên lưới móc kép (k là số thứ tự móc kép kể từ đầu chương)
const B = () => bus;
const kick = (at: number, v = 0.5) => tone(130, 0.2, "sine", v, at, 42, bus);
const hat = (at: number, v = 0.05) => noise(0.03, v, 8000, "highpass", at);
const clap = (at: number, v = 0.16) => { noise(0.12, v, 1500, "bandpass", at, undefined, 0.8); noise(0.02, v, 2300, "bandpass", at + 0.012); };
const pluck = (m: number, at: number, v = 0.08, type: OscillatorType = "triangle", dur = 0.22) => tone(hz(m), dur, type, v, at, undefined, bus);
const pad = (ms: number[], at: number, dur: number, v = 0.022, type: OscillatorType = "sawtooth") => ms.forEach((m, i) => { tone(hz(m), dur, type, v, at, undefined, bus); tone(hz(m) * 1.005, dur, "triangle", v * 1.4, at + 0.01 * i, undefined, bus); });
const bar = (k: number, n = 4) => Math.floor(k / 16) % n;

const TUNES: Record<string, (k: number, at: number) => void> = {
  // collage: boom-bap lười, bass gỗ đi bộ, đàn phím điện bấm lệch nhịp, tiếng đĩa than lép bép
  birth: (k, at) => {
    const e = k % 16, root = [50, 43, 48, 45][bar(k)];
    if (e === 0 || e === 10) kick(at, 0.45);
    if (e === 4 || e === 12) clap(at, 0.12);
    if (e % 2 === 0) hat(at + (e % 4 === 2 ? 0.03 : 0), 0.03);
    if (e % 4 === 0) tone(hz(root + [0, 7, 12, 10][e / 4] - 12), 0.3, "triangle", 0.28, at, undefined, B());
    if (e === 6) pad([root + 12, root + 15, root + 19, root + 22], at, 0.35, 0.012, "square");
    if (rnd8(k) > 0.7) noise(0.004, 0.05, 6000, "highpass", at + rnd8(k + 1) * 0.1);
  },
  // cel boil: mộc cầm và đàn gảy tinh nghịch
  boil: (k, at) => {
    const e = k % 16, mel = [72, 0, 76, 79, 0, 76, 72, 0, 74, 0, 77, 81, 0, 79, 76, 0][e];
    if (mel) xylo(hz(mel + (bar(k, 2) ? 2 : 0)), at, 0.1, bus);
    if (e % 4 === 0) pluck([48, 55, 53, 55][e / 4] + (bar(k, 2) ? 2 : 0), at, 0.2, "triangle", 0.16);
    if (e === 6 || e === 14) hat(at, 0.04);
  },
  // phim hài viễn tưởng: giai điệu sin trượt nốt kiểu theremin, bass nhảy quãng tám, trống gọn; lặng một nhịp trước trận đánh
  toon: (k, at) => {
    const e = k % 16, ch = [[45, 60, 64, 69], [41, 60, 65, 69], [43, 59, 62, 67], [40, 59, 64, 68]][bar(k)], lead = [69, 72, 76, 75, 72, 69, 68, 64][Math.floor(k / 2) % 8];
    if (k >= 60 && k < 64) return;
    if (e % 4 === 0) pluck(ch[0] - 12, at, 0.12, "triangle", 0.2); else if (e % 4 === 2) pluck(ch[0], at, 0.08, "triangle", 0.12);
    if (e % 8 === 0) kick(at, 0.5);
    if (e === 4 || e === 12) noise(0.12, 0.16, 2200, "bandpass", at, undefined, 1.2);
    if (e % 2 === 1) hat(at, 0.03);
    if (e === 0) pad(ch.slice(1), at, 1.8, 0.012, "triangle");
    if (k % 2 === 0) tone(hz(lead + 12) * (k % 4 ? 0.985 : 1.015), 0.24, "sine", 0.05, at, hz(lead + 12), B());

  },
  // HUD: xung trầm tối, tiếng bíp lác đác
  hud: (k, at) => {
    const e = k % 16;
    if (e % 4 === 0) tone(55, 0.22, "sawtooth", 0.09, at, undefined, B());
    if (e % 4 === 2) tone(55, 0.1, "sine", 0.2, at, undefined, B());
    if (e % 2 === 1) hat(at, 0.02);
    if (e === 0) pad([45, 52, 53], at, 2.4, 0.01);
    if (rnd8(k * 3) > 0.78) tone(hz([84, 91, 96, 87][k % 4]), 0.05, "sine", 0.03, at, undefined, B());
  },
  // giấc mơ bong bóng: đệm sin thoáng, hộp nhạc rải ngũ cung, bass "bụp" trượt lên như bong bóng nổi
  bubble: (k, at) => {
    const e = k % 16, ch = [[53, 57, 60, 64], [55, 59, 62, 67], [57, 60, 64, 69], [53, 57, 60, 65]][bar(k)];
    if (e === 0) ch.forEach((m) => tone(hz(m), 2.6, "sine", 0.045, at, undefined, B()));
    if (e % 4 === 0) tone(hz(ch[0] - 12), 0.22, "sine", 0.16, at, hz(ch[0] - 12) * 1.5, B());
    if (e % 2 === 0) glock(hz(ch[[0, 2, 3, 1, 2, 3, 1, 2][e / 2]] + 24), at, 0.035, 1.2, bus);
    if (e === 6 || e === 14) tone(900 + (k % 5) * 160, 0.06, "sine", 0.04, at, 1700, B());
  },
  // morph: hợp âm rải gảy, mỗi phách một nốt
  morph: (k, at) => {
    const e = k % 16, ch = [[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]][bar(k)];
    if (e % 2 === 0) pluck(ch[[0, 1, 2, 3, 2, 1, 2, 3][e / 2]] + 12, at, 0.07);
    if (e % 8 === 0) tone(hz(ch[0] - 12), 0.4, "triangle", 0.2, at, undefined, B());
    if (e % 4 === 2) hat(at, 0.03);
  },
  // Memphis: ấm và đều, piano điện đệm, mộc cầm rải, bass mềm, lắc nhẹ; cả chương một hoà âm, không đổi nhịp
  memphis: (k, at) => {
    const e = k % 16, ch = [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65]][bar(k)];
    if (e === 0) ch.forEach((m) => tone(hz(m), 1.8, "sine", 0.032, at, undefined, B()));
    if (e === 0 || e === 10) tone(hz(ch[0] - 24), 0.4, "sine", 0.2, at, undefined, B());
    if (e % 2 === 0) hat(at, 0.014);
    if ([0, 3, 6, 8, 11, 14].includes(e)) xylo(hz(ch[(e * 3) % 4] + 12), at, 0.06, bus);
    if (k >= 144 && e % 4 === 2) glock(hz(ch[(e >> 1) % 4] + 24), at, 0.03, 1.2, bus); // hè về: thêm chuông, hoà âm giữ nguyên
  },
  // manga: rock mở đầu phim hoạt hình, hợp âm năm răng cưa chặt theo móc đơn, trống gọn; lặng hẳn một nhịp trước cú nổ "ĐI!!!"
  manga: (k, at) => {
    if (k >= 40 && k < 56) return;
    const e = k % 16, root = [40, 43, 45, 38][bar(k)];
    if (e % 2 === 0) [0, 7, 12].forEach((i) => tone(hz(root + i), 0.085, "sawtooth", 0.035, at, undefined, B()));
    if (e === 0 || e === 6 || e === 8) kick(at, 0.5);
    if (e === 4 || e === 12) noise(0.14, 0.2, 1900, "bandpass", at, undefined, 0.7);
    hat(at, e % 2 ? 0.02 : 0.04);
    const mel = [76, 0, 79, 76, 0, 83, 0, 81, 79, 0, 76, 0, 74, 76, 0, 0][e];
    if (mel && k >= 56) pluck(mel, at, 0.04, "square", 0.12);
  },
  // flat vector: pop tươi, hợp âm chặt theo móc đơn
  flat: (k, at) => {
    const e = k % 16, ch = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]][bar(k)];
    if (e === 0 || e === 8 || e === 11) kick(at, 0.5);
    if (e === 4 || e === 12) clap(at, 0.14);
    if (e % 2 === 0) hat(at, 0.03);
    if (e % 4 === 2) pad(ch.map((m) => m + 12), at, 0.16, 0.014);
    if (e % 4 === 0) tone(hz(ch[0] - 24), 0.2, "triangle", 0.22, at, undefined, B());
    const mel = [84, 0, 0, 79, 0, 81, 0, 0, 84, 0, 86, 0, 88, 0, 0, 0][e];
    if (mel) pluck(mel, at, 0.05, "square", 0.14);
  },
  // line art: dương cầm nỉ thưa nốt
  line: (k, at) => {
    const e = k % 16, ch = [[50, 57, 62, 65, 69], [46, 53, 58, 62, 65], [48, 55, 60, 64, 67], [45, 52, 57, 61, 64]][bar(k)];
    const n = [0, -1, 1, -1, 2, -1, 3, -1, 4, -1, 3, -1, 2, -1, -1, -1][e];
    if (n >= 0) { tone(hz(ch[n] + 12), 1.4, "sine", n ? 0.07 : 0.1, at, undefined, B()); tone(hz(ch[n] + 24), 0.5, "sine", 0.015, at, undefined, B()); }
  },
  // màn hình đèn hình: xung vuông lạnh chạy móc đơn, tiếng ngân trầm kiên nhẫn; chỉ đúng một hợp âm trưởng, mở ra lúc ngôi sao bật sáng
  crt: (k, at) => {
    const e = k % 16, seq = [45, 52, 57, 52, 60, 57, 52, 57][Math.floor(k / 2) % 8];
    if (e === 0) { tone(55, 2.5, "sine", 0.16, at, undefined, B()); tone(82.4, 2.5, "sawtooth", 0.012, at, undefined, B()); }
    if (k >= 8 && k % 2 === 0) tone(hz(seq), 0.12, "square", 0.022, at, undefined, B());
    if (k === 33) pad([57, 61, 64, 69], at, 4.5, 0.02);
    if (k > 33 && k % 4 === 0) tone(hz([69, 73, 76, 81][(k / 4) % 4]), 0.5, "sine", 0.04, at, undefined, B());
  },
  // đảo low-poly: bộ gõ có cao độ (mộc cầm, kalimba), đệm sin mỏng, lắc nhẹ; ngũ cung nên nốt nào rơi vào cũng thuận. Không piano, không dây
  island: (k, at) => {
    const e = k % 16, low = bar(k, 2) ? -2 : 0, ost = [72, 0, 76, 79, 0, 76, 81, 0, 79, 0, 76, 72, 0, 74, 76, 0][e];
    if (ost) xylo(hz(ost + low), at, 0.06, bus);
    if (e % 8 === 0) [48, 55, 60].forEach((m) => tone(hz(m + low), 1.3, "sine", 0.04, at, undefined, B()));
    if (e % 4 === 0) pluck([48, 55, 52, 55][e / 4] + low, at, 0.14, "triangle", 0.22);
    if (e % 2 === 1) hat(at, 0.018);
  },
  // liquid: nền synth bóng, bass phồng lên, bong bóng lục bục
  liquid: (k, at) => {
    const e = k % 16, root = [38, 41, 36, 43][bar(k)];
    if (e === 0) { tone(hz(root), 2.4, "sine", 0.3, at, undefined, B()); pad([root + 24, root + 31, root + 34], at, 2.4, 0.012); }
    if (rnd8(k * 5) > 0.6) tone(260 + rnd8(k) * 500, 0.09, "sine", 0.04, at, 700 + rnd8(k + 2) * 900, B());
    if (e % 4 === 2) hat(at, 0.02);
  },
  // pixel: chiptune, lead xung vuông, bass tam giác, trống tiếng xì
  pixel: (k, at) => {
    const e = k % 16, root = [57, 53, 60, 55][bar(k)];
    const mel = [0, 4, 7, 12, 7, 4, 0, 4, 7, 12, 14, 12, 7, 4, 7, 0][e];
    if (e % 2 === 0) tone(hz(root + mel + 12), 0.1, "square", 0.035, at, undefined, B());
    if (e % 4 === 0) tone(hz(root - 12), 0.2, "triangle", 0.25, at, undefined, B());
    if (e % 8 === 4) noise(0.07, 0.12, 3000, "highpass", at);
    if (e % 4 === 2) noise(0.02, 0.06, 7000, "highpass", at);
  },
  // sticker explainer: nền giải thích công nghệ sạch, một nốt gảy lặp
  sticker: (k, at) => {
    const e = k % 16, root = [57, 57, 53, 55][bar(k)];
    if (e % 2 === 0) pluck(root + (e % 4 ? 7 : 0) + 12, at, 0.045, "triangle", 0.12);
    if (e % 4 === 0) kick(at, 0.28);
    if (e === 4 || e === 12) noise(0.02, 0.07, 3000, "highpass", at);
    if (e === 0) pad([root, root + 4, root + 7], at, 2, 0.008);
  },
  // dạo chơi /chill: lo-fi lười, hợp âm bảy trên piano điện, bass tròn, trống nỉ, giai điệu hộp nhạc thưa; vòng 8 ô nhịp
  chill: (k, at) => {
    const e = k % 16, b = bar(k, 8), ch = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59], [53, 57, 60, 64], [55, 59, 62, 65], [52, 55, 59, 62], [57, 60, 64, 67]][b];
    const lag = e % 4 === 2 ? 0.035 : e % 2 ? 0.02 : 0; // bấm trễ một chút cho lười
    if (e === 0 || e === 10) ch.forEach((m, i) => { tone(hz(m + 12), e ? 1 : 2.4, "sine", e ? 0.06 : 0.09, at + i * 0.018, undefined, B()); tone(hz(m + 24), 0.5, "sine", 0.015, at + i * 0.018, undefined, B()); });
    if (e === 0 || e === 7 || e === 10) tone(hz(ch[0] - 12), e ? 0.35 : 0.8, "sine", 0.34, at, undefined, B());
    if (e === 0 || e === 9) kick(at, 0.42);
    if (e === 4 || e === 12) noise(0.1, 0.035, 1500, "bandpass", at, undefined, 0.7);
    if (e % 2 === 0) hat(at + lag, e % 4 ? 0.012 : 0.007);
    const mel = [[76, 0, 0, 79, 0, 0, 81, 0], [79, 0, 0, 0, 74, 0, 0, 0], [77, 0, 76, 0, 72, 0, 0, 0], [74, 0, 0, 0, 0, 0, 67, 0], [72, 0, 76, 0, 0, 81, 0, 0], [83, 0, 81, 0, 79, 0, 0, 0], [74, 0, 0, 79, 0, 0, 76, 0], [72, 0, 0, 0, 0, 0, 0, 0]][b][e / 2];
    if (mel) glock(hz(mel), at + lag, 0.085, 1.8, bus);
    if (rnd8(k * 7) > 0.72) noise(0.004, 0.018, 5200, "highpass", at + rnd8(k) * 0.12); // lép bép đĩa than
  },
  // lo-fi piano + guitar mộc cho /chill: hợp âm bảy ấm, guitar rải nốt, trống chổi rất nhẹ, tiếng đĩa than; vòng 8 ô nhịp
  lofi: (k, at) => lofi(k, at, false),
  lofiNight: (k, at) => lofi(k, at, true), // đêm: bỏ trống, chỉ còn piano và guitar
  // aurora: đệm rộng, chậm, chuông lấp lánh
  aurora: (k, at) => {
    const e = k % 32, ch = [[48, 55, 60, 64, 67], [45, 52, 57, 60, 64], [41, 48, 53, 57, 60], [43, 50, 55, 59, 62]][Math.floor(k / 32) % 4];
    if (e === 0) ch.forEach((m, i) => tone(hz(m), 7.6, i ? "triangle" : "sine", i ? 0.035 : 0.09, at + i * 0.04, undefined, B()));
    if ([6, 12, 18, 22, 28].includes(e)) glock(hz(ch[1 + (e % 4)] + 24), at, 0.035, 2.4, bus);
  },
};
function lofi(k: number, at: number, night: boolean) {
  const e = k % 16, b = bar(k, 8), ch = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59], [45, 48, 52, 55], [50, 53, 57, 60], [43, 50, 55, 60], [48, 52, 55, 62]][b];
  const swing = e % 2 ? 0.045 : 0;
  if (e === 0) ch.forEach((m, i) => { tone(hz(m), 2.8, "sine", 0.07, at + i * 0.03, undefined, B()); tone(hz(m + 12), 1.2, "sine", 0.012, at + i * 0.03, undefined, B()); }); // piano điện rải nhẹ
  if (e === 8 && b % 2) ch.slice(1).forEach((m, i) => tone(hz(m + 12), 1.4, "sine", 0.035, at + i * 0.04, undefined, B()));
  if (e === 0 || e === 8) tone(hz(ch[0] - 12), e ? 0.9 : 1.6, "sine", 0.26, at, undefined, B()); // bass tròn
  if (e % 2 === 0) { const m = ch[[0, 1, 2, 3, 2, 1, 3, 2][e / 2]] + 12; tone(hz(m), 0.5, "triangle", 0.045, at + swing, undefined, B()); tone(hz(m) * 2, 0.12, "sine", 0.01, at + swing, undefined, B()); } // guitar mộc rải
  const mel = [[0, 0, 76, 0, 0, 0, 0, 0], [74, 0, 0, 0, 71, 0, 0, 0], [0, 0, 72, 0, 74, 0, 0, 0], [0, 0, 0, 0, 67, 0, 0, 0], [72, 0, 0, 0, 0, 0, 69, 0], [0, 0, 74, 0, 0, 0, 72, 0], [71, 0, 0, 0, 0, 0, 0, 0], [72, 0, 0, 0, 0, 0, 0, 0]][b][e >> 1];
  if (mel && e % 2 === 0) tone(hz(mel), 1.6, "sine", 0.05, at + 0.02, undefined, B());
  if (!night) {
    if (e === 0 || e === 7 || e === 10) kick(at, e ? 0.22 : 0.3);
    if (e === 4 || e === 12) noise(0.22, 0.03, 2600, "bandpass", at, 1400, 0.6); // trống chổi
    if (e % 2 === 0) hat(at + swing, 0.006);
  }
  if (rnd8(k * 5) > 0.8) noise(0.004, 0.014, 5200, "highpass", at + rnd8(k) * 0.12); // lép bép đĩa than
}
const rnd8 = (i: number) => { const x = Math.sin(i * 91.7 + 13.3) * 43758.5453; return x - Math.floor(x); };

// Xếp lịch các nốt có giờ trong chương nằm trong (a, b]; b ứng với "bây giờ + la" giây.
export function music(id: string, bpm: number, a: number, b: number, la: number, quiet = false) {
  const play = TUNES[id];
  if (!play || !ctx || ctx.state !== "running") return;
  const step = 60 / bpm / 4;
  bus.gain.value = quiet ? 0.3 : 0.5;
  for (let k = Math.max(0, Math.ceil((a + 1e-6) / step)); k * step <= b; k++) play(k, Math.max(0, k * step - b + la));
}
