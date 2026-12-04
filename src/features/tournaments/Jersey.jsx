import React, { useId } from 'react';

const KITS = {
    starter: { from: '#fde047', to: '#f97316', trim: '#0f172a', text: '#0f172a' },
    sub: { from: '#67e8f9', to: '#2563eb', trim: '#0f172a', text: '#0f172a' }
};

// Shirt outline seen from the back: shoulders, sleeves, body
const SHIRT = 'M33 8 L43 4 Q50 9 57 4 L67 8 L93 22 L84 41 L74 36 L74 95 Q50 99 26 95 L26 36 L16 41 L7 22 Z';

/** Short surname for the back of a shirt: "Rahul Kumar Patel" → "PATEL". */
export const shirtName = (full = '') => {
    const parts = full.trim().split(/\s+/).filter(Boolean);
    const last = parts.length ? parts[parts.length - 1] : '';
    return last.toUpperCase().slice(0, 10);
};

/**
 * A football-style shirt with the player's name and number on the back.
 * `filled` false shows an empty outline (no name typed yet).
 */
export default function Jersey({ number, name = '', kind = 'starter', filled = true, captain = false, className = 'w-12 h-12' }) {
    const id = useId().replace(/:/g, '');
    const kit = KITS[kind] || KITS.starter;
    const label = shirtName(name);
    const showName = filled && label;
    return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden>
            <defs>
                <linearGradient id={`kit-${id}`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor={kit.from} />
                    <stop offset="1" stopColor={kit.to} />
                </linearGradient>
                <clipPath id={`clip-${id}`}><path d={SHIRT} /></clipPath>
            </defs>
            {filled ? (
                <>
                    <path d={SHIRT} fill={`url(#kit-${id})`} />
                    <g clipPath={`url(#clip-${id})`} opacity="0.18">
                        {/* sleeve cuffs and a side panel */}
                        <path d="M7 22 L16 41 L20 39 L11 20 Z M93 22 L84 41 L80 39 L89 20 Z" fill={kit.trim} />
                        <rect x="26" y="88" width="48" height="8" fill={kit.trim} />
                    </g>
                    <path d="M43 4 Q50 12 57 4" fill="none" stroke={kit.trim} strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />
                </>
            ) : (
                <path d={SHIRT} fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.28)" strokeWidth="2" strokeDasharray="5 4" />
            )}
            {showName && (
                <text x="50" y="33" textAnchor="middle" fontSize={label.length > 7 ? 7.5 : 9} fontWeight="900" letterSpacing="0.5" fill={kit.text} fontFamily="system-ui, sans-serif">{label}</text>
            )}
            <text
                x="50"
                y={showName ? 72 : 66}
                textAnchor="middle"
                fontSize={String(number).length > 1 ? 34 : 40}
                fontWeight="900"
                fill={filled ? kit.text : 'rgba(255,255,255,0.45)'}
                fontFamily="system-ui, sans-serif"
            >
                {number}
            </text>
            {captain && (
                <g>
                    <circle cx="80" cy="16" r="11" fill="#fff" stroke="#0f172a" strokeWidth="2" />
                    <text x="80" y="20.5" textAnchor="middle" fontSize="13" fontWeight="900" fill="#0f172a" fontFamily="system-ui, sans-serif">C</text>
                </g>
            )}
        </svg>
    );
}
