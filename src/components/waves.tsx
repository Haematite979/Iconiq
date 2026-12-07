"use client";

import { useEffect, useRef } from "react";

export type WavesProps = {
  /** Stroke color of the lines. */
  lineColor?: string;
  /** Distance between neighbouring lines, px. */
  spacing?: number;
  /** Maximum wave displacement, px. */
  amplitude?: number;
  /** How much neighbouring lines drift out of phase. */
  twist?: number;
  /** Animation speed multiplier. */
  speed?: number;
  /** Pointer influence radius, px. */
  mouseRadius?: number;
  /** Pointer push strength. */
  mouseStrength?: number;
  /** Stroke style of the lines. */
  lineStyle?: "solid" | "dashed";
  /** Rotation of the whole line field, degrees. */
  rotation?: number;
  className?: string;
  style?: React.CSSProperties;
};

/**
 * Interactive wave-line field drawn on a <canvas>. Zero dependencies.
 *
 * A field of parallel lines flows with layered sine waves and bends away
 * from the pointer (pointermove works for mouse and touch alike). The lines
 * are laid out in a rotated grid: each line runs along `dir` (rotation
 * angle) and displaces along its normal, so the wave stays perpendicular
 * to the lines at any rotation.
 *
 * Pauses when scrolled out of view and renders a single static frame when
 * the user prefers reduced motion.
 */
export default function Waves({
  lineColor = "#000000",
  spacing = 12,
  amplitude = 28,
  twist = 1,
  speed = 1.6,
  mouseRadius = 175,
  mouseStrength = 1,
  lineStyle = "solid",
  rotation = 8,
  className,
  style,
}: WavesProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    let w = 1;
    let h = 1;
    let raf = 0;
    let inView = true;
    let running = false;
    let last = 0;
    let t = 0;
    const mouse = { x: -99999, y: -99999, tx: -99999, ty: -99999 };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = 1;
      ctx.setLineDash(lineStyle === "dashed" ? [7, 7] : []);

      const theta = (rotation * Math.PI) / 180;
      const dx = Math.cos(theta);
      const dy = Math.sin(theta);
      const nx = -dy;
      const ny = dx;
      const cx = w / 2;
      const cy = h / 2;
      // Cover the diagonal so rotated lines never leave gaps at the corners.
      const diag = Math.hypot(w, h) + 120;
      const count = Math.ceil(diag / spacing);
      const step = 6;
      const r2 = mouseRadius * mouseRadius;

      for (let i = 0; i <= count; i++) {
        const off = (i - count / 2) * spacing;
        const lineAmp = amplitude * (0.85 + 0.15 * Math.sin(i * 0.35 * twist + 1.3));
        ctx.beginPath();
        for (let s = -diag / 2; s <= diag / 2; s += step) {
          // Two layered sines: a fast main swell plus a slow drift.
          const wave =
            Math.sin(s / 300 + t * 1.15 + i * 0.18 * twist) * 0.65 +
            Math.sin(s / 560 - t * 0.7 + i * 0.12 * twist) * 0.35;
          const d = off + wave * lineAmp;
          let px = cx + dx * s + nx * d;
          let py = cy + dy * s + ny * d;

          // Bend the line away from the pointer, with quadratic falloff.
          const mx = px - mouse.x;
          const my = py - mouse.y;
          const dist2 = mx * mx + my * my;
          if (dist2 < r2) {
            const dist = Math.sqrt(dist2) || 1;
            const falloff = 1 - dist / mouseRadius;
            const force = falloff * falloff * mouseStrength * amplitude * 1.4;
            px += (mx / dist) * force;
            py += (my / dist) * force;
          }

          if (s === -diag / 2) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.restore();
    };

    const frame = (now: number) => {
      const dt = Math.min(now - last, 50) / 1000;
      last = now;
      t += dt * speed;

      // Ease the pointer towards its target so the field feels fluid.
      mouse.x += (mouse.tx - mouse.x) * 0.12;
      mouse.y += (mouse.ty - mouse.y) * 0.12;

      draw();
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (running || reduced || !inView) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const stop = () => {
      if (!running) return;
      running = false;
      cancelAnimationFrame(raf);
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reduced) {
        draw(); // single static frame, no animation loop
      } else {
        start();
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      // Only react to pointers near the field.
      if (
        x < -mouseRadius ||
        y < -mouseRadius ||
        x > rect.width + mouseRadius ||
        y > rect.height + mouseRadius
      ) {
        mouse.tx = -99999;
        mouse.ty = -99999;
        return;
      }
      mouse.tx = x;
      mouse.ty = y;
    };

    const onPointerOut = () => {
      mouse.tx = -99999;
      mouse.ty = -99999;
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    // Save cycles while the hero is scrolled out of view.
    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        if (inView) start();
        else stop();
      },
      { threshold: 0 },
    );
    io.observe(canvas);

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerOut);
    window.addEventListener("blur", onPointerOut);

    resize();

    return () => {
      stop();
      observer.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("pointerleave", onPointerOut);
      window.removeEventListener("blur", onPointerOut);
    };
  }, [lineColor, spacing, amplitude, twist, speed, mouseRadius, mouseStrength, lineStyle, rotation]);

  return <canvas ref={canvasRef} aria-hidden="true" className={className} style={style} />;
}
