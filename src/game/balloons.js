// End-of-mission bonus: pop the balloons for extra stars — against a short
// timer to make it exciting. A joyful reward moment; you can Continue anytime.
import { el, showScreen, announce } from "../ui/dom.js";
import { pipCanvas } from "./mascot.js";
import { sfx } from "../engine/audio.js";

const COLORS = ["#ef4444", "#5aa9ff", "#22c55e", "#f59e0b", "#a855f7", "#ec4899"];
const COUNT = 5;
const TIME_MS = 7000;

export function showBalloonPop({ onDone }) {
  let popped = 0;
  let bonus = 0;
  let finished = false;
  let timer = null;
  const totalEl = el("span", { text: "0" });
  const field = el("div", { class: "balloon-field" });
  const timeBar = el("i", { style: "width:100%" });

  const finish = () => {
    if (finished) return;
    finished = true;
    if (timer) clearInterval(timer);
    onDone(bonus);
  };

  for (let i = 0; i < COUNT; i++) {
    const value = 1 + Math.floor(Math.random() * 3); // 1..3
    const b = el(
      "button",
      { class: "balloon", style: `--c:${COLORS[i % COLORS.length]};--i:${i}`, "aria-label": "Pop the balloon" },
      "★"
    );
    b.onclick = () => {
      if (finished || b.classList.contains("popped")) return;
      b.classList.add("popped");
      b.textContent = `+${value}`;
      bonus += value;
      popped += 1;
      totalEl.textContent = String(bonus);
      sfx.star();
      if (popped >= COUNT) setTimeout(finish, 500);
    };
    field.appendChild(b);
  }

  const card = el("div", { class: "card" }, [
    el("div", { class: "onb-hero" }, [
      pipCanvas(72, "cheer", "#7c5cff"),
      el("div", { class: "bubble", text: "Bonus round! Pop the balloons before time runs out!" }),
    ]),
    el("div", { class: "timebar", "aria-hidden": "true" }, [timeBar]),
    field,
    el("div", { class: "chip" }, [el("span", { text: "★" }), " Bonus: ", totalEl]),
    el("button", { class: "btn good", onclick: () => { sfx.click(); finish(); } }, "Continue"),
  ]);
  announce("Bonus round! Pop the balloons for extra stars.");
  showScreen(el("div", { class: "screen sheet" }, [card]));

  // Countdown — auto-continues (keeping whatever was popped) when it runs out.
  const started = Date.now();
  timer = setInterval(() => {
    const frac = Math.max(0, 1 - (Date.now() - started) / TIME_MS);
    timeBar.style.width = frac * 100 + "%";
    if (frac <= 0) finish();
  }, 80);
}
