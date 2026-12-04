/** @type {import('tailwindcss').Config} */
const plugin = require('tailwindcss/plugin');
const palette = require('tailwindcss/colors');

// ---------------------------------------------------------------------------
// Light / dark theme
//
// The site was designed dark-first, so its classes say "bg-slate-950",
// "text-white", "border-white/10" and so on. Instead of adding a light
// version to every one of those, the colours below point at CSS variables
// that change with the theme (<html data-theme="light">):
//   - the slate greys flip (dark backgrounds become light, light text dark)
//   - white and black swap
//   - bright accent shades (300-500) get darker so they stay readable on white
// Anything inside an element with the "keep-dark" class always uses the dark
// values (text over photos, posters, 3D scenes, QR codes...).
// ---------------------------------------------------------------------------

const hexToRgb = (hex) => {
    const h = hex.replace('#', '');
    const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
    const n = parseInt(full, 16);
    return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
};

const SHADES = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];

// Light-mode slate: page = slate-100, cards = white, text = dark slate
const SLATE_LIGHT = {
    950: palette.slate[100],
    900: '#ffffff',
    800: palette.slate[200],
    700: palette.slate[300],
    600: palette.slate[400],
    500: palette.slate[500],
    400: palette.slate[600],
    300: palette.slate[700],
    200: palette.slate[800],
    100: palette.slate[900],
    50: palette.slate[950],
};

// Light-mode accents: which real shade each class shade shows
const ACCENT_LIGHT = { 50: 950, 100: 800, 200: 800, 300: 800, 400: 700, 500: 600, 600: 600, 700: 700, 800: 200, 900: 100, 950: 100 };
const ACCENTS = ['red', 'orange', 'amber', 'yellow', 'lime', 'green', 'emerald', 'teal', 'cyan', 'sky', 'blue', 'indigo', 'violet', 'purple', 'fuchsia', 'pink', 'rose'];

const NEON_DARK = { green: '#39ff14', blue: '#00f3ff', pink: '#ff00ff', yellow: '#fbff00', purple: '#a855f7' };
const NEON_LIGHT = { green: '#15803d', blue: '#0e7490', pink: '#c026d3', yellow: '#a16207', purple: '#9333ea' };

const token = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

const darkVars = {};
const lightVars = {};
SHADES.forEach((s) => {
    darkVars[`--c-slate-${s}`] = hexToRgb(palette.slate[s]);
    lightVars[`--c-slate-${s}`] = hexToRgb(SLATE_LIGHT[s]);
});
ACCENTS.forEach((name) => SHADES.forEach((s) => {
    darkVars[`--c-${name}-${s}`] = hexToRgb(palette[name][s]);
    lightVars[`--c-${name}-${s}`] = hexToRgb(palette[name][ACCENT_LIGHT[s]]);
}));
Object.keys(NEON_DARK).forEach((k) => {
    darkVars[`--c-neon-${k}`] = hexToRgb(NEON_DARK[k]);
    lightVars[`--c-neon-${k}`] = hexToRgb(NEON_LIGHT[k]);
});
darkVars['--c-white'] = '255 255 255';
darkVars['--c-black'] = '0 0 0';
lightVars['--c-white'] = hexToRgb(palette.slate[900]);
lightVars['--c-black'] = '255 255 255';
// Big soft shadows look heavy on a light page
darkVars['--shadow-strength'] = '0.5';
lightVars['--shadow-strength'] = '0.08';

const themedScale = (name) => Object.fromEntries(SHADES.map((s) => [s, token(`${name}-${s}`)]));

module.exports = {
    content: [
        "./src/**/*.{js,jsx,ts,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                white: token('white'),
                black: token('black'),
                slate: themedScale('slate'),
                ...Object.fromEntries(ACCENTS.map((name) => [name, themedScale(name)])),
                neon: Object.fromEntries(Object.keys(NEON_DARK).map((k) => [k, token(`neon-${k}`)])),
                // Fixed colours for the rare spot that must not change with the theme
                pure: { white: '#ffffff', black: '#000000' },
            },
            boxShadow: {
                'neon-green': '0 0 20px rgba(57, 255, 20, 0.5), 0 0 100px rgba(57, 255, 20, 0.1)',
                'neon-blue': '0 0 20px rgba(0, 243, 255, 0.5), 0 0 100px rgba(0, 243, 255, 0.1)',
                'card-glow': '0 20px 50px rgba(0,0,0,var(--shadow-strength))',
            },
            animation: {
                'pulse-fast': 'pulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                'float': 'float 6s ease-in-out infinite',
            },
            keyframes: {
                float: {
                    '0%, 100%': { transform: 'translateY(0)' },
                    '50%': { transform: 'translateY(-20px)' },
                },
            },
        },
    },
    plugins: [
        plugin(({ addBase }) => {
            addBase({
                ':root': { ...darkVars, colorScheme: 'dark' },
                ':root[data-theme="light"]': { ...lightVars, colorScheme: 'light' },
                // Always-dark islands (photos, posters, 3D scenes, QR codes)
                '.keep-dark': { ...darkVars, colorScheme: 'dark', color: 'rgb(255 255 255)' },
            });
        }),
    ],
}
