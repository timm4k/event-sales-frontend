type Point = readonly [number, number];

const halfWidth = 1.55;
const halfHeight = 0.75;
const seamX = 0.52;
const segments = 72;
const front = 0.062;
const rim = 0.036;
const stride = 8;

const tear = [0, 0.018, -0.01, 0.032, -0.018, 0.015, -0.022, 0.023, 0];

function notch(distance: number, radius: number) {
  return distance < radius
    ? Math.sqrt(radius * radius - distance * distance)
    : 0;
}

function tornEdge(row: number) {
  const index = (row / segments) * (tear.length - 1);
  const start = Math.floor(index);
  return (
    tear[start] +
    ((tear[start + 1] ?? tear[start]) - tear[start]) * (index - start)
  );
}

export function makeTicketMesh(stub: boolean) {
  const points: number[] = [];
  const rows = Array.from({ length: segments + 1 }, (_, row) => {
    const y = (row / segments) * halfHeight * 2 - halfHeight;
    const distance = halfHeight - Math.abs(y);
    const cutout = notch(distance, 0.12);
    const split = seamX + tornEdge(row);

    return stub
      ? ([
          [split + cutout, y],
          [halfWidth - cutout, y],
        ] as const)
      : ([
          [-halfWidth + cutout, y],
          [split - cutout, y],
        ] as const);
  });
  const center = stub ? (seamX + halfWidth) / 2 : (seamX - halfWidth) / 2;

  function inset([x, y]: Point): Point {
    return [center + (x - center) * 0.973, y * 0.963];
  }

  function vertex(
    [x, y]: Point,
    z: number,
    nx: number,
    ny: number,
    nz: number,
  ) {
    points.push(
      x,
      y,
      z,
      nx,
      ny,
      nz,
      x / (halfWidth * 2) + 0.5,
      y / (halfHeight * 2) + 0.5,
    );
  }

  for (let row = 0; row < segments; row++) {
    const [left, right] = rows[row].map(inset);
    const [nextLeft, nextRight] = rows[row + 1].map(inset);
    for (const side of [1, -1]) {
      for (const point of [left, right, nextLeft, right, nextRight, nextLeft]) {
        vertex(point, side * front, 0, 0, side);
      }
    }
  }

  const outline = [
    ...rows.map(([left]) => left),
    ...rows.map(([, right]) => right).reverse(),
  ];
  const layers = [
    { z: -front, inset: true },
    { z: -rim, inset: false },
    { z: rim, inset: false },
    { z: front, inset: true },
  ];

  outline.forEach((start, index) => {
    const end = outline[(index + 1) % outline.length];
    const dx = end[0] - start[0];
    const dy = end[1] - start[1];
    const length = Math.hypot(dx, dy);
    if (length === 0) return;

    for (let i = 0; i < layers.length - 1; i++) {
      const a = layers[i];
      const b = layers[i + 1];
      const normalZ = i === 0 ? -0.65 : i === 2 ? 0.65 : 0;
      const normalXY = Math.sqrt(1 - normalZ * normalZ);
      const nx = (-dy / length) * normalXY;
      const ny = (dx / length) * normalXY;
      const vertices = [
        [start, a],
        [end, a],
        [start, b],
        [end, a],
        [end, b],
        [start, b],
      ] as const;
      for (const [point, layer] of vertices) {
        vertex(layer.inset ? inset(point) : point, layer.z, nx, ny, normalZ);
      }
    }
  });

  return new Float32Array(points);
}

export const ticketVertexStride = stride;
