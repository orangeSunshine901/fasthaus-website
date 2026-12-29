"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import styles from "./SeasonalSnow.module.css";

type Flake = {
  x: number;
  y: number;
  radius: number;
  speed: number;
  phase: number;
  opacity: number;
  near: boolean;
};

const quietRoutes = /^\/(admin|checkout|order|cart)(\/|$)/;
const random = (min: number, max: number) => min + Math.random() * (max - min);

export default function SeasonalSnow() {
  const pathname = usePathname();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const enabled = !quietRoutes.test(pathname);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!enabled || !canvas || !context) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0;
    let height = 0;
    let ratio = 1;
    let flakes: Flake[] = [];
    let frame = 0;
    let lastTime = 0;
    let elapsed = 0;
    let ledge: Element | null = null;
    let nextLedgeScan = 0;
    const pointer = { x: -1000, y: -1000 };

    // Pre-render soft particles once; avoid canvas blur/filter work in each frame.
    const makeSprite = (shadow: boolean) => {
      const sprite = document.createElement("canvas");
      sprite.width = sprite.height = 48;
      const ctx = sprite.getContext("2d");
      if (ctx) {
        const gradient = ctx.createRadialGradient(24, 24, 0, 24, 24, 24);
        const color = shadow ? "62, 70, 78" : "255, 255, 255";
        gradient.addColorStop(0, `rgba(${color}, ${shadow ? 0.22 : 0.95})`);
        gradient.addColorStop(shadow ? 0.25 : 0.45, `rgba(${color}, ${shadow ? 0.1 : 0.7})`);
        gradient.addColorStop(1, `rgba(${color}, 0)`);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 48, 48);
      }
      return sprite;
    };
    const snowSprite = makeSprite(false);
    const shadowSprite = makeSprite(true);

    const resetFlake = (fromTop: boolean): Flake => {
      const near = Math.random() < 0.12;
      return {
        x: random(-30, width + 30),
        y: fromTop ? random(-50, -10) : random(0, height),
        radius: near ? random(4, 8) : random(0.8, 2.8),
        speed: near ? random(35, 65) : random(16, 38),
        phase: random(0, Math.PI * 2),
        opacity: near ? random(0.15, 0.3) : random(0.28, 0.75),
        near,
      };
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      // Limit mobile fill rate and particle count, including on high-DPI screens.
      ratio = Math.min(window.devicePixelRatio || 1, width < 768 ? 1.5 : 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      flakes = Array.from(
        { length: Math.min(width < 768 ? 65 : 180, Math.round(width * height / 6500)) },
        () => resetFlake(false),
      );
    };

    const drawDrift = (left: number, right: number, top: number, depth: number) => {
      if (right <= left || top < 70 || top > height + 10) return;
      const gradient = context.createLinearGradient(0, top - depth * 1.5, 0, top + 1);
      gradient.addColorStop(0, "rgba(255,255,255,0.95)");
      gradient.addColorStop(1, "rgba(206,216,224,0.8)");
      context.fillStyle = gradient;
      context.globalAlpha = 0.85;
      context.beginPath();
      context.moveTo(left, top);
      for (let x = left; x <= right; x += 3) {
        const edge = Math.min(1, (x - left) / 16, (right - x) / 16);
        const contour = 0.8 + 0.2 * Math.sin(x / 33) + 0.15 * Math.sin(x / 13);
        // Moving the cursor across a ledge gently parts the snow.
        const brush = Math.abs(pointer.y - top) < 24
          ? Math.min(1, Math.abs(pointer.x - x) / 45)
          : 1;
        context.lineTo(x, top - Math.max(0, edge * contour * depth * brush));
      }
      context.lineTo(right, top);
      context.closePath();
      context.fill();
    };

    const draw = (time: number) => {
      frame = window.requestAnimationFrame(draw);
      if (time - lastTime < 1000 / 30) return;
      const dt = Math.min((time - (lastTime || time)) / 1000, 0.05);
      lastTime = time;
      elapsed += dt;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);

      if (time > nextLedgeScan) {
        ledge = document.querySelector("[data-snow-ledge]");
        nextLedgeScan = time + 1000;
      }
      const rect = ledge?.getBoundingClientRect();
      const depth = Math.min(6, 0.8 + elapsed / 25);
      drawDrift(0, width, height, depth);
      if (rect && width >= 768) drawDrift(rect.left, rect.right, rect.top, depth);

      const wind = 7 + Math.sin(elapsed / 6) * 5;
      for (let i = 0; i < flakes.length; i++) {
        const flake = flakes[i];
        flake.phase += dt * 0.8;
        flake.x += (wind + Math.sin(flake.phase) * 9) * dt;
        flake.y += flake.speed * dt;
        const distance = Math.hypot(flake.x - pointer.x, flake.y - pointer.y);
        if (distance > 0 && distance < 90) {
          const force = (1 - distance / 90) * 45 * dt;
          flake.x += (flake.x - pointer.x) / distance * force;
          flake.y += (flake.y - pointer.y) / distance * force;
        }
        if (flake.y > height + 20) {
          flakes[i] = resetFlake(true);
          continue;
        }
        if (flake.x > width + 30) flake.x = -30;
        const size = flake.radius * (flake.near ? 4 : 2.5);
        if (i % 4 === 0) {
          context.globalAlpha = flake.opacity * 0.55;
          context.drawImage(shadowSprite, flake.x + 14, flake.y + 16, size * 2, size * 2);
        }
        context.globalAlpha = flake.opacity * Math.min(1, elapsed / 2);
        context.drawImage(snowSprite, flake.x - size / 2, flake.y - size / 2, size, size);
      }
      context.globalAlpha = 1;
    };

    const stop = () => {
      window.cancelAnimationFrame(frame);
      frame = 0;
      lastTime = 0;
      context.clearRect(0, 0, canvas.width, canvas.height);
    };
    const syncPlayback = () => {
      stop();
      if (!document.hidden && !motion.matches) frame = window.requestAnimationFrame(draw);
    };
    const movePointer = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    };
    const clearPointer = () => { pointer.x = pointer.y = -1000; };

    resize();
    syncPlayback();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", movePointer, { passive: true });
    document.addEventListener("pointerleave", clearPointer);
    document.addEventListener("visibilitychange", syncPlayback);
    motion.addEventListener("change", syncPlayback);
    return () => {
      stop();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", movePointer);
      document.removeEventListener("pointerleave", clearPointer);
      document.removeEventListener("visibilitychange", syncPlayback);
      motion.removeEventListener("change", syncPlayback);
    };
  }, [enabled]);

  return enabled ? <canvas ref={canvasRef} className={styles.canvas} data-seasonal-snow="" aria-hidden="true" /> : null;
}
