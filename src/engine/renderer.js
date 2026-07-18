// Canvas renderer: handles device-pixel-ratio scaling, resize, and provides
// procedural drawing helpers so the whole game ships with zero image assets.

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.W = 0;
    this.H = 0;
    this.dpr = 1;
    this._resize();
    window.addEventListener("resize", () => this._resize());
    window.addEventListener("orientationchange", () => this._resize());
  }

  _resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.dpr = dpr;
    this.W = w;
    this.H = h;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  clear(color) {
    const { ctx } = this;
    if (color) {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, this.W, this.H);
    } else {
      ctx.clearRect(0, 0, this.W, this.H);
    }
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function star(ctx, cx, cy, spikes, outer, inner) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outer);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outer, cy + Math.sin(rot) * outer);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * inner, cy + Math.sin(rot) * inner);
    rot += step;
  }
  ctx.lineTo(cx, cy - outer);
  ctx.closePath();
}

// A collectible spark — a gold five-point star. `outer` is the star radius.
export function spark(ctx, cx, cy, outer = 13) {
  ctx.save();
  ctx.fillStyle = "#ffd23f";
  ctx.strokeStyle = "rgba(0,0,0,.15)";
  ctx.lineWidth = 2;
  star(ctx, cx, cy, 5, outer, outer * (6 / 13));
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// A traffic cone (obstacle). `s` scales it; s = 1 matches the in-game size.
export function cone(ctx, cx, cy, s = 1) {
  ctx.save();
  ctx.fillStyle = "#f97316";
  ctx.beginPath();
  ctx.moveTo(cx, cy - 20 * s);
  ctx.lineTo(cx + 16 * s, cy + 18 * s);
  ctx.lineTo(cx - 16 * s, cy + 18 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.fillRect(cx - 12 * s, cy + 2 * s, 24 * s, 5 * s);
  ctx.restore();
}

// Draw one of the pattern-token shapes centred at (cx,cy) with given radius.
export function shape(ctx, kind, cx, cy, r, color) {
  ctx.fillStyle = color;
  ctx.strokeStyle = "rgba(0,0,0,.18)";
  ctx.lineWidth = 2;
  switch (kind) {
    case "circle":
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    case "square":
      roundRect(ctx, cx - r, cy - r, r * 2, r * 2, r * 0.3);
      ctx.fill();
      ctx.stroke();
      break;
    case "triangle":
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r, cy + r);
      ctx.lineTo(cx - r, cy + r);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case "star":
      star(ctx, cx, cy, 5, r, r * 0.45);
      ctx.fill();
      ctx.stroke();
      break;
    case "diamond":
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r, cy);
      ctx.lineTo(cx, cy + r);
      ctx.lineTo(cx - r, cy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
  }
}

// A friendly little car, drawn top-down-ish, centred at (cx, cy).
export function car(ctx, cx, cy, w, h, body) {
  ctx.save();
  ctx.translate(cx, cy);
  // shadow
  ctx.fillStyle = "rgba(0,0,0,.25)";
  ctx.beginPath();
  ctx.ellipse(0, h * 0.5, w * 0.55, h * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  // body
  ctx.fillStyle = body;
  roundRect(ctx, -w / 2, -h / 2, w, h, w * 0.28);
  ctx.fill();
  // windshield
  ctx.fillStyle = "rgba(255,255,255,.85)";
  roundRect(ctx, -w * 0.32, -h * 0.34, w * 0.64, h * 0.26, w * 0.16);
  ctx.fill();
  // headlights
  ctx.fillStyle = "#fff59d";
  ctx.beginPath();
  ctx.arc(-w * 0.28, -h * 0.44, w * 0.08, 0, Math.PI * 2);
  ctx.arc(w * 0.28, -h * 0.44, w * 0.08, 0, Math.PI * 2);
  ctx.fill();
  // wheels
  ctx.fillStyle = "#1f2937";
  roundRect(ctx, -w * 0.56, -h * 0.28, w * 0.14, h * 0.28, 4);
  roundRect(ctx, w * 0.42, -h * 0.28, w * 0.14, h * 0.28, 4);
  roundRect(ctx, -w * 0.56, h * 0.06, w * 0.14, h * 0.28, 4);
  roundRect(ctx, w * 0.42, h * 0.06, w * 0.14, h * 0.28, 4);
  ctx.fill();
  ctx.restore();
}
