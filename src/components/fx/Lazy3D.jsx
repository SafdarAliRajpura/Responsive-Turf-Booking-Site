import React, { Suspense, useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useReducedMotion } from 'framer-motion';

// Only a cheap API check here. Creating a throwaway WebGL context just to test support costs
// seconds on some machines; if the real context fails, SceneErrorBoundary shows the fallback.
const hasWebGL = () => typeof window !== 'undefined' && !!(window.WebGL2RenderingContext || window.WebGLRenderingContext);

const SMALL_SCREEN = '(max-width: 767px)';
function useMedia(query) {
    const subscribe = useCallback((cb) => {
        const mq = window.matchMedia(query);
        mq.addEventListener('change', cb);
        return () => mq.removeEventListener('change', cb);
    }, [query]);
    return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => true);
}

// Waits for the browser to be idle, so starting the GPU never stalls the page's entrance animations
function useIdle(timeout = 2500) {
    const [idle, setIdle] = useState(false);
    useEffect(() => {
        if (window.requestIdleCallback) {
            const id = window.requestIdleCallback(() => setIdle(true), { timeout });
            return () => window.cancelIdleCallback(id);
        }
        const id = setTimeout(() => setIdle(true), 1200);
        return () => clearTimeout(id);
    }, [timeout]);
    return idle;
}

class SceneErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { failed: false };
    }
    static getDerivedStateFromError() {
        return { failed: true };
    }
    componentDidCatch(error) {
        console.warn('3D scene failed, showing the fallback instead:', error);
    }
    render() {
        return this.state.failed ? this.props.fallback : this.props.children;
    }
}

/**
 * Renders a three.js scene only where it makes sense, loading its code on demand once the page is idle.
 * Phones, reduced-motion users and browsers without WebGL get `fallback` instead,
 * and three.js is never downloaded for them. `placeholder` (default: `fallback`) shows while loading.
 * `smallScreen` is the media query that counts as too small (default: phones).
 *
 *   <Lazy3D load={() => import('./HeroParticles')} fallback={<img ... />} />
 */
export default function Lazy3D({ load, fallback = null, placeholder = fallback, allowSmallScreens = false, smallScreen = SMALL_SCREEN, ...sceneProps }) {
    const reduceMotion = useReducedMotion();
    const small = useMedia(smallScreen);
    const webgl = useMemo(hasWebGL, []);
    const idle = useIdle();
    // `load` is expected to be a stable module-level function
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const Scene = useMemo(() => React.lazy(load), []);

    if (reduceMotion || !webgl || (small && !allowSmallScreens)) return fallback;
    if (!idle) return placeholder;

    return (
        <SceneErrorBoundary fallback={fallback}>
            <Suspense fallback={placeholder}>
                <Scene {...sceneProps} />
            </Suspense>
        </SceneErrorBoundary>
    );
}
