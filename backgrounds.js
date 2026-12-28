// Changes the background of the home page every ten seconds. The arrow buttons change it at once, and the button between
// them stops and starts all movement. The hangar is always first, and each picture is downloaded only when its turn comes.
import { SCENES } from "./scenes.js";
import { light, play, wide } from "./lights.js";

const SECONDS = 10;
const box = document.querySelector(".scene");
const buttons = document.querySelector(".swap");
const toggle = buttons.querySelector(".toggle");
const pictures = new Map(); // each picture on the page, and the function that stops its light
let wanted = 0;
let playing = !matchMedia("(prefers-reduced-motion:reduce)").matches;
let timer = 0;

const first = box.querySelector(".picture");
pictures.set(first, light(first, SCENES[0]));

function wait() {
  clearTimeout(timer);
  if (playing) timer = setTimeout(() => (document.hidden ? wait() : go(1)), SECONDS * 1000);
}

async function go(step) {
  clearTimeout(timer);
  const index = (wanted + step + SCENES.length) % SCENES.length;
  wanted = index;
  const { file } = SCENES[index];
  const photo = new Image();
  photo.src = `${file}${wide.matches ? "" : "-small"}.webp`;
  const loaded = await photo.decode().then(() => true, () => false);
  if (wanted !== index) return; // pressed again while this one was loading
  if (loaded) {
    const next = document.createElement("div");
    next.className = "picture";
    next.style.setProperty("--wide", `url(${file}.webp)`);
    next.style.setProperty("--small", `url(${file}-small.webp)`);
    const old = [...pictures];
    box.append(next);
    pictures.set(next, light(next, SCENES[index]));
    next.animate({ opacity: [0, 1] }, { duration: 900, easing: "ease" }).finished.then(() => {
      for (const [picture, stop] of old) {
        stop();
        picture.remove();
        pictures.delete(picture);
      }
    });
  }
  wait();
}

function setPlaying(on) {
  playing = on;
  play(on);
  box.classList.toggle("paused", !on);
  toggle.classList.toggle("paused", !on);
  toggle.setAttribute("aria-label", on ? "Pause the background" : "Play the background");
  wait();
}

buttons.hidden = false;
setPlaying(playing);
buttons.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (button === toggle) setPlaying(!playing);
  else if (button) go(Number(button.value));
});
