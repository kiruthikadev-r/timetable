/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Full theme anchored on the 6 exact brand hexes (light pink -> dark
        // navy): #FF9DF0, #EB9CED, #CA9AE4, #9992E0, #5768D2, #014C8F.
        // `brand` spans the whole spectrum (buttons/links/badges/focus rings);
        // `navy` reuses the same 6 hexes but weighted toward the dark end
        // (sidebar/dark surfaces, which were already wired to navy-900/950).
        navy: {
          50: '#d69ce5',
          100: '#ca9ae4',
          200: '#b296e2',
          300: '#9992e0',
          400: '#787dd9',
          500: '#5768d2',
          600: '#2c5ab1',
          700: '#014c8f',
          800: '#013d72',
          900: '#012d55',
          950: '#012547',
        },
        brand: {
          50: '#ff9ef2',
          100: '#ff9df0',
          200: '#eb9ced',
          300: '#ca9ae4',
          400: '#b296e2',
          500: '#9992e0',
          600: '#787dd9',
          700: '#5768d2',
          800: '#2c5ab1',
          900: '#014c8f',
          950: '#00457e',
        },
      },
      boxShadow: {
        card: '0 1px 2px 0 rgb(16 23 41 / 0.04), 0 1px 3px 1px rgb(16 23 41 / 0.06)',
      },
    },
  },
  plugins: [],
};
