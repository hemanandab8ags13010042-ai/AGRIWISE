/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        forest: {
          50: '#f0f7f2',
          100: '#d8ebe0',
          200: '#b3d7c3',
          300: '#81bc9e',
          400: '#4e9b75',
          500: '#2d7d57',
          600: '#1f6344',
          700: '#194f37',
          800: '#143f2d',
          900: '#0d2b1f',
          950: '#071a12',
        },
        limefresh: {
          100: '#eefad0',
          200: '#dbf4a1',
          300: '#c0ea66',
          400: '#a3dc35',
          500: '#84c219',
          600: '#659911',
        },
        canvas: {
          DEFAULT: '#f7f8f5',
          soft: '#f1f4ee',
          card: '#ffffff',
        },
      },
      boxShadow: {
        soft: '0 8px 30px -12px rgba(13, 43, 31, 0.08)',
        elevated: '0 20px 50px -20px rgba(13, 43, 31, 0.16)',
        glow: '0 0 0 1px rgba(16, 185, 129, 0.15), 0 16px 40px -16px rgba(16, 185, 129, 0.25)',
      },
      backgroundImage: {
        'agri-gradient': 'linear-gradient(135deg, #0d2b1f 0%, #194f37 52%, #059669 100%)',
        'lime-emerald': 'linear-gradient(135deg, #059669 0%, #65a30d 100%)',
        'mesh-soft':
          'radial-gradient(circle at 12% 18%, rgba(16, 185, 129, 0.10), transparent 36%), radial-gradient(circle at 86% 12%, rgba(132, 204, 22, 0.11), transparent 34%), radial-gradient(circle at 70% 85%, rgba(13, 43, 31, 0.06), transparent 40%)',
      },
    },
  },
  plugins: [],
};
