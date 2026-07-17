import { test } from "node:test";
import assert from "node:assert/strict";
import { mulberry32 } from "../src/util.js";
import { SKILLS, SKILL_ORDER, generateChallenge } from "../src/skills/index.js";

function tokenKey(t) {
  return typeof t === "object" ? `${t.shape}|${t.color}` : String(t);
}

test("every skill produces well-formed challenges at all levels", () => {
  for (const id of SKILL_ORDER) {
    const max = SKILLS[id].meta.maxLevel;
    for (let level = 1; level <= max; level++) {
      const rng = mulberry32(level * 1000 + id.length);
      for (let i = 0; i < 200; i++) {
        const c = generateChallenge(id, level, rng);
        assert.equal(c.skillId, id, `${id} skillId`);
        assert.equal(c.options.length, 3, `${id} has 3 options`);
        assert.ok(c.correctIndex >= 0 && c.correctIndex < 3, `${id} correctIndex in range`);
        // options are distinct
        const keys = c.options.map(tokenKey);
        assert.equal(new Set(keys).size, 3, `${id} options distinct`);
        assert.ok(c.promptText && c.say, `${id} has prompt + say`);
      }
    }
  }
});

test("counting: correct option equals the dot count", () => {
  const rng = mulberry32(7);
  for (let i = 0; i < 300; i++) {
    const c = generateChallenge("counting", 3, rng);
    assert.equal(c.options[c.correctIndex], c.prompt.count);
    assert.ok(c.prompt.count >= 0);
  }
});

test("comparison: correct option is the extreme per mode", () => {
  const rng = mulberry32(11);
  for (let i = 0; i < 300; i++) {
    const c = generateChallenge("comparison", 4, rng);
    const target = c.prompt.mode === "bigger" ? Math.max(...c.options) : Math.min(...c.options);
    assert.equal(c.options[c.correctIndex], target);
  }
});

test("arithmetic: the expression evaluates to the correct option", () => {
  const rng = mulberry32(21);
  for (let i = 0; i < 400; i++) {
    const c = generateChallenge("arithmetic", 4, rng);
    const [a, op, b] = c.prompt.text.split(" ");
    const expected = op === "+" ? +a + +b : +a - +b;
    assert.equal(c.options[c.correctIndex], expected);
    assert.ok(expected >= 0, "no negative answers for kids");
  }
});

test("bonds: given + correct = target", () => {
  const rng = mulberry32(33);
  for (let i = 0; i < 400; i++) {
    const c = generateChallenge("bonds", 3, rng);
    assert.equal(c.prompt.given + c.options[c.correctIndex], c.prompt.target);
  }
});

test("patterning: sequence has exactly one blank and a valid answer", () => {
  const rng = mulberry32(44);
  for (let lvl = 1; lvl <= 5; lvl++) {
    for (let i = 0; i < 200; i++) {
      const c = generateChallenge("patterning", lvl, rng);
      const blanks = c.prompt.sequence.filter((s) => s == null).length;
      assert.equal(blanks, 1, "one blank");
      assert.ok(c.options[c.correctIndex] != null, "answer exists");
    }
  }
});
