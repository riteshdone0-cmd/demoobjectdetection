/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        pashu: {
          brown: '#6B4226',
          white: '#FFFFFF',
          red: '#C62828',
          yellow: '#FFF3CD',
          green: '#2E7D32',
          'green-light': '#4CAF50',
          'green-dark': '#1B5E20',
          earth: '#8D6E63',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      animation: {
        'hen-bounce': 'henBounce 1.5s ease-in-out infinite',
        'fade-in': 'fadeIn 0.6s ease-out',
      },
      keyframes: {
        henBounce: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      boxShadow: {
        'pashu': '0 4px 20px rgba(107, 66, 38, 0.15)',
        'pashu-lg': '0 10px 40px rgba(107, 66, 38, 0.2)',
        'glow': '0 0 20px rgba(198, 40, 40, 0.3)',
      },
    },
  },
  plugins: [],
}
