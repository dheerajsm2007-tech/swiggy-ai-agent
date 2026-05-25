import type { Config } from 'tailwindcss'

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#fff4ed',
          100: '#ffe4cc',
          200: '#ffc59a',
          300: '#ff9f5e',
          400: '#ff7a35',
          500: '#FF6B35',
          600: '#e84a0a',
          700: '#c2380b',
          800: '#9a2e11',
          900: '#7c2912',
          950: '#430f05',
        },
        // Surface colors use CSS custom properties so they switch with dark/light class
        surface: {
          DEFAULT:       'rgb(var(--color-surface) / <alpha-value>)',
          base:          'rgb(var(--color-surface-base) / <alpha-value>)',
          card:          'rgb(var(--color-surface-card) / <alpha-value>)',
          elevated:      'rgb(var(--color-surface-elevated) / <alpha-value>)',
          border:        'var(--color-surface-border)',
          'border-soft': 'var(--color-border-soft)',
          hover:         'var(--color-surface-hover)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      backgroundImage: {
        'brand-gradient':   'linear-gradient(135deg, #FF6B35 0%, #e84a0a 100%)',
        'hero-gradient':    'radial-gradient(ellipse at 50% 0%, rgba(255,107,53,0.18) 0%, transparent 65%)',
        'card-shimmer':     'linear-gradient(90deg, transparent 0%, rgba(255,107,53,0.06) 50%, transparent 100%)',
      },
      boxShadow: {
        'brand':    '0 0 20px rgba(255, 107, 53, 0.30)',
        'brand-lg': '0 0 40px rgba(255, 107, 53, 0.35)',
        'card':     '0 4px 24px rgba(0,0,0,0.45)',
        'input':    '0 0 0 2px rgba(255,107,53,0.3)',
      },
      animation: {
        'slide-up':    'slideUp 0.22s ease-out',
        'slide-right': 'slideRight 0.25s ease-out',
        'fade-in':     'fadeIn 0.18s ease-out',
        'bounce-dot':  'bounceDot 1.4s infinite ease-in-out',
        'pulse-ring':  'pulseRing 2s ease-out infinite',
        'float':       'float 4s ease-in-out infinite',
        'glow':        'glow 2.5s ease-in-out infinite alternate',
      },
      keyframes: {
        slideUp: {
          from: { opacity: '0', transform: 'translateY(10px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        slideRight: {
          from: { opacity: '0', transform: 'translateX(-10px)' },
          to:   { opacity: '1', transform: 'translateX(0)' },
        },
        fadeIn: {
          from: { opacity: '0' },
          to:   { opacity: '1' },
        },
        bounceDot: {
          '0%, 80%, 100%': { transform: 'scale(0.4)', opacity: '0.3' },
          '40%':           { transform: 'scale(1.0)', opacity: '1' },
        },
        pulseRing: {
          '0%':   { transform: 'scale(0.8)', opacity: '1' },
          '100%': { transform: 'scale(2.4)', opacity: '0' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%':      { transform: 'translateY(-7px)' },
        },
        glow: {
          from: { boxShadow: '0 0 12px rgba(255,107,53,0.2)' },
          to:   { boxShadow: '0 0 32px rgba(255,107,53,0.55)' },
        },
      },
    },
  },
  plugins: [],
} satisfies Config
