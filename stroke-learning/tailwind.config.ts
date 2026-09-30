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
          canvas: "#f3f6fb",
          surface: "#ffffff",
          muted: "#edf4fc",
          border: "#dfe7f3",
          heading: "#1f2a44",
          text: "#334155",
          subtle: "#52647d",
          brand: "#0f6ab8",
          brandHover: "#084e8a"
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
      boxShadow: {
        glow: "0 8px 24px rgba(15, 106, 184, 0.08)",
        artery: "0 0 32px rgba(255, 107, 95, 0.2)",
        panel: "0 8px 24px rgba(15, 23, 42, 0.06)"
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
