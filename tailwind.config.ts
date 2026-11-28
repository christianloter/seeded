import type { Config } from "tailwindcss";

export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#111111",
          muted: "#4a4a4a",
          subtle: "#7a7a7a",
        },
        paper: {
          DEFAULT: "#f7f6f3",
          elevated: "#ffffff",
        },
        rule: {
          DEFAULT: "#e2e0db",
          strong: "#c8c5bd",
        },
      },
      fontFamily: {
        sans: [
          '"Helvetica Neue"',
          "Helvetica",
          "Arial",
          "ui-sans-serif",
          "sans-serif",
        ],
      },
      maxWidth: {
        prose: "42rem",
        site: "72rem",
      },
      letterSpacing: {
        kicker: "0.18em",
      },
    },
  },
  plugins: [],
} satisfies Config;
