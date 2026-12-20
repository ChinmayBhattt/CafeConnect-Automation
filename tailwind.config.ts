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
        cream: {
          50: "#FDFBF7",
          100: "#F8F3E9",
          200: "#EFE6D5",
          300: "#E3D3B8",
        },
        coffee: {
          50: "#F6F1EE",
          100: "#E8DCD4",
          200: "#D2B9A8",
          300: "#B8937A",
          400: "#9B7053",
          500: "#7F5539",
          600: "#6B442A",
          700: "#543420",
          800: "#3E2618",
          900: "#2B190F",
        },
      },
      fontFamily: {
        sans: ["system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
        serif: ["Georgia", "Cambria", "Times New Roman", "Times", "serif"],
      },
      boxShadow: {
        soft: "0 2px 12px rgba(43, 25, 15, 0.06)",
        card: "0 8px 28px rgba(43, 25, 15, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
