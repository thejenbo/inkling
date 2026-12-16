/**
 * STAND-IN page art, so the prototype can be colored before Jenny's real pages exist. Each page is a list of closed
 * shapes ("regions") drawn in order; a tap fills the topmost shape under the finger. Shapes that sit inside others are
 * drawn after them. Replace with the real SVG pages (one closed path per shape, with stable ids) when they arrive;
 * nothing else needs to change.
 */

export interface PageArt {
  viewBox: string;
  regions: readonly Region[];
}

export interface Region {
  /** Unique within the page; the full region id is `${pageId}-${id}`. */
  id: string;
  d: string;
  /** For shapes with holes (a donut's ring). */
  evenOdd?: boolean;
  /** A shape that runs to the page's edges (the background, the sky): no outline, which would only frame the page. */
  edge?: boolean;
}

const W = 360;
const H = 480;
const VIEW = `0 0 ${W} ${H}`;

// ─── Shape helpers ─────────────────────────────────────────────────────────────────────────────────────────────

const n = (v: number) => Math.round(v * 100) / 100;

function rect(x: number, y: number, w: number, h: number): string {
  return `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}Z`;
}

function ellipse(cx: number, cy: number, rx: number, ry = rx): string {
  return `M${n(cx - rx)} ${n(cy)}a${n(rx)} ${n(ry)} 0 1 0 ${n(2 * rx)} 0a${n(rx)} ${n(ry)} 0 1 0 ${n(-2 * rx)} 0Z`;
}

function ring(cx: number, cy: number, outer: number, inner: number): string {
  return `${ellipse(cx, cy, outer)}${ellipse(cx, cy, inner)}`;
}

function polygon(points: readonly (readonly [number, number])[]): string {
  return `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z`;
}

const polar = (cx: number, cy: number, r: number, a: number): [number, number] => [cx + r * Math.cos(a), cy + r * Math.sin(a)];

/** A slice of a ring between two angles (radians). */
function sector(cx: number, cy: number, r1: number, r2: number, a1: number, a2: number): string {
  const [x1, y1] = polar(cx, cy, r2, a1);
  const [x2, y2] = polar(cx, cy, r2, a2);
  const [x3, y3] = polar(cx, cy, r1, a2);
  const [x4, y4] = polar(cx, cy, r1, a1);
  const large = a2 - a1 > Math.PI ? 1 : 0;
  if (r1 === 0) return `M${n(cx)} ${n(cy)}L${n(x1)} ${n(y1)}A${r2} ${r2} 0 ${large} 1 ${n(x2)} ${n(y2)}Z`;
  return `M${n(x1)} ${n(y1)}A${r2} ${r2} 0 ${large} 1 ${n(x2)} ${n(y2)}L${n(x3)} ${n(y3)}A${r1} ${r1} 0 ${large} 0 ${n(x4)} ${n(y4)}Z`;
}

/** A band between two wavy lines across the page. */
function waveBand(top: number, bottom: number, amp: number, phase: number): string {
  const line = (y: number, reverse: boolean) => {
    const pts: string[] = [];
    for (let i = 0; i <= 24; i++) {
      const x = reverse ? W - (W * i) / 24 : (W * i) / 24;
      pts.push(`${n(x)} ${n(y + amp * Math.sin((x / W) * Math.PI * 3 + phase))}`);
    }
    return pts;
  };
  const upper = top <= 0 ? [`${W} 0`, '0 0'].reverse() : line(top, false);
  const lower = bottom >= H ? [`${W} ${H}`, `0 ${H}`] : line(bottom, true);
  return `M${[...upper, ...lower].join('L')}Z`;
}

/** A petal or leaf: a pointed oval from (x1, y1) to (x2, y2). */
function leaf(x1: number, y1: number, x2: number, y2: number, width: number): string {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const nx = (-dy / len) * width;
  const ny = (dx / len) * width;
  return `M${n(x1)} ${n(y1)}Q${n(mx + nx)} ${n(my + ny)} ${n(x2)} ${n(y2)}Q${n(mx - nx)} ${n(my - ny)} ${n(x1)} ${n(y1)}Z`;
}

const background: Region = { id: 'background', d: rect(0, 0, W, H), edge: true };

// ─── Pages ─────────────────────────────────────────────────────────────────────────────────────────────────────

function mandala(): PageArt {
  const cx = W / 2;
  const cy = H / 2;
  const rings = [
    { r1: 0, r2: 28, slices: 1 },
    { r1: 28, r2: 60, slices: 6 },
    { r1: 60, r2: 95, slices: 12 },
    { r1: 95, r2: 130, slices: 12 },
    { r1: 130, r2: 165, slices: 24 },
  ];
  const regions: Region[] = [background];
  rings.forEach(({ r1, r2, slices }, ri) => {
    if (slices === 1) return regions.push({ id: 'center', d: ellipse(cx, cy, r2) });
    const offset = ri % 2 ? 0 : Math.PI / slices;
    for (let i = 0; i < slices; i++) {
      const a1 = offset + (i * 2 * Math.PI) / slices;
      regions.push({ id: `ring${ri}-${i + 1}`, d: sector(cx, cy, r1, r2, a1, a1 + (2 * Math.PI) / slices) });
    }
  });
  return { viewBox: VIEW, regions };
}

function waves(): PageArt {
  const regions: Region[] = [];
  const bands = 7;
  for (let i = 0; i < bands; i++) {
    const top = i === 0 ? 0 : 120 + (i - 1) * 60;
    const bottom = i === bands - 1 ? H : 120 + i * 60;
    regions.push({ id: i === 0 ? 'sky' : `wave-${i}`, d: waveBand(top, bottom, 12, i * 0.9) });
  }
  regions.push({ id: 'sun', d: ellipse(280, 60, 34) });
  regions.push({ id: 'boat-hull', d: 'M70 150L170 150L150 180L90 180Z' });
  regions.push({ id: 'boat-sail', d: polygon([[118, 70], [118, 145], [165, 145]]) });
  regions.push({ id: 'boat-flag', d: polygon([[118, 70], [100, 80], [118, 88]]) });
  return { viewBox: VIEW, regions };
}

function donuts(): PageArt {
  const regions: Region[] = [background];
  const icing = (cx: number, cy: number) => {
    const pts: [number, number][] = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      pts.push(polar(cx, cy, i % 2 ? 40 : 46, a));
    }
    return polygon(pts) + ellipse(cx, cy, 16);
  };
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 2; col++) {
      const cx = 95 + col * 170;
      const cy = 90 + row * 150;
      const k = row * 2 + col + 1;
      if (k > 5) continue;
      regions.push({ id: `donut${k}-dough`, d: ring(cx, cy, 56, 16), evenOdd: true });
      regions.push({ id: `donut${k}-icing`, d: icing(cx, cy), evenOdd: true });
    }
  }
  regions.push({ id: 'plate', d: ellipse(265, 400, 70, 30) });
  regions.push({ id: 'cup', d: 'M235 330h60l-8 62h-44Z' });
  regions.push({ id: 'cup-handle', d: ring(300, 352, 16, 9), evenOdd: true });
  return { viewBox: VIEW, regions };
}

function tulips(): PageArt {
  const regions: Region[] = [background, { id: 'ground', d: waveBand(390, H, 8, 0) }];
  [80, 180, 280].forEach((x, i) => {
    const top = 130 + (i % 2) * 40;
    const k = i + 1;
    regions.push({ id: `tulip${k}-stem`, d: rect(x - 4, top + 60, 8, 400 - top - 60) });
    regions.push({ id: `tulip${k}-leaf-left`, d: leaf(x, 380, x - 50, top + 130, 16) });
    regions.push({ id: `tulip${k}-leaf-right`, d: leaf(x, 370, x + 46, top + 150, 14) });
    regions.push({ id: `tulip${k}-petal-left`, d: leaf(x - 6, top + 70, x - 34, top, 18) });
    regions.push({ id: `tulip${k}-petal-right`, d: leaf(x + 6, top + 70, x + 34, top, 18) });
  });
  regions.push({ id: 'sun', d: ellipse(300, 50, 28) });
  return { viewBox: VIEW, regions };
}

function cactus(): PageArt {
  return {
    viewBox: VIEW,
    regions: [
      background,
      { id: 'sun', d: ellipse(70, 70, 34) },
      { id: 'hill', d: waveBand(330, H, 14, 1) },
      { id: 'body', d: 'M150 380V150a30 30 0 0 1 60 0V380Z' },
      { id: 'arm-left', d: 'M150 280h-40a18 18 0 0 1-18-18v-60a14 14 0 0 1 28 0v50h30Z' },
      { id: 'arm-right', d: 'M210 240h34a14 14 0 0 0 14-14v-46a14 14 0 0 0-28 0v32h-20Z' },
      { id: 'flower', d: ellipse(180, 118, 14) },
      { id: 'pot', d: 'M120 380h120l-14 90h-92Z' },
      { id: 'pot-rim', d: rect(112, 366, 136, 24) },
      { id: 'pebble', d: ellipse(300, 440, 22, 12) },
    ],
  };
}

function whale(): PageArt {
  return {
    viewBox: VIEW,
    regions: [
      { id: 'sky', d: rect(0, 0, W, 200), edge: true },
      { id: 'sea', d: waveBand(190, H, 10, 0) },
      { id: 'cloud', d: `${ellipse(90, 60, 30, 18)}` },
      { id: 'body', d: 'M60 300C60 220 160 190 230 220C280 240 300 290 300 320C300 360 250 370 180 370C110 370 60 350 60 300Z' },
      { id: 'belly', d: 'M80 330C120 360 230 366 290 335C280 360 240 368 180 368C120 368 90 352 80 330Z' },
      { id: 'tail', d: 'M296 300L340 260L332 300L344 340Z' },
      { id: 'eye', d: ellipse(110, 290, 8) },
      { id: 'spout-left', d: leaf(150, 210, 125, 150, 9) },
      { id: 'spout-right', d: leaf(160, 210, 185, 150, 9) },
      { id: 'spout-middle', d: leaf(155, 210, 155, 140, 9) },
      { id: 'fish', d: leaf(240, 430, 290, 430, 12) },
      { id: 'fish-tail', d: polygon([[290, 430], [306, 418], [306, 442]]) },
    ],
  };
}

function fox(): PageArt {
  return {
    viewBox: VIEW,
    regions: [
      background,
      { id: 'ear-left', d: polygon([[80, 190], [100, 70], [160, 160]]) },
      { id: 'ear-right', d: polygon([[280, 190], [260, 70], [200, 160]]) },
      { id: 'ear-left-inner', d: polygon([[100, 175], [108, 110], [140, 160]]) },
      { id: 'ear-right-inner', d: polygon([[260, 175], [252, 110], [220, 160]]) },
      { id: 'head', d: 'M70 200Q180 120 290 200L180 380Z' },
      { id: 'cheek-left', d: 'M100 240Q150 250 180 380L120 300Z' },
      { id: 'cheek-right', d: 'M260 240Q210 250 180 380L240 300Z' },
      { id: 'eye-left', d: ellipse(135, 240, 10, 14) },
      { id: 'eye-right', d: ellipse(225, 240, 10, 14) },
      { id: 'nose', d: ellipse(180, 372, 14, 10) },
      { id: 'collar', d: rect(110, 410, 140, 30) },
      { id: 'tag', d: ellipse(180, 455, 14) },
    ],
  };
}

function owl(): PageArt {
  const regions: Region[] = [
    background,
    { id: 'moon', d: ellipse(300, 60, 30) },
    { id: 'branch', d: rect(0, 400, W, 26) },
    { id: 'body', d: ellipse(180, 270, 110, 140) },
    { id: 'tuft-left', d: polygon([[90, 170], [96, 100], [140, 150]]) },
    { id: 'tuft-right', d: polygon([[270, 170], [264, 100], [220, 150]]) },
    { id: 'wing-left', d: leaf(90, 220, 110, 380, 30) },
    { id: 'wing-right', d: leaf(270, 220, 250, 380, 30) },
    { id: 'belly', d: ellipse(180, 320, 60, 74) },
  ];
  for (let i = 0; i < 6; i++) {
    const x = 150 + (i % 3) * 30;
    const y = 300 + Math.floor(i / 3) * 34;
    regions.push({ id: `feather-${i + 1}`, d: `M${x - 12} ${y}q12 18 24 0Z` });
  }
  regions.push(
    { id: 'eye-left-ring', d: ellipse(135, 210, 36) },
    { id: 'eye-right-ring', d: ellipse(225, 210, 36) },
    { id: 'eye-left', d: ellipse(135, 210, 16) },
    { id: 'eye-right', d: ellipse(225, 210, 16) },
    { id: 'beak', d: polygon([[166, 240], [194, 240], [180, 268]]) },
    { id: 'foot-left', d: ellipse(150, 410, 18, 10) },
    { id: 'foot-right', d: ellipse(210, 410, 18, 10) },
  );
  return { viewBox: VIEW, regions };
}

function monstera(): PageArt {
  const regions: Region[] = [background, { id: 'table', d: rect(0, 420, W, 60) }];
  const leaves: [number, number, number, number, number][] = [
    [180, 330, 70, 90, 50],
    [180, 330, 290, 100, 50],
    [180, 330, 40, 230, 40],
    [180, 330, 320, 220, 40],
    [180, 330, 180, 60, 46],
  ];
  leaves.forEach(([x1, y1, x2, y2, w], i) => {
    regions.push({ id: `leaf${i + 1}`, d: leaf(x1, y1, x2, y2, w) });
  });
  regions.push({ id: 'pot', d: 'M110 330h140l-18 100h-104Z' });
  regions.push({ id: 'pot-band', d: rect(110, 330, 140, 26) });
  return { viewBox: VIEW, regions };
}

function picnic(): PageArt {
  const regions: Region[] = [{ id: 'grass', d: rect(0, 0, W, H), edge: true }];
  const cols = 6;
  const rows = 5;
  const cw = 280 / cols;
  const ch = 300 / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      regions.push({ id: `cloth-${r + 1}-${c + 1}`, d: rect(40 + c * cw, 90 + r * ch, cw, ch) });
    }
  }
  regions.push(
    { id: 'basket', d: 'M70 230h110l-12 80h-86Z' },
    { id: 'basket-handle', d: 'M86 230a39 39 0 0 1 78 0h-10a29 29 0 0 0-58 0Z' },
    { id: 'apple', d: ellipse(250, 170, 26) },
    { id: 'apple-leaf', d: leaf(250, 146, 272, 128, 6) },
    { id: 'plate', d: ellipse(255, 300, 60, 16) },
    { id: 'sandwich', d: polygon([[210, 300], [300, 300], [255, 250]]) },
    { id: 'sun', d: ellipse(320, 40, 24) },
  );
  return { viewBox: VIEW, regions };
}

export const STAND_IN_ART: Record<string, PageArt> = {
  fox: fox(),
  owl: owl(),
  whale: whale(),
  tulips: tulips(),
  monstera: monstera(),
  cactus: cactus(),
  mandala: mandala(),
  waves: waves(),
  donuts: donuts(),
  picnic: picnic(),
};
