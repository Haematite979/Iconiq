"use client";

import { useEffect, useRef } from "react";

/**
 * AsciiCanvas — a Canvas2D reimplementation of the "aafs bg" ASCII/dither
 * effect from 21st.dev.
 *
 * Pipeline (per frame):
 *  1. Draw the source photo (bgMode: blurred copy / solid / photo / none).
 *  2. Sample the photo on a cellSize grid (average color + luminance).
 *  3. Draw one primitive per cell for the active renderMode (25 modes),
 *     honoring coverage / density / invert / edgeEmphasis.
 *  4. Whole-canvas color adjustments: brightness, contrast, saturation,
 *     grayscale, then `tint` at `tintOpacity` via `overlayBlend`, then blur.
 *  5. Post effects in canonical order: scanLines, vignette, bloom, chromatic,
 *     filmGrain, glitch, halftone, pixelate, filmDust.
 *  6. Optional light glows. 7. Optional reveal mask back to the plain photo.
 *  8. Animation via animStyle (wave / pulse / shimmer / ripple / flicker).
 *
 * All internal drawing happens in device pixels on identity-transform
 * contexts so canvas filter() blur radii stay consistent across DPRs.
 */

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type RenderMode =
  | "characters"
  | "dither"
  | "mosaic"
  | "pixel"
  | "dots"
  | "cross"
  | "diamond"
  | "voxel"
  | "lego"
  | "mixed"
  | "lines"
  | "diagonal"
  | "braille"
  | "disco"
  | "hexdump"
  | "matrix"
  | "rings"
  | "hearts"
  | "stars"
  | "hexagons"
  | "triangles"
  | "bubbles"
  | "hatch"
  | "contour"
  | "halfblocks";

export type EffectState = { enabled: boolean; intensity: number };

export type LightPoint = {
  /** Normalized 0-1 position. */
  x: number;
  y: number;
  /** Radius as % of the canvas diagonal. */
  radius: number;
  /** 0-100. */
  intensity: number;
  color?: string;
};

export type CurvePoint = { x: number; y: number };

export type AsciiCanvasConfig = {
  renderMode: RenderMode;
  bgMode: "blur" | "solid" | "photo" | "none";
  bgBlur: number;
  bgOpacity: number;
  cellSize: number;
  /** % of cells that get drawn. */
  coverage: number;
  invert: boolean;
  styleBlend: GlobalCompositeOperation;
  charSet: "binary" | "ascii" | "blocks" | "letters" | "numbers" | "custom";
  customChars: string;
  brightness: number;
  /** 100 = neutral. */
  contrast: number;
  edgeEmphasis: number;
  density: number;
  toneCurve: CurvePoint[];
  tint: string;
  tintOpacity: number;
  overlayBlend: GlobalCompositeOperation;
  /** 100 = neutral. */
  saturation: number;
  grayscale: number;
  blurType:
    | "off"
    | "gaussian"
    | "directional"
    | "tilt"
    | "lens"
    | "progressive"
    | "zoom";
  blurAmount: number;
  blurAngle: number;
  directionalBothSides: boolean;
  tiltFocus: number;
  tiltPosition: number;
  tiltFeather: number;
  lensFocus: number;
  blurCenterX: number;
  blurCenterY: number;
  progressivePosition: number;
  progressiveReverse: boolean;
  pfx: Partial<
    Record<
      | "scanLines"
      | "vignette"
      | "bloom"
      | "chromatic"
      | "filmGrain"
      | "glitch"
      | "halftone"
      | "pixelate"
      | "filmDust",
      EffectState
    >
  >;
  animated: boolean;
  animStyle: "wave" | "pulse" | "shimmer" | "ripple" | "flicker";
  animSpeed: EffectState;
  animIntensity: EffectState;
  lights: { enabled: boolean; points: LightPoint[] };
  mask: {
    enabled: boolean;
    tool?: string;
    brushSize?: number;
    showOverlay?: boolean;
    invert: boolean;
    dataUrl: string | null;
    shapes?: unknown[];
  };
};

export type AsciiCanvasProps = {
  src: string;
  config: AsciiCanvasConfig;
  className?: string;
  style?: React.CSSProperties;
};

/* ------------------------------------------------------------------ */
/* Recipe preset — the referenced 21st.dev "aafs bg" design            */
/* ------------------------------------------------------------------ */

export const FOOTER_ASCII_BG: AsciiCanvasConfig = {
  renderMode: "dither",
  bgMode: "blur",
  bgBlur: 14,
  bgOpacity: 100,
  cellSize: 14,
  coverage: 96,
  invert: false,
  styleBlend: "source-over",
  charSet: "binary",
  customChars: "",
  brightness: 0,
  contrast: 115,
  edgeEmphasis: 40,
  density: 0,
  toneCurve: [
    { x: 0, y: 0 },
    { x: 1, y: 1 },
  ],
  tint: "#00ff66",
  tintOpacity: 60,
  overlayBlend: "overlay",
  saturation: 100,
  grayscale: 0,
  blurType: "off",
  blurAmount: 35,
  blurAngle: 0,
  directionalBothSides: false,
  tiltFocus: 35,
  tiltPosition: 50,
  tiltFeather: 15,
  lensFocus: 40,
  blurCenterX: 50,
  blurCenterY: 50,
  progressivePosition: 55,
  progressiveReverse: false,
  pfx: {
    vignette: { enabled: true, intensity: 38 },
    scanLines: { enabled: true, intensity: 28 },
    chromatic: { enabled: true, intensity: 40 },
    bloom: { enabled: true, intensity: 60 },
    filmGrain: { enabled: true, intensity: 40 },
    glitch: { enabled: true, intensity: 20 },
    pixelate: { enabled: false, intensity: 15 },
    halftone: { enabled: false, intensity: 20 },
    filmDust: { enabled: false, intensity: 20 },
  },
  animated: true,
  animStyle: "flicker",
  animSpeed: { enabled: true, intensity: 100 },
  animIntensity: { enabled: true, intensity: 60 },
  lights: { enabled: false, points: [] },
  mask: {
    enabled: false,
    tool: "freehand",
    brushSize: 30,
    showOverlay: false,
    invert: false,
    dataUrl: null,
    shapes: [],
  },
};

/* ------------------------------------------------------------------ */
/* Constants + small helpers                                           */
/* ------------------------------------------------------------------ */

const CHARSETS: Record<AsciiCanvasConfig["charSet"], string> = {
  binary: "01",
  ascii: " .`'\",:;!?~-+_*:iicooaOkbdpqmwm&8%B$#@",
  blocks: " ░▒▓█",
  letters: "ICONIQ",
  numbers: "0123456789",
  custom: "",
};

const HEX_GLYPHS = "0123456789ABCDEF";
const MATRIX_GLYPHS =
  "アィウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン0123456789";

// 8x8 ordered Bayer matrix, normalized to 0..1.
const BAYER = (() => {
  const m = [
    0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36,
    14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41,
    51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55,
    23, 61, 29, 53, 21,
  ];
  return m.map((v) => v / 64);
})();

/** Luminance ramp colors (rgb grays) for glyph/shape modes — the aafs look
 * colors each element by its cell luminance so the pattern reads over the
 * photo; the tint pass then casts everything in the design's color. */
const GRAY_COLORS = Array.from({ length: 33 }, (_, k) => {
  const v = Math.round((255 * k) / 32);
  return `rgb(${v},${v},${v})`;
});

/** Modes that REPLACE the photo with per-cell fills keep the photo's own
 * colors; outline/glyph modes color by luminance instead. */
const FILL_MODES = new Set<RenderMode>([
  "mosaic",
  "pixel",
  "voxel",
  "lego",
  "mixed",
  "triangles",
  "hexagons",
  "halfblocks",
]);

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Deterministic 2-int hash → 0..1 (stable across frames). */
function hash2(a: number, b: number): number {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) >>> 0;
  h = (h ^ (h >>> 13)) >>> 0;
  h = Math.imul(h, 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Piecewise-linear tone curve → 256-entry LUT (null when identity). */
function buildCurveLUT(points: CurvePoint[]): Float32Array | null {
  if (!points || points.length < 2) return null;
  const pts = [...points].sort((a, b) => a.x - b.x);
  const identity =
    pts.length === 2 &&
    pts[0].x === 0 &&
    pts[0].y === 0 &&
    pts[1].x === 1 &&
    pts[1].y === 1;
  if (identity) return null;
  const lut = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    const x = i / 255;
    let k = 0;
    while (k < pts.length - 2 && x > pts[k + 1].x) k++;
    const p0 = pts[k];
    const p1 = pts[Math.min(k + 1, pts.length - 1)];
    const span = p1.x - p0.x || 1;
    const f = clamp01((x - p0.x) / span);
    lut[i] = clamp01(p0.y + (p1.y - p0.y) * f);
  }
  return lut;
}

function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  W: number,
  H: number,
  filter?: string,
  overscan = 1,
) {
  const iw = (img as HTMLImageElement).naturalWidth || (img as HTMLCanvasElement).width;
  const ih = (img as HTMLImageElement).naturalHeight || (img as HTMLCanvasElement).height;
  if (!iw || !ih) return;
  const s = Math.max(W / iw, H / ih) * overscan;
  const dw = iw * s;
  const dh = ih * s;
  ctx.save();
  if (filter) ctx.filter = filter;
  ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
  ctx.restore();
}

function makeNoiseTile(size: number): HTMLCanvasElement {
  const c = makeCanvas(size, size);
  const g = c.getContext("2d");
  if (!g) return c;
  const data = g.createImageData(size, size);
  for (let i = 0; i < data.data.length; i += 4) {
    const v = 90 + Math.random() * 130;
    data.data[i] = v;
    data.data[i + 1] = v;
    data.data[i + 2] = v;
    data.data[i + 3] = 255;
  }
  g.putImageData(data, 0, 0);
  return c;
}

function makeScanTile(pitch: number): HTMLCanvasElement {
  const c = makeCanvas(2, pitch);
  const g = c.getContext("2d");
  if (g) {
    g.fillStyle = "rgba(0,0,0,0.9)";
    g.fillRect(0, 0, 2, 1);
  }
  return c;
}

function makeHalftoneTile(cell: number): HTMLCanvasElement {
  const c = makeCanvas(cell, cell);
  const g = c.getContext("2d");
  if (g) {
    g.fillStyle = "#000";
    g.beginPath();
    g.arc(cell / 2, cell / 2, cell * 0.24, 0, Math.PI * 2);
    g.fill();
  }
  return c;
}

function starPath(g: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  g.beginPath();
  for (let k = 0; k < 10; k++) {
    const rad = k % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    if (k === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.closePath();
}

function hexPath(g: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  g.beginPath();
  for (let k = 0; k < 6; k++) {
    const a = Math.PI / 6 + (k * Math.PI) / 3;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (k === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.closePath();
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export default function AsciiCanvas({ src, config, className, style }: AsciiCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvasNode = canvasRef.current;
    if (!canvasNode) return;
    const ctxNode = canvasNode.getContext("2d");
    if (!ctxNode) return;
    // Non-null aliases: TS narrowing does not cross function boundaries, and
    // the render helpers below reference these everywhere.
    const canvas: HTMLCanvasElement = canvasNode;
    const ctx: CanvasRenderingContext2D = ctxNode;

    const cfg = config;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // 1.5 cap: the effect is chunky by design (14px cells); 1.5 keeps
    // full-width mobile canvases affordable while staying crisp.
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const staticFrame = reduced || !cfg.animated;

    // Offscreen layers (device px, identity transforms).
    const photo = makeCanvas(2, 2);
    const adjusted = makeCanvas(2, 2);
    const fx = makeCanvas(2, 2);
    const layerA = makeCanvas(2, 2);
    const layerB = makeCanvas(2, 2);
    const bloom = makeCanvas(2, 2);
    const chroma = makeCanvas(2, 2);
    const photoCtx = photo.getContext("2d")!;
    const adjCtx = adjusted.getContext("2d")!;
    const fxCtx = fx.getContext("2d")!;
    const ACtx = layerA.getContext("2d")!;
    const BCtx = layerB.getContext("2d")!;
    const bloomCtx = bloom.getContext("2d")!;
    const chromaCtx = chroma.getContext("2d")!;

    // Cell grid data.
    let cols = 0;
    let rows = 0;
    let lum: Float32Array = new Float32Array(0);
    let edge: Float32Array = new Float32Array(0);
    let colors: string[] = [];
    let drops: { y: number; speed: number; len: number }[] = [];

    const curveLUT = buildCurveLUT(cfg.toneCurve);
    const charset =
      cfg.charSet === "custom" && cfg.customChars
        ? cfg.customChars
        : CHARSETS[cfg.charSet] || CHARSETS.binary;

    // Reusable tiles (patterns cached per resize — pattern objects are cheap
    // to reuse, expensive to rebuild per frame).
    const noiseTiles = [makeNoiseTile(192), makeNoiseTile(192), makeNoiseTile(192)];
    let grainPatterns: (CanvasPattern | null)[] = [];
    let scanPattern: CanvasPattern | null = null;
    let halftonePattern: CanvasPattern | null = null;
    let scanPitch = 0;
    let halftoneCell = 0;

    // Luminance buckets for batched arc modes (dither / dots): one fill per
    // gray level instead of one per cell.
    const BUCKETS: number[][] = Array.from({ length: 33 }, () => []);

    // Mask image (optional reveal back to the plain photo).
    let maskImg: HTMLImageElement | null = null;
    if (cfg.mask.enabled && cfg.mask.dataUrl) {
      const m = new Image();
      m.onload = () => {
        maskImg = m;
      };
      m.src = cfg.mask.dataUrl;
    }

    // Source photo.
    const img = new Image();
    img.crossOrigin = "anonymous";
    let ready = false;
    img.onload = () => {
      ready = true;
      rebuild();
    };
    img.src = src;

    let W = 1;
    let H = 1;
    let raf = 0;
    let running = false;
    let inView = true;
    let last = 0;
    let t = 0;
    let frame = 0;
    let disposed = false;

    /* ---------------- grid sampling ---------------- */

    function sampleGrid() {
      const cs = Math.max(4, cfg.cellSize * dpr);
      cols = Math.max(1, Math.ceil(W / cs));
      rows = Math.max(1, Math.ceil(H / cs));
      const n = cols * rows;

      const sample = makeCanvas(cols, rows);
      const sctx = sample.getContext("2d")!;
      sctx.imageSmoothingEnabled = true;
      sctx.imageSmoothingQuality = "high";
      sctx.drawImage(adjusted, 0, 0, cols, rows);
      const data = sctx.getImageData(0, 0, cols, rows).data;

      lum = new Float32Array(n);
      edge = new Float32Array(n);
      colors = new Array<string>(n);
      for (let i = 0; i < n; i++) {
        const r = data[i * 4];
        const g = data[i * 4 + 1];
        const b = data[i * 4 + 2];
        lum[i] = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
        colors[i] = `rgb(${r},${g},${b})`;
      }
      // Sobel-lite edge magnitude from the luminance grid.
      for (let cy = 0; cy < rows; cy++) {
        for (let cx = 0; cx < cols; cx++) {
          const i = cy * cols + cx;
          const l = lum[i];
          const lr = lum[cy * cols + Math.min(cx + 1, cols - 1)];
          const ld = lum[Math.min(cy + 1, rows - 1) * cols + cx];
          const gx = l - lr;
          const gy = l - ld;
          edge[i] = Math.min(1, Math.sqrt(gx * gx + gy * gy) * 3.4);
        }
      }
      // Matrix mode: one rain drop per column.
      drops = Array.from({ length: cols }, () => ({
        y: Math.random() * rows * 1.5,
        speed: 3.5 + Math.random() * 7,
        len: 8 + Math.random() * 14,
      }));
    }

    function rebuild() {
      if (!ready || disposed) return;
      const rect = canvas.getBoundingClientRect();
      W = Math.max(1, Math.round(rect.width * dpr));
      H = Math.max(1, Math.round(rect.height * dpr));
      canvas.width = W;
      canvas.height = H;

      photo.width = W;
      photo.height = H;
      adjusted.width = W;
      adjusted.height = H;
      fx.width = W;
      fx.height = H;
      layerA.width = W;
      layerA.height = H;
      layerB.width = W;
      layerB.height = H;
      // Bloom renders at half resolution — a soft glow loses nothing.
      bloom.width = Math.max(1, Math.round(W / 2));
      bloom.height = Math.max(1, Math.round(H / 2));
      chroma.width = bloom.width;
      chroma.height = bloom.height;

      drawCover(photoCtx, img, W, H);

      // Pre-apply the whole-canvas color adjustments to the photo ONCE per
      // resize. The per-frame pipeline reuses this adjusted copy (cell colors
      // are sampled from it and the background draws it directly), which is
      // pixel-identical to a whole-canvas filter pass every frame at a
      // fraction of the cost.
      const adjFilters: string[] = [];
      if (cfg.brightness !== 0) adjFilters.push(`brightness(${1 + cfg.brightness / 100})`);
      if (cfg.contrast !== 100) adjFilters.push(`contrast(${cfg.contrast / 100})`);
      if (cfg.saturation !== 100) adjFilters.push(`saturate(${cfg.saturation / 100})`);
      if (cfg.grayscale !== 0) adjFilters.push(`grayscale(${cfg.grayscale / 100})`);
      adjCtx.save();
      adjCtx.clearRect(0, 0, W, H);
      if (adjFilters.length) adjCtx.filter = adjFilters.join(" ");
      adjCtx.drawImage(photo, 0, 0);
      adjCtx.filter = "none";
      adjCtx.restore();

      const pitch = Math.max(3, Math.round(3 * dpr));
      if (pitch !== scanPitch) {
        scanPitch = pitch;
        scanPattern = ctx.createPattern(makeScanTile(pitch), "repeat");
      }
      const hcell = Math.max(6, Math.round(8 * dpr));
      if (hcell !== halftoneCell) {
        halftoneCell = hcell;
        halftonePattern = ctx.createPattern(makeHalftoneTile(hcell), "repeat");
      }
      grainPatterns = noiseTiles.map((tile) => ctx.createPattern(tile, "repeat"));

      sampleGrid();
      render(0);
    }

    /* ---------------- animation modulation ---------------- */

    const speedFactor = cfg.animSpeed.enabled ? Math.max(0.05, cfg.animSpeed.intensity / 100) : 1;
    const amp = cfg.animIntensity.enabled ? cfg.animIntensity.intensity / 100 : 0;

    function applyAnim(L: number, cx: number, cy: number, i: number, tt: number): number {
      switch (cfg.animStyle) {
        case "wave":
          return clamp01(L + amp * 0.32 * Math.sin(cx * 0.5 + cy * 0.33 + tt * 5.2));
        case "pulse":
          return clamp01(L * (1 + amp * 0.4 * Math.sin(tt * 3.6)) + amp * 0.1 * Math.sin(tt * 3.6));
        case "shimmer": {
          const n = hash2(i, Math.floor(tt * 7) + 41);
          return n > 0.72 ? clamp01(L + amp * 0.55 * ((n - 0.72) / 0.28)) : L;
        }
        case "ripple": {
          const dx = cx - cols / 2;
          const dy = cy - rows / 2;
          return clamp01(L + amp * 0.35 * Math.sin(Math.sqrt(dx * dx + dy * dy) * 0.55 - tt * 6));
        }
        case "flicker": {
          const n = hash2(i, Math.floor(tt * 11) + 7);
          if (n < amp * 0.3) return L * 0.12;
          if (n > 1 - amp * 0.12) return clamp01(L + 0.4);
          return L * (1 - amp * 0.22 * hash2(i, Math.floor(tt * 11) + 91));
        }
      }
    }

    /* ---------------- per-cell primitives ---------------- */

    function drawCell(
      cx: number,
      cy: number,
      i: number,
      L: number,
      tt: number,
    ) {
      const s = Math.max(4, cfg.cellSize * dpr);
      const px = cx * s;
      const py = cy * s;
      const mx = px + s / 2;
      const my = py + s / 2;
      const gray = GRAY_COLORS[Math.min(32, Math.max(0, Math.round(L * 32)))];
      const color = FILL_MODES.has(cfg.renderMode) ? colors[i] : gray;
      const g = fxCtx;

      switch (cfg.renderMode) {
        case "characters": {
          const idx = Math.min(charset.length - 1, Math.floor(L * charset.length));
          const fs = Math.max(6, s * (0.42 + 0.72 * L));
          const q = Math.round(fs / 2) * 2;
          if (q !== lastFont) {
            lastFont = q;
            g.font = `${q}px monospace`;
          }
          g.globalAlpha = 0.3 + 0.7 * L;
          g.fillStyle = color;
          g.fillText(charset[idx], mx, my);
          g.globalAlpha = 1;
          break;
        }
        case "dither": {
          const r = s * 0.52 * L;
          if (r < 0.5) break;
          g.fillStyle = color;
          g.beginPath();
          g.arc(mx, my, r, 0, Math.PI * 2);
          g.fill();
          break;
        }
        case "mosaic": {
          const inset = s > 8 ? 1 : 0;
          g.fillStyle = color;
          g.fillRect(px + inset, py + inset, s - inset * 2, s - inset * 2);
          break;
        }
        case "pixel": {
          g.fillStyle = color;
          g.fillRect(px, py, s, s);
          break;
        }
        case "dots": {
          const r = s * 0.55 * L;
          if (r < 0.5) break;
          g.fillStyle = color;
          g.beginPath();
          g.arc(mx, my, r, 0, Math.PI * 2);
          g.fill();
          break;
        }
        case "cross": {
          const arm = s * 0.5 * Math.max(0.12, L);
          if (arm < 1) break;
          g.strokeStyle = color;
          g.lineWidth = Math.max(1, s * 0.12);
          g.beginPath();
          g.moveTo(mx - arm, my);
          g.lineTo(mx + arm, my);
          g.moveTo(mx, my - arm);
          g.lineTo(mx, my + arm);
          g.stroke();
          break;
        }
        case "diamond": {
          const r = s * 0.58 * L;
          if (r < 0.8) break;
          g.fillStyle = color;
          g.beginPath();
          g.moveTo(mx, my - r);
          g.lineTo(mx + r, my);
          g.lineTo(mx, my + r);
          g.lineTo(mx - r, my);
          g.closePath();
          g.fill();
          break;
        }
        case "voxel": {
          g.fillStyle = color;
          g.fillRect(px, py, s, s);
          g.fillStyle = `rgba(255,255,255,${0.1 + 0.25 * L})`;
          g.fillRect(px, py, s, s * 0.26);
          g.fillStyle = "rgba(0,0,0,0.32)";
          g.fillRect(px, py + s * 0.74, s, s * 0.26);
          break;
        }
        case "lego": {
          g.fillStyle = color;
          g.fillRect(px, py, s, s);
          g.fillStyle = "rgba(0,0,0,0.28)";
          g.fillRect(px, py, s, s);
          g.fillStyle = `rgba(255,255,255,${0.15 + 0.2 * L})`;
          g.beginPath();
          g.arc(mx, my, s * 0.26, 0, Math.PI * 2);
          g.fill();
          break;
        }
        case "mixed": {
          const kind = Math.floor(hash2(i, 3) * 4);
          g.fillStyle = color;
          if (kind === 0) {
            const r = s * 0.5 * L;
            if (r > 0.5) {
              g.beginPath();
              g.arc(mx, my, r, 0, Math.PI * 2);
              g.fill();
            }
          } else if (kind === 1) {
            const e = s * L;
            g.fillRect(px + (s - e) / 2, py + (s - e) / 2, e, e);
          } else if (kind === 2) {
            const r = s * 0.55 * L;
            if (r > 0.8) {
              g.beginPath();
              g.moveTo(mx, my - r);
              g.lineTo(mx + r, my + r * 0.8);
              g.lineTo(mx - r, my + r * 0.8);
              g.closePath();
              g.fill();
            }
          } else {
            const th = Math.max(1, s * L);
            g.fillRect(px, my - th / 2, s, th);
          }
          break;
        }
        case "lines": {
          const th = Math.max(1, s * L);
          g.fillStyle = color;
          g.fillRect(px, my - th / 2, s, th);
          break;
        }
        case "diagonal": {
          g.strokeStyle = color;
          g.lineWidth = Math.max(1, s * 0.14 * (0.35 + L));
          g.beginPath();
          if ((cx + cy) % 2 === 0) {
            g.moveTo(px, py + s);
            g.lineTo(px + s, py);
          } else {
            g.moveTo(px, py);
            g.lineTo(px + s, py + s);
          }
          g.stroke();
          break;
        }
        case "braille": {
          g.fillStyle = color;
          const r = Math.max(0.7, s * 0.1);
          for (let k = 0; k < 8; k++) {
            const subX = px + s * (k % 2 === 0 ? 0.32 : 0.68);
            const subY = py + s * (0.14 + 0.24 * Math.floor(k / 2));
            const thr = ((k + 0.5) / 8) * (0.85 + 0.3 * hash2(i, 60 + k));
            if (L > thr) {
              g.beginPath();
              g.arc(subX, subY, r, 0, Math.PI * 2);
              g.fill();
            }
          }
          break;
        }
        case "disco": {
          const hue = Math.floor(hash2(i, Math.floor(tt * 3) + 9) * 360);
          const r = s * 0.5 * L;
          if (r < 0.5) break;
          g.fillStyle = `hsl(${hue}, 90%, 60%)`;
          g.beginPath();
          g.arc(mx, my, r, 0, Math.PI * 2);
          g.fill();
          break;
        }
        case "hexdump": {
          const ch = HEX_GLYPHS[Math.floor(hash2(i, Math.floor(tt * 1.5) + 5) * 16)];
          const fs = Math.max(6, s * 0.58);
          const q = Math.round(fs / 2) * 2;
          if (q !== lastFont) {
            lastFont = q;
            g.font = `${q}px monospace`;
          }
          g.globalAlpha = 0.25 + 0.75 * L;
          g.fillStyle = color;
          g.fillText(ch, mx, my);
          g.globalAlpha = 1;
          break;
        }
        case "rings": {
          const n = 1 + Math.round(L * 3);
          g.strokeStyle = color;
          g.lineWidth = Math.max(1, s * 0.09);
          for (let k = 0; k < n; k++) {
            const r = s * (0.14 + 0.13 * k) * (0.6 + 0.6 * L);
            g.beginPath();
            g.arc(mx, my, r, 0, Math.PI * 2);
            g.stroke();
          }
          break;
        }
        case "hearts": {
          const r = s * 0.62 * L;
          if (r < 1) break;
          g.fillStyle = color;
          g.beginPath();
          g.moveTo(mx, my + r * 0.9);
          g.bezierCurveTo(mx - r * 1.35, my - r * 0.1, mx - r * 0.72, my - r * 1.15, mx, my - r * 0.38);
          g.bezierCurveTo(mx + r * 0.72, my - r * 1.15, mx + r * 1.35, my - r * 0.1, mx, my + r * 0.9);
          g.closePath();
          g.fill();
          break;
        }
        case "stars": {
          const r = s * 0.58 * L;
          if (r < 1) break;
          g.fillStyle = color;
          starPath(g, mx, my, r);
          g.fill();
          break;
        }
        case "hexagons": {
          const ox = cy % 2 === 1 ? s * 0.5 : 0;
          const r = s * (0.26 + 0.3 * L);
          g.beginPath();
          hexPath(g, mx + ox, my, r);
          if (L > 0.55) {
            g.fillStyle = color;
            g.fill();
          } else {
            g.strokeStyle = color;
            g.lineWidth = Math.max(1, s * 0.07);
            g.stroke();
          }
          break;
        }
        case "triangles": {
          const j1 = (hash2(i, 1) - 0.5) * s * 0.35;
          const j2 = (hash2(i, 2) - 0.5) * s * 0.35;
          const j3 = (hash2(i, 3) - 0.5) * s * 0.35;
          g.fillStyle = color;
          g.beginPath();
          if ((cx + cy) % 2 === 0) {
            g.moveTo(px, py + s + j1);
            g.lineTo(px + s, py + s + j2);
            g.lineTo(mx + j3, py);
          } else {
            g.moveTo(px, py + j1);
            g.lineTo(px + s, py + j2);
            g.lineTo(mx + j3, py + s);
          }
          g.closePath();
          g.fill();
          break;
        }
        case "bubbles": {
          const r = s * 0.52 * L;
          if (r < 0.8) break;
          g.strokeStyle = color;
          g.lineWidth = Math.max(1, s * 0.06);
          g.beginPath();
          g.arc(mx, my, r, 0, Math.PI * 2);
          g.stroke();
          g.fillStyle = "rgba(255,255,255,0.35)";
          g.beginPath();
          g.arc(mx - r * 0.35, my - r * 0.35, r * 0.22, 0, Math.PI * 2);
          g.fill();
          break;
        }
        case "hatch": {
          const strokes = 1 + Math.round(L * 3);
          g.strokeStyle = color;
          g.lineWidth = Math.max(1, s * 0.06);
          for (let k = 0; k < strokes; k++) {
            const o = s * 0.1 + s * 0.22 * k;
            g.beginPath();
            g.moveTo(px + o, py + s);
            g.lineTo(px + s, py + o);
            g.stroke();
            g.beginPath();
            g.moveTo(px + o, py);
            g.lineTo(px + s, py + s - o);
            g.stroke();
          }
          break;
        }
        case "contour": {
          const levels = 4;
          const band = Math.min(levels - 1, Math.floor(L * levels));
          g.strokeStyle = color;
          g.lineWidth = Math.max(1, s * 0.07);
          for (let k = 0; k <= band; k++) {
            const r = s * (0.14 + 0.12 * k);
            const wob = (hash2(i, k) - 0.5) * s * 0.1;
            g.beginPath();
            g.ellipse(mx + wob, my, r * 1.25, r, hash2(i, k + 20) * Math.PI, 0, Math.PI * 2);
            g.stroke();
          }
          break;
        }
        case "halfblocks": {
          const lL = Math.min(1, L * 2);
          const rL = Math.max(0, Math.min(1, L * 2 - 1));
          g.fillStyle = color;
          g.globalAlpha = 0.12 + 0.88 * lL;
          g.fillRect(px, py, s / 2, s);
          g.globalAlpha = 0.12 + 0.88 * rL;
          g.fillRect(px + s / 2, py, s / 2, s);
          g.globalAlpha = 1;
          break;
        }
      }
    }

    let lastFont = -1;

    /* ---------------- matrix code rain ---------------- */

    function drawMatrix(dt: number) {
      const s = Math.max(4, cfg.cellSize * dpr);
      const g = fxCtx;
      const fs = Math.max(8, s * 0.82);
      g.font = `${Math.round(fs)}px monospace`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      const advance = dt * (staticFrame ? 0 : 1);
      for (let c = 0; c < cols; c++) {
        const d = drops[c];
        if (!staticFrame) {
          d.y += d.speed * advance;
          if (d.y - d.len > rows) {
            d.y = -Math.random() * rows * 0.3;
            d.speed = 3.5 + Math.random() * 7;
            d.len = 8 + Math.random() * 14;
          }
        }
        const head = Math.floor(d.y);
        for (let k = 0; k < Math.round(d.len); k++) {
          const row = head - k;
          if (row < 0 || row >= rows) continue;
          const glyphIdx = Math.floor(hash2(c * 73 + row * 131, Math.floor(t * 2.5) + k) * MATRIX_GLYPHS.length);
          const ch = MATRIX_GLYPHS[glyphIdx];
          const alpha = k === 0 ? 1 : (1 - k / d.len) * 0.75;
          g.fillStyle = k === 0 ? "#eafff0" : cfg.tint;
          g.globalAlpha = alpha;
          g.fillText(ch, c * s + s / 2, row * s + s / 2);
        }
      }
      g.globalAlpha = 1;
    }

    /* ---------------- post effects ---------------- */

    function copyThroughFilter(filter: string) {
      ACtx.save();
      ACtx.clearRect(0, 0, W, H);
      ACtx.filter = filter;
      ACtx.drawImage(canvas, 0, 0);
      ACtx.filter = "none";
      ACtx.restore();
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(layerA, 0, 0);
    }

    function applyFocusBlur(kind: "tilt" | "lens" | "progressive" | "zoom") {
      const amount = Math.max(0, cfg.blurAmount) * dpr;
      if (amount <= 0.5) return;
      // Sharp snapshot FIRST (the visible canvas gets cleared below).
      BCtx.save();
      BCtx.clearRect(0, 0, W, H);
      BCtx.drawImage(canvas, 0, 0);
      BCtx.restore();
      // Blurred copy.
      ACtx.save();
      ACtx.clearRect(0, 0, W, H);
      ACtx.filter = `blur(${amount}px)`;
      ACtx.drawImage(canvas, 0, 0);
      ACtx.filter = "none";
      ACtx.restore();
      // Mask the blurred copy in place: opaque where blurred, transparent
      // where sharp (destination-in keeps only the gradient's alpha).
      ACtx.save();
      ACtx.globalCompositeOperation = "destination-in";
      let grad: CanvasGradient;
      if (kind === "tilt") {
        grad = BCtx.createLinearGradient(0, 0, 0, H);
        const p = cfg.tiltPosition / 100;
        const fe = Math.max(0.02, cfg.tiltFeather / 100);
        grad.addColorStop(0, "rgba(255,255,255,1)");
        grad.addColorStop(Math.max(0, p - fe), "rgba(255,255,255,1)");
        grad.addColorStop(p, "rgba(255,255,255,0)");
        grad.addColorStop(Math.min(1, p + fe), "rgba(255,255,255,1)");
        grad.addColorStop(1, "rgba(255,255,255,1)");
      } else if (kind === "progressive") {
        grad = BCtx.createLinearGradient(0, 0, W, 0);
        const p = cfg.progressivePosition / 100;
        const a = cfg.progressiveReverse ? 1 - p : p;
        grad.addColorStop(0, `rgba(255,255,255,${cfg.progressiveReverse ? 1 : 0})`);
        grad.addColorStop(a, `rgba(255,255,255,${cfg.progressiveReverse ? 1 : 0})`);
        grad.addColorStop(Math.min(1, a + 0.25), `rgba(255,255,255,${cfg.progressiveReverse ? 0 : 1})`);
        grad.addColorStop(1, `rgba(255,255,255,${cfg.progressiveReverse ? 0 : 1})`);
      } else {
        // lens / zoom: sharp disc around the focus center.
        grad = BCtx.createRadialGradient(
          (cfg.blurCenterX / 100) * W,
          (cfg.blurCenterY / 100) * H,
          (cfg.lensFocus / 100) * Math.max(W, H) * 0.5,
          (cfg.blurCenterX / 100) * W,
          (cfg.blurCenterY / 100) * H,
          (cfg.lensFocus / 100) * Math.max(W, H) * 0.75 + 1,
        );
        grad.addColorStop(0, "rgba(255,255,255,0)");
        grad.addColorStop(1, "rgba(255,255,255,1)");
      }
      ACtx.fillStyle = grad;
      ACtx.fillRect(0, 0, W, H);
      ACtx.restore();
      // Sharp base, then masked blur on top.
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(layerB, 0, 0);
      ctx.drawImage(layerA, 0, 0);
    }

    function postFX() {
      const p = cfg.pfx;

      if (p.scanLines?.enabled && scanPattern) {
        ctx.save();
        ctx.globalAlpha = (p.scanLines.intensity / 100) * 0.6;
        ctx.fillStyle = scanPattern;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }

      if (p.vignette?.enabled) {
        const g = ctx.createRadialGradient(
          W / 2,
          H / 2,
          Math.min(W, H) * 0.32,
          W / 2,
          H / 2,
          Math.hypot(W, H) * 0.55,
        );
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(1, `rgba(0,0,0,${(p.vignette.intensity / 100) * 0.9})`);
        ctx.save();
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }

      if (p.bloom?.enabled) {
        const bw = bloom.width;
        const bh = bloom.height;
        bloomCtx.save();
        bloomCtx.clearRect(0, 0, bw, bh);
        bloomCtx.filter = `blur(${2.5 * dpr}px) brightness(1.3) saturate(1.15)`;
        bloomCtx.drawImage(canvas, 0, 0, bw, bh);
        bloomCtx.filter = "none";
        bloomCtx.restore();
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = (p.bloom.intensity / 100) * 0.55;
        ctx.drawImage(bloom, 0, 0, W, H);
        ctx.restore();
      }

      if (p.chromatic?.enabled) {
        const dx = (0.5 + (p.chromatic.intensity / 100) * 2.5) * dpr;
        const fringe = (p.chromatic.intensity / 100) * 0.5;
        // Cheap RGB split: add a red-only copy shifted one way and a
        // blue-only copy shifted the other. Edges pick up colored fringes;
        // the green channel stays in the base image. The channel isolation
        // runs at half resolution — fringes are soft by nature.
        const bw = chroma.width;
        const bh = chroma.height;
        const chans = [
          ["#ff0000", -dx],
          ["#0000ff", dx],
        ] as const;
        for (const [col, off] of chans) {
          chromaCtx.save();
          chromaCtx.clearRect(0, 0, bw, bh);
          chromaCtx.drawImage(canvas, 0, 0, bw, bh);
          chromaCtx.globalCompositeOperation = "multiply";
          chromaCtx.fillStyle = col;
          chromaCtx.fillRect(0, 0, bw, bh);
          chromaCtx.restore();
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          ctx.globalAlpha = fringe;
          ctx.drawImage(chroma, off, 0, W, H);
          ctx.restore();
        }
      }

      if (p.filmGrain?.enabled) {
        const pat = grainPatterns[frame % grainPatterns.length];
        if (pat) {
          ctx.save();
          ctx.globalCompositeOperation = "overlay";
          ctx.globalAlpha = (p.filmGrain.intensity / 100) * 0.45;
          ctx.fillStyle = pat;
          ctx.fillRect(0, 0, W, H);
          ctx.restore();
        }
      }

      if (p.glitch?.enabled && !staticFrame) {
        const inten = p.glitch.intensity / 100;
        if (Math.random() < inten * 0.65) {
          const bands = 1 + Math.floor(Math.random() * 3);
          for (let k = 0; k < bands; k++) {
            const bh = (4 + Math.random() * 26) * dpr;
            const by = Math.random() * Math.max(1, H - bh);
            const dxg =
              (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * (6 + inten * 18)) * dpr;
            ctx.drawImage(canvas, 0, by, W, bh, dxg, by, W, bh);
          }
        }
      }

      if (p.halftone?.enabled && halftonePattern) {
        ctx.save();
        ctx.globalCompositeOperation = "multiply";
        ctx.globalAlpha = (p.halftone.intensity / 100) * 0.55;
        ctx.fillStyle = halftonePattern;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }

      if (p.pixelate?.enabled) {
        const n = Math.max(2, Math.round(2 + (p.pixelate.intensity / 100) * 10)) * dpr;
        const sw = Math.max(1, Math.round(W / n));
        const sh = Math.max(1, Math.round(H / n));
        const snap = makeCanvas(sw, sh);
        const sctx = snap.getContext("2d")!;
        sctx.imageSmoothingEnabled = true;
        sctx.drawImage(canvas, 0, 0, sw, sh);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(snap, 0, 0, W, H);
        ctx.imageSmoothingEnabled = true;
        ctx.restore();
      }

      if (p.filmDust?.enabled && !staticFrame) {
        const n = Math.round(p.filmDust.intensity * 0.4);
        for (let k = 0; k < n; k++) {
          const x = Math.random() * W;
          const y = Math.random() * H;
          const sz = (1 + Math.random() * 2) * dpr;
          ctx.fillStyle =
            Math.random() < 0.7 ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.5)";
          ctx.fillRect(x, y, sz, sz);
        }
      }
    }

    /* ---------------- master render ---------------- */

    function render(dt: number) {
      if (!ready) return;
      frame++;

      // 1. Background layer.
      ctx.clearRect(0, 0, W, H);
      if (cfg.bgMode === "solid") {
        ctx.fillStyle = "#000";
        ctx.fillRect(0, 0, W, H);
      } else if (cfg.bgMode === "photo" || cfg.bgMode === "blur") {
        const blurPx = cfg.bgMode === "blur" ? Math.max(0, cfg.bgBlur) * dpr : 0;
        ctx.save();
        ctx.globalAlpha = clamp01(cfg.bgOpacity / 100);
        drawCover(
          ctx,
          adjusted,
          W,
          H,
          blurPx > 0.5 ? `blur(${blurPx}px)` : undefined,
          blurPx > 0.5 ? 1.12 : 1,
        );
        ctx.restore();
      }

      // 2-3. Cell primitives (or matrix rain) on the fx layer.
      fxCtx.clearRect(0, 0, W, H);
      fxCtx.textAlign = "center";
      fxCtx.textBaseline = "middle";
      lastFont = -1;

      if (cfg.renderMode === "matrix") {
        drawMatrix(dt);
      } else {
        const s = Math.max(4, cfg.cellSize * dpr);
        const reps =
          cfg.density > 0 ? Math.min(4, 1 + Math.round(cfg.density / 25)) : 1;
        const cov = clamp01(cfg.coverage / 100);
        // Arc modes batch cells into luminance buckets — one fill per gray
        // level instead of thousands of individual fills.
        const arcBatch =
          reps === 1 && (cfg.renderMode === "dither" || cfg.renderMode === "dots");
        const rf = cfg.renderMode === "dither" ? 0.52 : 0.55;
        if (arcBatch) {
          for (let b = 0; b < BUCKETS.length; b++) BUCKETS[b].length = 0;
        }
        for (let cy = 0; cy < rows; cy++) {
          for (let cx = 0; cx < cols; cx++) {
            const i = cy * cols + cx;
            if (hash2(i, 1013) > cov) continue;
            let L = lum[i];
            if (curveLUT) L = curveLUT[(L * 255) | 0];
            if (cfg.invert) L = 1 - L;
            if (cfg.edgeEmphasis > 0) {
              L = clamp01(L + (L - 0.5) * edge[i] * (cfg.edgeEmphasis / 100) * 1.6);
            }
            if (!staticFrame && amp > 0) L = applyAnim(L, cx, cy, i, t);
            if (cfg.renderMode === "dither") {
              L = clamp01(L + (BAYER[(cy & 7) * 8 + (cx & 7)] - 0.5) * 0.4);
            }
            if (arcBatch) {
              const b = Math.min(32, Math.max(0, Math.round(L * 32)));
              if (s * rf * (b / 32) >= 0.5) BUCKETS[b].push(i);
            } else if (reps === 1) {
              drawCell(cx, cy, i, L, t);
            } else {
              for (let r = 0; r < reps; r++) {
                const jx = (hash2(i, 500 + r * 17) - 0.5) * s * 0.5;
                const jy = (hash2(i, 700 + r * 17) - 0.5) * s * 0.5;
                fxCtx.save();
                fxCtx.translate(jx, jy);
                drawCell(cx, cy, i, clamp01(L + r * 0.1), t);
                fxCtx.restore();
              }
            }
          }
        }
        if (arcBatch) {
          for (let b = 0; b < BUCKETS.length; b++) {
            const list = BUCKETS[b];
            if (!list.length) continue;
            const r = s * rf * (b / 32);
            fxCtx.fillStyle = GRAY_COLORS[b];
            fxCtx.beginPath();
            for (let k = 0; k < list.length; k++) {
              const idx = list[k];
              const cx = idx % cols;
              const cy = (idx - cx) / cols;
              const mx = cx * s + s / 2;
              const my = cy * s + s / 2;
              fxCtx.moveTo(mx + r, my);
              fxCtx.arc(mx, my, r, 0, Math.PI * 2);
            }
            fxCtx.fill();
          }
        }
      }

      // Compose the effect layer over the background.
      ctx.save();
      ctx.globalCompositeOperation = cfg.styleBlend;
      ctx.drawImage(fx, 0, 0);
      ctx.restore();

      // 4. Tint pass. Color adjustments were already baked into the photo
      // and cell colors at sample time (see rebuild).

      if (cfg.tintOpacity > 0) {
        ctx.save();
        ctx.globalCompositeOperation = cfg.overlayBlend;
        ctx.globalAlpha = clamp01(cfg.tintOpacity / 100);
        ctx.fillStyle = cfg.tint;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }

      if (cfg.blurType === "gaussian") {
        const amt = cfg.blurAmount * dpr;
        if (amt > 0.5) copyThroughFilter(`blur(${amt}px)`);
      } else if (cfg.blurType === "directional") {
        const amt = cfg.blurAmount * dpr;
        if (amt > 0.5) {
          const a = (cfg.blurAngle * Math.PI) / 180;
          const steps = 7;
          BCtx.save();
          BCtx.clearRect(0, 0, W, H);
          BCtx.drawImage(canvas, 0, 0);
          BCtx.restore();
          ctx.save();
          ctx.clearRect(0, 0, W, H);
          ctx.filter = `blur(${0.5 * dpr}px)`;
          for (let k = 0; k < steps; k++) {
            const f = cfg.directionalBothSides
              ? (k / (steps - 1)) * 2 - 1
              : k / (steps - 1);
            ctx.globalAlpha = 1 / steps;
            ctx.drawImage(layerB, Math.cos(a) * f * amt, Math.sin(a) * f * amt);
          }
          ctx.filter = "none";
          ctx.globalAlpha = 1;
          ctx.restore();
        }
      } else if (cfg.blurType === "tilt") {
        applyFocusBlur("tilt");
      } else if (cfg.blurType === "lens") {
        applyFocusBlur("lens");
      } else if (cfg.blurType === "progressive") {
        applyFocusBlur("progressive");
      } else if (cfg.blurType === "zoom") {
        applyFocusBlur("zoom");
      }

      // 5. Post effects.
      postFX();

      // 6. Lights.
      if (cfg.lights.enabled) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (const pt of cfg.lights.points) {
          const r = (pt.radius / 100) * Math.hypot(W, H);
          const g = ctx.createRadialGradient(pt.x * W, pt.y * H, 0, pt.x * W, pt.y * H, Math.max(1, r));
          const col = pt.color ?? cfg.tint;
          g.addColorStop(0, col);
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.globalAlpha = clamp01(pt.intensity / 100);
          ctx.fillStyle = g;
          ctx.fillRect(pt.x * W - r, pt.y * H - r, r * 2, r * 2);
        }
        ctx.restore();
      }

      // 7. Reveal mask back to the plain photo.
      if (cfg.mask.enabled && maskImg) {
        ACtx.save();
        ACtx.clearRect(0, 0, W, H);
        drawCover(ACtx, img, W, H);
        // Build the alpha mask in layerB.
        BCtx.save();
        BCtx.clearRect(0, 0, W, H);
        if (cfg.mask.invert) {
          BCtx.fillStyle = "#fff";
          BCtx.fillRect(0, 0, W, H);
          BCtx.globalCompositeOperation = "destination-out";
          drawCover(BCtx, maskImg, W, H);
        } else {
          drawCover(BCtx, maskImg, W, H);
        }
        BCtx.restore();
        ACtx.globalCompositeOperation = "destination-in";
        ACtx.drawImage(layerB, 0, 0);
        ACtx.globalCompositeOperation = "source-over";
        ACtx.restore();
        ctx.drawImage(layerA, 0, 0);
      }
    }

    /* ---------------- loop + lifecycle ---------------- */

    function frameLoop(now: number) {
      const dt = Math.min(now - last, 50) / 1000;
      last = now;
      t += dt * speedFactor;
      render(dt);
      raf = requestAnimationFrame(frameLoop);
    }

    const start = () => {
      if (running || staticFrame || !inView) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frameLoop);
    };

    const stop = () => {
      if (!running) return;
      running = false;
      cancelAnimationFrame(raf);
    };

    const resize = () => {
      rebuild();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        if (inView) start();
        else stop();
      },
      { threshold: 0 },
    );
    io.observe(canvas);

    rebuild();

    return () => {
      disposed = true;
      stop();
      observer.disconnect();
      io.disconnect();
    };
  }, [src, config]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
      style={style}
    />
  );
}
