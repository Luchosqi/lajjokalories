"use client";

import { useEffect, useRef } from "react";
import s from "./landing.module.css";

// Each path is a sampling mask, never painted directly on the page. Later layers
// replace the dots underneath, e.g. the stone and flesh of the avocado.
type Layer = [string, string];
const lime = "#caff72";
const peach = "#ffac68";
const lilac = "#c4adff";
const cream = "#ffface";
const shapes = {
  avocado: [
    [
      lime,
      "M80 6C110 6 111 43 131 83C151 126 116 155 80 155C42 155 11 125 29 83C48 43 49 6 80 6Z",
    ],
    [
      "#7ebb44",
      "M80 13C103 13 109 53 124 86C142 125 110 147 80 147C50 147 18 125 36 86C51 53 57 13 80 13Z",
    ],
    [
      cream,
      "M80 23C98 23 102 58 117 91C128 118 105 140 80 140C55 140 32 118 43 91C58 58 62 23 80 23Z",
    ],
    [peach, "M80 72a30 33 0 1 0 .01 0"],
    ["#ac622f", "M80 75a26 29 0 1 0 .01 0"],
    ["#ffcf84", "M80 80q-22 3-19 27q7-17 19-27"],
  ],
  apple: [
    [
      "#ff9574",
      "M80 48C44 29 13 49 18 89C23 126 46 158 70 150Q80 146 90 150C115 158 137 126 142 89C147 49 116 29 80 48Z",
    ],
    [peach, "M41 114Q14 62 55 52Q24 71 41 114Z"],
    [lime, "M81 39Q85 7 125 8Q117 40 81 39Z"],
    [cream, "M76 51Q76 30 57 19L63 13Q84 26 83 51Z"],
  ],
  barcode: [
    [
      peach,
      "M6 46V19H33V25H12V46ZM154 46V19H127V25H148V46ZM6 114V141H33V135H12V114ZM154 114V141H127V135H148V114Z",
    ],
    [
      cream,
      "M24 39h6v82h-6ZM35 39h3v82h-3ZM43 39h10v82H43ZM60 39h5v82h-5ZM72 39h3v82h-3ZM80 39h8v82h-8ZM95 39h4v82h-4ZM103 39h12v82h-12ZM121 39h3v82h-3ZM130 39h6v82h-6Z",
    ],
    [peach, "M10 78h140v5H10Z"],
  ],
  flame: [
    [
      peach,
      "M67 4C75 43 15 62 28 112C38 154 93 169 124 131C144 107 139 69 115 49Q116 72 99 77C111 49 96 20 67 4Z",
    ],
    [
      cream,
      "M70 72C77 100 44 104 58 133C68 153 101 155 109 127Q115 111 102 98Q99 111 91 112Q92 87 70 72Z",
    ],
  ],
  dumbbell: [
    [
      lilac,
      "M4 71h152v18H4ZM10 55q0-5 5-5h11v60H15q-5 0-5-5ZM150 55q0-5-5-5h-11v60h11q5 0 5-5Z",
    ],
    [
      "#e5dbff",
      "M30 40q0-5 5-5h12q5 0 5 5v80q0 5-5 5H35q-5 0-5-5ZM108 40q0-5 5-5h12q5 0 5 5v80q0 5-5 5h-12q-5 0-5-5Z",
    ],
    [lilac, "M36 47h12v69H36ZM114 47h12v69h-12Z"],
  ],
  heart: [
    [
      "#ff947e",
      "M80 145C56 124 5 92 5 55C5 12 56 4 80 33C104 4 155 12 155 55C155 92 104 124 80 145Z",
    ],
    [
      cream,
      "M11 77H48L63 53L81 96L98 66L108 77H149L145 84H105L99 77L80 111L62 68L51 84H15Z",
    ],
  ],
  leaf: [
    [
      lime,
      "M24 121C-1 44 72 37 143 13C139 90 123 151 43 134L113 47L32 135L14 153L8 146L24 126Z",
    ],
    [cream, "M50 96L52 60L58 88L81 61L83 42L86 56L116 39Z"],
  ],
} satisfies Record<string, Layer[]>;
type Shape = keyof typeof shapes;
type Dot = {
  x: number;
  y: number;
  z: number;
  size: number;
  drift: number;
  light: number;
};
type Cloud = Map<string, Dot[]>;

function sample(shape: Shape, count: number): Cloud {
  const mask = document.createElement("canvas");
  mask.width = mask.height = 160;
  const brush = mask.getContext("2d");
  const cloud: Cloud = new Map();
  if (!brush) return cloud;
  const layers = shapes[shape];
  layers.forEach(([, path], i) => {
    brush.fillStyle = "rgb(" + (i + 1) + ",0,0)";
    brush.fill(new Path2D(path));
  });
  const pixels = brush.getImageData(0, 0, 160, 160).data;
  // A deterministic seed keeps the same particles when scrolling backwards.
  let seed = 31;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < count; i++) {
    const x = random() * 160,
      y = random() * 160;
    const pixel = 4 * (Math.floor(y) * 160 + Math.floor(x));
    const layer = layers[pixels[pixel] - 1];
    if (!layer || pixels[pixel + 3] < 200) continue;
    const alpha = pixel + 3;
    const edge =
      pixels[alpha - 8] === 0 ||
      pixels[alpha + 8] === 0 ||
      pixels[alpha - 2 * 160 * 4] === 0 ||
      pixels[alpha + 2 * 160 * 4] === 0;
    const color = edge && random() > 0.42 ? cream : layer[0];
    const z = random() * 2 - 1;
    const bucket = cloud.get(color) ?? [];
    bucket.push({
      x: x / 160 - 0.5,
      y: y / 160 - 0.5,
      z,
      size: 0.65 + random() ** 3 * 1.2,
      drift: random() ** 3,
      light: edge ? 0.98 : 0.32 + random() * 0.54,
    });
    cloud.set(color, bucket);
  }
  return cloud;
}
const tilt: Record<Shape, number> = {
  avocado: 0.42,
  apple: -0.23,
  barcode: -0.12,
  flame: 0.12,
  dumbbell: -0.53,
  heart: 0.13,
  leaf: 0.08,
};
const clamp = (n: number) => Math.min(1, Math.max(0, n));

export function FoodParticles() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const page = canvas.closest("main")!;
    const motion = matchMedia("(prefers-reduced-motion: no-preference)");
    const plateNode = page.querySelector<HTMLElement>("[data-plate]")!;
    const anchors = Array.from(
      page.querySelectorAll<HTMLElement>("[data-particles]"),
    );
    const clouds = new Map<Shape, Cloud>();
    let width = 0,
      height = 0,
      frame = 0;
    function draw() {
      frame = 0;
      if (!ctx || !motion.matches || document.hidden) return;
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      const mobile = w <= 760;
      if (w !== width || h !== height) {
        const wasMobile = width <= 760;
        if (mobile !== wasMobile) clouds.clear();
        width = w;
        height = h;
        const scale = Math.min(
          devicePixelRatio,
          1.65,
          Math.sqrt(2400000 / (w * h)),
        );
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round(h * scale);
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
      }
      ctx.clearRect(0, 0, w, h);
      const scroll = window.scrollY;
      // Scroll with the document between frames so a fast swipe can't strand
      // a silhouette behind the next heading. Only rasterize one viewport.
      canvas.style.transform = "translateY(" + scroll + "px)";
      for (const anchor of anchors) {
        const shape = anchor.dataset.particles as Shape;
        const hero = shape === "avocado";
        const bounds = anchor.getBoundingClientRect();
        if (!bounds.width) continue;
        const size = hero
          ? mobile
            ? Math.min(86, w * 0.2)
            : Math.min(w * 0.138, 210)
          : Math.min(172, Math.max(87, w * 0.125));
        const cy = bounds.top + (hero ? bounds.height * 0.5 : 0);
        if (cy < -size || cy > h + size) continue;
        const cx = hero
          ? bounds.left + bounds.width * 0.5
          : bounds.left +
            bounds.width *
              (mobile
                ? 0.5
                : shape === "flame" || shape === "heart"
                  ? 0.73
                  : 0.27);
        const phase = cy / h;
        // A loose stream gathers into a solid silhouette, then opens out again.
        const lift = hero
          ? clamp(scroll / (h * 0.68))
          : clamp((Math.abs(phase - 0.47) - 0.29) * 5);
        const scatter = lift * lift * (3 - 2 * lift);
        const turn = tilt[shape] + (phase - 0.5) * 0.55;
        const angle = Math.cos(turn),
          sine = Math.sin(turn);
        const sign = hero || phase < 0.5 ? -1 : 1;
        if (!clouds.has(shape))
          clouds.set(shape, sample(shape, mobile ? 5300 : 12600));
        const cloud = clouds.get(shape)!;
        ctx.fillStyle = shapes[shape][0][0];
        const wave = scroll * 0.003;
        const count = Math.min(3000, Math.round(w * 2.5));
        for (let i = 0; i < count; i++) {
          const t = i / count;
          const x = (t * w + scroll * 0.16) % w;
          const dist = (x - cx) / size;
          const bend = Math.sin(dist * 1.1 + wave);
          const spread = Math.sin(i * 79.45) * Math.cos(i * 34.57);
          const y =
            cy +
            size *
              (bend * (hero ? 0.32 : 0.16) +
                spread * (0.06 + 0.22 * Math.abs(bend)) +
                0.04 * Math.cos(i * 12.3));
          const r = i % 9 === 0 ? 1.7 : 1;
          const fade =
            hero && !mobile ? 0.24 + 0.76 * clamp(1.75 + dist * 1.5) : 1;
          ctx.globalAlpha =
            fade *
            (0.14 + 0.36 * (1 - Math.abs(spread))) *
            clamp(2.8 - Math.abs(dist) * 0.48);
          ctx.fillRect(x, y, r, r);
        }
        if (hero) {
          // A spray of seeds follows the upper rim of the moving breakfast plate.
          const plate = plateNode.getBoundingClientRect();
          for (let i = 0; i < count; i++) {
            const t = i / count;
            const a = -3.35 + 3.95 * t + wave * 0.26;
            const noise = Math.sin(78.21 * i) * Math.cos(27.91 * i);
            const distance =
              0.48 + 0.08 * Math.sin(a * 4 - wave) + noise * (0.035 + 0.1 * t);
            const x = plate.left + plate.width * (0.5 + distance * Math.cos(a));
            const y = plate.top + plate.height * (0.5 + distance * Math.sin(a));
            ctx.globalAlpha =
              (0.23 + 0.32 * Math.cos(a * 3) ** 2) *
              (1 - Math.abs(noise)) *
              (1 - scatter);
            const r = i % 7 === 0 ? 1.8 : 1.1;
            ctx.fillRect(x, y, r, r);
          }
        }
        for (const [color, dots] of cloud) {
          ctx.fillStyle = color;
          for (const p of dots) {
            const fall = scatter * (0.36 + p.drift);
            const x =
              p.x * angle -
              p.y * sine +
              p.z * (0.018 + 0.1 * scatter) +
              sign * fall * (0.2 + p.z * 1.35);
            const y =
              p.y * angle +
              p.x * sine +
              p.drift * p.z * 0.035 +
              fall * Math.sin(p.y * 8 + p.z * 3 + wave) * 0.48;
            ctx.globalAlpha = p.light * (1 - scatter * 0.83);
            const radius = p.size * (mobile ? 0.86 : 1.14);
            ctx.fillRect(cx + x * size, cy + y * size, radius, radius);
          }
        }
      }
    }
    function schedule() {
      if (!frame && motion.matches && !document.hidden)
        frame = requestAnimationFrame(draw);
    }
    function update() {
      window.removeEventListener("scroll", schedule);
      if (motion.matches) {
        window.addEventListener("scroll", schedule, { passive: true });
        schedule();
      } else {
        canvas.width = 0;
        width = 0;
        clouds.clear();
      }
    }
    const observer = new ResizeObserver(schedule);
    observer.observe(page);
    observer.observe(canvas);
    motion.addEventListener("change", update);
    document.addEventListener("visibilitychange", schedule);
    update();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      observer.disconnect();
      motion.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, []);
  return (
    <div className={s.particles} aria-hidden="true">
      <canvas ref={ref} />
    </div>
  );
}
