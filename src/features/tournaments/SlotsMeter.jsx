import React from 'react';
import { STATUS_STYLE } from './tournamentUtils';

/**
 * How full a tournament is. Small events get one segment per team slot; big ones a smooth bar.
 */
export default function SlotsMeter({ registered, total, status, size = 'md' }) {
    const safeTotal = Math.max(total, 0);
    const filled = Math.min(registered, safeTotal);
    const left = Math.max(safeTotal - filled, 0);
    const bar = (STATUS_STYLE[status] || STATUS_STYLE.Open).bar;
    const segmented = safeTotal > 0 && safeTotal <= 24;
    const h = size === 'lg' ? 'h-3' : 'h-2';

    return (
        <div>
            <div className="flex items-baseline justify-between gap-3 mb-2">
                <p className={`font-black text-white tabular-nums ${size === 'lg' ? 'text-lg' : 'text-sm'}`}>
                    {filled}<span className="text-slate-500 font-bold">/{safeTotal}</span>
                    <span className="ml-1.5 text-[10px] font-black uppercase tracking-widest text-slate-500">squads in</span>
                </p>
                <p className={`text-[10px] font-black uppercase tracking-widest ${left === 0 ? 'text-red-400' : left <= 2 ? 'text-neon-yellow' : 'text-slate-400'}`}>
                    {left === 0 ? 'Full' : `${left} ${left === 1 ? 'slot' : 'slots'} left`}
                </p>
            </div>
            <div
                role="meter"
                aria-label="Team slots filled"
                aria-valuemin={0}
                aria-valuemax={safeTotal}
                aria-valuenow={filled}
                aria-valuetext={`${filled} of ${safeTotal} team slots filled`}
                className={segmented ? `flex gap-[3px] ${h}` : `${h} rounded-full bg-white/[0.06] overflow-hidden`}
            >
                {segmented
                    ? Array.from({ length: safeTotal }, (_, i) => (
                        <span key={i} className={`flex-1 rounded-sm ${i < filled ? bar : 'bg-white/[0.08]'}`} />
                    ))
                    : <span className={`block h-full rounded-full ${bar}`} style={{ width: `${safeTotal ? (filled / safeTotal) * 100 : 0}%` }} />}
            </div>
        </div>
    );
}
