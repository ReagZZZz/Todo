/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        sage: {
          50: '#F2F7F5',
          100: '#E1EFEA',
          200: '#C3DFD6',
          300: '#9AC6B8',
          400: '#6EA897',
          500: '#498A78',
          600: '#2F6F5E',
          700: '#26594C',
          800: '#21483E',
          900: '#1D3C34',
        },
        sand: {
          50: '#FAF9F6',
          100: '#F4F1EA',
          200: '#E8E2D6',
          300: '#D6CCB9',
        },
        terracotta: {
          50: '#FDF5F2',
          100: '#FCE8E0',
          500: '#C86D51',
          600: '#AD573D',
        },
      },
      fontFamily: {
        sans: ['var(--font-jakarta)', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['var(--font-fraunces)', 'Georgia', 'serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(24, 38, 33, 0.04), 0 4px 16px rgba(24, 38, 33, 0.04)',
        card: '0 1px 3px rgba(24, 38, 33, 0.05), 0 1px 2px rgba(24, 38, 33, 0.03)',
      },
    },
  },
  plugins: [],
};
