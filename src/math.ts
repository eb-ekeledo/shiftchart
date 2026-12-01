export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

/** Ease out, cubic. */
export const easeOut = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
/** Ease in-out, cubic. */
export const easeInOut = (x: number) => {
  x = clamp(x);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

/** CSS-style cubic-bezier timing function. */
export function bezier(x1: number, y1: number, x2: number, y2: number) {
  const A = (a: number, b: number) => 1 - 3 * b + 3 * a;
  const B = (a: number, b: number) => 3 * b - 6 * a;
  const C = (a: number) => 3 * a;
  const f = (t: number, a: number, b: number) => ((A(a, b) * t + B(a, b)) * t + C(a)) * t;
  const df = (t: number, a: number, b: number) => 3 * A(a, b) * t * t + 2 * B(a, b) * t + C(a);
  return (x: number) => {
    x = clamp(x);
    let t = x;
    for (let i = 0; i < 8; i++) {
      const d = df(t, x1, x2);
      if (Math.abs(d) < 1e-6) break;
      t = clamp(t - (f(t, x1, x2) - x) / d);
    }
    return f(t, y1, y2);
  };
}

/** How a shape travels: slow to leave, quick through the middle, soft landing. */
export const easeMove = bezier(0.6, 0, 0.2, 1);
/** How a shape closes into a pill and opens again. */
export const easeForm = bezier(0.45, 0, 0.3, 1);

export type RGB = [number, number, number];

export function parseColor(c: string): RGB {
  const s = c.trim();
  if (s[0] === "#") {
    const h = s.length === 4 ? s.slice(1).split("").map((ch) => ch + ch).join("") : s.slice(1, 7);
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
  }
  const m = s.match(/rgba?\(([^)]+)\)/i);
  if (m) {
    const [r, g, b] = m[1].split(/[ ,/]+/).map(parseFloat);
    return [r, g, b];
  }
  return [0, 0, 0];
}

export const mix = (a: RGB, b: RGB, p: number): RGB => {
  const q = clamp(p);
  return [lerp(a[0], b[0], q), lerp(a[1], b[1], q), lerp(a[2], b[2], q)];
};

export const css = (c: RGB) => `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`;
