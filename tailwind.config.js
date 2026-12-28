/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#fdf8ef',
          100: '#f9ecd5',
          500: '#b8862f',
          600: '#9c6d22',
          700: '#7d551d',
          900: '#3f2b10',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        'slide-up': { from: { transform: 'translateY(100%)' }, to: { transform: 'translateY(0)' } },
        'slide-left': { from: { transform: 'translateX(100%)' }, to: { transform: 'translateX(0)' } },
        flash: { '0%, 100%': { backgroundColor: 'rgb(255 255 255)' }, '50%': { backgroundColor: 'rgb(254 243 199)' } },
      },
      animation: {
        'slide-up': 'slide-up 0.2s ease-out',
        'slide-left': 'slide-left 0.2s ease-out',
        flash: 'flash 1s ease-in-out 3',
      },
    },
  },
  plugins: [],
};
