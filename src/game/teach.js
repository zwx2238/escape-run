// Teaching visuals + explanations. Turns a wrong answer into a learning moment
// ("we do / you do") and powers optional hints and level-up micro-lessons.
// Renders small canvases with the same art helpers as the game (no assets).
import { roundRect, star as drawStar, shape as drawShape } from "../engine/renderer.js";

const FONT = '"Segoe UI Rounded","SF Pro Rounded",ui-rounded,"Nunito",system-ui,sans-serif';

function mini(w, h, draw) {
  const c = document.createElement("canvas");
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  c.width = w * dpr;
  c.height = h * dpr;
  c.style.width = w + "px";
  c.style.height = h + "px";
  c.setAttribute("aria-hidden", "true");
  const ctx = c.getContext("2d");
  ctx.scale(dpr, dpr);
  draw(ctx, w, h);
  return c;
}

function dot(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// Returns { line, node } explaining the correct answer for a challenge.
export function teachContent(ch) {
  const p = ch.prompt || {};
  const answer = ch.options[ch.correctIndex];
  switch (p.type) {
    case "dots":
      return teachDots(p.count, p.grouped);
    case "expr":
      return teachExpr(p.text, answer);
    case "compare":
      return teachCompare(ch.options, p.mode, ch.correctIndex);
    case "bond":
      return teachBond(p.given, p.target);
    case "double":
      return teachDouble(p, answer);
    case "missing":
      return teachMissing(p);
    case "pattern":
      return teachPattern(p, answer);
    default:
      return { line: "Here's the answer.", node: null };
  }
}

// Optional gentle hint (does NOT give the answer outright).
export function hintLine(ch) {
  const p = ch.prompt || {};
  switch (p.type) {
    case "dots": return p.grouped ? "Each full row is ten — count tens first, then the extras." : "Point and count each dot: 1, 2, 3…";
    case "expr": return p.text.includes("+") ? "Start at the first number and count up." : "Start big and count back.";
    case "compare": return ch.prompt.mode === "bigger" ? "Bigger numbers are further along when you count." : "Smaller numbers come first when you count.";
    case "bond": return `How many more do you add to ${p.given} to reach ${p.target}?`;
    case "double": return p.op === "double" ? "Add the number to itself." : "Split it into two equal parts.";
    case "missing": return "What number makes both sides match?";
    case "pattern": return "Look for the part that repeats.";
    default: return "Take your time.";
  }
}

function teachDots(count, grouped) {
  // Match the in-game question layout (runner._drawDots): columns = ceil(sqrt),
  // or rows of ten when the question was shown grouped.
  const cols = grouped ? Math.min(10, count) : Math.min(5, Math.ceil(Math.sqrt(count)));
  const rows = Math.ceil(count / cols);
  const gap = grouped ? 28 : 40;
  const r0 = grouped ? 11 : 13;
  const font = grouped ? 11 : 13;
  const w = cols * gap + 20;
  const h = rows * gap + 20;
  const node = mini(w, h, (ctx) => {
    let n = 0;
    const sx = 10 + gap / 2;
    const sy = 10 + gap / 2;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols && n < count; c++, n++) {
        dot(ctx, sx + c * gap, sy + r * gap, r0, "#f59e0b");
        ctx.fillStyle = "#fff";
        ctx.font = `900 ${font}px ${FONT}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(n + 1), sx + c * gap, sy + r * gap + 1);
      }
  });
  if (grouped) {
    const tens = Math.floor(count / 10);
    const ones = count % 10;
    const tensWord = tens === 1 ? "1 ten" : `${tens} tens`;
    const line = ones
      ? `${tensWord} and ${ones} more makes ${count}.`
      : `${tensWord} makes ${count}.`;
    return { line, node };
  }
  return { line: `Count them one by one — there are ${count}.`, node };
}

function teachExpr(text, answer) {
  const m = text.match(/(\d+)\s*([+\u2212-])\s*(\d+)/);
  const a = +m[1], op = m[2], b = +m[3];
  const isAdd = op === "+";
  const total = isAdd ? a + b : a;
  const gap = 26;
  const w = Math.min(320, total * gap + 24);
  const node = mini(w, 54, (ctx) => {
    let x = 14;
    for (let i = 0; i < total; i++) {
      const removed = !isAdd && i >= a - b;
      dot(ctx, x, 27, 10, isAdd ? (i < a ? "#5aa9ff" : "#22c55e") : removed ? "#cbd5e1" : "#5aa9ff");
      if (removed) {
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - 8, 19); ctx.lineTo(x + 8, 35);
        ctx.stroke();
      }
      x += gap;
    }
  });
  const line = isAdd
    ? `${a} and ${b} more makes ${answer}.`
    : `${a} take away ${b} leaves ${answer}.`;
  return { line, node };
}

function teachCompare(options, mode, correctIndex) {
  const max = Math.max(...options);
  const bw = 74, gap = 12, h = 90;
  const w = options.length * (bw + gap) + gap;
  const node = mini(w, h, (ctx) => {
    options.forEach((v, i) => {
      const x = gap + i * (bw + gap);
      const bh = 20 + (v / max) * 52;
      ctx.fillStyle = i === correctIndex ? "#22c55e" : "#94a3b8";
      roundRect(ctx, x, h - bh - 18, bw, bh, 8);
      ctx.fill();
      ctx.fillStyle = "#0f172a";
      ctx.font = `900 18px ${FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(String(v), x + bw / 2, h - 2);
    });
  });
  const target = options[correctIndex];
  return { line: `${target} is the ${mode === "bigger" ? "biggest" : "smallest"}.`, node };
}

function teachBond(given, target) {
  const answer = target - given;
  const cells = target <= 10 ? 10 : target;
  // Big targets (place-value parts) lay out in rows of ten so the tens show.
  const wide = cells > 20;
  const cols = wide ? 10 : Math.min(5, cells);
  const cell = wide ? 24 : 30;
  const pad = 8;
  const rows = Math.ceil(cells / cols);
  const w = cols * cell + pad * 2;
  const h = rows * cell + pad * 2;
  const node = mini(w, h, (ctx) => {
    for (let i = 0; i < cells; i++) {
      const cx = pad + (i % cols) * cell;
      const cy = pad + Math.floor(i / cols) * cell;
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 2;
      roundRect(ctx, cx + 2, cy + 2, cell - 4, cell - 4, 6);
      ctx.stroke();
      if (i < target) {
        dot(ctx, cx + cell / 2, cy + cell / 2, wide ? 7 : 9, i < given ? "#5aa9ff" : "#22c55e");
      }
    }
  });
  return { line: `${given} and ${answer} more makes ${target}.`, node };
}

// Doubles/halves: two equal rows make the "same twice" idea visible.
function teachDouble(p, answer) {
  const rowLen = p.op === "double" ? p.n : answer; // always ≤ 10
  const gap = 26;
  const w = rowLen * gap + 24;
  const node = mini(w, 80, (ctx) => {
    for (let i = 0; i < rowLen; i++) {
      dot(ctx, 14 + i * gap, 26, 10, "#5aa9ff");
      dot(ctx, 14 + i * gap, 54, 10, "#22c55e");
    }
  });
  const line =
    p.op === "double"
      ? `${p.n} and ${p.n} makes ${answer}.`
      : `${p.n} splits into ${answer} and ${answer}.`;
  return { line, node };
}

// Missing numbers: show the complete number story (part–part–whole for +,
// crossing out for −), with the hidden part highlighted.
function teachMissing(p) {
  if (p.op === "+") {
    const cells = p.result; // ≤ 12
    const cell = 30, pad = 8;
    const cols = Math.min(6, cells);
    const rows = Math.ceil(cells / cols);
    const node = mini(cols * cell + pad * 2, rows * cell + pad * 2, (ctx) => {
      for (let i = 0; i < cells; i++) {
        const cx = pad + (i % cols) * cell + cell / 2;
        const cy = pad + Math.floor(i / cols) * cell + cell / 2;
        const hidden = p.slot === "a" ? i < p.a : i >= p.a;
        dot(ctx, cx, cy, 10, hidden ? "#22c55e" : "#5aa9ff");
      }
    });
    return { line: `${p.a} and ${p.b} more makes ${p.result}.`, node };
  }
  // subtraction: a dots, the taken-away ones crossed out
  const gap = p.a > 10 ? 22 : 26;
  const w = p.a * gap + 24;
  const node = mini(w, 54, (ctx) => {
    for (let i = 0; i < p.a; i++) {
      const x = 14 + i * gap;
      const removed = i >= p.result;
      dot(ctx, x, 27, 9, removed ? "#cbd5e1" : "#5aa9ff");
      if (removed) {
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - 7, 20);
        ctx.lineTo(x + 7, 34);
        ctx.stroke();
      }
    }
  });
  return { line: `${p.a} take away ${p.b} leaves ${p.result}.`, node };
}

function teachPattern(p, answer) {
  const seq = p.sequence;
  const gap = seq.length > 7 ? 34 : 44; // long two-attribute rows still fit the card
  const w = seq.length * gap + 16;
  const node = mini(w, 52, (ctx) => {
    const sx = 8 + gap / 2;
    seq.forEach((item, i) => {
      const x = sx + i * gap;
      if (item == null) {
        // reveal the answer in the blank
        if (p.kind === "shape") drawShape(ctx, answer.shape, x, 26, 15, answer.color);
        else text(ctx, String(answer), x, 26, "#22c55e");
      } else if (p.kind === "shape") {
        drawShape(ctx, item.shape, x, 26, 15, item.color);
      } else {
        text(ctx, String(item), x, 26, "#0f172a");
      }
    });
  });
  let line = "The pattern repeats — see what comes next.";
  if (p.kind === "number") {
    const step = seq[1] - seq[0];
    line =
      step >= 0
        ? `Each step adds ${step}. Next is ${answer}.`
        : `Each step takes away ${-step}. Next is ${answer}.`;
  }
  return { line, node };
}

function text(ctx, t, x, y, color) {
  ctx.fillStyle = color;
  ctx.font = `900 22px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(t, x, y);
}
