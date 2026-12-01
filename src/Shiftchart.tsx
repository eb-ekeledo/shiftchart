import {
  useEffect, useLayoutEffect, useMemo, useRef, useState,
  type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode,
} from "react";
import { ALL_VIEWS, type View } from "./geometry";
import { Engine, type EngineConfig } from "./engine";
import { darkPalette, lightPalette, type Palette } from "./palette";
import { injectStyles } from "./styles";
import { VIEW_NAMES, ViewIcon } from "./viewIcons";

export type ShiftchartItem = {
  /** Name of the item, like "orders.created". */
  label: string;
  /** Its share of the total. */
  value: number;
  /** Optional icon. Any SVG that uses currentColor works best. */
  icon?: ReactNode;
};

export type ShiftchartProps = {
  items: ShiftchartItem[];
  /** Card title, top left. */
  title?: ReactNode;
  /** Small grey text after the title, like "This week". */
  period?: ReactNode;
  /** Word after the big number, like "delivered". */
  unit?: string;
  /** What the big number is called when nothing is hovered. Default "Total". */
  totalLabel?: string;
  /** Small badge next to the total, like "↑ 8.2%". */
  badge?: string;
  /** Badge colour. Default "up" (green). */
  badgeTone?: "up" | "down" | "neutral";
  /** Words after a percentage, like "of all". Default "of total". */
  shareLabel?: string;
  /** Text in the middle of the ring. Default "6 items". */
  ringLabel?: string;
  /** Which view to show (controlled). */
  view?: View;
  /** Which view to start on. Default: the first of `views`. */
  defaultView?: View;
  /** Called when someone picks a view. */
  onViewChange?: (view: View) => void;
  /** Which views to offer, in order. Default all four. */
  views?: View[];
  /** How numbers in rows and blocks are written. Default 14,820. */
  formatValue?: (n: number) => string;
  /** How the big number is written. Default 14.8K. */
  formatHeadline?: (n: number) => string;
  /** Show item names in a monospaced font, nice for code-like names. */
  monoLabels?: boolean;
  /** Light or dark card. Default light. */
  theme?: "light" | "dark";
  /** Colour of the hovered item and the tooltip. */
  accent?: string;
  /** Override any colour. */
  palette?: Partial<Palette>;
  /** Card height in pixels. Default 560. The width fills its container. */
  height?: number;
  className?: string;
  style?: CSSProperties;
};

export type { View, Palette };

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export const formatNumber = (n: number) => Math.round(n).toLocaleString("en-US");
export const formatCompact = (n: number) => {
  const a = Math.abs(n);
  if (a < 1000) return String(Math.round(n));
  if (a < 999950) return `${(n / 1e3).toFixed(1)}K`;
  if (a < 999950000) return `${(n / 1e6).toFixed(1)}M`;
  return `${(n / 1e9).toFixed(1)}B`;
};

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduced(mq.matches);
    on();
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);
  return reduced;
}

const TAB = 42; // tab width + gap

export function Shiftchart(props: ShiftchartProps) {
  const {
    items, title, period, unit, totalLabel = "Total", badge, badgeTone = "up", shareLabel = "of total",
    ringLabel, view, defaultView, onViewChange, views = ALL_VIEWS, formatValue = formatNumber,
    formatHeadline = formatCompact, monoLabels = false, theme = "light", accent, palette,
    height = 560, className, style,
  } = props;

  const [innerView, setInnerView] = useState<View>(defaultView ?? views[0] ?? "bars");
  const wanted = view ?? innerView;
  const current = views.includes(wanted) ? wanted : views[0] ?? "bars";
  const reduced = useReducedMotion();

  const paletteKey = JSON.stringify(palette ?? {});
  const pal = useMemo<Palette>(
    () => ({ ...(theme === "dark" ? darkPalette : lightPalette), ...(palette ?? {}), ...(accent ? { accent } : {}) }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [theme, accent, paletteKey],
  );

  const cfg: EngineConfig = {
    values: items.map((d) => Math.max(0, d.value)),
    labels: items.map((d) => d.label),
    view: current,
    palette: pal,
    formatValue,
    formatHeadline,
    totalLabel,
    badge,
    badgeTone,
    shareLabel,
    ringLabel: ringLabel ?? `${items.length} ${items.length === 1 ? "item" : "items"}`,
    monoLabels,
    height,
    reducedMotion: reduced,
  };
  const cfgRef = useRef(cfg);
  cfgRef.current = cfg;

  const rootRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Engine | null>(null);

  useIsoLayoutEffect(() => {
    injectStyles();
    const root = rootRef.current;
    if (!root) return;
    const engine = new Engine(root, cfgRef.current);
    engineRef.current = engine;
    const ro = new ResizeObserver(([e]) => engine.resize(e.contentRect.width));
    ro.observe(root);
    document.fonts?.ready.then(() => engine.fontsChanged());
    return () => {
      ro.disconnect();
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useIsoLayoutEffect(() => {
    engineRef.current?.update(cfg);
  });

  const pick = (v: View) => {
    if (v === current) return;
    if (view === undefined) setInnerView(v);
    onViewChange?.(v);
  };

  // Switcher state
  const [hoverTab, setHoverTab] = useState(-1);
  const [pressed, setPressed] = useState(false);
  const activeIdx = Math.max(0, views.indexOf(current));

  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const j = (i + dir + views.length) % views.length;
    pick(views[j]);
    const btns = rootRef.current?.querySelectorAll<HTMLButtonElement>(".sc-tab");
    btns?.[j]?.focus();
  };

  const localPoint = (e: PointerEvent) => {
    const el = rootRef.current!;
    const r = el.getBoundingClientRect();
    const s = r.width / (el.offsetWidth || r.width) || 1; // works inside scaled parents too
    return { x: (e.clientX - r.left) / s, y: (e.clientY - r.top) / s };
  };

  const onChartKey = (e: KeyboardEvent<SVGSVGElement>) => {
    const k = e.key;
    const dir = k === "ArrowRight" || k === "ArrowDown" ? 1 : k === "ArrowLeft" || k === "ArrowUp" ? -1 : k === "Escape" ? 0 : null;
    if (dir === null) return;
    e.preventDefault();
    engineRef.current?.step(dir);
  };

  const vars = {
    "--sc-surface": pal.surface, "--sc-border": pal.border, "--sc-ink": pal.ink, "--sc-muted": pal.muted,
    "--sc-label": pal.label, "--sc-unit": pal.unit, "--sc-accent": pal.accent, "--sc-on-accent": pal.onAccent,
    "--sc-rail": pal.rail, "--sc-rail-thumb": pal.railThumb, "--sc-rail-icon": pal.railIcon,
    "--sc-up-bg": pal.up[0], "--sc-up-fg": pal.up[1], "--sc-down-bg": pal.down[0], "--sc-down-fg": pal.down[1],
    "--sc-neutral-bg": pal.neutral[0], "--sc-neutral-fg": pal.neutral[1],
  } as CSSProperties;

  const n = items.length;
  const idx = Array.from({ length: n }, (_, i) => i);
  const titleText = typeof title === "string" ? title : "Chart";

  return (
    <div ref={rootRef} className={`sc${className ? ` ${className}` : ""}`} style={{ ...vars, height, ...style }}>
      <svg
        data-sc="svg"
        className="sc-svg"
        width={600}
        height={height}
        tabIndex={0}
        role="img"
        aria-label={`${titleText}, shown as ${VIEW_NAMES[current].toLowerCase()}. Use the arrow keys to read each item.`}
        onPointerMove={(e) => engineRef.current?.setPointer(localPoint(e))}
        onPointerDown={(e) => engineRef.current?.setPointer(localPoint(e))}
        onPointerLeave={(e) => e.pointerType === "mouse" && engineRef.current?.setPointer(null)}
        onKeyDown={onChartKey}
        onBlur={() => {
          engineRef.current?.step(0);
          engineRef.current?.setPointer(null);
        }}
      >
        <g fill={pal.track}>{idx.map((i) => <rect key={i} data-sc={`bt${i}`} />)}</g>
        <g fill={pal.track}>{idx.map((i) => <rect key={i} data-sc={`rt${i}`} />)}</g>
        <g fill={pal.divider}>{idx.slice(1).map((i) => <rect key={i} data-sc={`rd${i}`} />)}</g>
        <g fill={pal.rowHover}>{idx.map((i) => <rect key={i} data-sc={`rh${i}`} />)}</g>
        <circle data-sc="guide" fill="none" stroke={pal.guide} strokeWidth={1} />
        {idx.map((i) => (
          <g key={i}>
            <rect data-sc={`s${i}`} stroke={pal.surface} strokeWidth={0} paintOrder="stroke" />
            <path data-sc={`a${i}`} fill="none" strokeLinecap="round" opacity={0} />
          </g>
        ))}
        {idx.map((i) => (
          <g key={i}>
            <text data-sc={`rl${i}`} className={monoLabels ? "sc-mono" : undefined} fontSize={13} opacity={0}>
              {items[i].label}
            </text>
            <text data-sc={`rv${i}`} fontSize={14} fontWeight={500} textAnchor="end" opacity={0} style={{ fontVariantNumeric: "tabular-nums" }} />
            <text data-sc={`kv${i}`} fontWeight={500} opacity={0} style={{ fontVariantNumeric: "tabular-nums" }} />
          </g>
        ))}
        <text data-sc="rc0" textAnchor="middle" fontSize={14} fill={pal.muted} opacity={0} />
        <text data-sc="rc1" textAnchor="middle" fontSize={34} fontWeight={600} fill={pal.ink} opacity={0} letterSpacing="-0.02em" />
        <text data-sc="rc2" textAnchor="middle" fontSize={12.5} fill={pal.muted} opacity={0} />
      </svg>

      <div className="sc-icons" aria-hidden="true">
        {idx.map((i) => (
          <div key={i} data-sc={`ic${i}`} className="sc-icon">
            {items[i].icon}
          </div>
        ))}
      </div>

      <div className="sc-hd">
        <div className="sc-title">
          {title}
          {period ? <span className="sc-period">{period}</span> : null}
        </div>
        {views.length > 1 ? (
          <div
            className="sc-rail"
            role="tablist"
            aria-label="Chart type"
            data-hover={hoverTab < 0 ? undefined : hoverTab === activeIdx ? "active" : String(hoverTab)}
            style={{ "--sc-hx": `${Math.max(0, hoverTab) * TAB}px`, "--sc-tx": `${3 + 20 + Math.max(0, hoverTab) * TAB}px` } as CSSProperties}
            onPointerLeave={() => {
              setHoverTab(-1);
              setPressed(false);
            }}
          >
            <div className="sc-hover" />
            <div className="sc-thumb" style={{ "--sc-x": `${activeIdx * TAB}px`, "--sc-s": pressed ? 0.93 : 1 } as CSSProperties} />
            {views.map((v, i) => (
              <button
                key={v}
                type="button"
                role="tab"
                className="sc-tab"
                aria-selected={v === current}
                aria-label={VIEW_NAMES[v]}
                tabIndex={v === current ? 0 : -1}
                onPointerEnter={(e) => e.pointerType === "mouse" && setHoverTab(i)}
                onPointerDown={() => setPressed(true)}
                onPointerUp={() => setPressed(false)}
                onClick={() => pick(v)}
                onKeyDown={(e) => onTabKey(e, i)}
              >
                <ViewIcon view={v} />
              </button>
            ))}
            <div className="sc-tip" aria-hidden="true">
              {hoverTab >= 0 ? VIEW_NAMES[views[hoverTab]] : ""}
            </div>
          </div>
        ) : null}
      </div>

      <div className="sc-lbl" aria-hidden="true">
        <span data-sc="l0" />
        <span data-sc="l1" />
      </div>
      <div className="sc-row" aria-hidden="true">
        <div className="sc-num">
          <span data-sc="numMain" />
          <span data-sc="numUnit" />
        </div>
        {unit ? <span className="sc-suf">{unit}</span> : null}
        <div className="sc-pill" data-sc="pill">
          <span data-sc="p0" />
          <span data-sc="p1" />
          <span className="sc-measure" data-sc="measure" />
        </div>
      </div>

      <table className="sc-sr">
        <caption>{titleText}</caption>
        <tbody>
          {items.map((d, i) => (
            <tr key={i}>
              <th scope="row">{d.label}</th>
              <td>{formatValue(d.value)}</td>
            </tr>
          ))}
          <tr>
            <th scope="row">{totalLabel}</th>
            <td>{formatValue(items.reduce((a, b) => a + b.value, 0))}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
