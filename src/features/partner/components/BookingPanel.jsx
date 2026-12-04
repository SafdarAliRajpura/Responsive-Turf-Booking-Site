import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, XCircle, CheckCircle, Calendar as CalendarIcon, Target, Phone, StickyNote, IndianRupee } from 'lucide-react';
import apiClient from '../../../utils/apiClient';

// Shared by the Schedule and Bookings pages: booking details, "Mark as arrived" and cancel with refund.

export const STATUS_LABELS = { Pending: 'Awaiting payment', 'Refund Pending': 'Refund pending', Completed: 'Played', Confirmed: 'Booked' };
const STATUS_STYLES = {
    Confirmed: 'bg-neon-green/10 text-neon-green border-neon-green/20',
    Completed: 'bg-neon-blue/10 text-neon-blue border-neon-blue/20',
    Cancelled: 'bg-red-500/10 text-red-500 border-red-500/20',
    Rejected: 'bg-red-500/10 text-red-500 border-red-500/20',
    Pending: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
    'Refund Pending': 'bg-orange-500/10 text-orange-400 border-orange-500/20',
    Refunded: 'bg-slate-500/10 text-slate-400 border-slate-500/20'
};
const BADGE = 'px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-[0.1em] whitespace-nowrap shrink-0 border';

export const StatusBadge = ({ status, noShow }) => (
    noShow
        ? <span className={`${BADGE} bg-amber-500/10 text-amber-400 border-amber-500/20`}>No-show</span>
        : <span className={`${BADGE} ${STATUS_STYLES[status] || 'bg-slate-500/10 text-slate-400 border-slate-500/20'}`}>{STATUS_LABELS[status] || status}</span>
);

export const priceNum = (b) => parseFloat(String(b?.price ?? '').replace(/[^0-9.]/g, '')) || 0;
// Paid through TurfX (refundable online), as opposed to paid or payable at the venue
export const isPaidOnline = (b) => Boolean(b?.paymentId) || Boolean(b?.online && b?.kind === 'booking');
const playerOf = (b) => b?.player || b?.user || 'Player';
const CLOSED = ['Cancelled', 'Rejected', 'Refund Pending', 'Refunded'];

// "08:00 PM (Court A (Football (5v5)) - ₹1000/hr) - 1h" -> { time, court }
export const splitSlot = (timeSlot) => {
    const m = /^(\d{1,2}:\d{2}\s*[AP]M)\s*\((.+?) \(/i.exec(String(timeSlot || ''));
    return m ? { time: m[1].toUpperCase(), court: m[2] } : { time: timeSlot || '', court: '' };
};

const Row = ({ icon: Icon, label, children }) => (
    <div className="flex items-start gap-4">
        <div className="w-11 h-11 rounded-2xl bg-white/5 flex items-center justify-center text-slate-400 flex-shrink-0 border border-white/5">
            <Icon className="w-5 h-5" />
        </div>
        <div className="min-w-0">
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest leading-none mb-2">{label}</p>
            <div className="text-sm font-bold text-white break-words">{children}</div>
        </div>
    </div>
);

/**
 * booking: a booking from GET /bookings, or a schedule item enriched with { date, turfName }
 * onChange(updatedFields, message): called after a successful change
 * onError(message, status)
 */
export default function BookingPanel({ booking, onClose, onChange, onError }) {
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [reason, setReason] = useState('');
    const [busy, setBusy] = useState(false);

    const id = booking?._id || booking?.id;
    const slot = booking ? splitSlot(booking.timeSlot) : {};
    const time = booking?.time || slot.time;
    const court = booking?.courtName || slot.court;
    const checkedIn = Boolean(booking?.checkedIn ?? booking?.isCheckedIn);
    const paidOnline = isPaidOnline(booking);
    const share = booking?.venueShare ?? 0;
    const canAct = booking?.status === 'Confirmed';
    // Arrival can be marked from an hour before the slot (same as the gate scanner)
    const tooEarly = Boolean(booking?.slotStart) && Date.now() < new Date(booking.slotStart).getTime() - 60 * 60 * 1000;

    const patch = async (status, why) => {
        setBusy(true);
        try {
            const res = await apiClient.patch(`/bookings/${id}`, { status, reason: why || undefined });
            const saved = res.data.data || {};
            const fields = {
                status: saved.status || status,
                isCheckedIn: saved.isCheckedIn,
                checkedIn: saved.isCheckedIn,
                checkInTime: saved.checkInTime,
                cancelledAt: saved.cancelledAt,
                cancelledBy: saved.cancelledBy,
                cancelReason: saved.cancelReason,
                refundAmount: saved.refundAmount,
                noShow: false,
                // a venue cancellation refunds the player in full, so the venue keeps nothing
                venueShare: ['Confirmed', 'Completed'].includes(saved.status) ? share : 0
            };
            setConfirmOpen(false);
            setReason('');
            onChange?.(fields, res.data.message);
        } catch (err) {
            onError?.(err.response?.data?.message || 'Could not update the booking.', err.response?.status);
        } finally {
            setBusy(false);
        }
    };

    return (
        <>
            <AnimatePresence>
                {booking && (
                    <>
                        <motion.div
                            key="panel-backdrop"
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            onClick={onClose}
                            className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[100]"
                        />
                        <motion.div
                            key="panel"
                            initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
                            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                            role="dialog"
                            aria-label="Booking details"
                            className="fixed top-4 right-4 bottom-4 left-4 sm:left-auto sm:w-full sm:max-w-md bg-slate-900 border border-white/10 shadow-2xl z-[101] rounded-[32px] flex flex-col overflow-hidden"
                        >
                            <div className="p-7 relative h-full flex flex-col">
                                <button
                                    onClick={onClose}
                                    aria-label="Close"
                                    className="absolute top-5 right-5 w-11 h-11 rounded-full bg-white/5 flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-all border border-white/5"
                                >
                                    <X className="w-5 h-5" />
                                </button>

                                <div className="mt-8 space-y-6 flex-1 overflow-y-auto custom-scrollbar pr-1">
                                    <div>
                                        <span className="text-[10px] font-black text-neon-purple uppercase tracking-[0.3em] mb-2 block">
                                            {booking.source === 'walk-in' || (!booking.orderId && !booking.online) ? 'Booked at the venue' : 'Booked online'}
                                        </span>
                                        <h2 className="text-3xl font-black text-white italic uppercase tracking-tighter leading-tight pr-12 break-words">
                                            {playerOf(booking)}
                                        </h2>
                                        <div className="flex flex-wrap items-center gap-2 mt-3">
                                            <StatusBadge status={booking.status} noShow={booking.noShow} />
                                            {checkedIn && booking.status !== 'Completed' && <span className={`${BADGE} bg-neon-blue/10 text-neon-blue border-neon-blue/20`}>Checked in</span>}
                                            <span className="text-slate-500 font-mono text-[10px] uppercase">Pass {String(id || '').slice(-15).toUpperCase()}</span>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="bg-white/5 border border-white/5 rounded-3xl p-5">
                                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">{paidOnline ? 'Player paid' : 'Amount'}</p>
                                            <p className="text-base font-black text-white flex items-center gap-1"><IndianRupee className="w-4 h-4" />{priceNum(booking)}</p>
                                            <p className="text-[10px] text-slate-500 mt-1">{paidOnline ? 'Online through TurfX' : 'Collected at the venue'}</p>
                                        </div>
                                        <div className="bg-white/5 border border-white/5 rounded-3xl p-5">
                                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Your share</p>
                                            <p className="text-base font-black text-neon-green flex items-center gap-1"><IndianRupee className="w-4 h-4" />{share}</p>
                                            <p className="text-[10px] text-slate-500 mt-1">{paidOnline ? 'After TurfX commission' : 'No commission'}</p>
                                        </div>
                                    </div>

                                    <div className="bg-slate-950/60 border border-white/5 rounded-[28px] p-6 space-y-5">
                                        <Row icon={Target} label="Venue and court">{booking.turfName}{court ? ` · ${court}` : ''}</Row>
                                        <Row icon={CalendarIcon} label="When">{booking.date}{time ? ` at ${time}` : ''}</Row>
                                        {booking.phone && <Row icon={Phone} label="Phone"><a href={`tel:${booking.phone}`} className="text-neon-blue hover:underline">{booking.phone}</a></Row>}
                                        {booking.note && <Row icon={StickyNote} label="Note">{booking.note}</Row>}
                                    </div>

                                    {booking.noShow && (
                                        <div className="bg-amber-500/5 border border-amber-500/20 rounded-3xl p-5 text-sm text-amber-200">
                                            The slot has ended and this player was never checked in. If they did play, mark them as arrived.
                                        </div>
                                    )}

                                    {CLOSED.includes(booking.status) && (
                                        <div className="bg-white/5 border border-white/5 rounded-3xl p-5 space-y-2 text-sm text-slate-300">
                                            <p>
                                                {booking.cancelledBy === 'user' ? 'Cancelled by the player' : booking.cancelledBy ? 'Cancelled by the venue' : 'Cancelled'}
                                                {booking.cancelledAt ? ` on ${new Date(booking.cancelledAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}` : ''}.
                                            </p>
                                            {booking.cancelReason && <p className="text-slate-400">Reason: {booking.cancelReason}</p>}
                                            {Number(booking.refundAmount) > 0 && (
                                                <p className="text-slate-400">
                                                    Refund to player: ₹{booking.refundAmount}
                                                    {booking.status === 'Refund Pending' ? ' (pending — our team will finish it)' : ''}
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {canAct && (
                                    <div className="mt-6 pt-5 border-t border-white/5 grid gap-3">
                                        {!checkedIn && !tooEarly && (
                                            <button
                                                onClick={() => patch('Completed')}
                                                disabled={busy}
                                                className="w-full py-4 bg-neon-blue/10 hover:bg-neon-blue text-neon-blue hover:text-slate-950 font-black uppercase tracking-widest text-[10px] rounded-2xl border border-neon-blue/20 transition-all flex items-center justify-center gap-2 disabled:opacity-60"
                                            >
                                                <CheckCircle className="w-4 h-4" /> Mark as arrived
                                            </button>
                                        )}
                                        {!checkedIn && (
                                            <button
                                                onClick={() => { setReason(''); setConfirmOpen(true); }}
                                                disabled={busy}
                                                className="w-full py-4 bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white font-black uppercase tracking-widest text-[10px] rounded-2xl border border-red-500/20 transition-all disabled:opacity-60"
                                            >
                                                Cancel booking
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {confirmOpen && booking && (
                    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-slate-950/90 backdrop-blur-xl"
                            onClick={() => !busy && setConfirmOpen(false)}
                        />
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 20 }}
                            role="dialog"
                            aria-label="Cancel booking"
                            className="relative bg-slate-900 border border-white/10 rounded-[2.5rem] w-full max-w-md p-8 sm:p-10 shadow-2xl overflow-hidden text-center"
                        >
                            <div className="w-16 h-16 bg-red-500/10 rounded-3xl mx-auto mb-5 flex items-center justify-center border border-red-500/20">
                                <XCircle className="w-8 h-8 text-red-500" />
                            </div>
                            <h2 className="text-2xl font-black text-white italic tracking-tighter uppercase mb-4">Cancel <span className="text-red-500">booking?</span></h2>
                            <p className="text-slate-400 font-medium text-sm mb-4">
                                Cancel <span className="text-white font-bold">{playerOf(booking)}</span>'s booking on {booking.date}{time ? ` at ${time}` : ''}?
                                {booking.userId || booking.orderId ? ' The player will be told by notification and email.' : ''} This can't be undone.
                            </p>
                            <p className={`text-sm mb-6 rounded-2xl px-4 py-3 border ${paidOnline ? 'text-neon-green bg-neon-green/5 border-neon-green/20' : 'text-slate-300 bg-white/5 border-white/10'}`}>
                                {paidOnline
                                    ? `The player paid online, so they get the full ₹${priceNum(booking)} back.`
                                    : 'This booking was not paid online, so there is nothing to refund.'}
                            </p>
                            <label htmlFor="cancel-reason" className="block text-left text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">
                                Reason (optional)
                            </label>
                            <textarea
                                id="cancel-reason"
                                value={reason}
                                onChange={(e) => setReason(e.target.value.slice(0, 200))}
                                rows={2}
                                placeholder="e.g. Pitch maintenance after heavy rain"
                                className="w-full mb-7 bg-slate-950 border border-white/10 rounded-2xl px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-red-500/50 resize-none"
                            />
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setConfirmOpen(false)}
                                    disabled={busy}
                                    className="flex-1 py-4 bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white font-black uppercase tracking-widest text-[10px] rounded-2xl border border-white/5 transition-all"
                                >
                                    Back
                                </button>
                                <button
                                    onClick={() => patch('Cancelled', reason.trim())}
                                    disabled={busy}
                                    className="flex-1 py-4 bg-red-600 hover:bg-white text-white hover:text-black font-black uppercase tracking-widest text-[10px] rounded-2xl shadow-xl shadow-red-600/20 transition-all disabled:opacity-60 disabled:cursor-wait"
                                >
                                    {busy ? 'Cancelling…' : 'Cancel booking'}
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </>
    );
}
