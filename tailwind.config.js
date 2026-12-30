/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"DM Sans"', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        mgt: {
          50: '#EEF6F1',
          100: '#D6EBDF',
          600: '#146C43',
          700: '#0F5132',
          800: '#0B3D26',
          900: '#07291A',
        },
      },
    },
  },
  plugins: [],
};
