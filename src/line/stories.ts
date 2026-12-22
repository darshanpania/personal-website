// The drawings for the writing. The rules are in shapes.ts: one stroke, 300
// wide, that starts and ends on the ground.
import { arc, curve, DOWN, mirrored, reversed, TAU, there, through, turned, type Point } from "./pen";

/** All writing: a pen at the end of its own handwriting. */
export function quill(): Point[] {
  const tip: Point = [158, 0];
  const lean = 0.52;
  // Drawn upright on its tip, then leaned over.
  const pen: Point[] = [
    tip, [140, -54], [140, -262],
    ...arc(158, -262, 18, 18, Math.PI, TAU, 16),
    [176, -54], [140, -54], [140, -190], [176, -190], [176, -54], tip, [158, -36], tip,
  ];
  const loops = Array.from({ length: 121 }, (_, i): Point => {
    const t = (i / 120) * TAU * 4;
    return [8 + (134 * i) / 120 - 13 * Math.sin(t), -17 * (1 - Math.cos(t)) * (1 - i / 260)];
  });
  return [[0, 0], ...loops, ...turned(pen, lean, ...tip), [300, 0]];
}

/** Non-fiction: the world as it is, seen clearly. */
export function glasses(): Point[] {
  const y = -112;
  const left = arc(82, y, 60, 56, Math.PI, 3 * Math.PI, 70);
  const right = arc(218, y, 60, 56, Math.PI, 3 * Math.PI, 70);
  return [
    ...curve([0, 0], [44, 0], [-16, -150], [22, y]),
    ...left,
    ...arc(82, y, 60, 56, Math.PI, TAU, 30),
    ...curve([142, y], [144, -138], [156, -138], [158, y], 14),
    ...right,
    ...arc(218, y, 60, 56, Math.PI, TAU, 30),
    ...curve([278, y], [316, -150], [256, 0], [300, 0]),
  ];
}

/** The Liberation Project: the bird is out. */
export function cage(): Point[] {
  const top: Point = [112, -222];
  const bar = (x: number) => curve([x, -14], [x, -150], [x + (112 - x) * 0.1, -206], top, 24);
  const bird: Point[] = [
    ...curve([258, -214], [246, -240], [226, -250], [204, -246], 14),
    ...curve([204, -246], [220, -232], [232, -214], [246, -202], 12),
    ...curve([246, -202], [252, -190], [268, -188], [280, -204], 12),
    [294, -208], [282, -216],
    ...curve([282, -216], [276, -226], [264, -224], [258, -214], 8),
    ...curve([258, -214], [262, -244], [276, -262], [296, -270], 14),
    ...curve([296, -270], [296, -246], [290, -228], [282, -216], 10),
  ];
  const flight = curve([196, 0], [270, -20], [180, -120], [246, -202], 40);
  return [
    [30, 0], [30, -14], [194, -14], [194, 0], [30, 0], [30, -14], [40, -14],
    ...bar(40),
    ...arc(112, -234, 12, 12, DOWN, DOWN + TAU, 20),
    ...reversed(bar(76)),
    ...bar(112),
    ...reversed(bar(148)),
    ...bar(184),
    ...reversed(bar(184)),
    [194, -14], [194, 0],
    ...flight,
    ...reversed(bird.slice(27, 40)),
    ...bird.slice(27),
    ...bird.slice(0, 28),
    ...reversed(flight),
    [300, 0],
  ];
}

/** Lebanese hummus: a painted bowl, an olive on top, and two pieces of pita. */
export function bowl(): Point[] {
  const wall = curve([22, -112], [28, -52], [66, -16], [116, -12]);
  // The band around the bowl runs from wall to wall.
  const band = Array.from({ length: 15 }, (_, i): Point => [37 + i * 14.6, i % 2 ? -62 : -84]);
  return [
    [108, 0], [116, -12],
    ...reversed(wall),
    [44, -112],
    ...through([[44, -112], [58, -132], [82, -138], [104, -130]], 8),
    ...arc(116, -140, 14, 14, 2.4, 2.4 + TAU, 26),
    ...arc(116, -140, 14, 14, 2.4, 0.7, 10),
    ...through([[127, -130], [146, -138], [166, -132], [178, -112]], 8),
    [184, -112], ...curve([166, -196], [178, -210], [204, -210], [216, -196], 12), [207, -112],
    [211, -112], ...curve([236, -194], [256, -194], [272, -180], [276, -162], 12), [232, -112],
    [256, -112], [22, -112],
    ...wall.slice(0, 8), ...band,
    ...reversed(mirrored(wall, 139).slice(0, 8)),
    ...mirrored(wall, 139),
    [116, -12], [162, -12], [170, 0], [108, 0], [170, 0],
  ];
}

/** Zephyr's Odyssey: lift-off. */
export function rocket(t = 0): Point[] {
  const flicker = 10 * Math.sin((Math.PI * Math.min(t, 6)) / 6) * Math.sin(t * 13);
  const puffs: Point[] = [
    ...arc(34, 0, 20, 18, Math.PI, TAU, 14),
    ...arc(76, 0, 22, 26, Math.PI, TAU, 16),
    ...arc(116, 0, 18, 18, Math.PI, TAU, 14),
  ];
  const side = curve([116, -128], [104, -206], [124, -262], [150, -296], 24);
  return [
    [0, 0],
    ...puffs,
    ...curve([134, 0], [118, -30], [126, -46], [132, -76], 10),
    ...curve([132, -76], [134, -54], [142, -40], [150, -26 + flicker], 8),
    ...curve([150, -26 + flicker], [158, -40], [166, -54], [168, -76], 8),
    [122, -76], [82, -52], [86, -98],
    ...curve([86, -98], [90, -116], [104, -126], [116, -128], 8),
    [122, -76], [116, -128],
    ...side,
    ...reversed(mirrored(side)),
    [178, -76], [184, -128],
    ...curve([184, -128], [196, -126], [210, -116], [214, -98], 8),
    [218, -52], [178, -76], [150, -76], [150, -172],
    ...arc(150, -194, 22, 22, DOWN, DOWN + TAU, 30),
    [150, -76], [168, -76],
    ...curve([168, -76], [174, -46], [182, -30], [166, 0], 10),
    ...mirrored(reversed(puffs)),
    [300, 0],
  ];
}

/** Space Oddity: Major Tom. */
export function astronaut(): Point[] {
  const c: Point = [150, -186];
  const r = 98;
  const helmet = (a: number, b: number, n = 40) => arc(...c, r, r, a, b, n);
  const start = DOWN + 0.5;
  const neck = helmet(start, start, 1)[0];
  const shoulder = curve([28, 0], [30, -62], [62, -92], neck);
  return [
    ...shoulder,
    ...helmet(start, TAU),
    ...arc(162, c[1], 86, 60, 0, TAU, 70),
    ...arc(162, c[1], 86, 60, 0, -1.25, 16),
    ...curve([189.1, -243], [214, -238], [230, -216], [230, -196], 12),
    ...curve([230, -196], [228, -214], [212, -232], [189.1, -243], 12),
    ...arc(162, c[1], 86, 60, -1.25, 0, 16),
    ...helmet(0, DOWN - 0.5, 20),
    neck,
    [150, neck[1]], [150, -66], [114, -66], [114, -24], [186, -24], [186, -66], [150, -66], [150, neck[1]],
    ...reversed(mirrored(shoulder)),
  ];
}

/** Two Weeks Off: nowhere to be. */
export function palm(t = 0): Point[] {
  const sway = 0.07 * Math.sin((Math.PI * Math.min(t, 6)) / 6) * Math.sin(t * 2.4);
  const crown: Point = [142, -206];
  const leaf = (x: number, y: number, up: number, down: number): Point[] => [
    ...curve(crown, [crown[0] + x * 0.3, crown[1] + y - up], [crown[0] + x * 0.8, crown[1] + y - up * 0.7], [crown[0] + x, crown[1] + y], 18),
    ...curve([crown[0] + x, crown[1] + y], [crown[0] + x * 0.7, crown[1] + y - down], [crown[0] + x * 0.35, crown[1] + y - down], crown, 18),
  ];
  const fronds = turned(
    [
      ...leaf(-104, 62, 92, 44), ...leaf(-122, 2, 82, 36), ...leaf(-66, -62, 40, 8),
      ...leaf(58, -68, 36, 6), ...leaf(118, -6, 80, 36), ...leaf(100, 58, 92, 44),
      ...arc(134, -194, 9, 9, -1, -1 + TAU, 16), crown, ...arc(152, -192, 9, 9, -2, -2 + TAU, 16), crown,
    ],
    sway,
    ...crown,
  );
  return [
    ...curve([0, 0], [40, 0], [60, -24], [104, -26]),
    ...curve([104, -26], [128, -80], [134, -140], crown),
    ...fronds,
    ...curve(crown, [150, -140], [146, -80], [128, -27]),
    ...curve([128, -27], [168, -26], [190, -10], [206, 0]),
    ...arc(248, 0, 34, 34, Math.PI, TAU, 24),
    [300, 0],
  ];
}

/** The Library. */
export function book(): Point[] {
  const foot = curve([150, -24], [120, -52], [60, -50], [18, -36]);
  const head = curve([18, -214], [60, -228], [120, -230], [150, -202]);
  // Four lines of text that begin and end at the fold.
  const text = [0, 1, 2, 3].flatMap((i): Point[] => {
    const y = -178 + i * 32;
    const rest: Point = [136, y];
    const edge: Point = [38, y - 14];
    const row = curve(rest, [116, y - 20], [70, y - 22], edge, 12);
    return i % 2 ? reversed(row) : row;
  });
  const fold: Point[] = [[150, -202], [150, -24]];
  return [
    [0, 0], [6, -22], [18, -36], [18, -214],
    ...head,
    [150, -188], ...text, [150, -70], [150, -24],
    ...foot,
    ...reversed(foot),
    ...mirrored(foot),
    ...mirrored(head),
    [150, -188], ...mirrored(text), [150, -70],
    fold[1],
    ...mirrored(foot),
    [294, -22], [6, -22], [294, -22], [300, 0],
  ];
}

/** Twenty Twenty One, in figures that stand on the line. */
export function year(): Point[] {
  const two = (x: number): Point[] => [
    ...there([
      ...curve([x, 0], [x + 14, -52], [x + 62, -66], [x + 60, -112], 20),
      ...curve([x + 60, -112], [x + 58, -164], [x + 4, -164], [x + 2, -112], 24),
    ]),
    [x + 62, 0],
  ];
  return [...two(10), ...arc(118, -76, 34, 76, DOWN, DOWN + TAU, 60), ...two(164), [266, 0], ...there([[266, -152], [240, -122]]), [266, 0], [292, 0]];
}

/** The Year That Wasn't. */
export function hourglass(): Point[] {
  const left: Point[] = [
    [92, -18],
    ...curve([92, -70], [92, -112], [144, -118], [144, -147], 20),
    ...curve([144, -147], [144, -176], [92, -182], [92, -224], 20),
    [92, -276],
  ];
  const right = mirrored(left);
  const plate = (y: number): Point[] => [[72, y], [72, y - 18], [228, y - 18], [228, y], [72, y]];
  return [
    ...plate(0), [72, -18],
    ...left,
    ...plate(-276), [208, -276],
    ...reversed(right),
    [112, -18],
    ...curve([112, -18], [130, -24], [142, -52], [150, -76], 14),
    [150, -160],
    ...curve([150, -160], [136, -176], [106, -188], [102, -216], 14),
    ...curve([102, -216], [130, -208], [170, -224], [198, -216], 14),
    ...curve([198, -216], [194, -188], [164, -176], [150, -160], 14),
    [150, -76],
    ...curve([150, -76], [158, -52], [170, -24], [188, -18], 14),
    [228, -18], [228, 0],
  ];
}

/** December 20th, 2020: a page of the calendar. */
export function calendar(): Point[] {
  const ring = (x: number): Point[] => [[x, -234], [x, -250], ...arc(x + 8, -250, 8, 8, Math.PI, TAU, 10), [x + 16, -218], [x, -218], [x, -234]];
  const two = [
    ...curve([50, -110], [60, -104], [70, -112], [78, -124], 8),
    ...curve([78, -124], [82, -176], [140, -172], [136, -128], 24),
    ...curve([136, -128], [132, -96], [92, -70], [78, -36], 20),
    ...curve([78, -36], [100, -52], [118, -26], [146, -36], 14),
  ];
  const zero = arc(190, -96, 32, 60, 2.2, 2.2 + TAU, 60);
  return [
    [50, 0], [50, -234],
    ...ring(92), ...ring(192),
    [250, -234], [250, -196], [50, -196], [50, -110],
    ...two,
    ...curve([146, -36], [156, -40], [164, -42], zero[0], 6),
    ...zero,
    ...arc(190, -96, 32, 60, 2.2, DOWN, 8),
    ...curve([190, -36], [214, -34], [232, -44], [250, -56], 10),
    [250, -196], [250, 0], [50, 0], [250, 0],
  ];
}

/** The Anger Bar. */
export function mug(t = 0): Point[] {
  // The foam boils up, and calms down again.
  const boil = Math.sin((Math.PI * Math.min(t, 6)) / 6);
  const puff = (x: number, r: number, i: number) =>
    arc(x, -196, r, r * (1.05 + 0.28 * boil * Math.sin(t * 5 + i * 2)), Math.PI, TAU, 16);
  const rib = (x: number): Point[] => [[x, 0], ...there([[x, -26], [x, -150]]), [x, 0]];
  return [
    [70, 0], [62, -178], [54, -178],
    ...curve([54, -178], [44, -186], [46, -196], [52, -196], 6),
    ...puff(76, 24, 0), ...puff(124, 28, 1), ...puff(174, 26, 2), ...puff(214, 18, 3),
    ...curve([232, -196], [238, -186], [230, -178], [222, -178], 6),
    [54, -178], [216, -178], [214, -150],
    ...curve([214, -150], [290, -160], [288, -30], [209, -40], 30),
    ...curve([209, -56], [264, -52], [266, -132], [213, -128], 26),
    [208, 0],
    ...rib(172), ...rib(139), ...rib(106),
    [70, 0], [208, 0],
  ];
}

/** Retrouvaille: two people find each other again. */
export function hearts(): Point[] {
  const heart = (cx: number, cy: number, s: number, lean: number) =>
    turned(
      Array.from({ length: 81 }, (_, i): Point => {
        const a = Math.PI + (i / 80) * TAU;
        return [
          cx + s * 16 * Math.sin(a) ** 3,
          cy - s * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)),
        ];
      }),
      lean,
      cx,
      cy,
    );
  const one = heart(104, -150, 5.6, -0.2);
  const two = heart(204, -118, 4.6, 0.22);
  return [
    ...curve([0, 0], [40, 0], [70, -20], one[0]),
    ...one,
    ...curve(one[0], [140, -10], [150, -14], two[0]),
    ...two,
    ...curve(two[0], [210, -10], [250, 0], [300, 0]),
  ];
}

/** Wonderwall. */
export function guitar(): Point[] {
  // Upright on its base, then leaned over until it fits.
  const half = through([
    [150, 0], [110, -4], [78, -34], [76, -76], [102, -112], [112, -134], [100, -160], [106, -190], [138, -204],
  ]);
  const neck: Point[] = [[138, -204], [140, -306], [130, -312], [134, -352], [166, -352], [170, -312], [160, -306], [162, -204]];
  const hole = arc(150, -142, 21, 21, DOWN, DOWN + TAU, 30);
  const body: Point[] = [...half, ...neck, ...reversed(mirrored(half))];
  const inside: Point[] = [
    [150, -58], [122, -58], [122, -70], [178, -70], [178, -58], [150, -58], [150, -121],
    ...hole.slice(0, 16), [150, -306], [140, -306], [160, -306], [150, -306], ...hole.slice(15), [150, -58],
  ];
  const all = turned([...body, ...inside, [150, 0]], 0.5, 150, -76);
  const low = Math.max(...all.map((p) => p[1]));
  const set = all.map(([x, y]): Point => [(x - 150) * 0.86 + 112, (y - low) * 0.86]);
  const at = set.findIndex((p) => p[1] === 0);
  // Begin where it touches the ground, in the middle of the outline.
  const outline = set.slice(0, body.length);
  const from = Math.max(0, Math.min(at, outline.length - 1));
  return [...outline.slice(from), ...set.slice(body.length), ...outline.slice(0, from + 1)];
}

/** The Nomadic Soul: a tent, and the wind that takes its flag to the moon. */
export function tent(): Point[] {
  const top: Point = [116, -172];
  const wall = curve([10, 0], [58, -40], [100, -110], top);
  const door = curve(top, [112, -110], [98, -50], [78, 0]);
  const wind = through([[116, -198], [146, -214], [172, -196], [200, -204], [222, -222]], 10);
  const moon = arc(248, -240, 32, 32, 2.55, 2.55 - 4.4, 40);
  const [low, high] = [moon[0], moon[moon.length - 1]];
  return [
    ...wall,
    [110, -184], top, [122, -184], top, [116, -198],
    ...wind,
    ...moon,
    ...curve(high, [high[0] + 26, high[1] + 16], [low[0] + 34, low[1] - 2], low, 20),
    ...reversed(wind),
    top,
    ...door, [10, 0], [78, 0],
    ...reversed(door),
    ...curve(top, [122, -110], [134, -50], [152, 0]),
    [222, 0],
    ...mirrored(there(wall), top[0]),
  ];
}

/** Understanding permissions. */
export function padlock(): Point[] {
  const loop = (r: number): Point[] => [[150 - r, -146], ...arc(150, -206, r, r * 1.05, Math.PI, TAU, 30), [150 + r, -146]];
  return [
    [84, 0],
    ...curve([84, 0], [72, 0], [66, -6], [66, -18], 6),
    ...curve([66, -128], [66, -140], [72, -146], [84, -146], 6),
    ...loop(56),
    [186, -146],
    ...reversed(loop(36)),
    [94, -146], [216, -146],
    ...curve([216, -146], [228, -146], [234, -140], [234, -128], 6),
    ...curve([234, -18], [234, -6], [228, 0], [216, 0], 6),
    [150, 0], [150, -38], [138, -38], [144, -74],
    ...arc(150, -90, 17, 17, 1.95, 1.95 + TAU - 0.76, 26),
    [162, -38], [150, -38], [150, 0],
    [84, 0], [216, 0],
  ];
}

/** Custom layouts for a push notification. */
export function phone(): Point[] {
  const r = 20;
  return [
    [98, 0],
    ...curve([98, 0], [86, 0], [78, -8], [78, -r], 6),
    [78, -128], [46, -128], [46, -206], [254, -206], [254, -128], [46, -128], [112, -128],
    [112, -206], [112, -180], ...there([[134, -180], [232, -180]]), [112, -180], [112, -154], ...there([[134, -154], [196, -154]]),
    [112, -154], [112, -206], [78, -206],
    ...curve([78, -276], [78, -288], [86, -296], [98, -296], 6),
    [130, -296], [134, -284], [166, -284], [170, -296],
    ...curve([202, -296], [214, -296], [222, -288], [222, -276], 6),
    [222, -206], [254, -206], [254, -128], [222, -128], [222, -96], [78, -96], [222, -96], [222, -44], [150, -44], [150, -96], [150, -44], [78, -44], [222, -44],
    ...curve([222, -r], [222, -8], [214, 0], [202, 0], 6),
    [98, 0], [202, 0],
  ];
}

/** Tech: a laptop with a code tag, which hangs from the edges of the screen. */
export function laptop(): Point[] {
  const [left, right, top, y] = [54, 246, -176, -105];
  const corner = (x: number, from: number) => arc(x, top + 14, 14, 14, from, from + TAU / 4, 9);
  return [
    [38, 0], [20, -18], [left, -18], [left, y],
    ...there([[90, y], [118, y - 32], [90, y], [118, y + 32]]),
    [left, y],
    ...corner(left + 14, TAU / 2),
    ...corner(right - 14, TAU * 0.75),
    [right, y],
    ...there([[210, y], [182, y - 32], [210, y], [182, y + 32]]),
    [right, y], [right, -18],
    ...there([[137, -18], [163, y - 42]]),
    [280, -18], [20, -18], [280, -18], [262, 0], [38, 0], [262, 0],
  ];
}
