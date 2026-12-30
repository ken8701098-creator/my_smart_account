/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './*.tsx', './components/**/*.tsx'],
  theme: {
    extend: {
      colors: {
        primary: 'rgb(var(--color-primary) / <alpha-value>)',
        deep: 'rgb(var(--color-deep) / <alpha-value>)',
        surface: 'rgb(var(--color-surface) / <alpha-value>)'
      },
      fontFamily: {
        sans: ['"Chiron GoRound TC"', '"Noto Sans TC"', '"PingFang TC"', '"Microsoft JhengHei"', 'system-ui', 'sans-serif']
      },
      boxShadow: {
        'sketch': '3px 3px 0px 0px rgba(45, 55, 72, 0.2)',
        'sketch-lg': '5px 5px 0px 0px rgba(45, 55, 72, 0.2)',
        'sketch-bold': '4px 4px 0px 0px #2d3748'
      }
    }
  }
};
