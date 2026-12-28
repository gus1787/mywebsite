// Brings the hangar picture on the home page to life: light runs along the red threads into and out of the plane,
// and the gears and the engine fan turn. All positions are pixels in the full picture, hangar.webp (2560 x 1440).
// Without this file, or with "reduce motion" on, the page shows the still picture.
const THREADS = [
  [1926,140,1927,177,1926,214,1924,250,1921,287,1918,324,1915,360,1906,396,1898,432,1888,467,1875,502,1859,535,1840,566],
  [1927,145,1927,181,1926,218,1925,254,1928,291,1926,327,1923,363,1919,400,1914,436,1907,471,1896,506,1881,539,1858,568],
  [1952,120,1950,158,1950,196,1949,235,1941,272,1938,310,1936,348,1934,386,1933,425,1924,461,1907,496,1892,531,1876,565],
  [1981,105,1980,147,1978,188,1976,230,1974,271,1971,313,1966,354,1961,396,1952,436,1936,475,1914,510,1887,541,1857,570],
  [1981,115,1981,155,1979,194,1977,234,1975,274,1971,313,1967,353,1961,392,1952,431,1939,468,1917,501,1896,535,1883,572],
  [1998,110,1995,151,1994,192,1987,232,1984,273,1981,314,1977,355,1972,396,1967,436,1959,477,1950,517,1935,555,1907,585],
  [1965,170,1965,206,1964,241,1964,277,1963,312,1961,347,1957,383,1953,418,1949,453,1946,489,1945,524,1937,559,1926,592],
  [1984,170,1984,206,1984,243,1984,279,1984,316,1982,352,1975,388,1969,424,1966,460,1966,497,1970,533,1972,569,1967,605],
  [1998,115,1999,165,1999,216,2002,266,1999,316,1990,365,1985,415,1985,465,1982,516,1994,564,2015,610,2022,660,2025,710],
  [2004,135,2004,175,2004,215,2003,254,2002,294,2001,334,2000,374,1998,414,1996,453,1994,493,1990,533,1996,572,2007,610],
  [2060,95,2059,139,2057,183,2057,227,2056,271,2056,315,2056,359,2056,403,2055,447,2055,491,2053,535,2042,577,2025,618],
  [2060,105,2058,150,2057,195,2056,240,2056,285,2056,330,2056,375,2056,420,2056,465,2055,510,2054,555,2053,600,2070,640],
  [2086,110,2083,155,2080,199,2075,244,2075,288,2074,333,2073,378,2073,423,2075,468,2079,512,2081,557,2085,602,2096,645],
  [2086,120,2088,172,2090,224,2091,276,2092,328,2093,380,2096,432,2103,483,2112,534,2125,585,2143,633,2165,680,2191,725],
  [2093,95,2093,149,2094,203,2095,257,2096,311,2097,365,2099,419,2107,473,2116,526,2130,578,2148,629,2175,675,2205,720],
  [2106,175,2106,222,2107,270,2107,317,2108,365,2110,412,2113,460,2118,507,2126,554,2138,599,2155,643,2180,684,2204,725],
  [2132,95,2133,138,2136,181,2137,224,2137,267,2138,310,2138,353,2136,395,2136,438,2137,481,2139,524,2140,567,2143,610],
  [2118,170,2118,208,2118,246,2118,285,2118,323,2118,361,2118,399,2118,438,2118,476,2119,514,2125,552,2134,589,2146,625],
  [2150,205,2150,246,2152,286,2154,327,2157,367,2161,408,2166,448,2173,488,2184,527,2196,565,2209,604,2224,642,2237,680],
  [2175,105,2173,158,2172,211,2172,263,2174,316,2177,369,2182,421,2190,473,2200,525,2213,576,2232,625,2256,672,2279,720],
  [2187,110,2187,158,2188,207,2188,255,2190,303,2194,351,2201,399,2206,447,2213,495,2228,541,2241,587,2260,631,2280,675],
  [2192,120,2193,168,2196,215,2198,263,2200,311,2204,358,2207,406,2213,453,2220,501,2229,547,2243,593,2263,636,2287,678]
]; // 13 evenly spaced x,y points each, from the ring down to the plane
const WHEELS = [
  { x: 1816, y: 731, rx: 30, ry: 50, speed: 0.25 },
  { x: 1871, y: 687, rx: 14, ry: 24, speed: -0.5 },
  { x: 2276, y: 811, rx: 43, ry: 49, speed: 1.6 },
];
const AREA = { x: 1780, y: 60, w: 620, h: 820 }; // the only part that is redrawn
const SMALL = { x: 1440, y: 380, w: 1120 }; // hangar-small.webp is this piece of the full picture

const scene = document.querySelector(".picture");
const canvas = scene.querySelector("canvas");
const ctx = canvas.getContext("2d");
const wide = matchMedia("(min-width:1000px) and (min-aspect-ratio:11/10)"); // same as in home.css
const still = matchMedia("(prefers-reduced-motion:reduce)");
const photo = new Image();
let from = { x: 0, y: 0 };
let zoom = 1;
let running = 0;

const pulses = THREADS.flatMap((thread, i) =>
  [0, 1].map((n) => ({ thread, down: (i + n) % 2 === 0, start: (i * 0.37 + n * 0.5) % 1, seconds: 3.2 + ((i * 7 + n * 3) % 5) * 0.5 })),
);

const glow = document.createElement("canvas");
glow.width = glow.height = 64;
{
  const g = glow.getContext("2d");
  const shade = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  shade.addColorStop(0, "rgba(255,225,205,1)");
  shade.addColorStop(0.2, "rgba(255,70,60,.45)");
  shade.addColorStop(1, "rgba(255,0,30,0)");
  g.fillStyle = shade;
  g.fillRect(0, 0, 64, 64);
}

function place() {
  const { clientWidth: w, clientHeight: h } = scene;
  const scale = wide.matches ? Math.max(w / 2560, h / 1440) : w / SMALL.w;
  const left = wide.matches ? w - 2560 * scale : -SMALL.x * scale;
  const top = wide.matches ? (h - 1440 * scale) / 2 : -SMALL.y * scale;
  zoom = scale * Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(AREA.w * zoom);
  canvas.height = Math.round(AREA.h * zoom);
  canvas.style.cssText = `left:${left + AREA.x * scale}px;top:${top + AREA.y * scale}px;width:${AREA.w * scale}px;height:${AREA.h * scale}px`;
  from = wide.matches ? { x: 0, y: 0 } : SMALL;
  const src = wide.matches ? "/hangar.webp" : "/hangar-small.webp";
  if (!photo.src.endsWith(src)) photo.src = src;
}

function at(thread, t) {
  const p = Math.min(Math.max(t, 0), 1) * 12;
  const i = Math.min(Math.floor(p), 11);
  const f = p - i;
  return [thread[i * 2] * (1 - f) + thread[i * 2 + 2] * f, thread[i * 2 + 1] * (1 - f) + thread[i * 2 + 3] * f];
}

function drawGlow(x, y, r, alpha) {
  ctx.globalAlpha = alpha;
  ctx.drawImage(glow, x - r, y - r, r * 2, r * 2);
}

function draw(ms) {
  const now = ms / 1000;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(zoom, 0, 0, zoom, -AREA.x * zoom, -AREA.y * zoom);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";

  if (photo.complete && photo.naturalWidth) {
    for (const { x, y, rx, ry, speed } of WHEELS) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(rx / ry, 1);
      ctx.beginPath();
      ctx.arc(0, 0, ry, 0, Math.PI * 2);
      ctx.clip();
      ctx.rotate(now * speed);
      ctx.scale(ry / rx, 1);
      ctx.drawImage(photo, x - rx - from.x, y - ry - from.y, rx * 2, ry * 2, -rx, -ry, rx * 2, ry * 2);
      ctx.restore();
    }
  }

  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  ctx.strokeStyle = "#ff5a50";
  for (const { thread, down, start, seconds } of pulses) {
    const t = ((now / seconds + start) % 1) * 1.25; // the last fifth is the glow fading where it lands
    const spot = (u) => at(thread, down ? u : 1 - u);
    if (t > 1) {
      drawGlow(...spot(1), 26, (1.25 - t) * 3);
      continue;
    }
    let last = spot(t);
    for (let k = 1; k <= 10; k++) {
      const next = spot(t - k * 0.024);
      ctx.globalAlpha = 1 - k / 11;
      ctx.lineWidth = 2.6 - k * 0.15;
      ctx.beginPath();
      ctx.moveTo(...last);
      ctx.lineTo(...next);
      ctx.stroke();
      last = next;
    }
    drawGlow(...spot(t), 12, Math.min(1, t * 8));
  }
}

function frame(ms) {
  draw(ms);
  running = requestAnimationFrame(frame);
}

function start() {
  cancelAnimationFrame(running);
  if (!scene.clientWidth) return; // another background is showing
  place();
  if (still.matches) ctx.clearRect(0, 0, canvas.width, canvas.height);
  else running = requestAnimationFrame(frame);
}

new ResizeObserver(start).observe(scene);
still.addEventListener("change", start);
