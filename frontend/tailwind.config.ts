import type { Config } from "tailwindcss";

/**
 * CampKart Design System Palette (README Section 3)
 * Base tokens:
 * - background: #FCF7F8
 * - ink:        #151515
 * - primary:    #086788
 * - accent:     #823200
 * - sage:       #899878
 */
const config: Config = {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    colors: {
      transparent: "transparent",
      current: "currentColor",
      background: {
        DEFAULT: "#FCF7F8",
        50: "#FFFFFF",
        100: "#FCF7F8",
        200: "#F5ECEE",
        300: "#EADCE0",
        400: "#DBC6CC",
        500: "#C5ABB3",
        600: "#A58A93",
        700: "#826A72",
        800: "#5F4C53",
        900: "#3E3136",
      },
      ink: {
        DEFAULT: "#151515",
        50: "#F4F4F4",
        100: "#E4E4E4",
        200: "#C9C9C9",
        300: "#A6A6A6",
        400: "#7E7E7E",
        500: "#5A5A5A",
        600: "#404040",
        700: "#2C2C2C",
        800: "#1F1F1F",
        900: "#151515",
      },
      primary: {
        DEFAULT: "#086788",
        50: "#E8F6FA",
        100: "#C9EAF4",
        200: "#97D6EA",
        300: "#5BBCE0",
        400: "#269DC8",
        500: "#0B81AA",
        600: "#086788",
        700: "#06526D",
        800: "#053F54",
        900: "#032C3B",
      },
      accent: {
        DEFAULT: "#823200",
        50: "#FDF1E9",
        100: "#FADCCB",
        200: "#F4BA99",
        300: "#EB905E",
        400: "#DC672A",
        500: "#B34808",
        600: "#823200",
        700: "#682800",
        800: "#4E1E00",
        900: "#351400",
      },
      sage: {
        DEFAULT: "#899878",
        50: "#F4F6F1",
        100: "#E6EBE0",
        200: "#CFD9C4",
        300: "#B3C2A3",
        400: "#9DAE8B",
        500: "#899878",
        600: "#6E7B5F",
        700: "#556049",
        800: "#3D4535",
        900: "#272C22",
      },
    },
    extend: {
      fontFamily: {
        display: [
          '"Plus Jakarta Sans"',
          '"Sora"',
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
        sans: ['"Inter"', "system-ui", "-apple-system", "sans-serif"],
      },
      borderRadius: {
        "2xl": "1rem",
        "3xl": "1.5rem",
      },
    },
  },
  plugins: [],
};

export default config;
