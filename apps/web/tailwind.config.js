/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{vue,ts}'],
  theme: {
    extend: {
      colors: {
        ink: '#17201b',
        mist: '#eef5f1',
        river: '#2f6f73',
        ember: '#d96f32',
        leaf: '#4f8a5b',
      },
      boxShadow: {
        panel: '0 16px 45px rgba(23, 32, 27, 0.12)',
      },
    },
  },
  plugins: [],
};
