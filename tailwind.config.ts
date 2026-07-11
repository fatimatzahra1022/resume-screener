import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#14161B",
        surface: "#1B1E24",
        ink: "#E9E6DF",
        inkDim: "#9C9A93",
        gold: "#C9A227",
        goldDim: "#5B4E1F",
        sage: "#7C8B7A",
        line: "#2A2D34",
        rust: "#9C4F3F",
      },
      fontFamily: {
        display: ["'Fraunces'", "ui-serif", "Georgia", "serif"],
        sans: ["'Inter'", "ui-sans-serif", "system-ui"],
      },
    },
  },
  plugins: [],
};
export default config;
