// The two arrow buttons that change the background of the home page. The hangar is always first. The other pictures are
// only downloaded when someone asks for them: backgrounds/<name>.webp, and <name>-small.webp for phones.
const PICTURES = ["hangar", "jet", "ascent", "contours", "rail", "signal"];

const scene = document.querySelector(".scene");
const hangar = scene.querySelector(".picture");
const buttons = document.querySelector(".swap");
const wide = matchMedia("(min-width:1000px) and (min-aspect-ratio:11/10)"); // same as in home.css
let wanted = 0;

async function show(index) {
  wanted = index;
  const name = PICTURES[index];
  let next = hangar;
  if (index) {
    const file = (size) => `/backgrounds/${name}${size}.webp`;
    const photo = new Image();
    photo.src = file(wide.matches ? "" : "-small");
    await photo.decode().catch(() => {}); // a picture that fails to load leaves the plain black background
    if (wanted !== index) return; // pressed again while this one was loading
    next = document.createElement("div");
    next.className = "picture";
    next.style.setProperty("--wide", `url(${file("")})`);
    next.style.setProperty("--small", `url(${file("-small")})`);
  }
  const old = [...scene.querySelectorAll(".picture")].filter((p) => p !== next);
  hangar.hidden = false;
  scene.append(next);
  const fade = next.animate({ opacity: [0, 1] }, { duration: 600, easing: "ease" });
  await fade.finished.catch(() => {});
  for (const p of old) {
    if (p === hangar) p.hidden = wanted !== 0;
    else p.remove();
  }
}

buttons.hidden = false;
buttons.addEventListener("click", (event) => {
  const step = Number(event.target.closest("button")?.value);
  if (step) show((wanted + step + PICTURES.length) % PICTURES.length);
});
