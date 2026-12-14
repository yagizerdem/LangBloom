/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        ink: '#1E2633',
        petal: '#E4577E',
        leaf: '#2E9B6A',
      },
    },
  },
  plugins: [],
};
