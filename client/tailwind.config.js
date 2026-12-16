/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Pink -> lavender spectrum only (#FF9DF0, #EB9CED, #CA9AE4, #9992E0
        // are the real anchors at 300-600). The user has repeatedly rejected
        // any blue-leaning tone (the old scale's #5768D2/#014C8F end), so
        // neither scale goes anywhere near blue anymore, even at dark steps.
        brand: {
          50: '#fef2fb',
          100: '#fde3f8',
          200: '#ffcaf5',
          300: '#FF9DF0',
          400: '#EB9CED',
          500: '#CA9AE4',
          600: '#9992E0',
          700: '#7d6fd4',
          800: '#5f52b8',
          900: '#453a8c',
        },
        // Deep plum/magenta accent (replaces the old navy-blue scale) for
        // confirm dialogs, headings and badges that previously read as blue.
        navy: {
          50: '#f6ecfb',
          100: '#ecd6f5',
          200: '#d6aeeb',
          300: '#bb82dc',
          500: '#8a4ec2',
          700: '#6a3797',
          800: '#55297a',
          900: '#3d1c5c',
          950: '#2a1340',
        },
        lime: {
          300: '#d9f99d',
          400: '#bef264',
          500: '#a3e635',
        },
      },
      boxShadow: {
        card: '0 1px 2px 0 rgb(16 23 41 / 0.04), 0 1px 3px 1px rgb(16 23 41 / 0.06)',
      },
      keyframes: {
        blob: {
          '0%, 100%': { transform: 'translate(0, 0) scale(1)' },
          '33%': { transform: 'translate(30px, -40px) scale(1.12)' },
          '66%': { transform: 'translate(-24px, 24px) scale(0.92)' },
        },
      },
      animation: {
        blob: 'blob 18s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
