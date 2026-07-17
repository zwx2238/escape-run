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
      return teachDots(p.count);
    case "expr":
      return teachExpr(p.text, answer);
    case "compare":
      return teachCompare(ch.options, p.mode, ch.correctIndex);
    case "bond":
      return teachBond(p.given, p.target);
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
    case "dots": return "Point and count each dot: 1, 2, 3…";
    case "expr": return p.text.includes("+") ? "Start at the first number and count up." : "Start big and count back.";
    case "compare": return ch.prompt.mode === "bigger" ? "Bigger numbers are further along when you count." : "Smaller numbers come first when you count.";
    case "bond": return `How many more do you add to ${p.given} to reach ${p.target}?`;
    case "pattern": return "Look for the part that repeats.";
    default: return "Take your time.";
  }
}

function teachDots(count) {
  // Match the in-game question layout (runner._drawDots): columns = ceil(sqrt).
  const cols = Math.min(5, Math.ceil(Math.sqrt(count)));
  const rows = Math.ceil(count / cols);
  const gap = 40;
  const w = cols * gap + 20;
  const h = rows * gap + 20;
  const node = mini(w, h, (ctx) => {
    let n = 0;
    const sx = 10 + gap / 2;
    const sy = 10 + gap / 2;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols && n < count; c++, n++) {
        dot(ctx, sx + c * gap, sy + r * gap, 13, "#f59e0b");
        ctx.fillStyle = "#fff";
        ctx.font = `900 13px ${FONT}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(n + 1), sx + c * gap, sy + r * gap + 1);
      }
  });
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
  const cols = Math.min(5, cells);
  const rows = Math.ceil(cells / cols);
  const cell = 30, pad = 8;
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
        dot(ctx, cx + cell / 2, cy + cell / 2, 9, i < given ? "#5aa9ff" : "#22c55e");
      }
    }
  });
  return { line: `${given} and ${answer} more makes ${target}.`, node };
}

function teachPattern(p, answer) {
  const seq = p.sequence;
  const gap = 44;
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
    line = `Each step adds ${step}. Next is ${answer}.`;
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
