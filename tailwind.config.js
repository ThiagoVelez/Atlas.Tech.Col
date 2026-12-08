/**
 * Tailwind compilado en el build (antes se cargaba desde cdn.tailwindcss.com en el navegador,
 * lo que hacía la página más lenta y obligaba a permitir scripts externos).
 * @type {import('tailwindcss').Config}
 */
import forms from '@tailwindcss/forms';
import typography from '@tailwindcss/typography';
import containerQueries from '@tailwindcss/container-queries';

export default {
  darkMode: 'class',
  content: [
    './index.html',
    './*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './content/**/*.{ts,tsx}',
    './utils/**/*.{ts,tsx}',
    './store/**/*.{ts,tsx}',
    './types/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: '#00d26a',
        brand: {
          emerald: '#00d26a',
          emeraldDark: '#059669',
          emeraldLight: '#ecfdf5',
          dark: '#0f172a',
          heading: '#090d16',
          body: '#475569',
          muted: '#64748b',
          surface: '#ffffff',
          surfaceSubtle: '#f8fafc',
          border: '#e2e8f0',
          borderFocus: '#cbd5e1',
        },
        'background-light': '#FFFFFF',
        'surface-light': '#F9FAFB',
        'secondary-text': '#475569',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'sans-serif'],
        display: ['"Space Grotesk"', 'sans-serif'],
        pixel: ['"Silkscreen"', 'monospace'],
      },
      boxShadow: {
        'glow-emerald': '0 10px 30px -5px rgba(0, 210, 106, 0.3)',
        'card-soft': '0 4px 25px -2px rgba(15, 23, 42, 0.05), 0 2px 10px -2px rgba(15, 23, 42, 0.03)',
        'card-hover': '0 20px 35px -5px rgba(15, 23, 42, 0.09), 0 8px 16px -4px rgba(0, 210, 106, 0.08)',
      },
      animation: {
        'glow-a': 'pulseGlowA 9s ease-in-out infinite',
        'glow-b': 'pulseGlowB 11s ease-in-out infinite',
        float: 'floatParticle 6s ease-in-out infinite',
        liquid: 'liquid 20s linear infinite',
        'fade-in-up': 'fadeInUp 0.8s ease-out forwards',
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'carousel-progress': 'carouselProgress 5s linear forwards',
      },
      keyframes: {
        carouselProgress: {
          '0%': { width: '0%' },
          '100%': { width: '100%' },
        },
        gridDrift: {
          '0%': { backgroundPosition: '0 0' },
          '100%': { backgroundPosition: '80px 80px' },
        },
        pulseGlowA: {
          '0%, 100%': { transform: 'scale(1) translate(0px, 0px)', opacity: '0.45' },
          '50%': { transform: 'scale(1.15) translate(25px, -20px)', opacity: '0.7' },
        },
        pulseGlowB: {
          '0%, 100%': { transform: 'scale(1) translate(0px, 0px)', opacity: '0.35' },
          '50%': { transform: 'scale(1.22) translate(-25px, 20px)', opacity: '0.65' },
        },
        floatParticle: {
          '0%, 100%': { transform: 'translateY(0px) rotate(0deg)' },
          '50%': { transform: 'translateY(-16px) rotate(6deg)' },
        },
        liquid: {
          '0%, 100%': {
            borderRadius: '60% 40% 30% 70% / 60% 30% 70% 40%',
            transform: 'translate(0, 0) rotate(0deg) scale(1)',
          },
          '33%': {
            borderRadius: '30% 60% 70% 40% / 50% 60% 30% 60%',
            transform: 'translate(5vw, -5vh) rotate(120deg) scale(1.1)',
          },
          '66%': {
            borderRadius: '50% 40% 30% 20% / 40% 30% 50% 60%',
            transform: 'translate(-5vw, 5vh) rotate(240deg) scale(0.9)',
          },
        },
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(30px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [forms, typography, containerQueries],
};
