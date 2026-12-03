import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { MapPin, Clock, Hash, Timer, IndianRupee, ScanLine, RotateCw } from 'lucide-react';

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

// Bookings store dates like "28 Nov 2026" (and sometimes "24 Sept 2026")
export const parseDate = (raw) => {
    const m = String(raw || '').trim().match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
    if (!m) return null;
    const month = MONTHS.indexOf(m[2].slice(0, 3).toLowerCase());
    if (month < 0) return null;
    return new Date(Number(m[3]), month, Number(m[1]));
};

// Slots look like "11:00 PM (Court A (Volleyball) - ₹778/hr) - 1h"
export const parseSlot = (raw) => {
    const s = String(raw || '');
    const time = s.match(/^\s*(\d{1,2}:\d{2}\s*[AP]M)/i)?.[1]?.toUpperCase() || s.split('(')[0].trim() || '—';
    const court = s.match(/\((Court[^(]*?)\s*\(/i)?.[1]?.trim() || null;
    const duration = s.match(/-\s*(\d+(?:\.\d+)?\s*h(?:rs?)?)\s*$/i)?.[1]?.replace(/\s+/g, '') || null;
    return { time, court, duration };
};

// When the match starts, for sorting and the upcoming/past split
export const kickoff = (booking) => {
    const d = parseDate(booking.date);
    if (!d) return null;
    const t = parseSlot(booking.time).time.match(/(\d{1,2}):(\d{2})\s*([AP]M)/);
    if (t) d.setHours((Number(t[1]) % 12) + (t[3] === 'PM' ? 12 : 0), Number(t[2]));
    return d;
};

const Detail = ({ icon: Icon, label, value }) => (
    <div className="min-w-0">
        <p className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-[0.2em] text-slate-500 mb-1">
            <Icon className="w-3 h-3" /> {label}
        </p>
        <p className="text-sm font-black text-white truncate">{value}</p>
    </div>
);

// Perforation between the ticket body and its stub (vertical on wide screens, horizontal on phones)
const Perforation = () => (
    <div aria-hidden className="relative shrink-0 h-0 md:h-auto md:w-0">
        <div className="absolute inset-x-6 top-0 border-t-2 border-dashed border-white/10 md:inset-x-auto md:inset-y-6 md:left-0 md:border-t-0 md:border-l-2" />
        <span className="absolute -left-3 -top-3 w-6 h-6 rounded-full bg-slate-950 md:left-auto md:-top-3 md:-translate-x-1/2" />
        <span className="absolute -right-3 -top-3 w-6 h-6 rounded-full bg-slate-950 md:right-auto md:top-auto md:-bottom-3 md:-translate-x-1/2" />
    </div>
);

const Stub = ({ date, children }) => (
    <div className="md:w-44 shrink-0 p-6 flex md:flex-col items-center justify-between md:justify-center gap-4 text-center">
        {date ? (
            <div className="flex md:flex-col items-center gap-3 md:gap-0">
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-neon-green">{date.toLocaleDateString('en-IN', { weekday: 'short' })}</p>
                <p className="text-5xl font-black italic leading-none text-white tabular-nums">{date.getDate()}</p>
                <p className="text-xs font-black uppercase tracking-[0.25em] text-slate-400">{date.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}</p>
            </div>
        ) : <span />}
        {children}
    </div>
);

/**
 * A booking as a match ticket. Confirmed tickets flip over (click, Enter or Space)
 * to show the QR code the venue scans at check-in.
 */
export default function MatchTicket({ booking, meta, playable, past, venue, index = 0, fallbackImage, children }) {
    const reduceMotion = useReducedMotion();
    const [flipped, setFlipped] = useState(false);
    const date = parseDate(booking.date);
    const slot = parseSlot(booking.time);
    const image = venue?.image || fallbackImage;
    const passCode = String(booking.id || '').slice(-15).toUpperCase(); // the partner scanner's manual entry takes these 15 characters

    const flip = () => playable && setFlipped((f) => !f);
    const onKey = (e) => {
        if (playable && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            flip();
        }
    };

    const shell = 'relative flex flex-col md:flex-row rounded-[2rem] border bg-slate-900/80 backdrop-blur-xl overflow-hidden [backface-visibility:hidden] [-webkit-backface-visibility:hidden] [grid-area:1/1]';

    return (
        <motion.article
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '0px 0px -40px 0px' }}
            transition={{ delay: Math.min(index, 3) * 0.06, duration: 0.45, ease: 'easeOut' }}
            className={past ? 'opacity-80 hover:opacity-100 transition-opacity' : ''}
        >
            <div style={{ perspective: 1600 }}>
                <div
                    role={playable ? 'button' : undefined}
                    tabIndex={playable ? 0 : undefined}
                    aria-pressed={playable ? flipped : undefined}
                    aria-label={playable ? `${booking.venue} ticket, ${booking.date} at ${slot.time}. ${flipped ? 'Showing entry QR code. Activate to flip back.' : 'Activate to show the entry QR code.'}` : undefined}
                    onClick={flip}
                    onKeyDown={onKey}
                    className={`grid rounded-[2rem] ${playable ? 'cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-green focus-visible:ring-offset-4 focus-visible:ring-offset-slate-950' : ''}`}
                    style={{
                        transformStyle: 'preserve-3d',
                        transform: flipped ? 'rotateX(180deg)' : 'rotateX(0deg)',
                        transition: reduceMotion ? 'none' : 'transform 0.75s cubic-bezier(0.22, 1, 0.36, 1)'
                    }}
                >
                    {/* FRONT */}
                    <div className={`${shell} group ${playable && !past ? 'border-neon-green/20 hover:border-neon-green/40' : 'border-white/5 hover:border-white/15'} transition-colors`}>
                        <div className="relative md:w-48 h-36 md:h-auto shrink-0 overflow-hidden bg-slate-950">
                            <img src={image} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover opacity-70 group-hover:scale-105 transition-transform duration-700" />
                            <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-r from-slate-900 via-slate-900/30 to-transparent" />
                            <span className={`absolute top-4 left-4 px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest border backdrop-blur-md ${meta.color}`}>
                                {meta.label}
                            </span>
                        </div>

                        <div className="flex-1 min-w-0 p-6">
                            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-neon-blue mb-1">{booking.sport} match</p>
                            <h3 className="text-2xl font-black italic uppercase tracking-tighter text-white truncate">{booking.venue}</h3>
                            <p className="flex items-center gap-1 text-xs font-bold text-slate-500 mt-1 truncate">
                                <MapPin className="w-3 h-3 shrink-0" /> <span className="truncate">{venue?.location || 'Venue details on the booking page'}</span>
                            </p>
                            <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
                                <Detail icon={Clock} label="Kick-off" value={slot.time} />
                                <Detail icon={Hash} label="Court" value={slot.court || '—'} />
                                <Detail icon={Timer} label="Length" value={slot.duration || '—'} />
                                <Detail icon={IndianRupee} label={meta.paid ? 'Paid' : 'Fee'} value={<span className={meta.paid ? 'text-neon-green' : 'text-slate-500 line-through'}>₹{booking.price}</span>} />
                            </div>
                        </div>

                        <Perforation />

                        <Stub date={date}>
                            {playable && (
                                <span className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-[0.2em] text-slate-500 group-hover:text-neon-green transition-colors">
                                    <ScanLine className="w-3.5 h-3.5" /> Tap for QR
                                </span>
                            )}
                        </Stub>
                    </div>

                    {/* BACK: entry pass */}
                    {playable && (
                        <div className={`${shell} border-neon-green/30`} style={{ transform: 'rotateX(180deg)' }} aria-hidden={!flipped}>
                            <div className="md:w-48 shrink-0 p-5 flex items-center justify-center bg-gradient-to-br from-neon-green/10 to-transparent">
                                <div className="p-3 bg-white rounded-2xl shadow-[0_0_40px_rgba(57,255,20,0.25)]">
                                    <QRCodeSVG value={`ARENA-${booking.id}`} size={116} level="H" />
                                </div>
                            </div>
                            <div className="flex-1 min-w-0 p-6 flex flex-col justify-center">
                                <p className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.3em] text-neon-green mb-2">
                                    <span className="w-2 h-2 rounded-full bg-neon-green animate-pulse" /> Entry pass
                                </p>
                                <h3 className="text-xl font-black italic uppercase tracking-tighter text-white truncate">{booking.venue}</h3>
                                <p className="text-xs font-bold text-slate-400 mt-1">
                                    {booking.sport} · {slot.time}{slot.court ? ` · ${slot.court}` : ''}
                                </p>
                                <p className="text-xs text-slate-500 mt-4 leading-relaxed">
                                    Show this code at the venue gate to check in. Staff can also type in the pass code below.
                                </p>
                                <p className="mt-3 font-mono text-sm font-black tracking-[0.2em] text-white break-all">{passCode}</p>
                            </div>
                            <Perforation />
                            <Stub date={date}>
                                <span className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-[0.2em] text-slate-500">
                                    <RotateCw className="w-3.5 h-3.5" /> Flip back
                                </span>
                            </Stub>
                        </div>
                    )}
                </div>
            </div>
            {children}
        </motion.article>
    );
}
