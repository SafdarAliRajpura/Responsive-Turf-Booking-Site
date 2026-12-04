// Contents menu for long reading pages (Help, Terms, Privacy).
// - Desktop: a sticky list whose highlight follows the section you're reading, with a progress
//   track that fills as you read and "N min read · X% read".
// - Phones/tablets: a sticky row of section chips under the header, with a thin progress line.
import React, { useEffect, useRef, useState } from 'react';

const ACCENTS = {
    green: { text: 'text-neon-green', bg: 'bg-neon-green', soft: 'bg-neon-green/10', border: 'border-neon-green/30', ring: 'focus-visible:ring-neon-green' },
    blue: { text: 'text-neon-blue', bg: 'bg-neon-blue', soft: 'bg-neon-blue/10', border: 'border-neon-blue/30', ring: 'focus-visible:ring-neon-blue' },
};
export const accentClasses = (accent) => ACCENTS[accent] || ACCENTS.green;

// The section counts as "being read" once its top passes this line (fraction of the viewport height)
const READ_LINE = 0.3;

/** Tracks which section is being read and how far through `articleRef` the reader is (0..1). */
export function useReading(ids, articleRef) {
    const [active, setActive] = useState(ids[0]);
    const [progress, setProgress] = useState(0);
    const key = ids.join('|');

    useEffect(() => {
        let frame = 0;
        const measure = () => {
            frame = 0;
            const line = window.innerHeight * READ_LINE;
            let current = ids[0];
            for (const id of ids) {
                const el = document.getElementById(id);
                if (el && el.getBoundingClientRect().top <= line) current = id;
            }
            // At the very bottom, the last section is the one being read even if it's short
            if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = ids[ids.length - 1];
            setActive(current);

            const art = articleRef.current;
            if (art) {
                const r = art.getBoundingClientRect();
                const span = r.height - window.innerHeight * (1 - READ_LINE);
                setProgress(span > 0 ? Math.min(1, Math.max(0, (line - r.top) / span)) : 1);
            }
        };
        const onScroll = () => { if (!frame) frame = requestAnimationFrame(measure); };
        measure();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
        };
    }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

    return { active, progress };
}

/** Rough reading time of an element's text at ~200 words a minute */
export function useReadingMinutes(ref, deps = []) {
    const [minutes, setMinutes] = useState(1);
    useEffect(() => {
        const words = (ref.current?.textContent || '').trim().split(/\s+/).filter(Boolean).length;
        setMinutes(Math.max(1, Math.round(words / 200)));
    }, deps); // eslint-disable-line react-hooks/exhaustive-deps
    return minutes;
}

// Height of the sticky site header, so the chip row can sit right under it at any screen size
function useHeaderHeight() {
    const [h, setH] = useState(72);
    useEffect(() => {
        const header = document.querySelector('.site-header');
        if (!header) return undefined;
        const update = () => setH(Math.round(header.getBoundingClientRect().height));
        update();
        if (!window.ResizeObserver) return undefined;
        const ro = new ResizeObserver(update);
        ro.observe(header);
        return () => ro.disconnect();
    }, []);
    return h;
}

const jumpTo = (id) => {
    const el = document.getElementById(id);
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    // Move keyboard focus with the jump, without scrolling twice
    el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
};

/** Sticky contents list for large screens */
export function DocTocList({ sections, active, progress, minutes, accent = 'green', label = 'On this page' }) {
    const a = accentClasses(accent);
    const index = Math.max(0, sections.findIndex((s) => s.id === active));
    const pct = Math.round(progress * 100);

    return (
        <nav aria-label={label} className="hidden lg:block">
            <div className="flex items-center justify-between mb-4 ml-4">
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">{label}</p>
                <p className="text-[10px] font-bold text-slate-500 tabular-nums">{minutes} min · <span className={a.text}>{pct}%</span></p>
            </div>
            <div className="relative">
                {/* Progress track: fills as you read */}
                <div className="absolute left-0 top-2 bottom-2 w-px bg-white/10" aria-hidden />
                <div
                    className={`absolute left-0 top-2 w-px ${a.bg} shadow-[0_0_8px_currentColor] transition-[height] duration-150 motion-reduce:transition-none ${a.text}`}
                    style={{ height: `calc((100% - 1rem) * ${progress})` }}
                    aria-hidden
                />
                <ol className="space-y-1">
                    {sections.map((s, i) => {
                        const on = s.id === active;
                        const done = i < index;
                        const Icon = s.icon;
                        return (
                            <li key={s.id}>
                                <a
                                    href={`#${s.id}`}
                                    onClick={(e) => { e.preventDefault(); jumpTo(s.id); }}
                                    aria-current={on ? 'location' : undefined}
                                    className={`group relative flex items-center gap-3 py-2.5 pl-5 pr-3 rounded-xl transition-colors duration-300 focus:outline-none focus-visible:ring-2 ${a.ring} ${on ? `${a.soft} text-white` : done ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-white'}`}
                                >
                                    {/* dot on the track */}
                                    <span className={`absolute -left-[3px] top-1/2 -translate-y-1/2 w-[7px] h-[7px] rounded-full border transition-all duration-300 ${on ? `${a.bg} border-transparent scale-125` : done ? `${a.bg} border-transparent opacity-60` : 'bg-slate-950 border-white/20'}`} aria-hidden />
                                    {Icon && <Icon className={`w-4 h-4 shrink-0 transition-colors ${on ? a.text : ''}`} aria-hidden />}
                                    <span className="text-xs font-bold leading-snug">{s.title}</span>
                                </a>
                            </li>
                        );
                    })}
                </ol>
            </div>
        </nav>
    );
}

/** Sticky chip row for phones and tablets */
export function DocTocChips({ sections, active, progress, accent = 'green', label = 'On this page' }) {
    const a = accentClasses(accent);
    const row = useRef(null);
    const headerHeight = useHeaderHeight();

    // Keep the active chip in view as you scroll
    useEffect(() => {
        const el = row.current?.querySelector(`[data-id="${active}"]`);
        if (!el || !row.current) return;
        const r = row.current;
        const target = el.offsetLeft - (r.clientWidth - el.offsetWidth) / 2;
        r.scrollTo({ left: target, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }, [active]);

    return (
        <nav aria-label={label} className="lg:hidden sticky z-30 -mx-6 mb-10 bg-slate-950/85 backdrop-blur-xl border-y border-white/5" style={{ top: headerHeight }}>
            <div ref={row} className="flex gap-2 overflow-x-auto scrollbar-hide px-6 py-3">
                {sections.map((s) => {
                    const on = s.id === active;
                    return (
                        <a
                            key={s.id}
                            data-id={s.id}
                            href={`#${s.id}`}
                            onClick={(e) => { e.preventDefault(); jumpTo(s.id); }}
                            aria-current={on ? 'location' : undefined}
                            className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors duration-300 focus:outline-none focus-visible:ring-2 ${a.ring} ${on ? `${a.soft} ${a.border} text-white` : 'border-white/10 text-slate-400'}`}
                        >
                            {s.short || s.title}
                        </a>
                    );
                })}
            </div>
            <div className="h-0.5 bg-white/5" aria-hidden>
                <div className={`h-full ${a.bg} origin-left transition-transform duration-150 motion-reduce:transition-none`} style={{ transform: `scaleX(${progress})` }} />
            </div>
        </nav>
    );
}
