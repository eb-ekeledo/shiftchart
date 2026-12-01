import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Shiftchart, type View } from "../src";
import { Card, Cube, NotePencil, Package, ReceiptX, UserCircle } from "./icons";

const BASE = [
  { label: "orders.created", value: 14820, icon: <Package /> },
  { label: "payments.captured", value: 11265, icon: <Card /> },
  { label: "orders.updated", value: 9410, icon: <NotePencil /> },
  { label: "customers.updated", value: 6032, icon: <UserCircle /> },
  { label: "refunds.issued", value: 3918, icon: <ReceiptX /> },
  { label: "inventory.low", value: 2765, icon: <Cube /> },
];

const reshuffle = () =>
  BASE.map((d) => ({ ...d, value: Math.round(d.value * (0.55 + Math.random() * 0.9)) })).sort((a, b) => b.value - a.value);

function App() {
  const params = new URLSearchParams(location.search);
  const [theme, setTheme] = useState<"light" | "dark">(params.get("theme") === "dark" ? "dark" : "light");
  const [items, setItems] = useState(BASE);
  const [view, setView] = useState<View>((params.get("view") as View) || "bars");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const copy = () => {
    navigator.clipboard?.writeText("npm i shiftchart");
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  const card = (
    <Shiftchart
      title="By event type"
      period="This week"
      unit="delivered"
      totalLabel="All events"
      badge="↑ 8.2%"
      shareLabel="of all"
      ringLabel="6 event types"
      monoLabels
      theme={theme}
      view={view}
      onViewChange={setView}
      items={items}
      height={params.has("embed") ? 520 : 560}
    />
  );

  // ?embed shows the card alone, for recordings and iframes.
  if (params.has("embed")) {
    const z = Number(params.get("zoom")) || 1;
    return <div className="embed" style={{ transform: `scale(${z})` }}>{card}</div>;
  }

  return (
    <main className="wrap">
      <div className="top">
        <div>
          <h1>Shiftchart</h1>
          <p className="lede">One card, four ways to see a total. Switch views and every shape travels to its new place.</p>
        </div>
        <button className="install" onClick={copy} aria-label="Copy install command">
          {copied ? "Copied" : "npm i shiftchart"}
          <svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M216,32H88a8,8,0,0,0-8,8V80H40a8,8,0,0,0-8,8V216a8,8,0,0,0,8,8H168a8,8,0,0,0,8-8V176h40a8,8,0,0,0,8-8V40A8,8,0,0,0,216,32ZM160,208H48V96H160Zm48-48H176V88a8,8,0,0,0-8-8H96V48H208Z" /></svg>
        </button>
      </div>

      {card}

      <div className="controls">
        <div className="seg" role="group" aria-label="Theme">
          <button aria-pressed={theme === "light"} onClick={() => setTheme("light")}>Light</button>
          <button aria-pressed={theme === "dark"} onClick={() => setTheme("dark")}>Dark</button>
        </div>
        <button className="btn" onClick={() => setItems(reshuffle())}>New numbers</button>
      </div>
      <p className="hint">Hover any shape to read it. Arrow keys work too.</p>

      <pre>{`import { Shiftchart } from "shiftchart";

<Shiftchart
  title="By event type"
  period="This week"
  unit="delivered"
  items={[
    { label: "orders.created", value: 14820, icon: <Package /> },
    { label: "payments.captured", value: 11265, icon: <Card /> },
    `}<span className="c">{"// …"}</span>{`
  ]}
/>`}</pre>

      <footer>
        <span>Free and open source, MIT licence.</span>
        <a href="https://github.com/eb-ekeledo/shiftchart">GitHub</a>
        <a href="https://www.ebere.design">Made by Ebere</a>
      </footer>
    </main>
  );
}

createRoot(document.getElementById("app")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
