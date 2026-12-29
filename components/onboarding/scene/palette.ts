/**
 * Paint for the market scene. These are the colours of the illustration, like
 * the pixels of a photograph: nothing outside this folder should use them.
 */
export type ScenePalette = {
  /** One sky per stop: morning, noon, late afternoon, dusk. */
  sky: [string, string, string, string];
  sun: string;
  far: string;
  leaf: string;
  leafDark: string;
  trunk: string;
  kiosk: string;
  kioskDark: string;
  wall: string;
  road: string;
  kerb: string;
  dash: string;
  shop: string;
  shopDark: string;
  trim: string;
  inside: string;
  shelf: string;
  shutter: string;
  shutterLine: string;
  awning: string;
  awningAlt: string;
  house: string;
  houseShade: string;
  roof: string;
  door: string;
  doorDark: string;
  glass: string;
  glow: string;
  skinA: string;
  skinB: string;
  hair: string;
  orange: string;
  gold: string;
  green: string;
  indigo: string;
  plum: string;
  cream: string;
  straw: string;
  strawDark: string;
  metal: string;
  tyre: string;
  tag: string;
  tagInk: string;
};

export const day: ScenePalette = {
  sky: ["#FBD9A5", "#F8C877", "#F2A66E", "#C9603C"],
  sun: "#FFF1CF",
  far: "rgba(110,52,18,0.16)",
  leaf: "#3F7F55",
  leafDark: "#2C6242",
  trunk: "#6B4630",
  kiosk: "#E9B23C",
  kioskDark: "#C98F22",
  wall: "#EFD9B8",
  road: "#4A3B33",
  kerb: "#D9B98F",
  dash: "#F3DDB4",
  shop: "#1F6A63",
  shopDark: "#164F4A",
  trim: "#FFF6E6",
  inside: "#3B2419",
  shelf: "#7A4E33",
  shutter: "#C9C2B4",
  shutterLine: "#A9A192",
  awning: "#C23D0E",
  awningAlt: "#FFF6E6",
  house: "#FBE7CB",
  houseShade: "#E9CDA6",
  roof: "#7C3A22",
  door: "#1F6A63",
  doorDark: "#164F4A",
  glass: "#FFD98A",
  glow: "#FFCB6B",
  skinA: "#6E4328",
  skinB: "#8A5633",
  hair: "#1C1411",
  orange: "#D9480F",
  gold: "#F0B12F",
  green: "#1F7A4D",
  indigo: "#2E3F78",
  plum: "#7B2D4E",
  cream: "#FFF6E6",
  straw: "#E7BF7B",
  strawDark: "#B98645",
  metal: "#B9B3A8",
  tyre: "#241C18",
  tag: "#FFFFFF",
  tagInk: "#16140F",
};

export const night: ScenePalette = {
  ...day,
  sky: ["#2B2030", "#2A1F33", "#33202B", "#3A1D1B"],
  sun: "#F4E3BE",
  far: "rgba(0,0,0,0.26)",
  leaf: "#2B5540",
  leafDark: "#1F4130",
  trunk: "#46301F",
  kiosk: "#9C7427",
  kioskDark: "#7A591B",
  wall: "#5B4A40",
  road: "#1D1814",
  kerb: "#5A4634",
  dash: "#8B7658",
  shop: "#1C5751",
  shopDark: "#133F3B",
  trim: "#E9DCC4",
  inside: "#8A5426",
  shelf: "#5A371F",
  shutter: "#7D766B",
  shutterLine: "#655F55",
  awning: "#C8471A",
  awningAlt: "#E9DCC4",
  house: "#8C6E58",
  houseShade: "#745845",
  roof: "#45231A",
  door: "#1C5751",
  doorDark: "#133F3B",
  glass: "#FFCF75",
  glow: "#FFC45C",
};
