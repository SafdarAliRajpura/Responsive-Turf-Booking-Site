import React from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, CalendarDays, Clock, IndianRupee, LayoutGrid, ShieldCheck, Trophy } from 'lucide-react';
import { parseLocalDate } from '../../utils/bookingPricing';

const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const prettyDate = (iso) => {
    const d = parseLocalDate(iso);
    return d ? `${DAY[d.getDay()]}, ${d.getDate()} ${MONTH[d.getMonth()]}` : '—';
};

function Notice({ notice }) {
    if (!notice) return null;
    return (
        <div role="status" className={`rounded-2xl border px-4 py-3 text-sm font-bold ${notice.type === 'error' ? 'border-red-500/30 bg-red-500/10 text-red-300' : 'border-neon-yellow/30 bg-neon-yellow/10 text-neon-yellow'}`}>
            {notice.message}
        </div>
    );
}

function ConfirmButton({ ready, busy, onConfirm, className = '' }) {
    return (
        <button
            type="button"
            onClick={onConfirm}
            disabled={!ready || busy}
            className={`flex items-center justify-center gap-3 rounded-2xl font-black uppercase tracking-widest text-sm transition-all ${ready
                ? 'bg-neon-green text-black hover:bg-white hover:shadow-[0_0_30px_rgba(57,255,20,0.35)] active:scale-[0.98]'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'} ${className}`}
        >
            {busy ? <span className="w-5 h-5 border-[3px] border-black/20 border-t-black rounded-full animate-spin" /> : <>Confirm &amp; pay <ArrowRight className="w-5 h-5" /></>}
        </button>
    );
}

/**
 * Booking summary: a sticky card on desktop and a bottom bar on phones.
 *   selection: { sport, court: { name, category }, date, time }
 *   quote:     { amount, isWeekend, isPeak }, base: the court's normal hourly price
 */
export default function BookingSummary({ venueName, cover, selection, quote, base, ready, busy, onConfirm, notice, holdMinutes = 15, missingStep }) {
    const surcharge = quote.amount - base;
    const rows = [
        { icon: Trophy, label: 'Sport', value: selection.sport },
        { icon: LayoutGrid, label: 'Court', value: selection.court ? selection.court.name : null },
        { icon: CalendarDays, label: 'Date', value: prettyDate(selection.date) },
        { icon: Clock, label: 'Time', value: selection.time ? `${selection.time} · 1 hr` : null }
    ];

    return (
        <>
            {/* Desktop: sticky card */}
            <aside className="hidden lg:block sticky top-28 self-start">
                <div className="space-y-4">
                    <div className="rounded-[2rem] border border-white/10 bg-slate-900/80 backdrop-blur-xl overflow-hidden shadow-2xl">
                        <div className="relative h-28">
                            <img src={cover} alt="" className="absolute inset-0 w-full h-full object-cover opacity-60" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-900 to-transparent" />
                            <p className="absolute bottom-3 left-6 right-6 text-lg font-black italic uppercase tracking-tight text-white truncate">{venueName}</p>
                        </div>
                        <div className="p-6 space-y-5">
                            <ul className="space-y-3">
                                {rows.map((r) => (
                                    <li key={r.label} className="flex items-center justify-between gap-4 text-sm">
                                        <span className="flex items-center gap-2 text-slate-500 font-bold"><r.icon className="w-4 h-4" />{r.label}</span>
                                        <span className={`font-black text-right truncate ${r.value ? 'text-white' : 'text-slate-600'}`}>{r.value || 'Not chosen'}</span>
                                    </li>
                                ))}
                            </ul>

                            <div className="border-t border-dashed border-white/10 pt-5 space-y-2 text-sm">
                                <div className="flex justify-between text-slate-400"><span>Court rate</span><span>₹{base}/hr</span></div>
                                {surcharge > 0 && (
                                    <div className="flex justify-between text-neon-yellow">
                                        <span>{[quote.isWeekend && 'Weekend', quote.isPeak && 'Peak hour'].filter(Boolean).join(' + ')} rate</span>
                                        <span>+₹{surcharge}</span>
                                    </div>
                                )}
                                <div className="flex items-end justify-between pt-2">
                                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Total</span>
                                    <span className="flex items-center text-4xl font-black italic text-white"><IndianRupee className="w-7 h-7 text-neon-green" />{quote.amount}</span>
                                </div>
                            </div>

                            <ConfirmButton ready={ready} busy={busy} onConfirm={onConfirm} className="w-full py-5" />
                            <p className="flex items-start gap-2 text-[11px] leading-relaxed text-slate-500">
                                <ShieldCheck className="w-4 h-4 shrink-0 text-neon-green" />
                                {ready ? `Secure payment with Razorpay. We hold your slot for ${holdMinutes} minutes while you pay.` : missingStep}
                            </p>
                        </div>
                    </div>
                    <Notice notice={notice} />
                </div>
            </aside>

            {/* Phones and tablets: bottom bar (portalled so maps and cards can't cover it) */}
            {createPortal(<div className="lg:hidden fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-slate-950/90 backdrop-blur-xl px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                {notice && <div className="mb-3"><Notice notice={notice} /></div>}
                <div className="flex items-center gap-4">
                    <div className="min-w-0 flex-1">
                        <p className="flex items-center text-2xl font-black italic text-white"><IndianRupee className="w-5 h-5 text-neon-green" />{quote.amount}</p>
                        <p className="text-[11px] font-bold text-slate-400 truncate">
                            {ready ? `${prettyDate(selection.date)} · ${selection.time}` : missingStep}
                        </p>
                    </div>
                    <ConfirmButton ready={ready} busy={busy} onConfirm={onConfirm} className="px-6 py-4" />
                </div>
            </div>, document.body)}
        </>
    );
}
