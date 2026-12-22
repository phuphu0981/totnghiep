// Kịch bản mèo Mỡ: bảng khớp chỗ lúc đập, tay không rời bảng khi đang giữ, chuyển động liền mạch.
import test from "node:test";
import assert from "node:assert/strict";
import { AT, CUES, HOLD, SAYS, pose } from "../app/chill/meo.ts";
import { cast, say } from "../app/chill/guest.ts";

test("trước cú đập còn chữ cũ, đúng lúc đập thì bảng nằm phẳng thế chỗ", () => {
  assert.ok(!pose(0).board.on && pose(AT.hit - 0.01).hit < 0);
  const p = pose(AT.hit);
  assert.ok(p.board.on && p.hit === 0);
  for (const k of ["swing", "x", "y", "drop"]) assert.ok(Math.abs(p.board[k]) < 1e-6, `${k} ${p.board[k]}`);
  assert.equal(p.board.size, 1);
});

test("đinh văng rồi thì mèo giữ bảng mãi: hai tay bám bảng, bảng không rơi quá tầm", () => {
  for (let t = AT.pop + 0.2; t < 120; t += 0.05) { const p = pose(t); assert.equal(p.grab, 1, `t=${t}`); assert.ok(p.board.drop < 48, `t=${t}`); if (t > AT.hold) assert.ok(Math.abs(p.x) < 4 && p.board.drop < 16, `t=${t}`); }
});

test("liền mạch: không bộ phận nào nhảy cóc giữa hai khung hình, lúc nào cũng là số thật", () => {
  const f = 1 / 1000, // bước thật nhỏ: chuyển động nhanh như cú đập thì co lại theo, còn nhảy cóc thì không
    nums = (p) => ({ y: p.y, sy: p.sy, headY: p.head.y, drop: p.board.drop, headRot: p.head.rot, grab: p.grab * 20 });
  for (const [poked, from, to] of [[false, 0, 40], [true, 12, 14]]) for (let t = from; t < to; t += f) {
    const at = (u) => nums(pose(u, 120, poked ? u - 12 : Infinity)), a = at(t), b = at(t + f);
    for (const k in a) { assert.ok(Number.isFinite(b[k]), k); assert.ok(Math.abs(b[k] - a[k]) < (k === "sy" ? 0.02 : 1), `${k} nhảy ở t=${t.toFixed(3)}: ${a[k]} -> ${b[k]}`); }
  }
});

test("mốc giờ tăng dần, tiếng động đúng thứ tự, lời mèo điền đủ xưng hô", () => {
  const at = Object.values(AT);
  assert.deepEqual(at, [...at].sort((a, b) => a - b));
  assert.deepEqual(CUES.map(([t]) => t), CUES.map(([t]) => t).sort((a, b) => a - b));
  assert.ok(HOLD > AT.hold);
  for (const l of Object.values(SAYS)) assert.ok(!/[{}]/.test(say(cast({ to: "Lan", goi: "chị" }), l)), l);
  assert.equal(pose(AT.hold + 1).say, SAYS.hold);
});
