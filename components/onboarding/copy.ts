import { cloth } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";

/** The tour: orange and the page's own white or black, turn about. Each page's button wears the next page's colour, because it becomes it. */
export const TOUR = [
  {
    key: "bag",
    ground: "accent",
    title: "All the shops.\nOne bag.",
    body: "Fill one cart from shops and markets across Ghana, and pay once.",
  },
  {
    key: "price",
    ground: "page",
    title: "Name\nyour price.",
    body: "Many sellers take offers. Send yours and settle it in the app.",
  },
  {
    key: "road",
    ground: "accent",
    title: "Watch it\ncome to you.",
    body: "Follow every order from the shop’s door to yours.",
  },
  {
    key: "go",
    ground: "page",
    title: "Ready when\nyou are.",
    body: "Look around freely. Make an account when you want to buy.",
  },
] as const;

/** What each page is painted with, in the light or the dark theme. */
export function useGrounds() {
  const { colors } = useTheme();
  return { accent: cloth.dot, page: { fill: colors.background, ink: colors.foreground } };
}
