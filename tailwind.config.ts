import type { Config } from "tailwindcss";
 
const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#F7F8FA",
        surface: "#FFFFFF",
        ink: "#1B1E24",
        inkDim: "#6B7280",
        gold: "#2B5FAD",
        goldDim: "#1B3E73",
        sage: "#B98900",
        line: "#E2E5EA",
        rust: "#B3261E",
      },
      fontFamily: {
        display: ["'Inter'", "ui-sans-serif", "system-ui"],
        sans: ["'Inter'", "ui-sans-serif", "system-ui"],
      },
    },
  },
  plugins: [],
};
export default config;