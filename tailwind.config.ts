import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        hex: {
          950: '#060911',
          900: '#0a0f1c',
          850: '#0f172a',
          800: '#152036',
          700: '#1e2e4a',
          gold: '#c89b3c',
          'gold-light': '#f0d078',
          'gold-dim': '#785a28',
          teal: '#0ac8b9',
          'teal-dim': '#036966',
          crimson: '#e84057',
        },
      },
      fontFamily: {
        sans: ['var(--font-be-vietnam)', 'system-ui', 'sans-serif'],
        display: ['var(--font-cinzel)', 'var(--font-be-vietnam)', 'serif'],
      },
      boxShadow: {
        gold: '0 0 24px -6px rgba(200, 155, 60, 0.35)',
        teal: '0 0 24px -6px rgba(10, 200, 185, 0.3)',
      },
    },
  },
  plugins: [],
};

export default config;
