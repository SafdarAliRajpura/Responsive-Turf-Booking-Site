import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
    ChevronLeft, ChevronRight, RefreshCw, Plus, Ban, Lock, CheckCircle, Clock, X, Loader2, UserPlus, Unlock, AlertTriangle
} from 'lucide-react';
import apiClient from '../../../utils/apiClient';
import { getLocalTodayDate } from '../../../utils/bookingPricing';
import Toast from '../../../components/ui/Toast';
import BookingPanel from '../components/BookingPanel';

const VENUE_KEY = 'partnerScheduleVenue';
const readStored = () => { try { return localStorage.getItem(VENUE_KEY) || ''; } catch { return ''; } };
const writeStored = (v) => { try { localStorage.setItem(VENUE_KEY, v); } catch { /* private mode */ } };

const shiftDate = (iso, days) => {
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(y, m - 1, d + days);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
};
const prettyDate = (iso) => {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
};
const clockTime = (isoInstant) => new Date(isoInstant).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
const rupees = (n) => `₹${Math.round(Number(n) || 0).toLocaleString('en-IN')}`;
const cellKey = (court, time) => `${court}|${time}`;

const STRIPES = { backgroundImage: 'repeating-linear-gradient(135deg, rgba(148,163,184,0.10) 0 8px, transparent 8px 16px)' };

// ---------- dialogs ----------

const Modal = ({ children, onClose, label }) => (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-950/85 backdrop-blur-md" onClick={onClose} />
        <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 12 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0, y: 12 }}
            role="dialog" aria-label={label}
            className="relative bg-slate-900 border border-white/10 rounded-[2rem] w-full max-w-md p-7 shadow-2xl max-h-[92vh] overflow-y-auto"
        >
            <button onClick={onClose} aria-label="Close" className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
            </button>
            {children}
        </motion.div>
    </div>
);

const Field = ({ id, label, hint, children }) => (
    <div>
        <label htmlFor={id} className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">{label}</label>
        {children}
        {hint && <p className="text-[11px] text-slate-500 mt-1.5">{hint}</p>}
    </div>
);
const inputCls = 'w-full bg-slate-950 border border-white/10 rounded-2xl px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-neon-purple/60';

// Free slot: add a booking or block it
const FreeSlotDialog = ({ cell, data, onClose, onDone, onError }) => {
    const [mode, setMode] = useState('choose');
    const [form, setForm] = useState({ playerName: '', phone: '', price: String(cell.price), note: '' });
    const [reason, setReason] = useState('');
    const [busy, setBusy] = useState(false);
    const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

    const addBooking = async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
            const res = await apiClient.post('/bookings/walk-in', {
                venueId: data.venue._id, date: data.date, courtName: cell.court, time: cell.time,
                playerName: form.playerName, phone: form.phone, price: form.price, note: form.note
            });
            onDone(res.data.message);
        } catch (err) {
            onError(err.response?.data?.message || 'Could not add the booking.');
        } finally {
            setBusy(false);
        }
    };

    const block = async () => {
        setBusy(true);
        try {
            const res = await apiClient.post('/bookings/blocks', { venueId: data.venue._id, date: data.date, cells: [{ courtName: cell.court, time: cell.time }], reason });
            onDone(res.data.message);
        } catch (err) {
            onError(err.response?.data?.data?.skipped?.[0]?.why || err.response?.data?.message || 'Could not block the slot.');
        } finally {
            setBusy(false);
        }
    };

    return (
        <Modal onClose={onClose} label="Free slot">
            <p className="text-[10px] font-black text-neon-purple uppercase tracking-[0.3em] mb-2">{cell.started ? 'Under way now' : 'Free slot'}</p>
            <h2 className="text-2xl font-black text-white italic uppercase tracking-tighter pr-10">{cell.court} · {cell.time}</h2>
            <p className="text-sm text-slate-400 mt-1 mb-6">{prettyDate(data.date)} · {rupees(cell.price)}/hr</p>

            {mode === 'choose' && (
                <div className="grid gap-3">
                    <button onClick={() => setMode('walkin')} className="w-full py-4 rounded-2xl bg-neon-purple text-white font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 hover:bg-fuchsia-600 transition-colors">
                        <UserPlus className="w-4 h-4" /> Add a booking
                    </button>
                    <button onClick={() => setMode('block')} className="w-full py-4 rounded-2xl bg-white/5 border border-white/10 text-slate-300 font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 hover:bg-white/10 transition-colors">
                        <Ban className="w-4 h-4" /> Block this slot
                    </button>
                    <p className="text-[11px] text-slate-500 text-center">Add walk-ins and phone bookings paid at the venue. Blocking stops players booking it online.</p>
                </div>
            )}

            {mode === 'walkin' && (
                <form onSubmit={addBooking} className="space-y-4">
                    <Field id="wi-name" label="Player name">
                        <input id="wi-name" className={inputCls} value={form.playerName} onChange={set('playerName')} maxLength={60} placeholder="Walk-in guest" autoFocus />
                    </Field>
                    <Field id="wi-phone" label="Phone (optional)">
                        <input id="wi-phone" className={inputCls} value={form.phone} onChange={set('phone')} inputMode="tel" maxLength={16} placeholder="98765 43210" />
                    </Field>
                    <Field id="wi-price" label="Amount collected (₹)" hint="Usual rate for this slot. Change it for discounts.">
                        <input id="wi-price" className={inputCls} value={form.price} onChange={set('price')} inputMode="numeric" type="number" min="0" max="100000" step="1" />
                    </Field>
                    <Field id="wi-note" label="Note (optional)">
                        <input id="wi-note" className={inputCls} value={form.note} onChange={set('note')} maxLength={200} placeholder="e.g. Paid by UPI, bringing own ball" />
                    </Field>
                    {cell.started && <p className="text-xs text-neon-blue">This slot has started, so they'll be marked as played.</p>}
                    <div className="flex gap-3 pt-2">
                        <button type="button" onClick={() => setMode('choose')} className="flex-1 py-3.5 rounded-2xl bg-white/5 border border-white/10 text-slate-400 font-black uppercase tracking-widest text-[10px]">Back</button>
                        <button type="submit" disabled={busy} className="flex-1 py-3.5 rounded-2xl bg-neon-purple text-white font-black uppercase tracking-widest text-[10px] disabled:opacity-60 flex items-center justify-center gap-2">
                            {busy && <Loader2 className="w-4 h-4 animate-spin" />} Add booking
                        </button>
                    </div>
                </form>
            )}

            {mode === 'block' && (
                <div className="space-y-4">
                    <Field id="bl-reason" label="Reason (optional, only you see it)">
                        <input id="bl-reason" className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} placeholder="e.g. Maintenance, private event" autoFocus />
                    </Field>
                    <div className="flex gap-3 pt-2">
                        <button type="button" onClick={() => setMode('choose')} className="flex-1 py-3.5 rounded-2xl bg-white/5 border border-white/10 text-slate-400 font-black uppercase tracking-widest text-[10px]">Back</button>
                        <button onClick={block} disabled={busy} className="flex-1 py-3.5 rounded-2xl bg-slate-200 text-slate-900 font-black uppercase tracking-widest text-[10px] disabled:opacity-60 flex items-center justify-center gap-2">
                            {busy && <Loader2 className="w-4 h-4 animate-spin" />} Block slot
                        </button>
                    </div>
                </div>
            )}
        </Modal>
    );
};

const UnblockDialog = ({ item, data, onClose, onDone, onError }) => {
    const [busy, setBusy] = useState(false);
    const open = async () => {
        setBusy(true);
        try {
            const res = await apiClient.delete(`/bookings/blocks/${item._id}`);
            onDone(res.data.message);
        } catch (err) {
            onError(err.response?.data?.message || 'Could not open the slot.');
        } finally {
            setBusy(false);
        }
    };
    return (
        <Modal onClose={onClose} label="Blocked slot">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-2">Blocked</p>
            <h2 className="text-2xl font-black text-white italic uppercase tracking-tighter pr-10">{item.courtName} · {item.time}</h2>
            <p className="text-sm text-slate-400 mt-1">{prettyDate(data.date)}</p>
            <p className="text-sm text-slate-300 mt-4 bg-white/5 border border-white/10 rounded-2xl px-4 py-3">{item.note ? `Reason: ${item.note}` : 'No reason given.'}</p>
            <p className="text-sm text-slate-400 mt-4">Open it again so players can book it?</p>
            <div className="flex gap-3 mt-6">
                <button onClick={onClose} className="flex-1 py-3.5 rounded-2xl bg-white/5 border border-white/10 text-slate-400 font-black uppercase tracking-widest text-[10px]">Keep blocked</button>
                <button onClick={open} disabled={busy} className="flex-1 py-3.5 rounded-2xl bg-neon-green text-slate-950 font-black uppercase tracking-widest text-[10px] disabled:opacity-60 flex items-center justify-center gap-2">
                    {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Unlock className="w-4 h-4" />} Open slot
                </button>
            </div>
        </Modal>
    );
};

// ---------- grid cell ----------

const Cell = ({ item, slot, price, picked, blockMode, onClick }) => {
    const base = 'w-full h-[76px] rounded-2xl px-3 py-2 text-left transition-all border flex flex-col justify-center overflow-hidden';

    if (!item) {
        if (slot.ended) {
            return <div className={`${base} border-transparent bg-white/[0.02] items-center text-slate-700 text-xs`} aria-label="Slot over">—</div>;
        }
        return (
            <button
                onClick={onClick}
                aria-pressed={blockMode ? picked : undefined}
                aria-label={`Free, ${price ? rupees(price) : ''}${blockMode ? (picked ? ', selected' : ', tap to select') : ''}`}
                className={`${base} items-center justify-center group ${picked
                    ? 'border-neon-purple bg-neon-purple/20 text-white'
                    : 'border-dashed border-white/10 hover:border-neon-purple/60 hover:bg-neon-purple/5 text-slate-500'}`}
            >
                {picked ? (
                    <span className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider"><CheckCircle className="w-4 h-4" /> Selected</span>
                ) : (
                    <>
                        <span className="text-xs font-bold">{price ? rupees(price) : 'Free'}</span>
                        <span className="text-[10px] uppercase tracking-widest flex items-center gap-1 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">
                            {blockMode ? 'Select' : <><Plus className="w-3 h-3" /> Add</>}
                        </span>
                    </>
                )}
            </button>
        );
    }

    if (item.kind === 'block') {
        return (
            <button onClick={onClick} style={STRIPES} aria-label={`Blocked${item.note ? `: ${item.note}` : ''}`} className={`${base} border-white/10 bg-slate-800/60 hover:border-white/30`}>
                <span className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-slate-300"><Lock className="w-3.5 h-3.5" /> Blocked</span>
                {item.note && <span className="text-[11px] text-slate-400 truncate mt-0.5">{item.note}</span>}
            </button>
        );
    }

    if (item.kind === 'hold') {
        return (
            <button onClick={onClick} aria-label="Player paying online" className={`${base} border-yellow-500/30 bg-yellow-500/10`}>
                <span className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-yellow-300"><Clock className="w-3.5 h-3.5" /> Paying online</span>
                <span className="text-[11px] text-yellow-200/70 truncate mt-0.5">Frees at {clockTime(item.holdEndsAt)} if unpaid</span>
            </button>
        );
    }

    const tone = item.noShow
        ? 'border-amber-500/40 bg-amber-500/10'
        : item.checkedIn
            ? 'border-neon-blue/40 bg-neon-blue/10'
            : 'border-neon-green/40 bg-neon-green/10';
    const state = item.noShow ? 'No-show' : item.checkedIn ? 'Checked in' : slot.started ? 'Not here yet' : 'Booked';
    return (
        <button onClick={onClick} className={`${base} ${tone} hover:brightness-125`} aria-label={`${item.player}, ${state}, ${item.online ? 'paid online' : 'at the venue'}`}>
            <span className="text-sm font-black text-white truncate">{item.player}</span>
            <span className="flex items-center gap-1.5 mt-1 text-[10px] font-black uppercase tracking-wider truncate">
                <span className={item.noShow ? 'text-amber-300' : item.checkedIn ? 'text-neon-blue' : 'text-neon-green'}>{state}</span>
                <span className="text-slate-500">·</span>
                <span className="text-slate-400">{item.online ? 'Online' : 'At venue'}</span>
            </span>
        </button>
    );
};

// ---------- page ----------

export default function Schedule() {
    const user = useMemo(() => { try { return JSON.parse(localStorage.getItem('user') || 'null'); } catch { return null; } }, []);
    const [venues, setVenues] = useState(null);
    const [venueId, setVenueId] = useState(readStored());
    const [date, setDate] = useState(getLocalTodayDate());
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [loadError, setLoadError] = useState(null);
    const [toast, setToast] = useState({ message: null, type: 'info' });

    const [selected, setSelected] = useState(null);
    const [freeCell, setFreeCell] = useState(null);
    const [blockedItem, setBlockedItem] = useState(null);
    const [blockMode, setBlockMode] = useState(false);
    const [picked, setPicked] = useState(() => new Set());
    const [blockReason, setBlockReason] = useState('');
    const [blocking, setBlocking] = useState(false);
    const requestId = useRef(0);
    const nowRow = useRef(null);
    const scrolledFor = useRef('');

    const say = useCallback((message, type = 'success') => setToast({ message, type }), []);
    const closeToast = useCallback(() => setToast((t) => ({ ...t, message: null })), []);

    useEffect(() => {
        const id = user?.id || user?._id;
        if (!id) { setVenues([]); return; }
        apiClient.get(`/venues?owner=${id}`)
            .then((res) => {
                const list = res.data?.data || [];
                setVenues(list);
                setVenueId((cur) => (list.some((v) => v._id === cur) ? cur : list[0]?._id || ''));
            })
            .catch(() => { setVenues([]); setLoadError('Could not load your venues.'); });
    }, [user]);

    const load = useCallback(async ({ quiet } = {}) => {
        if (!venueId) return;
        const mine = ++requestId.current;
        if (!quiet) setLoading(true);
        try {
            const res = await apiClient.get('/bookings/schedule', { params: { venueId, date } });
            if (mine !== requestId.current) return;
            setData(res.data.data);
            setLoadError(null);
        } catch (err) {
            if (mine !== requestId.current) return;
            setLoadError(err.response?.data?.message || 'Could not load the schedule.');
        } finally {
            if (mine === requestId.current) setLoading(false);
        }
    }, [venueId, date]);

    useEffect(() => { if (venueId) writeStored(venueId); }, [venueId]);
    useEffect(() => { setPicked(new Set()); load(); }, [load]);

    // Keep it fresh while the page is open (bookings and check-ins arrive all the time)
    const busy = Boolean(selected || freeCell || blockedItem || blocking);
    useEffect(() => {
        const t = setInterval(() => { if (!busy && document.visibilityState === 'visible') load({ quiet: true }); }, 60000);
        return () => clearInterval(t);
    }, [load, busy]);

    // Opening today's schedule jumps to the current hour (once per venue and day)
    useEffect(() => {
        if (!data?.isToday || !nowRow.current) return;
        const key = `${data.venue._id}|${data.date}`;
        if (scrolledFor.current === key) return;
        scrolledFor.current = key;
        // Scroll only the page's own scroll area (scrollIntoView would also shift the fixed layout)
        const row = nowRow.current;
        const scroller = row.closest('main');
        if (scroller && scroller.scrollHeight > scroller.clientHeight + 1) {
            const offset = row.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
            scroller.scrollTo({ top: Math.max(0, scroller.scrollTop + offset - scroller.clientHeight / 3), behavior: 'smooth' });
        } else {
            window.scrollTo({ top: Math.max(0, window.scrollY + row.getBoundingClientRect().top - window.innerHeight / 3), behavior: 'smooth' });
        }
    }, [data]);

    const byCell = useMemo(() => {
        const map = {};
        (data?.items || []).forEach((i) => { map[cellKey(i.courtName, i.time)] = i; });
        return map;
    }, [data]);

    const selectable = useCallback((court, slot) => !slot.ended && !byCell[cellKey(court, slot.time)], [byCell]);

    const togglePick = (keys) => {
        setPicked((prev) => {
            const next = new Set(prev);
            const allOn = keys.length > 0 && keys.every((k) => next.has(k));
            keys.forEach((k) => (allOn ? next.delete(k) : next.add(k)));
            return next;
        });
    };
    const pickColumn = (court) => togglePick((data?.slots || []).filter((s) => selectable(court, s)).map((s) => cellKey(court, s.time)));
    const pickRow = (slot) => togglePick((data?.courts || []).filter((c) => selectable(c.name, slot)).map((c) => cellKey(c.name, slot.time)));

    const onCellClick = (court, slot, item) => {
        if (!item) {
            if (blockMode) return togglePick([cellKey(court.name, slot.time)]);
            return setFreeCell({ court: court.name, time: slot.time, price: data.prices?.[court.name]?.[slot.time] || 0, started: slot.started });
        }
        if (item.kind === 'block') return setBlockedItem(item);
        if (item.kind === 'hold') return say(`A player is paying for this slot online. It frees up at ${clockTime(item.holdEndsAt)} if they don't finish.`, 'info');
        setSelected({ ...item, date: data.dateLabel, turfName: data.venue.name, slotStart: slot.start });
    };

    const blockPicked = async () => {
        if (picked.size === 0) return;
        setBlocking(true);
        try {
            const cells = [...picked].map((k) => { const [courtName, time] = k.split('|'); return { courtName, time }; });
            const res = await apiClient.post('/bookings/blocks', { venueId, date, cells, reason: blockReason });
            say(res.data.message);
            setPicked(new Set());
            setBlockMode(false);
            setBlockReason('');
        } catch (err) {
            say(err.response?.data?.message || 'Could not block those slots.', 'error');
        } finally {
            setBlocking(false);
            load({ quiet: true });
        }
    };

    const done = (message) => { setFreeCell(null); setBlockedItem(null); say(message); load({ quiet: true }); };
    const failed = (message) => { say(message, 'error'); load({ quiet: true }); };

    const venue = venues?.find((v) => v._id === venueId);
    const today = getLocalTodayDate();
    const s = data?.summary;

    if (venues && venues.length === 0) {
        return (
            <div className="max-w-xl mx-auto text-center py-24 space-y-5">
                <h1 className="text-3xl font-black text-white italic uppercase tracking-tighter">Schedule</h1>
                <p className="text-slate-400">{loadError || 'Add your first venue to see its daily schedule here.'}</p>
                {!loadError && <Link to="/partner/turfs/add" className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-neon-purple text-white font-black uppercase tracking-widest text-xs"><Plus className="w-4 h-4" /> Add a venue</Link>}
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-5">
                <div>
                    <h1 className="text-4xl font-black text-white italic tracking-tighter uppercase">Day <span className="text-neon-purple">Schedule</span></h1>
                    <p className="text-slate-400 font-medium text-sm mt-1">Every court and hour for one day. Tap a free slot to add a walk-in or block it.</p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                    {venues && venues.length > 1 && (
                        <select
                            aria-label="Venue"
                            value={venueId}
                            onChange={(e) => setVenueId(e.target.value)}
                            className="bg-slate-900 border border-white/10 rounded-2xl px-4 py-3 text-sm text-white font-bold focus:outline-none focus:border-neon-purple/60 max-w-[16rem]"
                        >
                            {venues.map((v) => <option key={v._id} value={v._id}>{v.name}</option>)}
                        </select>
                    )}
                    <div className="flex items-center bg-slate-900 border border-white/10 rounded-2xl p-1">
                        <button onClick={() => setDate((d) => shiftDate(d, -1))} aria-label="Previous day" className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/5"><ChevronLeft className="w-5 h-5" /></button>
                        <input
                            type="date"
                            aria-label="Date"
                            value={date}
                            onChange={(e) => e.target.value && setDate(e.target.value)}
                            className="bg-transparent text-sm text-white font-bold px-2 focus:outline-none [color-scheme:dark]"
                        />
                        <button onClick={() => setDate((d) => shiftDate(d, 1))} aria-label="Next day" className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/5"><ChevronRight className="w-5 h-5" /></button>
                    </div>
                    {date !== today && (
                        <button onClick={() => setDate(today)} className="px-4 py-3 rounded-2xl bg-white/5 border border-white/10 text-xs font-black uppercase tracking-widest text-slate-300 hover:text-white">Today</button>
                    )}
                    <button onClick={() => load()} aria-label="Refresh" className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 hover:text-white">
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    </button>
                    <button
                        onClick={() => { setBlockMode((m) => !m); setPicked(new Set()); }}
                        aria-pressed={blockMode}
                        className={`px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-widest flex items-center gap-2 border transition-colors ${blockMode ? 'bg-slate-200 text-slate-900 border-slate-200' : 'bg-white/5 text-slate-300 border-white/10 hover:text-white'}`}
                    >
                        <Ban className="w-4 h-4" /> {blockMode ? 'Stop selecting' : 'Block slots'}
                    </button>
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
                <span className="text-white font-black">{prettyDate(date)}{date === today ? ' · Today' : ''}</span>
                {s && (
                    <>
                        <span className="text-slate-400"><b className="text-white">{s.bookings}</b> booked</span>
                        <span className="text-slate-400"><b className="text-neon-blue">{s.checkedIn}</b> checked in</span>
                        {s.noShows > 0 && <span className="text-slate-400"><b className="text-amber-300">{s.noShows}</b> no-show{s.noShows === 1 ? '' : 's'}</span>}
                        <span className="text-slate-400"><b className="text-white">{s.freeSlots}</b> of {s.openSlots} slots still free</span>
                        {s.blocked > 0 && <span className="text-slate-400"><b className="text-white">{s.blocked}</b> blocked</span>}
                        <span className="text-slate-400">Your share <b className="text-neon-green">{rupees(s.net)}</b></span>
                    </>
                )}
            </div>

            {venue && !/^active$/i.test(venue.status || '') && (
                <div className="flex items-start gap-3 bg-yellow-500/5 border border-yellow-500/20 rounded-2xl px-4 py-3 text-sm text-yellow-200">
                    <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>{venue.name} isn't live yet, so players can't book it online. You can still record walk-ins.</span>
                </div>
            )}

            {blockMode && (
                <div className="sticky top-2 z-30 flex flex-col lg:flex-row lg:items-center gap-3 bg-slate-900/95 backdrop-blur border border-white/15 rounded-2xl p-4 shadow-2xl">
                    <p className="text-sm text-slate-300 flex-1">
                        Tap free slots to select them. Tap a court name or a time to select the whole column or row.
                        <b className="text-white"> {picked.size} selected.</b>
                    </p>
                    <input
                        aria-label="Reason for blocking"
                        value={blockReason}
                        onChange={(e) => setBlockReason(e.target.value)}
                        maxLength={200}
                        placeholder="Reason (optional)"
                        className={`${inputCls} lg:max-w-xs`}
                    />
                    <button
                        onClick={blockPicked}
                        disabled={picked.size === 0 || blocking}
                        className="px-6 py-3 rounded-2xl bg-slate-200 text-slate-900 text-xs font-black uppercase tracking-widest disabled:opacity-40 flex items-center justify-center gap-2"
                    >
                        {blocking && <Loader2 className="w-4 h-4 animate-spin" />} Block {picked.size || ''} slot{picked.size === 1 ? '' : 's'}
                    </button>
                </div>
            )}

            {loadError && venueId && (
                <div className="bg-red-500/5 border border-red-500/20 rounded-2xl px-4 py-3 text-sm text-red-300 flex items-center justify-between gap-4">
                    <span>{loadError}</span>
                    <button onClick={() => load()} className="font-black uppercase tracking-widest text-[10px] text-white">Try again</button>
                </div>
            )}

            {!data ? (
                <div className="h-[50vh] rounded-3xl bg-white/5 animate-pulse" />
            ) : (
                <div className={`overflow-x-auto rounded-[2rem] border border-white/5 bg-slate-900/40 transition-opacity ${loading ? 'opacity-60' : ''}`}>
                    <table className="w-full border-separate border-spacing-2" style={{ minWidth: 110 + data.courts.length * 170 }}>
                        <thead>
                            <tr>
                                <th className="sticky left-0 z-20 bg-slate-900 rounded-2xl w-[96px] text-left px-3 text-[10px] font-black text-slate-500 uppercase tracking-widest">Time</th>
                                {data.courts.map((c) => (
                                    <th key={c.name} className="text-left align-bottom">
                                        <button
                                            onClick={() => blockMode && pickColumn(c.name)}
                                            disabled={!blockMode}
                                            className={`w-full text-left px-3 py-2 rounded-2xl ${blockMode ? 'hover:bg-white/5 cursor-pointer' : 'cursor-default'}`}
                                        >
                                            <span className="block text-sm font-black text-white truncate">{c.name}</span>
                                            <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider truncate">{c.category}</span>
                                        </button>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {data.slots.map((slot) => {
                                const now = slot.started && !slot.ended;
                                const firstOpen = !slot.ended && data.slots.find((x) => !x.ended)?.time === slot.time;
                                return (
                                    <tr key={slot.time} ref={firstOpen ? nowRow : undefined}>
                                        <th scope="row" className="sticky left-0 z-10 bg-slate-900 rounded-2xl text-left align-middle">
                                            <button
                                                onClick={() => blockMode && pickRow(slot)}
                                                disabled={!blockMode}
                                                className={`w-full text-left px-3 py-2 rounded-2xl ${blockMode ? 'hover:bg-white/5 cursor-pointer' : 'cursor-default'}`}
                                            >
                                                <span className={`block text-sm font-black whitespace-nowrap ${slot.ended ? 'text-slate-600' : 'text-white'}`}>{slot.time}</span>
                                                {now && <span className="text-[10px] font-black text-neon-green uppercase tracking-widest">Now</span>}
                                            </button>
                                        </th>
                                        {data.courts.map((c) => {
                                            const item = byCell[cellKey(c.name, slot.time)];
                                            return (
                                                <td key={c.name} className="align-middle">
                                                    <Cell
                                                        item={item}
                                                        slot={slot}
                                                        price={data.prices?.[c.name]?.[slot.time]}
                                                        picked={picked.has(cellKey(c.name, slot.time))}
                                                        blockMode={blockMode}
                                                        onClick={() => onCellClick(c, slot, item)}
                                                    />
                                                </td>
                                            );
                                        })}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {data?.unplaced?.length > 0 && (
                <div className="bg-slate-900/40 border border-white/5 rounded-[2rem] p-6">
                    <h2 className="text-sm font-black text-white uppercase tracking-widest mb-1">Other bookings this day</h2>
                    <p className="text-xs text-slate-500 mb-4">These use a court or time that's no longer in your venue settings.</p>
                    <div className="grid sm:grid-cols-2 gap-3">
                        {data.unplaced.map((i) => (
                            <button
                                key={i._id}
                                onClick={() => i.kind === 'booking' && setSelected({ ...i, date: data.dateLabel, turfName: data.venue.name })}
                                className="text-left bg-white/5 border border-white/10 rounded-2xl px-4 py-3 hover:border-white/20"
                            >
                                <span className="block text-sm font-black text-white">{i.kind === 'block' ? 'Blocked' : i.player}</span>
                                <span className="block text-xs text-slate-400">{i.time || 'Unknown time'}{i.courtName ? ` · ${i.courtName}` : ''}</span>
                            </button>
                        ))}
                    </div>
                </div>
            )}

            <div className="flex flex-wrap gap-4 text-[11px] text-slate-500">
                <span className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-neon-green/30 border border-neon-green/50" /> Booked</span>
                <span className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-neon-blue/30 border border-neon-blue/50" /> Checked in</span>
                <span className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-amber-500/30 border border-amber-500/50" /> No-show</span>
                <span className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-yellow-500/30 border border-yellow-500/50" /> Paying online</span>
                <span className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-slate-600 border border-white/20" style={STRIPES} /> Blocked</span>
            </div>

            <AnimatePresence>
                {freeCell && data && <FreeSlotDialog key="free" cell={freeCell} data={data} onClose={() => setFreeCell(null)} onDone={done} onError={failed} />}
                {blockedItem && data && <UnblockDialog key="unblock" item={blockedItem} data={data} onClose={() => setBlockedItem(null)} onDone={done} onError={failed} />}
            </AnimatePresence>

            <BookingPanel
                booking={selected}
                onClose={() => setSelected(null)}
                onChange={(fields, message) => { setSelected((b) => (b ? { ...b, ...fields } : b)); say(message); load({ quiet: true }); }}
                onError={(message) => failed(message)}
            />

            <Toast message={toast.message} type={toast.type} duration={5000} onClose={closeToast} />
        </div>
    );
}
