import { useId, type ReactNode } from "react";

// The dataset has no photos, but it has only 46 kinds of dish. So each one is drawn
// here, seen from above: a vessel, and the food in it. The drawing area is 120 x 120.

type Draw = (rand: () => number) => ReactNode;
const C = 60;

export function DishArt({ name, className = "" }: { name: string; className?: string }) {
  const kind = name.split(" (")[0]!; // "Idli Sambar (Large)" is drawn like "Idli Sambar".
  const draw =
    DISHES[kind] ??
    (() => (
      <Bowl fill="#d9822b">
        {leaves([
          [50, 52],
          [70, 66],
        ])}
      </Bowl>
    ));
  return (
    <svg viewBox="0 0 120 120" aria-hidden className={`shrink-0 ${className}`}>
      {draw(randomFrom(kind))}
    </svg>
  );
}

/** Always the same numbers for the same name, so a dish looks the same everywhere. */
function randomFrom(text: string) {
  let state = [...text].reduce((sum, letter) => Math.imul(sum ^ letter.charCodeAt(0), 16777619), 2166136261);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const n = (value: number) => Math.round(value * 10) / 10;

/** Points spread evenly over a circle, like food on a plate. */
function spread(rand: () => number, count: number, radius: number, cx = C, cy = C): [number, number][] {
  const turn = rand() * 6;
  return Array.from({ length: count }, (_, i) => {
    const distance = radius * Math.sqrt((i + 0.5) / count);
    const angle = turn + i * 2.4 + (rand() - 0.5) * 0.5;
    return [n(cx + distance * Math.cos(angle)), n(cy + distance * Math.sin(angle))];
  });
}

/* ---------- Vessels ---------- */

function Steel({ children }: { children?: ReactNode }) {
  return (
    <>
      <circle cx={C} cy={C} r="58" fill="#a9b7bc" />
      <circle cx={C} cy={C} r="56.5" fill="#dbe3e5" />
      <circle cx={C} cy={C} r="47" fill="#b7c4c8" />
      <circle cx={C} cy={C} r="45.5" fill="#eef2f3" />
      <path
        d="M17 41A47 47 0 0 1 41 17M103 79a47 47 0 0 1-24 24"
        stroke="#fff"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
      {children}
    </>
  );
}

/** A deep bowl filled to the edge. */
function Bowl({ fill, clay, children }: { fill: string; clay?: boolean; children?: ReactNode }) {
  const clip = useId();
  const [edge, rim, inner] = clay ? ["#83391d", "#bd6238", "#6d2c14"] : ["#a9b7bc", "#dbe3e5", "#87969b"];
  return (
    <>
      <clipPath id={clip}>
        <circle cx={C} cy={C} r="46" />
      </clipPath>
      <circle cx={C} cy={C} r="58" fill={edge} />
      <circle cx={C} cy={C} r="56.5" fill={rim} />
      <circle cx={C} cy={C} r="48.5" fill={inner} />
      <path
        d="M15 42A49 49 0 0 1 42 15"
        stroke="#fff"
        strokeOpacity={clay ? 0.35 : 1}
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
      <g clipPath={`url(#${clip})`}>
        <circle cx={C} cy={C} r="46" fill={fill} />
        {children}
      </g>
    </>
  );
}

function BananaLeaf({ children }: { children?: ReactNode }) {
  return (
    <Steel>
      <circle cx={C} cy={C} r="45" fill="#3d9a57" />
      <path
        d="M19 78 101 42M30 73 20 52M43 67 30 34M56 62 46 19M69 56 66 16M82 50 83 23M38 69 42 98M52 64 60 103M65 58 78 100M78 52 93 88M90 47 102 70"
        stroke="#59b272"
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      />
      {children}
    </Steel>
  );
}

/** The pressed-leaf plate of street stalls. */
function LeafPlate({ children }: { children?: ReactNode }) {
  const pleats = Array.from({ length: 28 }, (_, i) => {
    const angle = (i * Math.PI) / 14;
    const [x, y] = [Math.cos(angle), Math.sin(angle)];
    return `M${n(C + 43 * x)} ${n(C + 43 * y)}L${n(C + 56 * x)} ${n(C + 56 * y)}`;
  }).join("");
  return (
    <>
      <circle
        cx={C}
        cy={C}
        r="55"
        fill="#a8843f"
        stroke="#a8843f"
        strokeWidth="6"
        strokeDasharray="9.4 3"
        strokeLinecap="round"
      />
      <path d={pleats} stroke="#876628" strokeWidth="1.6" />
      <circle cx={C} cy={C} r="43" fill="#c9a660" />
      <path
        d="M60 18v84M60 40 34 26M60 40l26-14M60 66 26 52M60 66l34-14M60 92 32 78M60 92l28-14"
        stroke="#b79049"
        strokeWidth="1.6"
        fill="none"
      />
      {children}
    </>
  );
}

/** A small bowl on the plate, for chutney or sambar. */
function Katori({
  x,
  y,
  r = 11,
  fill,
  children,
}: {
  x: number;
  y: number;
  r?: number;
  fill: string;
  children?: ReactNode;
}) {
  return (
    <>
      <circle cx={x} cy={y + 1.2} r={r + 2.4} fill="#7f8e93" />
      <circle cx={x} cy={y} r={r + 2} fill="#e6ecee" />
      <circle cx={x} cy={y} r={r} fill={fill} />
      {children}
    </>
  );
}

/* ---------- Food ---------- */

function leaves(points: [number, number][], colour = "#2f8a3e") {
  return points.map(([x, y], i) => (
    <g key={`leaf${i}`} fill={colour} transform={`translate(${x} ${y}) rotate(${(i * 73) % 360})`}>
      <path d="M0 4C-6 3-7-2-3-3-3-7 3-7 3-3 7-2 6 3 0 4" />
      <path d="M0 6V-3" stroke="#1f6a2d" strokeWidth="0.9" />
    </g>
  ));
}

/** Rice, puffed rice, sev: many short strokes in a few colours, one path for each colour. */
function grains(
  rand: () => number,
  colours: string[],
  { count = 90, radius = 38, length = 5, width = 2.2, x = C, y = C } = {},
) {
  return colours.map((colour, c) => {
    const d = spread(rand, Math.round(count / colours.length), radius, x, y)
      .map(([px, py]) => {
        const angle = rand() * Math.PI;
        return `M${px} ${py}l${n(length * Math.cos(angle))} ${n(length * Math.sin(angle))}`;
      })
      .join("");
    return <path key={`grain${c}`} d={d} stroke={colour} strokeWidth={width} strokeLinecap="round" />;
  });
}

function dots(rand: () => number, colour: string, count: number, radius: number, size: number, x = C, y = C) {
  return spread(rand, count, radius, x, y).map(([px, py], i) => (
    <circle key={`${colour}${i}`} cx={px} cy={py} r={n(size * (0.75 + rand() * 0.5))} fill={colour} />
  ));
}

/** Oil and light on top of a gravy. */
const gloss = (colour: string) => (
  <g fill={colour} opacity="0.5">
    <ellipse cx="38" cy="40" rx="9" ry="5" transform="rotate(-35 38 40)" />
    <circle cx="86" cy="62" r="3.5" />
    <circle cx="80" cy="84" r="5" />
    <circle cx="34" cy="76" r="4" />
    <circle cx="62" cy="28" r="2.6" />
  </g>
);

const cream = (
  <path
    d="M36 66c0-19 36-27 45-8 7 17-21 27-30 14-6-10 11-18 17-10"
    fill="none"
    stroke="#fff4dc"
    strokeWidth="3.6"
    strokeLinecap="round"
  />
);

function cubes(points: [number, number][], [top, side]: [string, string], size = 14) {
  return points.map(([x, y], i) => (
    <g key={`cube${i}`} transform={`translate(${x} ${y}) rotate(${(i * 37 + 12) % 90})`}>
      <rect x={-size / 2} y={-size / 2 + 2.6} width={size} height={size} rx="2.6" fill={side} />
      <rect x={-size / 2} y={-size / 2} width={size} height={size} rx="2.6" fill={top} />
      <path
        d={`M${-size / 2 + 3} ${-size / 6}h${size - 6}`}
        stroke={side}
        strokeWidth="1.3"
        strokeLinecap="round"
        opacity="0.7"
      />
    </g>
  ));
}
const PANEER: [string, string] = ["#fff3d3", "#e2b873"];

function chunks(points: [number, number][], [top, side]: [string, string], scale = 1) {
  return points.map(([x, y], i) => (
    <g key={`chunk${i}`} transform={`translate(${x} ${y}) rotate(${(i * 67) % 360}) scale(${scale})`}>
      <path d="M-10 2c-1-8 7-12 13-9 7 3 10 9 6 14-5 5-18 5-19-5" fill={side} transform="translate(.6 2)" />
      <path d="M-10 2c-1-8 7-12 13-9 7 3 10 9 6 14-5 5-18 5-19-5" fill={top} />
      <path
        d="M-5-1c2-3 5-4 8-2"
        stroke="#fff"
        strokeOpacity="0.45"
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      />
    </g>
  ));
}

function egg(x: number, y: number, turn = 0) {
  return (
    <g key={`egg${x}`} transform={`translate(${x} ${y}) rotate(${turn})`}>
      <ellipse cy="1.5" rx="12.5" ry="9.5" fill="#c9b58d" />
      <ellipse rx="12.5" ry="9.5" fill="#fffaf0" />
      <circle cx="1.5" r="5.4" fill="#f5b51e" />
      <circle cx="0" cy="-1.6" r="1.5" fill="#fff" opacity="0.7" />
    </g>
  );
}

function balls(points: [number, number][], [colour, dark, light]: [string, string, string], r = 11) {
  return points.map(([x, y], i) => (
    <g key={`ball${i}`}>
      <circle cx={x} cy={y + 2} r={r} fill={dark} />
      <circle cx={x} cy={y} r={r} fill={colour} />
      <ellipse
        cx={x - r * 0.35}
        cy={y - r * 0.4}
        rx={r * 0.32}
        ry={r * 0.2}
        fill={light}
        transform={`rotate(-35 ${x - r * 0.35} ${y - r * 0.4})`}
      />
    </g>
  ));
}

function lemon(x: number, y: number, turn = 20) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <path d="M-10 0a10 10 0 0 0 20 0z" fill="#e2b400" />
      <path d="M-8 0a8 8 0 0 0 16 0z" fill="#fff1a8" />
      <path d="M0 0v7M0 0-5 5.4M0 0l5 5.4" stroke="#e8c53a" strokeWidth="1.2" />
    </g>
  );
}

function onionRings(points: [number, number][]) {
  return points.map(([x, y], i) => (
    <g key={`onion${i}`} fill="none" stroke="#c2527f">
      <ellipse cx={x} cy={y} rx="7.5" ry="5.5" strokeWidth="2.2" transform={`rotate(${i * 50} ${x} ${y})`} />
      <ellipse
        cx={x}
        cy={y}
        rx="4"
        ry="2.6"
        stroke="#e6a5bf"
        strokeWidth="1.5"
        transform={`rotate(${i * 50} ${x} ${y})`}
      />
    </g>
  ));
}

function bun(x: number, y: number, r = 17) {
  return (
    <g key={`bun${x}${y}`}>
      <rect x={x - r} y={y - r + 2.5} width={r * 2} height={r * 2} rx={r * 0.62} fill="#9c5a1c" />
      <rect x={x - r} y={y - r} width={r * 2} height={r * 2} rx={r * 0.62} fill="#d8913f" />
      <rect x={x - r * 0.72} y={y - r * 0.76} width={r * 1.44} height={r * 1.3} rx={r * 0.5} fill="#e7aa5a" />
      <path
        d={`M${x - r * 0.4} ${y - r * 0.45}q${r * 0.4} ${-r * 0.25} ${r * 0.8} 0`}
        stroke="#fbdca6"
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />
    </g>
  );
}

/** A long crisp roll, wider than its plate. `inside` is the colour of the filling. */
function dosa(inside: string, spots: string) {
  return (
    <BananaLeaf>
      <Katori x={40} y={35} r={10.5} fill="#fbf7ea">
        {dots(randomFrom("chutney"), "#4a8b3c", 5, 6, 1.1, 40, 35)}
      </Katori>
      <Katori x={68} y={28} r={10.5} fill="#d2691e">
        {dots(randomFrom("sambar"), "#f0b45a", 4, 6, 1.5, 68, 28)}
      </Katori>
      <g transform="rotate(-14 60 70)">
        <path d="M7 60q-4 14 2 29l100-3q5-13 1-27z" fill="#8f4b0d" />
        <path d="M7 56q-4 14 2 29l100-3q5-13 1-27z" fill="#e09a3a" />
        <path
          d="M12 60q48-5 94 0M14 80q46 3 90-2"
          stroke="#f6c878"
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="none"
        />
        {[20, 31, 44, 55, 68, 79, 92].map((x, i) => (
          <ellipse key={x} cx={x} cy={i % 2 ? 66 : 74} rx={i % 3 ? 6 : 4} ry="3" fill={spots} opacity="0.75" />
        ))}
        <ellipse cx="109" cy="68.5" rx="4.6" ry="12" fill="#8f4b0d" />
        <ellipse cx="109" cy="68.5" rx="3.4" ry="9.6" fill={inside} />
      </g>
    </BananaLeaf>
  );
}

function curry(fill: string, shine: string, ...food: ReactNode[]): ReactNode {
  return (
    <Bowl fill={fill}>
      {gloss(shine)}
      {food}
    </Bowl>
  );
}

function biryani(rand: () => number, food: ReactNode) {
  return (
    <Bowl clay fill="#e8b04a">
      {grains(rand, ["#f7dd94", "#fff6df", "#dd8a22", "#f1c65b"], { count: 170, radius: 46, length: 6.5, width: 2.5 })}
      {food}
      {leaves([
        [38, 34],
        [83, 45],
        [45, 86],
      ])}
    </Bowl>
  );
}

function friedRice(rand: () => number, colours: string[], food: ReactNode) {
  return (
    <Steel>
      <circle cx={C} cy={C} r="40" fill={colours[0]} />
      {grains(rand, colours, { count: 140, radius: 38, length: 5.5, width: 2.4 })}
      {food}
    </Steel>
  );
}

const CORNERS: [number, number][] = [
  [42, 44],
  [74, 38],
  [82, 68],
  [52, 78],
  [62, 56],
];

const DISHES: Record<string, Draw> = {
  /* South Indian */
  "Masala Dosa": () => dosa("#f4d05a", "#b96d1d"),
  "Mysore Masala Dosa": () => dosa("#c23a1c", "#c4401f"),
  "Idli Sambar": () => (
    <BananaLeaf>
      {[
        [42, 46],
        [70, 38],
        [49, 74],
      ].map(([x, y]) => (
        <g key={x}>
          <circle cx={x} cy={y! + 2.4} r="15.5" fill="#cfc8b6" />
          <circle cx={x} cy={y} r="15.5" fill="#fffdf6" />
          <circle cx={x} cy={y} r="10" fill="#f4efe1" />
        </g>
      ))}
      <Katori x={81} y={70} r={14} fill="#d2691e">
        {dots(randomFrom("s"), "#f2b75c", 6, 9, 1.8, 81, 70)}
        {leaves([[84, 67]])}
      </Katori>
    </BananaLeaf>
  ),
  "Medu Vada": () => (
    <BananaLeaf>
      {[
        [44, 42],
        [77, 47],
        [50, 76],
      ].map(([x, y]) => (
        <g key={x} fill="none">
          <circle cx={x} cy={y! + 2.4} r="10.5" stroke="#84450f" strokeWidth="12" />
          <circle cx={x} cy={y} r="10.5" stroke="#c97b2a" strokeWidth="12" />
          <circle
            cx={x}
            cy={y}
            r="11.5"
            stroke="#e5a352"
            strokeWidth="3.4"
            strokeDasharray="7 5"
            strokeLinecap="round"
          />
        </g>
      ))}
      <Katori x={82} y={79} r={11} fill="#fbf7ea">
        {dots(randomFrom("c"), "#4a8b3c", 5, 7, 1.2, 82, 79)}
      </Katori>
    </BananaLeaf>
  ),
  "Rava Upma": (rand) => (
    <BananaLeaf>
      <circle cx={C} cy="63" r="34" fill="#c9a85b" />
      <circle cx={C} cy={C} r="34" fill="#f5e2ab" />
      {grains(rand, ["#fff3cc", "#e8c97c"], { count: 60, radius: 31, length: 2.4, width: 2.8 })}
      {dots(rand, "#e0702c", 7, 26, 2.6)}
      {dots(rand, "#59a043", 8, 28, 2.4)}
      {leaves([
        [52, 48],
        [72, 68],
      ])}
    </BananaLeaf>
  ),
  "Lemon Rice": (rand) =>
    friedRice(
      rand,
      ["#f3c832", "#ffe67c", "#fdf3b8"],
      [
        <g key="nuts">{dots(rand, "#a8602a", 9, 30, 3)}</g>,
        <g key="chilli" stroke="#c4261d" strokeWidth="3.6" strokeLinecap="round">
          <path d="m46 42 12 5M76 74l5-10" />
        </g>,
        <g key="curry">
          {leaves(
            [
              [72, 46],
              [44, 70],
            ],
            "#2d7a3a",
          )}
        </g>,
        <g key="lemon">{lemon(62, 82, 10)}</g>,
      ],
    ),
  "Chettinad Chicken": () =>
    curry(
      "#6e2a12",
      "#a3522a",
      chunks(CORNERS, ["#a85528", "#4a1808"], 1.05),
      leaves(
        [
          [60, 42],
          [40, 64],
          [72, 82],
        ],
        "#2d7a3a",
      ),
    ),

  /* Chinese */
  "Veg Manchurian": () =>
    curry(
      "#5f2713",
      "#97502c",
      balls(
        [
          [43, 43],
          [72, 38],
          [84, 63],
          [60, 63],
          [40, 72],
          [66, 87],
        ],
        ["#97481d", "#431705", "#d98a52"],
        11.5,
      ),
      <g key="spring" stroke="#6cb04a" strokeWidth="3.2" strokeLinecap="round">
        <path d="m52 50 5-3M76 52l5 3M50 60l3 5M74 74l5-3M54 78l3-4" />
      </g>,
    ),
  "Chilli Paneer": () =>
    curry(
      "#9c2c14",
      "#cf5f34",
      cubes(CORNERS, ["#ffe9bd", "#cf8a3f"], 15),
      <g key="peppers" strokeWidth="5" strokeLinecap="round" fill="none">
        <path d="M57 38q5-5 9 0M36 60q-1 7 5 9" stroke="#4f9e3b" />
        <path d="M66 74q7 3 10-3M84 50q4 3 2 8" stroke="#e2412a" />
      </g>,
    ),
  "Kung Pao Chicken": (rand) =>
    curry(
      "#7d2710",
      "#c0592d",
      chunks(CORNERS, ["#c06a30", "#5b1c08"], 0.95),
      <g key="nuts">{dots(rand, "#f0cb85", 9, 36, 3.2)}</g>,
      <g key="chilli" stroke="#e02d1b" strokeWidth="4" strokeLinecap="round">
        <path d="m56 36 8-5M36 58l3 9M70 84l9-3" />
      </g>,
    ),
  "Schezwan Fried Rice": (rand) =>
    friedRice(
      rand,
      ["#d5552a", "#f08c4b", "#ffc48a"],
      [
        <g key="veg">
          {dots(rand, "#5aa044", 10, 32, 2.8)}
          {dots(rand, "#b81f16", 7, 28, 2.6)}
        </g>,
        <g key="onion" stroke="#7fbf57" strokeWidth="3.4" strokeLinecap="round">
          <path d="m44 46 5-2M70 42l4 4M52 76l5 2M76 68l4-3" />
        </g>,
      ],
    ),
  "Egg Fried Rice": (rand) =>
    friedRice(
      rand,
      ["#ecc877", "#fff2cf", "#d9a549"],
      [
        <g key="egg" fill="#ffd23e">
          {spread(rand, 9, 31).map(([x, y], i) => (
            <rect
              key={i}
              x={x - 5}
              y={y - 3.4}
              width="10"
              height="6.8"
              rx="3"
              transform={`rotate(${i * 41} ${x} ${y})`}
            />
          ))}
        </g>,
        <g key="veg">
          {dots(rand, "#5aa044", 9, 32, 2.5)}
          {dots(rand, "#e0702c", 7, 30, 2.5)}
        </g>,
      ],
    ),
  "Veg Hakka Noodles": (rand) => {
    const strands = (count: number) =>
      spread(rand, count, 25)
        .map(
          ([x, y]) =>
            `M${n(x - 15)} ${y}q${n(7 + rand() * 8)} ${n(-20 + rand() * 8)} ${n(20 + rand() * 8)} ${n(rand() * 10)}t${n(8 - rand() * 14)} 12`,
        )
        .join("");
    return (
      <Bowl fill="#8a4a16">
        <g fill="none" strokeLinecap="round">
          <path d={strands(20)} stroke="#a8611f" strokeWidth="5" />
          <path d={strands(18)} stroke="#e2a24a" strokeWidth="3.6" />
          <path d={strands(12)} stroke="#f6cd83" strokeWidth="3" />
          <path d="m40 44 9 5M70 36l8 6M80 66l-4 9M50 80l9-4" stroke="#5aa044" strokeWidth="4" />
          <path d="m54 40 7 7M38 66l7 5M72 78l8 2" stroke="#e0702c" strokeWidth="4" />
        </g>
      </Bowl>
    );
  },

  /* Biryani */
  "Hyderabadi Chicken Biryani": (rand) =>
    biryani(
      rand,
      chunks(
        [
          [46, 50],
          [75, 44],
          [64, 74],
        ],
        ["#b5602a", "#6a2a0c"],
        1.35,
      ),
    ),
  "Mutton Biryani": (rand) =>
    biryani(
      rand,
      chunks(
        [
          [46, 48],
          [76, 52],
          [56, 76],
        ],
        ["#8a3d1d", "#421505"],
        1.3,
      ),
    ),
  "Paneer Biryani": (rand) =>
    biryani(
      rand,
      cubes(
        [
          [44, 47],
          [73, 42],
          [81, 68],
          [54, 74],
        ],
        PANEER,
        16,
      ),
    ),
  "Egg Biryani": (rand) => biryani(rand, [egg(46, 48, -20), egg(76, 58, 35), egg(52, 77, 10)]),
  "Veg Dum Biryani": (rand) =>
    biryani(
      rand,
      <>
        {dots(rand, "#58a03f", 11, 36, 3.4)}
        {dots(rand, "#df6a25", 9, 34, 3.6)}
        {dots(rand, "#fff7e6", 5, 28, 4.4)}
      </>,
    ),

  /* Street food */
  "Pav Bhaji": (rand) => (
    <Steel>
      <Katori x={45} y={54} r={24} fill="#c1431d">
        {dots(rand, "#e27a3d", 9, 19, 2.6, 45, 54)}
        <rect x="38" y="46" width="14" height="11" rx="2.5" fill="#ffe88f" transform="rotate(-14 45 52)" />
        {leaves([
          [56, 64],
          [34, 64],
        ])}
      </Katori>
      {bun(83, 45, 13.5)}
      {bun(77, 76, 13.5)}
      {onionRings([[52, 92]])}
    </Steel>
  ),
  "Vada Pav": () => (
    <LeafPlate>
      <g transform="rotate(-10 60 58)">
        <rect x="27" y="36" width="66" height="52" rx="22" fill="#9c5a1c" />
        <rect x="27" y="33" width="66" height="26" rx="15" fill="#d8913f" />
        <path d="M38 41q20-8 42 0" stroke="#fbdca6" strokeWidth="3" strokeLinecap="round" fill="none" />
        <ellipse cx="60" cy="61" rx="31" ry="13" fill="#b87611" />
        <ellipse cx="60" cy="59.5" rx="30" ry="12" fill="#f0b02d" />
        <path d="M36 64q6 6 12 1t12 2 12-1 11-2" stroke="#3f8f3f" strokeWidth="3.6" fill="none" strokeLinecap="round" />
        <rect x="30" y="68" width="60" height="18" rx="10" fill="#d8913f" />
      </g>
      <path d="M36 96q14-9 30-5" stroke="#4b9440" strokeWidth="5.5" strokeLinecap="round" fill="none" />
    </LeafPlate>
  ),
  Dabeli: (rand) => (
    <LeafPlate>
      {bun(60, 60, 28)}
      <ellipse cx="60" cy="60" rx="21" ry="17" fill="#8e3a17" />
      {grains(rand, ["#f6c945", "#ffdf7c"], { count: 40, radius: 17, length: 5, width: 1.8 })}
      {dots(rand, "#c21f3a", 11, 16, 2.4)}
      {leaves([
        [53, 53],
        [69, 66],
      ])}
    </LeafPlate>
  ),
  "Pani Puri": () => (
    <LeafPlate>
      {[
        [60, 32],
        [85, 48],
        [77, 76],
        [45, 79],
        [34, 50],
        [60, 57],
      ].map(([x, y]) => (
        <g key={`${x}${y}`}>
          <circle cx={x} cy={y! + 2} r="12.5" fill="#94591a" />
          <circle cx={x} cy={y} r="12.5" fill="#e0a144" />
          <path
            d={`M${x! - 8} ${y! - 5}q3-5 8-5`}
            stroke="#fbdc9d"
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx={x! + 1} cy={y! + 1.5} r="6.6" fill="#7d4a12" />
          <circle cx={x! + 1} cy={y! + 2} r="5.6" fill="#7fae3a" />
          <circle cx={x! + 2.6} cy={y! + 0.6} r="1.7" fill="#7a3b17" />
        </g>
      ))}
    </LeafPlate>
  ),
  "Bhel Puri": (rand) => (
    <LeafPlate>
      <circle cx={C} cy={C} r="35" fill="#dcae62" />
      {grains(rand, ["#fff0cd", "#f6d694"], { count: 80, radius: 34, length: 3, width: 4.4 })}
      {grains(rand, ["#f3bf2c"], { count: 34, radius: 30, length: 8, width: 1.8 })}
      {dots(rand, "#d23b24", 8, 29, 2.8)}
      {dots(rand, "#a8325f", 7, 30, 2.4)}
      {leaves([
        [50, 48],
        [74, 58],
        [54, 76],
      ])}
    </LeafPlate>
  ),
  "Chicken Kathi Roll": () => (
    <Steel>
      {[
        [-13, 0],
        [13, 6],
      ].map(([dx, dy]) => (
        <g key={dx} transform={`translate(${dx} ${dy}) rotate(28 60 60)`}>
          <rect x="47" y="23" width="26" height="76" rx="12" fill="#9f6420" />
          <rect x="47" y="20" width="26" height="76" rx="12" fill="#edc07a" />
          <path d="M53 58h6M62 70h7M52 78h5M63 84h5" stroke="#c4853a" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="60" cy="26" rx="12" ry="8" fill="#8f3f19" />
          <path d="m53 25 5 3M61 22l6 4" stroke="#d4854a" strokeWidth="3.4" strokeLinecap="round" />
          <path d="m56 30 8-1" stroke="#5aa044" strokeWidth="3" strokeLinecap="round" />
          <path d="M47 48h26v44q0 4-4 4H51q-4 0-4-4z" fill="#fff" opacity="0.92" />
          <path d="M47 55h26M47 88h26" stroke="#0e5a3c" strokeWidth="2.4" />
        </g>
      ))}
      {lemon(88, 88, -20)}
    </Steel>
  ),

  /* Healthy */
  "Sprouts Chaat": (rand) => (
    <Bowl fill="#8fae4c">
      {dots(rand, "#cfe08a", 40, 43, 4.2)}
      <path
        d={spread(rand, 26, 42)
          .map(([x, y]) => `M${x} ${y}q5-6 9-2`)
          .join("")}
        stroke="#fbfbe6"
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />
      {dots(rand, "#d8402a", 9, 36, 3.6)}
      {dots(rand, "#a8325f", 7, 34, 2.8)}
      {lemon(80, 80, -30)}
    </Bowl>
  ),
  "Paneer Tikka Salad": (rand) => (
    <Bowl fill="#4f8f3a">
      {greens(rand)}
      {cubes(
        [
          [44, 44],
          [74, 42],
          [80, 70],
          [50, 76],
        ],
        ["#f0a04b", "#a5521a"],
        15,
      )}
      {dots(rand, "#d8402a", 6, 34, 4.4)}
      {onionRings([
        [60, 58],
        [34, 62],
      ])}
    </Bowl>
  ),
  "Quinoa Salad": (rand) => (
    <Bowl fill="#d8c489">
      {dots(rand, "#f7ecc6", 60, 45, 2.4)}
      {dots(rand, "#a6643a", 20, 42, 1.8)}
      {dots(rand, "#d8402a", 8, 34, 4.6)}
      {cubes(
        [
          [40, 60],
          [66, 40],
          [74, 76],
        ],
        ["#b9dc8a", "#6ea043"],
        10,
      )}
      {leaves([
        [52, 46],
        [82, 56],
        [54, 80],
        [36, 42],
      ])}
    </Bowl>
  ),
  "Millet Khichdi": (rand) => (
    <Bowl fill="#e0ad3c">
      {dots(rand, "#f7d984", 60, 45, 2.7)}
      {dots(rand, "#c98a1f", 22, 42, 2.2)}
      <ellipse cx="60" cy="60" rx="14" ry="10" fill="#fff0b0" opacity="0.8" />
      {leaves([
        [44, 42],
        [78, 50],
        [54, 82],
      ])}
    </Bowl>
  ),
  "Grilled Chicken Bowl": (rand) => (
    <Bowl fill="#5b9a45">
      {greens(rand)}
      {[0, 1, 2, 3].map((i) => (
        <g key={i} transform={`translate(${36 + i * 13} ${44 + i * 6}) rotate(24)`}>
          <rect x="-6" y="-11" width="13" height="32" rx="6" fill="#8a4a18" />
          <rect x="-6" y="-13" width="13" height="32" rx="6" fill="#dc9a50" />
          <path d="M-4-5h9M-4 3h9M-4 11h9" stroke="#6b310b" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      ))}
      {dots(rand, "#d8402a", 5, 38, 4.2)}
      {egg(80, 38, 20)}
    </Bowl>
  ),

  /* Desserts */
  "Gulab Jamun": () => (
    <Bowl fill="#b5641c">
      {gloss("#eeb25f")}
      {balls(
        [
          [43, 46],
          [73, 41],
          [79, 72],
          [48, 77],
        ],
        ["#7c3411", "#3f1504", "#d98b57"],
        14.5,
      )}
      <g fill="#8cbf4e">
        {[
          [58, 57],
          [62, 62],
          [56, 64],
          [75, 55],
        ].map(([x, y]) => (
          <rect key={x} x={x} y={y} width="5" height="2.6" rx="1.2" transform={`rotate(${x! * 7} ${x} ${y})`} />
        ))}
      </g>
    </Bowl>
  ),
  Rasmalai: (rand) => (
    <Bowl fill="#fbe7a3">
      {[
        [44, 48],
        [76, 45],
        [61, 77],
      ].map(([x, y]) => (
        <g key={x}>
          <circle cx={x} cy={y! + 2} r="15" fill="#dcbf68" />
          <circle cx={x} cy={y} r="15" fill="#fffbe9" />
          <circle cx={x} cy={y} r="9" fill="#fff3c6" />
        </g>
      ))}
      {grains(rand, ["#7fb24a"], { count: 16, radius: 36, length: 3.4, width: 2.4 })}
      {grains(rand, ["#d9541e"], { count: 12, radius: 40, length: 5, width: 1.2 })}
    </Bowl>
  ),
  "Fruit Custard": (rand) => (
    <Bowl fill="#ffe08a">
      {gloss("#fff6cf")}
      {cubes(
        [
          [42, 46],
          [74, 72],
        ],
        ["#f7f1c0", "#c8d06a"],
        12,
      )}
      {balls(
        [
          [66, 40],
          [48, 74],
          [84, 54],
        ],
        ["#7a2752", "#4b1031", "#c98ab0"],
        6.5,
      )}
      {cubes(
        [
          [60, 60],
          [80, 40],
          [38, 62],
        ],
        ["#ff9d3c", "#c9661a"],
        11,
      )}
      {dots(rand, "#c21f3a", 11, 38, 2.6)}
    </Bowl>
  ),
  "Peanut Chikki": (rand) => (
    <Steel>
      {[
        [43, 46, -12],
        [76, 52, 9],
        [54, 80, 4],
      ].map(([x, y, turn]) => (
        <g key={x} transform={`rotate(${turn} ${x} ${y})`}>
          <rect x={x! - 15} y={y! - 10} width="31" height="24" rx="3" fill="#7c3f0d" />
          <rect x={x! - 15} y={y! - 13} width="31" height="24" rx="3" fill="#bf701f" />
          {dots(rand, "#f1d29a", 12, 11, 2.9, x, y! - 1)}
        </g>
      ))}
    </Steel>
  ),
  "Chocolate Brownie": (rand) => (
    <Steel>
      {[
        [46, 48, -10],
        [76, 66, 12],
      ].map(([x, y, turn]) => (
        <g key={x} transform={`rotate(${turn} ${x} ${y})`}>
          <rect x={x! - 18} y={y! - 14} width="36" height="34" rx="4" fill="#24100a" />
          <rect x={x! - 18} y={y! - 18} width="36" height="34" rx="4" fill="#5a2c1a" />
          <path
            d={`M${x! - 15} ${y! - 9}q8 8 14 0t14 2M${x! - 14} ${y! + 5}q7 7 13 0t14 1`}
            stroke="#2a120a"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />
          {dots(rand, "#c79a63", 5, 12, 2.4, x, y! - 1)}
        </g>
      ))}
      {balls(
        [
          [50, 86],
          [86, 38],
        ],
        ["#fff6e4", "#d3bf9a", "#ffffff"],
        8,
      )}
    </Steel>
  ),

  /* North Indian */
  "Butter Chicken": () =>
    curry(
      "#dd6420",
      "#f7a45a",
      chunks(CORNERS, ["#ee9a4c", "#a43f10"], 1.05),
      <g key="cream">{cream}</g>,
      leaves([
        [80, 46],
        [42, 80],
      ]),
    ),
  "Paneer Butter Masala": () =>
    curry(
      "#d9531e",
      "#f59a5c",
      cubes(
        [
          [43, 43],
          [75, 40],
          [82, 68],
          [50, 80],
        ],
        PANEER,
        15,
      ),
      <g key="cream">{cream}</g>,
      leaves([[62, 90]]),
    ),
  "Kadai Paneer": () =>
    curry(
      "#b3401a",
      "#e0793f",
      cubes(CORNERS, PANEER, 14),
      <g key="peppers" strokeWidth="5.4" strokeLinecap="round" fill="none">
        <path d="M54 34q6-4 10 1M34 58q-1 8 4 11M68 84q8 0 10-5" stroke="#4f9e3b" />
        <path d="M84 50q5 4 3 9M44 62q4 4 9 2" stroke="#e8b321" />
      </g>,
    ),
  "Rogan Josh": () =>
    curry(
      "#8f1f12",
      "#cf5a33",
      chunks(CORNERS, ["#8a3b20", "#470d05"], 1.15),
      leaves([
        [62, 40],
        [40, 70],
        [80, 82],
      ]),
    ),
  "Dal Makhani": (rand) =>
    curry(
      "#5b2a1c",
      "#9b5a3c",
      <g key="dal">
        {dots(rand, "#3b170e", 26, 42, 3.2)}
        {dots(rand, "#7d4330", 16, 40, 2.8)}
      </g>,
      <g key="cream">{cream}</g>,
      leaves([[84, 72]]),
    ),
  "Chole Bhature": (rand) => (
    <Steel>
      {[
        [46, 46, 24],
        [74, 41, 21],
      ].map(([x, y, r]) => (
        <g key={x}>
          <circle cx={x} cy={y! + 2.4} r={r} fill="#a8681f" />
          <circle cx={x} cy={y} r={r} fill="#efb968" />
          <path
            d={`M${x! - r! * 0.6} ${y! - r! * 0.3}q${r! * 0.3} ${-r! * 0.5} ${r! * 0.8} ${-r! * 0.4}`}
            stroke="#ffe5b3"
            strokeWidth="3.6"
            strokeLinecap="round"
            fill="none"
          />
          {dots(rand, "#d08c38", 6, r! * 0.75, 2.2, x, y)}
        </g>
      ))}
      <Katori x={66} y={76} r={19} fill="#7a3413">
        {dots(rand, "#d99a4b", 14, 16, 3.4, 66, 76)}
        {leaves([[62, 70]])}
      </Katori>
      {onionRings([[36, 80]])}
    </Steel>
  ),
  "Aloo Paratha": (rand) => (
    <Steel>
      <circle cx="56" cy="57.5" r="36" fill="#9e6120" />
      <circle cx="56" cy="55" r="36" fill="#e9b765" />
      {dots(rand, "#b9762c", 15, 32, 3.6, 56, 55)}
      {dots(rand, "#f8d79a", 10, 29, 3, 56, 55)}
      <rect x="49" y="47" width="15" height="12" rx="2.5" fill="#fff1a6" transform="rotate(-12 56 53)" />
      <Katori x={87} y={84} r={12} fill="#fffdf5">
        {leaves([[87, 84]])}
      </Katori>
    </Steel>
  ),
  "Jeera Rice": (rand) =>
    friedRice(
      rand,
      ["#efe6cf", "#fffdf4", "#ffffff"],
      <>
        {grains(rand, ["#7a4a1c"], { count: 30, radius: 34, length: 3, width: 1.5 })}
        {leaves([
          [48, 46],
          [74, 70],
        ])}
      </>,
    ),

  /* Seafood */
  "Prawn Curry": () =>
    curry(
      "#d8701f",
      "#f6ab58",
      [
        [43, 45, 0],
        [75, 42, 100],
        [78, 74, 200],
        [47, 78, 290],
      ].map(([x, y, turn]) => (
        <g key={`prawn${x}`} transform={`translate(${x} ${y}) rotate(${turn})`} fill="none" strokeLinecap="round">
          <path d="M-9 7a11 11 0 1 1 16 3" stroke="#b63d16" strokeWidth="9.5" />
          <path d="M-9 6a11 11 0 1 1 16 3" stroke="#ff9d6b" strokeWidth="7" />
          <path d="M-10-3l5 2M-3-10l2 5M6-9 4-4M11-1 6 0" stroke="#e0622f" strokeWidth="1.8" />
          <path d="m8 10 6 4M8 10l1 7" stroke="#e0622f" strokeWidth="3" />
        </g>
      )),
      leaves(
        [
          [60, 60],
          [62, 32],
        ],
        "#2d7a3a",
      ),
    ),
  "Fish Fry": () => (
    <BananaLeaf>
      <g transform="rotate(-24 60 60)">
        <path
          d="M18 63c14-24 48-26 66-8l19-13c-3 13-3 22 0 34l-19-11c-18 17-52 18-66-2"
          fill="#7e3a0b"
          transform="translate(0 2.5)"
        />
        <path d="M18 63c14-24 48-26 66-8l19-13c-3 13-3 22 0 34l-19-11c-18 17-52 18-66-2" fill="#d27a25" />
        <path
          d="M40 50q6 11 0 23M53 47q7 14 0 29M66 48q6 13 0 26"
          stroke="#8a4110"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
        <path d="M30 53q22-13 44-3" stroke="#f5b466" strokeWidth="3" strokeLinecap="round" fill="none" />
        <circle cx="28" cy="60" r="2.6" fill="#2c1024" />
      </g>
      {lemon(84, 82, -15)}
      {onionRings([[36, 88]])}
    </BananaLeaf>
  ),
  "Crab Masala": () =>
    curry(
      "#a5391a",
      "#dd7440",
      <g key="crab">
        <path
          d="M40 58 27 50M39 66l-14 1M43 74l-12 8M80 58l13-8M81 66l14 1M77 74l12 8"
          stroke="#e8602c"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path d="M45 48q-9-8-7-20 9 0 10 9M75 48q9-8 7-20-9 0-10 9" fill="#ee6c36" stroke="#8d2408" strokeWidth="1.6" />
        <ellipse cx="60" cy="64" rx="24" ry="19" fill="#8d2408" />
        <ellipse cx="60" cy="61.5" rx="24" ry="19" fill="#f07a42" />
        <path d="M46 56q14-10 28 0" stroke="#ffc29b" strokeWidth="3.4" strokeLinecap="round" fill="none" />
        <circle cx="53" cy="46" r="2.8" fill="#2c1024" />
        <circle cx="67" cy="46" r="2.8" fill="#2c1024" />
      </g>,
      leaves([
        [36, 88],
        [86, 90],
      ]),
    ),
  "Veg Thali": (rand) => (
    <Steel>
      <circle cx="60" cy="74" r="17" fill="#e9e0c8" />
      {grains(rand, ["#fffdf4", "#ffffff"], { count: 44, radius: 16, length: 4.4, width: 2, y: 74 })}
      <Katori x={29} y={64} r={11.5} fill="#e0ad3c">
        {leaves([[29, 64]])}
      </Katori>
      <Katori x={41} y={35} r={11.5} fill="#b3401a">
        {dots(rand, "#e79a5a", 4, 8, 2, 41, 35)}
      </Katori>
      <Katori x={71} y={31} r={11.5} fill="#5b9a45">
        {dots(rand, "#f5e6a2", 5, 8, 2, 71, 31)}
      </Katori>
      <Katori x={90} y={56} r={9.5} fill="#fffaf0" />
      <path d="M81 84a13 13 0 1 0 16-19z" fill="#e2ab5c" stroke="#a8681f" strokeWidth="1.4" />
      {leaves([[60, 72]])}
    </Steel>
  ),
};

function greens(rand: () => number) {
  return (
    <>
      <path
        d={spread(rand, 16, 42)
          .map(([x, y]) => `M${x} ${y}c-9-4-10-14-2-16 9-2 14 9 2 16`)
          .join("")}
        fill="#7dba4f"
        stroke="#3f7a2c"
        strokeWidth="1"
      />
      <path
        d={spread(rand, 10, 38)
          .map(([x, y]) => `M${x} ${y}c-6-3-7-9-1-11 6-1 9 6 1 11`)
          .join("")}
        fill="#b4da7a"
      />
    </>
  );
}
