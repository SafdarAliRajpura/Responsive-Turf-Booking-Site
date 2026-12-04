// Pack-reveal moment for each draft pick: a sealed TurfX card pops up, flips to show the player,
// then flies off toward the team that picked them. It never blocks the page (clicks pass through),
// so captains can keep picking while it plays. Reduced motion gets a short fade with no flip.
import React, { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Zap } from 'lucide-react';

const SHOW_MS = 1900;
const SHOW_MS_REDUCED = 1400;

// Card finish by rating, like trading cards
const TIERS = {
    gold: { label: 'Gold', face: 'from-amber-200 via-amber-400 to-amber-700', ink: 'text-amber-950', rays: 'rgba(251,191,36,0.55)', edge: 'border-amber-200/70' },
    silver: { label: 'Silver', face: 'from-slate-100 via-slate-300 to-slate-500', ink: 'text-slate-900', rays: 'rgba(226,232,240,0.45)', edge: 'border-white/70' },
    bronze: { label: 'Bronze', face: 'from-orange-200 via-orange-400 to-orange-800', ink: 'text-orange-950', rays: 'rgba(251,146,60,0.45)', edge: 'border-orange-200/60' },
};
export const tierFor = (ovr = 80) => (ovr >= 87 ? 'gold' : ovr >= 83 ? 'silver' : 'bronze');

const initials = (name = '') => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
const roleShort = (role = '') => {
    const r = role.toLowerCase();
    if (r.includes('keep')) return 'WK';
    if (r.includes('all')) return 'AR';
    if (r.includes('bat')) return 'BAT';
    if (r.includes('bowl')) return 'BWL';
    if (r.includes('goal') || r === 'gk') return 'GK';
    if (r.includes('def')) return 'DEF';
    if (r.includes('mid')) return 'MID';
    if (r.includes('for') || r.includes('fwd')) return 'FWD';
    return role.slice(0, 3).toUpperCase() || 'PLY';
};

const TEAM = {
    A: { text: 'text-neon-green', bg: 'bg-neon-green', glow: 'shadow-[0_0_60px_rgba(57,255,20,0.45)]', ring: 'ring-neon-green/60' },
    B: { text: 'text-neon-blue', bg: 'bg-neon-blue', glow: 'shadow-[0_0_60px_rgba(0,243,255,0.45)]', ring: 'ring-neon-blue/60' },
};

function CardBack({ pickNo }) {
    return (
        <div className="absolute inset-0 rounded-[1.75rem] overflow-hidden border border-white/20 bg-slate-900 [backface-visibility:hidden] [transform:rotateY(180deg)]">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(57,255,20,0.35),transparent_55%),radial-gradient(circle_at_75%_80%,rgba(0,243,255,0.35),transparent_55%)]" />
            <div className="absolute inset-3 rounded-[1.35rem] border border-white/15 bg-[repeating-linear-gradient(135deg,rgba(255,255,255,0.05)_0_6px,transparent_6px_14px)]" />
            <div className="relative h-full flex flex-col items-center justify-center gap-3">
                <div className="w-16 h-16 rounded-2xl bg-neon-green flex items-center justify-center shadow-[0_0_30px_rgba(57,255,20,0.6)]">
                    <Zap className="w-9 h-9 text-black" fill="black" />
                </div>
                <span className="text-xl font-black italic tracking-tighter">TURF<span className="text-neon-green">X</span></span>
                <span className="text-[10px] font-black uppercase tracking-[0.35em] text-slate-300">Pick #{pickNo}</span>
            </div>
        </div>
    );
}

function CardFront({ player, team, teamName, pickNo, round }) {
    const tier = TIERS[tierFor(player.ovr)];
    const t = TEAM[team];
    return (
        <div className={`absolute inset-0 rounded-[1.75rem] overflow-hidden border-2 ${tier.edge} bg-gradient-to-br ${tier.face} [backface-visibility:hidden]`}>
            {/* foil pattern */}
            <div className="absolute inset-0 opacity-30 mix-blend-overlay bg-[repeating-linear-gradient(115deg,rgba(255,255,255,0.7)_0_2px,transparent_2px_10px)]" />
            <div className="relative h-full flex flex-col p-5">
                <div className={`flex items-start justify-between ${tier.ink}`}>
                    <div className="leading-none">
                        <div className="text-5xl font-black italic tracking-tighter">{player.ovr || 80}</div>
                        <div className="text-xs font-black tracking-widest mt-1">{roleShort(player.role)}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-black/15 text-[9px] font-black uppercase tracking-widest">{tier.label}</span>
                </div>

                <div className="flex-1 flex items-center justify-center">
                    <div className={`w-24 h-24 rounded-full bg-slate-950 ring-4 ${t.ring} flex items-center justify-center`}>
                        <span className={`text-3xl font-black italic ${t.text}`}>{initials(player.name)}</span>
                    </div>
                </div>

                <div className={`text-center ${tier.ink}`}>
                    <div className="text-lg font-black uppercase italic leading-tight truncate">{player.name}</div>
                    <div className="text-[10px] font-bold uppercase tracking-widest opacity-80">{player.role}</div>
                </div>
                <div className="mt-3 rounded-xl bg-slate-950/90 px-3 py-2 flex items-center justify-between">
                    <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">R{round} · Pick {pickNo}</span>
                    <span className={`text-[10px] font-black uppercase tracking-wider truncate max-w-[60%] ${t.text}`}>{teamName}</span>
                </div>
            </div>
        </div>
    );
}

export default function PackReveal({ reveal, teamAName, teamBName, onDone }) {
    const reduce = useReducedMotion();
    const key = reveal?.key;

    useEffect(() => {
        if (!key) return undefined;
        const id = setTimeout(onDone, reduce ? SHOW_MS_REDUCED : SHOW_MS);
        return () => clearTimeout(id);
    }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

    const teamName = reveal ? (reveal.team === 'A' ? teamAName : teamBName) : '';
    const tier = reveal ? TIERS[tierFor(reveal.player.ovr)] : null;
    const flyX = reveal?.team === 'A' ? '-38vw' : '38vw';

    return (
        <>
            {/* Announce every pick for screen readers */}
            <p className="sr-only" aria-live="polite">{reveal ? `${reveal.player.name} picked by ${teamName}` : ''}</p>
            <AnimatePresence>
                {reveal && (
                    <motion.div
                        key={reveal.key}
                        data-testid="pack-reveal"
                        className="keep-dark fixed inset-0 z-[70] flex items-center justify-center pointer-events-none"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0, transition: { duration: reduce ? 0.2 : 0.45, delay: reduce ? 0 : 0.1 } }}
                        aria-hidden
                    >
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(2,6,23,0.75),rgba(2,6,23,0.25)_60%,transparent)]" />

                        {/* light rays behind the card once it turns */}
                        {!reduce && (
                            <motion.div
                                className="absolute w-[560px] h-[560px] rounded-full"
                                style={{ background: `repeating-conic-gradient(from 0deg, ${tier.rays} 0deg 6deg, transparent 6deg 22deg)`, maskImage: 'radial-gradient(circle, black 15%, transparent 65%)', WebkitMaskImage: 'radial-gradient(circle, black 15%, transparent 65%)' }}
                                initial={{ opacity: 0, scale: 0.6, rotate: 0 }}
                                animate={{ opacity: 1, scale: 1, rotate: 40 }}
                                transition={{ opacity: { delay: 0.75, duration: 0.4 }, scale: { delay: 0.75, duration: 0.5 }, rotate: { delay: 0.75, duration: 2.5, ease: 'linear' } }}
                            />
                        )}

                        <div style={{ perspective: 1200 }}>
                            <motion.div
                                className={`relative w-56 h-80 rounded-[1.75rem] ${TEAM[reveal.team].glow}`}
                                style={{ transformStyle: 'preserve-3d' }}
                                initial={reduce ? { opacity: 0, scale: 0.96 } : { opacity: 0, scale: 0.5, y: 80, rotateY: 180 }}
                                animate={reduce ? { opacity: 1, scale: 1 } : { opacity: 1, scale: 1, y: 0, rotateY: 0 }}
                                exit={reduce ? { opacity: 0 } : {
                                    opacity: 0, scale: 0.35, x: flyX, y: 120, rotateZ: reveal.team === 'A' ? -12 : 12,
                                    transition: { duration: 0.5, ease: [0.5, 0, 0.75, 0], opacity: { duration: 0.5, ease: 'easeIn' } },
                                }}
                                transition={reduce ? { duration: 0.25 } : {
                                    opacity: { duration: 0.25 },
                                    scale: { type: 'spring', stiffness: 260, damping: 18 },
                                    y: { type: 'spring', stiffness: 260, damping: 20 },
                                    rotateY: { delay: 0.4, duration: 0.75, ease: [0.2, 0.8, 0.2, 1] },
                                }}
                            >
                                {!reduce && <CardBack pickNo={reveal.pickNo} />}
                                <CardFront player={reveal.player} team={reveal.team} teamName={teamName} pickNo={reveal.pickNo} round={reveal.round} />
                                {/* shine sweep across the face after the flip */}
                                {!reduce && (
                                    <div className="absolute inset-0 rounded-[1.75rem] overflow-hidden pointer-events-none [backface-visibility:hidden]">
                                        <motion.div
                                            className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/60 to-transparent -skew-x-12"
                                            initial={{ x: '-150%' }}
                                            animate={{ x: '250%' }}
                                            transition={{ delay: 1.05, duration: 0.6, ease: 'easeInOut' }}
                                        />
                                    </div>
                                )}
                            </motion.div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}
