// Original pixel art, built as SVG data URLs: nothing to download and sharp at any size.

/** x, y, width, height, colour, in art pixels. */
type Block = [number, number, number, number, string];

function svg(width: number, height: number, scale: number, blocks: Block[]) {
  const rects = blocks
    .map(
      ([x, y, w, h, fill]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`,
    )
    .join("");
  const source =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" ` +
    `width="${width * scale}" height="${height * scale}" shape-rendering="crispEdges">${rects}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(source)}`;
}

interface Look {
  background: string;
  skin: string;
  hair: string;
  shirt: string;
  long?: boolean;
  glasses?: boolean;
}

function face({ background, skin, hair, shirt, long, glasses }: Look) {
  const blocks: Block[] = [[0, 0, 16, 16, background]];
  if (long) blocks.push([3, 3, 10, 11, hair]);
  blocks.push(
    [2, 13, 12, 3, shirt],
    [4, 12, 8, 1, shirt],
    [7, 11, 2, 2, skin],
    [4, 4, 8, 7, skin],
    [5, 11, 6, 1, skin],
    [4, 2, 8, 2, hair],
    [3, 3, 1, 4, hair],
    [12, 3, 1, 4, hair],
    [4, 4, 3, 1, hair],
    [6, 7, 1, 1, "#1f2430"],
    [9, 7, 1, 1, "#1f2430"],
    [7, 9, 2, 1, "#a4483f"],
  );
  if (glasses) {
    // Just the sides and bridge: a full frame turns into a visor at this size.
    const frame = "#5b6270";
    blocks.push([5, 7, 1, 1, frame], [7, 7, 2, 1, frame], [10, 7, 1, 1, frame]);
  }
  return svg(16, 16, 16, blocks);
}

const looks: Record<string, Look> = {
  samir: {
    background: "#9ec9e8",
    skin: "#c98e66",
    hair: "#1d1a1a",
    shirt: "#2f4a7a",
    glasses: true,
  },
  aasha: {
    background: "#f4c6d7",
    skin: "#d9a07a",
    hair: "#2a1c18",
    shirt: "#7b4fa0",
    long: true,
  },
  bibek: { background: "#c7e3b1", skin: "#b97e58", hair: "#3a2a20", shirt: "#d9772f" },
  nisha: {
    background: "#ffe0a3",
    skin: "#e0ab84",
    hair: "#1d1a1a",
    shirt: "#1f8a7a",
    long: true,
    glasses: true,
  },
  prakash: { background: "#d3cdf2", skin: "#c58a62", hair: "#14100f", shirt: "#3d8b4f" },
  sunita: {
    background: "#bfe6e0",
    skin: "#d39a72",
    hair: "#5a3322",
    shirt: "#c2414b",
    long: true,
  },
  rohan: {
    background: "#f2c2a8",
    skin: "#a9714f",
    hair: "#1d1a1a",
    shirt: "#4a5568",
    glasses: true,
  },
};

export const avatars = {
  samir: face(looks.samir!),
  aasha: face(looks.aasha!),
  bibek: face(looks.bibek!),
  nisha: face(looks.nisha!),
  prakash: face(looks.prakash!),
  sunita: face(looks.sunita!),
  rohan: face(looks.rohan!),
};

/** A stepped mountain with a snow cap, its peak centred on `x`. */
function peak(x: number, base: number, height: number, rock: string): Block[] {
  return Array.from({ length: height }, (_, row): Block => {
    const y = base - height + row;
    return [x - row - 1, y, row * 2 + 2, 1, row < height / 3 ? "#f5f7fb" : rock];
  });
}

const logoArt: Record<string, Block[]> = {
  himal: [
    [0, 0, 16, 16, "#1f3a63"],
    [11, 2, 3, 3, "#ffc857"],
    ...peak(6, 13, 8, "#7f9cc4"),
    ...peak(11, 13, 5, "#5c789f"),
    [0, 13, 16, 3, "#c2414b"],
  ],
  // A terminal prompt and cursor.
  soft: [
    [0, 0, 16, 16, "#14202b"],
    [3, 4, 2, 2, "#5ee0a0"],
    [5, 6, 2, 2, "#5ee0a0"],
    [7, 8, 2, 2, "#5ee0a0"],
    [5, 10, 2, 2, "#5ee0a0"],
    [3, 12, 2, 2, "#5ee0a0"],
    [10, 12, 4, 2, "#f5f7fb"],
  ],
};

export const logos = {
  himal: svg(16, 16, 16, logoArt.himal!),
  soft: svg(16, 16, 16, logoArt.soft!),
};

/** A small person standing with their feet on `ground`. */
const figure = (x: number, ground: number, shirt: string, skin: string): Block[] => [
  [x + 1, ground - 12, 4, 1, "#1d1a1a"],
  [x + 1, ground - 11, 4, 3, skin],
  [x, ground - 8, 6, 5, shirt],
  [x + 1, ground - 3, 1, 3, "#2b2f3a"],
  [x + 4, ground - 3, 1, 3, "#2b2f3a"],
];

const star = (x: number, y: number): Block => [x, y, 1, 1, "#fff4c2"];

export const pictures = {
  // A rocket launch over hills, for a product release.
  release: svg(64, 32, 10, [
    [0, 0, 64, 32, "#1b2147"],
    star(6, 4),
    star(14, 11),
    star(22, 3),
    star(45, 6),
    star(55, 13),
    star(58, 3),
    [31, 4, 2, 2, "#c2414b"],
    [30, 6, 4, 2, "#c2414b"],
    [29, 8, 6, 12, "#eef1f7"],
    [31, 11, 2, 3, "#4aa3df"],
    [27, 16, 2, 6, "#c2414b"],
    [35, 16, 2, 6, "#c2414b"],
    [30, 20, 4, 3, "#ffc857"],
    [31, 23, 2, 3, "#ff8c42"],
    [24, 26, 16, 2, "#d7dbe6"],
    [20, 28, 24, 1, "#b9bfd0"],
    [0, 28, 20, 4, "#2f6b4f"],
    [44, 27, 20, 5, "#2f6b4f"],
    [0, 29, 64, 3, "#25543f"],
  ]),
  // A team in front of the mountains, for a hiring post.
  hiring: svg(64, 32, 10, [
    [0, 0, 64, 32, "#aedcf2"],
    [51, 3, 6, 6, "#ffc857"],
    ...peak(18, 26, 18, "#6f86ab"),
    ...peak(44, 26, 14, "#8aa0c2"),
    [0, 26, 64, 6, "#6fae5c"],
    ...figure(12, 29, "#2f4a7a", "#c98e66"),
    ...figure(24, 29, "#7b4fa0", "#d9a07a"),
    ...figure(36, 29, "#d9772f", "#b97e58"),
    // An empty place for the next hire.
    [49, 19, 4, 1, "#f5f7fb"],
    [52, 20, 1, 2, "#f5f7fb"],
    [50, 22, 3, 1, "#f5f7fb"],
    [50, 23, 1, 2, "#f5f7fb"],
    [50, 27, 1, 1, "#f5f7fb"],
  ]),
  // A one-page CV on a desk.
  cv: svg(64, 32, 10, [
    [0, 0, 64, 32, "#e9c79a"],
    [20, 2, 24, 30, "#ffffff"],
    [23, 5, 6, 6, "#4aa3df"],
    [31, 6, 10, 2, "#2b2f3a"],
    [31, 9, 7, 1, "#9aa1ad"],
    [23, 14, 18, 1, "#9aa1ad"],
    [23, 17, 14, 1, "#9aa1ad"],
    [23, 20, 16, 1, "#9aa1ad"],
    [23, 24, 8, 2, "#1f8a7a"],
    [33, 24, 8, 2, "#1f8a7a"],
    [23, 28, 18, 1, "#9aa1ad"],
    [8, 18, 8, 9, "#c2414b"],
    [16, 20, 2, 4, "#c2414b"],
    [9, 19, 6, 2, "#5a3322"],
    [50, 6, 2, 18, "#2f4a7a"],
    [50, 24, 2, 2, "#1d1a1a"],
  ]),
};

/** Nepal's two stacked pennants: crimson with a blue border, the moon above and the sun below. */
function nepalFlag() {
  // How wide the flag is on each row, from the pole outwards.
  const widths = [2, 3, 5, 6, 8, 9, 11, 12, 12, 6, 7, 8, 9, 11, 13, 13];
  const inside = (x: number, y: number) => x >= 0 && x < (widths[y] ?? 0);
  const cells = widths.flatMap((width, y) =>
    Array.from({ length: width }, (_, x): Block => {
      // A cell that touches the outside belongs to the border.
      const edge = [-1, 0, 1].some((dx) => [-1, 0, 1].some((dy) => !inside(x + dx, y + dy)));
      return [x, y, 1, 1, edge ? "#003893" : "#dc143c"];
    }),
  );
  const white = "#ffffff";
  return svg(13, 16, 2, [
    ...cells,
    // Crescent moon.
    [2, 4, 1, 1, white],
    [5, 4, 1, 1, white],
    [2, 5, 4, 1, white],
    [3, 6, 2, 1, white],
    // Sun.
    [3, 10, 2, 4, white],
    [2, 11, 4, 2, white],
  ]);
}

export const appLogo = nepalFlag();

const SKIES = [
  // Dawn, noon, dusk and night.
  { sky: ["#f9c6a8", "#fbdcb4"], sun: "#fff0b3", far: "#9d86a8", near: "#6c5b86", land: "#4c6b58" },
  { sky: ["#8fcdee", "#c3e6f6"], sun: "#ffd45c", far: "#8aa3c4", near: "#5d769e", land: "#63a256" },
  { sky: ["#c8649a", "#f29a7a"], sun: "#ffd98a", far: "#80548c", near: "#53386b", land: "#33334f" },
  { sky: ["#141b3d", "#253163"], sun: "#eef1f7", far: "#47558a", near: "#2e3963", land: "#17323a" },
];

type Random = (min: number, max: number) => number;

/** A small seeded random generator (FNV-1a hash, then xorshift). */
export function seeded(seed: string): Random {
  let state = 2166136261;
  for (const char of seed) state = Math.imul(state ^ char.charCodeAt(0), 16777619);
  return (min, max) => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return min + ((state >>> 0) % (max - min + 1));
  };
}

// Covers are 128 x 32. The profile photo hides the lower left and narrow screens crop the sides,
// so the subject of each scene sits between x = 50 and x = 105.

function sky(random: Random) {
  const look = SKIES[random(0, SKIES.length - 1)]!;
  const night = look === SKIES[3];
  const blocks: Block[] = [
    [0, 0, 128, 32, look.sky[0]!],
    [0, 14, 128, 18, look.sky[1]!],
  ];
  if (night) for (let i = 0; i < 24; i++) blocks.push(star(random(0, 127), random(0, 14)));
  const x = random(70, 100);
  const y = random(2, 5);
  blocks.push([x + 1, y, 4, 6, look.sun], [x, y + 1, 6, 4, look.sun]);
  return { look, night, blocks };
}

const pine = (x: number, top: number): Block[] => [
  [x + 1, top, 1, 1, "#1f4d3a"],
  [x, top + 1, 3, 2, "#1f4d3a"],
  [x - 1, top + 3, 5, 2, "#1f4d3a"],
  [x + 1, top + 5, 1, 1, "#4a3426"],
];

function mountains(random: Random) {
  const { look, blocks } = sky(random);
  for (let x = random(0, 12); x < 140; x += random(18, 30))
    blocks.push(...peak(x, 27, random(10, 22), look.far));
  for (let x = random(4, 24); x < 140; x += random(34, 52))
    blocks.push(...peak(x, 27, random(8, 14), look.near));
  blocks.push([0, 26, 128, 6, look.land]);
  if (random(0, 1)) {
    blocks.push([0, 28, 128, 4, "#3f7fb0"]);
    for (let i = 0; i < 14; i++) blocks.push([random(0, 122), random(28, 31), 4, 1, "#8cc4e0"]);
  }
  for (let x = random(0, 8); x < 126; x += random(4, 16)) blocks.push(...pine(x, random(21, 24)));
  return blocks;
}

function city(random: Random) {
  const { night, blocks } = sky(random);
  const walls = ["#4a5578", "#8b5e6b", "#556b7a", "#6d5a8c", "#a0705a"];
  for (let x = 0; x < 128;) {
    const width = random(7, 13);
    const top = random(7, 20);
    blocks.push([x, top, width, 29 - top, walls[random(0, walls.length - 1)]!]);
    // A water tank on the roof, a common sight in Kathmandu.
    if (random(0, 2) === 0) blocks.push([x + 2, top - 2, 3, 2, "#2b2f3a"]);
    for (let wy = top + 2; wy < 26; wy += 4)
      for (let wx = x + 2; wx < x + width - 2; wx += 3) {
        const lit = night ? random(0, 2) > 0 : random(0, 4) === 0;
        blocks.push([wx, wy, 1, 2, lit ? "#ffd76a" : "#c9e4f2"]);
      }
    x += width + random(0, 2);
  }
  blocks.push([0, 28, 128, 4, "#2b2f3a"]);
  for (let x = 2; x < 128; x += 10) blocks.push([x, 30, 4, 1, "#e9c95a"]);
  // A taxi.
  const car = random(55, 90);
  blocks.push([car + 2, 26, 6, 2, "#c9e4f2"], [car, 28, 11, 2, "#f2b632"]);
  blocks.push([car + 1, 30, 2, 1, "#14100f"], [car + 8, 30, 2, 1, "#14100f"]);
  return blocks;
}

function village(random: Random) {
  const { look, blocks } = sky(random);
  blocks.push(...peak(random(20, 45), 22, random(14, 18), look.far));
  blocks.push(...peak(random(80, 110), 22, random(12, 17), look.far));
  // Terraced fields.
  const terraces = ["#8fbf5f", "#6fa34c", "#b9b455", "#5c8f43"];
  terraces.forEach((fill, i) => blocks.push([0, 20 + i * 3, 128, 3, fill]));
  const roofs = ["#b5443c", "#8a3b2e", "#3f6f8f"];
  for (let x = 48; x < 104; x += random(17, 21)) {
    const y = random(18, 22);
    const roof = roofs[random(0, roofs.length - 1)]!;
    blocks.push([x + 2, y, 8, 1, roof], [x + 1, y + 1, 10, 1, roof], [x, y + 2, 12, 2, roof]);
    blocks.push([x + 1, y + 4, 10, 6, "#f1dcc0"], [x + 5, y + 6, 2, 4, "#5a3322"]);
    blocks.push([x + 2, y + 5, 2, 2, "#3f5f8a"], [x + 8, y + 5, 2, 2, "#3f5f8a"]);
  }
  // A string of prayer flags.
  const flags = ["#2f6fd0", "#f5f7fb", "#d4333f", "#2f9e57", "#f2c230"];
  for (let i = 0; i < 16; i++) {
    const x = 46 + i * 4;
    const y = 10 + Math.round(Math.abs(i - 8) / -2) + 4;
    blocks.push([x, y, 4, 1, "#5a4a3a"], [x + 1, y + 1, 2, 3, flags[i % flags.length]!]);
  }
  for (const x of [8, 30, 112, 121]) blocks.push(...pine(x, random(17, 22)));
  return blocks;
}

function banner(random: Random, companyId: string) {
  const art = logoArt[companyId]!;
  const background = art[0]![4];
  const blocks: Block[] = [[0, 0, 128, 32, background]];
  for (let i = 0; i < 60; i++)
    blocks.push([random(0, 126), random(0, 30), 2, 2, "rgba(255,255,255,0.18)"]);
  blocks.push([61, 2, 28, 28, "#f5f7fb"]);
  // The logo, one and a half times its own size.
  for (const [x, y, w, h, fill] of art)
    blocks.push([63 + x * 1.5, 4 + y * 1.5, w * 1.5, h * 1.5, fill]);
  return blocks;
}

/** The person in a park with their dog. */
function walk(random: Random, look: Look) {
  const { blocks } = sky(random);
  blocks.push([0, 24, 128, 8, "#6fae5c"], [0, 29, 128, 3, "#c9a878"]);
  for (const x of [10, 40, 110, 122]) blocks.push(...pine(x, random(17, 20)));
  const { skin, hair, shirt, long, glasses } = look;
  const x = random(56, 64);
  if (long) blocks.push([x, 8, 10, 10, hair]);
  blocks.push(
    [x + 1, 6, 8, 3, hair],
    [x + 2, 9, 6, 6, skin],
    [x + 1, 8, 1, 3, hair],
    [x + 8, 8, 1, 3, hair],
    [x + 3, 11, 1, 1, "#1f2430"],
    [x + 6, 11, 1, 1, "#1f2430"],
    [x + 4, 13, 2, 1, "#a4483f"],
    [x + 1, 15, 8, 7, shirt],
    [x - 1, 15, 2, 6, shirt],
    [x - 1, 21, 2, 1, skin],
    [x + 9, 15, 3, 2, shirt],
    [x + 12, 16, 2, 2, skin],
    [x + 2, 22, 2, 7, "#2b2f3a"],
    [x + 6, 22, 2, 7, "#2b2f3a"],
    [x + 1, 29, 3, 1, "#14100f"],
    [x + 6, 29, 3, 1, "#14100f"],
  );
  if (glasses) blocks.push([x + 4, 11, 2, 1, "#5b6270"]);

  const coats = [
    ["#c98a45", "#8a5a2b"],
    ["#f1e6d2", "#b9976c"],
    ["#3a3330", "#1d1a1a"],
  ];
  const [fur, dark] = coats[random(0, coats.length - 1)]! as [string, string];
  const d = x + 22;
  // Lead, then the dog: ears, head, body, legs and tail.
  for (let i = 0; i < 8; i++) blocks.push([x + 14 + i, 17 + i / 2, 1, 1, "#d4333f"]);
  blocks.push(
    [d - 1, 18, 2, 4, dark],
    [d, 19, 7, 6, fur],
    [d + 6, 18, 2, 4, dark],
    [d + 1, 21, 1, 1, "#14100f"],
    [d + 4, 21, 1, 1, "#14100f"],
    [d + 2, 23, 2, 1, "#14100f"],
    [d + 1, 25, 5, 1, "#d4333f"],
    [d + 3, 24, 10, 5, fur],
    [d + 3, 29, 2, 1, dark],
    [d + 10, 29, 2, 1, dark],
    [d + 13, 21, 2, 4, fur],
    [d + 14, 19, 2, 3, dark],
  );
  return blocks;
}

const covers = new Map<string, string>();

/**
 * The cover for someone who has not uploaded one: a scene picked at random from their id,
 * so it differs between people and stays the same for each.
 */
export function coverFor(userId: string, companyId?: string) {
  const key = `${userId}:${companyId ?? ""}`;
  let picture = covers.get(key);
  if (picture) return picture;

  // The "#39" is a reshuffle that gives the sample people every kind of scene.
  const random = seeded(`${userId}#39`);
  const look = looks[userId];
  const scenes = [() => mountains(random), () => city(random), () => village(random)];
  if (look) scenes.push(() => walk(random, look));
  if (companyId && logoArt[companyId]) scenes.push(() => banner(random, companyId));
  picture = svg(128, 32, 8, scenes[random(0, scenes.length - 1)]!());
  covers.set(key, picture);
  return picture;
}

/** An uploaded cover. Older demo data stored a drawn one (SVG), which is replaced by the above. */
export const ownCover = (cover: string | null) =>
  cover && !cover.startsWith("data:image/svg") ? cover : null;
