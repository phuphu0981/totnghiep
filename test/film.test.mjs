// Chạy: npm test
import test from "node:test";
import assert from "node:assert/strict";
import { BACK_AT, CUES, END_AT, FIRST, H, HOLD, LASTV, OPEN, PAGE, SCROLL, SHOTS, STARTS, T_IN, T_OUT, camAt, capAt, shotAt, transAt } from "../app/script.ts";
import { BODY, POSE, SHOULDER, along, hand, head, track } from "../app/motion.ts";
import { guest } from "../app/config.ts";

test("các ô truyện nằm trong trang, không đè lên nhau", () => {
  for (const s of SHOTS) assert.ok(s.x >= 0 && s.y >= 0 && s.x + s.w <= PAGE.w && s.y + H <= PAGE.h, s.id);
  for (const a of SHOTS) for (const b of SHOTS) {
    if (a === b) continue;
    const apart = a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + H <= b.y || b.y + H <= a.y;
    assert.ok(apart, `${a.id} đè ${b.id}`);
  }
});

test("phụ đề một dòng, nằm trong thời lượng ô, không chồng nhau", () => {
  for (const s of SHOTS) {
    let end = 0;
    for (const [a, b, text] of s.caps) {
      assert.ok(a >= end && b > a && b <= s.dur + 1e-9, `${s.id}: ${text}`);
      assert.ok(text.length <= 56, `phụ đề quá dài: ${text}`);
      end = b;
    }
  }
  assert.equal(capAt(STARTS[0] + 1), "Ngày xửa ngày xưa, ở làng Phương Nhị…");
  assert.equal(capAt(END_AT + 3), "");
});

test("máy quay: lướt ngang cuộn phim tới ô cuối, về ô 1, vào đúng ô, cuối phim lùi ra rồi kết ở tấm thiệp", () => {
  assert.deepEqual(camAt(0).c.map(Math.round), FIRST);
  assert.ok(camAt(SCROLL / 2).c[0] > FIRST[0] && camAt(SCROLL / 2).c[1] === FIRST[1]); // chỉ trượt ngang
  assert.deepEqual(camAt(SCROLL + HOLD / 2).c.map(Math.round), LASTV); // dừng ở ô cuối
  assert.deepEqual(camAt(OPEN).c.map(Math.round), FIRST); // rồi về lại ô 1
  assert.ok(LASTV[0] + LASTV[2] / 2 >= SHOTS.at(-1).x + 1280);
  const first = SHOTS[0], last = SHOTS.at(-1);
  assert.deepEqual(camAt(STARTS[0]).c.map(Math.round), [first.x + 640, first.y + 360, 1280]);
  // cận cảnh không bao giờ thò ra ngoài khung 1280×720 của ô
  for (const s of SHOTS) for (const [a, b, x, y, w] of s.cuts ?? []) {
    assert.ok(a < b && b <= s.dur, s.id);
    assert.ok(x - w / 2 >= 0 && x + w / 2 <= 1280 && y - (w * 9) / 32 >= 0 && y + (w * 9) / 32 <= 720, s.id);
  }
  assert.deepEqual(camAt(END_AT + 3).c.map(Math.round), LASTV);
  assert.deepEqual(camAt(END_AT + BACK_AT + 5).c.map(Math.round), [last.x + 640, last.y + 360, 1280]);
  assert.ok(CUES.every(([t], i) => i === 0 || t >= CUES[i - 1][0]));
});

test("16 chương, 16 style khác nhau; chuyển cảnh phủ kín đúng lúc cắt", () => {
  assert.equal(SHOTS.length, 16);
  assert.equal(new Set(SHOTS.map((s) => s.style)).size, 16);
  assert.equal(new Set(SHOTS.map((s) => s.id)).size, 16);
  for (let i = 1; i < SHOTS.length; i++) {
    const s = SHOTS[i], cut = STARTS[i];
    assert.ok(s.trans, `${s.id} thiếu chuyển cảnh`);
    assert.ok(s.poster >= 0 && s.poster <= s.dur, `${s.id}: khung đại diện ngoài thời lượng`);
    assert.ok(Math.abs(transAt(cut).u) < 1e-9 && transAt(cut).kind === s.trans, s.id); // phủ kín đúng nhát cắt
    assert.ok(transAt(cut - T_IN / 2).u < 0 && transAt(cut + T_OUT / 2).u > 0, s.id);
    assert.equal(transAt(cut + T_OUT + 0.01), null);
    assert.equal(shotAt(cut - 0.001)[0], i - 1);
    assert.equal(shotAt(cut)[0], i);
    // tiếng động của chương không rơi ra ngoài chương
    for (const [t] of s.cues) assert.ok(t >= 0 && t <= s.dur, `${s.id}: mốc tiếng ${t}`);
  }
});

test("khoá hình: nảy quá đích rồi về đúng chỗ, nhảy thì có độ cao", () => {
  const keys = [[0, { x: 0 }], [1, { x: 100 }], [2, { x: 300, hop: 50 }]];
  assert.ok(track(1.25, keys).x > 100); // lò xo vượt quá đích
  assert.equal(track(1.9, keys).x, 100);
  assert.ok(track(2.25, keys).lift > 40);
  assert.equal(track(3, keys).x, 300);
  assert.ok(track(3, keys).lift < 1e-9);
  // tay buông thẳng: bàn tay ở dưới vai
  const [hx, hy] = hand({ ...POSE, aR: [0, 0] }, "adult");
  assert.ok(Math.abs(hx - BODY.adult.tw * SHOULDER) < 1e-9 && hy < 0);
  // đầu: tâm nằm trên vai, bán kính phóng theo cỡ con rối (đuôi bong bóng thoại dừng ở mép đầu)
  const [, cy, r] = head({ ...POSE, s: 2 }, "kid");
  assert.ok(cy < -2 * (BODY.kid.leg + BODY.kid.th) && r === 2 * BODY.kid.hr);
  assert.deepEqual(along([[0, 0], [10, 0], [10, 10]], 0.75).slice(0, 3), [10, 5, 90]);
});

test("tên khách cắt gọn", () => {
  assert.equal(guest(" Lan "), "Lan");
  assert.equal(guest(["x"]), "");
  assert.equal(guest("x".repeat(99)).length, 30);
});

test("khối 3D: nhìn từ phía trước thấy mặt trước và mặt trên, bóng đổ ra xa mặt trời", async () => {
  const { MESH, SUN, hull, lens, place, plane, solid } = await import("../app/solid.ts");
  const cam = { az: -90, el: 30, zoom: 40, cx: 640, cy: 360 };
  // máy quay đứng ở phía -Y: +X sang phải, +Z lên trên, điểm gần máy quay hơn có độ gần lớn hơn
  const L = lens(cam), [x0, y0, w0] = L(0, 0, 0);
  assert.ok(L(1, 0, 0)[0] > x0 && L(0, 0, 1)[1] < y0 && L(0, -1, 0)[2] > w0);
  assert.ok(lens({ ...cam, d: 20 })(1, -5, 0)[0] - x0 > L(1, -5, 0)[0] - x0); // phối cảnh: gần thì to
  // mọi khối trong kịch bản sculta đều kín: cạnh nào cũng thuộc đúng hai mặt (scripts/models.mjs đã kiểm), và đều vẽ ra được nét
  for (const name of Object.keys(MESH)) assert.ok(solid(name, cam).ink.length > 0, name);
  // p_co là tấm cờ mỏng nằm trong mặt phẳng XZ: từ phía trước chỉ thấy mặt đứng và mặt trên, mỗi thứ một mặt
  const co = solid("p_co", cam);
  assert.equal(co.top.split("M").length - 1, 1);
  assert.equal((co.lit + co.dark).split("M").length - 1, 1);
  // mặt quay về phía nắng là "lit": nắng tới từ phía -Y nên mặt trước của cờ sáng
  assert.ok(SUN[1] < 0 && co.lit && !co.dark);
  // đặt khối: phóng to rồi dời; xoay 90 độ quanh chốt
  assert.deepEqual(place({ s: 2, p: [1, 0, 0] })(1, 1, 1), [3, 2, 2]);
  assert.deepEqual(place({ rz: 90, o: [1, 0, 0] })(2, 0, 0).map((n) => +n.toFixed(6)), [1, 1, 0]);
  // bóng: nhấc khối lên cao thì bóng trượt ra xa theo hướng ngược nắng (sang phải màn hình vì nắng từ bên trái)
  const bx = (d) => Math.max(...d.shade.slice(1, -1).split("L").map((p) => +p.split(",")[0]));
  assert.ok(bx(solid("p_cau", cam, { p: [0, 0, 5] })) > bx(solid("p_cau", cam, { p: [0, 0, 1] })));
  assert.deepEqual(hull([[0, 0], [2, 0], [1, 1], [1, 0.2], [0, 2], [2, 2]]).length, 4);
  assert.equal(plane(cam, [0, 0, 0], [1, 0, 0], [0, 0, 1]), "matrix(40,0,0,-34.641,640,360)");
});
