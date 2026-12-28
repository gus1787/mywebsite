// Draws the moving light in the background pictures of the home page, on a canvas over each picture. See scenes.js.
export const wide = matchMedia("(min-width:1000px) and (min-aspect-ratio:11/10)"); // same as in home.css

const SPACING = 38; // pixels between the points of a thread
const live = new Set();
let playing = false;
let clock = 0;
let last = 0;
let request = 0;

const dots = {};
/** A round light: bright in the middle, or `soft` for even, blurred edges. */
function dot(color, soft) {
  const key = color + soft;
  if (dots[key]) return dots[key];
  const image = document.createElement("canvas");
  image.width = image.height = 64;
  const g = image.getContext("2d");
  const shade = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  if (soft) {
    for (let i = 0; i <= 8; i++) shade.addColorStop(i / 8, `rgba(${color},${(0.5 + 0.5 * Math.cos((i / 8) * Math.PI)).toFixed(3)})`);
  } else {
    shade.addColorStop(0, `rgba(${color.split(",").map((c) => Math.round((Number(c) + 510) / 3))},1)`);
    shade.addColorStop(0.15, `rgba(${color},.5)`);
    shade.addColorStop(0.45, `rgba(${color},.12)`);
    shade.addColorStop(1, `rgba(${color},0)`);
  }
  g.fillStyle = shade;
  g.fillRect(0, 0, 64, 64);
  return (dots[key] = image);
}

function spot(ctx, color, x, y, r, alpha, soft = false) {
  if (alpha <= 0) return;
  ctx.globalAlpha = Math.min(alpha, 1);
  ctx.drawImage(dot(color, soft), x - r, y - r, r * 2, r * 2);
}

/** The point at t, from 0 (start of the thread) to 1 (its end). */
function at(thread, t) {
  const steps = thread.length / 2 - 1;
  const p = Math.min(Math.max(t, 0), 1) * steps;
  const i = Math.min(Math.floor(p), steps - 1);
  const f = p - i;
  return [thread[i * 2] * (1 - f) + thread[i * 2 + 2] * f, thread[i * 2 + 1] * (1 - f) + thread[i * 2 + 3] * f];
}

/** A thin line behind t that gets thinner and fainter over `length`. */
function streak(ctx, thread, forward, t, length, width, alpha) {
  const point = (u) => at(thread, forward ? u : 1 - u);
  const parts = 12;
  let from = point(t);
  for (let k = 1; k <= parts; k++) {
    const to = point(t - (length * k) / parts);
    ctx.globalAlpha = alpha * (1 - (k - 1) / parts);
    ctx.lineWidth = width * (1 - (k * 0.5) / parts);
    ctx.beginPath();
    ctx.moveTo(...from);
    ctx.lineTo(...to);
    ctx.stroke();
    from = to;
  }
}

/** A thick, blurred line from t back over `length`. `strength` gives how strong it is, from 0 (at t) to 1 (its end). */
function band(ctx, color, thread, forward, t, length, r, strength) {
  const step = (r * 0.4) / ((thread.length / 2 - 1) * SPACING);
  for (let back = 0; back < length; back += step) {
    const u = t - back;
    if (u >= 0 && u <= 1) spot(ctx, color, ...at(thread, forward ? u : 1 - u), r, strength(back / length), true);
  }
}

function pulses(run) {
  return run.threads.flatMap((thread, i) =>
    Array.from({ length: run.pulses }, (_, n) => ({
      thread,
      forward: run.way ? run.way > 0 : (i + n) % 2 === 0,
      start: (i * 0.37 + n / run.pulses) % 1,
      seconds: run.seconds * (1 + ((i * 7) % 5) * 0.13),
      length: run.length / ((thread.length / 2 - 1) * SPACING),
    })),
  );
}

function draw({ canvas, ctx, scene, photo, from, zoom, moving }) {
  const { area } = scene;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(zoom, 0, 0, zoom, -area.x * zoom, -area.y * zoom);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";

  if (photo.complete && photo.naturalWidth) {
    for (const { x, y, rx, ry, speed } of scene.wheels ?? []) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(rx / ry, 1);
      ctx.beginPath();
      ctx.arc(0, 0, ry, 0, Math.PI * 2);
      ctx.clip();
      ctx.rotate(clock * speed);
      ctx.scale(ry / rx, 1);
      ctx.drawImage(photo, (x - rx - from.x) * from.scale, (y - ry - from.y) * from.scale, rx * 2 * from.scale, ry * 2 * from.scale, -rx, -ry, rx * 2, ry * 2);
      ctx.restore();
    }
  }

  const now = moving.flatMap(({ run, list }) =>
    list.map((p) => ({ ...p, run, t: ((clock / p.seconds + p.start) % 1) * 1.25 })), // the last fifth is for fading out
  );
  for (const { run, thread, forward, t, length } of now) {
    if (run.shade) band(ctx, run.shade, thread, forward, t + length, length, run.width * 1.6, (b) => 0.3 * Math.sin(b * Math.PI));
  }

  ctx.globalCompositeOperation = "lighter";
  for (const { x, y, r, color, seconds, low, high } of scene.glows ?? []) {
    spot(ctx, color, x, y, r, low + (high - low) * (0.5 - 0.5 * Math.cos((clock / seconds) * Math.PI * 2)));
  }
  for (const { x, y, r, color, seconds } of scene.beacons ?? []) {
    spot(ctx, color, x, y, r, Math.max(0, Math.sin((clock / seconds) * Math.PI * 2 + x)) ** 3);
  }
  for (const { run, thread, forward, t, length } of now) {
    const head = at(thread, forward ? t : 1 - t);
    const fade = t > 1 ? 1 - (t - 1) * 4 : 1;
    if (run.shade) band(ctx, run.color, thread, forward, t, length, run.width * 1.6, (b) => 0.4 * fade * (1 - b) ** 1.5);
    else {
      ctx.strokeStyle = `rgb(${run.color})`;
      streak(ctx, thread, forward, t, length, run.width, fade);
    }
    if (t <= 1) spot(ctx, run.color, ...head, run.halo, t * 8);
    else if (run.lands) spot(ctx, run.color, ...head, run.halo * 2.2, (1.25 - t) * 3);
  }
  if (scene.dust) {
    const { x, y, w, h, count, color } = scene.dust;
    for (let i = 0; i < count; i++) {
      const across = (i * 0.618 + clock * 0.006 * (1 + (i % 3)) + Math.sin(clock * 0.3 + i) * 0.03 + 1) % 1;
      const down = (i * 0.383 + clock * 0.012 * (1 + (i % 4))) % 1;
      const edge = Math.sin(across * Math.PI) * Math.sin(down * Math.PI);
      spot(ctx, color, x + w * (1 - across), y + h * down, 5 + (i % 3) * 2, edge * (0.6 + 0.5 * Math.sin(clock * 0.9 + i * 2)));
    }
  }
}

function place(item) {
  const { picture, canvas, scene, photo } = item;
  const { clientWidth: w, clientHeight: h } = picture;
  if (!w) return;
  const { small, area } = scene;
  const scale = wide.matches ? Math.max(w / 2560, h / 1440) : w / small.w;
  const left = wide.matches ? w - 2560 * scale : -small.x * scale;
  const top = wide.matches ? (h - 1440 * scale) / 2 : -small.y * scale;
  item.zoom = scale * Math.min(devicePixelRatio, 2);
  item.from = wide.matches ? { x: 0, y: 0, scale: 1 } : { ...small, scale: 1120 / small.w };
  canvas.width = Math.round(area.w * item.zoom);
  canvas.height = Math.round(area.h * item.zoom);
  canvas.style.cssText = `left:${left + area.x * scale}px;top:${top + area.y * scale}px;width:${area.w * scale}px;height:${area.h * scale}px`;
  if (scene.wheels) photo.src = `${scene.file}${wide.matches ? "" : "-small"}.webp`;
  if (clock) draw(item);
}

function frame(ms) {
  clock += Math.min((ms - last) / 1000, 0.1);
  last = ms;
  for (const item of live) draw(item);
  request = requestAnimationFrame(frame);
}

/** Starts or stops all movement. Stopped pictures keep the light where it was. */
export function play(on) {
  if (on === playing) return;
  playing = on;
  cancelAnimationFrame(request);
  last = performance.now();
  if (on) request = requestAnimationFrame(frame);
}

/** Adds the moving light to a picture. Returns a function that takes it away again. */
export function light(picture, scene) {
  const canvas = picture.appendChild(document.createElement("canvas"));
  const moving = scene.runs.map((run) => ({ run, list: pulses(run) }));
  const item = { picture, scene, canvas, ctx: canvas.getContext("2d"), photo: new Image(), moving };
  place(item);
  const resized = new ResizeObserver(() => place(item));
  resized.observe(picture);
  live.add(item);
  return () => {
    live.delete(item);
    resized.disconnect();
  };
}
