import React, { useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform, useMotionTemplate, useReducedMotion } from 'framer-motion';

const canHover = () => typeof window !== 'undefined' && window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;

/**
 * A card that tilts toward the pointer in 3D, with an optional light glare.
 * Falls back to a plain container on touch screens and when reduced motion is on.
 *
 * Children can use `style={{ transform: 'translateZ(40px)' }}` to float above the card.
 */
export default function TiltCard({
    children,
    className = '',
    max = 10,          // max tilt in degrees
    scale = 1.02,      // hover scale
    glare = true,
    glareOpacity = 0.18,
    radius = '2rem',   // matches the card's border radius so the glare is clipped
    ...rest
}) {
    const ref = useRef(null);
    const reduceMotion = useReducedMotion();
    const enabled = !reduceMotion && canHover();

    const px = useMotionValue(0.5);
    const py = useMotionValue(0.5);
    const spring = { stiffness: 220, damping: 22, mass: 0.6 };
    const rotateX = useSpring(useTransform(py, [0, 1], [max, -max]), spring);
    const rotateY = useSpring(useTransform(px, [0, 1], [-max, max]), spring);
    const glareX = useTransform(px, [0, 1], ['0%', '100%']);
    const glareY = useTransform(py, [0, 1], ['0%', '100%']);
    const glareBg = useMotionTemplate`radial-gradient(circle at ${glareX} ${glareY}, rgba(255,255,255,${glareOpacity}), transparent 55%)`;
    const glareAlpha = useSpring(0, spring);

    if (!enabled) {
        return <div className={className} {...rest}>{children}</div>;
    }

    const handleMove = (e) => {
        const rect = ref.current.getBoundingClientRect();
        px.set((e.clientX - rect.left) / rect.width);
        py.set((e.clientY - rect.top) / rect.height);
    };
    const handleEnter = () => glareAlpha.set(1);
    const handleLeave = () => {
        px.set(0.5);
        py.set(0.5);
        glareAlpha.set(0);
    };

    return (
        <div style={{ perspective: 1000 }} className="h-full">
            <motion.div
                ref={ref}
                onPointerMove={handleMove}
                onPointerEnter={handleEnter}
                onPointerLeave={handleLeave}
                whileHover={{ scale }}
                transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
                className={`relative h-full ${className}`}
                {...rest}
            >
                {children}
                {glare && (
                    <motion.div
                        aria-hidden
                        className="pointer-events-none absolute inset-0 z-20"
                        style={{ background: glareBg, opacity: glareAlpha, borderRadius: radius, mixBlendMode: 'overlay' }}
                    />
                )}
            </motion.div>
        </div>
    );
}
