import path from 'path';

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    "./frontend/index.html",
    "./frontend/src/**/*.{js,ts,jsx,tsx}",
    path.join(__dirname, "index.html"),
    path.join(__dirname, "src/**/*.{js,ts,jsx,tsx}")
  ],
  theme: {
    extend: {
      fontFamily: {
        serif: ['Newsreader', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
      },
      colors: {
        cream: {
          50: '#FDFCF9',
          100: '#FAF8F5',
          200: '#F4EFE7',
          300: '#EAE4D9',
          border: '#E8E2D7',
        },
        forest: {
          50: '#F2F7F4',
          100: '#E4EFE8',
          200: '#C8DFD0',
          300: '#A1C6AD',
          400: '#6F9E7F',
          500: '#4B805E',
          600: '#2A593E',
          700: '#1F4730',
          800: '#173625',
          900: '#11291C',
          950: '#0B1B12',
        },
        sage: {
          50: '#F5F8F6',
          100: '#E8EFEA',
          200: '#D2E0D6',
          300: '#B5CCBC',
          400: '#8FAFA0',
          500: '#6A937D',
          600: '#4D735E',
          700: '#395546',
        },
        brand: {
          50: '#F2F7F4',
          100: '#E4EFE8',
          200: '#C8DFD0',
          300: '#A1C6AD',
          400: '#6F9E7F',
          500: '#4B805E',
          600: '#1B3B2B', // Main rich forest green from screenshot
          700: '#153123',
          800: '#11291C',
          900: '#0C1E14',
        }
      }
    },
  },
  plugins: [],
}
