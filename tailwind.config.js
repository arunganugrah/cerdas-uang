/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        emerald: {
          50: '#ecfdf5', 100: '#d1fae5', 200: '#a7f3d0',
          300: '#6ee7b7', 400: '#34d399', 500: '#10b981',
          600: '#059669', 700: '#047857', 800: '#065f46', 900: '#064e3b'
        },
        cu: {
          bg: 'rgb(var(--cu-bg) / <alpha-value>)',
          surface: 'rgb(var(--cu-surface) / <alpha-value>)',
          card: 'rgb(var(--cu-card) / <alpha-value>)',
          border: 'rgb(var(--cu-border) / <alpha-value>)',
          muted: 'rgb(var(--cu-muted) / <alpha-value>)',
          text: 'rgb(var(--cu-text) / <alpha-value>)',
          subtext: 'rgb(var(--cu-subtext) / <alpha-value>)',
          income: '#059669',
          expense: '#e11d48',
          transfer: '#2563eb',
          accent: '#10b981'
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace']
      },
      animation: {
        'fade-in': 'fadeIn 0.2s ease-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'scale-in': 'scaleIn 0.2s ease-out',
        'pulse-once': 'pulse 0.5s ease-in-out 1'
      },
      keyframes: {
        fadeIn: { from: { opacity: 0 }, to: { opacity: 1 } },
        slideUp: { from: { opacity: 0, transform: 'translateY(16px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        scaleIn: { from: { opacity: 0, transform: 'scale(0.95)' }, to: { opacity: 1, transform: 'scale(1)' } }
      }
    }
  },
  plugins: []
}
