const tokens = require("./constants/tokens.json");

const cssName = (name) => `--color-${name.replace(/[A-Z]|\d+/g, (part) => `-${part.toLowerCase()}`)}`;
const channels = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)).join(" ");
const variables = (theme) =>
  Object.fromEntries(Object.entries(theme).map(([name, hex]) => [cssName(name), channels(hex)]));

/** A colour that follows the theme and still takes an opacity, as in `bg-accent/50`. */
const color = (name) => `rgb(var(${cssName(name)}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./components/**/*.{js,jsx,ts,tsx}", "./app/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      fontFamily: {
        montserrat: ["Montserrat-Regular", "sans-serif"],
        "montserrat-medium": ["Montserrat-Medium", "sans-serif"],
        "montserrat-semiBold": ["Montserrat-SemiBold", "sans-serif"],
        "montserrat-bold": ["Montserrat-Bold", "sans-serif"],
        // Older names, kept at the weights the website uses.
        "montserrat-light": ["Montserrat-Regular", "sans-serif"],
        "montserrat-extraBold": ["Montserrat-SemiBold", "sans-serif"],
        "montserrat-black": ["Montserrat-Bold", "sans-serif"],
      },
      colors: {
        background: color("background"),
        surface: { DEFAULT: color("surface"), muted: color("surfaceMuted") },
        foreground: color("foreground"),
        muted: color("muted"),
        line: color("line"),
        accent: {
          DEFAULT: color("accent"),
          foreground: color("accentForeground"),
          soft: color("accentSoft"),
          "on-dark": color("accentOnDark"),
        },
        success: { DEFAULT: color("success"), soft: color("successSoft") },
        warning: { DEFAULT: color("warning"), soft: color("warningSoft") },
        danger: { DEFAULT: color("danger"), soft: color("dangerSoft") },

        // Older names.
        primary: color("foreground"),
        secondary: color("muted"),
        tertiary: color("line"),
        text: color("foreground"),
        subtext: { 100: color("muted"), 200: color("foreground") },
      },
    },
  },
  plugins: [
    ({ addBase }) =>
      addBase({ ":root": variables(tokens.light), ".dark:root": variables(tokens.dark) }),
  ],
};
