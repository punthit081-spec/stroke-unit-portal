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
        },
        med: {
          night: "#06111f",
          deep: "#091827",
          surface: "#0e2133",
          panel: "#10283d",
          line: "rgba(126, 220, 255, 0.2)",
          cyan: "#37d7ff",
          blue: "#4e8cff",
          mint: "#64f0c8",
          amber: "#ffc15a",
          artery: "#ff6b5f",
          rose: "#ff8a95"
        }
      },
      borderRadius: { DEFAULT: "2px", md: "2px", lg: "2px", xl: "2px", "2xl": "3px", "3xl": "3px" },
      boxShadow: {
        glow: "none",
        artery: "0 0 32px rgba(255, 107, 95, 0.2)",
        panel: "none"
      },
      keyframes: {
        "scan-line": {
          "0%": { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(100%)" }
        },
        "soft-pulse": {
          "0%, 100%": { opacity: "0.68" },
          "50%": { opacity: "1" }
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-8px)" }
        }
      },
      animation: {
        "scan-line": "scan-line 5s linear infinite",
        "soft-pulse": "soft-pulse 2.8s ease-in-out infinite",
        float: "float 7s ease-in-out infinite"
      }
    }
  },
  plugins: []
};

export default config;
