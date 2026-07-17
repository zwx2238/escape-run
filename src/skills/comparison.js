// Skill 2 — Number Comparison / Magnitude.
// "Tap the BIGGER number." Numerical magnitude comparison is the single
// strongest early predictor of later math achievement.
import { randInt, shuffle, clamp } from "../util.js";

export const meta = {
  id: "comparison",
  name: "Big & Small",
  short: "Comparing",
  icon: "⟩",
  color: "#5aa9ff",
  maxLevel: 5,
  blurb: "Judging which number is larger/smaller — magnitude sense.",
};

function rangeFor(level) {
  const table = [
    [1, 9],
    [1, 20],
    [5, 50],
    [10, 99],
    [20, 200],
  ];
  return table[clamp(level, 1, 5) - 1];
}

export function generate(level, rng) {
  const [lo, hi] = rangeFor(level);
  const mode = rng() < 0.5 ? "bigger" : "smaller";
  // Three distinct numbers, one clearly the target.
  const set = new Set();
  while (set.size < 3) set.add(randInt(rng, lo, hi));
  const options = shuffle(rng, [...set]);
  const target = mode === "bigger" ? Math.max(...options) : Math.min(...options);
  return {
    skillId: "comparison",
    level,
    prompt: { type: "compare", mode },
    optionKind: "number",
    promptText: mode === "bigger" ? "Tap the BIGGER number" : "Tap the SMALLER number",
    say: mode === "bigger" ? "Which number is bigger?" : "Which number is smaller?",
    options,
    correctIndex: options.indexOf(target),
  };
}
