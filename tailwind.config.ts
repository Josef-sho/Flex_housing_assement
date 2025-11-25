import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{ts,tsx,js,jsx,mdx}',
    './components/**/*.{ts,tsx,js,jsx,mdx}',
    './lib/**/*.{ts,tsx,js,jsx,mdx}'
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f4fbff',
          100: '#d8efff',
          200: '#b8e3ff',
          300: '#8fd3ff',
          400: '#5cbcff',
          500: '#349cff',
          600: '#2477db',
          700: '#1f5db1',
          800: '#1f4f8c',
          900: '#1f426e'
        }
      }
    }
  },
  plugins: []
};

export default config;
