import type { View } from "./geometry";

// Bars, Rows and Blocks use Phosphor Icons (regular weight, MIT licence, phosphoricons.com).
// Ring is drawn for this component: three open arcs.
const PATHS: Record<Exclude<View, "ring">, string> = {
  bars: "M224,200h-8V40a8,8,0,0,0-8-8H152a8,8,0,0,0-8,8V80H96a8,8,0,0,0-8,8v40H48a8,8,0,0,0-8,8v64H32a8,8,0,0,0,0,16H224a8,8,0,0,0,0-16ZM160,48h40V200H160ZM104,96h40V200H104ZM56,144H88v56H56Z",
  rows: "M224,96H184V56a8,8,0,0,0-8-8H56V40a8,8,0,0,0-16,0V216a8,8,0,0,0,16,0v-8h88a8,8,0,0,0,8-8V160h72a8,8,0,0,0,8-8V104A8,8,0,0,0,224,96ZM168,64V96H56V64ZM136,192H56V160h80Zm80-48H56V112H216Z",
  blocks: "M104,40H56A16,16,0,0,0,40,56v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V56A16,16,0,0,0,104,40Zm0,64H56V56h48v48Zm96-64H152a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V56A16,16,0,0,0,200,40Zm0,64H152V56h48v48Zm-96,32H56a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V152A16,16,0,0,0,104,136Zm0,64H56V152h48v48Zm96-64H152a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V152A16,16,0,0,0,200,136Zm0,64H152V152h48v48Z",
};
const RING = ["M154.0 48.1A84 84 0 0 1 172.5 199.2", "M142.6 210.7A84 84 0 0 1 45.8 145.5", "M45.8 110.5A84 84 0 0 1 99.3 49.1"];

export const VIEW_NAMES: Record<View, string> = { bars: "Bars", rows: "Rows", blocks: "Blocks", ring: "Ring" };

export function ViewIcon({ view }: { view: View }) {
  return (
    <svg viewBox="0 0 256 256" aria-hidden="true">
      {view === "ring" ? (
        RING.map((d) => <path key={d} d={d} fill="none" stroke="currentColor" strokeWidth={16} strokeLinecap="round" />)
      ) : (
        <path d={PATHS[view]} fill="currentColor" />
      )}
    </svg>
  );
}
