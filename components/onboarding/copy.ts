import { cloth } from "@/constants/theme";

/** The tour, one colour a page. Each page's button wears the next page's colour, because it becomes it. */
export const TOUR = [
  {
    key: "bag",
    cloth: cloth.dot,
    title: "All the shops.\nOne bag.",
    body: "Fill one cart from shops and markets across Ghana, and pay once.",
  },
  {
    key: "price",
    cloth: cloth.maize,
    title: "Name\nyour price.",
    body: "Many sellers take offers. Send yours and settle it in the app.",
  },
  {
    key: "road",
    cloth: cloth.indigo,
    title: "Watch it\ncome to you.",
    body: "Follow every order from the shop’s door to yours.",
  },
  {
    key: "go",
    cloth: cloth.night,
    title: "Ready when\nyou are.",
    body: "Look around freely. Make an account when you want to buy.",
  },
] as const;
