import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
    Trophy, Calendar, MapPin, ArrowRight, Search, Users, Clock, GitBranch, X, Flame, Ticket, Swords, ScrollText, RotateCcw, Crown, Radio, Hourglass, Flag
} from 'lucide-react';
import { TypeAnimation } from 'react-type-animation';

import carbonFibrePattern from '../assets/images/common/carbon-fibre.png';
import Header from '../components/common/Header';
import Footer from '../components/common/Footer';
import TiltCard from '../components/fx/TiltCard';
import CountUp from '../components/fx/CountUp';
import apiClient from '../utils/apiClient';
import {
    toTournament, isOpen, STATUS_STYLE, inr, formatDay, formatTime, bracketRounds
} from '../features/tournaments/tournamentUtils';
import Countdown, { useNow, shortLeft } from '../features/tournaments/Countdown';
import SlotsMeter from '../features/tournaments/SlotsMeter';
import BracketPreview from '../features/tournaments/BracketPreview';
import LiveBracket from '../features/tournaments/LiveBracket';
import { teamJourney, matchNumber, playedCount } from '../features/tournaments/bracketUtils';
import Lazy3D from '../components/fx/Lazy3D';

const loadTrophy = () => import('../features/tournaments/TrophyScene');

// Shown instead of the 3D trophy with reduced motion or no WebGL, and while it loads
const TrophyStill = () => (
    <div className="absolute inset-0 flex items-center justify-center" aria-hidden>
        <div className="relative w-56 h-56 rounded-full bg-gradient-to-b from-neon-yellow/15 to-transparent border border-neon-yellow/20 flex items-center justify-center">
            <Trophy className="w-28 h-28 text-neon-yellow drop-shadow-[0_0_30px_rgba(250,204,21,0.55)]" strokeWidth={1.25} />
        </div>
    </div>
);

const reveal = (index = 0) => ({
    initial: { opacity: 0, y: 24 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: '0px 0px -40px 0px' },
    transition: { duration: 0.5, delay: Math.min(index, 5) * 0.06, ease: 'easeOut' }
});

const StatusChip = ({ status, className = '' }) => {
    const s = STATUS_STYLE[status] || STATUS_STYLE.Closed;
    return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border backdrop-blur-md text-[10px] font-black uppercase tracking-wider ${s.chip} ${className}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
            {status}
        </span>
    );
};

/** One line saying what happens next: registration closing, kick-off, or that it's over. */
const NextUp = ({ t, journey }) => {
    const now = useNow(30000);
    let icon = Clock, text, tone = 'text-slate-400';
    if (journey && journey.state === 'champion') {
        text = <>Your team, <b className="text-white">{journey.team.name}</b>, won it!</>;
        icon = Crown;
        tone = 'text-neon-yellow';
    } else if (journey && journey.state === 'next') {
        text = <>Your next match: <b className="text-white">v {journey.opponent.name}</b> · {journey.round}</>;
        icon = Swords;
        tone = 'text-neon-blue';
    } else if (journey && journey.state === 'waiting') {
        text = <>You're through{journey.round ? <> to the <b className="text-white">{journey.round}</b></> : ''}. Waiting for your opponent.</>;
        icon = Hourglass;
        tone = 'text-neon-blue';
    } else if (journey && journey.state === 'out' && !t.champion) {
        text = <>Your team went out in the {journey.round}</>;
        icon = Flag;
    } else if (t.champion) {
        text = <>Won by <b className="text-white">{t.champion.name}</b></>;
        icon = Crown;
        tone = 'text-neon-yellow';
    } else if (t.status === 'Live') {
        const total = t.bracket ? t.bracket.matches.filter((m) => !m.bye).length : 0;
        text = <>Underway: <b className="text-white tabular-nums">{playedCount(t.bracket)} of {total}</b> matches played</>;
        icon = Radio;
        tone = 'text-neon-pink';
    } else if (t.status === 'Completed') {
        text = `Played ${formatDay(t.kickoff)}`;
        icon = Trophy;
    } else if (isOpen(t) && t.deadline && t.deadline.getTime() > now) {
        text = <>Registration closes in <b className="text-white tabular-nums">{shortLeft(t.deadline.getTime() - now)}</b></>;
        tone = t.status === 'Filling Fast' ? 'text-neon-yellow' : 'text-slate-300';
    } else if (t.kickoff && t.kickoff.getTime() > now) {
        text = <>Kick-off in <b className="text-white tabular-nums">{shortLeft(t.kickoff.getTime() - now)}</b></>;
        icon = Swords;
    } else {
        text = t.closedReason || 'Registration closed';
    }
    const Icon = icon;
    return <p className={`flex items-center gap-2 text-xs font-bold ${tone}`}><Icon className="w-3.5 h-3.5 shrink-0" />{text}</p>;
};

const ctaLabel = (t) => ({
    Housefull: 'Tournament full', Completed: 'Event ended', Closed: t.bracket ? 'Draw made' : 'Registration closed', Live: 'Underway'
}[t.status]);

const squadText = (t) => {
    if (!t.minPlayers && !t.maxPlayers) return null;
    return t.minPlayers === t.maxPlayers || !t.maxPlayers ? `${t.minPlayers || t.maxPlayers} players` : `${t.minPlayers}–${t.maxPlayers} players`;
};

/** Back of a tournament card: prizes and the rules that come from the event's own settings. */
const CardBack = ({ t, closed, backRef, onBack, onRegister }) => {
    const rounds = bracketRounds(t.totalSlots);
    const multiple = t.entryFee > 0 ? Math.floor(t.prizePool / t.entryFee) : 0;
    const squad = squadText(t);
    const rules = [
        [Swords, `${t.format} matches${squad ? `, squads of ${squad}` : ''}`],
        [GitBranch, t.totalSlots > 16
            ? `${t.totalSlots} squads: groups first, then a round of 16 knockout`
            : `Knockout bracket for ${t.totalSlots} squads, ${rounds} rounds to the final. Lose once and you're out`],
        [Ticket, t.entryFee ? `${inr(t.entryFee)} entry per squad, paid online when you register` : 'Free entry, no payment needed'],
        [Clock, t.deadline ? `Registration closes ${formatDay(t.deadline)}, ${formatTime(t.deadline)}` : 'Registration deadline set by the organiser'],
        [MapPin, `Kick-off ${formatDay(t.kickoff)}${t.kickoff ? `, ${formatTime(t.kickoff)}` : ''} at ${t.location}`]
    ];

    return (
        <div className="relative h-full flex flex-col p-5 gap-4">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-[10px] font-black uppercase tracking-[0.25em] text-neon-yellow">Rules &amp; prizes</p>
                    <h3 className="mt-1 text-lg font-black text-white leading-tight line-clamp-2">{t.name}</h3>
                </div>
                <button
                    ref={backRef}
                    type="button"
                    onClick={onBack}
                    aria-label="Back to event card"
                    className="shrink-0 p-2.5 rounded-xl border border-white/10 bg-white/5 text-slate-300 hover:text-white hover:border-white/30 transition-colors"
                >
                    <RotateCcw className="w-4 h-4" />
                </button>
            </div>

            <div className="rounded-2xl border border-neon-yellow/25 bg-gradient-to-br from-neon-yellow/[0.12] to-transparent p-4 flex items-center gap-4">
                <span className="w-12 h-12 rounded-2xl bg-neon-yellow/15 border border-neon-yellow/30 flex items-center justify-center shrink-0">
                    <Trophy className="w-6 h-6 text-neon-yellow drop-shadow-[0_0_10px_rgba(250,204,21,0.6)]" />
                </span>
                <div className="min-w-0">
                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Champion takes</p>
                    <p className="text-2xl font-black text-neon-yellow tabular-nums">{inr(t.prizePool)}</p>
                    {multiple > 1 && <p className="text-[11px] text-slate-400">{multiple}× the entry fee</p>}
                </div>
            </div>

            <ul className="space-y-2.5 text-xs text-slate-300">
                {rules.map(([Icon, text]) => (
                    <li key={text} className="flex gap-2.5"><Icon className="w-3.5 h-3.5 mt-0.5 shrink-0 text-neon-blue" /><span>{text}</span></li>
                ))}
            </ul>

            <button
                type="button"
                onClick={() => onRegister(t.id)}
                disabled={closed}
                className={`mt-auto w-full py-3 rounded-xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all ${closed
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    : 'bg-white text-black hover:bg-neon-green active:scale-[0.98]'}`}
            >
                {closed ? ctaLabel(t) : <>Register <ArrowRight className="w-4 h-4" /></>}
            </button>
        </div>
    );
};

const TournamentCard = ({ t, index, onRegister, onBracket, journey }) => {
    const closed = !isOpen(t);
    const [flipped, setFlipped] = useState(false);
    const flipRef = useRef(null);
    const backRef = useRef(null);
    const touched = useRef(false);

    // Keep keyboard focus on the visible face after each flip
    useEffect(() => {
        if (!touched.current) return;
        (flipped ? backRef : flipRef).current?.focus({ preventScroll: true });
    }, [flipped]);
    const flip = (next) => { touched.current = true; setFlipped(next); };

    const face = 'h-full rounded-[1.75rem] overflow-hidden border bg-slate-900/60 backdrop-blur-md [grid-area:1/1] [backface-visibility:hidden] [-webkit-backface-visibility:hidden]';

    return (
        <motion.div {...reveal(index)} className="h-full">
            <TiltCard max={flipped ? 0 : 5} scale={flipped ? 1 : 1.012} radius="1.75rem" className="h-full">
                <div className="h-full" style={{ perspective: 1600 }}>
                    <div
                        className="grid h-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                        style={{ transformStyle: 'preserve-3d', transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)' }}
                    >
                <article
                    inert={flipped}
                    aria-hidden={flipped || undefined}
                    className={`group ${face} flex flex-col transition-colors ${closed ? 'border-white/5' : 'border-white/10 hover:border-neon-green/30 hover:shadow-[0_0_30px_rgba(57,255,20,0.08)]'}`}
                >
                    <div className="relative h-44 overflow-hidden">
                        <img src={t.image} alt="" loading="lazy" className={`w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 ${t.status === 'Completed' ? 'grayscale opacity-60' : ''}`} />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-transparent" />
                        <StatusChip status={t.status} className="absolute top-4 right-4" />
                        <span className="absolute top-4 left-4 px-2.5 py-1 rounded-lg bg-slate-950/70 border border-white/10 text-[10px] font-black uppercase tracking-wider text-neon-blue backdrop-blur-md">{t.category}</span>
                        <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-3">
                            <div>
                                <p className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400">Prize pool</p>
                                <p className="text-2xl font-black text-neon-yellow tabular-nums drop-shadow-[0_0_12px_rgba(250,204,21,0.35)]">{inr(t.prizePool)}</p>
                            </div>
                            <span className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/10 text-[10px] font-black text-white">{t.format}</span>
                        </div>
                    </div>

                    <div className="p-5 flex flex-col gap-4 flex-1">
                        <div>
                            <h3 className="text-xl font-black text-white leading-tight line-clamp-2">{t.name}</h3>
                            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
                                <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5 text-neon-blue" />{formatDay(t.kickoff)}{t.kickoff ? `, ${formatTime(t.kickoff)}` : ''}</span>
                                <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-neon-pink" />{t.location}</span>
                            </div>
                        </div>

                        <SlotsMeter registered={t.registered} total={t.totalSlots} status={t.status} />
                        <NextUp t={t} journey={journey} />

                        <div className="mt-auto pt-4 border-t border-white/5 flex items-center gap-2">
                            <div className="mr-auto">
                                <p className="text-[9px] font-black uppercase tracking-widest text-slate-500">Entry</p>
                                <p className="text-sm font-black text-white">{t.entryFee ? inr(t.entryFee) : 'Free'}</p>
                            </div>
                            <button
                                ref={flipRef}
                                type="button"
                                onClick={() => flip(true)}
                                aria-label={`Rules and prizes for ${t.name}`}
                                title="Rules & prizes"
                                className="group/flip p-3 rounded-xl border border-white/10 bg-white/5 text-slate-300 hover:text-neon-yellow hover:border-neon-yellow/40 transition-colors"
                            >
                                <ScrollText className="w-4 h-4 transition-transform duration-300 group-hover/flip:-rotate-12" />
                            </button>
                            <button
                                type="button"
                                onClick={() => onBracket(t)}
                                aria-label={t.bracket ? `Bracket for ${t.name}` : `Preview bracket for ${t.name}`}
                                title={t.bracket ? 'Bracket' : 'Bracket preview'}
                                className={`relative p-3 rounded-xl border transition-colors ${t.bracket
                                    ? 'border-neon-green/40 bg-neon-green/10 text-neon-green hover:border-neon-green/70'
                                    : 'border-white/10 bg-white/5 text-slate-300 hover:text-white hover:border-white/30'}`}
                            >
                                <GitBranch className="w-4 h-4" />
                                {journey && journey.state === 'next' && <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-neon-blue ring-2 ring-slate-900 animate-pulse" aria-hidden />}
                            </button>
                            <button
                                type="button"
                                onClick={() => onRegister(t.id)}
                                disabled={closed}
                                className={`px-4 py-3 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 transition-all ${closed
                                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                    : 'bg-white text-black hover:bg-neon-green active:scale-[0.97]'}`}
                            >
                                {closed ? ctaLabel(t) : <>Register <ArrowRight className="w-4 h-4" /></>}
                            </button>
                        </div>
                    </div>
                </article>

                <section
                    inert={!flipped}
                    aria-hidden={!flipped || undefined}
                    aria-label={`Rules and prizes for ${t.name}`}
                    onKeyDown={(e) => { if (e.key === 'Escape') flip(false); }}
                    className={`${face} relative border-neon-yellow/25 shadow-[0_0_40px_rgba(250,204,21,0.08)]`}
                    style={{ transform: 'rotateY(180deg)' }}
                >
                    <div className="absolute -top-16 -right-16 w-48 h-48 bg-neon-yellow/10 rounded-full blur-3xl pointer-events-none" />
                    <CardBack t={t} closed={closed} backRef={backRef} onBack={() => flip(false)} onRegister={onRegister} />
                </section>
                    </div>
                </div>
            </TiltCard>
        </motion.div>
    );
};

const FeaturedBanner = ({ t, onRegister, onBracket }) => {
    const now = useNow(60000);
    const regOpen = isOpen(t) && t.deadline && t.deadline.getTime() > now;
    const target = regOpen ? t.deadline : t.kickoff;
    const upcoming = target && target.getTime() > now;

    return (
        <motion.section
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2, ease: 'easeOut' }}
            aria-label={`Featured event: ${t.name}`}
            className="relative rounded-[2.5rem] border border-white/10 bg-slate-900/70 overflow-hidden shadow-2xl"
        >
            <div className="absolute -top-32 -right-32 w-96 h-96 bg-neon-yellow/10 rounded-full blur-[100px] pointer-events-none" />
            <div className="grid lg:grid-cols-[1.15fr_1fr]">
                <div className="relative min-h-[300px] lg:min-h-[460px]">
                    <img src={t.image} alt="" className="absolute inset-0 w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/50 to-slate-950/10 lg:bg-gradient-to-r lg:from-transparent lg:via-slate-950/20 lg:to-slate-900" />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-transparent" />
                    <div className="absolute top-5 left-5 flex flex-wrap gap-2">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-neon-yellow text-black text-[10px] font-black uppercase tracking-widest"><Flame className="w-3 h-3" />Featured</span>
                        <StatusChip status={t.status} />
                    </div>
                    <div className="absolute bottom-6 left-6 right-6">
                        <p className="text-neon-blue text-[11px] font-black uppercase tracking-[0.25em] mb-2">{t.category} · {t.format}</p>
                        <h2 className="text-3xl sm:text-5xl font-black italic uppercase leading-[0.95] tracking-tight text-white break-words">{t.name}</h2>
                        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-300">
                            <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4 text-neon-blue" />{formatDay(t.kickoff)}{t.kickoff ? `, ${formatTime(t.kickoff)}` : ''}</span>
                            <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4 text-neon-pink" />{t.location}</span>
                        </div>
                    </div>
                </div>

                <div className="relative p-6 sm:p-8 flex flex-col gap-6">
                    <div>
                        <p className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-500 mb-3">
                            {!upcoming ? 'Status' : regOpen ? 'Registration closes in' : 'Kick-off in'}
                        </p>
                        {upcoming
                            ? <Countdown target={target} accent={regOpen ? 'text-neon-yellow' : 'text-neon-blue'} />
                            : <p className="text-lg font-black text-slate-300">{t.closedReason || 'This event has ended.'}</p>}
                        {regOpen && <p className="mt-2 text-xs text-slate-500">Deadline {formatDay(t.deadline)}, {formatTime(t.deadline)}</p>}
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                        {[['Prize pool', inr(t.prizePool), 'text-neon-yellow'], ['Entry', t.entryFee ? inr(t.entryFee) : 'Free', 'text-white'], ['Format', t.format, 'text-white']].map(([label, value, tone]) => (
                            <div key={label} className="rounded-2xl bg-white/[0.04] border border-white/5 p-3">
                                <p className="text-[9px] font-black uppercase tracking-widest text-slate-500">{label}</p>
                                <p className={`mt-1 text-base sm:text-lg font-black tabular-nums truncate ${tone}`}>{value}</p>
                            </div>
                        ))}
                    </div>

                    <SlotsMeter registered={t.registered} total={t.totalSlots} status={t.status} size="lg" />

                    <div className="mt-auto flex flex-col sm:flex-row gap-3">
                        <button
                            type="button"
                            onClick={() => onRegister(t.id)}
                            disabled={!isOpen(t)}
                            className={`flex-1 py-4 rounded-2xl font-black uppercase tracking-widest text-sm flex items-center justify-center gap-2 transition-all ${isOpen(t)
                                ? 'bg-neon-yellow text-black hover:shadow-[0_0_30px_rgba(250,204,21,0.4)] active:scale-[0.98]'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'}`}
                        >
                            {isOpen(t) ? <>Register your squad <ArrowRight className="w-4 h-4" /></> : ctaLabel(t)}
                        </button>
                        <button
                            type="button"
                            onClick={() => onBracket(t)}
                            className="sm:hidden py-4 rounded-2xl border border-white/10 bg-white/5 text-white font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2"
                        >
                            <GitBranch className="w-4 h-4" /> {t.bracket ? 'Bracket' : 'Bracket preview'}
                        </button>
                    </div>
                </div>
            </div>
        </motion.section>
    );
};

/** The viewer's team in a drawn tournament: their next match, or how far they got. */
const MyMatch = ({ t, journey }) => {
    if (!journey) return null;
    const { state, team, match, opponent, round } = journey;
    const n = match ? matchNumber(t.bracket, match) : null;
    const tone = state === 'champion' ? 'border-neon-yellow/40 from-neon-yellow/15' : state === 'out' ? 'border-white/10 from-white/[0.04]' : 'border-neon-blue/40 from-neon-blue/15';
    let eyebrow, body;
    if (state === 'champion') {
        eyebrow = 'Champions';
        body = <><b className="text-white">{team.name}</b> won {t.name}. Congratulations!</>;
    } else if (state === 'next') {
        eyebrow = `Your next match · ${round} · M${n}`;
        body = <><b className="text-white">{team.name}</b> v <b className="text-white">{opponent.name}</b>{t.kickoff ? <span className="text-slate-400"> · from {formatDay(t.kickoff)}, {formatTime(t.kickoff)}</span> : null}</>;
    } else if (state === 'waiting') {
        eyebrow = round ? `Through to the ${round}` : 'Through';
        const feeder = match ? matchNumber(t.bracket, { round: match.round - 1, slot: match.slot * 2 + (match.home ? 1 : 0) }) : null;
        body = <><b className="text-white">{team.name}</b> {feeder ? `will play the winner of M${feeder}.` : 'wait for the next round.'}</>;
    } else {
        const score = (match.winner === 'home' ? `${match.homeScore}-${match.awayScore}` : `${match.awayScore}-${match.homeScore}`) + (match.homeScore === match.awayScore ? ' on penalties' : '');
        eyebrow = `Out in the ${round}`;
        body = <><b className="text-white">{team.name}</b> lost {score} to {opponent.name}. Thanks for playing!</>;
    }
    const Icon = state === 'champion' ? Crown : state === 'out' ? Flag : state === 'next' ? Swords : Hourglass;
    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.15 }}
            className={`mb-6 rounded-2xl border bg-gradient-to-r to-transparent p-4 flex items-center gap-4 ${tone}`}
        >
            <span className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${state === 'champion' ? 'bg-neon-yellow/20 text-neon-yellow' : state === 'out' ? 'bg-white/5 text-slate-400' : 'bg-neon-blue/20 text-neon-blue'}`}>
                <Icon className="w-5 h-5" />
            </span>
            <div className="min-w-0">
                <p className={`text-[10px] font-black uppercase tracking-[0.2em] ${state === 'champion' ? 'text-neon-yellow' : state === 'out' ? 'text-slate-500' : 'text-neon-blue'}`}>{eyebrow}</p>
                <p className="mt-0.5 text-sm text-slate-300">{body}</p>
            </div>
        </motion.div>
    );
};

const bracketEyebrow = (t) => (!t.bracket ? 'Bracket preview' : t.champion ? 'Final bracket' : t.status === 'Live' ? 'Live bracket' : 'The draw');

const BracketModal = ({ t, onClose, onRegister, myIds, journey }) => {
    const closeRef = useRef(null);
    useEffect(() => {
        const prev = document.activeElement;
        closeRef.current?.focus();
        const onKey = (e) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', onKey);
        const overflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            window.removeEventListener('keydown', onKey);
            document.body.style.overflow = overflow;
            prev?.focus?.();
        };
    }, [onClose]);

    return (
        <motion.div
            className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-6"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        >
            <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={onClose} />
            <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="bracket-title"
                initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
                className="relative w-full sm:max-w-4xl max-h-[90vh] overflow-y-auto rounded-t-[2rem] sm:rounded-[2rem] bg-slate-900 border border-white/10 p-5 sm:p-8 shadow-2xl"
            >
                <div className="flex items-start justify-between gap-4 mb-6">
                    <div className="min-w-0">
                        <p className="text-[10px] font-black uppercase tracking-[0.25em] text-neon-green mb-1 flex items-center gap-1.5">
                            {t.status === 'Live' && <span className="w-1.5 h-1.5 rounded-full bg-neon-pink animate-pulse" />}{bracketEyebrow(t)}
                        </p>
                        <h2 id="bracket-title" className="text-2xl font-black text-white truncate">{t.name}</h2>
                        <p className="text-xs text-slate-400 mt-1">{t.category} · {t.format} · {formatDay(t.kickoff)}</p>
                    </div>
                    <button ref={closeRef} type="button" onClick={onClose} aria-label="Close bracket" className="p-2 rounded-xl bg-white/5 border border-white/10 text-slate-300 hover:text-white">
                        <X className="w-5 h-5" />
                    </button>
                </div>
                {t.bracket ? (
                    <>
                        <MyMatch t={t} journey={journey} />
                        <LiveBracket bracket={t.bracket} highlight={myIds} prizePool={t.prizePool} />
                    </>
                ) : (
                    <>
                        <div className="mb-6"><SlotsMeter registered={t.registered} total={t.totalSlots} status={t.status} /></div>
                        <BracketPreview total={t.totalSlots} registered={t.registered} prizePool={t.prizePool} />
                    </>
                )}
                {isOpen(t) && (
                    <button type="button" onClick={() => onRegister(t.id)} className="mt-6 w-full py-4 rounded-2xl bg-white text-black font-black uppercase tracking-widest text-sm hover:bg-neon-green transition-colors flex items-center justify-center gap-2">
                        Claim a slot <ArrowRight className="w-4 h-4" />
                    </button>
                )}
            </motion.div>
        </motion.div>
    );
};

const Skeleton = ({ className = '' }) => <div className={`animate-pulse rounded-xl bg-white/[0.06] ${className}`} />;
const CardSkeleton = () => (
    <div className="rounded-[1.75rem] overflow-hidden border border-white/5 bg-slate-900/40">
        <Skeleton className="h-44 rounded-none" />
        <div className="p-5 space-y-4">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-2 w-full" />
            <div className="flex justify-between pt-4"><Skeleton className="h-8 w-16" /><Skeleton className="h-10 w-28" /></div>
        </div>
    </div>
);

const NO_IDS = [];
// Open first (closing soonest), then full/closed upcoming events, then past events (latest first)
const rank = (t) => (isOpen(t) ? 0 : t.status === 'Completed' ? 2 : 1);
const byRelevance = (a, b) => rank(a) - rank(b)
    || (rank(a) === 2 ? (b.kickoff || 0) - (a.kickoff || 0) : (a.deadline || Infinity) - (b.deadline || Infinity));

export default function Tournament() {
    const navigate = useNavigate();
    const reduceMotion = useReducedMotion();
    const [tournaments, setTournaments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [category, setCategory] = useState('All');
    const [view, setView] = useState('All');
    const [query, setQuery] = useState('');
    const [bracketFor, setBracketFor] = useState(null);
    const [myRegs, setMyRegs] = useState({}); // tournament id -> the viewer's confirmed registration ids
    const [params, setParams] = useSearchParams();

    useEffect(() => {
        apiClient.get('/tournaments')
            .then((res) => { if (res.data.success) setTournaments(res.data.data.map(toTournament).sort(byRelevance)); })
            .catch((err) => console.error('Error fetching tournaments:', err))
            .finally(() => setLoading(false));
    }, []);

    // Logged-in players: find their teams so the bracket can highlight them
    useEffect(() => {
        if (!localStorage.getItem('token')) return;
        apiClient.get('/tournaments/my-registrations', { skipAuthRedirect: true })
            .then((res) => {
                const map = {};
                (res.data.data || []).filter((r) => r.status === 'Confirmed' && r.tournamentId).forEach((r) => {
                    const id = String(r.tournamentId._id || r.tournamentId);
                    (map[id] = map[id] || []).push(String(r._id));
                });
                setMyRegs(map);
            })
            .catch(() => { /* highlighting is optional */ });
    }, []);

    const journeys = useMemo(() => {
        const out = {};
        tournaments.forEach((t) => { if (t.bracket && myRegs[t.id]) out[t.id] = teamJourney(t.bracket, myRegs[t.id]); });
        return out;
    }, [tournaments, myRegs]);

    // Links from notifications: /tournaments?bracket=<id> opens that bracket
    const wanted = params.get('bracket');
    useEffect(() => {
        if (!wanted || loading) return;
        const t = tournaments.find((x) => String(x.id) === wanted);
        if (t) setBracketFor(t);
    }, [wanted, loading, tournaments]);

    const featured = useMemo(() => {
        const open = tournaments.filter(isOpen);
        if (!open.length) return tournaments.find((t) => t.status !== 'Completed') || tournaments[0] || null;
        return [...open].sort((a, b) => b.prizePool - a.prizePool || (a.deadline || 0) - (b.deadline || 0))[0];
    }, [tournaments]);

    const stats = useMemo(() => ({
        prize: tournaments.filter((t) => t.status !== 'Completed').reduce((sum, t) => sum + t.prizePool, 0),
        squads: tournaments.reduce((sum, t) => sum + t.registered, 0),
        open: tournaments.filter(isOpen).length
    }), [tournaments]);

    const categories = useMemo(() => ['All', ...new Set(['Football', 'Cricket', 'Badminton', ...tournaments.map((t) => t.category)].filter(Boolean))], [tournaments]);

    const counts = useMemo(() => ({
        All: tournaments.length,
        Open: tournaments.filter(isOpen).length,
        Live: tournaments.filter((t) => t.status === 'Live').length,
        Ended: tournaments.filter((t) => t.status === 'Completed').length
    }), [tournaments]);
    const views = counts.Live ? ['All', 'Open', 'Live', 'Ended'] : ['All', 'Open', 'Ended'];

    const q = query.trim().toLowerCase();
    const visible = tournaments.filter((t) =>
        (category === 'All' || t.category === category)
        && (view === 'All' || (view === 'Open' ? isOpen(t) : view === 'Live' ? t.status === 'Live' : t.status === 'Completed'))
        && (!q || t.name.toLowerCase().includes(q) || (t.location || '').toLowerCase().includes(q)));

    const register = (id) => navigate(`/tournaments/${id}/register`);
    const closeBracket = useCallback(() => {
        setBracketFor(null);
        setParams((p) => {
            if (!p.has('bracket')) return p;
            const next = new URLSearchParams(p);
            next.delete('bracket');
            return next;
        }, { replace: true });
    }, [setParams]);

    return (
        <div className="min-h-screen bg-slate-950 text-white font-sans selection:bg-neon-green selection:text-black overflow-x-clip flex flex-col">
            <div className="fixed inset-0 pointer-events-none">
                <div className="absolute -top-40 right-0 w-[700px] h-[700px] bg-neon-yellow/[0.06] rounded-full blur-[150px]" />
                <div className="absolute bottom-0 left-0 w-[700px] h-[700px] bg-neon-pink/5 rounded-full blur-[130px]" />
                <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: `url(${carbonFibrePattern})` }} />
            </div>

            <Header />

            <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-12 flex-grow w-full">
                {/* Hero: copy and stats, with a 3D trophy beside them on large screens */}
                <div className="grid lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_440px] gap-8 lg:gap-6 items-center mb-10">
                    <div className="min-w-0">
                        <motion.p initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }} className="flex items-center gap-3 mb-4">
                            <span className="p-2 bg-neon-yellow/10 rounded-lg border border-neon-yellow/20 text-neon-yellow"><Trophy className="w-5 h-5" /></span>
                            <span className="text-neon-yellow font-bold tracking-[0.2em] uppercase text-xs sm:text-sm">Compete &amp; conquer</span>
                        </motion.p>
                        <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.6 }} className="text-5xl sm:text-7xl font-black italic uppercase leading-[0.9] tracking-tighter">
                            Glory{' '}
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-neon-yellow via-orange-500 to-red-600">
                                {reduceMotion ? 'awaits.' : <TypeAnimation sequence={['AWAITS.', 2200, 'CALLS.', 2200, 'IS HERE.', 2200]} wrapper="span" speed={50} repeat={Infinity} cursor={false} />}
                            </span>
                        </motion.h1>
                        <p className="mt-4 text-slate-400 max-w-lg">Enter the city's fiercest tournaments, build your squad and fight for the prize pool.</p>

                    <div className="mt-8 grid grid-cols-3 gap-3 sm:gap-4 max-w-[600px]">
                        {[
                            ['Prize money up for grabs', stats.prize, (n) => inr(n), 'text-neon-yellow', Ticket],
                            ['Squads registered', stats.squads, (n) => n.toLocaleString('en-IN'), 'text-neon-blue', Users],
                            ['Open for entry', stats.open, (n) => String(n), 'text-neon-green', Flame]
                        ].map(([label, value, format, tone, Icon]) => (
                            <div key={label} className="rounded-2xl border border-white/10 bg-slate-900/60 p-3 sm:p-4">
                                <Icon className={`w-4 h-4 mb-2 ${tone}`} />
                                <p className={`text-lg sm:text-2xl font-black tabular-nums ${tone}`}>{loading ? '–' : <CountUp value={value} format={format} />}</p>
                                <p className="mt-1 text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-slate-500 leading-tight">{label}</p>
                            </div>
                        ))}
                    </div>
                    </div>

                    <div className="relative hidden lg:block h-[380px] xl:h-[420px] -my-4">
                        <div className="absolute inset-x-8 bottom-6 h-24 bg-neon-yellow/10 rounded-full blur-3xl pointer-events-none" />
                        <Lazy3D load={loadTrophy} smallScreen="(max-width: 1023px)" fallback={<TrophyStill />} />
                    </div>
                </div>

                {/* Featured event */}
                {loading ? (
                    <Skeleton className="h-[460px] rounded-[2.5rem] mb-8" />
                ) : featured ? (
                    <FeaturedBanner t={featured} onRegister={register} onBracket={setBracketFor} />
                ) : null}

                {/* Bracket preview for the featured event (desktop; phones open it in a sheet) */}
                {!loading && featured && (
                    <motion.section {...reveal()} className="hidden sm:block mt-6 rounded-[2rem] border border-white/10 bg-slate-900/50 p-6 sm:p-8" aria-labelledby="road-title">
                        <div className="flex items-end justify-between gap-4 mb-6">
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-[0.25em] text-neon-green mb-1">{bracketEyebrow(featured)}</p>
                                <h2 id="road-title" className="text-2xl font-black italic uppercase">Road to the final</h2>
                            </div>
                            <p className="text-xs text-slate-500 text-right">{featured.name} · {featured.totalSlots} squads</p>
                        </div>
                        {featured.bracket
                            ? <LiveBracket bracket={featured.bracket} highlight={myRegs[featured.id] || NO_IDS} prizePool={featured.prizePool} />
                            : <BracketPreview total={featured.totalSlots} registered={featured.registered} prizePool={featured.prizePool} />}
                    </motion.section>
                )}

                {/* Filters */}
                <div className="mt-14 mb-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-center gap-1 p-1 rounded-2xl bg-slate-900/70 border border-white/10 w-full sm:w-auto" role="tablist" aria-label="Filter by status">
                        {views.map((v) => (
                            <button
                                key={v}
                                type="button"
                                role="tab"
                                aria-selected={view === v}
                                onClick={() => setView(v)}
                                className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-colors ${view === v ? 'bg-white text-black' : 'text-slate-400 hover:text-white'}`}
                            >
                                {v} <span className={`ml-1 tabular-nums ${view === v ? 'text-slate-500' : 'text-slate-600'}`}>{counts[v]}</span>
                            </button>
                        ))}
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
                        <div className="flex gap-2 overflow-x-auto pb-1 sm:pb-0 -mx-4 px-4 sm:mx-0 sm:px-0">
                            {categories.map((c) => (
                                <button
                                    key={c}
                                    type="button"
                                    aria-pressed={category === c}
                                    onClick={() => setCategory(c)}
                                    className={`shrink-0 px-4 py-2 rounded-xl text-xs font-bold border transition-colors ${category === c ? 'bg-neon-green text-black border-neon-green' : 'bg-slate-900/60 text-slate-400 border-white/10 hover:text-white'}`}
                                >
                                    {c}
                                </button>
                            ))}
                        </div>
                        <label className="relative flex items-center sm:w-64">
                            <Search className="absolute left-3 w-4 h-4 text-slate-500" />
                            <input
                                type="search"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Search events or areas"
                                aria-label="Search tournaments"
                                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-900/70 border border-white/10 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-neon-green/50"
                            />
                        </label>
                    </div>
                </div>

                {/* Grid */}
                {loading ? (
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">{Array.from({ length: 6 }, (_, i) => <CardSkeleton key={i} />)}</div>
                ) : visible.length ? (
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {visible.map((t, i) => (
                            <TournamentCard key={t.id} t={t} index={i % 3} onRegister={register} onBracket={setBracketFor} journey={journeys[t.id]} />
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-20 text-slate-500 border border-dashed border-white/10 rounded-3xl bg-slate-900/20">
                        <Trophy className="w-14 h-14 mx-auto mb-4 opacity-20" />
                        <h3 className="text-xl font-bold text-slate-300 mb-2">No tournaments match</h3>
                        <p className="text-sm">Try another sport or status, or check back soon for new events.</p>
                    </div>
                )}
            </main>

            <Footer />

            <AnimatePresence>
                {bracketFor && <BracketModal t={bracketFor} onClose={closeBracket} onRegister={register} myIds={myRegs[bracketFor.id] || NO_IDS} journey={journeys[bracketFor.id]} />}
            </AnimatePresence>
        </div>
    );
}
