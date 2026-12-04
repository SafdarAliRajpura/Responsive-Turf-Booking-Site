import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';

// Light / dark mode. Dark is the default (the brand look).
// The choice is saved per browser under THEME_KEY; public/index.html applies it
// before React loads so the page never flashes the wrong theme.
export const THEME_KEY = 'theme';
const THEMES = ['dark', 'light'];
const DEFAULT_THEME = 'dark';
const META_COLORS = { dark: '#020617', light: '#f1f5f9' };
// How long the floodlight takes to sweep the page (ms)
const SWITCH_MS = { light: 1300, dark: 1100 };

const readTheme = () => {
    try {
        const saved = localStorage.getItem(THEME_KEY);
        return THEMES.includes(saved) ? saved : DEFAULT_THEME;
    } catch {
        return DEFAULT_THEME;
    }
};

const applyTheme = (theme) => {
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', META_COLORS[theme]);
};

const saveTheme = (theme) => {
    applyTheme(theme);
    try { localStorage.setItem(THEME_KEY, theme); } catch { /* private mode: still switch for this visit */ }
};

/** How far the light has to travel from (x, y) to reach the farthest corner of the screen. */
export const revealRadius = (x, y, w, h) => Math.ceil(Math.hypot(Math.max(x, w - x), Math.max(y, h - y)));

let currentSwitch = null;

const ThemeContext = createContext({ theme: DEFAULT_THEME, switchTheme: () => {}, toggle: () => {} });

export function ThemeProvider({ children }) {
    const [theme, setTheme] = useState(readTheme);

    useEffect(() => { applyTheme(theme); }, [theme]);

    // Keep other open tabs in step
    useEffect(() => {
        const onStorage = (e) => { if (e.key === THEME_KEY) setTheme(readTheme()); };
        window.addEventListener('storage', onStorage);
        return () => window.removeEventListener('storage', onStorage);
    }, []);

    /**
     * Switch like floodlights: going to light, light floods out from `origin` (the toggle)
     * until the page is lit; going to dark, the lit page shrinks back into it.
     * Uses the View Transitions API; browsers without it, or visitors who prefer
     * reduced motion, get an instant switch.
     */
    const switchTheme = useCallback((next, origin) => {
        if (!THEMES.includes(next)) return;
        const commit = () => { saveTheme(next); flushSync(() => setTheme(next)); };
        const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const root = document.documentElement;
        if (!document.startViewTransition || reduced) {
            // instant switch: still change every colour in one step
            root.dataset.themeSwitch = 'instant';
            commit();
            requestAnimationFrame(() => requestAnimationFrame(() => {
                if (root.dataset.themeSwitch === 'instant') delete root.dataset.themeSwitch;
            }));
            return;
        }

        const x = origin?.x ?? window.innerWidth - 40;
        const y = origin?.y ?? 32;
        root.style.setProperty('--switch-x', `${x}px`);
        root.style.setProperty('--switch-y', `${y}px`);
        // the extra 160px lets the soft edge clear the corner
        root.style.setProperty('--switch-r', `${revealRadius(x, y, window.innerWidth, window.innerHeight) + 160}px`);
        root.style.setProperty('--switch-ms', `${SWITCH_MS[next]}ms`);
        root.dataset.themeSwitch = next === 'light' ? 'to-light' : 'to-dark';

        const transition = document.startViewTransition(commit);
        currentSwitch = transition;
        transition.finished.finally(() => {
            // a quick second click starts a new switch (and skips this one): leave its marker alone
            if (currentSwitch === transition) {
                delete root.dataset.themeSwitch;
                currentSwitch = null;
            }
        });
    }, []);

    const toggle = useCallback((origin) => switchTheme(theme === 'dark' ? 'light' : 'dark', origin), [theme, switchTheme]);

    const value = useMemo(() => ({ theme, switchTheme, toggle }), [theme, switchTheme, toggle]);
    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
