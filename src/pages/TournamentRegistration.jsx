import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
    Trophy, User, Mail, Phone, ArrowLeft, ArrowRight, Check, CheckCircle, Plus, Trash2,
    Calendar, MapPin, Users, Shield, Lock, AlertTriangle, Pencil
} from 'lucide-react';
import Header from '../components/common/Header';
import Footer from '../components/common/Footer';
import Toast from '../components/ui/Toast';
import apiClient from '../utils/apiClient';
import { toTournament, inr, formatDay, formatTime, isOpen } from '../features/tournaments/tournamentUtils';
import SlotsMeter from '../features/tournaments/SlotsMeter';
import { useNow, shortLeft } from '../features/tournaments/Countdown';
import Jersey from '../features/tournaments/Jersey';

const STEPS = [
    { key: 'team', label: 'Team', hint: 'Name and captain' },
    { key: 'roster', label: 'Roster', hint: 'Build your squad' },
    { key: 'review', label: 'Review', hint: 'Confirm and pay' }
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneDigits = (p) => String(p || '').replace(/\D/g, '');

const readUser = () => {
    try { return JSON.parse(localStorage.getItem('user') || 'null'); } catch { return null; }
};

const initials = (name) => (name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('') || '?').toUpperCase();

const Field = ({ id, icon: Icon, label, error, inputRef, ...props }) => (
    <div>
        <label htmlFor={id} className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">{label}</label>
        <div className="relative">
            <Icon className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none ${error ? 'text-red-400' : 'text-slate-500'}`} />
            <input
                id={id}
                ref={inputRef}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `${id}-error` : undefined}
                className={`w-full bg-slate-950/50 border rounded-xl py-3.5 pl-11 pr-4 text-white placeholder-slate-600 focus:outline-none transition-colors font-medium ${error ? 'border-red-500/60 focus:border-red-400' : 'border-white/10 focus:border-neon-yellow/60'}`}
                {...props}
            />
        </div>
        {error && <p id={`${id}-error`} className="mt-1.5 ml-1 text-xs font-bold text-red-400">{error}</p>}
    </div>
);

const Stepper = ({ step, maxReached, onJump }) => (
    <ol className="grid grid-cols-3 gap-2" aria-label="Registration progress">
        {STEPS.map((s, i) => {
            const done = i < step;
            const current = i === step;
            const reachable = i <= maxReached && i !== step;
            return (
                <li key={s.key}>
                    <button
                        type="button"
                        onClick={() => reachable && onJump(i)}
                        disabled={!reachable}
                        aria-current={current ? 'step' : undefined}
                        className={`w-full text-left rounded-2xl border p-3 transition-colors ${current ? 'border-neon-yellow/50 bg-neon-yellow/10' : done ? 'border-white/10 bg-white/[0.04] hover:border-white/25' : 'border-white/5 bg-transparent'} disabled:cursor-default`}
                    >
                        <span className="flex items-center gap-2">
                            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black shrink-0 ${current ? 'bg-neon-yellow text-black' : done ? 'bg-neon-green text-black' : 'bg-white/10 text-slate-500'}`}>
                                {done ? <Check className="w-3.5 h-3.5" /> : i + 1}
                            </span>
                            <span className={`text-xs sm:text-sm font-black uppercase tracking-wider ${current ? 'text-white' : done ? 'text-slate-300' : 'text-slate-600'}`}>{s.label}</span>
                        </span>
                        <span className="hidden sm:block mt-1 ml-8 text-[11px] text-slate-500">{s.hint}</span>
                    </button>
                </li>
            );
        })}
    </ol>
);

const EventSummary = ({ t, compact }) => {
    const now = useNow(30000);
    const closesIn = t.deadline && t.deadline.getTime() > now ? shortLeft(t.deadline.getTime() - now) : null;
    if (compact) {
        return (
            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-900/70 p-3">
                <img src={t.image} alt="" className="w-14 h-14 rounded-xl object-cover shrink-0" />
                <div className="min-w-0 flex-1">
                    <p className="text-sm font-black text-white truncate">{t.name}</p>
                    <p className="text-[11px] text-slate-400 truncate">{formatDay(t.kickoff)} · {t.location}</p>
                    <p className="text-[11px] font-bold text-neon-yellow">{t.entryFee ? inr(t.entryFee) : 'Free entry'}{closesIn && isOpen(t) ? <span className="text-slate-500 font-medium"> · closes in {closesIn}</span> : null}</p>
                </div>
            </div>
        );
    }
    return (
        <div className="rounded-[2rem] border border-white/10 bg-slate-900/70 overflow-hidden">
            <div className="relative h-40">
                <img src={t.image} alt="" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900 to-transparent" />
                <span className="absolute top-4 left-4 px-2.5 py-1 rounded-lg bg-slate-950/80 border border-white/10 text-[10px] font-black uppercase tracking-wider text-neon-blue">{t.category} · {t.format}</span>
            </div>
            <div className="p-6 -mt-6 relative space-y-5">
                <h2 className="text-xl font-black italic uppercase leading-tight text-white">{t.name}</h2>
                <ul className="space-y-2 text-sm text-slate-300">
                    <li className="flex items-center gap-2"><Calendar className="w-4 h-4 text-neon-blue" />{formatDay(t.kickoff)}{t.kickoff ? `, ${formatTime(t.kickoff)}` : ''}</li>
                    <li className="flex items-center gap-2"><MapPin className="w-4 h-4 text-neon-pink" />{t.location}</li>
                    <li className="flex items-center gap-2"><Users className="w-4 h-4 text-neon-green" />{t.minPlayers === t.maxPlayers ? t.minPlayers : `${t.minPlayers}-${t.maxPlayers}`} players per squad</li>
                </ul>
                <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-2xl bg-white/[0.04] border border-white/5 p-3">
                        <p className="text-[9px] font-black uppercase tracking-widest text-slate-500">Prize pool</p>
                        <p className="text-lg font-black text-neon-yellow">{inr(t.prizePool)}</p>
                    </div>
                    <div className="rounded-2xl bg-white/[0.04] border border-white/5 p-3">
                        <p className="text-[9px] font-black uppercase tracking-widest text-slate-500">Entry fee</p>
                        <p className="text-lg font-black text-white">{t.entryFee ? inr(t.entryFee) : 'Free'}</p>
                    </div>
                </div>
                <SlotsMeter registered={t.registered} total={t.totalSlots} status={t.status} />
                {closesIn && isOpen(t) && <p className="text-xs font-bold text-slate-400">Registration closes in <span className="text-white">{closesIn}</span></p>}
            </div>
        </div>
    );
};

export default function TournamentRegistration() {
    const { id } = useParams();
    const navigate = useNavigate();
    const reduceMotion = useReducedMotion();
    const [toast, setToast] = useState({ message: null, type: 'info' });
    const [loading, setLoading] = useState(true);
    const [notFound, setNotFound] = useState(false);
    const [tournament, setTournament] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [step, setStep] = useState(0);
    const [maxReached, setMaxReached] = useState(0);
    const [errors, setErrors] = useState({});
    const [captainPlays, setCaptainPlays] = useState(true);
    const user = useMemo(readUser, []);
    const fieldRefs = useRef({});
    const headingRef = useRef(null);

    const [formData, setFormData] = useState(() => ({
        teamName: '',
        captainName: user ? [user.first_name, user.last_name].filter(Boolean).join(' ') : '',
        email: user?.email || '',
        phone: String(user?.mobileNumber || user?.phone || ''),
        players: ['', '', '', '', '']
    }));

    useEffect(() => {
        apiClient.get(`/tournaments/${id}`)
            .then((res) => {
                const data = res.data?.data;
                if (!res.data?.success || !data) { setNotFound(true); return; }
                const t = toTournament(data);
                const minPlayers = Number(data.minPlayers) || 5;
                const maxPlayers = Math.max(Number(data.maxPlayers) || 11, minPlayers);
                setTournament({ ...t, minPlayers, maxPlayers, teamSize: Number(data.teamSize) || minPlayers, isRegistrationOpen: data.isRegistrationOpen !== false });
                setFormData((prev) => ({ ...prev, players: Array(minPlayers).fill('') }));
            })
            .catch((err) => { console.error('Error fetching tournament:', err); setNotFound(true); })
            .finally(() => setLoading(false));
    }, [id]);

    // The captain fills slot 1 of the roster while "captain plays" is on
    useEffect(() => {
        if (!captainPlays) return;
        setFormData((prev) => (prev.players[0] === prev.captainName ? prev : { ...prev, players: [prev.captainName, ...prev.players.slice(1)] }));
    }, [captainPlays, formData.captainName, tournament]);

    // Move focus to the step heading when the step changes, for keyboard and screen reader users
    const firstRender = useRef(true);
    useEffect(() => {
        if (firstRender.current) { firstRender.current = false; return; }
        headingRef.current?.focus();
    }, [step]);

    const update = (field, value) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
        if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
    };

    const handlePlayerChange = (index, value) => {
        if (index === 0 && captainPlays) setCaptainPlays(false);
        setFormData((prev) => ({ ...prev, players: prev.players.map((p, i) => (i === index ? value : p)) }));
        if (errors[`player${index}`] || errors.roster) setErrors((prev) => ({ ...prev, [`player${index}`]: undefined, roster: undefined }));
    };

    const addPlayer = () => {
        if (formData.players.length >= tournament.maxPlayers) return;
        setFormData((prev) => ({ ...prev, players: [...prev.players, ''] }));
        setTimeout(() => fieldRefs.current[`player${formData.players.length}`]?.focus(), 30);
    };

    const removePlayer = (index) => {
        if (formData.players.length <= tournament.minPlayers) return;
        setFormData((prev) => ({ ...prev, players: prev.players.filter((_, i) => i !== index) }));
    };

    const validate = (which) => {
        const e = {};
        if (which === 0) {
            if (!formData.teamName.trim()) e.teamName = 'Give your team a name.';
            if (!formData.captainName.trim()) e.captainName = 'Who is the captain?';
            if (!EMAIL_RE.test(formData.email.trim())) e.email = 'Enter a valid email address.';
            const digits = phoneDigits(formData.phone);
            if (digits.length < 10 || digits.length > 13) e.phone = 'Enter a 10-digit phone number.';
        }
        if (which === 1) {
            const seen = new Map();
            formData.players.forEach((p, i) => {
                const name = p.trim();
                if (!name) { e[`player${i}`] = 'Add a name or remove this slot.'; return; }
                const key = name.toLowerCase();
                if (seen.has(key)) e[`player${i}`] = `Same name as player ${seen.get(key) + 1}.`;
                else seen.set(key, i);
            });
        }
        return e;
    };

    const goTo = (target) => {
        // Moving forward checks every step in between
        for (let s = step; s < target; s += 1) {
            const e = validate(s);
            if (Object.keys(e).length) {
                setErrors(e);
                setStep(s);
                const first = Object.keys(e)[0];
                setTimeout(() => fieldRefs.current[first]?.focus(), 50);
                return;
            }
        }
        setErrors({});
        setStep(target);
        setMaxReached((m) => Math.max(m, target));
    };

    const loadRazorpay = () => new Promise((resolve) => {
        if (window.Razorpay) return resolve(true);
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.body.appendChild(script);
    });

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (step < STEPS.length - 1) { goTo(step + 1); return; }
        for (const s of [0, 1]) {
            if (Object.keys(validate(s)).length) { goTo(2); return; }
        }
        if (!tournament.isRegistrationOpen) {
            setToast({ message: tournament.closedReason || 'Registration is closed.', type: 'error' });
            return;
        }

        const finish = (message) => {
            setToast({ message, type: 'success' });
            setTimeout(() => navigate('/bookings'), 1800);
        };

        setSubmitting(true);
        try {
            const res = await apiClient.post(`/tournaments/${id}/register`, {
                teamName: formData.teamName.trim(),
                captainName: formData.captainName.trim(),
                email: formData.email.trim(),
                contactNumber: formData.phone.trim(),
                players: formData.players.map((p) => p.trim())
            });
            const result = res.data;

            if (!result.requiresPayment) {
                finish('Registration successful! See you on the field.');
                setSubmitting(false);
                return;
            }

            // Paid event: collect the entry fee, then confirm the registration server-side
            const sdkLoaded = await loadRazorpay();
            if (!sdkLoaded) {
                setToast({ message: 'Payment gateway failed to load. Check your connection and try again.', type: 'error' });
                setSubmitting(false);
                return;
            }

            const rzp = new window.Razorpay({
                key: process.env.REACT_APP_RAZORPAY_KEY_ID,
                amount: result.order.amount,
                currency: result.order.currency || 'INR',
                name: 'Arena Pro Elite',
                description: `Tournament entry: ${tournament.name}`,
                order_id: result.order.id,
                prefill: { name: formData.captainName, email: formData.email, contact: formData.phone },
                theme: { color: '#FFE600' },
                handler: async (response) => {
                    try {
                        const verify = await apiClient.post('/tournaments/registrations/verify', {
                            razorpay_order_id: response.razorpay_order_id,
                            razorpay_payment_id: response.razorpay_payment_id,
                            razorpay_signature: response.razorpay_signature
                        });
                        finish(verify.data?.message || 'Payment received. Your team is registered!');
                    } catch (err) {
                        setToast({ message: err.response?.data?.message || 'Could not verify the payment. If money was deducted, contact support.', type: 'error' });
                    } finally {
                        setSubmitting(false);
                    }
                },
                modal: {
                    ondismiss: () => {
                        setSubmitting(false);
                        setToast({ message: `Payment cancelled. Your spot is held for ${result.holdMinutes || 15} minutes. Submit again to retry.`, type: 'info' });
                    }
                }
            });
            rzp.on('payment.failed', (resp) => {
                setToast({ message: resp?.error?.description || 'Payment failed. Please try again.', type: 'error' });
            });
            rzp.open();
        } catch (error) {
            console.error('Registration error:', error);
            const status = error.response?.status;
            setToast({ message: status === 401 ? 'Please log in to register your team.' : (error.response?.data?.message || 'Failed to connect to server'), type: 'error' });
            setSubmitting(false);
        }
    };

    const slide = reduceMotion
        ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
        : { initial: { opacity: 0, x: 24 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -24 } };

    const shell = (children) => (
        <div className="min-h-screen bg-slate-950 text-white font-sans selection:bg-neon-yellow selection:text-black overflow-x-clip">
            <div className="fixed inset-0 pointer-events-none">
                <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-neon-yellow/5 rounded-full blur-[120px]" />
                <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-neon-orange/5 rounded-full blur-[100px]" />
            </div>
            <Header />
            <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
                <button type="button" onClick={() => navigate('/tournaments')} className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors mb-6 font-medium group">
                    <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> Back to tournaments
                </button>
                {children}
            </main>
            <Footer />
            <Toast message={toast.message} type={toast.type} onClose={() => setToast({ ...toast, message: null })} />
        </div>
    );

    if (loading) {
        return shell(
            <div className="grid lg:grid-cols-[1fr_340px] gap-8">
                <div className="space-y-4"><div className="h-20 rounded-2xl bg-white/[0.05] animate-pulse" /><div className="h-96 rounded-[2rem] bg-white/[0.05] animate-pulse" /></div>
                <div className="hidden lg:block h-[480px] rounded-[2rem] bg-white/[0.05] animate-pulse" />
            </div>
        );
    }

    if (notFound || !tournament) {
        return shell(
            <div className="max-w-md mx-auto text-center py-20">
                <Trophy className="w-12 h-12 mx-auto mb-4 text-slate-700" />
                <h1 className="text-2xl font-black">Tournament not found</h1>
                <p className="text-slate-400 mt-2">It may have been removed. Pick another event to enter.</p>
                <Link to="/tournaments" className="inline-block mt-6 px-6 py-3 rounded-xl bg-white text-black font-black uppercase text-sm">Browse tournaments</Link>
            </div>
        );
    }

    const t = tournament;
    const count = formData.players.length;
    const filled = formData.players.filter((p) => p.trim()).length;
    const closed = !t.isRegistrationOpen;

    return shell(
        <div className="grid lg:grid-cols-[1fr_340px] gap-8 items-start">
            <div className="min-w-0 space-y-5">
                <div className="lg:hidden"><EventSummary t={t} compact /></div>

                {closed && (
                    <p className="flex items-start gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-bold text-red-300">
                        <AlertTriangle className="w-5 h-5 shrink-0" />{t.closedReason || 'Registration is closed for this tournament.'}
                    </p>
                )}

                <Stepper step={step} maxReached={maxReached} onJump={goTo} />

                <form
                    onSubmit={handleSubmit}
                    onKeyDown={(e) => {
                        // Enter in a field on an earlier step moves to the next step (those steps have no submit button)
                        if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox' && step < STEPS.length - 1) {
                            e.preventDefault();
                            goTo(step + 1);
                        }
                    }}
                    noValidate
className="relative bg-slate-900/80 backdrop-blur-xl border border-white/10 rounded-[2rem] p-5 sm:p-8 overflow-hidden">
                    <div className="absolute top-0 left-0 h-1 bg-gradient-to-r from-neon-yellow via-orange-500 to-red-500 transition-[width] duration-500" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />

                    <AnimatePresence mode="wait" initial={false}>
                        <motion.div key={step} {...slide} transition={{ duration: 0.22, ease: 'easeOut' }}>
                            {step === 0 && (
                                <div className="space-y-6">
                                    <div className="flex items-center gap-4">
                                        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-neon-yellow to-orange-600 flex items-center justify-center text-black text-xl font-black shrink-0 shadow-[0_0_30px_rgba(250,204,21,0.25)]" aria-hidden>
                                            {formData.teamName.trim() ? initials(formData.teamName) : <Shield className="w-7 h-7" />}
                                        </div>
                                        <div>
                                            <h1 ref={headingRef} tabIndex={-1} className="text-2xl sm:text-3xl font-black italic uppercase tracking-tight focus:outline-none">Name your team</h1>
                                            <p className="text-sm text-slate-400">The organiser contacts the captain about fixtures.</p>
                                        </div>
                                    </div>
                                    <Field id="teamName" icon={Trophy} label="Team name" placeholder="e.g. Thunder Strikers" value={formData.teamName} onChange={(e) => update('teamName', e.target.value)} error={errors.teamName} inputRef={(el) => { fieldRefs.current.teamName = el; }} maxLength={40} autoComplete="off" />
                                    <div className="grid sm:grid-cols-2 gap-4">
                                        <Field id="captainName" icon={User} label="Captain" placeholder="Captain's full name" value={formData.captainName} onChange={(e) => update('captainName', e.target.value)} error={errors.captainName} inputRef={(el) => { fieldRefs.current.captainName = el; }} autoComplete="name" />
                                        <Field id="phone" icon={Phone} label="Captain's phone" type="tel" inputMode="tel" placeholder="98765 43210" value={formData.phone} onChange={(e) => update('phone', e.target.value)} error={errors.phone} inputRef={(el) => { fieldRefs.current.phone = el; }} autoComplete="tel" />
                                    </div>
                                    <Field id="email" icon={Mail} label="Captain's email" type="email" placeholder="captain@team.com" value={formData.email} onChange={(e) => update('email', e.target.value)} error={errors.email} inputRef={(el) => { fieldRefs.current.email = el; }} autoComplete="email" />
                                </div>
                            )}

                            {step === 1 && (
                                <div className="space-y-5">
                                    <div className="flex flex-wrap items-end justify-between gap-3">
                                        <div>
                                            <h1 ref={headingRef} tabIndex={-1} className="text-2xl sm:text-3xl font-black italic uppercase tracking-tight focus:outline-none">Build your squad</h1>
                                            <p className="text-sm text-slate-400">
                                                {t.minPlayers === t.maxPlayers ? `Exactly ${t.minPlayers} players.` : `${t.minPlayers} to ${t.maxPlayers} players.`} The first {Math.min(t.teamSize, count)} start, the rest are subs.
                                            </p>
                                        </div>
                                        <p className="text-sm font-black tabular-nums" aria-live="polite">{filled}<span className="text-slate-500">/{count} named</span></p>
                                    </div>

                                    <div className="flex gap-[3px] h-2" aria-hidden>
                                        {Array.from({ length: t.maxPlayers }, (_, i) => (
                                            <span key={i} className={`flex-1 rounded-sm ${i < count ? (formData.players[i]?.trim() ? (i < t.teamSize ? 'bg-neon-yellow' : 'bg-neon-blue') : 'bg-white/20') : 'bg-white/[0.06]'}`} />
                                        ))}
                                    </div>

                                    <label className="flex items-center gap-3 text-sm text-slate-300 cursor-pointer select-none w-fit">
                                        <input type="checkbox" checked={captainPlays} onChange={(e) => setCaptainPlays(e.target.checked)} className="w-4 h-4 accent-yellow-400" />
                                        Captain plays (fills slot 1)
                                    </label>

                                    <ul className="space-y-2.5">
                                        {formData.players.map((player, index) => {
                                            const starter = index < t.teamSize;
                                            const err = errors[`player${index}`];
                                            return (
                                                <li key={index}>
                                                    <div className="flex items-center gap-2.5">
                                                        <span key={player.trim() ? 'kit-on' : 'kit-off'} className="shrink-0 motion-safe:[animation:jersey-pop_0.45s_cubic-bezier(0.22,1,0.36,1)]">
                                                            <Jersey number={index + 1} kind={starter ? 'starter' : 'sub'} filled={Boolean(player.trim())} captain={index === 0 && captainPlays} className="w-11 h-11" />
                                                        </span>
                                                        <label htmlFor={`player${index}`} className="sr-only">Player {index + 1} ({starter ? 'starter' : 'sub'})</label>
                                                        <input
                                                            id={`player${index}`}
                                                            ref={(el) => { fieldRefs.current[`player${index}`] = el; }}
                                                            type="text"
                                                            value={player}
                                                            onChange={(e) => handlePlayerChange(index, e.target.value)}
                                                            placeholder={`${starter ? 'Starter' : 'Sub'} ${index + 1}`}
                                                            aria-invalid={Boolean(err)}
                                                            aria-describedby={err ? `player${index}-error` : undefined}
                                                            autoComplete="off"
                                                            className={`flex-1 min-w-0 bg-slate-950/50 border rounded-xl px-4 py-3 text-white text-sm focus:outline-none transition-colors ${err ? 'border-red-500/60' : 'border-white/10 focus:border-neon-blue/60'}`}
                                                        />
                                                        <span className={`hidden sm:inline text-[9px] font-black uppercase tracking-widest w-14 text-center ${starter ? 'text-slate-500' : 'text-neon-blue/70'}`}>{starter ? 'Starter' : 'Sub'}</span>
                                                        <button
                                                            type="button"
                                                            onClick={() => removePlayer(index)}
                                                            disabled={count <= t.minPlayers}
                                                            aria-label={`Remove player ${index + 1}`}
                                                            className="p-3 rounded-xl border border-white/5 bg-white/5 text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-25 disabled:hover:text-slate-500 disabled:hover:bg-white/5 disabled:cursor-not-allowed"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                    {err && <p id={`player${index}-error`} className="mt-1 ml-12 text-xs font-bold text-red-400">{err}</p>}
                                                </li>
                                            );
                                        })}
                                    </ul>

                                    {count < t.maxPlayers ? (
                                        <button type="button" onClick={addPlayer} className="w-full py-3 border border-dashed border-white/20 rounded-xl text-slate-400 hover:text-neon-blue hover:border-neon-blue/40 transition-colors text-sm font-bold flex items-center justify-center gap-2">
                                            <Plus className="w-4 h-4" /> Add {count >= t.teamSize ? 'a sub' : 'a player'} <span className="text-slate-600">({t.maxPlayers - count} more allowed)</span>
                                        </button>
                                    ) : (
                                        <p className="text-center text-xs text-slate-500">Squad is at the {t.maxPlayers}-player limit.</p>
                                    )}
                                </div>
                            )}

                            {step === 2 && (
                                <div className="space-y-6">
                                    <div>
                                        <h1 ref={headingRef} tabIndex={-1} className="text-2xl sm:text-3xl font-black italic uppercase tracking-tight focus:outline-none">Review and confirm</h1>
                                        <p className="text-sm text-slate-400">Check everything before you lock your slot.</p>
                                    </div>

                                    <section className="rounded-2xl border border-white/10 bg-slate-950/40 p-4 sm:p-5">
                                        <div className="flex items-center justify-between gap-3 mb-4">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-neon-yellow to-orange-600 flex items-center justify-center text-black font-black shrink-0" aria-hidden>{initials(formData.teamName)}</span>
                                                <div className="min-w-0">
                                                    <p className="text-lg font-black text-white truncate">{formData.teamName}</p>
                                                    <p className="text-xs text-slate-400 truncate">Captain {formData.captainName}</p>
                                                </div>
                                            </div>
                                            <button type="button" onClick={() => goTo(0)} className="shrink-0 flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-white"><Pencil className="w-3.5 h-3.5" />Edit</button>
                                        </div>
                                        <dl className="grid sm:grid-cols-2 gap-3 text-sm">
                                            <div className="min-w-0"><dt className="text-[10px] font-black uppercase tracking-widest text-slate-500">Email</dt><dd className="text-slate-200 truncate">{formData.email}</dd></div>
                                            <div><dt className="text-[10px] font-black uppercase tracking-widest text-slate-500">Phone</dt><dd className="text-slate-200">{formData.phone}</dd></div>
                                        </dl>
                                    </section>

                                    <section className="rounded-2xl border border-white/10 bg-slate-950/40 p-4 sm:p-5">
                                        <div className="flex items-center justify-between mb-3">
                                            <h2 className="text-[10px] font-black uppercase tracking-widest text-slate-500">Squad · {count} players</h2>
                                            <button type="button" onClick={() => goTo(1)} className="flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-white"><Pencil className="w-3.5 h-3.5" />Edit</button>
                                        </div>
                                        <ul className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
                                            {formData.players.map((p, i) => {
                                                const starter = i < t.teamSize;
                                                return (
                                                    <li
                                                        key={i}
                                                        className={`group rounded-2xl border px-2 pt-3 pb-2.5 text-center motion-safe:[animation:jersey-in_0.45s_cubic-bezier(0.22,1,0.36,1)_backwards] ${starter ? 'border-neon-yellow/20 bg-gradient-to-b from-neon-yellow/[0.08] to-transparent' : 'border-neon-blue/20 bg-gradient-to-b from-neon-blue/[0.08] to-transparent'}`}
                                                        style={{ animationDelay: `${Math.min(i, 10) * 45}ms` }}
                                                    >
                                                        <Jersey number={i + 1} name={p} kind={starter ? 'starter' : 'sub'} captain={i === 0 && captainPlays} className="w-full max-w-[84px] mx-auto aspect-square drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)] transition-transform duration-300 group-hover:-translate-y-1 group-hover:-rotate-3" />
                                                        <p className="mt-1.5 text-xs font-bold text-white truncate">{p}{i === 0 && captainPlays ? ' (C)' : ''}</p>
                                                        <p className={`text-[9px] font-black uppercase tracking-widest ${starter ? 'text-neon-yellow/80' : 'text-neon-blue/80'}`}>{starter ? 'Starter' : 'Sub'}</p>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    </section>

                                    <div className="rounded-2xl border border-neon-yellow/20 bg-neon-yellow/[0.04] p-4 sm:p-5 space-y-2 text-sm">
                                        <div className="flex justify-between"><span className="text-slate-400">Entry fee</span><span className="text-white font-bold">{t.entryFee ? inr(t.entryFee) : 'Free'}</span></div>
                                        <div className="flex justify-between"><span className="text-slate-400">Slots left</span><span className={`font-bold ${t.slotsLeft <= 2 ? 'text-neon-yellow' : 'text-white'}`}>{t.slotsLeft} of {t.totalSlots}</span></div>
                                        <div className="flex justify-between pt-2 border-t border-white/10"><span className="text-white font-black uppercase tracking-wider text-xs self-center">Total</span><span className="text-2xl font-black text-neon-yellow">{t.entryFee ? inr(t.entryFee) : 'Free'}</span></div>
                                        {t.entryFee > 0 && <p className="flex items-center gap-1.5 text-xs text-slate-500 pt-1"><Lock className="w-3.5 h-3.5" />Paid securely with Razorpay. Your slot is held for 15 minutes while you pay.</p>}
                                    </div>

                                    {!user && (
                                        <p className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-300">
                                            You need to be logged in to register. <Link to="/login" className="font-black text-neon-yellow hover:underline">Log in</Link>, then come back to this page.
                                        </p>
                                    )}
                                </div>
                            )}
                        </motion.div>
                    </AnimatePresence>

                    <div className="mt-8 pt-5 border-t border-white/10 flex items-center gap-3">
                        {step > 0 && (
                            <button type="button" onClick={() => goTo(step - 1)} className="px-5 py-3.5 rounded-xl border border-white/10 bg-white/5 text-slate-300 hover:text-white font-black uppercase tracking-widest text-xs flex items-center gap-2">
                                <ArrowLeft className="w-4 h-4" /> Back
                            </button>
                        )}
                        {step < STEPS.length - 1 ? (
                            // Distinct keys: if React reused this element as the submit button, the click that
                            // advances to Review would also submit the form
                            <button key="next" type="button" onClick={() => goTo(step + 1)} className="ml-auto px-6 py-3.5 rounded-xl bg-white text-black hover:bg-neon-yellow font-black uppercase tracking-widest text-xs flex items-center gap-2 transition-colors">
                                Next: {STEPS[step + 1].label} <ArrowRight className="w-4 h-4" />
                            </button>
                        ) : (
                            <button
                                key="submit"
                                type="submit"
                                disabled={submitting || closed}
                                className="ml-auto flex-1 sm:flex-none px-6 sm:px-8 py-4 bg-gradient-to-r from-neon-yellow to-orange-500 rounded-xl font-black text-black uppercase tracking-wider text-sm shadow-lg hover:shadow-neon-yellow/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                                {closed ? 'Registration closed'
                                    : submitting ? 'Processing...'
                                        : <>{t.entryFee > 0 ? `Pay ${inr(t.entryFee)} & register` : 'Confirm registration'} <CheckCircle className="w-5 h-5" /></>}
                            </button>
                        )}
                    </div>
                </form>
            </div>

            <aside className="hidden lg:block sticky top-24">
                <EventSummary t={t} />
            </aside>
        </div>
    );
}
