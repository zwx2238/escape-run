// Skill 3 — Arithmetic Fluency.
// Quick add/subtract. Fluency frees cognitive load for harder math later.
import { randInt, makeOptions, clamp } from "../util.js";

export const meta = {
  id: "arithmetic",
  name: "Speed Math",
  short: "Add & Subtract",
  icon: "+",
  color: "#f59e0b",
  maxLevel: 5,
  blurb: "Fast, accurate addition and subtraction.",
};

// Returns { max, allowSub } for a level.
function paramsFor(level) {
  const table = [
    { max: 5, allowSub: false },
    { max: 10, allowSub: false },
    { max: 10, allowSub: true },
    { max: 20, allowSub: true },
    { max: 20, allowSub: true, teen: true },
  ];
  return table[clamp(level, 1, 5) - 1];
}

export function generate(level, rng) {
  const p = paramsFor(level);
  const sub = p.allowSub && rng() < 0.5;
  let a, b, answer, text;
  if (sub) {
    a = randInt(rng, 2, p.max);
    b = randInt(rng, 1, a);
    answer = a - b;
    text = `${a} − ${b}`;
  } else {
    a = randInt(rng, p.teen ? 5 : 1, p.max - 1);
    b = randInt(rng, 1, p.max - a);
    answer = a + b;
    text = `${a} + ${b}`;
  }
  const distractors = [answer + 1, answer - 1, answer + 2, answer - 2, answer + 3].filter(
    (n) => n >= 0
  );
  const { options, correctIndex } = makeOptions(rng, answer, distractors);
  return {
    skillId: "arithmetic",
    level,
    prompt: { type: "expr", text },
    optionKind: "number",
    promptText: `${text} = ?`,
    say: `What is ${text.replace("−", "minus").replace("+", "plus")}?`,
    options,
    correctIndex,
  };
}
