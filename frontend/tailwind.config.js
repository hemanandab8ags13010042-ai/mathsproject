/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#050a14',
          900: '#081020',
          850: '#0b162b',
          800: '#0f1d38',
          700: '#162749',
        },
        charcoal: {
          900: '#0c111d',
          850: '#101827',
          800: '#152033',
          700: '#1f2d45',
        },
        electric: {
          400: '#38bdf8',
          500: '#2563eb',
          600: '#1d4ed8',
        },
        cyanx: {
          300: '#67e8f9',
          400: '#22d3ee',
          500: '#06b6d4',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Space Grotesk"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 28px rgba(37, 99, 235, 0.25)',
        cyanGlow: '0 0 24px rgba(34, 211, 238, 0.22)',
        panel: '0 10px 40px rgba(2, 6, 23, 0.55)',
      },
      backgroundImage: {
        'grid-blueprint':
          'linear-gradient(to right, rgba(56, 189, 248, 0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(56, 189, 248, 0.06) 1px, transparent 1px)',
      },
    },
  },
  plugins: [],
};
