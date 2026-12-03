import React, { useEffect, useMemo, useRef } from 'react';
import { CalendarDays } from 'lucide-react';
import { getLocalTodayDate, parseLocalDate } from '../../utils/bookingPricing';

const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const toIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Horizontal strip of the next `days` days, plus a native picker for anything later. */
export default function DateStrip({ value, onChange, days = 14, weekendSurcharge = false }) {
    const today = getLocalTodayDate();
    const pickerRef = useRef(null);
    const scrollerRef = useRef(null);

    const dates = useMemo(() => {
        const start = parseLocalDate(today);
        const list = Array.from({ length: days }, (_, i) => {
            const d = new Date(start);
            d.setDate(start.getDate() + i);
            return d;
        });
        const selected = parseLocalDate(value);
        if (selected && !list.some((d) => toIso(d) === value)) list.push(selected);
        return list;
    }, [today, days, value]);

    // Keep the selected day visible by scrolling the strip sideways only (never the page)
    useEffect(() => {
        const scroller = scrollerRef.current;
        const el = scroller?.querySelector('[aria-pressed="true"]');
        if (!el) return;
        const outOfView = el.offsetLeft < scroller.scrollLeft || el.offsetLeft + el.offsetWidth > scroller.scrollLeft + scroller.clientWidth;
        if (outOfView) scroller.scrollTo({ left: el.offsetLeft - scroller.clientWidth / 2 + el.offsetWidth / 2, behavior: 'smooth' });
    }, [value]);

    const openPicker = () => {
        const input = pickerRef.current;
        if (!input) return;
        try {
            input.showPicker();
        } catch {
            input.focus();
            input.click();
        }
    };

    return (
        <div className="flex items-stretch gap-3">
            <div ref={scrollerRef} className="relative flex gap-2.5 overflow-x-auto pt-1 pb-2 -mb-2 snap-x scrollbar-hide flex-1" role="group" aria-label="Choose a date">
                {dates.map((d, i) => {
                    const iso = toIso(d);
                    const selected = iso === value;
                    const weekend = d.getDay() === 0 || d.getDay() === 6;
                    const label = iso === today ? 'Today' : i === 1 && iso !== value ? 'Tmrw' : DAY[d.getDay()];
                    return (
                        <button
                            key={iso}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => onChange(iso)}
                            className={`snap-start shrink-0 w-[68px] rounded-2xl border px-2 py-3 text-center transition-all ${selected
                                ? 'bg-neon-green text-black border-neon-green shadow-[0_0_25px_rgba(57,255,20,0.35)] -translate-y-0.5'
                                : 'bg-slate-950 border-white/10 text-slate-300 hover:border-white/30 hover:text-white'}`}
                        >
                            <span className={`block text-[10px] font-black uppercase tracking-widest ${selected ? 'text-black/70' : 'text-slate-500'}`}>{label}</span>
                            <span className="block text-2xl font-black leading-tight">{d.getDate()}</span>
                            <span className={`block text-[10px] font-bold uppercase ${selected ? 'text-black/70' : 'text-slate-500'}`}>{MONTH[d.getMonth()]}</span>
                            {weekend && weekendSurcharge && (
                                <span className={`mt-1 inline-block rounded-full px-1.5 text-[8px] font-black uppercase tracking-wider ${selected ? 'bg-black/15 text-black' : 'bg-neon-yellow/15 text-neon-yellow'}`}>Wknd</span>
                            )}
                        </button>
                    );
                })}
            </div>
            <div className="relative shrink-0">
                <button
                    type="button"
                    onClick={openPicker}
                    className="h-full w-[68px] rounded-2xl border border-dashed border-white/15 bg-slate-950 text-slate-400 hover:text-white hover:border-white/40 flex flex-col items-center justify-center gap-1 transition-colors"
                >
                    <CalendarDays className="w-5 h-5" />
                    <span className="text-[9px] font-black uppercase tracking-widest">More</span>
                </button>
                <input
                    ref={pickerRef}
                    type="date"
                    tabIndex={-1}
                    aria-hidden
                    min={today}
                    value={value}
                    onChange={(e) => e.target.value && onChange(e.target.value)}
                    className="absolute inset-0 opacity-0 pointer-events-none"
                />
            </div>
        </div>
    );
}
