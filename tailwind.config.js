/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // TradingView-inspired color palette
        tv: {
          bg: {
            primary: '#131722',
            secondary: '#1e222d',
            tertiary: '#2a2e39',
            hover: '#363a45',
          },
          text: {
            primary: '#d1d4dc',
            secondary: '#787b86',
            muted: '#5d606b',
          },
          accent: {
            blue: '#2962ff',
            green: '#26a69a',
            red: '#ef5350',
            orange: '#ff9800',
            purple: '#9c27b0',
            yellow: '#ffeb3b',
          },
          positive: '#26a69a',
          negative: '#ef5350',
          border: '#363a45',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in': 'fadeIn 0.3s ease-in-out',
        'slide-up': 'slideUp 0.3s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
}
