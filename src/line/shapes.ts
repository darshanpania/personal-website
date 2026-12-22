// The pictures the line can draw. Each one is a list of points in a box 300
// wide, with the ground at y = 0 and up being negative. A picture is a single
// stroke: it leaves the ground near the left and comes back to it on the right,
// so the line can flow into it and out again without being lifted.
export type Point = [number, number];
export const NAMES = [
  "cup",
  "sound",
  "planet",
  "ball",
  "wheel",
  "torch",
  "wave",
  "bulb",
  "balloon",
  "gears",
  "plug",
  "bell",
  "plane",
  "tangle",
] as const;
export type Drawing = (typeof NAMES)[number];

const TAU = Math.PI * 2;
const DOWN = Math.PI / 2;

/** Seconds a drawing moves for once it is there. At 0 and at LIFE it is at rest. */
export const LIFE = 6;
/** Grows from nothing and dies down again over a drawing's life. */
const swell = (t: number) => Math.sin((Math.PI * Math.min(t, LIFE)) / LIFE) ** 2;
/** 0 to 1 over a drawing's life, slow at both ends. */
const glide = (t: number) => (1 - Math.cos((Math.PI * Math.min(t, LIFE)) / LIFE)) / 2;

/** Points along an ellipse from angle a to angle b, tilted by `tilt`. */
function arc(cx: number, cy: number, rx: number, ry: number, a: number, b: number, n = 60, tilt = 0): Point[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = a + ((b - a) * i) / n;
    const x = rx * Math.cos(t);
    const y = ry * Math.sin(t);
    return [cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt)];
  });
}

/** Points along a cubic Bezier curve. */
function curve(p: Point, q: Point, r: Point, s: Point, n = 30): Point[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const u = 1 - t;
    const at = (k: 0 | 1) => u ** 3 * p[k] + 3 * u * u * t * q[k] + 3 * u * t * t * r[k] + t ** 3 * s[k];
    return [at(0), at(1)];
  });
}

const reversed = (points: Point[]) => points.slice().reverse();

function cup(t = 0): Point[] {
  const steam = (x: number): Point[] => {
    const up = Array.from({ length: 31 }, (_, i): Point => [
      x + 9 * Math.sin((i / 30) * TAU * 1.25 - glide(t) * TAU * 2),
      -136 - i * 3.6,
    ]);
    return [[x, -126], ...up, ...reversed(up), [x, -126]];
  };
  const right = curve([220, -126], [220, -70], [206, -30], [178, -14], 40);
  const left = reversed(right.map(([x, y]) => [292 - x, y]));
  return [
    [104, 0],
    ...curve([104, 0], [80, 0], [62, -6], [54, -14]),
    [114, -14],
    ...left,
    ...steam(112),
    ...steam(146),
    ...steam(180),
    ...right.slice(0, 7),
    // The handle leaves the wall, comes back lower down, and the stroke
    // retraces the wall between the two so nothing is drawn twice.
    ...curve(right[6], [286, -116], [272, -40], right[25]),
    ...reversed(right.slice(6, 26)),
    ...right.slice(6),
    [114, -14],
    [238, -14],
    ...curve([238, -14], [230, -6], [212, 0], [188, 0]),
  ];
}

function sound(time = 0): Point[] {
  return Array.from({ length: 361 }, (_, i) => {
    const t = i / 360;
    const loud = Math.sin(Math.PI * t) ** 2 * (0.45 + 0.55 * Math.abs(Math.sin(t * 9.4 + glide(time) * TAU)));
    return [300 * t, -120 * Math.sin(Math.PI * t) ** 3 - 118 * loud * Math.sin(t * TAU * 15)];
  });
}

function planet(): Point[] {
  const c: Point = [150, -160];
  const radius = 74;
  const tilt = -0.34;
  const ring = (a: number, b: number, n: number) => arc(...c, 142, 34, a, b, n, tilt);
  const ringAt = (t: number) => ring(t, t, 1)[0];
  const inside = (t: number) => Math.hypot(ringAt(t)[0] - c[0], ringAt(t)[1] - c[1]) <= radius;
  const angle = (p: Point) => Math.atan2(p[1] - c[1], p[0] - c[0]);

  // Where the far side of the ring disappears behind the planet.
  let a = 0;
  while (!inside(-a)) a += 0.01;
  let b = 0;
  while (!inside(Math.PI + b)) b += 0.01;
  const A = angle(ringAt(-a));
  const B = angle(ringAt(Math.PI + b));
  const end = ringAt(0);
  return [
    ...curve([0, 0], [30, 0], [-22, -60], ringAt(Math.PI)),
    ...ring(Math.PI, -a, 60),
    ...arc(...c, radius, radius, A, A + TAU, 90),
    ...arc(...c, radius, radius, A, B < A ? B : B - TAU, 40),
    ...ring(Math.PI + b, Math.PI, 24),
    ...ring(Math.PI, 0, 50),
    ...curve(end, [end[0] + 16, end[1] + 70], [250, 0], [300, 0]),
  ];
}

function ball(): Point[] {
  const c: Point = [150, -118];
  const R = 118;
  const at = (a: number, r: number): Point => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)];
  const step = TAU / 5;
  const first = DOWN + step / 2;
  const points = [...arc(...c, R, R, DOWN, DOWN + TAU, 90), ...arc(...c, R, R, DOWN, first - 0.32, 8), at(first, R * 0.7)];
  for (let i = 0; i <= 5; i++) {
    const a = first + i * step;
    points.push(at(a, R * 0.36));
    if (i < 5) points.push(at(a, R * 0.7), ...arc(...c, R, R, a - 0.32, a + 0.32, 8), at(a, R * 0.7), at(a, R * 0.36));
  }
  points.push(at(first, R * 0.7), ...arc(...c, R, R, first - 0.32, DOWN, 8));
  return points;
}

function wheel(t = 0): Point[] {
  const c: Point = [150, -158];
  const R = 112;
  const points: Point[] = [[84, 0], c];
  for (let i = 0; i < 8; i++) {
    // Eight cabins, so a turn of three eighths ends where it began.
    const a = DOWN + 0.393 + ((i + 3 * glide(t)) * TAU) / 8;
    const hook: Point = [c[0] + R * Math.cos(a), c[1] + R * Math.sin(a)];
    const cabin = arc(hook[0], hook[1] + 13, 13, 13, -DOWN, TAU - DOWN, 24);
    points.push(hook, ...cabin, ...arc(...c, R, R, a, a + TAU / 8, 14), c);
  }
  return [...points, [216, 0]];
}

function torch(t = 0): Point[] {
  const lean = 12 * swell(t) * Math.sin(t * 7) + 6 * swell(t) * Math.sin(t * 11);
  const tip: Point = [146 + lean, -292];
  const heart: Point = [152 - lean * 0.6, -216];
  return [
    [138, 0], [124, -120], [100, -120], [106, -148], [118, -148],
    ...curve([118, -148], [66, -196], [128, -226], tip),
    ...curve(tip, [150, -250], [226, -206], [182, -148]),
    [166, -148],
    ...curve([166, -148], [186, -178], [156, -190], heart),
    ...curve(heart, [142, -190], [116, -176], [134, -148]),
    [194, -148], [200, -120], [124, -120], [176, -120], [162, 0],
  ];
}

function wave(): Point[] {
  return [
    ...curve([0, 0], [96, -6], [84, -236], [196, -240], 50),
    ...curve([196, -240], [258, -240], [286, -180], [270, -122]),
    ...arc(261, -126, 9, 9, 0.4, 0.4 + TAU, 16),
    ...arc(252, -142, 8, 8, 1.2, 1.2 + TAU, 14),
    ...curve([255, -135], [244, -186], [186, -196], [166, -138], 40),
    ...curve([166, -138], [142, -66], [196, -6], [300, 0], 50),
  ];
}

function bulb(): Point[] {
  const start = 2.2;
  const glass = arc(150, -190, 88, 88, start, start + TAU - 1.25, 70);
  const filament = Array.from({ length: 61 }, (_, i): Point => {
    const t = i / 60;
    const a = t * TAU * 3;
    return [170 - 40 * t - 9 * Math.sin(a), -177 + 9 * Math.cos(a)];
  });
  return [
    [126, 0], [126, -14], [176, -22], [126, -32], [176, -40], [126, -50], [126, -72],
    ...curve([126, -72], [124, -100], [104, -108], glass[0]),
    ...glass,
    ...curve(glass[70], [196, -108], [176, -100], [174, -72]),
    [126, -72], [160, -72], [170, -168],
    ...filament,
    [140, -72], [174, -72], [174, 0],
  ];
}

function balloon(): Point[] {
  return [
    [128, 0], [128, -32], [172, -32], [172, 0], [128, 0], [128, -32], [116, -88],
    ...curve([116, -88], [24, -150], [36, -296], [150, -296]),
    ...curve([150, -296], [264, -296], [276, -150], [184, -88]),
    [116, -88],
    ...curve([134, -88], [88, -160], [104, -290], [150, -296]),
    ...curve([150, -296], [196, -290], [212, -160], [166, -88]),
    [184, -88], [172, -32], [172, 0],
  ];
}

function gears(t = 0): Point[] {
  // One tooth forward and back, so the wheels stay meshed.
  const turn = 0.26 * swell(t) * Math.sin(t * 3);
  const gear = (cx: number, cy: number, r: number, teeth: number, from: number) => {
    const points: Point[] = [];
    const step = TAU / teeth;
    for (let i = 0; i < teeth; i++) {
      for (const [along, out] of [[0, 1], [0.2, 1.2], [0.5, 1.2], [0.7, 1]]) {
        const a = from + (i + along) * step;
        points.push([cx + r * out * Math.cos(a), cy + r * out * Math.sin(a)]);
      }
    }
    return [...points, points[0]];
  };
  const big = gear(112, -110, 78, 12, DOWN + turn);
  const small = gear(232, -196, 46, 8, DOWN + 0.2 - turn * 1.5);
  return [
    [big[0][0], 0],
    ...big,
    ...arc(112, -110, 30, 30, DOWN, DOWN + TAU, 40),
    big[0],
    // Back along the rim to where the gears touch, then across.
    ...reversed(big.slice(28, 48)),
    ...small.slice(4),
    ...small.slice(1, 5),
    ...reversed(small.slice(0, 4)),
    ...arc(232, -196, 16, 16, DOWN, DOWN + TAU, 26),
    small[0],
    [230, 0],
  ];
}

function plug(): Point[] {
  const y = -130;
  const shoulder = curve([84, y - 42], [130, y - 42], [138, y - 30], [138, y - 16]);
  return [
    ...curve([0, 0], [70, 0], [20, -128], [62, y]),
    [84, y], [84, y - 42], [84, y + 42],
    ...curve([84, y + 42], [130, y + 42], [138, y + 30], [138, y]),
    ...reversed(shoulder),
    ...shoulder,
    [172, y - 16], [138, y - 16], [138, y + 16], [172, y + 16],
    [172, y + 46], [222, y + 46], [222, y - 46], [172, y - 46], [172, y + 46], [222, y + 46], [222, y],
    ...curve([222, y], [290, y - 4], [220, 0], [300, 0]),
  ];
}

function bell(t = 0): Point[] {
  // It swings from the ring at the top, and the clapper hangs behind.
  const swing = 0.16 * swell(t) * Math.sin(t * 6);
  const tilt = ([x, y]: Point, a = swing): Point => [
    150 + (x - 150) * Math.cos(a) - (y + 266) * Math.sin(a),
    -266 + (x - 150) * Math.sin(a) + (y + 266) * Math.cos(a),
  ];
  const left = curve([52, -46], [92, -76], [70, -216], [139, -236]);
  const right = reversed(left.map(([x, y]) => [300 - x, y]));
  const clapper: Point[] = [[150, 0], ...arc(150, -22, 22, 22, DOWN, DOWN + TAU, 30), [150, 0]];
  const body: Point[] = [[150, -46], [52, -46], ...left, ...arc(150, -250, 16, 16, 2.3, 7.2, 24), ...right, [150, -46]];
  return [
    ...clapper.map((p) => tilt(p, swing * 0.4)),
    ...body.map((p) => tilt(p)),
    tilt([150, 0], swing * 0.4),
  ];
}

/** The one picture that does not come back to the ground. */
function plane(): Point[] {
  return [
    ...curve([-60, 0], [60, 10], [170, -20], [110, -86], 40),
    ...curve([110, -86], [70, -128], [20, -60], [90, -50], 40),
    ...curve([90, -50], [150, -44], [170, -110], [196, -150], 40),
    [128, -196], [312, -262], [196, -150], [204, -92], [226, -128], [312, -262], [258, -104], [226, -128],
  ];
}

function tangle(): Point[] {
  const knot = Array.from({ length: 241 }, (_, i): Point => {
    const t = (i / 240) * TAU;
    return [150 + 118 * Math.sin(3 * t) * (0.8 + 0.2 * Math.cos(5 * t)), -140 + 104 * Math.sin(4 * t + 0.5) * (0.85 + 0.15 * Math.sin(7 * t))];
  });
  const from = knot[0];
  return [
    ...curve([0, 0], [90, 0], [60, from[1]], from),
    ...knot,
    ...curve(from, [240, from[1] + 10], [210, 0], [300, 0]),
  ];
}

/** Each drawing takes the seconds since it arrived. Some ignore them. */
export const drawings: Record<Drawing, (t?: number) => Point[]> = {
  cup,
  sound,
  planet,
  ball,
  wheel,
  torch,
  wave,
  bulb,
  balloon,
  gears,
  plug,
  bell,
  plane,
  tangle,
};

/** The drawings that do something with it. */
export const LIVING: ReadonlySet<Drawing> = new Set(["cup", "sound", "wheel", "torch", "gears", "bell"] as const);

export const isDrawing = (name: string | undefined): name is Drawing => !!name && Object.hasOwn(drawings, name);

/**
 * Spreads `count` points evenly along a stroke and writes them into `out` as
 * x, y pairs from point `offset` on. Every shape ends up with the same number
 * of points, which is what lets one turn into another.
 */
export function spread(points: Point[], count: number, out: Float32Array, offset: number) {
  const reach = [0];
  for (let i = 1; i < points.length; i++) {
    reach[i] = reach[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  }
  const total = reach[reach.length - 1] || 1;
  let j = 1;
  for (let i = 0; i < count; i++) {
    const s = (total * i) / (count - 1);
    while (j < points.length - 1 && reach[j] < s) j++;
    const k = (s - reach[j - 1]) / (reach[j] - reach[j - 1] || 1);
    out[(offset + i) * 2] = points[j - 1][0] + (points[j][0] - points[j - 1][0]) * k;
    out[(offset + i) * 2 + 1] = points[j - 1][1] + (points[j][1] - points[j - 1][1]) * k;
  }
}
