import React, { useEffect, useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { CheckCircle, X } from 'lucide-react';

const COLORS = ['#39ff14', '#00f3ff', '#facc15', '#ff00ff', '#ffffff'];

function Confetti() {
    const pieces = useMemo(() => Array.from({ length: 70 }, (_, i) => ({
        id: i,
        x: (Math.random() - 0.5) * 900,
        y: -(Math.random() * 380 + 160),
        rotate: Math.random() * 720 - 360,
        size: 6 + Math.random() * 8,
        color: COLORS[i % COLORS.length],
        delay: Math.random() * 0.15,
        round: Math.random() > 0.6
    })), []);

    return (
        <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 z-0">
            {pieces.map((p) => (
                <motion.span
                    key={p.id}
                    className="absolute block"
                    style={{ width: p.size, height: p.round ? p.size : p.size * 0.45, background: p.color, borderRadius: p.round ? '50%' : 2 }}
                    initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
                    animate={{ x: p.x, y: [0, p.y, p.y + 700], opacity: [1, 1, 0], rotate: p.rotate }}
                    transition={{ duration: 2.4, delay: p.delay, ease: [0.2, 0.7, 0.4, 1], times: [0, 0.35, 1] }}
                />
            ))}
        </div>
    );
}

// "08:00 PM (Court A (Volleyball) - ₹778/hr) - 1h" -> { time, court }
const parseSlot = (timeSlot = '') => {
    const m = /^(\d{1,2}:\d{2}\s*[AP]M)\s*\((.+?) \(/i.exec(timeSlot);
    return m ? { time: m[1], court: m[2] } : { time: timeSlot.split(' (')[0], court: '' };
};

/** Shown after payment is verified: an animated ticket with the entry QR code. */
export default function SuccessTicket({ booking, onClose, onViewBookings }) {
    const reduceMotion = useReducedMotion();
    const { time, court } = parseSlot(booking.timeSlot);

    useEffect(() => {
        const onKey = (e) => e.key === 'Escape' && onClose();
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);

    const rows = [
        ['Date', booking.date],
        ['Time', `${time} · 1 hr`],
        ['Court', court || '—'],
        ['Sport', booking.sport || '—']
    ];

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center px-4" role="dialog" aria-modal="true" aria-label="Booking confirmed">
            <motion.div className="absolute inset-0 bg-black/85 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
            {!reduceMotion && <Confetti />}

            <motion.div
                className="relative z-10 w-full max-w-sm"
                style={{ perspective: 1200 }}
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 120, rotateX: 70 }}
                animate={{ opacity: 1, y: 0, rotateX: 0 }}
                exit={{ opacity: 0, y: 40 }}
                transition={{ type: 'spring', stiffness: 120, damping: 16 }}
            >
                <button onClick={onClose} aria-label="Close" className="absolute -top-14 right-0 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center">
                    <X className="w-5 h-5" />
                </button>

                {/* Ticket top */}
                <div className="rounded-t-[2rem] bg-gradient-to-br from-neon-green to-emerald-500 px-7 pt-7 pb-6 text-black">
                    <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.3em] opacity-70"><CheckCircle className="w-4 h-4" /> Payment verified</div>
                    <h2 className="mt-2 text-3xl font-black italic uppercase leading-none tracking-tighter">Match secured!</h2>
                    <p className="mt-2 text-lg font-black uppercase truncate">{booking.turfName}</p>
                </div>

                {/* Perforation */}
                <div className="relative h-6 bg-slate-900">
                    <span className="absolute -left-3 top-0 w-6 h-6 rounded-full bg-black" />
                    <span className="absolute -right-3 top-0 w-6 h-6 rounded-full bg-black" />
                    <span className="absolute left-5 right-5 top-1/2 border-t-2 border-dashed border-white/15" />
                </div>

                {/* Ticket body */}
                <div className="rounded-b-[2rem] bg-slate-900 px-7 pb-7 pt-2 border-x border-b border-white/10">
                    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                        {rows.map(([k, v]) => (
                            <div key={k} className="min-w-0">
                                <dt className="text-[10px] font-black uppercase tracking-widest text-slate-500">{k}</dt>
                                <dd className="font-black text-white truncate">{v}</dd>
                            </div>
                        ))}
                    </dl>

                    {booking.id && (
                        <div className="mt-6 flex items-center gap-4 rounded-2xl bg-slate-950/70 border border-white/5 p-4">
                            <div className="rounded-xl bg-white p-2 shrink-0">
                                <QRCodeSVG value={`ARENA-${booking.id}`} size={84} level="H" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-[10px] font-black uppercase tracking-widest text-neon-green">Entry pass</p>
                                <p className="text-xs text-slate-400 leading-relaxed">Show this QR at the venue gate. It's also saved in My Bookings.</p>
                                {booking.price ? <p className="mt-1 text-sm font-black text-white">Paid ₹{booking.price}</p> : null}
                            </div>
                        </div>
                    )}

                    <button
                        onClick={onViewBookings}
                        className="mt-6 w-full py-4 bg-neon-green text-black font-black uppercase tracking-wider rounded-2xl shadow-[0_0_20px_rgba(57,255,20,0.3)] hover:bg-white transition-colors"
                    >
                        View my bookings
                    </button>
                    <button onClick={onClose} className="mt-3 w-full py-3 text-xs font-black uppercase tracking-widest text-slate-400 hover:text-white">
                        Book another slot
                    </button>
                </div>
            </motion.div>
        </div>
    );
}
