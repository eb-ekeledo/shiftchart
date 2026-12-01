# Shiftchart

One card, four ways to see a total. Bars, rows, blocks and a ring, and when you switch, every shape travels to its new place instead of fading out.

![Shiftchart switching from bars to rows to blocks to a ring](https://raw.githubusercontent.com/eb-ekeledo/shiftchart/main/media/demo.gif)

**[Try the live demo →](https://shiftchart-tau.vercel.app)**

- **Four views, one component.** Bars, rows, blocks (a treemap) and a ring.
- **Shapes travel.** Each one closes into a small pill, moves on a soft curve, and opens where it belongs.
- **Hover to read.** The big number counts to the hovered item, and the label and badge swap with it.
- **Live data.** Change the numbers and the shapes ease to their new sizes.
- **No dependencies** beyond React. Styles come with it, so there's nothing else to import.
- **Light and dark**, any accent colour, keyboard friendly, and calm when someone has reduced motion turned on.

## Install

```bash
npm i shiftchart
```

## Use

```tsx
import { Shiftchart } from "shiftchart";

export function Deliveries() {
  return (
    <Shiftchart
      title="By event type"
      period="This week"
      unit="delivered"
      totalLabel="All events"
      badge="↑ 8.2%"
      items={[
        { label: "orders.created", value: 14820 },
        { label: "payments.captured", value: 11265 },
        { label: "orders.updated", value: 9410 },
        { label: "customers.updated", value: 6032 },
        { label: "refunds.issued", value: 3918 },
        { label: "inventory.low", value: 2765 },
      ]}
    />
  );
}
```

The card fills the width of whatever it sits in. 560px or wider looks best; it still works on a phone.

### Icons

Give each item an `icon`. Any SVG that uses `currentColor` works, because the chart colours it for you. The demo uses [Phosphor](https://phosphoricons.com) icons.

```tsx
{ label: "orders.created", value: 14820, icon: <Package /> }
```

### Picking the view yourself

By default the card keeps track of its own view. To control it, pass `view` and `onViewChange`:

```tsx
import { Shiftchart, type View } from "shiftchart";

const [view, setView] = useState<View>("ring");
<Shiftchart view={view} onViewChange={setView} items={items} />
```

Offer fewer views, or change the order, with `views={["bars", "ring"]}`.

## Props

| Prop | What it does | Default |
| --- | --- | --- |
| `items` | `{ label, value, icon? }[]`. The parts of the total. | required |
| `title` | Card title. | |
| `period` | Grey text after the title, like "This week". | |
| `unit` | Word after the big number, like "delivered". | |
| `totalLabel` | What the total is called when nothing is hovered. | `"Total"` |
| `badge` | Small badge beside the total, like "↑ 8.2%". | |
| `badgeTone` | `"up"`, `"down"` or `"neutral"`. | `"up"` |
| `shareLabel` | Words after a percentage: "23% **of all**". | `"of total"` |
| `ringLabel` | Text in the middle of the ring. | `"6 items"` (counts your items) |
| `view` / `defaultView` / `onViewChange` | Which view shows. | first of `views` |
| `views` | Views to offer, in order. | all four |
| `formatValue` | How numbers in rows and blocks are written. | `14,820` |
| `formatHeadline` | How the big number is written. | `14.8K` |
| `monoLabels` | Item names in a monospaced font. Nice for code-like names. | `false` |
| `theme` | `"light"` or `"dark"`. | `"light"` |
| `accent` | Colour of the hovered item and the tooltip. | warm black |
| `palette` | Override any colour. See `lightPalette` for the full list. | |
| `height` | Card height in pixels. | `560` |
| `className`, `style` | Passed to the card. | |

### Fonts

The card uses your page's font. Item names in `monoLabels` use `--shiftchart-mono`, which falls back to your system's monospaced font. The demo uses Inter and JetBrains Mono.

## Accessibility

- The view switcher is a real set of tabs. Arrow keys move between them.
- Focus the chart and use the arrow keys to step through each item. Escape clears it.
- A hidden table lists every item and value for screen readers.
- With reduced motion on, views and numbers change straight away.

## Run the demo

```bash
npm install
npm run dev
```

Add `?embed` to the demo address to see the card on its own.

## Credits

Made by [Ebere](https://www.ebere.design). Bars, Rows and Blocks tab icons are from [Phosphor Icons](https://phosphoricons.com) (MIT).

MIT licence.
