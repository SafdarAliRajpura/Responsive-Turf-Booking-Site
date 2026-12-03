import React, { Suspense, useMemo, useSyncExternalStore } from 'react';
import { useReducedMotion } from 'framer-motion';

const hasWebGL = () => {
    try {
        const canvas = document.createElement('canvas');
        return !!(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
    } catch {
        return false;
    }
};

const SMALL_SCREEN = '(max-width: 767px)';
const subscribe = (cb) => {
    const mq = window.matchMedia(SMALL_SCREEN);
    mq.addEventListener('change', cb);
    return () => mq.removeEventListener('change', cb);
};
const isSmallScreen = () => window.matchMedia(SMALL_SCREEN).matches;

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
 * Renders a three.js scene only where it makes sense, loading its code on demand.
 * Phones, reduced-motion users and browsers without WebGL get `fallback` instead,
 * and three.js is never downloaded for them.
 *
 *   <Lazy3D load={() => import('./StadiumScene')} fallback={<img ... />} />
 */
export default function Lazy3D({ load, fallback = null, allowSmallScreens = false, ...sceneProps }) {
    const reduceMotion = useReducedMotion();
    const small = useSyncExternalStore(subscribe, isSmallScreen, () => true);
    const webgl = useMemo(hasWebGL, []);
    // `load` is expected to be a stable module-level function
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const Scene = useMemo(() => React.lazy(load), []);

    if (reduceMotion || !webgl || (small && !allowSmallScreens)) return fallback;

    return (
        <SceneErrorBoundary fallback={fallback}>
            <Suspense fallback={fallback}>
                <Scene {...sceneProps} />
            </Suspense>
        </SceneErrorBoundary>
    );
}
