// Skill 1 — Subitizing / Counting.
// "How many dots?" Builds instant number sense (a unique predictor of later
// math achievement beyond rote counting).
import { randInt, makeOptions, clamp } from "../util.js";

export const meta = {
  id: "counting",
  name: "Number Fuel",
  short: "Counting",
  icon: "●",
  color: "#22c55e",
  maxLevel: 5,
  blurb: "Instantly recognizing how many (subitizing) — the root of number sense.",
};

// Level controls the range of the quantity to recognize.
function rangeFor(level) {
  const table = [
    [1, 4], // L1
    [3, 6], // L2
    [5, 9], // L3
    [7, 14], // L4
    [10, 20], // L5
  ];
  return table[clamp(level, 1, 5) - 1];
}

export function generate(level, rng) {
  const [lo, hi] = rangeFor(level);
  const count = randInt(rng, lo, hi);
  const distractors = [count - 1, count + 1, count - 2, count + 2, count + 3].filter(
    (n) => n >= 0
  );
  const { options, correctIndex } = makeOptions(rng, count, distractors);
  return {
    skillId: "counting",
    level,
    prompt: { type: "dots", count },
    optionKind: "number",
    promptText: "How many dots?",
    say: "How many dots?",
    options,
    correctIndex,
  };
}
