/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        rose: {
          50: "#FFF5F5",
          100: "#FCE8EC",
          200: "#F8D1D9",
          300: "#F0B0BE",
          400: "#E8B4B8",
          500: "#D68C96",
          600: "#B76E79",
          700: "#9A5260",
          800: "#7A3E4A",
          900: "#5C2C36",
        },
        gold: {
          50: "#FFFDF5",
          100: "#FDF7E4",
          200: "#F7E7B8",
          300: "#EFD186",
          400: "#E5BC5C",
          500: "#C9A961",
          600: "#A8873E",
          700: "#85672A",
          800: "#604B1D",
          900: "#3F3011",
        },
        ivory: {
          50: "#FFFFFE",
          100: "#FFFFF8",
          200: "#FFFFF0",
          300: "#FFFFE8",
          400: "#FFFBE0",
          500: "#FFF8D5",
        },
        brand: {
          primary: "#B76E79",
          secondary: "#E8B4B8",
          accent: "#C9A961",
          text: "#2D2D2D",
          "text-muted": "#6B7280",
          bg: "#FFFFF0",
          "bg-card": "#FFFFFF",
          border: "#E5E0D8",
        },
      },
      fontFamily: {
        serif: ['"Noto Serif SC"', "Georgia", "Cambria", "serif"],
        sans: ['"Noto Sans SC"', "Inter", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 3px rgba(183, 110, 121, 0.08), 0 1px 2px rgba(183, 110, 121, 0.04)",
        "card-hover": "0 8px 24px rgba(183, 110, 121, 0.12), 0 4px 8px rgba(183, 110, 121, 0.06)",
        gold: "0 2px 8px rgba(201, 169, 97, 0.2)",
      },
      borderRadius: {
        xl: "12px",
        "2xl": "16px",
      },
      backgroundImage: {
        "brand-gradient": "linear-gradient(135deg, #B76E79 0%, #E8B4B8 100%)",
        "gold-gradient": "linear-gradient(135deg, #C9A961 0%, #EFD186 100%)",
        "ivory-gradient": "linear-gradient(180deg, #FFFFF0 0%, #FFFDF5 100%)",
      },
      animation: {
        "fade-in": "fadeIn 0.3s ease-out",
        "slide-up": "slideUp 0.3s ease-out",
        "pulse-soft": "pulseSoft 2s ease-in-out infinite",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideUp: {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        pulseSoft: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.7" },
        },
      },
    },
  },
  plugins: [],
};
