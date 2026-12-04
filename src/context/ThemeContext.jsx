import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

// Light / dark mode.
// The choice ('dark' | 'light' | 'system') is saved per browser under THEME_KEY.
// public/index.html applies the saved choice before React loads so there's no flash.
export const THEME_KEY = 'theme';
const DEFAULT_CHOICE = 'dark';
const CHOICES = ['dark', 'light', 'system'];
const META_COLORS = { dark: '#020617', light: '#f1f5f9' };

const readChoice = () => {
    try {
        const saved = localStorage.getItem(THEME_KEY);
        return CHOICES.includes(saved) ? saved : DEFAULT_CHOICE;
    } catch {
        return DEFAULT_CHOICE;
    }
};

const systemTheme = () =>
    (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');

const applyTheme = (theme) => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', META_COLORS[theme]);
};

const ThemeContext = createContext({
    choice: DEFAULT_CHOICE,
    theme: 'dark',
    setChoice: () => {},
    toggle: () => {},
});

export function ThemeProvider({ children }) {
    const [choice, setChoiceState] = useState(readChoice);
    const [system, setSystem] = useState(systemTheme);
    const theme = choice === 'system' ? system : choice;

    // Follow the device while "system" is chosen
    useEffect(() => {
        if (!window.matchMedia) return undefined;
        const mq = window.matchMedia('(prefers-color-scheme: light)');
        const onChange = () => setSystem(mq.matches ? 'light' : 'dark');
        mq.addEventListener ? mq.addEventListener('change', onChange) : mq.addListener(onChange);
        return () => (mq.removeEventListener ? mq.removeEventListener('change', onChange) : mq.removeListener(onChange));
    }, []);

    useEffect(() => { applyTheme(theme); }, [theme]);

    // Keep other open tabs in step
    useEffect(() => {
        const onStorage = (e) => { if (e.key === THEME_KEY) setChoiceState(readChoice()); };
        window.addEventListener('storage', onStorage);
        return () => window.removeEventListener('storage', onStorage);
    }, []);

    const setChoice = useCallback((next) => {
        if (!CHOICES.includes(next)) return;
        try { localStorage.setItem(THEME_KEY, next); } catch { /* private mode: still switch for this visit */ }
        setChoiceState(next);
    }, []);

    const toggle = useCallback(() => setChoice(theme === 'dark' ? 'light' : 'dark'), [theme, setChoice]);

    const value = useMemo(() => ({ choice, theme, setChoice, toggle }), [choice, theme, setChoice, toggle]);
    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
