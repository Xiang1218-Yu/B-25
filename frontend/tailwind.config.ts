import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    screens: {
      mobile: '375px',
      desktop: '1200px'
    },
    extend: {}
  },
  plugins: []
}

export default config
