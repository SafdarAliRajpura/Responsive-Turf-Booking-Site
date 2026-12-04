import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useZxing } from 'react-zxing';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Camera, CameraOff, Keyboard, CheckCircle2, AlertTriangle, Clock, XCircle, MapPin,
    UserCheck, Volume2, VolumeX, RefreshCcw, Zap, ZapOff, Users
} from 'lucide-react';
import apiClient from '../../../utils/apiClient';

// ---------------------------------------------------------------------------
// Pass codes
// ---------------------------------------------------------------------------

// The QR on a player's pass holds "ARENA-<booking id>"; under it is the 15-character pass code
// (the end of the booking id) that staff can type in instead.
const CODE_LENGTH = 15;
const cleanCode = (raw) => String(raw || '').trim().replace(/^ARENA-/i, '').replace(/[\s-]/g, '');
const parsePass = (raw) => {
    const code = cleanCode(raw);
    if (/^[a-f0-9]{24}$/i.test(code)) return code.toLowerCase();
    if (code.length === CODE_LENGTH && /^[a-f0-9]+$/i.test(code)) return code.toUpperCase();
    return null;
};

// ---------------------------------------------------------------------------
// What a scan can come back as
// ---------------------------------------------------------------------------

const OUTCOMES = {
    OK: { tone: 'ok', title: 'Checked in', icon: CheckCircle2 },
    ALREADY_IN: { tone: 'warn', title: 'Already in', icon: UserCheck },
    TOO_EARLY: { tone: 'warn', title: 'Too early', icon: Clock },
    ENDED: { tone: 'bad', title: 'Slot is over', icon: Clock },
    WRONG_VENUE: { tone: 'bad', title: 'Wrong venue', icon: MapPin },
    NOT_CONFIRMED: { tone: 'bad', title: 'Pass not valid', icon: XCircle },
    NOT_FOUND: { tone: 'bad', title: 'Pass not found', icon: XCircle },
    BAD_CODE: { tone: 'bad', title: 'Not a TurfX pass', icon: XCircle },
    ERROR: { tone: 'bad', title: "Couldn't check", icon: AlertTriangle },
};

const TONES = {
    ok: { text: 'text-neon-green', soft: 'bg-neon-green/10', border: 'border-neon-green/30', solid: 'bg-neon-green' },
    warn: { text: 'text-amber-400', soft: 'bg-amber-400/10', border: 'border-amber-400/30', solid: 'bg-amber-400' },
    bad: { text: 'text-red-400', soft: 'bg-red-500/10', border: 'border-red-500/30', solid: 'bg-red-500' },
};

const SUCCESS_CLOSE_MS = 4000;
const SAME_PASS_COOLDOWN_MS = 4000;
const ARRIVALS_REFRESH_MS = 60 * 1000;
const SOUND_KEY = 'scannerSound';

const clockTime = (iso) => (iso ? new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '');

// ---------------------------------------------------------------------------
// Beeps and buzzes, so staff don't have to look at the screen
// ---------------------------------------------------------------------------

let audioCtx = null;
const getAudio = () => {
    try {
        if (!audioCtx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            audioCtx = new AC();
        }
        if (audioCtx.state === 'suspended') audioCtx.resume();
        return audioCtx;
    } catch {
        return null;
    }
};

// [frequency, start (s), length (s)]
const NOTES = {
    ok: [[880, 0, 0.12], [1320, 0.13, 0.2]],
    warn: [[620, 0, 0.16], [620, 0.22, 0.16]],
    bad: [[200, 0, 0.22], [200, 0.3, 0.3]],
};
const VIBRATIONS = { ok: [70], warn: [120, 80, 120], bad: [260, 100, 260] };

const signal = (tone, sound) => {
    try { if (navigator.vibrate) navigator.vibrate(VIBRATIONS[tone]); } catch { /* not supported */ }
    if (!sound) return;
    const ctx = getAudio();
    if (!ctx) return;
    const t0 = ctx.currentTime + 0.01;
    const peak = tone === 'bad' ? 0.12 : 0.22;
    NOTES[tone].forEach(([freq, at, len]) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = tone === 'bad' ? 'square' : 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, t0 + at);
        gain.gain.exponentialRampToValueAtTime(peak, t0 + at + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + at + len);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t0 + at);
        osc.stop(t0 + at + len + 0.02);
    });
};

const cameraProblem = (err) => {
    if (!window.isSecureContext) return 'The camera only works over a secure (https) connection. Enter the pass code instead.';
    const name = err && err.name;
    if (name === 'NotAllowedError' || name === 'SecurityError') return 'Camera access is blocked. Allow the camera for this site in your browser settings, then try again.';
    if (name === 'NotFoundError' || name === 'OverconstrainedError') return "No camera was found on this device. Enter the pass code instead.";
    if (name === 'NotReadableError' || name === 'AbortError') return 'The camera is busy in another app. Close it there, then try again.';
    return "The camera couldn't start. Try again, or enter the pass code instead.";
};

// ---------------------------------------------------------------------------
// Result card: a bottom sheet on phones, a dialog on bigger screens
// ---------------------------------------------------------------------------

const Detail = ({ label, value }) => (
    <div className="min-w-0 p-3 rounded-2xl bg-white/5 border border-white/5">
        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-0.5">{label}</p>
        <p className="text-sm font-bold text-white truncate">{value}</p>
    </div>
);

const ResultCard = ({ result, today, onClose }) => {
    const outcome = OUTCOMES[result.outcome] || OUTCOMES.ERROR;
    const tone = TONES[outcome.tone];
    const Icon = outcome.icon;
    const pass = result.pass || {};
    // the title already says "Too early", so the message doesn't need to again
    const message = String(result.message || '').replace(/^too early\.\s*/i, '');
    const when = pass.time ? (pass.date && pass.date !== today ? `${pass.time}, ${pass.date}` : pass.time) : pass.date;
    const closeRef = useRef(null);

    useEffect(() => { closeRef.current?.focus({ preventScroll: true }); }, []);

    return (
        <motion.div
            key="result"
            className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center sm:p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
        >
            <div className="absolute inset-0 bg-pure-black/50 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
            <motion.div
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="scan-result-title"
                aria-describedby="scan-result-message"
                initial={{ y: 60, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 60, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                className={`relative w-full sm:max-w-md bg-slate-900 border ${tone.border} rounded-t-[2rem] sm:rounded-[2rem] shadow-2xl overflow-hidden pb-[env(safe-area-inset-bottom)]`}
            >
                {outcome.tone === 'ok' && (
                    <motion.div
                        className={`absolute top-0 left-0 h-1 w-full origin-left ${tone.solid}`}
                        initial={{ scaleX: 1 }}
                        animate={{ scaleX: 0 }}
                        transition={{ duration: SUCCESS_CLOSE_MS / 1000, ease: 'linear' }}
                    />
                )}
                <div className={`px-6 pt-7 pb-6 text-center ${tone.soft}`}>
                    <motion.div
                        initial={{ scale: 0.6, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: 'spring', stiffness: 500, damping: 22, delay: 0.05 }}
                        className={`mx-auto mb-3 w-16 h-16 rounded-full flex items-center justify-center ${tone.soft} border ${tone.border}`}
                    >
                        <Icon className={`w-9 h-9 ${tone.text}`} />
                    </motion.div>
                    <h2 id="scan-result-title" className={`text-3xl font-black uppercase italic tracking-tighter ${tone.text}`}>
                        {outcome.title}
                    </h2>
                    <p id="scan-result-message" className="mt-1 text-sm font-medium text-slate-300 leading-relaxed">
                        {message}
                    </p>
                </div>

                {pass.player && (
                    <div className="p-4 sm:p-5 grid grid-cols-2 gap-2">
                        <div className="col-span-2"><Detail label="Player" value={pass.player} /></div>
                        <Detail label="Court" value={[pass.court, pass.sport].filter(Boolean).join(' · ') || '—'} />
                        <Detail label={pass.date && pass.date !== today ? 'When' : 'Time today'} value={when || '—'} />
                        {pass.venue && <div className="col-span-2"><Detail label="Venue" value={pass.venue} /></div>}
                        {result.outcome === 'ALREADY_IN' && pass.checkInTime && (
                            <div className="col-span-2"><Detail label="In since" value={clockTime(pass.checkInTime)} /></div>
                        )}
                    </div>
                )}

                <div className={`px-4 sm:px-5 pb-5 ${pass.player ? '' : 'pt-4'}`}>
                    <button
                        ref={closeRef}
                        type="button"
                        onClick={onClose}
                        className="w-full py-4 rounded-2xl bg-white text-black font-black uppercase tracking-widest text-xs hover:bg-neon-green transition-colors"
                    >
                        Scan next
                    </button>
                </div>
            </motion.div>
        </motion.div>
    );
};

// ---------------------------------------------------------------------------
// Today's arrivals
// ---------------------------------------------------------------------------

const ArrivalStatus = ({ item }) => {
    if (item.checkedIn) {
        return (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-neon-green/10 border border-neon-green/20 text-neon-green text-[10px] font-black uppercase tracking-wider whitespace-nowrap">
                <CheckCircle2 className="w-3 h-3" /> In {clockTime(item.checkInTime)}
            </span>
        );
    }
    if (item.noShow) {
        return <span className="px-2.5 py-1 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] font-black uppercase tracking-wider whitespace-nowrap">No-show</span>;
    }
    if (item.status === 'Completed') {
        return <span className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-slate-400 text-[10px] font-black uppercase tracking-wider whitespace-nowrap">Done</span>;
    }
    return <span className="px-2.5 py-1 rounded-full bg-amber-400/10 border border-amber-400/20 text-amber-400 text-[10px] font-black uppercase tracking-wider whitespace-nowrap">Waiting</span>;
};

const FILTERS = [
    { id: 'all', label: 'All' },
    { id: 'waiting', label: 'Waiting' },
    { id: 'in', label: 'Checked in' },
];

const Arrivals = ({ data, loading, error, onRetry, onCheckIn, busy }) => {
    const [filter, setFilter] = useState('all');
    const items = useMemo(() => (data?.items || []), [data]);
    const summary = data?.summary || { total: 0, checkedIn: 0, waiting: 0, noShows: 0 };
    const manyVenues = (data?.venues || []).length > 1;
    const shown = items.filter((i) => (
        filter === 'all' ? true
            : filter === 'in' ? i.checkedIn
                : !i.checkedIn && !i.noShow && i.status === 'Confirmed'
    ));
    const pct = summary.total ? Math.round((summary.checkedIn / summary.total) * 100) : 0;

    return (
        <section aria-labelledby="arrivals-title" className="bg-slate-900 border border-white/10 rounded-3xl overflow-hidden">
            <div className="p-5 border-b border-white/5">
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <h2 id="arrivals-title" className="text-lg font-black uppercase italic tracking-tight text-white flex items-center gap-2">
                            <Users className="w-5 h-5 text-neon-green shrink-0" /> Today's arrivals
                        </h2>
                        <p className="text-xs text-slate-500 font-medium mt-0.5 truncate">{data?.dateLabel || 'Today'}</p>
                    </div>
                    <button
                        type="button"
                        onClick={onRetry}
                        className="w-10 h-10 shrink-0 rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/5"
                        aria-label="Refresh arrivals"
                    >
                        <RefreshCcw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    </button>
                </div>

                <div className="mt-4 flex items-end gap-2" aria-live="polite">
                    <span className="text-4xl font-black text-white tabular-nums leading-none">{summary.checkedIn}</span>
                    <span className="text-sm font-bold text-slate-500 pb-0.5">of {summary.total} checked in</span>
                </div>
                <div className="mt-3 h-2 rounded-full bg-white/5 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={summary.total} aria-valuenow={summary.checkedIn} aria-label="Players checked in">
                    <motion.div className="h-full bg-neon-green rounded-full" initial={false} animate={{ width: `${pct}%` }} transition={{ duration: 0.5 }} />
                </div>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold">
                    <span className="text-amber-400">{summary.waiting} waiting</span>
                    {summary.noShows > 0 && <span className="text-red-400">{summary.noShows} no-show{summary.noShows === 1 ? '' : 's'}</span>}
                </div>

                <div className="mt-4 grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-950 border border-white/5" role="tablist" aria-label="Filter arrivals">
                    {FILTERS.map((f) => (
                        <button
                            key={f.id}
                            type="button"
                            role="tab"
                            aria-selected={filter === f.id}
                            onClick={() => setFilter(f.id)}
                            className={`py-2 rounded-lg text-[11px] font-black uppercase tracking-wider transition-colors ${filter === f.id ? 'bg-white/10 text-white' : 'text-slate-500 hover:text-white'}`}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>
            </div>

            {error ? (
                <div className="p-6 text-center">
                    <p className="text-sm text-slate-400 font-medium">{error}</p>
                    <button type="button" onClick={onRetry} className="mt-3 text-xs font-black uppercase tracking-widest text-neon-green">Try again</button>
                </div>
            ) : loading && !data ? (
                <div className="p-5 space-y-3" aria-hidden="true">
                    {[0, 1, 2].map((i) => <div key={i} className="h-16 rounded-2xl bg-white/5 animate-pulse" />)}
                </div>
            ) : shown.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500 font-medium">
                    {items.length === 0 ? 'No bookings at your venues today.' : filter === 'in' ? 'Nobody has checked in yet.' : 'Nobody left to arrive.'}
                </p>
            ) : (
                <ul className="divide-y divide-white/5">
                    {shown.map((item) => {
                        const canCheckIn = !item.checkedIn && !item.noShow && item.status === 'Confirmed';
                        return (
                            <li key={item._id} className="flex items-center gap-3 px-5 py-3.5">
                                <div className="w-16 shrink-0">
                                    <p className="text-sm font-black text-white tabular-nums whitespace-nowrap">{item.time || '—'}</p>
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-bold text-white truncate">{item.player || 'Walk-in'}</p>
                                    <p className="text-[11px] text-slate-500 font-medium truncate">
                                        {[item.courtName, manyVenues ? item.venue : item.sport].filter(Boolean).join(' · ')}
                                    </p>
                                </div>
                                <div className="shrink-0 flex flex-col items-end gap-1.5">
                                    <ArrivalStatus item={item} />
                                    {canCheckIn && (
                                        <button
                                            type="button"
                                            disabled={busy}
                                            onClick={() => onCheckIn(item)}
                                            className="text-[10px] font-black uppercase tracking-widest text-neon-green hover:underline disabled:opacity-40"
                                        >
                                            Check in
                                        </button>
                                    )}
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
};

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function Scanner() {
    const [mode, setMode] = useState('camera'); // 'camera' | 'code'
    const [busy, setBusy] = useState(false);
    const [result, setResult] = useState(null);
    const [manualCode, setManualCode] = useState('');
    const [cameraError, setCameraError] = useState(null);
    const [cameraLive, setCameraLive] = useState(false);
    const [restarting, setRestarting] = useState(false);
    const [pageVisible, setPageVisible] = useState(() => document.visibilityState !== 'hidden');
    const [sound, setSound] = useState(() => {
        try { return localStorage.getItem(SOUND_KEY) !== 'off'; } catch { return true; }
    });
    const [arrivals, setArrivals] = useState({ data: null, loading: true, error: null });

    const busyRef = useRef(false);
    const resultRef = useRef(null);
    const lastPassRef = useRef({ text: '', until: 0 });
    const soundRef = useRef(sound);
    useEffect(() => { soundRef.current = sound; }, [sound]);

    // -- today's arrivals -----------------------------------------------------
    const loadArrivals = useCallback(async () => {
        setArrivals((a) => ({ ...a, loading: true }));
        try {
            const res = await apiClient.get('/bookings/arrivals');
            setArrivals({ data: res.data.data, loading: false, error: null });
        } catch (err) {
            setArrivals((a) => ({ ...a, loading: false, error: err.response?.data?.message || "Couldn't load today's arrivals." }));
        }
    }, []);

    useEffect(() => {
        loadArrivals();
        const timer = setInterval(() => { if (document.visibilityState !== 'hidden') loadArrivals(); }, ARRIVALS_REFRESH_MS);
        return () => clearInterval(timer);
    }, [loadArrivals]);

    // -- stop the camera while the tab is hidden ------------------------------
    useEffect(() => {
        const onVisibility = () => setPageVisible(document.visibilityState !== 'hidden');
        document.addEventListener('visibilitychange', onVisibility);
        // phones only allow sound after a tap: get it ready on the first one
        const unlock = () => getAudio();
        window.addEventListener('pointerdown', unlock, { once: true });
        return () => {
            document.removeEventListener('visibilitychange', onVisibility);
            window.removeEventListener('pointerdown', unlock);
        };
    }, []);

    // -- showing a result -----------------------------------------------------
    const show = useCallback((next) => {
        const outcome = OUTCOMES[next.outcome] || OUTCOMES.ERROR;
        const entry = { ...next, key: Date.now() };
        resultRef.current = entry;
        setResult(entry);
        signal(outcome.tone, soundRef.current);
    }, []);

    const dismiss = useCallback(() => {
        resultRef.current = null;
        setResult(null);
        lastPassRef.current = { ...lastPassRef.current, until: Date.now() + SAME_PASS_COOLDOWN_MS };
    }, []);

    // successful check-ins clear themselves so the queue keeps moving
    useEffect(() => {
        if (!result || result.outcome !== 'OK') return undefined;
        const timer = setTimeout(dismiss, SUCCESS_CLOSE_MS);
        return () => clearTimeout(timer);
    }, [result, dismiss]);

    useEffect(() => {
        if (!result) return undefined;
        const onKey = (e) => { if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); dismiss(); } };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [result, dismiss]);

    // -- checking a pass ------------------------------------------------------
    const checkIn = useCallback(async (raw) => {
        if (busyRef.current) return false;
        const code = parsePass(raw);
        if (!code) {
            show({ outcome: 'BAD_CODE', message: `That isn't a TurfX entry pass. Pass codes are ${CODE_LENGTH} characters long.` });
            return false;
        }
        busyRef.current = true;
        setBusy(true);
        try {
            const res = await apiClient.patch(`/bookings/${encodeURIComponent(code)}/check-in`);
            show({ outcome: 'OK', message: res.data.message || 'Checked in. Enjoy the game!', pass: res.data.pass });
            loadArrivals();
            return true;
        } catch (err) {
            const body = err.response?.data;
            const outcome = body?.code && OUTCOMES[body.code] ? body.code : 'ERROR';
            const message = body?.message
                || (err.response ? "This pass couldn't be checked. Please try again." : 'No connection. Check the internet and try again.');
            show({ outcome, message, pass: body?.pass });
            if (outcome === 'ALREADY_IN') loadArrivals();
            return false;
        } finally {
            busyRef.current = false;
            setBusy(false);
        }
    }, [show, loadArrivals]);

    // -- camera ---------------------------------------------------------------
    const paused = mode !== 'camera' || !pageVisible || restarting;

    const { ref: videoRef, torch } = useZxing({
        paused,
        timeBetweenDecodingAttempts: 150,
        onDecodeResult(decoded) {
            const text = decoded.getText();
            if (busyRef.current || resultRef.current) return;
            const last = lastPassRef.current;
            if (text === last.text && Date.now() < last.until) return; // the same pass still in front of the camera
            lastPassRef.current = { text, until: Date.now() + SAME_PASS_COOLDOWN_MS };
            checkIn(text);
        },
        onError(err) {
            setCameraLive(false);
            setCameraError(cameraProblem(err));
        },
    });

    useEffect(() => { if (paused) setCameraLive(false); }, [paused]);

    const retryCamera = () => {
        setCameraError(null);
        setRestarting(true);
        setTimeout(() => setRestarting(false), 60);
    };

    const switchMode = (next) => {
        setMode(next);
        if (next === 'camera') setCameraError(null);
    };

    const toggleSound = () => {
        setSound((s) => {
            const next = !s;
            try { localStorage.setItem(SOUND_KEY, next ? 'on' : 'off'); } catch { /* private mode */ }
            if (next) signal('ok', true);
            return next;
        });
    };

    const submitCode = async (e) => {
        e.preventDefault();
        if (await checkIn(manualCode)) setManualCode('');
    };

    const typed = cleanCode(manualCode);
    const codeReady = Boolean(parsePass(manualCode));

    return (
        <div className="max-w-6xl mx-auto text-white">
            <AnimatePresence>
                {result && <ResultCard key={result.key} result={result} today={arrivals.data?.dateLabel} onClose={dismiss} />}
            </AnimatePresence>

            {/* Title */}
            <div className="flex items-center justify-between gap-3 mb-4 sm:mb-6">
                <div className="min-w-0">
                    <h1 className="text-2xl sm:text-4xl font-black italic uppercase tracking-tighter leading-none">
                        Entry <span className="text-neon-green">scanner</span>
                    </h1>
                    <p className="text-slate-500 text-xs sm:text-sm font-medium mt-1">Scan the player's pass to let them in.</p>
                </div>
                <button
                    type="button"
                    onClick={toggleSound}
                    aria-pressed={sound}
                    aria-label={sound ? 'Turn scan sounds off' : 'Turn scan sounds on'}
                    title={sound ? 'Sound on' : 'Sound off'}
                    className="w-11 h-11 shrink-0 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10"
                >
                    {sound ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
                </button>
            </div>

            <div className="grid gap-5 lg:gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] items-start">
                <div>
                    {/* Camera / code switch */}
                    <div className="grid grid-cols-2 gap-1 p-1 mb-3 rounded-2xl bg-slate-900 border border-white/10" role="tablist" aria-label="How to check in">
                        {[
                            { id: 'camera', label: 'Scan QR', icon: Camera },
                            { id: 'code', label: 'Enter code', icon: Keyboard },
                        ].map(({ id, label, icon: Icon }) => (
                            <button
                                key={id}
                                type="button"
                                role="tab"
                                aria-selected={mode === id}
                                onClick={() => switchMode(id)}
                                className={`flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-colors ${mode === id ? 'bg-neon-green text-black' : 'text-slate-400 hover:text-white'}`}
                            >
                                <Icon className="w-4 h-4" /> {label}
                            </button>
                        ))}
                    </div>

                    {/* Camera (kept mounted so it can restart quickly) */}
                    <div className={mode === 'camera' ? '' : 'hidden'}>
                        <div className="keep-dark relative w-full aspect-[3/4] sm:aspect-[4/3] max-h-[68vh] rounded-[2rem] overflow-hidden border border-white/10 bg-slate-950 shadow-2xl">
                            <video
                                ref={videoRef}
                                muted
                                playsInline
                                onPlaying={() => setCameraLive(true)}
                                className="absolute inset-0 w-full h-full object-cover"
                            />

                            {/* aiming frame */}
                            {!cameraError && (
                                <div className="absolute inset-0 flex items-center justify-center pointer-events-none" aria-hidden="true">
                                    <div className="relative w-[68%] max-w-[300px] aspect-square">
                                        <span className="absolute top-0 left-0 w-10 h-10 border-t-4 border-l-4 border-neon-green rounded-tl-2xl" />
                                        <span className="absolute top-0 right-0 w-10 h-10 border-t-4 border-r-4 border-neon-green rounded-tr-2xl" />
                                        <span className="absolute bottom-0 left-0 w-10 h-10 border-b-4 border-l-4 border-neon-green rounded-bl-2xl" />
                                        <span className="absolute bottom-0 right-0 w-10 h-10 border-b-4 border-r-4 border-neon-green rounded-br-2xl" />
                                        {cameraLive && !busy && (
                                            <span className="absolute inset-x-3 h-0.5 bg-neon-green shadow-[0_0_12px_rgba(74,222,128,0.9)] motion-safe:animate-[gate-scan_2.4s_ease-in-out_infinite]" />
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* top bar: status + torch */}
                            <div className="absolute top-0 inset-x-0 p-3 flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-pure-black/50 backdrop-blur text-[10px] font-black uppercase tracking-widest text-pure-white">
                                    <span className={`w-2 h-2 rounded-full ${cameraLive ? 'bg-neon-green animate-pulse' : cameraError ? 'bg-red-500' : 'bg-amber-400'}`} />
                                    {cameraLive ? 'Ready to scan' : cameraError ? 'Camera off' : 'Starting camera…'}
                                </span>
                                {torch.isAvailable && cameraLive && (
                                    <button
                                        type="button"
                                        onClick={() => (torch.isOn ? torch.off() : torch.on())}
                                        aria-pressed={torch.isOn}
                                        aria-label={torch.isOn ? 'Turn the torch off' : 'Turn the torch on'}
                                        className={`w-11 h-11 rounded-full backdrop-blur flex items-center justify-center ${torch.isOn ? 'bg-amber-300 text-pure-black' : 'bg-pure-black/50 text-pure-white'}`}
                                    >
                                        {torch.isOn ? <ZapOff className="w-5 h-5" /> : <Zap className="w-5 h-5" />}
                                    </button>
                                )}
                            </div>

                            {/* hint */}
                            {!cameraError && (
                                <p className="absolute bottom-0 inset-x-0 p-4 text-center text-xs font-bold text-pure-white/90 bg-gradient-to-t from-pure-black/70 to-transparent">
                                    Hold the pass QR inside the frame
                                </p>
                            )}

                            {/* checking */}
                            {busy && (
                                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/70 backdrop-blur-sm" role="status">
                                    <div className="w-12 h-12 border-4 border-neon-green/20 border-t-neon-green rounded-full animate-spin" />
                                    <p className="text-xs font-black uppercase tracking-[0.3em] text-white">Checking pass…</p>
                                </div>
                            )}

                            {/* camera problem */}
                            {cameraError && (
                                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center bg-slate-950">
                                    <CameraOff className="w-10 h-10 text-slate-500" />
                                    <p className="text-sm font-medium text-slate-300 max-w-xs">{cameraError}</p>
                                    <div className="flex flex-wrap justify-center gap-2">
                                        <button type="button" onClick={retryCamera} className="px-5 py-3 rounded-xl bg-white/10 border border-white/10 text-white text-xs font-black uppercase tracking-widest hover:bg-white/20">
                                            Try again
                                        </button>
                                        <button type="button" onClick={() => switchMode('code')} className="px-5 py-3 rounded-xl bg-neon-green text-black text-xs font-black uppercase tracking-widest">
                                            Enter code
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Manual code */}
                    {mode === 'code' && (
                        <form onSubmit={submitCode} className="bg-slate-900 border border-white/10 rounded-[2rem] p-5 sm:p-8">
                            <label htmlFor="pass-code" className="block text-sm font-bold text-white">Pass code</label>
                            <p className="text-xs text-slate-500 font-medium mt-1 mb-4">
                                The {CODE_LENGTH}-character code under the QR on the player's pass.
                            </p>
                            <input
                                id="pass-code"
                                type="text"
                                inputMode="text"
                                autoComplete="off"
                                autoCorrect="off"
                                autoCapitalize="characters"
                                spellCheck={false}
                                autoFocus
                                maxLength={40}
                                value={manualCode}
                                onChange={(e) => setManualCode(e.target.value.toUpperCase())}
                                placeholder="E.G. 1A2B3C4D5E6F7A8"
                                aria-describedby="pass-code-count"
                                className="w-full bg-slate-950 border border-white/10 rounded-2xl py-4 px-4 text-center text-xl sm:text-2xl text-white font-mono tracking-[0.15em] focus:border-neon-green/60 focus:outline-none placeholder:text-slate-700 placeholder:text-base placeholder:tracking-widest"
                            />
                            <p id="pass-code-count" className={`mt-2 text-right text-[11px] font-bold tabular-nums ${typed.length === CODE_LENGTH || codeReady ? 'text-neon-green' : 'text-slate-500'}`}>
                                {Math.min(typed.length, 24)}/{typed.length > CODE_LENGTH ? 24 : CODE_LENGTH}
                            </p>
                            <button
                                type="submit"
                                disabled={busy || !codeReady}
                                className="mt-3 w-full py-4 rounded-2xl bg-neon-green text-black font-black uppercase tracking-widest text-xs disabled:opacity-40 transition-opacity"
                            >
                                {busy ? 'Checking…' : 'Check in'}
                            </button>
                        </form>
                    )}
                </div>

                <Arrivals
                    data={arrivals.data}
                    loading={arrivals.loading}
                    error={arrivals.error}
                    onRetry={loadArrivals}
                    busy={busy}
                    onCheckIn={(item) => checkIn(item._id)}
                />
            </div>

            <style>{`
                @keyframes gate-scan {
                    0%, 100% { top: 8%; }
                    50% { top: 92%; }
                }
            `}</style>
        </div>
    );
}
