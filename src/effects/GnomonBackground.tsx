import { useEffect, useRef } from "react";
import { createFullscreenProgram } from "./fullscreenProgram";
import fragment from "./shaders/gnomon.frag?raw";

const darkPalette = {
  bgColor: "#05040d",
  colorA: "#2a1748",
  colorB: "#7b4bd9",
  colorC: "#b79bff",
  colorD: "#e9e0ff",
};

const lightPalette = {
  bgColor: "#FFFFFF",
  colorA: "#BD9CEF",
  colorB: "#B3A2D3",
  colorC: "#B3A0E3",
  colorD: "#C9B9EF",
};

const settings = {
  angle: 2.5,
  contact: 0.26,
  decay: 0.3,
  dither: 1.25,
  drift: 0.7,
  edgeCrush: 0.32,
  floorAmt: 0.04,
  glow: 0.18,
  grain: 0,
  grainAnim: 0,
  keyAmt: 1.15,
  parallax: 0.006,
  pointerRadius: 0.55,
  pointerShadow: 0.6,
  radiusA: 0.92,
  radiusB: 0.76,
  ring: 0,
  scale: 1,
  shadowAmt: 0.72,
  sourceFar: 1.1,
  sourceSoft: 0.75,
  sourceStretch: 3,
  speed: 0.33,
  spread: 0.95,
  sweep: 0.55,
  vignette: 0,
};

const maxDpr = 1;

const uniformName = (key: string) => "u" + key[0].toUpperCase() + key.slice(1);

export function GnomonBackground() {
  const scene = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = scene.current;
    if (!stage) return;

    let paintFrame = 0;
    let dispose: (() => void) | undefined;
    const firstFrame = requestAnimationFrame(() => {
      paintFrame = requestAnimationFrame(() => {
        dispose = initialize();
      });
    });

    function initialize() {
      if (!stage) return;
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl2", {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
      });
      if (!gl) return;

      const program = createFullscreenProgram(gl, fragment);
      if (!program) return;

      gl.useProgram(program);
      const root = document.documentElement;
      const applyPalette = () => {
        const palette =
          root.dataset.theme === "dark" ? darkPalette : lightPalette;
        for (const [key, hex] of Object.entries(palette)) {
          const rgb = Number.parseInt(hex.slice(1), 16);
          gl!.uniform3f(
            gl!.getUniformLocation(program, uniformName(key)),
            (rgb >> 16) / 255,
            ((rgb >> 8) & 255) / 255,
            (rgb & 255) / 255,
          );
        }
      };

      applyPalette();
      for (const [key, value] of Object.entries(settings)) {
        gl.uniform1f(gl.getUniformLocation(program, uniformName(key)), value);
      }

      const resolution = gl.getUniformLocation(program, "iResolution");
      const time = gl.getUniformLocation(program, "iTime");
      const mouse = gl.getUniformLocation(program, "iMouse");
      const lag = gl.getUniformLocation(program, "iLag");
      const tail = gl.getUniformLocation(program, "iTail");
      const energyUniform = gl.getUniformLocation(program, "iEnergy");
      const introUniform = gl.getUniformLocation(program, "iIntro");
      const target = [0, 0];
      const head = [0, 0];
      const middle = [0, 0];
      const end = [0, 0];
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
      let frame = 0;
      let previous = 0;
      let clock = 0;
      let intro = 0;
      let energy = 0;
      let hasPointer = false;

      function follow(event: PointerEvent) {
        if (reduced.matches || event.pointerType === "touch") return;
        const height = Math.max(window.innerHeight, 1);
        target[0] = (event.clientX - window.innerWidth * 0.5) / height;
        target[1] = 0.5 - event.clientY / height;
        hasPointer = true;
      }

      function draw(now: number) {
        frame = 0;
        if (document.hidden || gl!.isContextLost()) {
          previous = 0;
          return;
        }

        const delta = previous
          ? Math.min(0.05, Math.max(1 / 240, (now - previous) / 1000))
          : 1 / 60;
        previous = now;
        if (!reduced.matches) {
          clock += delta;
          const headRate = 1 - Math.exp(-5.6 * delta);
          const middleRate = 1 - Math.exp(-2.4 * delta);
          const tailRate = 1 - Math.exp(-1.15 * delta);
          for (let axis = 0; axis < 2; axis++) {
            head[axis] += (target[axis] - head[axis]) * headRate;
            middle[axis] += (head[axis] - middle[axis]) * middleRate;
            end[axis] += (middle[axis] - end[axis]) * tailRate;
          }
          const movement = Math.min(
            1,
            Math.hypot(head[0] - end[0], head[1] - end[1]) * 5.5,
          );
          energy +=
            (movement - energy) *
            (1 - Math.exp(-(movement > energy ? 4.5 : 0.42) * delta));
          intro += (Number(hasPointer) - intro) * (1 - Math.exp(-3 * delta));
        }

        gl!.uniform1f(time, clock);
        gl!.uniform1f(introUniform, reduced.matches ? 0 : intro);
        gl!.uniform1f(energyUniform, energy);
        gl!.uniform2f(
          mouse,
          reduced.matches ? 0 : head[0],
          reduced.matches ? 0 : head[1],
        );
        gl!.uniform2f(lag, middle[0], middle[1]);
        gl!.uniform2f(tail, end[0], end[1]);
        gl!.drawArrays(gl!.TRIANGLES, 0, 3);
        if (!canvas.hasAttribute("data-ready"))
          canvas.setAttribute("data-ready", "");
        if (!reduced.matches) frame = requestAnimationFrame(draw);
      }

      function start() {
        cancelAnimationFrame(frame);
        previous = 0;
        draw(performance.now());
      }

      function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
        const width = Math.max(1, Math.round(canvas.clientWidth * dpr));
        const height = Math.max(1, Math.round(canvas.clientHeight * dpr));
        if (canvas.width !== width) canvas.width = width;
        if (canvas.height !== height) canvas.height = height;
        gl!.viewport(0, 0, width, height);
        gl!.uniform2f(resolution, width, height);
        start();
      }

      stage.append(canvas);
      resize();
      const observer = new ResizeObserver(resize);
      observer.observe(stage);
      const themeObserver = new MutationObserver(() => {
        applyPalette();
        start();
      });
      themeObserver.observe(root, {
        attributes: true,
        attributeFilter: ["data-theme"],
      });
      window.addEventListener("pointermove", follow, { passive: true });
      document.addEventListener("visibilitychange", start);
      reduced.addEventListener("change", start);

      return () => {
        cancelAnimationFrame(frame);
        observer.disconnect();
        themeObserver.disconnect();
        window.removeEventListener("pointermove", follow);
        document.removeEventListener("visibilitychange", start);
        reduced.removeEventListener("change", start);
        gl.deleteProgram(program);
        canvas.remove();
      };
    }

    return () => {
      cancelAnimationFrame(firstFrame);
      cancelAnimationFrame(paintFrame);
      dispose?.();
    };
  }, []);

  return <div ref={scene} className="gnomon-background" aria-hidden="true" />;
}
