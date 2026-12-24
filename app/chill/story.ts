// Kịch bản "Gió cuốn mất mũ". Sửa lời thoại ở đây; {ai} {goi} {toi} {me} được điền theo link (xem guest.ts).
import { EVENT } from "../config.ts";
import type { Role } from "./guest.ts";

export type Who = "phu" | "me" | `p${number}`; // p1 là người thứ hai trong link (bạn đi cùng đầu tiên)
export type Line = [who: Who, text: string];
export type ItemId = "mu"; // chỉ còn đi tìm mũ: khăn và bằng Phú vẫn giữ trên người
export type Step = "meet" | "hunt" | "back" | "free"; // gặp Phú, đi tìm, mang về, dạo chơi

export const COVER = {
  call: "{Ai} ơi,",
  title: ["Gió Cuốn", "Mất Mũ"],
  plea: "Còn chút thời gian trước lễ tốt nghiệp. {Goi} có muốn vào không gian chill trên đảo mây để chờ không?",
  enter: "Vào không gian chill",
};

// [giây bắt đầu, lời dẫn]
export const INTRO: [number, string][] = [
  [0.6, "Có một hòn đảo nhỏ trôi trên biển mây, nơi Phú hay về mỗi khi cần thở chậm lại…"],
  [5.2, "Còn một tuần là lễ tốt nghiệp. Phú mặc thử áo cử nhân, hồi hộp như ngày đầu nhập học."],
  [10, "Bỗng một cơn gió nghịch ngợm đi ngang qua."],
];

export const ITEMS: Record<ItemId, { name: string; where: string; memory: string[] }> = {
  mu: {
    name: "Mũ cử nhân", where: "Trên đầu con cáo",
    memory: ["Cáo Lém trả mũ rồi!", "Năm nhất, mùa mưa Triều Khúc ngập tới gối, {toi} lội nước tới lớp, ba lô giơ khỏi đầu. Ướt hết mà chưa nghỉ buổi nào. Chiếc mũ này là dành cho những buổi sáng như thế."],
  },
};
export const IDS = Object.keys(ITEMS) as ItemId[];

// Mạch truyện: gió cuốn mũ → gặp Phú → đuổi Cáo Lém → trả mũ, nhảy ăn mừng → dư âm (ghế đá, xích đu, tàu, sói hú) → lời gửi trong sớ.
// Mỗi tình huống có vài kịch bản, mỗi lần vào chơi bốc một cái cho mới. Nhóm từ 4 người có kịch bản riêng,
// gọi tên bạn đi cùng bằng {p1} {p2} {p3} (người thứ 2, 3, 4 trong link; nhóm 4 người trở lên lúc nào cũng có đủ ba người này).
const MEET: Line[][] = [
  [
    ["phu", "{Ai} ơi! May quá, {goi} tới đúng lúc…"],
    ["phu", "Gió vừa cuốn bay chiếc mũ cử nhân của {toi}. Một tuần nữa là lễ rồi 😭"],
    ["me", "Bình tĩnh, có {me} đây. Mũ bay về hướng nào?"],
    ["phu", "Rơi trúng đầu Cáo Lém. Nó đội lên, ngắm nghía một hồi rồi… chạy mất."],
    ["phu", "Lại gần là nó chạy. {Goi} canh lúc nó chạy rồi lướt tới vồ nha!"],
  ],
  [
    ["phu", "Ơ, {ai}! {Toi} đang định nhắn thì {goi} tới luôn."],
    ["phu", "Vừa đội thử mũ cử nhân, chưa kịp chụp tấm hình nào thì gió giật mất."],
    ["me", "Rồi mũ đâu rồi?"],
    ["phu", "Trên đầu Cáo Lém. Nó đội vừa khít, nhìn còn ra dáng cử nhân hơn {toi} 😅"],
    ["phu", "Nhờ {goi} đòi lại giúp. Nó lém lắm, phải lướt tới bất ngờ mới được."],
  ],
  [
    ["phu", "{Ai} tới chơi hả? Đúng lúc {toi} gặp sự cố tốt nghiệp nghiêm trọng!"],
    ["me", "Sự cố gì mà nghe căng vậy?"],
    ["phu", "Mất mũ. Mũ cử nhân. Bốn năm mới được đội một lần đó."],
    ["phu", "Thủ phạm là một con cáo. Đặc điểm nhận dạng: đội mũ cử nhân, mặt rất đắc ý."],
    ["phu", "{Goi} cứ theo cột sáng mà tìm, gần tới thì lướt vồ nha!"],
  ],
];
const MEET_GROUP: Line[][] = [
  [
    ["phu", "Trời, cả một đội luôn! {Ai} ơi, cứu {toi} với!"],
    ["phu", "Gió cuốn mất mũ cử nhân, rồi Cáo Lém nhặt được, đội lên đầu chạy mất 😭"],
    ["p1", "Để tụi mình chia nhau ra vây nó!"],
    ["p2", "{P3} chặn đầu, {p1} chặn đuôi, còn mình… đứng cổ vũ 📣"],
    ["phu", "Đông vậy chắc nó hết đường chạy. Nhớ là phải lướt tới mới vồ được nha!"],
  ],
  [
    ["phu", "Ủa, hôm nay đảo có đoàn khách quý hả? Chào cả nhóm!"],
    ["p1", "Nghe nói sắp tốt nghiệp mà làm mất mũ hả?"],
    ["phu", "Đúng rồi, con cáo đội đi luôn. Nó còn ngoái lại cười nữa chứ!"],
    ["p3", "Vụ này để {p2} lo, {p2} chạy nhanh nhất nhóm."],
    ["p2", "Ơ sao lại là mình 😅"],
    ["phu", "Ai vồ được thì làm khách danh dự ở lễ tốt nghiệp của {toi} luôn!"],
  ],
];
const BACK: Line[][] = [
  [
    ["phu", "Mũ đây rồi! {Goi} đúng là cứu tinh của {toi} 🧡"],
    ["phu", "Khăn có, bằng có, giờ mũ cũng có… mà sao vẫn thấy thiếu thiếu."],
    ["me", "Thiếu gì nữa ta?"],
    ["phu", "Thiếu {ai} ở lễ tốt nghiệp của {toi} đó!"],
  ],
  [
    ["phu", "Á, mũ của {toi}! Còn nguyên, chỉ dính chút lông cáo thôi 🧡"],
    ["phu", "Bốn năm đại học, tới phút chót vẫn có người chạy tới giúp {toi}."],
    ["me", "Có gì đâu, {me} vui mà!"],
    ["phu", "Vậy {goi} vui thêm một lần nữa nha: tới dự lễ tốt nghiệp của {toi} nhé!"],
  ],
  [
    ["phu", "Đội thử nè… vừa in! Nhìn {toi} ra dáng cử nhân chưa?"],
    ["me", "Ra dáng lắm, sáng cả đảo luôn!"],
    ["phu", "Hehe. Mà đội mũ một mình thì buồn lắm."],
    ["phu", "Hôm lễ có {ai} đứng dưới vỗ tay thì {toi} mới dám tung mũ thật cao."],
  ],
];
const BACK_GROUP: Line[][] = [
  [
    ["phu", "Mũ về rồi! Cả nhóm giỏi quá trời 🧡"],
    ["p1", "Công lớn là của {me} đó, tụi mình chỉ hò hét thôi."],
    ["p2", "Với {p3} suýt vấp cục đá nữa 😆"],
    ["phu", "Vậy hẹn cả nhóm ở lễ tốt nghiệp nha. Có đông đủ mọi người, {toi} mới tung mũ cao được!"],
  ],
  [
    ["phu", "Đúng mũ của {toi} rồi! Cảm ơn đội cứu hộ!"],
    ["p3", "Phần thưởng là gì đây?"],
    ["phu", "Phần thưởng là… được mời tới lễ tốt nghiệp của {toi}, cả nhóm luôn!"],
    ["p1", "Chốt! Để {p2} lo vụ chụp hình 📸"],
  ],
];
const FREE: Line[][] = [
  [["phu", `Hẹn {goi} {time}, ${EVENT.date} nha!`], ["me", "{Me} nhớ rồi, sẽ tới sớm!"]],
  [["phu", "Ra ghế đá ngồi với {toi} một lát đi, chiều ở đây trôi chậm lắm."]],
  [["phu", "{Goi} ra cuối cầu thả đèn trời thử chưa? Ước gì cũng được, gió sẽ mang đi."]],
  [["phu", "Hồi cấp 3 {toi} ít nói lắm. Lên đại học bị bầu làm lớp trưởng, mới tập nói to từ đó."]],
  [["phu", "Có môn lập trình C {toi} trượt một lần. Học lại cả kỳ, giờ nhìn dấu chấm phẩy vẫn còn run 😅"]],
  [["phu", "Đứng gần đường ray coi chừng nha {goi}, tàu ở đảo này không biết phanh đâu."]],
  [["phu", "Lại gần tàu bấm E là lên ngồi nóc toa. Nhìn đảo từ trên ray đẹp lắm."]],
  [["phu", "Bấm M xem bản đồ đi. Từ trên cao mới thấy đảo mình đang bay giữa trời."]],
  [["phu", "Tung mũ lần nữa nào! 🎉"]],
];
export const CHEER = FREE.length - 1; // lượt này thì Phú tung mũ
const FREE_GROUP: Line[] = [["p1", "Phú ơi nhảy lại điệu hồi nãy đi!"], ["p2", "Đúng rồi, lần này tụi mình nhảy theo!"], ["phu", "Cả nhóm nhảy thì {toi} nhảy, ai lệch nhịp thì tối nay rửa chén nha 😆"]];

const HUNT = [
  "Cáo Lém hay chơi quanh đống lửa trại. Cứ theo cột sáng mà tìm nha!",
  "Lại gần là nó chạy đó. Canh lúc nó vừa chạy rồi lướt tới vồ!",
  "Nó thích chạy về phía xích đu lắm, {goi} thử đón đầu xem.",
];

/** Phú nói gì lúc này. `turn`: lần bắt chuyện thứ mấy; `v`: kịch bản thứ mấy (bốc ngẫu nhiên lúc vào chơi); `group`: nhóm từ 4 người. */
export function lines(step: Step, got: ReadonlySet<ItemId>, turn: number, v = 0, group = false): Line[] {
  const of = <X,>(a: X[]) => a[v % a.length];
  if (step === "meet") return of(group ? MEET_GROUP : MEET);
  if (step === "back") return of(group ? BACK_GROUP : BACK);
  if (step === "free") return group && turn % FREE.length === 1 ? FREE_GROUP : FREE[turn % FREE.length];
  return [["phu", HUNT[(turn + v) % HUNT.length]]];
}
export const after = (step: Step): Step => (step === "meet" ? "hunt" : step === "back" ? "free" : step);
/** Nhặt thêm một món. */
export function pick(got: ReadonlySet<ItemId>, id: ItemId): { got: Set<ItemId>; step: Step } {
  const next = new Set(got).add(id);
  return { got: next, step: next.size === IDS.length ? "back" : "hunt" };
}

export const CHATTER = ["Hoa thơm quá!", "Chờ mình với!", "Mây trôi gần ghê ☁️", "Ở đây hoài cũng được", "Gió mát thật", "Cáo dễ thương quá 🦊", "Lát chụp chung tấm nha!", "Tàu tới kìa 🚂", "Nhìn xuống là thấy mây luôn đó"];
// nhóm đông thì bạn bè gọi nhau í ới
export const CHATTER_GROUP = ["{P1} ơi đi nhanh lên!", "Ê {p2}, chụp cho mình tấm!", "{P3} đừng bứt hoa nha 😆", "Đi theo {me} là không lạc", "Cả nhóm xếp hàng lên tàu nào!", "{P1} với {p2} đâu rồi?", "Cáo kìa, vây nó lại!", "{P2} ơi đứng sát mép coi chừng té xuống mây á"];
// lời dẫn lúc cả nhóm ăn mừng
export const PARTY_GROUP = ["Cả nhóm nhảy theo Phú, đứa nào cũng lệch nhịp mà vui!", "{P1} tung mũ tưởng tượng, {p2} vỗ tay, {p3} quay phim lia lịa 🎉"];

// ngồi cùng Phú: Phú tự đi tới ngồi bên cạnh rồi kể chuyện
export const BENCH_TALE: Line[][] = [
  [
    ["phu", "Cho {toi} ngồi ké với nha {goi}."],
    ["phu", "Mùa thi, {toi} hay ra ghế đá trường ngồi ôn. Ôn một lúc là… ngủ gật."],
    ["phu", "Có lần tỉnh dậy, con mèo trường nằm gọn trên đùi, còn quyển giáo trình thì làm gối cho nó."],
    ["phu", "Giờ sắp ra trường rồi, ngồi ngắm trời với {goi} thế này là thấy đủ đầy ghê 🧡"],
  ],
  [
    ["phu", "Ghế này {toi} hay ngồi nhất đảo đó, {goi} ngồi thử đi."],
    ["phu", "Năm nhất {toi} lạc đường tới lớp, ngồi ghế đá rầu rĩ, may có bác bảo vệ dẫn đi."],
    ["me", "Rồi sao nữa?"],
    ["phu", "Rồi bác dẫn nhầm sang… căng tin. Thế là {toi} ăn xong đĩa xôi mới đi học 😆"],
  ],
  [
    ["phu", "Ngồi đây nhìn mây trôi, {toi} hay nghĩ linh tinh lắm."],
    ["phu", "Bốn năm qua nhanh ghê. Như mới hôm qua còn ôm ba lô đứng ngơ ngác ở cổng trường."],
    ["phu", "Có những ngày mệt muốn bỏ cuộc, may mà quanh {toi} lúc nào cũng có người."],
    ["phu", "Cảm ơn {goi} đã ghé, có người ngồi cạnh tự dưng thấy lòng nhẹ hẳn."],
  ],
];
export const SWING_TALE: Line[][] = [
  [
    ["phu", "Xích đu! Đợi {toi} với, {toi} ngồi chiếc bên này!"],
    ["phu", "Hồi nhỏ {toi} đu cao quá, văng luôn chiếc dép xuống ao nhà hàng xóm."],
    ["me", "Rồi sao nữa?"],
    ["phu", "Rồi {toi} đi chân đất về, bị mẹ cho ăn… bánh roi mây 😆"],
    ["phu", "Nhưng đu cùng {goi} thì {toi} hứa đu nhẹ nhàng thôi!"],
  ],
  [
    ["phu", "Thi xem ai đu cao hơn không {goi}?"],
    ["me", "Chơi luôn!"],
    ["phu", "Thôi thôi, {toi} sợ độ cao… mà nghĩ lại thì cả đảo này đang bay giữa trời 😅"],
    ["phu", "Thôi đu nhè nhẹ, ngắm mây trôi là được rồi ha."],
  ],
  [
    ["phu", "Nghe tiếng kẽo kẹt không? Cái xích đu này lớn tuổi hơn {toi} đó."],
    ["phu", "Mỗi lần nó kêu là {toi} lại nhớ sân trường hồi bé, nhớ cả mấy đứa bạn giờ mỗi đứa một nơi."],
    ["phu", "Mai mốt đi làm rồi, chắc ít khi được ngồi đung đưa thế này nữa ha {goi}."],
    ["me", "Thì cứ về đảo, {me} ngồi đu với."],
  ],
];
export const RIDE_TALE: Line[][] = [
  [
    ["phu", "Lên tàu nào! Ngồi nóc toa là ghế hạng sang đó {goi} 🚂"],
    ["phu", "Một vòng đảo chừng nửa phút. Giữ Shift cho tàu chạy nhanh, Space để kéo còi nha!"],
    ["me", "Gió mát ghê, nhìn xuống toàn là mây!"],
    ["phu", "Bấm V đổi góc nhìn đi, đứng trên ray nhìn đảo đẹp lắm."],
    ["phu", "Muốn xuống thì bấm E. Tàu không thu vé đâu, yên tâm 😎"],
  ],
  [
    ["phu", "Xin chào quý khách! Tàu Đảo Mây chuyến 10 giờ 30 xin phép khởi hành 🚂"],
    ["phu", "Bên trái là đầm sen, bên phải là… cũng đầm sen nếu tàu chạy đủ một vòng."],
    ["me", "Hướng dẫn viên vui tính ghê!"],
    ["phu", "Shift để tăng tốc, Space kéo còi, V đổi góc, E xuống tàu. Chúc quý khách thượng lộ bình an!"],
  ],
];
export const RIDE_GROUP: Line[] = [
  ["phu", "Cả nhóm lên tàu đi, nóc toa rộng lắm, ngồi đủ hết!"],
  ["p1", "{P2} ngồi giữa đi, lỡ chao thì có người giữ 😆"],
  ["p3", "Kéo còi đi {me}, kéo còi đi!"],
  ["phu", "Space là còi, Shift là tăng tốc, V đổi góc, E xuống tàu nha cả nhà!"],
];
export const WOLF_QUIP = [
  "Ông sói đó đêm nào cũng hú, nghe nói đang luyện giọng đi hát karaoke 🎤",
  "Đừng sợ, sói đó hiền lắm, nó chỉ đang nói chuyện với mặt trăng thôi 🌕",
  "Nghe hú có nhịp không? {Toi} nghi nó đang tập bài cho lễ tốt nghiệp của {toi} đó!",
  "Mỏm đá đó là chỗ ngắm trăng đẹp nhất đảo. Con sói giành mất rồi 🐺",
];
export const WOLF_GROUP = "{P1} hú theo kìa, cả nhóm thành dàn hợp xướng luôn 🐺🎶";
export const PETS: Record<string, [name: string, says: string][]> = {
  shiba: [["Cậu Vàng", "Gâu gâu! Cậu Vàng vẫy đuôi tít mù 🐕"]],
  cat: [["Mỡ", "Mỡ kêu rừ… rừ… rồi lăn ra cho gãi bụng 🐈"]],
  deer: [["Nai Bông", "Nai Bông dụi mũi vào tay 🦌"], ["Nai Sữa", "Nai Sữa ngơ ngác nhìn, mắt tròn xoe 🦌"]],
  sheep: [["Bông Gòn", "Beee… Bông Gòn mềm như mây ☁️"], ["Kẹo Bông", "Kẹo Bông dụi đầu vào chân 🐑"], ["Bé Mây", "Bé Mây kêu be be đòi bế 🐑"]],
  rabbit: [["Bánh Bao", "Bánh Bao vểnh tai nghe 🐇"], ["Tai Dài", "Tai Dài nhảy tưng tưng một vòng 🐇"]],
  fox: [["Cáo Lém", "Cáo Lém ngoáy đuôi, nhìn lém lỉnh ghê 🦊"]],
  owl: [["Ông Cú Thông Thái", "Ông Cú nghiêng đầu: cú… cú… 🦉"]],
};
// tàu tông trúng: hất văng nhẹ rồi bật dậy cười
export const BONK = ["Ủa tàu ơi né tí!", "Tàu ưu tiên, mình né!", "Ui da… vẫn ổn nha!", "Tàu không phanh thật kìa 😵", "Bay một vòng cho vui 🌀"];
export const SKY = {
  wolf: "🐺 Sói hú trước trăng", gust: "🍃 Một cơn gió mát thổi qua đảo", birds: "🕊️ Đàn chim bay ngang", shower: "🌠 Mưa sao băng, ước đi!", santa: "🎅 Ông già Noel bay qua kìa!", lanterns: "🏮 Đèn trời đang lên", train: "🚂 Tàu ngang qua đảo" };

// ---- giọng đọc: file thu sẵn (scripts/voice.py) nên không đọc được tên riêng và giờ hẹn trong link
/** Mọi câu có đọc thành tiếng. Thêm hay sửa câu nào thì chạy lại scripts/voice.py. */
export const SPEECH: [who: Who | "tell", text: string][] = [
  ...[MEET, MEET_GROUP, BACK, BACK_GROUP, FREE, [FREE_GROUP], BENCH_TALE, SWING_TALE, RIDE_TALE, [RIDE_GROUP]].flat(2),
  ...[...HUNT, ...WOLF_QUIP, WOLF_GROUP, ...IDS.map((id) => ITEMS[id].memory.join(" "))].map((l): Line => ["phu", l]),
  ...[...INTRO.map(([, l]) => l), ...PARTY_GROUP].map((l): ["tell", string] => ["tell", l]),
];
/** Câu có tên riêng, giờ hẹn hay {me}: bản đọc nói vòng đi. {ai} ở câu khác thì đọc thành {goi}. */
export const SPOKEN: Record<string, string> = {
  "Ơ, {ai}! {Toi} đang định nhắn thì {goi} tới luôn.": "Ơ kìa! {Toi} đang định nhắn thì {goi} tới luôn.",
  "Bình tĩnh, có {me} đây. Mũ bay về hướng nào?": "Bình tĩnh, có người giúp đây. Mũ bay về hướng nào?",
  "Có gì đâu, {me} vui mà!": "Có gì đâu, giúp được là vui mà!",
  "{Me} nhớ rồi, sẽ tới sớm!": "Nhớ rồi, sẽ tới sớm!",
  "Thì cứ về đảo, {me} ngồi đu với.": "Thì cứ về đảo, có người ngồi đu cùng.",
  [FREE[0][0][1]]: `Hẹn {goi} ${EVENT.date.replace(/, (\d+)\/(\d+)\/\d+/, ", ngày $1 tháng $2")} nha!`,
  "{P3} chặn đầu, {p1} chặn đuôi, còn mình… đứng cổ vũ 📣": "Người chặn đầu, người chặn đuôi, còn mình… đứng cổ vũ!",
  "Vụ này để {p2} lo, {p2} chạy nhanh nhất nhóm.": "Vụ này để bạn kia lo, bạn ấy chạy nhanh nhất nhóm.",
  "Công lớn là của {me} đó, tụi mình chỉ hò hét thôi.": "Công lớn là của trưởng nhóm đó, tụi mình chỉ hò hét thôi.",
  "Với {p3} suýt vấp cục đá nữa 😆": "Còn có người suýt vấp cục đá nữa!",
  "Chốt! Để {p2} lo vụ chụp hình 📸": "Chốt! Vụ chụp hình cứ để nhóm mình lo.",
  "{P2} ngồi giữa đi, lỡ chao thì có người giữ 😆": "Ai sợ thì ngồi giữa đi, lỡ chao thì có người giữ!",
  "Kéo còi đi {me}, kéo còi đi!": "Kéo còi đi, kéo còi đi nào!",
  [WOLF_GROUP]: "Có người hú theo kìa, cả nhóm thành dàn hợp xướng luôn!",
  [PARTY_GROUP[1]]: "Người tung mũ tưởng tượng, người vỗ tay, người quay phim lia lịa!",
};

// ---- thiệp: lời cảm ơn trong sớ, lời đáp khi khách bấm "sẽ tới"
/** Lời mời trên thiệp theo vai xưng hô, mỗi vai ba kịch bản [lời mời, câu kết]; chọn bằng &loi=1..3 trên link.
 *  Thiệp chỉ đủ chỗ cho lời mời chừng 90 chữ cái và câu kết 45 chữ cái (test có đo). */
export const LETTERS: Record<Role, [string, string][]> = {
  ban: [
    ["Sự có mặt của {goi} là món quà ý\u00a0nghĩa nhất trong ngày {toi} tốt nghiệp.", "Chúc {goi} một đời an yên, vạn dặm rạng rỡ."],
    ["Thanh xuân có {goi} nên mới vui. Tới chụp chung với {toi} một tấm thật đẹp nhé!", "Chúc {goi} luôn vui, đi đâu cũng gặp may."],
    ["Mũ áo {toi} chuẩn bị xong cả rồi, chỉ còn thiếu {goi} trong khung hình thôi.", "Hẹn {goi} một ngày thật nhiều nắng."],
  ],
  nhom: [
    ["Có đông đủ cả nhóm là món quà ý\u00a0nghĩa nhất trong ngày {toi} tốt nghiệp.", "Chúc {goi} một đời an yên, vạn dặm rạng rỡ."],
    ["Lâu lâu cả nhóm mới tụ họp, tới chụp với {toi} một tấm không thiếu ai nhé!", "Chúc cả nhóm mãi thân như thế này."],
    ["Vui một mình thì chán lắm, cả nhóm kéo tới quậy cùng {toi} cho đủ bộ nhé!", "Chúc cả nhóm luôn vui, luôn có nhau."],
  ],
  anhchi: [
    ["Có {goi} tới chung vui, ngày tốt nghiệp của {toi} mới thật sự trọn vẹn.", "Chúc {goi} vạn sự hanh thông, rạng rỡ."],
    ["Cảm ơn {goi} đã luôn ủng hộ {toi}. Ngày vui này {toi} mong có {goi} ở bên.", "Chúc {goi} đi đâu cũng gặp điều lành."],
    ["{Toi} sắp nhận bằng rồi, {goi} tới chụp với {toi} tấm ảnh kỷ niệm nhé!", "Mong {goi} luôn bình an, nhiều niềm vui."],
  ],
  em: [
    ["Có {goi} tới cổ vũ, ngày {toi} tốt nghiệp chắc chắn sẽ vui hơn nhiều.", "Chúc {goi} luôn vui, ước gì được nấy."],
    ["Lần này {goi} tới mừng {toi}, lần sau tới lượt {toi} mừng {goi} nhé!", "Mong {goi} vững bước trên đường mình chọn."],
    ["{Toi} để dành cho {goi} một chỗ thật đẹp trong khung hình. Nhớ tới nha!", "Chúc {goi} mỗi ngày đều có nắng đẹp."],
  ],
  be: [
    ["{Goi} tới chơi nhé! {Toi} sẽ cho {goi} đội thử chiếc mũ cử nhân thật oách.", "Chúc {goi} hay ăn chóng lớn, học thật giỏi."],
    ["Có mũ, có hoa và có {toi} chờ {goi} tới chụp ảnh cùng. {Goi} nhớ tới nha!", "Chúc {goi} luôn ngoan, luôn cười thật tươi."],
    ["Lần này {toi} nhận bằng, mai sau tới lượt {goi}. Tới xem trước cho quen nhé!", "Mong {goi} lớn lên khỏe mạnh, vui vẻ."],
  ],
  thayco: [
    ["Nhờ {goi} dạy dỗ, {toi} mới có ngày hôm nay. {Toi} kính mong {goi} tới dự.", "Kính chúc {goi} thật nhiều sức khỏe."],
    ["Được {goi} tới chứng kiến ngày tốt nghiệp là niềm vinh dự lớn của {toi}.", "Kính chúc {goi} luôn mạnh khỏe, hạnh phúc."],
    ["{Toi} xin gửi {goi} lời tri ân, và mong được chụp cùng {goi} một tấm ảnh.", "Kính chúc {goi} luôn an yên, vui với nghề."],
  ],
  cochu: [
    ["Có {goi} tới chung vui là niềm vinh hạnh của {toi} và cả gia đình.", "Kính chúc {goi} mạnh khỏe, vạn sự như ý."],
    ["{Toi} đã khôn lớn và tốt nghiệp rồi. {Toi} mong được đón {goi} tới dự.", "Kính chúc {goi} luôn an khang, hạnh phúc."],
    ["Cảm ơn {goi} đã luôn dõi theo {toi}. Ngày vui này {toi} kính mời {goi} tới dự.", "Chúc {goi} và gia đình luôn bình an."],
  ],
  ongba: [
    ["{Toi} tốt nghiệp rồi {goi} ơi! {Toi} mong được mặc áo cử nhân chụp ảnh cùng {goi}.", "Kính chúc {goi} sống lâu trăm tuổi."],
    ["Có {goi} ở bên, ngày {toi} nhận bằng mới thật trọn vẹn.", "Kính chúc {goi} luôn mạnh khỏe, vui vẻ."],
    ["Tấm bằng này {toi} xin dành tặng {goi}. Cảm ơn {goi} đã luôn thương {toi}.", "Mong {goi} ngày nào cũng an vui."],
  ],
  bome: [
    ["{Toi} tốt nghiệp rồi! Cảm ơn {goi} đã vất vả vì {toi} suốt bao năm qua.", "Chúc {goi} luôn mạnh khỏe, sống thật vui."],
    ["Tấm bằng này cũng là của {goi}. {Toi} mong {goi} tới tự tay đội mũ cho {toi}.", "{Toi} thương {goi} nhiều lắm."],
    ["Ngày {toi} chào đời có {goi}, ngày {toi} tốt nghiệp cũng mong có {goi} ở bên.", "Mong {goi} luôn bình an bên {toi}."],
  ],
  may: [
    ["Không có {goi} thì ảnh tốt nghiệp của {toi} thiếu muối lắm. Tới nhanh còn kịp!", "Chúc {goi} giàu to, nhớ khao {toi}."],
    ["{Toi} tốt nghiệp thật rồi, không phải mơ đâu. Tới mà làm chứng cho {toi}!", "Chúc {goi} sớm giàu, bớt deadline."],
    ["Đi học có {goi}, đi chơi có {goi}, thì ngày nhận bằng cũng phải có {goi} chứ!", "Chúc {goi} ăn ngon, ngủ kỹ, tiền đầy ví."],
  ],
};
/** Lời chúc: chạy như phụ đề phim ở màn bìa. */
export const WISHES = [
  "Chúc {goi} luôn bình an, và có thật nhiều ngày nhẹ như mây.",
  "Mong mỗi bước {goi} đi đều gặp gió thuận, nắng đẹp.",
  "Điều {goi} đang chờ rồi sẽ tới, điều còn dang dở rồi sẽ trọn.",
  "Cảm ơn {goi} đã là một phần của chặng đường này.",
];
export const DONE = { one: "{Toi} nhận được rồi! Cảm ơn {ai} nhiều lắm, hẹn {goi} ở hội trường nha 🧡", group: "{Toi} nhận được rồi! Cảm ơn {ai}, cả nhóm nhớ tới đông đủ nha 🧡" };

// ---- thiệp: chỉ đường, lưu lịch
export const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${EVENT.school.replace(/\s*\(.*\)/, "")}, ${EVENT.campus}`)}`;
/** File lịch cho buổi lễ: giờ Việt Nam đổi sang UTC, kéo dài hai tiếng. */
export function ics(time = EVENT.time) {
  const [, d, m, y] = EVENT.date.match(/(\d+)\/(\d+)\/(\d+)/)!.map(Number), [h, min] = time.split(":").map(Number);
  const z = (add: number) => new Date(Date.UTC(y, m - 1, d, h - 7 + add, min)).toISOString().replace(/[-:]|\.\d+/g, "");
  const text = (s: string) => s.replace(/[\\;,]/g, "\\$&");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//totnghiep//VI", "BEGIN:VEVENT", "UID:le-tot-nghiep-phu", `DTSTAMP:${z(0)}`, `DTSTART:${z(0)}`, `DTEND:${z(2)}`, `SUMMARY:${text(`Lễ tốt nghiệp của ${EVENT.name}`)}`, `LOCATION:${text(`${EVENT.place}, ${EVENT.campus}`)}`, "BEGIN:VALARM", "TRIGGER:-PT2H", "ACTION:DISPLAY", "DESCRIPTION:Sắp tới giờ lễ", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
}
