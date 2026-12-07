type Vector = [number, number, number];

type TicketPose = {
  position: Vector;
  rotation: Vector;
  separation: Vector;
  stubRotation: Vector;
  scale: number;
  variant: number;
};

export const ticketTransitionMs = 1950;

const satellites = [
  [-2.65, 1.7, -0.25, -0.38, 0.34],
  [2.4, 2.0, -0.5, 0.6, 0.26],
  [-2.92, -0.68, 0.1, 0.38, 0.29],
  [2.7, -1.4, -0.2, -0.43, 0.36],
  [-1.2, -2.15, -0.4, -0.28, 0.22],
  [1.15, 2.5, -0.58, -0.27, 0.23],
  [2.94, 0.7, -0.55, 0.26, 0.21],
];

function ease(from: number, to: number, time: number) {
  const position = Math.max(0, Math.min(1, (time - from) / (to - from)));
  return position * position * (3 - 2 * position);
}

export function ticketPoses(
  time: number,
  x: number,
  y: number,
  portrait: boolean,
): TicketPose[] {
  const entrance = ease(0, 0.25, time);
  const spin = ease(0.12, 0.76, time);
  const tear = ease(0.37, 0.93, time);
  const peel = ease(0.3, 0.88, time);
  const exit = ease(0.82, 1, time);
  const gather =
    1 - ease(0.06, 0.42, time) * 0.76 + ease(0.39, 0.84, time) * 1.1;
  const spreadX = portrait ? 0.66 : 0.91;
  const spreadY = portrait ? 0.88 : 0.77;

  return [
    {
      position: [-tear * 0.35, -0.76 * (1 - entrance), 0.5 * entrance],
      rotation: [
        0.26 + y * 0.14,
        -0.78 + spin * Math.PI * 2 + x * 0.18,
        -0.2 + tear * 0.1,
      ],
      separation: [tear * 0.65, tear * 0.35, tear * 0.32],
      stubRotation: [peel * 0.12, -peel * 0.48, peel * 0.37],
      scale:
        (0.3 + 0.93 * entrance) * (portrait ? 0.74 : 0.86) * (1 + exit * 0.15),
      variant: 0,
    },
    ...satellites.map(([left, top, depth, roll, size], index): TicketPose => {
      const sign = Math.sign(left);
      const localTear = ease(0.35 + index * 0.018, 0.87 + index * 0.015, time);
      return {
        position: [
          left * gather * spreadX + sign * exit * 0.32 + x * 0.08,
          top * gather * spreadY - (1 - entrance) * 0.8 + y * 0.09,
          depth - ease(0.16, 0.43, time) * 0.55 + tear * 0.32,
        ],
        rotation: [
          roll * 0.6 + spin * sign * 1.2,
          roll + spin * sign * 1.7,
          roll - sign * tear * 0.24,
        ],
        separation: [
          localTear * 0.68,
          localTear * sign * 0.3,
          localTear * 0.38,
        ],
        stubRotation: [
          localTear * 0.16,
          localTear * 0.52,
          localTear * sign * 0.48,
        ],
        scale: size * (0.15 + 0.85 * entrance),
        variant: (index + 1) / satellites.length,
      };
    }),
  ];
}
