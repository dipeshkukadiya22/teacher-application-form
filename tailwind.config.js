/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './assets/js/**/*.js'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef3ff',
          100: '#dfe8ff',
          200: '#c5d4ff',
          300: '#9fb7ff',
          400: '#7590fb',
          500: '#5069ef',
          600: '#3a4bdc',
          700: '#2f3cba',
          800: '#293396',
          900: '#232c78',
          950: '#141a4a',
        },
        gold: {
          DEFAULT: '#c8a24a',
          light: '#e8d39b',
          dark: '#9c7826',
        },
        canvas: '#f3f4f8',
      },
      fontFamily: {
        sans: ['"DM Sans"', 'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
        display: ['Fraunces', 'ui-serif', 'Georgia', 'Cambria', '"Times New Roman"', 'serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 23, 42, .04), 0 18px 44px -26px rgba(15, 23, 42, .28)',
        float: '0 24px 70px -32px rgba(15, 23, 42, .4)',
      },
      screens: {
        xs: '420px',
      },
    },
  },
  plugins: [],
};
