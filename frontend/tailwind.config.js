/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        dark: {
          bg: '#0B1120',         // Deep enterprise dark background
          surface: '#111827',    // Secondary background, sidebar, header
          card: '#1F2937',       // Cards, panels, elevated surfaces
          cardHover: '#253347',  // Elevated hover
          border: 'rgba(255, 255, 255, 0.08)',
          borderSubtle: 'rgba(255, 255, 255, 0.05)',
        },
        primary: {
          DEFAULT: '#00D084',    // Clean enterprise emerald accent
          hover: '#00B371',
          light: 'rgba(0, 208, 132, 0.1)',
        },
        info: {
          DEFAULT: '#3B82F6',    // Azure blue
          light: 'rgba(59, 130, 246, 0.1)',
        },
        warning: {
          DEFAULT: '#F59E0B',    // Amber
          light: 'rgba(245, 158, 11, 0.1)',
        },
        danger: {
          DEFAULT: '#EF4444',    // Crimson red
          light: 'rgba(239, 68, 68, 0.1)',
        },
        success: {
          DEFAULT: '#10B981',    // Emerald
          light: 'rgba(16, 185, 129, 0.1)',
        },
        slate: {
          850: '#151F30',
          950: '#0B1120',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'Courier New', 'monospace'],
      }
    },
  },
  plugins: [],
}
