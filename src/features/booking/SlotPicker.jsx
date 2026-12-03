import React from 'react';
import { Flame, Moon, Sun, Sunrise, Sunset } from 'lucide-react';
import { parseTimeToMinutes } from '../../utils/bookingPricing';

const GROUPS = [
    { key: 'morning', label: 'Morning', icon: Sunrise, test: (m) => m >= 300 && m < 720 },
    { key: 'afternoon', label: 'Afternoon', icon: Sun, test: (m) => m >= 720 && m < 1020 },
    { key: 'evening', label: 'Evening', icon: Sunset, test: (m) => m >= 1020 && m < 1260 },
    { key: 'night', label: 'Night', icon: Moon, test: () => true }
];

// "12:00 AM" is the last slot of the day, after 11 PM
const slotMinutes = (t) => {
    const m = parseTimeToMinutes(t);
    return m === 0 ? 1440 : m;
};

/**
 * Time slots grouped by part of day. Each slot shows its own hourly price.
 *   status(t)  -> null | 'past' | 'taken'
 *   price(t)   -> { amount, isPeak }
 */
export default function SlotPicker({ times = [], value, onChange, status, price, disabled = false }) {
    const sorted = [...times].sort((a, b) => slotMinutes(a) - slotMinutes(b));
    const buckets = GROUPS.map((g) => ({ ...g, slots: [] }));
    sorted.forEach((t) => {
        const m = slotMinutes(t);
        buckets.find((g) => g.test(m)).slots.push(t);
    });

    return (
        <div className={`space-y-6 ${disabled ? 'opacity-40 pointer-events-none select-none' : ''}`} aria-disabled={disabled}>
            {buckets.filter((g) => g.slots.length > 0).map((g) => (
                <div key={g.key}>
                    <p className="flex items-center gap-2 mb-3 text-[11px] font-black uppercase tracking-[0.2em] text-slate-400">
                        <g.icon className="w-4 h-4 text-neon-blue" /> {g.label}
                        <span className="text-slate-600">· {g.slots.length}</span>
                    </p>
                    <div className="grid grid-cols-3 sm:grid-cols-4 xl:grid-cols-5 gap-2.5">
                        {g.slots.map((t) => {
                            const state = disabled ? null : status(t);
                            const blocked = !!state;
                            const selected = value === t;
                            const q = price(t);
                            return (
                                <button
                                    key={t}
                                    type="button"
                                    disabled={blocked || disabled}
                                    aria-pressed={selected}
                                    onClick={() => onChange(t)}
                                    title={state === 'taken' ? 'Already booked' : state === 'past' ? 'This time has passed' : undefined}
                                    className={`relative rounded-2xl border px-2 py-3 text-center transition-all ${blocked
                                        ? 'bg-slate-900/60 border-white/5 text-slate-600 cursor-not-allowed'
                                        : selected
                                            ? 'bg-neon-green text-black border-neon-green shadow-[0_0_25px_rgba(57,255,20,0.35)] scale-[1.03]'
                                            : 'bg-slate-950 border-white/10 text-white hover:border-neon-green/50'}`}
                                >
                                    {q.isPeak && !blocked && (
                                        <span className={`absolute -top-2 right-2 flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[8px] font-black uppercase ${selected ? 'bg-black text-neon-yellow' : 'bg-neon-yellow text-black'}`}>
                                            <Flame className="w-2.5 h-2.5" /> Peak
                                        </span>
                                    )}
                                    <span className={`block text-sm font-black ${blocked ? 'line-through' : ''}`}>{t}</span>
                                    <span className={`block text-[10px] font-bold uppercase tracking-wider ${blocked ? '' : selected ? 'text-black/70' : 'text-slate-500'}`}>
                                        {state === 'taken' ? 'Booked' : state === 'past' ? 'Passed' : `₹${q.amount}`}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            ))}
        </div>
    );
}
