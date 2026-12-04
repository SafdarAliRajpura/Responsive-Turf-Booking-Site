// Confirm dialog for a player cancelling their own booking.
// The refund is worked out by the server (GET /bookings/:id/cancel-quote), so what the
// player sees here is exactly what they'll get back.
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, CalendarX2, Clock, IndianRupee, Loader2, X } from 'lucide-react';

import apiClient from '../../utils/apiClient';
import { parseSlot } from './MatchTicket';

const rupees = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const untilText = (hours) => {
    if (hours >= 48) return `${Math.floor(hours / 24)} days`;
    const h = Math.floor(hours);
    const m = Math.max(0, Math.round((hours - h) * 60));
    if (h === 0) return `${m} min`;
    return m ? `${h}h ${m}m` : `${h}h`;
};

// Paid amount as a bar: the part you get back in green, the late fee in red stripes
function RefundMeter({ paid, refund, reduce }) {
    const share = paid > 0 ? Math.max(0, Math.min(1, refund / paid)) : 1;
    return (
        <div className="h-3 rounded-full overflow-hidden bg-[repeating-linear-gradient(135deg,rgba(239,68,68,0.55)_0_6px,rgba(239,68,68,0.25)_6px_12px)]" aria-hidden>
            <motion.div
                className="h-full rounded-full bg-gradient-to-r from-neon-green to-emerald-400 shadow-[0_0_14px_rgba(57,255,20,0.5)]"
                initial={{ width: reduce ? `${share * 100}%` : '0%' }}
                animate={{ width: `${share * 100}%` }}
                transition={{ duration: reduce ? 0 : 0.8, ease: [0.22, 1, 0.36, 1], delay: reduce ? 0 : 0.15 }}
            />
        </div>
    );
}

export default function CancelBookingDialog({ booking, onClose, onCancelled }) {
    const reduce = useReducedMotion();
    const [quote, setQuote] = useState(null);
    const [error, setError] = useState(null);
    const [working, setWorking] = useState(false);
    const keepRef = useRef(null);
    const slot = parseSlot(booking.time);

    useEffect(() => {
        let live = true;
        apiClient.get(`/bookings/${booking.id}/cancel-quote`)
            .then((res) => { if (live) setQuote(res.data?.data || null); })
            .catch((err) => { if (live) setError(err.response?.data?.message || "We couldn't load the cancellation details. Please try again."); });
        return () => { live = false; };
    }, [booking.id]);

    // Escape closes; focus starts on the safe choice
    useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape' && !working) onClose(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose, working]);
    useEffect(() => { keepRef.current?.focus(); }, [quote, error]);

    const confirm = async () => {
        if (working) return;
        setWorking(true);
        try {
            const res = await apiClient.patch(`/bookings/${booking.id}/cancel`);
            onCancelled(res.data?.message || 'Your booking has been cancelled.', res.data?.data);
        } catch (err) {
            setError(err.response?.data?.message || 'Something went wrong. Please try again.');
            setWorking(false);
        }
    };

    const loading = !quote && !error;
    const paidBooking = quote?.kind === 'paid';

    return createPortal(
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-4 bg-black/80 backdrop-blur-md"
            onClick={() => { if (!working) onClose(); }}
        >
            <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="cancel-title"
                aria-describedby="cancel-desc"
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 40, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: 30, scale: 0.97 }}
                transition={{ type: 'spring', damping: 28, stiffness: 340 }}
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-md rounded-[2rem] border border-white/10 bg-slate-900 shadow-2xl overflow-hidden"
            >
                <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-red-500 to-transparent" aria-hidden />
                <button
                    type="button"
                    onClick={onClose}
                    disabled={working}
                    aria-label="Close"
                    className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors disabled:opacity-40"
                >
                    <X className="w-5 h-5" />
                </button>

                <div className="p-6 sm:p-8">
                    <div className="w-12 h-12 mb-4 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-center">
                        <CalendarX2 className="w-6 h-6 text-red-400" />
                    </div>
                    <h2 id="cancel-title" className="text-2xl font-black text-white tracking-tight">Cancel this booking?</h2>
                    <p id="cancel-desc" className="mt-1 text-sm text-slate-400">
                        <span className="text-white font-semibold">{booking.venue}</span> · {booking.date} · {slot.time}{slot.court ? ` · ${slot.court}` : ''}
                    </p>

                    <div className="mt-6 min-h-[132px]" aria-live="polite">
                        {loading && (
                            <div className="flex items-center gap-3 text-sm text-slate-400 py-10 justify-center">
                                <Loader2 className="w-5 h-5 animate-spin text-neon-green" /> Working out your refund…
                            </div>
                        )}

                        {quote && !quote.canCancel && (
                            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-300 flex gap-3">
                                <AlertTriangle className="w-5 h-5 text-yellow-400 shrink-0 mt-0.5" />
                                <p>{quote.reason}</p>
                            </div>
                        )}

                        {quote?.canCancel && !paidBooking && (
                            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-300">
                                You weren't charged for this booking, so there's nothing to refund. Cancelling frees the slot for someone else straight away.
                            </div>
                        )}

                        {quote?.canCancel && paidBooking && (
                            <div className="space-y-4">
                                <div className={`flex items-center gap-2 text-xs font-bold ${quote.fullRefund ? 'text-neon-green' : 'text-orange-300'}`}>
                                    <Clock className="w-4 h-4" />
                                    Starts in {untilText(quote.hoursLeft)}
                                    <span className="text-slate-500 font-semibold">
                                        · {quote.fullRefund ? 'more than 24 hours away, so you get it all back' : 'less than 24 hours away, so a late fee applies'}
                                    </span>
                                </div>
                                <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
                                    <dl className="space-y-2 text-sm">
                                        <div className="flex justify-between text-slate-400"><dt>You paid</dt><dd className="tabular-nums">{rupees(quote.paid)}</dd></div>
                                        {quote.fee > 0 && (
                                            <div className="flex justify-between text-red-300"><dt>Late cancellation fee ({quote.feePercent}%)</dt><dd className="tabular-nums">−{rupees(quote.fee)}</dd></div>
                                        )}
                                        <div className="flex justify-between items-baseline pt-2 border-t border-white/10">
                                            <dt className="font-bold text-white">You get back</dt>
                                            <dd className="text-2xl font-black text-neon-green tabular-nums flex items-center"><IndianRupee className="w-5 h-5" />{Number(quote.refundAmount).toLocaleString('en-IN', { maximumFractionDigits: 2 })}</dd>
                                        </div>
                                    </dl>
                                    <div className="mt-3"><RefundMeter paid={quote.paid} refund={quote.refundAmount} reduce={reduce} /></div>
                                </div>
                                <p className="text-xs text-slate-500 leading-relaxed">
                                    The refund goes back to the card or account you paid with, usually within 5–7 working days. {quote.policy}
                                </p>
                            </div>
                        )}

                        {error && (
                            <p role="alert" className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</p>
                        )}
                    </div>

                    <div className="mt-6 flex flex-col-reverse sm:flex-row gap-3">
                        <button
                            ref={keepRef}
                            type="button"
                            onClick={onClose}
                            disabled={working}
                            className="flex-1 h-12 rounded-xl bg-white text-black font-black text-xs uppercase tracking-widest hover:bg-neon-green transition-colors disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-green focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
                        >
                            {quote?.canCancel === false ? 'Close' : 'Keep booking'}
                        </button>
                        {quote?.canCancel && (
                            <button
                                type="button"
                                onClick={confirm}
                                disabled={working}
                                className="flex-1 h-12 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 font-black text-xs uppercase tracking-widest hover:bg-red-500 hover:text-white transition-colors disabled:cursor-wait flex items-center justify-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                            >
                                {working ? <><Loader2 className="w-4 h-4 animate-spin" /> Cancelling…</> : paidBooking ? `Cancel & refund ${rupees(quote.refundAmount)}` : 'Cancel booking'}
                            </button>
                        )}
                    </div>
                </div>
            </motion.div>
        </motion.div>,
        document.body
    );
}
