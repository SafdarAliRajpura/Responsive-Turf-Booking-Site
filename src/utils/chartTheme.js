import { useTheme } from '../context/ThemeContext';

// Chart colours are passed to recharts as SVG attributes, which can't read CSS variables,
// so charts pick their colours from the current theme here.
const ACCENTS = {
    purple: { dark: '#a855f7', light: '#9333ea' },
    blue: { dark: '#60a5fa', light: '#2563eb' },
};

export function useChartColors(accent = 'purple') {
    const { theme } = useTheme();
    const light = theme === 'light';
    return {
        line: ACCENTS[accent][light ? 'light' : 'dark'],
        grid: light ? 'rgba(15, 23, 42, 0.08)' : '#ffffff05',
        axis: light ? '#64748b' : '#475569',
        tooltipBg: light ? '#ffffff' : '#020617',
        tooltipBorder: light ? '#e2e8f0' : '#ffffff10',
        tooltipText: light ? '#0f172a' : '#ffffff',
        dotRing: light ? '#ffffff' : '#020617',
    };
}
