export type PlacedBead = { x: number; y: number; r: number };

export type StrandLayout = {
  width: number;
  height: number;
  beads: PlacedBead[];
  cord:
    | { kind: "circle"; cx: number; cy: number; r: number }
    | { kind: "path"; d: string };
  clasp: { x: number; y: number } | null;
};

function pointAlong(
  points: { x: number; y: number; len: number }[],
  distance: number,
) {
  for (let index = 1; index < points.length; index += 1) {
    const next = points[index];
    if (next.len < distance) continue;
    const prev = points[index - 1];
    const span = next.len - prev.len || 1;
    const t = Math.min(1, Math.max(0, (distance - prev.len) / span));
    return {
      x: prev.x + (next.x - prev.x) * t,
      y: prev.y + (next.y - prev.y) * t,
    };
  }
  return points[points.length - 1] ?? { x: 0, y: 0 };
}

export function layoutStrand(
  diameters: number[],
  targetMm: number,
  type: "bracelet" | "necklace",
): StrandLayout {
  const safeDiameters = diameters.map((value) => Math.max(value, 0.5));
  const used = safeDiameters.reduce((sum, value) => sum + value, 0);
  const basis = Math.max(used, targetMm, 1);
  const maxD = Math.max(...safeDiameters, 8);

  if (type === "bracelet") {
    const cx = 220;
    const cy = 220;
    const outer = 178;
    const radius = outer / (1 + (Math.PI * maxD) / basis);
    const scale = (2 * Math.PI * radius) / basis;
    const gap = Math.max(basis - used, 0);
    let cursor = gap / 2;
    const beads = safeDiameters.map((diameter) => {
      const mid = cursor + diameter / 2;
      const angle = (mid / basis) * Math.PI * 2 - Math.PI / 2;
      cursor += diameter;
      return {
        x: cx + radius * Math.cos(angle),
        y: cy + radius * Math.sin(angle),
        r: (diameter * scale) / 2,
      };
    });
    return {
      width: 440,
      height: 440,
      beads,
      cord: { kind: "circle", cx, cy, r: radius },
      clasp:
        gap > 8
          ? {
              x: cx,
              y: cy - radius,
            }
          : null,
    };
  }

  const pxPerMm = 3.15;
  const theta = Math.PI * 1.08;
  const arcLength = basis * pxPerMm;
  const rx = arcLength / (theta * 0.86);
  const ry = rx * 0.58;
  const maxR = (maxD * pxPerMm) / 2;
  const pad = 18;
  const cx = pad + maxR + rx;
  const cy = pad + maxR + ry * 0.13;
  const width = Math.ceil(cx + rx + maxR + pad);
  const height = Math.ceil(cy + ry + maxR + pad);
  const start = Math.PI * 1.04;
  const end = -Math.PI * 0.04;
  const steps = 420;
  const points: { x: number; y: number; len: number }[] = [];
  let length = 0;
  const at = (t: number) => {
    const angle = start + (end - start) * t;
    return { x: cx + rx * Math.cos(angle), y: cy + ry * Math.sin(angle) };
  };
  let previous = at(0);
  points.push({ ...previous, len: 0 });
  for (let step = 1; step <= steps; step += 1) {
    const point = at(step / steps);
    length += Math.hypot(point.x - previous.x, point.y - previous.y);
    points.push({ ...point, len: length });
    previous = point;
  }
  const scale = length / basis;
  let cursor = 0;
  const beads = safeDiameters.map((diameter) => {
    const mid = cursor + diameter / 2;
    const point = pointAlong(points, (mid / basis) * length);
    cursor += diameter;
    return { x: point.x, y: point.y, r: (diameter * scale) / 2 };
  });
  const d = points
    .map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
    .join(" ");

  return {
    width,
    height,
    beads,
    cord: { kind: "path", d },
    clasp: null,
  };
}
