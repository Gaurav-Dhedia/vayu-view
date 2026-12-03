/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        aocc: {
          bg: '#070D19',
          panel: '#0E1729',
          card: '#131F36',
          border: '#1E2D4A',
          accent: '#38BDF8',
        },
      },
    },
  },
  plugins: [],
};