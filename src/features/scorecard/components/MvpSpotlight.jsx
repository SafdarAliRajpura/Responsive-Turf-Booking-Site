// ScoreHub hero: the latest Player of the Match next to the 3D gold trophy (shared with Tournaments,
// loaded on demand). Phones, reduced motion and browsers without WebGL see a still trophy instead.
import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Award, Crown, Medal, Plus } from 'lucide-react';
import Lazy3D from '../../../components/fx/Lazy3D';
import { ScorecardFactory } from '../patterns/ScorecardStrategies';

const loadTrophy = () => import('../../tournaments/TrophyScene');

const TrophyStill = () => (
    <div className="absolute inset-0 flex items-center justify-center" aria-hidden>
        <div className="relative w-44 h-44 md:w-52 md:h-52 rounded-full bg-gradient-to-b from-amber-400/20 to-transparent border border-amber-300/20 flex items-center justify-center">
            <Award className="w-24 h-24 text-amber-300 drop-shadow-[0_0_30px_rgba(251,191,36,0.55)]" strokeWidth={1.25} />
        </div>
    </div>
);

const RANK_TONE = ['text-amber-300', 'text-slate-200', 'text-orange-400'];

// Newest match first: by match date, then by when it was logged
const newestFirst = (a, b) =>
    String(b.matchDate || '').localeCompare(String(a.matchDate || '')) ||
    String(b.createdAt || '').localeCompare(String(a.createdAt || ''));

export function useMvps(scorecards) {
    return useMemo(() => {
        const withMvp = scorecards.filter((s) => s.playerOfTheMatch?.trim());
        const latest = [...withMvp].sort(newestFirst)[0] || null;
        const counts = new Map();
        withMvp.forEach((s) => {
            const name = s.playerOfTheMatch.trim();
            const key = name.toLowerCase();
            const entry = counts.get(key) || { name, count: 0 };
            entry.count += 1;
            counts.set(key, entry);
        });
        const top = [...counts.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).slice(0, 3);
        return { latest, top, total: withMvp.length };
    }, [scorecards]);
}

const formatDate = (d) => {
    const date = new Date(d);
    return Number.isNaN(date.getTime()) ? d : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

export default function MvpSpotlight({ scorecards, loading, onLog }) {
    const { latest, top, total } = useMvps(scorecards);
    const summary = latest ? ScorecardFactory.getStrategy(latest.sport).computeSummary(latest) : null;

    return (
        <section
            aria-labelledby="mvp-title"
            className="relative mb-10 rounded-[2.5rem] overflow-hidden border border-amber-300/15 bg-gradient-to-br from-amber-500/10 via-slate-900/80 to-slate-950"
        >
            <div className="absolute -top-24 -left-24 w-80 h-80 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />
            <div className="relative grid grid-cols-1 lg:grid-cols-12 items-center">
                <div className="lg:col-span-7 p-7 md:p-10 order-2 lg:order-1">
                    <p className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.3em] text-amber-300 mb-3">
                        <Crown size={13} /> {latest ? 'Latest Player of the Match' : 'Player of the Match'}
                    </p>

                    {loading ? (
                        <div className="space-y-3" aria-hidden>
                            <div className="h-12 w-2/3 rounded-xl bg-white/5 animate-pulse" />
                            <div className="h-4 w-1/2 rounded bg-white/5 animate-pulse" />
                        </div>
                    ) : latest ? (
                        <>
                            <motion.h2
                                id="mvp-title"
                                key={latest._id || latest.playerOfTheMatch}
                                initial={{ opacity: 0, y: 14 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.5, ease: 'easeOut' }}
                                className="text-4xl md:text-6xl font-black italic uppercase tracking-tighter leading-[0.95] text-transparent bg-clip-text bg-gradient-to-r from-amber-100 via-amber-300 to-amber-500 break-words"
                            >
                                {latest.playerOfTheMatch}
                            </motion.h2>
                            <p className="mt-3 text-sm font-bold text-slate-300">
                                {latest.teamA?.name || 'Team A'} <span className="text-slate-500">vs</span> {latest.teamB?.name || 'Team B'}
                            </p>
                            <p className="mt-1 text-xs font-bold uppercase tracking-wider text-slate-500">
                                {latest.sport} · {latest.turfName || 'Arena Turf'} · {formatDate(latest.matchDate)}
                            </p>
                            {summary?.resultSummary && (
                                <p className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/70 border border-white/10 text-xs font-black uppercase italic text-white">
                                    <span className="w-1.5 h-1.5 rounded-full bg-amber-300" aria-hidden /> {summary.resultSummary}
                                </p>
                            )}

                            {top.length > 0 && (
                                <div className="mt-8">
                                    <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 mb-3">
                                        Most MVP awards · {total} total
                                    </p>
                                    <ol className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                        {top.map((m, i) => (
                                            <li key={m.name} className="flex items-center gap-3 px-3.5 py-2.5 rounded-2xl bg-slate-950/60 border border-white/5">
                                                <Medal size={18} className={RANK_TONE[i]} aria-hidden />
                                                <span className="min-w-0 flex-1 text-xs font-black uppercase italic text-white truncate">{m.name}</span>
                                                <span className={`text-sm font-black tabular-nums ${RANK_TONE[i]}`} aria-label={`${m.count} awards`}>×{m.count}</span>
                                            </li>
                                        ))}
                                    </ol>
                                </div>
                            )}
                        </>
                    ) : (
                        <>
                            <h2 id="mvp-title" className="text-4xl md:text-5xl font-black italic uppercase tracking-tighter leading-[0.95]">
                                The trophy is <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-200 to-amber-500">waiting</span>
                            </h2>
                            <p className="mt-3 text-sm text-slate-400 max-w-md">
                                Log a match and name a Player of the Match. Their name goes up here, and every award counts toward the MVP table.
                            </p>
                            <button
                                type="button"
                                onClick={onLog}
                                className="mt-6 px-5 py-3 rounded-2xl bg-amber-300 hover:bg-amber-200 text-black font-black text-xs uppercase tracking-wider transition-colors inline-flex items-center gap-2"
                            >
                                <Plus size={15} /> Log a match
                            </button>
                        </>
                    )}
                </div>

                <div className="lg:col-span-5 relative h-56 md:h-72 lg:h-[360px] order-1 lg:order-2">
                    {/* spotlight from above */}
                    <div className="absolute inset-x-10 top-0 bottom-10 bg-[radial-gradient(ellipse_at_top,rgba(251,191,36,0.18),transparent_70%)] pointer-events-none" aria-hidden />
                    <div className="absolute inset-x-12 bottom-6 h-20 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" aria-hidden />
                    <Lazy3D load={loadTrophy} fallback={<TrophyStill />} />
                </div>
            </div>
        </section>
    );
}
