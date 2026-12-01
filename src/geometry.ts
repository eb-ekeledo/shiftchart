export type View = "bars" | "rows" | "blocks" | "ring";
export const ALL_VIEWS: View[] = ["bars", "rows", "blocks", "ring"];

export type Pt = { x: number; y: number };
export type Rect = { x: number; y: number; w: number; h: number; r: number };
export type Arc = { a0: number; a1: number; m: number; s: number };

/** A shape is either a rounded box or a slice of the ring. */
export type Shape =
  | { kind: "rect"; x: number; y: number; w: number; h: number; r: number }
  | { kind: "arc"; s: number; th: number; ox: number; oy: number };

export type IconState = { x: number; y: number; on: number; sz: number };

/** Size of the pill every shape becomes while it travels. */
export const DOT = 34;
const GAP = 6;

export type Layout = ReturnType<typeof makeLayout>;

/** Squarified treemap. Returns one box per value, in the order given. */
function squarify(vals: number[], x: number, y: number, w: number, h: number): Rect[] {
  const total = vals.reduce((a, b) => a + b, 0) || 1;
  const order = vals.map((v, i) => ({ i, v })).sort((a, b) => b.v - a.v);
  const out: Rect[] = [];
  let items = order.map((o) => ({ i: o.i, a: (Math.max(o.v, 0) / total) * w * h }));
  const worst = (row: { a: number }[], s: number) => {
    const sum = row.reduce((a, b) => a + b.a, 0);
    const mx = Math.max(...row.map((r) => r.a));
    const mn = Math.max(1e-6, Math.min(...row.map((r) => r.a)));
    return Math.max((s * s * mx) / (sum * sum), (sum * sum) / (s * s * mn));
  };
  while (items.length) {
    const s = Math.min(w, h);
    const row = [items[0]];
    let k = 1;
    while (k < items.length && worst([...row, items[k]], s) <= worst(row, s)) row.push(items[k++]);
    const sum = row.reduce((a, b) => a + b.a, 0) || 1e-6;
    if (w >= h) {
      const cw = sum / h;
      let yy = y;
      row.forEach((r) => {
        const rh = r.a / cw;
        out[r.i] = { x, y: yy, w: cw, h: rh, r: 14 };
        yy += rh;
      });
      x += cw;
      w -= cw;
    } else {
      const rh = sum / w;
      let xx = x;
      row.forEach((r) => {
        const rw = r.a / rh;
        out[r.i] = { x: xx, y, w: rw, h: rh, r: 14 };
        xx += rw;
      });
      y += rh;
      h -= rh;
    }
    items = items.slice(k);
  }
  return out;
}

/**
 * Every position in the card, worked out from the card size and the values.
 * Coordinates are card-local pixels.
 */
export function makeLayout(values: number[], W: number, H: number, labelW = 0, valueW = 56) {
  const n = Math.max(1, values.length);
  const total = values.reduce((a, b) => a + b, 0) || 1;
  const max = Math.max(...values, 1e-6);
  const x0 = 28, x1 = W - 28, y0 = 186, y1 = H - 30;
  const pw = x1 - x0, ph = y1 - y0;

  // Bars
  const slot = pw / n;
  const bw = Math.min(52, slot * 0.6);
  const yb = y1 - 48;
  const hmax = yb - y0 - 38;
  const bar = (i: number): Rect => {
    const h = Math.max(28, (hmax * values[i]) / max);
    const cx = x0 + slot * i + slot / 2;
    return { x: cx - bw / 2, y: yb - h, w: bw, h, r: Math.min(14, bw / 2) };
  };
  const barTrack = (i: number): Rect => {
    const cx = x0 + slot * i + slot / 2;
    return { x: cx - bw / 2, y: yb - hmax, w: bw, h: hmax, r: Math.min(14, bw / 2) };
  };

  // Rows
  const rh = Math.min(54, (ph - 20) / n);
  const ry0 = y0 + 10;
  // Track starts after the longest label and stops before the numbers.
  const tx0 = Math.max(x0 + Math.round(pw * 0.382), x0 + 36 + labelW + 16);
  const tw = Math.max(24, Math.min(pw * 0.426, x1 - Math.max(56, valueW) - 18 - tx0));
  const rowCy = (i: number) => ry0 + rh * i + rh / 2;
  const row = (i: number): Rect => {
    const w = Math.max(18, (tw * values[i]) / max);
    return { x: tx0, y: rowCy(i) - 9, w, h: 18, r: 9 };
  };

  // Blocks
  const sq = squarify(values, x0, y0, pw + GAP, ph + GAP).map((b) => ({
    x: b.x, y: b.y, w: Math.max(0, b.w - GAP), h: Math.max(0, b.h - GAP), r: Math.min(14, b.w / 2, b.h / 2),
  }));

  // Ring
  const T = 40;
  const ring = { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, R: Math.max(40, Math.min(126, ph / 2 - T / 2 - 6, pw / 2 - T / 2 - 6)), T };
  let gapA = (T + 12) / ring.R;
  if (n * gapA > Math.PI) gapA = Math.PI / n;
  const span = 2 * Math.PI - n * gapA;
  const arcs: Arc[] = [];
  {
    let a = -Math.PI / 2 + gapA / 2;
    values.forEach((v) => {
      const s = (span * Math.max(v, 0)) / total;
      arcs.push({ a0: a, a1: a + s, m: a + s / 2, s });
      a += s + gapA;
    });
  }
  const ringMid = (i: number): Pt => ({ x: ring.cx + ring.R * Math.cos(arcs[i].m), y: ring.cy + ring.R * Math.sin(arcs[i].m) });

  const rectOf = (v: View, i: number): Rect => (v === "bars" ? bar(i) : v === "rows" ? row(i) : sq[i]);
  const centerOf = (v: View, i: number): Pt => {
    if (v === "ring") return ringMid(i);
    const r = rectOf(v, i);
    return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  };
  const iconAt = (v: View, i: number): Pt => {
    if (v === "bars") return { x: x0 + slot * i + slot / 2, y: yb + 26 };
    if (v === "rows") return { x: x0 + 16, y: rowCy(i) };
    if (v === "blocks") return { x: sq[i].x + 26, y: sq[i].y + 26 };
    return ringMid(i);
  };
  /** 1 when the icon sits on top of the coloured shape. */
  const iconOn = (v: View) => (v === "blocks" || v === "ring" ? 1 : 0);

  const settledShape = (v: View, i: number): Shape => {
    if (v === "ring") return { kind: "arc", s: 1, th: T, ox: 0, oy: 0 };
    return { kind: "rect", ...rectOf(v, i) };
  };
  const settledIcon = (v: View, i: number): IconState => ({ ...iconAt(v, i), on: iconOn(v), sz: 20 });

  const shapeCenter = (s: Shape, i: number): Pt => {
    if (s.kind === "rect") return { x: s.x + s.w / 2, y: s.y + s.h / 2 };
    const m = ringMid(i);
    return { x: m.x + s.ox, y: m.y + s.oy };
  };

  /** Which item sits under a point, for a settled view. */
  const hit = (v: View, x: number, y: number): number => {
    if (v === "bars") {
      if (y < y0 + 20 || y > y1 || x < x0 || x > x1) return -1;
      const i = Math.floor((x - x0) / slot);
      return i >= 0 && i < n ? i : -1;
    }
    if (v === "rows") {
      if (x < x0 || x > x1) return -1;
      const i = Math.floor((y - ry0) / rh);
      return i >= 0 && i < n ? i : -1;
    }
    if (v === "blocks") {
      for (let i = 0; i < n; i++) {
        const b = sq[i];
        if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return i;
      }
      return -1;
    }
    const dx = x - ring.cx, dy = y - ring.cy;
    if (Math.abs(Math.hypot(dx, dy) - ring.R) > T / 2 + 10) return -1;
    const a = Math.atan2(dy, dx);
    for (let i = 0; i < n; i++) {
      let aa = a;
      while (aa < arcs[i].a0 - gapA / 2) aa += 2 * Math.PI;
      if (aa <= arcs[i].a1 + gapA / 2) return i;
    }
    return -1;
  };

  return {
    n, total, max, x0, x1, y0, y1, pw, ph,
    slot, bw, yb, hmax, bar, barTrack,
    rh, ry0, tx0, tw, rowCy, row,
    sq, ring, arcs, ringMid,
    rectOf, centerOf, iconAt, iconOn, settledShape, settledIcon, shapeCenter, hit,
  };
}
