// Khuôn viên /chill: đi được tới mọi chỗ đáng tới, không xuyên nhà, không rơi xuống đầm.
import test from "node:test";
import assert from "node:assert/strict";
import { BENCH, DOCK, FIRE, FOX, GAZEBO, HOUSE, LANTERN, LAMPS, NOEL, PATHS, PHU, POND, RAIL, SIGN, STARS, START, SWING, TALK, WALK, arrived, bearing, plan, underTrain, blocked, floor, height, shore, trail, walk, SPRINGS, edge, gully } from "../app/chill/map.ts";

// loang từ chỗ xuất phát trên lưới 0,25
const seen = new Set(), key = (x, z) => `${Math.round(x * 4)},${Math.round(z * 4)}`, todo = [START.map((v) => Math.round(v * 4) / 4)];
while (todo.length) {
  const [x, z] = todo.pop();
  if (seen.has(key(x, z)) || blocked(x, z)) continue;
  seen.add(key(x, z));
  for (const [a, b] of [[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]]) todo.push([x + a, z + b]);
}
const near = ([x, z], r) => [...seen].some((k) => { const [a, b] = k.split(",").map((v) => v / 4); return Math.hypot(a - x, b - z) < r; });

test("từ chỗ xuất phát đi tới được Phú, tấm biển, ghế, cửa nhà, cuối cầu gỗ", () => {
  for (const [name, p, r] of [["Phú", PHU, 1.6], ["biển", SIGN, 1.6], ["ghế", BENCH, 1.6], ["cửa", [-4.5, HOUSE.z + HOUSE.d / 2], 1], ["cầu", [14, -3], 0.5], ["đèn trời", LANTERN, 1.2], ["chòi", GAZEBO, 2.6], ["xích đu", SWING, 1.8], ["lửa trại", FIRE, 1.5], ["cây thông", NOEL, 1.8]]) assert.ok(near(p, r), name);
});

test("mọi chặng của con cáo đều tới được; đèn không chắn lối", () => {
  for (const p of FOX) { assert.ok(!blocked(...p), String(p)); assert.ok(near(p, 0.5), String(p)); }
  for (const p of LAMPS) assert.ok(near(p, 1), String(p));
});

test("không vào được nhà, ra ngoài khuôn viên, hay xuống nước ngoài cầu", () => {
  assert.ok(blocked(HOUSE.x, HOUSE.z) && blocked(WALK + 1, 0) && blocked(POND.x, POND.z + 5));
  for (const k of seen) {
    const [x, z] = k.split(",").map((v) => v / 4);
    assert.ok(shore(x, z) > 0 || floor(x, z) === DOCK.y, k);
  }
});

test("đường đá không bị vật cản chắn; bước lên cầu không hẫng", () => {
  for (const p of PATHS.flatMap((ps) => trail(ps))) if (Math.hypot(...p) < WALK) assert.ok(!blocked(...p), String(p));
  assert.ok(Math.abs(height(4.8, -3.1) - DOCK.y) < 0.35);
});

test("vướng vật cản thì trượt, không kẹt cứng và không xuyên qua", () => {
  const z0 = HOUSE.z + HOUSE.d / 2 + 0.35;
  const [x, z] = walk(-6, z0, 0.1, -0.2);
  assert.equal(z, z0);
  assert.ok(x > -6);
});

test("đi thẳng vào cột đèn hay gốc cây thì lách qua được, từ mọi hướng", () => {
  for (const [cx, cz] of [...LAMPS.slice(1, 4), [-15, -5], PHU]) for (let k = 0; k < 8; k++) {
    const a = k * 0.785, to = [cx - Math.cos(a) * 2.6, cz - Math.sin(a) * 2.6];
    let p = [cx + Math.cos(a) * 2.6, cz + Math.sin(a) * 2.6];
    if (blocked(...p) || blocked(...to)) continue;
    for (let i = 0; i < 300 && Math.hypot(to[0] - p[0], to[1] - p[1]) > 0.2; i++) { const d = Math.hypot(to[0] - p[0], to[1] - p[1]); p = walk(...p, ((to[0] - p[0]) / d) * 0.05, ((to[1] - p[1]) / d) * 0.05); assert.ok(!blocked(...p)); }
    assert.ok(Math.hypot(to[0] - p[0], to[1] - p[1]) <= 0.2, `${cx},${cz} hướng ${k}: kẹt ở ${p}`);
  }
});

test("ánh sao nằm chỗ đi tới được, không trùng chỗ cáo ngồi hay chỗ Phú, cách nhau đủ xa", () => {
  for (const p of STARS) {
    assert.ok(!blocked(...p) && near(p, 0.4), `sao ${p}`);
    for (const q of [...FOX, PHU]) assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) > 2.5, `sao ${p} sát ${q}`);
  }
  for (let i = 0; i < STARS.length; i++) for (let j = i + 1; j < STARS.length; j++) assert.ok(Math.hypot(STARS[i][0] - STARS[j][0], STARS[i][1] - STARS[j][1]) > 4);
});

test("la bàn: đích ngay trước mặt chỉ lên, bên phải thì lệch phải, sau lưng thì chỉ xuống", () => {
  for (const yaw of [0, 1, -2.5]) {
    const f = [-Math.sin(yaw), -Math.cos(yaw)], r = [Math.cos(yaw), -Math.sin(yaw)]; // hướng W và D của bàn phím
    assert.ok(Math.abs(bearing(yaw, ...f)) < 1e-9);
    assert.ok(Math.abs(bearing(yaw, ...r) - Math.PI / 2) < 1e-9);
    assert.ok(Math.abs(Math.abs(bearing(yaw, -f[0], -f[1])) - Math.PI) < 1e-9);
  }
});

test("đi lên được đường ray quanh đảo, vòng nào cũng tới", () => {
  for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2, p = [Math.cos(a) * RAIL.r, Math.sin(a) * RAIL.r]; assert.ok(!blocked(...p) && near(p, 0.5), `ray ${p}`); }
});

test("tàu chỉ tông người đứng trên ray, trong khoảng thân tàu; góc quay vòng vẫn đúng", () => {
  const on = (a, r = RAIL.r) => [Math.cos(a) * r, Math.sin(a) * r];
  assert.ok(underTrain(...on(1), 1, 0.1, 0.8));
  assert.ok(underTrain(...on(0.5), 1, 0.1, 0.8)); // giữa đoàn toa
  assert.ok(!underTrain(...on(1.2), 1, 0.1, 0.8)); // trước đầu tàu
  assert.ok(!underTrain(...on(1, RAIL.r - 2), 1, 0.1, 0.8)); // đứng cạnh ray
  assert.ok(underTrain(...on(-3.1), 3.1, 0.1, 0.8)); // qua chỗ góc nhảy từ π sang -π
});

test("bấm chuột vào chỗ Phú: vào tầm nói chuyện là dừng, không cố chen vào chỗ Phú đứng", () => {
  const goal = PHU;
  assert.ok(!arrived([PHU[0] + 5, PHU[1]], goal, PHU));
  assert.ok(arrived([PHU[0] + TALK - 0.5, PHU[1]], goal, PHU));
  assert.ok(!arrived([PHU[0] + TALK - 0.5, PHU[1]], [PHU[0] + 8, PHU[1]], PHU)); // đích khác thì đi tiếp tới nơi
  assert.ok(arrived([3, 3], [3.1, 3], PHU));
  // đi thẳng từ chỗ xuất phát tới Phú bằng walk(): dừng trước khi đâm vào vật cản quanh Phú
  let p = [...START];
  for (let i = 0; i < 2000 && !arrived(p, goal, PHU); i++) { const d = Math.hypot(goal[0] - p[0], goal[1] - p[1]); p = walk(...p, ((goal[0] - p[0]) / d) * 0.05, ((goal[1] - p[1]) / d) * 0.05); }
  assert.ok(arrived(p, goal, PHU) && Math.hypot(p[0] - PHU[0], p[1] - PHU[1]) < TALK, String(p));
});

test("Auto: gặp Phú, đuổi cáo và lướt khi cáo chạy gần, mang mũ về, xong thì trả quyền chơi", () => {
  const me = [0, 10], fox = [-15, 1];
  assert.deepEqual(plan("meet", me, PHU, fox, false, false).to, PHU);
  assert.ok(plan("meet", me, PHU, fox, false, true).talk);
  const far = plan("hunt", me, PHU, fox, true, false);
  assert.deepEqual(far.to, fox); assert.ok(!far.dash);
  assert.ok(plan("hunt", [-13, 1], PHU, fox, true, false).dash);
  assert.ok(!plan("hunt", [-13, 1], PHU, fox, true, false, 1).dash); // lần chạy đầu: để cáo thoát cho kịch tính
  assert.ok(plan("hunt", [-13, 1], PHU, fox, true, false, 2).dash);
  assert.ok(!plan("hunt", [-13, 1], PHU, fox, false, false).dash); // cáo đứng yên thì đi tới nhặt, khỏi lướt
  assert.deepEqual(plan("back", me, PHU, null, false, false).to, PHU);
  assert.equal(plan("free", me, PHU, null, false, false).to, null);
});

test("suối ra thác mép đảo: có lòng ở mép, không khoét vào chỗ đi được hay đường tàu", () => {
  for (const [a] of SPRINGS) { const r = edge(-a) - 1; assert.ok(gully(Math.cos(a) * r, Math.sin(a) * r) > 0.9, String(a)); }
  for (let a = 0; a < 6.283; a += 0.02) for (const r of [RAIL.r, WALK]) assert.equal(gully(Math.cos(a) * r, Math.sin(a) * r), 0);
});

test("giờ mời lấy từ link, sai thì về giờ lễ", async () => {
  const { cast, say } = await import("../app/chill/guest.ts"), { EVENT } = await import("../app/config.ts"), { ics } = await import("../app/chill/story.ts");
  for (const [v, want] of [["9h30", "09:30"], ["9:30", "09:30"], ["14h", "14:00"], ["00:05", "00:05"], [undefined, EVENT.time], ["25h", EVENT.time], ["9h75", EVENT.time], ["<b>", EVENT.time], [["9h", "10h"], EVENT.time]]) assert.equal(cast({ gio: v }).time, want);
  assert.equal(say(cast({ gio: "9h" }), "Hẹn {time}"), "Hẹn 09:00");
  assert.match(ics("14:00"), /DTSTART:20261226T070000Z/);
});

test("lời mời theo vai xưng hô: đúng vai, chọn được bằng loi, vừa chỗ trên thiệp", async () => {
  const { cast, say } = await import("../app/chill/guest.ts"), { LETTERS } = await import("../app/chill/story.ts");
  const roles = { ban: ["", "bạn"], anhchi: ["anh", "chị", "anh chị", "các anh chị"], em: ["em", "các em"], be: ["bé", "cháu", "con"], thayco: ["thầy", "thầy cô"], cochu: ["cô", "chú", "bác", "cô chú", "hai bác"], ongba: ["ông", "bà", "ông bà"], bome: ["bố", "mẹ", "bố mẹ"], may: ["mày", "chúng mày"] };
  for (const [role, gois] of Object.entries(roles)) for (const goi of gois) for (const loi of ["1", "2", "3"]) {
    const c = cast({ to: "Lan", goi, loi }), [a, b] = LETTERS[c.role][c.loi].map((l) => say(c, l));
    assert.equal(c.role, role, goi); assert.equal(c.loi, loi - 1);
    assert.ok(a.length <= 96 && b.length <= 46 && !/[{}]/.test(a + b), `${a.length} ${b.length} ${a} ${b}`);
  }
  assert.equal(cast({ to: "Hoa", goi: "cô", xung: "em" }).role, "thayco");
  assert.equal(cast({ to: "Lan,Minh,Tú,Hà" }).role, "nhom");
  for (const loi of [undefined, "9", "x"]) assert.equal(cast({ to: "Lan", loi }).loi, cast({ to: "Lan" }).loi);
  assert.ok(cast({}).loi in LETTERS.ban);
  assert.equal(cast({ to: "Bố Mẹ", goi: "bố mẹ" }).ai, "bố mẹ"); assert.equal(cast({ to: "Lan", goi: "chị" }).ai, "chị Lan");
});
