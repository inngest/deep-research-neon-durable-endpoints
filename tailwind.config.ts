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
        neon: {
          green: "#00E599",
          "green-hover": "#00CC88",
          "green-dim": "#00E59933",
          bg: "#0A0A0A",
          surface: "#131415",
          "surface-hover": "#1A1C1E",
          border: "#2E3133",
          "border-hover": "#3E4245",
          "text-primary": "#FFFFFF",
          "text-secondary": "#94979E",
          "text-muted": "#7A7A85",
        },
      },
      boxShadow: {
        "neon-glow": "0 0 20px rgba(0, 229, 153, 0.3), 0 0 6px rgba(0, 229, 153, 0.2)",
        "neon-glow-sm": "0 0 10px rgba(0, 229, 153, 0.2), 0 0 4px rgba(0, 229, 153, 0.15)",
      },
      animation: {
        "fade-in": "fadeIn 0.5s ease-out forwards",
        "neon-pulse": "neonPulse 2s ease-in-out infinite",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        neonPulse: {
          "0%, 100%": { boxShadow: "0 0 8px rgba(0, 229, 153, 0.4)" },
          "50%": { boxShadow: "0 0 16px rgba(0, 229, 153, 0.7)" },
        },
      },
    },
  },
  plugins: [],
};
export default config;
