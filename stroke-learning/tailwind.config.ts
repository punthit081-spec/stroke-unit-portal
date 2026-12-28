import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./data/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        ui: {
          canvas: "#f7f8fa",
          surface: "#ffffff",
          muted: "#eef1f6",
          border: "#dde1e8",
          heading: "#101114",
          text: "#2a2d34",
          subtle: "#5a6170",
          brand: "#004cff",
          brandHover: "#0037ba"
        }
      },
      borderRadius: { DEFAULT: "2px", md: "2px", lg: "2px", xl: "2px", "2xl": "3px", "3xl": "3px" }
    }
  },
  plugins: []
};

export default config;
