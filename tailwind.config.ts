import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#fff4f0',
          100: '#ffe4d9',
          200: '#ffc5b0',
          300: '#ff9e7e',
          400: '#ff6d47',
          500: '#e84c3d',
          600: '#d43225',
          700: '#b02518',
          800: '#8f1f15',
          900: '#771d14',
        },
        sidebar: {
          bg:     '#1a2332',
          hover:  '#243044',
          active: '#e84c3d',
          text:   '#94a3b8',
          heading:'#cbd5e1',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

export default config
