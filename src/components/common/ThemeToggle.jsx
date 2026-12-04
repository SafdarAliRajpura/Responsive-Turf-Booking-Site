import React from 'react';
import { useTheme } from '../../context/ThemeContext';

/** Header switch between dark (default) and light: the light floods out from this button. */
export default function ThemeToggle({ className = '' }) {
    const { theme, toggle } = useTheme();
    const light = theme === 'light';
    const label = light ? 'Switch to dark mode' : 'Switch to light mode';

    return (
        <button
            type="button"
            onClick={(event) => {
                const box = event.currentTarget.getBoundingClientRect();
                toggle({ x: box.left + box.width / 2, y: box.top + box.height / 2 });
            }}
            aria-label={label}
            title={light ? 'Dark mode' : 'Light mode'}
            className={`w-12 h-12 shrink-0 rounded-full bg-white/5 border border-white/10 inline-flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 hover:border-white/20 transition-colors ${className}`}
        >
            <svg
                key={theme}
                viewBox="0 0 24 24"
                className="w-5 h-5 motion-safe:animate-[icon-turn_600ms_cubic-bezier(0.2,1.4,0.4,1)_both]"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                aria-hidden="true"
            >
                {light ? (
                    // moon: back to dark
                    <path strokeLinecap="round" strokeLinejoin="round" d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
                ) : (
                    // sun: switch to light
                    <>
                        <circle cx="12" cy="12" r="4" />
                        <path strokeLinecap="round" d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
                    </>
                )}
            </svg>
        </button>
    );
}
