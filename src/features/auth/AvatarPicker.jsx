// Swipeable avatar carousel for sign-up. Whichever avatar sits in the centre is the chosen one:
// swipe or scroll the strip, tap an avatar, use the arrows, or use the arrow keys (it is a radio group).
import React, { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';

export default function AvatarPicker({ avatars, value, onChange }) {
    const strip = useRef(null);
    const items = useRef([]);
    const target = useRef(null); // index a programmatic scroll is heading to; scroll updates are ignored until it arrives
    const frame = useRef(0);
    const reduceMotion = useReducedMotion();

    const scrollToIndex = useCallback((i, smooth = true) => {
        const el = strip.current;
        const item = items.current[i];
        if (!el || !item) return;
        const left = item.offsetLeft - (el.clientWidth - item.offsetWidth) / 2;
        el.scrollTo({ left, behavior: smooth && !reduceMotion ? 'smooth' : 'auto' });
    }, [reduceMotion]);

    // Start with the chosen avatar centred
    useLayoutEffect(() => { scrollToIndex(value, false); }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const nearest = () => {
        const el = strip.current;
        const mid = el.scrollLeft + el.clientWidth / 2;
        let best = 0;
        let bestD = Infinity;
        items.current.forEach((item, i) => {
            const d = Math.abs(item.offsetLeft + item.offsetWidth / 2 - mid);
            if (d < bestD) { bestD = d; best = i; }
        });
        return best;
    };

    const onScroll = () => {
        cancelAnimationFrame(frame.current);
        frame.current = requestAnimationFrame(() => {
            if (!strip.current) return;
            const i = nearest();
            if (target.current !== null) {
                if (i !== target.current) return;
                target.current = null;
            }
            if (i !== value) onChange(i);
        });
    };
    useEffect(() => () => cancelAnimationFrame(frame.current), []);

    const select = (i, focus = false) => {
        const next = Math.max(0, Math.min(avatars.length - 1, i));
        target.current = next;
        onChange(next);
        scrollToIndex(next);
        if (focus) items.current[next]?.focus({ preventScroll: true });
    };

    const onKeyDown = (e) => {
        const moves = { ArrowRight: value + 1, ArrowDown: value + 1, ArrowLeft: value - 1, ArrowUp: value - 1, Home: 0, End: avatars.length - 1 };
        if (e.key in moves) {
            e.preventDefault();
            select(moves[e.key], true);
        }
    };

    const current = avatars[value];

    return (
        <div className="motion-safe:animate-[rise-in_0.6s_cubic-bezier(0.22,1,0.36,1)_backwards]" style={{ animationDelay: '100ms' }}>
            <div className="flex items-baseline justify-between mb-2">
                <p id="avatar-label" className="text-sm font-bold text-white">Choose your player</p>
                <p className="text-xs text-slate-400" aria-live="polite">
                    <span className="text-neon-green font-bold">{current.role}</span> · {value + 1}/{avatars.length}
                </p>
            </div>
            <div className="relative">
                <div
                    ref={strip}
                    role="radiogroup"
                    aria-labelledby="avatar-label"
                    onScroll={onScroll}
                    onKeyDown={onKeyDown}
                    className="relative flex items-center gap-3 overflow-x-auto snap-x snap-mandatory scrollbar-hide py-4 px-[calc(50%-2.5rem)] [mask-image:linear-gradient(to_right,transparent,black_22%,black_78%,transparent)]"
                >
                    {avatars.map((avatar, i) => {
                        const selected = i === value;
                        return (
                            <button
                                key={avatar.url}
                                ref={(el) => { items.current[i] = el; }}
                                type="button"
                                role="radio"
                                aria-checked={selected}
                                aria-label={`${avatar.role} avatar`}
                                tabIndex={selected ? 0 : -1}
                                onClick={() => select(i)}
                                className={`relative shrink-0 snap-center w-20 h-20 rounded-full border-2 transition-all duration-300 motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-blue focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 ${selected ? 'border-neon-green scale-110 shadow-[0_0_24px_rgba(57,255,20,0.35)]' : 'border-white/10 scale-[0.8] opacity-50 hover:opacity-90'}`}
                            >
                                <img src={avatar.url} alt="" decoding="async" draggable={false} className="w-full h-full rounded-full object-cover select-none" />
                                <span className={`absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-neon-green text-black flex items-center justify-center ring-2 ring-slate-900 transition-transform duration-300 motion-reduce:transition-none ${selected ? 'scale-100' : 'scale-0'}`} aria-hidden>
                                    <Check className="w-3.5 h-3.5" strokeWidth={3.5} />
                                </span>
                            </button>
                        );
                    })}
                </div>
                <button
                    type="button"
                    onClick={() => select(value - 1)}
                    disabled={value === 0}
                    aria-label="Previous avatar"
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-900/80 border border-white/10 flex items-center justify-center text-slate-300 hover:text-white hover:border-white/30 disabled:opacity-0 disabled:pointer-events-none transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-blue"
                >
                    <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                    type="button"
                    onClick={() => select(value + 1)}
                    disabled={value === avatars.length - 1}
                    aria-label="Next avatar"
                    className="absolute right-0 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-900/80 border border-white/10 flex items-center justify-center text-slate-300 hover:text-white hover:border-white/30 disabled:opacity-0 disabled:pointer-events-none transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-blue"
                >
                    <ChevronRight className="w-5 h-5" />
                </button>
            </div>
            <div className="flex justify-center gap-1.5 mt-1" aria-hidden>
                {avatars.map((a, i) => (
                    <span key={a.url} className={`h-1 rounded-full transition-all duration-300 motion-reduce:transition-none ${i === value ? 'w-5 bg-neon-green' : 'w-1.5 bg-white/20'}`} />
                ))}
            </div>
        </div>
    );
}
