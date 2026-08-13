import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        anza: {
          DEFAULT: "#FF1493",
          dark: "#CC0074",
        },
        fumina: {
          DEFAULT: "#FFB7C5",
          dark: "#E06080",
        },
        navy: {
          DEFAULT: "#0D0D1A",
          surface: "#16162A",
          card: "#2A2A44",
        },
        gold: "#D4AF37",
        muted: "#8888AA",
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        body: ["var(--font-body)", "system-ui", "sans-serif"],
      },
      letterSpacing: {
        display: "0.12em",
        label: "0.09em",
      },
    },
  },
  plugins: [],
};

export default config;
