import React, { useEffect, useRef, useState } from 'react';
import { animate, useInView, useReducedMotion } from 'framer-motion';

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
        const controls = animate(0, target, {
            duration,
            ease: [0.16, 1, 0.3, 1],
            onUpdate: (v) => setDisplay(Math.round(v))
        });
        return () => controls.stop();
    }, [inView, target, duration, reduceMotion]);

    return <span ref={ref} className={`tabular-nums ${className}`}>{format(display)}</span>;
}
