import React from 'react';
import { Sun, Moon, Monitor } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

// Header button: switches between light and dark
export default function ThemeToggle({ className = '' }) {
    const { theme, toggle } = useTheme();
    const toLight = theme === 'dark';
    const label = toLight ? 'Switch to light mode' : 'Switch to dark mode';
    return (
        <button
            type="button"
            onClick={toggle}
            title={label}
            aria-label={label}
            className={`relative w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 hover:border-white/20 transition-all duration-300 hover:scale-105 ${className}`}
        >
            {toLight ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>
    );
}

const OPTIONS = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'Device', icon: Monitor },
];

// Settings control: Light / Dark / follow the device
export function ThemeChoice({ className = '', fill = false }) {
    const { choice, setChoice } = useTheme();
    return (
        <div role="radiogroup" aria-label="Appearance" className={`${fill ? 'flex w-full' : 'inline-flex'} p-1 rounded-xl bg-slate-950 border border-white/10 ${className}`}>
            {OPTIONS.map(({ value, label, icon: Icon }) => {
                const on = choice === value;
                return (
                    <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => setChoice(value)}
                        className={`${fill ? 'flex-1 justify-center px-2' : 'px-4'} flex items-center gap-2 py-2 rounded-lg text-xs font-bold transition-colors ${on ? 'bg-white/10 text-white' : 'text-slate-400 hover:text-white'}`}
                    >
                        <Icon className="w-4 h-4" /> {label}
                    </button>
                );
            })}
        </div>
    );
}
