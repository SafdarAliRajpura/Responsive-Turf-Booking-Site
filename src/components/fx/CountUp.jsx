import React, { useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';

// easeOutExpo: fast start, gentle landing
const ease = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

/**
 * Counts from 0 up to `value` the first time it scrolls into view.
 * `format` turns the running number into text (e.g. n => `${n}+`).
 */
export default function CountUp({ value, duration = 1.4, format = (n) => n.toLocaleString(), className = '' }) {
    const ref = useRef(null);
    const inView = useInView(ref, { once: true, margin: '-40px' });
    const reduceMotion = useReducedMotion();
    const target = Number(value) || 0;
    const [display, setDisplay] = useState(reduceMotion ? target : 0);

    useEffect(() => {
        if (!inView) return undefined;
        if (reduceMotion) {
            setDisplay(target);
            return undefined;
        }
        // a plain rAF tween keeps framer-motion's animate() (≈5 kB) out of the main bundle
        let frame;
        const start = performance.now();
        const tick = (now) => {
            const p = Math.min((now - start) / (duration * 1000), 1);
            setDisplay(Math.round(target * ease(p)));
            if (p < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [inView, target, duration, reduceMotion]);

    return <span ref={ref} className={`tabular-nums ${className}`}>{format(display)}</span>;
}
