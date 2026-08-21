import type { Config } from 'tailwindcss'

export default <Partial<Config>>{
  darkMode: 'class',
  content: [
    './components/**/*.{js,ts,vue}',
    './layouts/**/*.vue',
    './pages/**/*.vue',
    './app.vue',
    './error.vue'
  ],
  theme: {
    extend: {
      colors: {
        // 科技感深色主题（与设计要求对齐）
        // 品牌主色；同时作为 Nuxt UI 的 primary 调色板（含完整 50-900 以生成 outline-primary 等工具类）
        primary: {
          DEFAULT: '#1FB6FF',
          50: '#ecfeff',
          100: '#cffafe',
          200: '#a5f3fc',
          300: '#67e8f9',
          400: '#22d3ee',
          500: '#06b6d4',
          600: '#0891b2',
          700: '#0e7490',
          800: '#155e75',
          900: '#164e63',
          cyan: '#1FB6FF',
          blue: '#2563EB',
          teal: '#00E0C6'
        },
        ink: {
          900: '#0A0E1A',
          800: '#0F1626',
          700: '#131C2E'
        },
        muted: '#A9B4C7'
      },
      fontFamily: {
        sans: ['PingFang SC', 'Montserrat', 'system-ui', 'sans-serif']
      },
      backgroundImage: {
        'grid-tech':
          'linear-gradient(rgba(31,182,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(31,182,255,0.06) 1px, transparent 1px)',
        'glow-blue':
          'radial-gradient(circle at 30% 20%, rgba(37,99,235,0.25), transparent 60%), radial-gradient(circle at 70% 80%, rgba(0,224,198,0.18), transparent 55%)'
      },
      boxShadow: {
        glow: '0 8px 40px -8px rgba(31,182,255,0.45)'
      },
      animation: {
        'float-slow': 'float 6s ease-in-out infinite',
        'pulse-glow': 'pulseGlow 3s ease-in-out infinite'
      },
      keyframes: {
        float: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-12px)' }
        },
        pulseGlow: {
          '0%,100%': { opacity: '0.6' },
          '50%': { opacity: '1' }
        }
      }
    }
  },
  plugins: []
}
