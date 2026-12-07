import { createWebGLProgram } from "../fullscreenProgram";
import fragmentSource from "../shaders/ticket-transition.frag?raw";
import vertexSource from "../shaders/ticket-transition.vert?raw";
import { makeTicketMesh, ticketVertexStride } from "./ticketMesh";
import { ticketPoses } from "./ticketMotion";

function createPrint() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  if (!context) return canvas;

  context.fillStyle = "#000";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#fff";
  context.font = '88px Playball, "Segoe Script", cursive';
  context.textBaseline = "middle";
  context.fillText("Tiqora", 43, 125, 235);

  context.fillStyle = "#8d8d8d";
  for (let y = 25; y < 237; y += 11) context.fillRect(340, y, 1, 5);

  context.fillStyle = "#dedede";
  let x = 375;
  for (const width of [3, 1, 4, 2, 1, 3, 2, 4, 1, 2, 3, 1, 4]) {
    context.fillRect(x, 93, width, 70);
    x += width + 3;
  }

  return canvas;
}

function uploadMesh(gl: WebGL2RenderingContext, stub: boolean) {
  const vertices = makeTicketMesh(stub);
  const array = gl.createVertexArray();
  const buffer = gl.createBuffer();
  if (!array || !buffer) {
    gl.deleteVertexArray(array);
    gl.deleteBuffer(buffer);
    return null;
  }

  gl.bindVertexArray(array);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  const stride = ticketVertexStride * Float32Array.BYTES_PER_ELEMENT;
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 12);
  gl.vertexAttribPointer(2, 2, gl.FLOAT, false, stride, 24);
  gl.enableVertexAttribArray(0);
  gl.enableVertexAttribArray(1);
  gl.enableVertexAttribArray(2);

  return {
    draw() {
      gl.bindVertexArray(array);
      gl.drawArrays(gl.TRIANGLES, 0, vertices.length / ticketVertexStride);
    },
    dispose() {
      gl.deleteVertexArray(array);
      gl.deleteBuffer(buffer);
    },
  };
}

export function createTicketTransitionRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl) return null;

  const program = createWebGLProgram(gl, vertexSource, fragmentSource);
  if (!program) return null;

  const body = uploadMesh(gl, false);
  const stub = uploadMesh(gl, true);
  const print = gl.createTexture();

  function dispose() {
    body?.dispose();
    stub?.dispose();
    gl?.deleteTexture(print);
    gl?.deleteProgram(program);
  }

  if (!body || !stub || !print) {
    dispose();
    return null;
  }

  gl.useProgram(program);
  gl.bindTexture(gl.TEXTURE_2D, print);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    createPrint(),
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.uniform1i(gl.getUniformLocation(program, "uPrint"), 0);
  gl.enable(gl.DEPTH_TEST);

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const palette = getComputedStyle(canvas);
  for (const [uniformName, token] of [
    ["uStock", "--transition-stock"],
    ["uStockHighlight", "--transition-stock-highlight"],
    ["uInk", "--transition-ink"],
  ]) {
    const rgb = Number.parseInt(
      palette.getPropertyValue(token).trim().slice(1),
      16,
    );
    gl.uniform3f(
      uniform(uniformName),
      (rgb >> 16) / 255,
      ((rgb >> 8) & 255) / 255,
      (rgb & 255) / 255,
    );
  }

  const position = uniform("uPosition");
  const rotation = uniform("uRotation");
  const separation = uniform("uSeparation");
  const stubRotation = uniform("uStubRotation");
  const fit = uniform("uFit");
  const scale = uniform("uScale");
  const phase = uniform("uPhase");
  const variant = uniform("uVariant");

  return {
    draw(progress: number, x: number, y: number) {
      if (gl.isContextLost()) return false;
      const width = Math.max(1, canvas.clientWidth);
      const height = Math.max(1, canvas.clientHeight);
      const ratio = Math.min(
        window.devicePixelRatio || 1,
        1.35,
        Math.sqrt(1_200_000 / (width * height)),
      );
      const pixelWidth = Math.max(1, Math.round(width * ratio));
      const pixelHeight = Math.max(1, Math.round(height * ratio));
      if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
      if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      const aspect = width / height;
      gl.uniform2f(fit, Math.min(1, 1 / aspect), Math.min(1, aspect));
      gl.uniform1f(phase, progress);

      for (const pose of ticketPoses(progress, x, y, aspect < 0.85)) {
        gl.uniform3fv(position, pose.position);
        gl.uniform3fv(rotation, pose.rotation);
        gl.uniform1f(scale, pose.scale);
        gl.uniform1f(variant, pose.variant);
        gl.uniform3f(separation, 0, 0, 0);
        gl.uniform3f(stubRotation, 0, 0, 0);
        body.draw();
        gl.uniform3fv(separation, pose.separation);
        gl.uniform3fv(stubRotation, pose.stubRotation);
        stub.draw();
      }

      return true;
    },
    dispose,
  };
}
