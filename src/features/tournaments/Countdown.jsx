import React, { useEffect, useState } from 'react';

/** Current time, refreshed every `everyMs`. */
export const useNow = (everyMs = 1000) => {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        const id = setInterval(() => setNow(Date.now()), everyMs);
        return () => clearInterval(id);
    }, [everyMs]);
    return now;
};

export const splitTime = (ms) => {
    const s = Math.max(0, Math.floor(ms / 1000));
    return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
};

const pad = (n) => String(n).padStart(2, '0');

/** "3d 04h", "5h 12m" or "12m". */
export const shortLeft = (ms) => {
    const { d, h, m } = splitTime(ms);
    if (d > 0) return `${d}d ${pad(h)}h`;
    if (h > 0) return `${h}h ${pad(m)}m`;
    return `${Math.max(1, m)}m`;
};

/** Big D / H / M / S flip-clock style countdown. */
export default function Countdown({ target, accent = 'text-neon-yellow' }) {
    const now = useNow(1000);
    const left = target ? target.getTime() - now : 0;
    const { d, h, m, s } = splitTime(left);
    const cells = [['Days', d], ['Hrs', h], ['Min', m], ['Sec', s]];

    return (
        <div className="grid grid-cols-4 gap-2 sm:gap-3" role="timer" aria-label={`${d} days ${h} hours ${m} minutes left`}>
            {cells.map(([label, value]) => (
                <div key={label} className="relative rounded-2xl bg-slate-950/70 border border-white/10 py-3 text-center overflow-hidden">
                    <div className="absolute inset-x-0 top-1/2 h-px bg-white/5" aria-hidden />
                    <p className={`text-3xl sm:text-4xl font-black tabular-nums leading-none ${accent}`} aria-hidden>{pad(value)}</p>
                    <p className="mt-1.5 text-[9px] font-black uppercase tracking-[0.2em] text-slate-500" aria-hidden>{label}</p>
                </div>
            ))}
        </div>
    );
}
