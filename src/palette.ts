/** Every colour the card uses. Hex or rgb() strings. */
export type Palette = {
  /** Card background. */
  surface: string;
  /** Hairline around the card. */
  border: string;
  /** Main text. */
  ink: string;
  /** Secondary text (period, unit, ring caption). */
  muted: string;
  /** Row labels. */
  label: string;
  /** Numbers in rows and blocks. */
  value: string;
  /** Faded numbers in blocks when another item is hovered. */
  valueDim: string;
  /** Lighter part of the big number, like the K in 9.4K. */
  unit: string;
  /** Empty track behind bars and rows. */
  track: string;
  /** Hovered row background. */
  rowHover: string;
  /** Lines between rows. */
  divider: string;
  /** Thin circle inside the ring. */
  guide: string;
  /** Shapes at rest. */
  rest: string;
  /** Shapes that are not hovered while something else is. */
  dim: string;
  /** The hovered shape. Also the tooltip. */
  accent: string;
  /** Icons and numbers sitting on the hovered shape. */
  onAccent: string;
  /** Icons sitting on a resting shape (blocks, ring). */
  iconOn: string;
  /** Icons sitting beside a shape (bars, rows). */
  iconOff: string;
  /** Icons when another item is hovered. */
  iconDim: string;
  /** Switcher background. */
  rail: string;
  /** Switcher's moving thumb. */
  railThumb: string;
  /** Switcher icons. */
  railIcon: string;
  /** Badge colours: [background, text]. */
  up: [string, string];
  down: [string, string];
  neutral: [string, string];
};

export const lightPalette: Palette = {
  surface: "#ffffff",
  border: "#eeebe8",
  ink: "#1a1715",
  muted: "#88837f",
  label: "#4d4a48",
  value: "#3d3a38",
  valueDim: "#736e6b",
  unit: "#aba6a2",
  track: "#f8f6f4",
  rowHover: "#faf8f6",
  divider: "#f2f0ee",
  guide: "#f2efec",
  rest: "#e5e2df",
  dim: "#ebe8e5",
  accent: "#2a2520",
  onAccent: "#ffffff",
  iconOn: "#65605d",
  iconOff: "#75706c",
  iconDim: "#a8a39f",
  rail: "#f3f1ef",
  railThumb: "#ffffff",
  railIcon: "#8f8a86",
  up: ["#e7f6ec", "#1f8a4c"],
  down: ["#fdecea", "#c2412d"],
  neutral: ["#f3f1ef", "#595552"],
};

export const darkPalette: Palette = {
  surface: "#1b1917",
  border: "#2b2826",
  ink: "#f5f2ef",
  muted: "#8f8a86",
  label: "#c9c4c0",
  value: "#d9d4d0",
  valueDim: "#8f8a86",
  unit: "#6f6a66",
  track: "#221f1d",
  rowHover: "#242120",
  divider: "#272422",
  guide: "#252220",
  rest: "#3a3633",
  dim: "#2c2927",
  accent: "#f5f2ef",
  onAccent: "#1a1715",
  iconOn: "#b3aeaa",
  iconOff: "#9a9591",
  iconDim: "#5e5955",
  rail: "#252220",
  railThumb: "#3a3633",
  railIcon: "#8f8a86",
  up: ["#163323", "#5fd08f"],
  down: ["#3a1d18", "#f08a76"],
  neutral: ["#2c2927", "#b3aeaa"],
};
