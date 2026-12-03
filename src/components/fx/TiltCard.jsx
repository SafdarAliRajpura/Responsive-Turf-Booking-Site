import React, { useRef } from 'react';
import { useReducedMotion } from 'framer-motion';

const canHover = () => typeof window !== 'undefined' && window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;

/**
 * A card that tilts toward the pointer in 3D, with an optional light glare.
 * Falls back to a plain container on touch screens and when reduced motion is on.
 *
 * Children can use `style={{ transform: 'translateZ(40px)' }}` to float above the card.
 *
 * Plain pointer handlers and CSS transitions on purpose: framer-motion's springs would pull
 * about 3 kB into the main bundle for every page.
 */
export default function TiltCard({
    children,
    className = '',
    max = 10,          // max tilt in degrees
    scale = 1.02,      // hover scale
    glare = true,
    glareOpacity = 0.18,
    radius = '2rem',   // matches the card's border radius so the glare is clipped
    style,
    ...rest
}) {
    const card = useRef(null);
    const shine = useRef(null);
    const frame = useRef(0);
    const reduceMotion = useReducedMotion();
    const enabled = !reduceMotion && canHover();

    if (!enabled) {
        return <div className={className} style={style} {...rest}>{children}</div>;
    }

    const apply = (px, py, active) => {
        cancelAnimationFrame(frame.current);
        frame.current = requestAnimationFrame(() => {
            const el = card.current;
            if (!el) return;
            el.style.transition = active ? 'transform 120ms ease-out' : 'transform 600ms cubic-bezier(0.22, 1, 0.36, 1)';
            el.style.transform = active
                ? `rotateX(${(0.5 - py) * 2 * max}deg) rotateY(${(px - 0.5) * 2 * max}deg) scale(${scale})`
                : 'rotateX(0deg) rotateY(0deg) scale(1)';
            if (shine.current) {
                shine.current.style.opacity = active ? '1' : '0';
                shine.current.style.background = `radial-gradient(circle at ${px * 100}% ${py * 100}%, rgba(255,255,255,${glareOpacity}), transparent 55%)`;
            }
        });
    };

    const handleMove = (e) => {
        const rect = card.current.getBoundingClientRect();
        apply((e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height, true);
    };
    const handleLeave = () => apply(0.5, 0.5, false);

    return (
        <div style={{ perspective: 1000 }} className="h-full">
            <div
                ref={card}
                onPointerMove={handleMove}
                onPointerLeave={handleLeave}
                style={{ ...style, transformStyle: 'preserve-3d', willChange: 'transform' }}
                className={`relative h-full ${className}`}
                {...rest}
            >
                {children}
                {glare && (
                    <div
                        ref={shine}
                        aria-hidden
                        className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-300"
                        style={{ opacity: 0, borderRadius: radius, mixBlendMode: 'overlay' }}
                    />
                )}
            </div>
        </div>
    );
}
