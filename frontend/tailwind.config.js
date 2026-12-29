/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', "Inter", "system-ui", "sans-serif"],
      },
      colors: {
        forest: {
          950: "#141F18",
          900: "#1C2921",
          800: "#233329",
          700: "#2D4235",
          600: "#3C5746",
        },
        stonebg: {
          canvas: "#F4F4F0",
          card: "#F8F8F5",
          border: "#E5E5DF",
          muted: "#7D8780",
        },
        mint: {
          500: "#34A867",
          600: "#288D54",
          soft: "#E4F4EB",
        },
        terracotta: {
          500: "#E67332",
          soft: "#FCEEE4",
        },
      },
    },
  },
  plugins: [],
};
