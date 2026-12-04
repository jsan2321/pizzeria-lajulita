/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        julita: {
          red: '#C81E1E',
          'red-hover': '#9F1818',
          charcoal: '#1C1613',
          terracotta: '#B84A27',
          gold: '#F5B700',
          cream: '#FAF7F2',
          stone: '#F3ECE2',
          surface: '#F8F6F3',
          border: '#E6DFD5',
          text: '#231B17',
          muted: '#6E6057',
          yape: '#742384',
        },
      },
      fontFamily: {
        display: ['Outfit', 'Plus Jakarta Sans', 'sans-serif'],
        sans: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
