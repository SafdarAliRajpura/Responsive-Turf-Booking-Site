// A finished match shown like a TV scoreboard: full-time strip, one row per team with
// a colour bar and big score, the result ticker, and the Player of the Match.
import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Crown, Calendar, MapPin, Share2, Edit3, Trash2, Award, Eye } from 'lucide-react';
import { ScorecardFactory } from '../patterns/ScorecardStrategies';

const TEAM = {
    A: { bar: 'bg-neon-green', text: 'text-neon-green', badge: 'bg-neon-green/15 text-neon-green border-neon-green/30', win: 'from-neon-green/20 via-neon-green/5 to-transparent', ticker: 'bg-neon-green' },
    B: { bar: 'bg-neon-blue', text: 'text-neon-blue', badge: 'bg-neon-blue/15 text-neon-blue border-neon-blue/30', win: 'from-neon-blue/20 via-neon-blue/5 to-transparent', ticker: 'bg-neon-blue' },
};

const initials = (name = '') => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';

// "120/4 (10.0 ov)" -> ["120/4", "10.0 ov"], "3 Goals" -> ["3", "Goals"]
const splitScore = (display) => {
    const m = String(display ?? '0').match(/^(\S+)\s*(.*)$/);
    return m ? [m[1], m[2].replace(/[()]/g, '').trim()] : [String(display), ''];
};

function TeamRow({ side, name, captain, score, isWinner, decided, index, reduce }) {
    const t = TEAM[side];
    const [main, sub] = splitScore(score);
    const dim = decided && !isWinner;
    return (
        <div className={`relative flex items-center gap-3 pl-0 pr-4 py-2.5 rounded-xl overflow-hidden ${isWinner ? `bg-gradient-to-r ${t.win}` : 'bg-white/[0.02]'}`}>
            <span className={`self-stretch w-1 rounded-r ${t.bar} ${dim ? 'opacity-40' : ''}`} aria-hidden />
            <span className={`shrink-0 w-9 h-9 rounded-lg border flex items-center justify-center text-[11px] font-black ${t.badge}`} aria-hidden>
                {initials(name)}
            </span>
            <div className="min-w-0 flex-1">
                <p className={`text-sm font-black uppercase italic tracking-tight truncate flex items-center gap-1.5 ${dim ? 'text-slate-400' : 'text-white'}`}>
                    <span className="truncate">{name}</span>
                    {isWinner && <Crown size={12} className={`${t.text} shrink-0`} aria-label="Winner" />}
                </p>
                {captain && <p className="text-[10px] font-bold text-slate-500 truncate">C: {captain}</p>}
            </div>
            <motion.div
                className="text-right leading-none"
                initial={reduce ? false : { opacity: 0, rotateX: -90 }}
                whileInView={{ opacity: 1, rotateX: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.15 + index * 0.12, duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
                style={{ transformPerspective: 400 }}
            >
                <span className={`block font-mono text-2xl font-black tabular-nums tracking-tight ${dim ? 'text-slate-400' : t.text}`}>{main}</span>
                {sub && <span className="block mt-1 text-[9px] font-black uppercase tracking-widest text-slate-500">{sub}</span>}
            </motion.div>
        </div>
    );
}

export default function ScorecardCard({ scorecard, onOpenPoster, onEdit, onDelete, onWhatsAppShare }) {
    const reduce = useReducedMotion();
    const strategy = ScorecardFactory.getStrategy(scorecard.sport);
    const summary = strategy.computeSummary(scorecard);
    const sports = ScorecardFactory.getSupportedSports();
    const sportMeta = sports.find((s) => s.id === scorecard.sport) || sports[0];

    const nameA = scorecard.teamA?.name || 'Team A';
    const nameB = scorecard.teamB?.name || 'Team B';
    const winA = summary.winner === nameA;
    const winB = summary.winner === nameB;
    const decided = winA || winB;
    const ticker = winA ? TEAM.A.ticker : winB ? TEAM.B.ticker : 'bg-slate-300';

    return (
        <motion.article
            layout
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            whileHover={reduce ? undefined : { y: -4 }}
            transition={{ duration: 0.3 }}
            aria-label={`${nameA} vs ${nameB}, ${summary.resultSummary}`}
            className="group relative bg-slate-950/90 border border-white/10 hover:border-white/25 rounded-[1.75rem] shadow-xl hover:shadow-[0_18px_40px_-12px_rgba(0,0,0,0.7)] transition-[border-color,box-shadow] duration-300 overflow-hidden flex flex-col"
        >
            {/* broadcast sheen on hover */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-[1.75rem]" aria-hidden>
                <div className="absolute inset-y-0 -left-1/2 w-1/3 bg-gradient-to-r from-transparent via-white/[0.06] to-transparent -skew-x-12 translate-x-0 group-hover:translate-x-[450%] transition-transform duration-1000 ease-out motion-reduce:hidden" />
            </div>

            {/* Full-time strip */}
            <div className="relative flex items-center justify-between gap-3 px-5 py-2.5 bg-gradient-to-r from-slate-900 via-slate-900 to-slate-950 border-b border-white/10">
                <div className="flex items-center gap-2 min-w-0">
                    <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-black tracking-widest">FT</span>
                    <span className="text-base leading-none" aria-hidden>{sportMeta.icon}</span>
                    <span className="text-[11px] font-black uppercase tracking-widest text-white truncate">{scorecard.sport}</span>
                </div>
                <span className="shrink-0 text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Calendar size={11} aria-hidden /> {scorecard.matchDate}
                    {scorecard.matchTime && <span className="hidden sm:inline text-slate-500 normal-case font-bold"> · {scorecard.matchTime}</span>}
                </span>
            </div>

            {/* Scoreboard */}
            <div className="relative p-4 space-y-1.5">
                <TeamRow side="A" name={nameA} captain={scorecard.teamA?.captain} score={summary.teamAScoreDisplay} isWinner={winA} decided={decided} index={0} reduce={reduce} />
                <TeamRow side="B" name={nameB} captain={scorecard.teamB?.captain} score={summary.teamBScoreDisplay} isWinner={winB} decided={decided} index={1} reduce={reduce} />
            </div>

            {/* Result ticker */}
            <div className="relative mx-4 flex items-stretch rounded-lg overflow-hidden">
                <span className={`shrink-0 px-2.5 py-1.5 text-[9px] font-black uppercase tracking-widest text-black ${ticker}`}>Result</span>
                <span className="min-w-0 flex-1 px-3 py-1.5 bg-white/[0.06] text-[11px] font-black uppercase italic tracking-tight text-white truncate" title={summary.resultSummary}>
                    {summary.resultSummary || 'Result pending'}
                </span>
            </div>

            <div className="relative px-5 pt-3 text-[11px] font-bold text-slate-400 flex items-center gap-1 truncate">
                <MapPin size={11} className="text-neon-green shrink-0" aria-hidden /> <span className="truncate">{scorecard.turfName || 'Arena Turf'}</span>
            </div>

            {/* Player of the Match */}
            {scorecard.playerOfTheMatch && (
                <div className="relative mx-4 mt-3 px-3 py-2 rounded-xl bg-gradient-to-r from-amber-400/15 to-transparent border border-amber-400/20 flex items-center gap-2">
                    <Award size={14} className="text-amber-300 shrink-0" aria-hidden />
                    <span className="text-[9px] font-black uppercase tracking-widest text-amber-300">MVP</span>
                    <span className="text-xs font-black text-white uppercase italic truncate">{scorecard.playerOfTheMatch}</span>
                </div>
            )}

            {/* Actions */}
            <div className="relative mt-auto px-4 pb-4 pt-4">
                <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                    <button
                        type="button"
                        onClick={() => onOpenPoster(scorecard)}
                        className="px-3.5 py-2 rounded-xl bg-neon-green/10 hover:bg-neon-green text-neon-green hover:text-black font-black text-[10px] uppercase tracking-wider transition-colors border border-neon-green/30 flex items-center gap-1.5"
                    >
                        <Eye size={12} aria-hidden /> Poster
                    </button>
                    <div className="flex items-center gap-1.5">
                        <button type="button" onClick={() => onWhatsAppShare(scorecard)} title="Share on WhatsApp" aria-label="Share on WhatsApp"
                            className="p-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500 text-emerald-400 hover:text-black transition-colors border border-emerald-500/20">
                            <Share2 size={13} aria-hidden />
                        </button>
                        <button type="button" onClick={() => onEdit(scorecard)} title="Edit scorecard" aria-label="Edit scorecard"
                            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-colors border border-white/5">
                            <Edit3 size={13} aria-hidden />
                        </button>
                        <button type="button" onClick={() => onDelete(scorecard._id)} title="Delete scorecard" aria-label="Delete scorecard"
                            className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white transition-colors border border-rose-500/20">
                            <Trash2 size={13} aria-hidden />
                        </button>
                    </div>
                </div>
            </div>
        </motion.article>
    );
}
