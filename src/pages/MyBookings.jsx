import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Calendar, IndianRupee,
    Zap, Download, X, 
    ShieldCheck, Target,
    CreditCard, Trophy, BookOpen, Activity, Flame, CalendarX2
} from 'lucide-react';

import Header from '../components/common/Header';
import Footer from '../components/common/Footer';
import { useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import apiClient from '../utils/apiClient';
import Toast from '../components/ui/Toast';
import MatchTicket, { kickoff } from '../features/bookings/MatchTicket';
import CancelBookingDialog from '../features/bookings/CancelBookingDialog';

const dummyImage = 'https://images.unsplash.com/photo-1552667466-07770ae110d0?auto=format&fit=crop&q=80&w=800';

// Map raw booking/registration statuses (some legacy rows are lowercase) to what the athlete should see.
const STATUS_META = {
    confirmed: { label: 'Confirmed', paid: true, color: 'bg-neon-green/20 text-neon-green border-neon-green/30' },
    completed: { label: 'Completed', paid: true, color: 'bg-neon-green/20 text-neon-green border-neon-green/30' },
    pending: { label: 'Awaiting payment', paid: false, color: 'bg-yellow-500/20 text-yellow-500 border-yellow-500/30' },
    expired: { label: 'Payment not completed', paid: false, color: 'bg-slate-500/20 text-slate-400 border-slate-500/30' },
    cancelled: { label: 'Cancelled', paid: false, color: 'bg-red-500/20 text-red-500 border-red-500/30' },
    rejected: { label: 'Rejected', paid: false, color: 'bg-red-500/20 text-red-500 border-red-500/30' },
    'refund pending': { label: 'Refund pending', paid: true, color: 'bg-orange-500/20 text-orange-400 border-orange-500/30' },
    refunded: { label: 'Refunded', paid: false, color: 'bg-slate-500/20 text-slate-400 border-slate-500/30' }
};
const getStatusMeta = (status) =>
    STATUS_META[String(status || '').toLowerCase()] || { label: status || 'Unknown', paid: false, color: 'bg-slate-500/20 text-slate-400 border-slate-500/30' };
const isPlayable = (status) => ['confirmed', 'completed'].includes(String(status || '').toLowerCase());
const rupees = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

// API booking -> what a ticket needs
const toTicket = (b) => ({
    id: b._id,
    venue: b.turfName,
    location: 'Arena Certified',
    date: b.date,
    time: b.timeSlot,
    price: b.price,
    status: b.status,
    sport: b.sport,
    online: Boolean(b.orderId),
    paid: Boolean(b.paymentId),
    checkedIn: Boolean(b.isCheckedIn),
    cancelledBy: b.cancelledBy,
    cancelReason: b.cancelReason,
    refundAmount: b.refundAmount
});

// Players can cancel upcoming bookings they haven't used yet (the server has the final say)
const canOfferCancel = (booking, past) => {
    if (past || booking.checkedIn) return false;
    const s = String(booking.status || '').toLowerCase();
    return s === 'confirmed' || (s === 'pending' && booking.online && !booking.paid);
};

// One line under a ticket that can't be played, saying what happened and what's next
const closedNote = (booking) => {
    const s = String(booking.status || '').toLowerCase();
    const refund = Number(booking.refundAmount) || 0;
    if (s === 'pending') return 'Payment not finished. Book this slot again from the venue page to pay. Unpaid holds are released after 15 minutes.';
    const byVenue = booking.cancelledBy === 'partner' || booking.cancelledBy === 'admin';
    const why = booking.cancelReason ? ` Reason: ${booking.cancelReason}` : '';
    if (byVenue && (s === 'cancelled' || s === 'rejected' || s === 'refund pending')) {
        const lead = `${booking.venue || 'The venue'} cancelled this booking.${why}`;
        if (s === 'refund pending') return `${lead} Your full refund of ${rupees(refund)} is being processed by our team and should reach you within 2 working days.`;
        if (refund > 0) return `${lead} Your full ${rupees(refund)} is on its way back to you and usually arrives in 5–7 working days.`;
        return `${lead} You were not charged online.`;
    }
    if (s === 'refund pending') {
        return refund > 0
            ? `You cancelled this booking. Your refund of ${rupees(refund)} is being processed by our team and should reach you within 2 working days.`
            : 'Your payment went through but the slot was taken. Our team is refunding you in full.';
    }
    if (s === 'cancelled' && booking.cancelledBy === 'user') {
        if (refund > 0) return `You cancelled this booking. ${rupees(refund)} is on its way back to you and usually arrives in 5–7 working days.`;
        return booking.paid ? 'You cancelled this booking. No refund was due.' : 'You cancelled this booking. You were not charged.';
    }
    if (s === 'refunded') return 'This booking was refunded.';
    return 'This slot was not secured. You can book it again from the venue page.';
};

const ReceiptModal = ({ booking, onClose }) => {
    const ticketRef = useRef(null);
    const [isDownloading, setIsDownloading] = useState(false);

    const handleDownloadPDF = async () => {
        if (!ticketRef.current) return;
        setIsDownloading(true);

        try {
            // Wait a small bit for any animations to finish
            await new Promise(resolve => setTimeout(resolve, 500));

            const canvas = await html2canvas(ticketRef.current, {
                scale: 3, // High quality
                useCORS: true,
                backgroundColor: '#0f172a', // Matches slate-900 background for a clean cutout
                logging: false,
            });

            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF({
                orientation: 'landscape',
                unit: 'px',
                format: [canvas.width / 3, canvas.height / 3] // Scale back down to original size in PDF
            });

            pdf.addImage(imgData, 'PNG', 0, 0, canvas.width / 3, canvas.height / 3);
            pdf.save(`Match-Ticket-${booking.id.substring(0, 8)}.pdf`);
        } catch (error) {
            console.error("PDF Export Failure:", error);
        } finally {
            setIsDownloading(false);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/95 backdrop-blur-2xl"
            onClick={onClose}
        >
            <motion.div
                initial={{ scale: 0.9, opacity: 0, x: 20 }}
                animate={{ scale: 1, opacity: 1, x: 0 }}
                exit={{ scale: 0.9, opacity: 0, x: 20 }}
                transition={{ type: "spring", damping: 30, stiffness: 400 }}
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-[580px] my-auto"
            >
                {/* Horizontal Tactical Pass Wrapper */}
                <div 
                    ref={ticketRef}
                    className="bg-slate-900 border border-white/10 rounded-[2.5rem] overflow-hidden shadow-2xl relative flex flex-col md:flex-row"
                >
                    
                    {/* Left Panel: Match Intelligence */}
                    <div className="flex-1 p-8 border-r border-white/5 bg-gradient-to-br from-slate-900 to-slate-950">
                        <div className="mb-8">
                            <h2 className="text-2xl font-black text-white uppercase tracking-tighter mb-1">
                                {booking.venue}
                            </h2>
                            <div className="flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-neon-green animate-pulse" />
                                <span className="text-[10px] font-black text-neon-green uppercase tracking-[0.4em]">Official Entry Pass</span>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-y-6 gap-x-8 mb-8">
                            <div>
                                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Athlete</p>
                                <p className="text-sm font-bold text-white uppercase italic">{JSON.parse(localStorage.getItem('user'))?.first_name || 'Champion'}</p>
                            </div>
                            <div>
                                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Match</p>
                                <p className="text-sm font-bold text-white uppercase italic">{booking.sport}</p>
                            </div>
                            <div>
                                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Date</p>
                                <p className="text-sm font-bold text-white italic">{booking.date}</p>
                            </div>
                            <div>
                                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Fee Paid</p>
                                <p className="text-xl font-black text-white flex items-center gap-1 italic">
                                    <IndianRupee size={16} className="text-neon-green"/> {booking.price}
                                </p>
                            </div>
                        </div>

                        {/* Integrated Time Socket */}
                        <div className="p-4 bg-white/5 rounded-2xl border border-white/5 flex items-center justify-between">
                            <div>
                                <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-0.5">Time Socket</p>
                                <p className="text-xs font-black text-neon-green italic leading-tight">{booking.time}</p>
                            </div>
                            <ShieldCheck size={20} className="text-neon-green opacity-50" />
                        </div>
                    </div>

                        <div className="w-full md:w-[220px] bg-slate-950/50 p-8 flex flex-col items-center justify-center border-t md:border-t-0 border-white/10">
                        <div className="p-4 bg-white rounded-3xl shadow-[0_0_50px_rgba(57,255,20,0.15)] mb-4">
                            <QRCodeSVG 
                                value={`ARENA-${booking.id}`}
                                size={140}
                                level="H"
                            />
                        </div>
                        <div className="text-center">
                            <p className="text-[9px] font-black text-slate-500 tracking-[0.3em] uppercase mb-1">Clearance Scan</p>
                            <p className="text-[7px] font-mono text-slate-700 break-all w-[160px] leading-tight">ID: {String(booking.id || '').toUpperCase()}</p>
                        </div>
                    </div>
                </div>

                {/* Tactical Action Bar */}
                <div className="mt-6 flex gap-3">
                    <button 
                        onClick={handleDownloadPDF}
                        disabled={isDownloading}
                        className="flex-1 py-4 bg-white text-black rounded-2xl font-black uppercase text-[10px] tracking-[0.3em] hover:bg-neon-green transition-all shadow-xl flex items-center justify-center gap-2"
                    >
                        {isDownloading ? (
                            <>
                                <div className="w-3 h-3 border-2 border-black/20 border-t-black rounded-full animate-spin"></div>
                                Exporting...
                            </>
                        ) : (
                            <>
                                <Download size={14} /> Download Match Ticket
                            </>
                        )}
                    </button>
                    <button onClick={onClose} className="px-6 bg-white/5 border border-white/10 rounded-2xl text-white hover:bg-white/10 transition-all flex items-center justify-center">
                        <X size={20} />
                    </button>
                </div>
            </motion.div>
        </motion.div>
    );
};

const CancelButton = ({ onClick, label = 'Cancel booking' }) => (
    <button
        type="button"
        onClick={onClick}
        className="px-4 py-2 rounded-xl bg-transparent hover:bg-red-500/15 text-slate-400 hover:text-red-300 font-black text-[10px] uppercase tracking-widest transition-all border border-white/10 hover:border-red-500/40 flex items-center gap-1.5"
    >
        <CalendarX2 size={13} /> {label}
    </button>
);

const BookingTicket = ({ booking, venue, past, index, onViewReceipt, onCancel }) => {
    const navigate = useNavigate();
    const meta = getStatusMeta(booking.status);
    const playable = isPlayable(booking.status);
    const id = booking._id || booking.id;
    const cancellable = canOfferCancel(booking, past);

    return (
        <MatchTicket booking={booking} meta={meta} playable={playable} past={past} venue={venue} index={index} fallbackImage={dummyImage}>
            {!playable ? (
                <div className="mt-3 px-2 flex flex-wrap items-center justify-end gap-3">
                    <p className="text-[11px] font-bold text-slate-500 text-right flex-1 min-w-[12rem]">{closedNote(booking)}</p>
                    {cancellable && <CancelButton onClick={onCancel} label="Release slot" />}
                </div>
            ) : (
                <div className="mt-3 flex flex-wrap justify-end gap-2">
                    <button
                        onClick={() => navigate(`/tactics/${id}`)}
                        className="px-4 py-2 rounded-xl bg-neon-green/10 hover:bg-neon-green text-neon-green hover:text-black font-black text-[10px] uppercase tracking-widest transition-all border border-neon-green/30 flex items-center gap-1.5"
                    >
                        <BookOpen size={13} /> Tactical Playbook
                    </button>
                    <button
                        onClick={() => navigate(`/scorecards/${id}`)}
                        className="px-4 py-2 rounded-xl bg-neon-blue/10 hover:bg-neon-blue text-neon-blue hover:text-black font-black text-[10px] uppercase tracking-widest transition-all border border-neon-blue/30 flex items-center gap-1.5"
                    >
                        <Activity size={13} /> Score Ledger
                    </button>
                    <button
                        onClick={() => navigate(`/draft/${id}`)}
                        className="px-4 py-2 rounded-xl bg-neon-yellow/10 hover:bg-neon-yellow text-neon-yellow hover:text-black font-black text-[10px] uppercase tracking-widest transition-all border border-neon-yellow/30 flex items-center gap-1.5"
                    >
                        <Flame size={13} /> Draft Room
                    </button>
                    <button
                        onClick={onViewReceipt}
                        className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white text-white hover:text-black font-black text-[10px] uppercase tracking-widest transition-all border border-white/10 flex items-center gap-1.5"
                    >
                        <Download size={13} /> Download PDF
                    </button>
                    {cancellable && <CancelButton onClick={onCancel} />}
                </div>
            )}
        </MatchTicket>
    );
};

const TicketGroup = ({ title, hint, items, past, venues, onViewReceipt, onCancel }) => (
    <section className="space-y-6">
        <div className="flex items-baseline justify-between gap-4 pt-2">
            <h2 className="text-sm font-black uppercase tracking-[0.3em] text-white whitespace-nowrap">
                {title} <span className="text-slate-600">· {items.length}</span>
            </h2>
            {hint && <p className="hidden sm:block text-[10px] font-bold uppercase tracking-widest text-slate-600">{hint}</p>}
        </div>
        {items.map((booking, i) => (
            <BookingTicket
                key={booking.id}
                booking={booking}
                venue={venues[String(booking.venue || '').trim().toLowerCase()]}
                past={past}
                index={i}
                onViewReceipt={() => onViewReceipt(booking)}
                onCancel={() => onCancel(booking)}
            />
        ))}
    </section>
);

const TournamentCard = ({ registration }) => {
    return (
        <motion.div
            layout
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-slate-900 border border-white/5 rounded-[2.5rem] p-8 relative overflow-hidden group hover:border-neon-blue/30 transition-all"
        >
            <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity">
                <Trophy size={80} className="text-neon-blue" />
            </div>
            
            <div className="relative z-10">
                <div className="flex justify-between items-start mb-8">
                    <div>
                        <span className="px-3 py-1 bg-neon-blue/10 text-neon-blue border border-neon-blue/20 rounded-full text-[10px] font-black uppercase tracking-widest mb-3 inline-block">
                            Tournament Squad
                        </span>
                        <h3 className="text-3xl font-black text-white italic uppercase tracking-tighter">
                            {registration.tournamentId?.name || 'Championship'}
                        </h3>
                    </div>
                    <div className="text-right">
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-1">Status</p>
                        {(() => {
                            const m = getStatusMeta(registration.status);
                            const label = String(registration.status).toLowerCase() === 'confirmed' ? 'Enrolled' : m.label;
                            return <p className={`text-sm font-black uppercase italic ${m.paid && label === 'Enrolled' ? 'text-neon-green' : 'text-yellow-500'}`}>{label}</p>;
                        })()}
                    </div>
                </div>

                <div className="grid md:grid-cols-3 gap-8 p-6 bg-slate-950/50 rounded-3xl border border-white/5">
                    <div>
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5 flex items-center gap-2">
                            <ShieldCheck size={12} className="text-neon-blue"/> Team Name
                        </p>
                        <p className="text-lg font-black text-white uppercase italic">{registration.teamName}</p>
                    </div>
                    <div>
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5 flex items-center gap-2">
                            <Zap size={12} className="text-neon-blue"/> Squad Size
                        </p>
                        <p className="text-lg font-black text-white uppercase italic">{registration.players?.length || 0} Athletes</p>
                    </div>
                    <div>
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5 flex items-center gap-2">
                            <Target size={12} className="text-neon-blue"/> Captain
                        </p>
                        <p className="text-lg font-black text-white uppercase italic truncate">{registration.captainName}</p>
                    </div>
                </div>

                <div className="mt-8 flex items-center justify-between text-slate-500 font-bold text-[10px] uppercase tracking-widest border-t border-white/5 pt-6">
                    <div className="flex items-center gap-2">
                        <Calendar size={14} className="text-slate-600"/>
                        Event Date: <span className="text-slate-300">{registration.tournamentId?.date || 'TBA'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <CreditCard size={14} className="text-slate-600"/>
                        Type: <span className="text-slate-300">{registration.tournamentId?.type || 'Standard'} Elite</span>
                    </div>
                </div>
            </div>
        </motion.div>
    );
};



export default function MyBookings() {
    const navigate = useNavigate();
    const [selectedBooking, setSelectedBooking] = useState(null);
    const [bookingsData, setBookingsData] = useState([]);
    const [tournamentsData, setTournamentsData] = useState([]);
    const [venueInfo, setVenueInfo] = useState({}); // lower-cased venue name -> { image, location }
    const [activeTab, setActiveTab] = useState('Matches'); // 'Matches' or 'Squads'
    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState({ message: null, type: 'info' });
    const [cancelTarget, setCancelTarget] = useState(null);

    const handleCancelled = (message, updated) => {
        setCancelTarget(null);
        if (updated?._id) setBookingsData((list) => list.map((b) => (b.id === updated._id ? toTicket(updated) : b)));
        setToast({ message, type: 'success', duration: 7000 });
    };

    const fetchData = async () => {
        setLoading(true);
        // Bookings only keep the venue's name, so look up photos and addresses separately (best effort)
        apiClient.get('/venues').then((res) => {
            const info = {};
            (res.data?.data || []).forEach((v) => {
                info[String(v.name || '').trim().toLowerCase()] = { image: v.images?.[0] || v.image, location: v.location };
            });
            setVenueInfo(info);
        }).catch(() => {});
        try {
            const [bookingRes, tourRes] = await Promise.all([
                apiClient.get('/bookings'),
                apiClient.get('/tournaments/my-registrations')
            ]);
            
            if (bookingRes.data?.success) {
                setBookingsData(bookingRes.data.data.map(toTicket));
            }

            if (tourRes.data?.success) {
                setTournamentsData(tourRes.data.data);
            }
        } catch (err) {
            console.error("Historical Data Sync Failure:", err);
            setToast({ message: "Failed to sync match history.", type: 'error' });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    // Future, still-valid bookings come first (soonest on top); everything else is history (latest on top)
    const { upcoming, history } = useMemo(() => {
        const now = Date.now();
        const closed = ['cancelled', 'expired', 'rejected', 'refunded', 'refund pending'];
        const timed = bookingsData.map((b) => ({ b, at: kickoff(b)?.getTime() ?? null }));
        const isUpcoming = (x) => x.at !== null && x.at >= now - 60 * 60 * 1000 && !closed.includes(String(x.b.status).toLowerCase());
        return {
            upcoming: timed.filter(isUpcoming).sort((x, y) => x.at - y.at).map((x) => x.b),
            history: timed.filter((x) => !isUpcoming(x)).sort((x, y) => (y.at ?? 0) - (x.at ?? 0)).map((x) => x.b)
        };
    }, [bookingsData]);

    return (
        <div className="min-h-screen bg-slate-950 text-white font-sans selection:bg-neon-green selection:text-black">
            <Header />

            <AnimatePresence>
                {selectedBooking && (
                    <ReceiptModal
                        booking={selectedBooking}
                        onClose={() => setSelectedBooking(null)}
                    />
                )}
            </AnimatePresence>
            <AnimatePresence>
                {cancelTarget && (
                    <CancelBookingDialog
                        booking={cancelTarget}
                        onClose={() => setCancelTarget(null)}
                        onCancelled={handleCancelled}
                    />
                )}
            </AnimatePresence>

            <div className="fixed inset-0 pointer-events-none">
                <div className="absolute top-0 left-1/4 w-[600px] h-[800px] bg-neon-green/5 rounded-full blur-[150px]" />
                <div className="absolute bottom-0 right-1/4 w-[600px] h-[600px] bg-neon-blue/5 rounded-full blur-[150px]" />
            </div>

            <main className="relative z-10 pt-32 pb-20 px-6">
                <div className="max-w-5xl mx-auto">

                    {/* Unified Header */}
                    <div className="mb-12">
                        <motion.span 
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="text-neon-green font-black uppercase tracking-[0.3em] text-[10px] mb-2 block"
                        >
                            Arena Pro Athlete Stats
                        </motion.span>
                        <motion.h1
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="text-5xl md:text-6xl font-black italic uppercase tracking-tighter mb-8"
                        >
                            MATCH <span className="text-transparent bg-clip-text bg-gradient-to-r from-neon-green to-blue-500">HISTORY</span>
                        </motion.h1>
                        
                        {/* Tactical Tab Navigation */}
                        <div className="flex gap-4 p-1.5 bg-slate-900/50 backdrop-blur-md border border-white/5 rounded-2xl w-fit">
                            {['Matches', 'Squads'].map(tab => (
                                <button
                                    key={tab}
                                    onClick={() => setActiveTab(tab)}
                                    className={`px-8 py-3 rounded-xl font-black uppercase text-[10px] tracking-widest transition-all ${
                                        activeTab === tab 
                                        ? 'bg-white text-black shadow-lg shadow-white/10' 
                                        : 'text-slate-500 hover:text-white'
                                    }`}
                                >
                                    {tab === 'Matches' ? 'Arena Bookings' : 'Tournament Squads'}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Content Area */}
                    <div className="space-y-6">
                        {loading ? (
                            <div className="text-center py-20 flex flex-col items-center gap-4">
                                <div className="w-10 h-10 border-2 border-white/10 border-t-neon-green rounded-full animate-spin"></div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Syncing Intelligence Ledger</p>
                            </div>
                        ) : (
                            <AnimatePresence mode="wait">
                                {activeTab === 'Matches' ? (
                                    <motion.div 
                                        key="matches"
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: 20 }}
                                        className="space-y-6"
                                    >
                                        {bookingsData.length > 0 ? (
                                            <>
                                                {upcoming.length > 0 ? (
                                                    <TicketGroup title="Upcoming" hint="Tap a ticket for its entry QR" items={upcoming} venues={venueInfo} onViewReceipt={setSelectedBooking} onCancel={setCancelTarget} />
                                                ) : (
                                                    <div className="flex flex-wrap items-center justify-between gap-4 rounded-[2rem] border border-dashed border-white/10 bg-slate-900/30 px-8 py-6">
                                                        <div>
                                                            <p className="text-sm font-black uppercase tracking-widest text-white">No upcoming matches</p>
                                                            <p className="text-xs font-bold text-slate-500 mt-1">Your next game is one booking away.</p>
                                                        </div>
                                                        <button onClick={() => navigate('/venues')} className="px-6 py-3 bg-white text-black font-black uppercase tracking-widest text-[10px] rounded-2xl hover:bg-neon-green transition-all">
                                                            Find a ground
                                                        </button>
                                                    </div>
                                                )}
                                                {history.length > 0 && (
                                                    <TicketGroup title="History" items={history} past venues={venueInfo} onViewReceipt={setSelectedBooking} onCancel={setCancelTarget} />
                                                )}
                                            </>
                                        ) : (
                                            <EmptyState 
                                                title="No Active Matches" 
                                                desc="Your pitch history is currently clear." 
                                                btnText="Find Your Next Ground"
                                                link="/venues"
                                            />
                                        )}
                                    </motion.div>
                                ) : (
                                    <motion.div 
                                        key="squads"
                                        initial={{ opacity: 0, x: 20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -20 }}
                                        className="space-y-6"
                                    >
                                        {tournamentsData.length > 0 ? (
                                            tournamentsData.map((reg) => (
                                                <TournamentCard key={reg._id} registration={reg} />
                                            ))
                                        ) : (
                                            <EmptyState 
                                                title="No Squad Registrations" 
                                                desc="You haven't enlisted in any championships yet." 
                                                btnText="View Tournaments"
                                                link="/tournaments"
                                            />
                                        )}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        )}
                    </div>

                </div>
            </main>

            <Footer />
            <Toast 
                message={toast.message} 
                type={toast.type} 
                duration={toast.duration || 3000}
                onClose={() => setToast({...toast, message: null})} 
            />
        </div>
    );
}

const EmptyState = ({ title, desc, btnText, link }) => {
    const navigate = useNavigate();
    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-32 bg-slate-900/20 backdrop-blur-sm rounded-[3rem] border border-white/5 border-dashed"
        >
            <h3 className="text-2xl font-black text-white italic uppercase mb-2">{title}</h3>
            <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mb-8">{desc}</p>
            <button
                onClick={() => navigate(link)}
                className="px-8 py-4 bg-white text-black font-black uppercase tracking-widest text-[10px] rounded-2xl hover:bg-neon-green transition-all shadow-xl"
            >
                {btnText}
            </button>
        </motion.div>
    );
}
