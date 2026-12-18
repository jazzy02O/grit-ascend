/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#0A0A0C',
        surface: '#141214',
        surfaceHover: '#1E191B',
        borderSubtle: '#2C2225',
        brandRed: '#DC2626',
        brandRedBright: '#EF4444',
        emeraldAccent: '#DC2626', // Keeps any older references synced to red
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};
