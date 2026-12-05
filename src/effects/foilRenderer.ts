import { createFullscreenProgram } from "./fullscreenProgram";
import fragmentSource from "./shaders/ticket-foil.frag?raw";

export function createFoilRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    premultipliedAlpha: false,
    powerPreference: "low-power",
  });
  if (!gl) return null;

  const program = createFullscreenProgram(gl, fragmentSource);
  if (!program) return null;

  const size = gl.getUniformLocation(program, "uSize");
  const pointer = gl.getUniformLocation(program, "uPointer");

  return {
    draw(x: number, y: number) {
      if (gl.isContextLost()) return;
      const width = Math.max(canvas.clientWidth, 1);
      const height = Math.max(canvas.clientHeight, 1);
      const scale = Math.min(
        window.devicePixelRatio || 1,
        1.5,
        Math.sqrt(1_600_000 / (width * height)),
      );
      const pixelsWide = Math.max(1, Math.round(width * scale));
      const pixelsHigh = Math.max(1, Math.round(height * scale));
      if (canvas.width !== pixelsWide) canvas.width = pixelsWide;
      if (canvas.height !== pixelsHigh) canvas.height = pixelsHigh;

      gl.viewport(0, 0, pixelsWide, pixelsHigh);
      gl.useProgram(program);
      gl.uniform2f(size, pixelsWide, pixelsHigh);
      gl.uniform2f(pointer, x, y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteProgram(program);
    },
  };
}
