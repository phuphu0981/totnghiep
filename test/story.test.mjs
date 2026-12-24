// Khách lấy từ link và kịch bản của /chill: xưng hô đúng, nhặt đủ ba món thì về gặp Phú, lịch đúng giờ.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { ANON, MAX, cast, look, say } from "../app/chill/guest.ts";
import { BENCH_TALE, CHATTER_GROUP, CHEER, DONE, IDS, PARTY_GROUP, PETS, RIDE_GROUP, RIDE_TALE, SWING_TALE, LETTERS, WOLF_GROUP, WOLF_QUIP, after, ics, lines, mapUrl, pick } from "../app/chill/story.ts";

test("xưng hô lấy từ link, thiếu thì tự suy", () => {
  const hi = (q) => say(cast(q), "{Ai} ơi, {goi} giúp {toi} nhé, {me} đây");
  assert.equal(hi({ to: "Lan", goi: "chị", xung: "em" }), "Chị Lan ơi, chị giúp em nhé, chị đây");
  assert.equal(hi({ to: "Hùng", goi: "Chú" }), "Chú Hùng ơi, chú giúp cháu nhé, chú đây");
  assert.equal(hi({ to: "Bà Năm", goi: "bà" }), "Bà Năm ơi, bà giúp cháu nhé, bà đây");
  assert.equal(cast({ to: "Bà Năm", goi: "bà" }).ai, "bà Năm");
  assert.equal(hi({ to: "Lan" }), "Lan ơi, bạn giúp tôi nhé, tôi đây");
  assert.equal(hi({}), "Người giấu tên ơi, bạn giúp tôi nhé, tôi đây");
  assert.equal(hi({ to: "Lan", xung: "mình" }), "Lan ơi, bạn giúp mình nhé, mình đây");
  assert.equal(hi({ to: "Lan, Minh ,Tú" }), "Lan, Minh và Tú ơi, các bạn giúp tôi nhé, tôi đây");
  assert.equal(hi({ to: "Tí", goi: "mày" }), "Mày Tí ơi, mày giúp tao nhé, tao đây");
});

test("link lạ không làm hỏng: ký tự lạ, tên dài, quá nhiều tên, tham số lặp", () => {
  const c = cast({ to: `<img src=x>,${"a".repeat(99)},b,c,d,e`, goi: ["a", "b"], luc: "đêm" });
  assert.equal(c.friends.length, 6);
  assert.ok(c.friends.every((f) => f.name.length <= 18 && !/[<>=]/.test(f.name)));
  assert.equal(c.luc, "dem");
  assert.equal(cast({ to: ["x", "y"] }).friends[0].name, ANON);
});

test("cùng tên thì cùng nhân vật; chọn được hình dáng", () => {
  assert.deepEqual(look("Lan", "chị"), look("Lan", "chị"));
  assert.notDeepEqual(look("Lan"), look("Minh"));
  assert.equal(look("Lan", "", "thỏ").ears, "tho");
  assert.equal(look("Nam", "anh").style, "short");
  assert.ok(look("Tý", "bé").size < 1);
});

test("chỉ đi tìm mũ: gặp Phú, đuổi cáo, mang mũ về; câu nào cũng điền đủ xưng hô", () => {
  const c = cast({ to: "Lan", goi: "chị" });
  assert.deepEqual(IDS, ["mu"]);
  for (const [, l] of lines("meet", new Set(), 0)) assert.ok(!/khăn|bằng/i.test(l), l);
  for (const order of [IDS]) {
    let step = after("meet"), got = new Set();
    for (const id of order) {
      assert.equal(step, "hunt");
      for (let k = 0; k < 4; k++) assert.equal(lines(step, got, k).length, 1);
      ({ got, step } = pick(got, id));
    }
    assert.equal(step, "back");
    assert.equal(after(step), "free");
  }
  for (const s of ["meet", "hunt", "back", "free"]) for (let k = 0; k <= CHEER; k++) for (const [, l] of lines(s, new Set(), k)) assert.ok(!/[{}]/.test(say(c, l)), l);
  assert.match(say(c, lines("back", new Set(), 0).at(-1)[1]), /Thiếu chị Lan ở lễ tốt nghiệp của em/);
});

test("lịch và chỉ đường: 10:30 giờ Việt Nam là 03:30 UTC", () => {
  assert.match(ics(), /DTSTART:20261226T033000Z\r\nDTEND:20261226T053000Z/);
  assert.match(ics(), /LOCATION:Hội trường lớn UTT\\, 54 Triều Khúc/);
  assert.ok(new URL(mapUrl).searchParams.get("query").includes("54 Triều Khúc"));
});

test("giọng đọc: bỏ emoji, ngắt ở dấu ba chấm, không đọc tên riêng", async () => {
  const { book, clean } = await import("../app/chill/voice.ts");
  assert.equal(clean("Gió cuốn mất mũ rồi 😭"), "Gió cuốn mất mũ rồi");
  assert.equal(clean("Có một hòn đảo…"), "Có một hòn đảo.");
  assert.equal(clean("Khăn có… mà thiếu 🧡!"), "Khăn có, mà thiếu!");
  const all = book(cast({ to: "Xoan,Yến,Zin,Wu", goi: "chị", nv: "nu,nam,nu,nam" }));
  for (const l of all) assert.ok(!/[{}]|Xoan|Yến|Zin|Wu|10:30/.test(l.text), l.text);
  assert.deepEqual([...new Set(all.map((l) => l.role))].sort(), ["me-nu", "p1-nam", "p2-nu", "p3-nam", "phu", "tell"]);
});

test("câu nào cũng đã thu giọng cho mọi cách xưng hô có sẵn, tên file không trùng", async () => {
  const { jobs } = await import("../scripts/voice.mjs"), all = jobs();
  assert.equal(new Set(all.map((j) => j.file)).size, all.length);
  const miss = all.filter((j) => !existsSync(new URL(`../public/chill/voice/${j.file}.mp3`, import.meta.url)));
  assert.equal(miss.length, 0, `thiếu ${miss.length} câu, chạy scripts/voice.py: ${miss.slice(0, 3).map((j) => j.text).join(" / ")}`);
});

test("thú nào cũng có tên riêng, không trùng; chó shiba tên Cậu Vàng", () => {
  assert.equal(PETS.shiba[0][0], "Cậu Vàng");
  const names = Object.values(PETS).flat().map(([n]) => n);
  assert.equal(new Set(names).size, names.length);
  for (const k of ["cat", "deer", "sheep", "rabbit", "fox", "owl"]) assert.ok(PETS[k]?.length, k);
});

test("mỗi tình huống có từ 2 kịch bản, mỗi kịch bản từ 3 câu, điền đủ xưng hô cho 1 tới 7 người", () => {
  for (const tale of [BENCH_TALE, SWING_TALE, RIDE_TALE]) {
    assert.ok(tale.length >= 2);
    for (const v of tale) assert.ok(v.length >= 3);
  }
  for (const to of ["Lan", "Lan,Minh", "Lan,Minh,Tú,Hà", "A,B,C,D,E,F,G"]) {
    const c = cast({ to, goi: "chị" }), group = c.friends.length >= 4;
    const all = [...BENCH_TALE, ...SWING_TALE, ...RIDE_TALE, RIDE_GROUP].flat().map(([, l]) => l).concat(WOLF_QUIP, WOLF_GROUP, CHATTER_GROUP, PARTY_GROUP, ...Object.values(LETTERS).flat(2), DONE.one, DONE.group);
    for (const s of ["meet", "hunt", "back", "free"]) for (let v = 0; v < 4; v++) for (let k = 0; k <= CHEER; k++) all.push(...lines(s, new Set(), k, v, group).map(([, l]) => l));
    for (const l of all) assert.ok(!/[{}]/.test(say(c, l)), `${to}: ${l}`);
  }
  // gặp Phú, trả mũ: lần chơi khác nhau ra kịch bản khác nhau
  for (const s of ["meet", "back"]) { assert.notDeepEqual(lines(s, new Set(), 0, 0), lines(s, new Set(), 0, 1)); assert.notDeepEqual(lines(s, new Set(), 0, 0, true), lines(s, new Set(), 0, 1, true)); }
});

test("nhóm đông: bạn đi cùng có lời thoại, gọi tên nhau", () => {
  const c = cast({ to: "Lan,Minh,Tú,Hà,Bình" }), meet = lines("meet", new Set(), 0, 0, true);
  const pal = meet.filter(([w]) => w[0] === "p" && w !== "phu");
  assert.ok(pal.length >= 2);
  for (const [w] of pal) assert.ok(+w.slice(1) >= 1 && +w.slice(1) <= 3, w); // nhóm 4 người trở lên luôn có p1 tới p3
  assert.match(say(c, "{P1} và {p3} ơi"), /^Minh và Hà ơi$/);
  assert.equal(say(cast({ to: "Lan" }), "{p2}"), "mọi người");
});

test("nhóm 1 tới 7 người: đủ người, cắt ở 7, mỗi người một màu áo, ổn định theo tên", () => {
  const all = ["Lan", "Minh", "Tú", "Hà", "Bình", "Nga", "Quân", "Thừa", "Dư"];
  for (let n = 1; n <= all.length; n++) {
    const c = cast({ to: all.slice(0, n).join(",") }), k = Math.min(n, MAX);
    assert.equal(c.friends.length, k);
    assert.deepEqual(c.friends.map((f) => f.name), all.slice(0, k));
    assert.equal(new Set(c.friends.map((f) => f.look.shirt)).size, k, `${n} người`);
    assert.equal(new Set(c.friends.map((f) => f.look.hair + f.look.style)).size, k, `${n} người: tóc`);
    assert.deepEqual(cast({ to: all.slice(0, n).join(",") }), c); // vào lại vẫn ra đúng nhóm đó
  }
  assert.equal(MAX, 7);
  assert.equal(cast({ to: all.join(",") }).ai, "Lan, Minh, Tú, Hà, Bình, Nga và Quân");
});

test("tên lạ: rỗng, toàn ký tự lạ, quá dài, trùng nhau", () => {
  assert.deepEqual(cast({ to: " , ,,  " }).friends.map((f) => f.name), [ANON]);
  assert.deepEqual(cast({ to: "@@@,###,Lan" }).friends.map((f) => f.name), ["Lan"]);
  assert.deepEqual(cast({ to: "Lan,lan,Lan,Minh" }).friends.map((f) => f.name), ["Lan", "lan 2", "Lan 3", "Minh"]);
  const long = cast({ to: "Nguyễn Thị Phương Thảo Xinh Đẹp,Nguyễn Thị Phương Thảo Xinh Đẹp" }).friends.map((f) => f.name);
  assert.ok(long.every((n) => n.length <= 18) && long[0] !== long[1], String(long));
  assert.equal(cast({ to: "Bé Na", nv: "be,,meo" }).friends[0].look.size, 0.82);
  assert.ok(cast({ to: "A,B,C", nv: "x,meo,gau" }).friends[2].look.ears === "gau");
});
