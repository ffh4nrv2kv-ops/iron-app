/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: 'rgb(var(--bg) / <alpha-value>)',
        surface: 'rgb(var(--surface) / <alpha-value>)',
        card: 'rgb(var(--card) / <alpha-value>)',
        fg: 'rgb(var(--fg) / <alpha-value>)',
        muted: 'rgb(var(--muted) / <alpha-value>)',
        line: 'rgb(var(--fg) / 0.09)',
        accent: { DEFAULT: '#FF5A1F', 600: '#E94A12', 400: '#FF7A45', 300: '#FF9A6E' },
      },
      fontFamily: { sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'SF Pro Display', 'Segoe UI', 'Roboto', 'sans-serif'] },
      borderRadius: { '2xl': '1rem', '3xl': '1.5rem' },
      boxShadow: { glow: '0 10px 40px -10px rgba(255,90,31,0.55)', soft: '0 8px 30px -12px rgba(0,0,0,0.45)' },
    },
  },
  plugins: [],
};
