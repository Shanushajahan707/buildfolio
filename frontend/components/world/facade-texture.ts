import * as THREE from "three";

/**
 * Procedural facade texture: dark building skin with a window grid,
 * randomly lit windows (warm/cool) and a door at the bottom centre.
 * Cached per variant so districts get subtly different skylines.
 */
const cache = new Map<number, THREE.CanvasTexture>();

export function getFacadeTexture(variant: number): THREE.CanvasTexture {
  const cached = cache.get(variant);
  if (cached) return cached;

  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    const fallback = new THREE.CanvasTexture(canvas);
    cache.set(variant, fallback);
    return fallback;
  }

  // facade base — dark blue-grey, slightly lighter toward top
  const base = ctx.createLinearGradient(0, 0, 0, 256);
  base.addColorStop(0, "#1d262c");
  base.addColorStop(1, "#12181d");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 128, 256);

  // floor slab lines
  ctx.fillStyle = "rgba(255,255,255,0.045)";
  for (let y = 18; y < 250; y += 17) {
    ctx.fillRect(0, y, 128, 1);
  }

  // window grid — 8 cols x 13 rows
  const cols = 8;
  const rows = 13;
  const winW = 9;
  const winH = 10;
  const gapX = (128 - cols * winW) / (cols + 1);
  const gapY = 6;
  let seed = variant * 7919 + 13;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const litRatio = 0.3 + variant * 0.08;

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const x = gapX + c * (winW + gapX);
      const y = 8 + r * (winH + gapY);
      const lit = rand() < litRatio;
      if (lit) {
        const warm = rand() < 0.72;
        const brightness = 0.55 + rand() * 0.45;
        ctx.fillStyle = warm
          ? `rgba(255,205,140,${brightness})`
          : `rgba(150,215,255,${brightness})`;
      } else {
        ctx.fillStyle = "#0b0f13";
      }
      ctx.fillRect(x, y, winW, winH);
    }
  }

  // door — dark recess at bottom centre with a lit lintel
  ctx.fillStyle = "#080b0e";
  ctx.fillRect(52, 234, 24, 22);
  ctx.fillStyle = "rgba(255,215,150,0.5)";
  ctx.fillRect(50, 232, 28, 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  cache.set(variant, texture);
  return texture;
}
