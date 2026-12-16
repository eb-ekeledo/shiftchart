import { makeLayout, DOT, type Layout, type View, type Shape, type IconState } from "./geometry";
import { clamp, lerp, easeOut, easeInOut, easeMove, easeForm, parseColor, mix, css, type RGB } from "./math";
import type { Palette } from "./palette";

const STAGGER = 0.028; // seconds between each shape setting off
const MORPH = 0.74; // seconds for one shape to make the whole trip
const COUNT = 0.48; // seconds for the big number to count
const DATA = 0.6; // seconds for values to ease to new data
const FADE = 0.16; // seconds for a view's labels to fade

export type EngineConfig = {
  values: number[];
  labels: string[];
  view: View;
  palette: Palette;
  formatValue: (n: number) => string;
  formatHeadline: (n: number) => string;
  totalLabel: string;
  badge?: string;
  badgeTone: "up" | "down" | "neutral";
  shareLabel: string;
  ringLabel: string;
  monoLabels: boolean;
  height: number;
  reducedMotion: boolean;
};

type Colors = Record<
  "rest" | "dim" | "accent" | "onAccent" | "iconOn" | "iconOff" | "iconDim" | "ink" | "label" | "value" | "valueDim",
  RGB
>;

type Morph = { from: Shape[]; fromIcons: IconState[]; to: View; t0: number; dur: number };

const now = () => performance.now() / 1000;
const q = <T extends Element>(root: Element, k: string) => root.querySelector(`[data-sc="${k}"]`) as T | null;

/** Splits "9.4K" into "9.4" and "K" so the letter can be drawn lighter. */
function splitUnit(s: string): [string, string] {
  const m = s.match(/^(.*?[\d.,])([^\d.,]*)$/);
  return m ? [m[1], m[2]] : [s, ""];
}

export class Engine {
  private root: HTMLElement;
  private cfg: EngineConfig;
  private W = 600;
  private L: Layout;
  private col!: Colors;

  // values ease to new data
  private shown: number[];
  private valFrom: number[];
  private valTo: number[];
  private valT0 = -1e9;

  private view: View;
  private morph: Morph | null = null;

  // hover
  private h: number[];
  private pointer: { x: number; y: number } | null = null;
  private keyIndex = -1;
  private hovered = -1;

  // view label fades
  private labelW: Record<View, number> = { bars: 0, rows: 0, blocks: 0, ring: 0 };

  // headline
  private hl = { cur: -1, prev: null as number | null, tc: -1e9, numFrom: 0, numT0: -1e9 };
  private pct = { from: 0, to: 0, t0: -1e9 };
  private pillCache: Record<string, number> = {};
  private measure: HTMLSpanElement | null;
  private labelWidth = -1;

  private raf = 0;
  private last = now();
  private busyUntil = 0;
  private dead = false;

  constructor(root: HTMLElement, cfg: EngineConfig) {
    this.root = root;
    this.cfg = cfg;
    this.view = cfg.view;
    this.shown = cfg.values.slice();
    this.valFrom = cfg.values.slice();
    this.valTo = cfg.values.slice();
    this.h = cfg.values.map(() => 0);
    this.labelW[cfg.view] = 1;
    // offsetWidth ignores CSS transforms, so a card inside a scaled parent still lays out at its real width.
    this.W = root.offsetWidth || root.getBoundingClientRect().width || 600;
    this.L = makeLayout(this.shown, this.W, cfg.height);
    this.hl.numFrom = this.headlineTarget(-1);
    this.measure = q<HTMLSpanElement>(root, "measure");
    this.setColors();
    this.kick(0.1);
  }

  destroy() {
    this.dead = true;
    cancelAnimationFrame(this.raf);
  }

  // ---------- inputs ----------

  update(cfg: EngineConfig) {
    const prev = this.cfg;
    this.cfg = cfg;
    if (cfg.palette !== prev.palette) this.setColors();
    if (cfg.values.length !== this.shown.length) {
      // A different number of items: start fresh.
      this.shown = cfg.values.slice();
      this.valFrom = cfg.values.slice();
      this.valTo = cfg.values.slice();
      this.h = cfg.values.map(() => 0);
      this.morph = null;
      this.view = cfg.view;
      this.labelW = { bars: 0, rows: 0, blocks: 0, ring: 0, [cfg.view]: 1 };
      this.hl = { cur: -1, prev: null, tc: -1e9, numFrom: this.headlineTarget(-1), numT0: -1e9 };
    } else if (cfg.values.some((v, i) => v !== this.valTo[i])) {
      this.valFrom = this.shown.slice();
      this.valTo = cfg.values.slice();
      this.valT0 = cfg.reducedMotion ? -1e9 : now();
    }
    if (cfg.view !== this.view) this.setView(cfg.view);
    this.pillCache = {};
    if (cfg.labels.join() !== prev.labels.join() || cfg.monoLabels !== prev.monoLabels) this.labelWidth = -1;
    this.kick(DATA + 0.2);
  }

  resize(width: number) {
    if (Math.abs(width - this.W) < 0.5) return;
    this.W = width;
    this.kick(0.05);
  }

  setPointer(p: { x: number; y: number } | null) {
    this.pointer = p;
    if (p) this.keyIndex = -1;
    this.kick(0.8);
  }

  /** Keyboard: move the highlight. dir = +1 / -1, or 0 to clear. */
  step(dir: number) {
    const n = this.shown.length;
    if (dir === 0) this.keyIndex = -1;
    else this.keyIndex = this.keyIndex < 0 ? (dir > 0 ? 0 : n - 1) : (this.keyIndex + dir + n) % n;
    this.kick(0.8);
  }

  fontsChanged() {
    this.pillCache = {};
    this.labelWidth = -1;
    this.kick(0.05);
  }

  private setColors() {
    const p = this.cfg.palette;
    const c = (k: keyof Palette) => parseColor(p[k] as string);
    this.col = {
      rest: c("rest"), dim: c("dim"), accent: c("accent"), onAccent: c("onAccent"),
      iconOn: c("iconOn"), iconOff: c("iconOff"), iconDim: c("iconDim"),
      ink: c("ink"), label: c("label"), value: c("value"), valueDim: c("valueDim"),
    };
  }

  private setView(to: View) {
    const t = now();
    const n = this.shown.length;
    const from: Shape[] = [];
    const fromIcons: IconState[] = [];
    for (let i = 0; i < n; i++) {
      const s = this.stateAt(i, t);
      from.push(s.shape);
      fromIcons.push(s.icon);
    }
    this.view = to;
    this.morph = { from, fromIcons, to, t0: t, dur: this.cfg.reducedMotion ? 0.001 : MORPH };
    this.kick(MORPH + n * STAGGER + 0.6);
  }

  private kick(extra: number) {
    this.busyUntil = Math.max(this.busyUntil, now() + extra);
    if (!this.raf && !this.dead) {
      this.last = now();
      this.raf = requestAnimationFrame(this.frame);
    }
  }

  private frame = () => {
    this.raf = 0;
    if (this.dead) return;
    const t = now();
    const dt = Math.min(0.05, t - this.last);
    this.last = t;
    this.render(t, dt);
    if (t < this.busyUntil) this.raf = requestAnimationFrame(this.frame);
  };

  // ---------- motion ----------

  /** How far item i is through the current trip (1 = landed). */
  private progress(i: number, t: number) {
    const m = this.morph;
    if (!m) return 1;
    return clamp((t - m.t0 - i * STAGGER) / m.dur);
  }

  private settled(t: number) {
    return this.progress(this.shown.length - 1, t) >= 0.9;
  }

  /**
   * Where item i is at time t. During a switch each shape closes into a small
   * pill as it sets off, travels on a gentle curve, and opens on arrival.
   */
  private stateAt(i: number, t: number): { shape: Shape; icon: IconState; p: number } {
    const L = this.L;
    const m = this.morph;
    const p = this.progress(i, t);
    if (!m || p >= 1) return { shape: L.settledShape(this.view, i), icon: L.settledIcon(this.view, i), p: 1 };

    const a = easeForm(p / 0.52), b = easeForm((p - 0.48) / 0.52), mv = easeMove(p);
    const src = m.from[i];
    const sC = L.shapeCenter(src, i), dC = L.centerOf(m.to, i);
    const dx = dC.x - sC.x, dy = dC.y - sC.y, dist = Math.hypot(dx, dy) || 1;
    const bend = Math.sin(Math.PI * mv) * Math.min(40, dist * 0.12);
    const cx = lerp(sC.x, dC.x, mv) + (dy / dist) * bend;
    const cy = lerp(sC.y, dC.y, mv) - (dx / dist) * bend;
    const mid = L.ringMid(i);

    let shape: Shape;
    if (p < 0.5) {
      if (src.kind === "arc") {
        shape = { kind: "arc", s: src.s * (1 - a), th: lerp(src.th, DOT, a), ox: cx - mid.x, oy: cy - mid.y };
      } else {
        const w = lerp(src.w, DOT, a), h = lerp(src.h, DOT, a);
        shape = { kind: "rect", x: cx - w / 2, y: cy - h / 2, w, h, r: lerp(src.r, DOT / 2, a) };
      }
    } else if (m.to === "ring") {
      shape = { kind: "arc", s: b, th: lerp(DOT, L.ring.T, b), ox: cx - mid.x, oy: cy - mid.y };
    } else {
      const R = L.rectOf(m.to, i);
      const w = lerp(DOT, R.w, b), h = lerp(DOT, R.h, b);
      shape = { kind: "rect", x: cx - w / 2, y: cy - h / 2, w, h, r: lerp(DOT / 2, R.r, b) };
    }

    const A = m.fromIcons[i], B = L.iconAt(m.to, i);
    const icon: IconState =
      p < 0.5
        ? { x: lerp(A.x, cx, a), y: lerp(A.y, cy, a), on: lerp(A.on, 1, a), sz: lerp(A.sz, 17, a) }
        : { x: lerp(cx, B.x, b), y: lerp(cy, B.y, b), on: lerp(1, L.iconOn(m.to), b), sz: lerp(17, 20, b) };
    return { shape, icon, p };
  }

  private headlineTarget(c: number) {
    return c < 0 ? this.shown.reduce((a, b) => a + b, 0) : this.shown[c];
  }

  // ---------- drawing ----------

  private render(t: number, dt: number) {
    const cfg = this.cfg, root = this.root, col = this.col;
    const n = this.shown.length;
    const reduced = cfg.reducedMotion;

    // Values ease toward new data.
    const vp = easeInOut((t - this.valT0) / DATA);
    for (let i = 0; i < n; i++) this.shown[i] = lerp(this.valFrom[i], this.valTo[i], vp);
    const H = cfg.height;
    if (this.labelWidth < 0) {
      let w = 0;
      for (let i = 0; i < n; i++) {
        const el = q<SVGTextElement>(this.root, `rl${i}`);
        if (el) w = Math.max(w, el.getComputedTextLength());
      }
      this.labelWidth = w;
    }
    // Room for the widest number in rows (about 8.6px per character at 14px).
    const valueW = Math.max(...this.valTo.map((v) => cfg.formatValue(Math.round(v)).length), 1) * 8.6;
    const L = (this.L = makeLayout(this.shown, this.W, H, this.labelWidth, valueW));
    if (this.morph && this.progress(n - 1, t) >= 1) this.morph = null;

    // What is hovered.
    const settled = this.settled(t);
    let target = -1;
    if (this.keyIndex >= 0) target = this.keyIndex;
    else if (this.pointer && settled) target = L.hit(this.view, this.pointer.x, this.pointer.y);
    const k = reduced ? 1 : 1 - Math.exp(-18 * dt);
    for (let i = 0; i < n; i++) this.h[i] += ((i === target ? 1 : 0) - this.h[i]) * k;
    const h = this.h;
    const any = Math.min(1, h.reduce((a, b) => a + b, 0));
    if (target !== this.hovered) this.onHoverChange(target, t);

    // Label fades per view.
    const lastP = this.progress(n - 1, t);
    (Object.keys(this.labelW) as View[]).forEach((v) => {
      const on = v === this.view && (!this.morph || lastP > 0.8);
      this.labelW[v] = reduced ? (on ? 1 : 0) : clamp(this.labelW[v] + (on ? 1 : -1) * (dt / FADE));
    });
    const wB = easeOut(this.labelW.bars), wR = easeOut(this.labelW.rows);
    const wK = easeOut(this.labelW.blocks), wG = easeOut(this.labelW.ring);

    const svg = q<SVGSVGElement>(root, "svg");
    if (!svg) return;
    svg.setAttribute("width", String(this.W));
    svg.setAttribute("height", String(H));
    svg.setAttribute("viewBox", `0 0 ${this.W} ${H}`);

    const set = (el: Element | null, attrs: Record<string, string | number>) => {
      if (!el) return;
      for (const a in attrs) el.setAttribute(a, String(attrs[a]));
    };
    const rect = (el: Element | null, r: { x: number; y: number; w: number; h: number; r: number }, op: number) =>
      set(el, { x: r.x, y: r.y, width: Math.max(0, r.w), height: Math.max(0, r.h), rx: Math.max(0, Math.min(r.r, r.h / 2, r.w / 2)), opacity: op });

    // Tracks and row furniture.
    for (let i = 0; i < n; i++) {
      rect(q(root, `bt${i}`), L.barTrack(i), wB);
      const cy = L.rowCy(i);
      rect(q(root, `rt${i}`), { x: L.tx0, y: cy - 9, w: L.tw, h: 18, r: 9 }, wR);
      rect(q(root, `rh${i}`), { x: L.x0 - 8, y: L.ry0 + L.rh * i + 3, w: L.pw + 16, h: L.rh - 6, r: 10 }, wR * h[i]);
      if (i > 0)
        rect(q(root, `rd${i}`), { x: L.x0, y: L.ry0 + L.rh * i - 0.5, w: L.pw, h: 1, r: 0 }, wR * (1 - Math.max(h[i - 1], h[i])));
    }
    set(q(root, "guide"), { cx: L.ring.cx, cy: L.ring.cy, r: Math.max(0, L.ring.R - L.ring.T / 2 - 14), opacity: wG * 0.9 });

    // Shapes and icons.
    for (let i = 0; i < n; i++) {
      const { shape: s, icon: ic, p } = this.stateAt(i, t);
      const hv = h[i];
      const fill = css(mix(mix(col.rest, col.dim, any * (1 - hv)), col.accent, hv));
      const box = q(root, `s${i}`), arc = q(root, `a${i}`);
      const travelling = p > 0 && p < 1;
      if (s.kind === "rect") {
        rect(box, s, 1);
        set(box, { fill, "stroke-width": travelling ? 4 : 0 });
        set(arc, { opacity: 0 });
      } else {
        const A = L.arcs[i], sp = A.s * s.s, th = s.th + (this.view === "ring" && !travelling ? 8 * hv : 0);
        const mid = L.ringMid(i);
        if (sp < 0.02) {
          rect(box, { x: mid.x + s.ox - th / 2, y: mid.y + s.oy - th / 2, w: th, h: th, r: th / 2 }, 1);
          set(box, { fill, "stroke-width": 0 });
          set(arc, { opacity: 0 });
        } else {
          const R = L.ring.R, cx = L.ring.cx + s.ox, cy = L.ring.cy + s.oy;
          const a0 = A.m - sp / 2, a1 = A.m + sp / 2;
          const d = `M${cx + R * Math.cos(a0)} ${cy + R * Math.sin(a0)}A${R} ${R} 0 ${sp > Math.PI ? 1 : 0} 1 ${cx + R * Math.cos(a1)} ${cy + R * Math.sin(a1)}`;
          set(arc, { d, stroke: fill, "stroke-width": th, opacity: 1 });
          set(box, { opacity: 0 });
        }
      }

      const iconEl = q<HTMLElement>(root, `ic${i}`);
      if (iconEl) {
        const off = mix(mix(col.iconOff, col.ink, hv), col.iconDim, any * (1 - hv) * 0.6);
        const on = mix(mix(col.iconOn, col.iconDim, any * (1 - hv)), col.onAccent, hv);
        iconEl.style.color = css(mix(off, on, ic.on));
        iconEl.style.width = iconEl.style.height = `${ic.sz}px`;
        iconEl.style.transform = `translate(${ic.x - ic.sz / 2}px,${ic.y - ic.sz / 2}px)`;
      }

      // Row labels and numbers.
      const rl = q(root, `rl${i}`), rv = q(root, `rv${i}`);
      const rOp = wR * (1 - any * (1 - hv) * 0.5);
      const cy = L.rowCy(i);
      set(rl, { x: L.x0 + 36, y: cy + 4.5, opacity: rOp, fill: css(mix(col.label, col.ink, hv)) });
      set(rv, { x: L.x1 - 2, y: cy + 5, opacity: rOp, fill: css(mix(col.value, col.ink, hv)) });
      if (rv) rv.textContent = cfg.formatValue(Math.round(this.shown[i]));

      // Block numbers.
      const kv = q(root, `kv${i}`);
      const b = L.sq[i];
      const big = b.h > 96, fits = b.w > 64 && b.h > 72;
      set(kv, {
        x: b.x + 16, y: b.y + b.h - (big ? 17 : 14), "font-size": big ? 18 : 15,
        opacity: fits ? wK * (1 - any * (1 - hv) * 0.2) : 0,
        fill: css(mix(mix(col.value, col.valueDim, any * (1 - hv)), col.onAccent, hv)),
      });
      if (kv) kv.textContent = cfg.formatValue(Math.round(this.shown[i]));
    }

    // Ring centre.
    const total = this.shown.reduce((a, b) => a + b, 0) || 1;
    const aP = easeInOut((any - 0.5) / 0.5), aL = easeInOut((0.5 - any) / 0.5);
    const pv = lerp(this.pct.from, this.pct.to, reduced ? 1 : easeOut((t - this.pct.t0) / COUNT));
    const rc0 = q(root, "rc0"), rc1 = q(root, "rc1"), rc2 = q(root, "rc2");
    set(rc0, { x: L.ring.cx, y: L.ring.cy + 5, opacity: wG * aL });
    if (rc0) rc0.textContent = cfg.ringLabel;
    set(rc1, { x: L.ring.cx, y: L.ring.cy + 6 + 4 * (1 - any), opacity: wG * aP });
    if (rc1) rc1.textContent = `${Math.round(pv)}%`;
    set(rc2, { x: L.ring.cx, y: L.ring.cy + 28, opacity: wG * aP });
    if (rc2) rc2.textContent = cfg.shareLabel;

    this.renderHeadline(t, total);
  }

  private onHoverChange(c: number, t: number) {
    const prevC = this.hovered;
    this.hovered = c;
    this.hl.numFrom = this.currentNumber(t);
    this.hl.numT0 = t;
    this.hl.prev = prevC;
    this.hl.cur = c;
    this.hl.tc = t;
    if (c >= 0) {
      const total = this.shown.reduce((a, b) => a + b, 0) || 1;
      this.pct.from = lerp(this.pct.from, this.pct.to, easeOut((t - this.pct.t0) / COUNT));
      if (prevC < 0) this.pct.from = (this.shown[c] / total) * 100;
      this.pct.to = (this.shown[c] / total) * 100;
      this.pct.t0 = t;
    }
    this.kick(0.8);
  }

  private currentNumber(t: number) {
    const p = this.cfg.reducedMotion ? 1 : easeOut((t - this.hl.numT0) / COUNT);
    return lerp(this.hl.numFrom, this.headlineTarget(this.hl.cur), p);
  }

  private pillWidth(text: string) {
    if (!text) return 0;
    if (this.pillCache[text] == null && this.measure) {
      this.measure.textContent = text;
      // Divide out any CSS scale on a parent, or the pill comes out too narrow and clips its text.
      const r = this.root.getBoundingClientRect().width, w = this.root.offsetWidth;
      const scale = r && w ? r / w : 1;
      this.pillCache[text] = this.measure.getBoundingClientRect().width / scale;
    }
    return this.pillCache[text] ?? 0;
  }

  private renderHeadline(t: number, total: number) {
    const cfg = this.cfg, root = this.root, hl = this.hl;
    const reduced = cfg.reducedMotion;
    const labelOf = (c: number) => (c < 0 ? cfg.totalLabel : cfg.labels[c]);
    const pillOf = (c: number) =>
      c < 0 ? cfg.badge || "" : `${Math.round((this.shown[c] / total) * 100)}% ${cfg.shareLabel}`.trim();
    const toneOf = (c: number) => (c < 0 ? cfg.badgeTone : "neutral");

    // Big number.
    const [main, unit] = splitUnit(cfg.formatHeadline(this.currentNumber(t)));
    const nm = q(root, "numMain"), nu = q(root, "numUnit");
    if (nm && nm.textContent !== main) nm.textContent = main;
    if (nu && nu.textContent !== unit) nu.textContent = unit;

    // Label and pill swap: the old one lifts away, the new one rises in.
    const el = (k: string) => q<HTMLElement>(root, k);
    const l0 = el("l0"), l1 = el("l1"), p0 = el("p0"), p1 = el("p1"), pill = el("pill");
    const dt = t - hl.tc;
    const out = reduced ? 1 : easeOut(dt / 0.15), inn = reduced ? 1 : easeOut((dt - 0.06) / 0.24);
    const setL = (e: HTMLElement | null, c: number, op: number, dy: number, blur: number) => {
      if (!e) return;
      const txt = labelOf(c);
      if (e.textContent !== txt) e.textContent = txt;
      e.className = c >= 0 && cfg.monoLabels ? "sc-mono" : "";
      e.style.opacity = String(op);
      e.style.transform = `translateY(${dy}px)`;
      e.style.filter = blur > 0.05 ? `blur(${blur}px)` : "";
    };
    const setP = (e: HTMLElement | null, c: number, op: number) => {
      if (!e) return;
      const txt = pillOf(c);
      if (e.textContent !== txt) e.textContent = txt;
      e.dataset.tone = toneOf(c);
      e.style.opacity = String(txt ? op : 0);
    };
    if (hl.prev === null) {
      setL(l0, hl.cur, 1, 0, 0);
      if (l1) l1.style.opacity = "0";
      setP(p0, hl.cur, 1);
      if (p1) p1.style.opacity = "0";
      if (pill) pill.style.width = `${this.pillWidth(pillOf(hl.cur))}px`;
    } else {
      setL(l0, hl.prev, 1 - out, -5 * out, 3 * out);
      setL(l1, hl.cur, inn, 5 * (1 - inn), 3 * (1 - inn));
      setP(p0, hl.prev, 1 - out);
      setP(p1, hl.cur, inn);
      const w = lerp(this.pillWidth(pillOf(hl.prev)), this.pillWidth(pillOf(hl.cur)), reduced ? 1 : easeInOut(dt / 0.3));
      if (pill) pill.style.width = `${w}px`;
    }
  }
}
