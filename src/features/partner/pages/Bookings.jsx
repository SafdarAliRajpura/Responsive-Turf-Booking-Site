import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Download, RefreshCw, CalendarClock, IndianRupee } from 'lucide-react';
import apiClient from '../../../utils/apiClient';
import Toast from '../../../components/ui/Toast';
import BookingPanel, { StatusBadge, priceNum, splitSlot } from '../components/BookingPanel';

const PAGE = 60;
const WHEN = [
    { id: 'upcoming', label: 'Upcoming' },
    { id: 'today', label: 'Today' },
    { id: 'past', label: 'Past' },
    { id: 'all', label: 'All dates' },
    { id: 'date', label: 'Pick a date' }
];
const STATUS = [
    { id: 'all', label: 'All' },
    { id: 'booked', label: 'Booked' },
    { id: 'played', label: 'Played' },
    { id: 'noshow', label: 'No-shows' },
    { id: 'cancelled', label: 'Cancelled' }
];
const CANCELLED = ['Cancelled', 'Rejected', 'Refund Pending', 'Refunded'];

const localIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// "2026-12-04" -> "04 Dec 2026" (how bookings store their date)
const isoToLabel = (iso) => {
    const [y, m, d] = String(iso).split('-').map(Number);
    return y && m && d ? `${String(d).padStart(2, '0')} ${MONTHS[m - 1]} ${y}` : '';
};
const dayHeading = (start, label) => {
    if (!start) return label || 'Date unknown';
    const d = new Date(start);
    const today = localIso(new Date());
    const tomorrow = localIso(new Date(Date.now() + 864e5));
    const yesterday = localIso(new Date(Date.now() - 864e5));
    const pretty = d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: d.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined });
    const iso = localIso(d);
    return iso === today ? `Today · ${pretty}` : iso === tomorrow ? `Tomorrow · ${pretty}` : iso === yesterday ? `Yesterday · ${pretty}` : pretty;
};
const rupees = (n) => `₹${Math.round(Number(n) || 0).toLocaleString('en-IN')}`;

const statusGroup = (b) => {
    if (b.noShow) return 'noshow';
    if (CANCELLED.includes(b.status)) return 'cancelled';
    if (b.status === 'Completed') return 'played';
    if (b.status === 'Confirmed') return 'booked';
    return 'other';
};

const csvCell = (v) => {
    const s = v === undefined || v === null ? '' : String(v);
    // Keep spreadsheet apps from treating text as a formula
    const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
    return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export default function Bookings() {
    const [all, setAll] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(null);
    const [toast, setToast] = useState({ message: null, type: 'info' });
    const [selected, setSelected] = useState(null);

    const [query, setQuery] = useState('');
    const [venue, setVenue] = useState('all');
    const [when, setWhen] = useState('upcoming');
    const [pickedDate, setPickedDate] = useState(localIso(new Date()));
    const [status, setStatus] = useState('all');
    const [source, setSource] = useState('all');
    const [limit, setLimit] = useState(PAGE);

    const say = useCallback((message, type = 'success') => setToast({ message, type }), []);
    const closeToast = useCallback(() => setToast((t) => ({ ...t, message: null })), []);

    const fetchBookings = useCallback(async () => {
        setLoading(true);
        try {
            const res = await apiClient.get('/bookings');
            const list = (res.data.data || [])
                .filter((b) => String(b.status).toLowerCase() !== 'expired')
                .map((b) => {
                    const slot = splitSlot(b.timeSlot);
                    return { ...b, time: b.time || slot.time, courtName: b.courtName || slot.court, at: b.slotStart ? new Date(b.slotStart).getTime() : null };
                });
            setAll(list);
            setLoadError(null);
        } catch (err) {
            setLoadError(err.response?.data?.message || 'Could not load bookings.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchBookings(); }, [fetchBookings]);
    useEffect(() => { setLimit(PAGE); }, [query, venue, when, pickedDate, status, source]);

    const venues = useMemo(() => [...new Set(all.map((b) => b.turfName).filter(Boolean))].sort(), [all]);

    const filtered = useMemo(() => {
        const now = Date.now();
        const todayLabel = isoToLabel(localIso(new Date()));
        const pickedLabel = isoToLabel(pickedDate);
        const q = query.trim().toLowerCase();
        const list = all.filter((b) => {
            if (venue !== 'all' && b.turfName !== venue) return false;
            if (source === 'online' && !b.orderId) return false;
            if (source === 'venue' && b.orderId) return false;
            if (status !== 'all' && statusGroup(b) !== status) return false;
            // A slot counts as upcoming until it has finished
            const ends = b.at !== null ? b.at + 60 * 60 * 1000 : null;
            if (when === 'upcoming' && !(ends !== null && ends > now)) return false;
            if (when === 'past' && !(ends !== null && ends <= now)) return false;
            if (when === 'today' && b.date !== todayLabel) return false;
            if (when === 'date' && b.date !== pickedLabel) return false;
            if (q) {
                const hay = [b.user, b.phone, b.turfName, b.courtName, String(b._id).slice(-15), b.note].join(' ').toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
        const asc = when === 'upcoming' || when === 'today' || when === 'date';
        return list.sort((a, b) => {
            const x = a.at ?? 0;
            const y = b.at ?? 0;
            return asc ? x - y : y - x;
        });
    }, [all, query, venue, when, pickedDate, status, source]);

    const totals = useMemo(() => {
        const active = filtered.filter((b) => ['Confirmed', 'Completed'].includes(b.status));
        return { count: filtered.length, share: filtered.reduce((s, b) => s + (Number(b.venueShare) || 0), 0), active: active.length };
    }, [filtered]);

    const groups = useMemo(() => {
        const out = [];
        filtered.slice(0, limit).forEach((b) => {
            const key = b.date || 'unknown';
            let g = out[out.length - 1];
            if (!g || g.key !== key) { g = { key, heading: dayHeading(b.slotStart, b.date), items: [] }; out.push(g); }
            g.items.push(b);
        });
        return out;
    }, [filtered, limit]);

    const exportCsv = () => {
        if (filtered.length === 0) return say('Nothing to export with these filters.', 'info');
        const header = ['Date', 'Time', 'Venue', 'Court', 'Player', 'Phone', 'Status', 'Paid', 'Amount', 'Your share', 'Checked in', 'Cancelled by', 'Reason', 'Refund', 'Pass code', 'Note'];
        const rows = filtered.map((b) => [
            b.date, b.time, b.turfName, b.courtName, b.user, b.phone,
            b.noShow ? 'No-show' : b.status === 'Completed' ? 'Played' : b.status === 'Confirmed' ? 'Booked' : b.status,
            b.orderId ? (b.paymentId ? 'Online' : 'Not paid') : 'At venue',
            priceNum(b), b.venueShare ?? 0,
            b.isCheckedIn ? 'Yes' : 'No',
            b.cancelledBy === 'user' ? 'Player' : b.cancelledBy ? 'Venue' : '',
            b.cancelReason, b.refundAmount || '',
            String(b._id).slice(-15).toUpperCase(), b.note
        ]);
        const csv = '﻿' + [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');
        const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = `turfx-bookings-${localIso(new Date())}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        say(`Exported ${filtered.length} booking${filtered.length === 1 ? '' : 's'}.`);
    };

    const onChange = (fields, message) => {
        const id = selected?._id;
        setAll((list) => list.map((b) => (b._id === id ? { ...b, ...fields } : b)));
        setSelected((b) => (b ? { ...b, ...fields } : b));
        say(message || 'Booking updated.');
    };

    const chip = (active) => `px-4 py-2 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${active
        ? 'bg-neon-purple text-white shadow-lg shadow-neon-purple/20'
        : 'text-slate-400 hover:text-white hover:bg-white/5'}`;

    return (
        <div className="space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                <div>
                    <h1 className="text-4xl font-black text-white italic tracking-tighter uppercase">Bookings</h1>
                    <p className="text-slate-400 font-medium text-sm mt-1">Every booking at your venues, by the day it's played.</p>
                </div>
                <div className="flex flex-wrap gap-3">
                    <Link to="/partner/schedule" className="px-5 py-3 rounded-2xl bg-white/5 border border-white/10 text-xs font-black uppercase tracking-widest text-slate-300 hover:text-white flex items-center gap-2">
                        <CalendarClock className="w-4 h-4" /> Day schedule
                    </Link>
                    <button onClick={exportCsv} className="px-5 py-3 rounded-2xl bg-neon-purple text-white text-xs font-black uppercase tracking-widest flex items-center gap-2 hover:bg-fuchsia-600 transition-colors">
                        <Download className="w-4 h-4" /> Export CSV
                    </button>
                    <button onClick={fetchBookings} aria-label="Refresh" className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 hover:text-white">
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    </button>
                </div>
            </div>

            <div className="bg-slate-900/40 border border-white/5 rounded-[2rem] p-4 space-y-4">
                <div className="flex flex-col md:flex-row gap-3">
                    <div className="relative flex-1">
                        <Search className="w-4 h-4 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2" />
                        <input
                            type="search"
                            aria-label="Search bookings"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search player, phone or pass code"
                            className="w-full bg-slate-950 border border-white/10 rounded-2xl pl-11 pr-4 py-3 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-neon-purple/60"
                        />
                    </div>
                    {venues.length > 1 && (
                        <select aria-label="Venue" value={venue} onChange={(e) => setVenue(e.target.value)} className="bg-slate-950 border border-white/10 rounded-2xl px-4 py-3 text-sm text-white font-bold focus:outline-none">
                            <option value="all">All venues</option>
                            {venues.map((v) => <option key={v} value={v}>{v}</option>)}
                        </select>
                    )}
                    <select aria-label="Payment" value={source} onChange={(e) => setSource(e.target.value)} className="bg-slate-950 border border-white/10 rounded-2xl px-4 py-3 text-sm text-white font-bold focus:outline-none">
                        <option value="all">Online and at venue</option>
                        <option value="online">Paid online</option>
                        <option value="venue">At the venue</option>
                    </select>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                    {WHEN.map((w) => <button key={w.id} onClick={() => setWhen(w.id)} aria-pressed={when === w.id} className={chip(when === w.id)}>{w.label}</button>)}
                    {when === 'date' && (
                        <input type="date" aria-label="Date" value={pickedDate} onChange={(e) => e.target.value && setPickedDate(e.target.value)} className="ml-2 bg-slate-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white [color-scheme:dark]" />
                    )}
                </div>
                <div className="flex flex-wrap gap-1 border-t border-white/5 pt-3">
                    {STATUS.map((s) => <button key={s.id} onClick={() => setStatus(s.id)} aria-pressed={status === s.id} className={chip(status === s.id)}>{s.label}</button>)}
                </div>
            </div>

            {!loading && !loadError && (
                <p className="text-sm text-slate-400">
                    <b className="text-white">{totals.count}</b> booking{totals.count === 1 ? '' : 's'}
                    {totals.count > 0 && <> · your share <b className="text-neon-green">{rupees(totals.share)}</b></>}
                </p>
            )}

            {loadError && (
                <div className="bg-red-500/5 border border-red-500/20 rounded-2xl px-4 py-3 text-sm text-red-300 flex items-center justify-between gap-4">
                    <span>{loadError}</span>
                    <button onClick={fetchBookings} className="font-black uppercase tracking-widest text-[10px] text-white">Try again</button>
                </div>
            )}

            {loading && all.length === 0 ? (
                <div className="grid gap-3">{[1, 2, 3, 4].map((i) => <div key={i} className="h-20 bg-white/5 rounded-3xl animate-pulse" />)}</div>
            ) : filtered.length === 0 && !loadError ? (
                <div className="text-center py-20 bg-slate-900/40 border border-white/5 rounded-[2rem]">
                    <p className="text-white font-black">No bookings match these filters.</p>
                    <p className="text-sm text-slate-500 mt-1">{when === 'upcoming' ? 'Nothing coming up yet. Try "All dates" or "Past".' : 'Try a different date or status.'}</p>
                </div>
            ) : (
                <div className="space-y-8">
                    {groups.map((g) => (
                        <section key={g.key}>
                            <h2 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3 px-1">{g.heading}</h2>
                            <div className="grid gap-2">
                                {g.items.map((b) => (
                                    <button
                                        key={b._id}
                                        onClick={() => setSelected(b)}
                                        className="w-full text-left bg-slate-900/50 border border-white/5 rounded-3xl px-5 py-4 hover:border-neon-purple/30 hover:bg-slate-900/80 transition-all grid grid-cols-[4.5rem_1fr] md:grid-cols-[5.5rem_1fr_auto] gap-x-4 gap-y-2 items-center"
                                    >
                                        <span className="text-sm font-black text-white">{b.time || '—'}</span>
                                        <span className="min-w-0">
                                            <span className="flex flex-wrap items-center gap-2">
                                                <span className="text-base font-black text-white truncate">{b.user || 'Player'}</span>
                                                <StatusBadge status={b.status} noShow={b.noShow} />
                                                {b.isCheckedIn && b.status === 'Confirmed' && <span className="text-[10px] font-black uppercase tracking-wider text-neon-blue">Checked in</span>}
                                            </span>
                                            <span className="block text-xs text-slate-500 truncate mt-0.5">
                                                {b.courtName || 'Court'} · {b.turfName} · {b.orderId ? (b.paymentId ? 'Paid online' : 'Payment not finished') : 'At the venue'}
                                            </span>
                                        </span>
                                        <span className="col-span-2 md:col-span-1 flex md:flex-col items-center md:items-end justify-between gap-1 text-right">
                                            <span className="text-base font-black text-white flex items-center"><IndianRupee className="w-3.5 h-3.5" />{priceNum(b)}</span>
                                            <span className="text-[11px] text-slate-500">your share <b className="text-neon-green">{rupees(b.venueShare)}</b></span>
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </section>
                    ))}
                    {filtered.length > limit && (
                        <div className="text-center">
                            <button onClick={() => setLimit((l) => l + PAGE)} className="px-6 py-3 rounded-2xl bg-white/5 border border-white/10 text-xs font-black uppercase tracking-widest text-slate-300 hover:text-white">
                                Show more ({filtered.length - limit} left)
                            </button>
                        </div>
                    )}
                </div>
            )}

            <BookingPanel
                booking={selected}
                onClose={() => setSelected(null)}
                onChange={onChange}
                onError={(message, code) => { say(message, 'error'); if ([400, 409].includes(code)) fetchBookings(); }}
            />

            <Toast message={toast.message} type={toast.type} duration={5000} onClose={closeToast} />
        </div>
    );
}
