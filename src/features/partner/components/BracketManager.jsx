import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
    X, Shuffle, ArrowUp, ArrowDown, Loader2, GitBranch, AlertTriangle, Crown, RotateCcw, Trash2, Minus, Plus, Check, ListOrdered, Eraser
} from 'lucide-react';
import apiClient from '../../../utils/apiClient';
import LiveBracket from '../../tournaments/LiveBracket';
import { buildDraft, hasDraw, playedCount, roundName, matchNumber } from '../../tournaments/bracketUtils';

const HOLD_MINUTES = 15;

const shuffled = (list) => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
        const buf = new Uint32Array(1);
        window.crypto.getRandomValues(buf);
        const j = buf[0] % (i + 1);
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
};

const errorText = (err, fallback) => err?.response?.data?.message || fallback;

const Stepper = ({ label, value, onChange, accent }) => {
    const n = value === '' ? null : Number(value);
    const set = (v) => onChange(v === null ? '' : String(Math.max(0, Math.min(999, v))));
    return (
        <div className="flex items-center gap-3">
            <p className={`flex-1 min-w-0 text-sm font-black truncate ${accent}`}>{label}</p>
            <div className="flex items-center rounded-xl border border-white/10 bg-slate-950 overflow-hidden shrink-0">
                <button type="button" onClick={() => set((n ?? 0) - 1)} disabled={!n} aria-label={`One less for ${label}`} className="w-11 h-11 flex items-center justify-center text-slate-400 hover:text-white disabled:opacity-30">
                    <Minus className="w-4 h-4" />
                </button>
                <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    max="999"
                    value={value}
                    onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 3))}
                    aria-label={`Score for ${label}`}
                    className="w-12 h-11 bg-transparent text-center text-lg font-black text-white tabular-nums outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                />
                <button type="button" onClick={() => set((n ?? 0) + 1)} aria-label={`One more for ${label}`} className="w-11 h-11 flex items-center justify-center text-slate-400 hover:text-white">
                    <Plus className="w-4 h-4" />
                </button>
            </div>
        </div>
    );
};

/** Score entry for one match: both scores, and who went through if level. */
const ScoreSheet = ({ bracket, match, busy, onSave, onClear, onClose }) => {
    const [home, setHome] = useState(match.homeScore ?? '');
    const [away, setAway] = useState(match.awayScore ?? '');
    const [winner, setWinner] = useState(match.homeScore !== null && match.homeScore === match.awayScore ? match.winner : null);
    const firstRef = useRef(null);
    useEffect(() => { firstRef.current?.querySelector('input')?.focus({ preventScroll: true }); }, []);

    const both = home !== '' && away !== '';
    const level = both && Number(home) === Number(away);
    const canSave = both && (!level || winner);
    const outcome = !both ? null : level ? (winner ? match[winner].name : null) : Number(home) > Number(away) ? match.home.name : match.away.name;

    return (
        <motion.div
            initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            role="dialog"
            aria-label={`Result for M${matchNumber(bracket, match)}`}
            className="absolute inset-x-0 bottom-0 z-20 rounded-t-[2rem] sm:rounded-[2rem] sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[380px] bg-slate-900 border border-neon-purple/30 shadow-[0_-10px_60px_rgba(0,0,0,0.45)] p-5"
            onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } }}
        >
            <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.25em] text-neon-purple">M{matchNumber(bracket, match)} · {roundName(match.round, bracket.rounds)}</p>
                    <h3 className="text-lg font-black text-white">{match.winner ? 'Change the result' : 'Enter the result'}</h3>
                </div>
                <button type="button" onClick={onClose} aria-label="Close" className="p-2 rounded-xl bg-white/5 border border-white/10 text-slate-400 hover:text-white"><X className="w-4 h-4" /></button>
            </div>

            <div ref={firstRef} className="space-y-3">
                <Stepper label={match.home.name} value={String(home)} onChange={setHome} accent="text-white" />
                <Stepper label={match.away.name} value={String(away)} onChange={setAway} accent="text-white" />
            </div>

            <AnimatePresence initial={false}>
                {level && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                        <p className="mt-4 mb-2 text-[10px] font-black uppercase tracking-widest text-neon-yellow">Level. Who went through (for example on penalties)?</p>
                        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Who went through">
                            {['home', 'away'].map((side) => (
                                <button
                                    key={side}
                                    type="button"
                                    role="radio"
                                    aria-checked={winner === side}
                                    onClick={() => setWinner(side)}
                                    className={`px-3 py-2.5 rounded-xl border text-xs font-black truncate transition-colors ${winner === side ? 'bg-neon-yellow text-pure-black border-neon-yellow' : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'}`}
                                >
                                    {match[side].name}
                                </button>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <p className="mt-4 min-h-[1.25rem] text-xs text-slate-400" aria-live="polite">
                {outcome ? <><b className="text-neon-green">{outcome}</b> {match.round === bracket.rounds ? 'win the tournament.' : `go through to the ${roundName(match.round + 1, bracket.rounds)}.`}</> : level ? 'Level. Pick who went through.' : 'Enter both scores.'}
            </p>

            <div className="mt-3 flex gap-2">
                {match.winner && (
                    <button type="button" onClick={onClear} disabled={busy} className="px-4 py-3 rounded-xl border border-white/10 bg-white/5 text-slate-300 hover:text-red-400 hover:border-red-500/40 text-xs font-black uppercase tracking-widest flex items-center gap-2 disabled:opacity-50">
                        <Eraser className="w-4 h-4" /> Clear
                    </button>
                )}
                <button
                    type="button"
                    onClick={() => onSave({ homeScore: Number(home), awayScore: Number(away), winner: level ? winner : undefined })}
                    disabled={!canSave || busy}
                    className="flex-1 py-3 rounded-xl bg-neon-purple text-pure-white text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:brightness-110 disabled:bg-slate-800 disabled:text-slate-500"
                >
                    {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} Save result
                </button>
            </div>
        </motion.div>
    );
};

/**
 * Organiser's bracket screen: make the draw (random or seeded by hand, with a live preview),
 * then enter results as matches are played.
 */
export default function BracketManager({ tournament, onClose, onChanged }) {
    const reduce = useReducedMotion();
    const [t, setT] = useState(tournament);
    const [regs, setRegs] = useState([]);
    const [paying, setPaying] = useState(0);
    const [loading, setLoading] = useState(true);
    const [mode, setMode] = useState(hasDraw(tournament) ? 'bracket' : 'setup');
    const [seeding, setSeeding] = useState(tournament.bracket?.seeding || 'random');
    const [order, setOrder] = useState([]);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState(null); // { type: 'error' | 'success', text }
    const [selected, setSelected] = useState(null);
    const [confirmScrap, setConfirmScrap] = useState(false);
    const closeRef = useRef(null);

    const id = tournament._id;
    const bracket = t.bracket && hasDraw(t) ? t.bracket : null;
    const played = playedCount(bracket);
    const totalMatches = bracket ? bracket.matches.filter((m) => !m.bye).length : 0;

    const update = useCallback((next, text) => {
        setT(next);
        onChanged?.(next);
        if (text) setMessage({ type: 'success', text });
    }, [onChanged]);

    const loadTeams = useCallback(async (current) => {
        setLoading(true);
        try {
            const res = await apiClient.get(`/tournaments/${id}/registrations`);
            const list = res.data.data || [];
            const confirmed = list.filter((r) => r.status === 'Confirmed').sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
            const fresh = Date.now() - HOLD_MINUTES * 60 * 1000;
            setPaying(list.filter((r) => r.status === 'Pending' && new Date(r.createdAt).getTime() > fresh).length);
            setRegs(confirmed);
            const teams = confirmed.map((r) => ({ regId: r._id, name: r.teamName, captain: r.captainName }));
            // Start from the current draw's seeds when redoing it, otherwise a fresh random order
            const seeds = current?.bracket?.teams || [];
            if (seeds.length) {
                const rank = new Map(seeds.map((s) => [String(s.regId), s.seed]));
                setOrder([...teams].sort((a, b) => (rank.get(String(a.regId)) ?? 999) - (rank.get(String(b.regId)) ?? 999)));
            } else {
                setOrder(shuffled(teams));
            }
        } catch (err) {
            setMessage({ type: 'error', text: errorText(err, "Couldn't load the teams. Please try again.") });
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => { loadTeams(tournament); }, [loadTeams, tournament]);

    const reload = async () => {
        try {
            const res = await apiClient.get(`/tournaments/${id}`);
            update(res.data.data);
            setMode(hasDraw(res.data.data) ? 'bracket' : 'setup');
            await loadTeams(res.data.data);
        } catch { /* the message already says what went wrong */ }
    };

    // Escape closes the score sheet first, then the manager; the page behind doesn't scroll
    useEffect(() => {
        const prev = document.activeElement;
        closeRef.current?.focus();
        const onKey = (e) => {
            if (e.key !== 'Escape') return;
            if (selected) setSelected(null);
            else onClose();
        };
        window.addEventListener('keydown', onKey);
        const overflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            window.removeEventListener('keydown', onKey);
            document.body.style.overflow = overflow;
            prev?.focus?.();
        };
    }, [onClose, selected]);

    const draft = useMemo(() => (order.length >= 2 ? buildDraft(order) : null), [order]);
    const byes = draft ? draft.size - order.length : 0;

    const move = (i, dir) => {
        setSeeding('manual');
        setOrder((o) => {
            const j = i + dir;
            if (j < 0 || j >= o.length) return o;
            const next = [...o];
            [next[i], next[j]] = [next[j], next[i]];
            return next;
        });
    };

    const makeDraw = async () => {
        setBusy(true);
        setMessage(null);
        try {
            const res = await apiClient.post(`/tournaments/${id}/bracket`, { seeding, order: order.map((x) => x.regId) });
            update(res.data.data, `${res.data.message} Every team has been told who they play.`);
            setMode('bracket');
        } catch (err) {
            setMessage({ type: 'error', text: errorText(err, "Couldn't make the draw. Please try again.") });
            if (['TEAMS_CHANGED', 'BRACKET_CHANGED'].includes(err?.response?.data?.code)) reload();
            if (err?.response?.data?.code === 'PAYMENTS_IN_PROGRESS') loadTeams(t);
        } finally {
            setBusy(false);
        }
    };

    const scrap = async () => {
        setBusy(true);
        setMessage(null);
        try {
            const res = await apiClient.delete(`/tournaments/${id}/bracket`);
            update(res.data.data, 'Draw scrapped. Registration is open again if the deadline allows.');
            setConfirmScrap(false);
            setMode('setup');
            loadTeams(res.data.data);
        } catch (err) {
            setMessage({ type: 'error', text: errorText(err, "Couldn't scrap the draw.") });
            if (err?.response?.data?.code === 'BRACKET_CHANGED') reload();
        } finally {
            setBusy(false);
        }
    };

    const saveResult = async (body) => {
        setBusy(true);
        setMessage(null);
        try {
            const res = await apiClient.patch(`/tournaments/${id}/bracket/matches/${selected.key}`, body);
            update(res.data.data, res.data.message);
            setSelected(null);
        } catch (err) {
            setMessage({ type: 'error', text: errorText(err, "Couldn't save the result.") });
            if (err?.response?.data?.code === 'BRACKET_CHANGED') { setSelected(null); reload(); }
        } finally {
            setBusy(false);
        }
    };

    const clearSelected = async () => {
        setBusy(true);
        setMessage(null);
        try {
            const res = await apiClient.delete(`/tournaments/${id}/bracket/matches/${selected.key}`);
            update(res.data.data, res.data.message);
            setSelected(null);
        } catch (err) {
            setMessage({ type: 'error', text: errorText(err, "Couldn't clear the result.") });
            if (err?.response?.data?.code === 'BRACKET_CHANGED') { setSelected(null); reload(); }
        } finally {
            setBusy(false);
        }
    };

    const status = t.computedStatus || t.status;
    const champion = bracket?.champion?.name ? bracket.champion : null;

    return (
        <motion.div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-md" onClick={() => !busy && onClose()} />
            <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="bracket-manager-title"
                initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
                className="relative w-full sm:max-w-6xl h-[94dvh] sm:h-auto sm:max-h-[92vh] flex flex-col rounded-t-[2rem] sm:rounded-[2.5rem] bg-slate-900 border border-white/10 shadow-2xl overflow-hidden"
            >
                {/* Header */}
                <div className="flex items-start justify-between gap-4 p-5 sm:p-8 pb-4 sm:pb-5 border-b border-white/5">
                    <div className="min-w-0">
                        <p className="text-[10px] font-black uppercase tracking-[0.25em] text-neon-purple mb-1 flex items-center gap-1.5">
                            <GitBranch className="w-3.5 h-3.5" /> {mode === 'setup' ? (bracket ? 'Redo the draw' : 'Make the draw') : 'Knockout bracket'}
                        </p>
                        <h2 id="bracket-manager-title" className="text-xl sm:text-3xl font-black text-white italic uppercase tracking-tighter truncate">{t.name}</h2>
                        {mode === 'bracket' && bracket && (
                            <p className="mt-1 text-xs text-slate-400">
                                <span className={`font-black ${status === 'Ongoing' ? 'text-neon-green' : status === 'Completed' ? 'text-neon-yellow' : 'text-neon-blue'}`}>{status === 'Ongoing' ? 'Live' : status}</span>
                                {' · '}{played} of {totalMatches} matches played · {bracket.teams.length} teams · {bracket.seeding === 'manual' ? 'seeded by you' : 'random draw'}
                            </p>
                        )}
                    </div>
                    <button ref={closeRef} type="button" onClick={onClose} aria-label="Close bracket" className="shrink-0 w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-slate-400 hover:text-white border border-white/10">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar p-5 sm:p-8 pt-4 sm:pt-5 pb-28 sm:pb-8">
                    <AnimatePresence>
                        {message && (
                            <motion.p
                                key={message.text}
                                initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                                role={message.type === 'error' ? 'alert' : 'status'}
                                className={`mb-4 px-4 py-3 rounded-2xl border text-sm font-bold flex items-start gap-2 ${message.type === 'error' ? 'bg-red-500/10 border-red-500/30 text-red-300' : 'bg-neon-green/10 border-neon-green/30 text-neon-green'}`}
                            >
                                {message.type === 'error' ? <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" /> : <Check className="w-4 h-4 mt-0.5 shrink-0" />}
                                <span className="flex-1">{message.text}</span>
                                <button type="button" onClick={() => setMessage(null)} aria-label="Dismiss" className="opacity-60 hover:opacity-100"><X className="w-4 h-4" /></button>
                            </motion.p>
                        )}
                    </AnimatePresence>

                    {mode === 'setup' ? (
                        loading ? (
                            <div className="py-20 text-center"><Loader2 className="w-8 h-8 text-neon-purple animate-spin mx-auto" /></div>
                        ) : regs.length < 2 ? (
                            <div className="py-16 text-center rounded-3xl border border-dashed border-white/10 bg-white/[0.02]">
                                <GitBranch className="w-10 h-10 text-slate-600 mx-auto mb-3" />
                                <p className="text-white font-black">Not enough teams yet</p>
                                <p className="mt-1 text-sm text-slate-400">{regs.length === 1 ? 'One team has' : 'No teams have'} confirmed. You need at least 2 to make the draw.</p>
                            </div>
                        ) : (
                            <div className="grid lg:grid-cols-[320px_minmax(0,1fr)] gap-6">
                                <div>
                                    {paying > 0 && (
                                        <p className="mb-4 px-4 py-3 rounded-2xl bg-neon-yellow/10 border border-neon-yellow/30 text-neon-yellow text-xs font-bold flex gap-2">
                                            <AlertTriangle className="w-4 h-4 shrink-0" />
                                            {paying === 1 ? 'A team is' : `${paying} teams are`} still paying the entry fee. You can make the draw once they finish (up to {HOLD_MINUTES} minutes).
                                        </p>
                                    )}
                                    <div className="flex items-center gap-1 p-1 rounded-2xl bg-slate-950 border border-white/10 mb-4" role="tablist" aria-label="How to seed the teams">
                                        {[['random', 'Random draw', Shuffle], ['manual', 'Seed by hand', ListOrdered]].map(([value, label, Icon]) => (
                                            <button
                                                key={value}
                                                type="button"
                                                role="tab"
                                                aria-selected={seeding === value}
                                                onClick={() => { setSeeding(value); if (value === 'random') setOrder((o) => shuffled(o)); }}
                                                className={`flex-1 px-3 py-2 rounded-xl text-[11px] font-black uppercase tracking-widest flex items-center justify-center gap-1.5 transition-colors ${seeding === value ? 'bg-neon-purple text-pure-white' : 'text-slate-400 hover:text-white'}`}
                                            >
                                                <Icon className="w-3.5 h-3.5" />{label}
                                            </button>
                                        ))}
                                    </div>

                                    <div className="flex items-center justify-between mb-2">
                                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">{order.length} teams · seed order</p>
                                        {seeding === 'random' && (
                                            <button type="button" onClick={() => setOrder((o) => shuffled(o))} className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-[10px] font-black uppercase tracking-widest text-slate-300 hover:text-neon-purple flex items-center gap-1.5">
                                                <Shuffle className="w-3.5 h-3.5" /> Shuffle
                                            </button>
                                        )}
                                    </div>
                                    <ol className="space-y-1.5 lg:max-h-[52vh] lg:overflow-y-auto custom-scrollbar lg:pr-1">
                                        {order.map((team, i) => (
                                            <motion.li
                                                key={team.regId}
                                                layout={!reduce}
                                                transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                                                className="flex items-center gap-3 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/5"
                                            >
                                                <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-[11px] font-black tabular-nums shrink-0 ${i < byes ? 'bg-neon-green/15 text-neon-green' : 'bg-slate-950 text-slate-400'}`}>{i + 1}</span>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm font-black text-white truncate">{team.name}</p>
                                                    <p className="text-[10px] text-slate-500 truncate">{i < byes ? 'Bye in round one · ' : ''}Capt. {team.captain}</p>
                                                </div>
                                                {seeding === 'manual' && (
                                                    <div className="flex shrink-0">
                                                        <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${team.name} up`} className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/5 disabled:opacity-20"><ArrowUp className="w-4 h-4" /></button>
                                                        <button type="button" onClick={() => move(i, 1)} disabled={i === order.length - 1} aria-label={`Move ${team.name} down`} className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/5 disabled:opacity-20"><ArrowDown className="w-4 h-4" /></button>
                                                    </div>
                                                )}
                                            </motion.li>
                                        ))}
                                    </ol>
                                    <p className="mt-3 text-[11px] text-slate-500 leading-relaxed">
                                        Seed 1 meets the lowest seed, and so on.{byes > 0 ? ` With ${order.length} teams, the top ${byes} seed${byes === 1 ? ' gets a bye' : 's get byes'} into round two.` : ''} Making the draw closes registration and tells every team who they play.
                                    </p>
                                </div>

                                <div className="min-w-0">
                                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-3">Preview</p>
                                    {draft && <LiveBracket bracket={draft} prizePool={t.prizePool} />}
                                </div>
                            </div>
                        )
                    ) : bracket ? (
                        <>
                            <AnimatePresence>
                                {champion && (
                                    <motion.div
                                        initial={reduce ? false : { opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                                        className="mb-5 rounded-3xl border border-neon-yellow/40 bg-gradient-to-r from-neon-yellow/20 via-neon-yellow/5 to-transparent p-4 sm:p-5 flex items-center gap-4"
                                    >
                                        <span className="w-12 h-12 rounded-2xl bg-neon-yellow/20 border border-neon-yellow/40 flex items-center justify-center shrink-0"><Crown className="w-6 h-6 text-neon-yellow" /></span>
                                        <div className="min-w-0">
                                            <p className="text-[10px] font-black uppercase tracking-widest text-neon-yellow">Champions</p>
                                            <p className="text-xl font-black text-white truncate">{champion.name}</p>
                                            <p className="text-xs text-slate-400">Every team has been told. To fix a mistake, open the final and clear it.</p>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                            {!champion && <p className="mb-4 text-xs text-slate-400">Tap a match marked <b className="text-neon-yellow">To play</b> to enter its score. Winners move on straight away and both teams get a notification.</p>}

                            <LiveBracket bracket={bracket} prizePool={t.prizePool} onMatch={busy ? undefined : setSelected} selectedKey={selected?.key} />

                            {played === 0 && (
                                <div className="mt-6 pt-5 border-t border-white/5 flex flex-col sm:flex-row gap-3 sm:items-center">
                                    <p className="text-xs text-slate-500 sm:mr-auto">No results yet, so you can still change the draw.</p>
                                    {confirmScrap ? (
                                        <div className="flex gap-2">
                                            <button type="button" onClick={() => setConfirmScrap(false)} className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs font-black uppercase tracking-widest text-slate-300">Keep it</button>
                                            <button type="button" onClick={scrap} disabled={busy} className="px-4 py-2.5 rounded-xl bg-red-500 text-pure-white text-xs font-black uppercase tracking-widest flex items-center gap-2 disabled:opacity-60">
                                                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />} Scrap the draw
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="flex gap-2">
                                            <button type="button" onClick={() => setConfirmScrap(true)} className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs font-black uppercase tracking-widest text-slate-400 hover:text-red-400 flex items-center gap-2">
                                                <Trash2 className="w-4 h-4" /> Scrap
                                            </button>
                                            <button type="button" onClick={() => { setMode('setup'); setSeeding(bracket.seeding); setMessage(null); loadTeams(t); }} className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs font-black uppercase tracking-widest text-slate-300 hover:text-neon-purple flex items-center gap-2">
                                                <RotateCcw className="w-4 h-4" /> Redo the draw
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}
                        </>
                    ) : null}
                </div>

                {mode === 'setup' && !loading && regs.length >= 2 && (
                    <div className="absolute sm:static inset-x-0 bottom-0 p-4 sm:px-8 sm:py-5 border-t border-white/10 bg-slate-900/95 backdrop-blur-md flex gap-3">
                        {bracket && (
                            <button type="button" onClick={() => { setMode('bracket'); setMessage(null); }} className="px-5 py-3.5 rounded-2xl bg-white/5 border border-white/10 text-xs font-black uppercase tracking-widest text-slate-300">Back</button>
                        )}
                        <button
                            type="button"
                            onClick={makeDraw}
                            disabled={busy || paying > 0}
                            className="flex-1 py-3.5 rounded-2xl bg-neon-purple text-pure-white font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(168,85,247,0.3)] hover:brightness-110 disabled:bg-slate-800 disabled:text-slate-500 disabled:shadow-none"
                        >
                            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <GitBranch className="w-4 h-4" />}
                            {bracket ? 'Redo the draw' : 'Make the draw'}
                        </button>
                    </div>
                )}

                <AnimatePresence>
                    {selected && bracket && (
                        <>
                            <motion.div key="shade" className="absolute inset-0 z-10 bg-slate-950/40 sm:bg-transparent" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => !busy && setSelected(null)} />
                            <ScoreSheet
                                key={selected.key}
                                bracket={bracket}
                                match={bracket.matches.find((m) => m.key === selected.key) || selected}
                                busy={busy}
                                onSave={saveResult}
                                onClear={clearSelected}
                                onClose={() => setSelected(null)}
                            />
                        </>
                    )}
                </AnimatePresence>
            </motion.div>
        </motion.div>
    );
}
