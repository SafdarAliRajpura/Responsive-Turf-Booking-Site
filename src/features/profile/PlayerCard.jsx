import React, { useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { RotateCw } from 'lucide-react';
import { TIER_STYLE, overall, positionCode, tierFor, nextTier, tierProgress } from './tiers';

const canHover = () => typeof window !== 'undefined' && window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;

const Stat = ({ label, value, accent }) => (
    <div className="flex flex-col items-center leading-none">
        <span className="text-[19px] font-black tabular-nums text-white" style={{ textShadow: `0 0 12px ${accent}55` }}>{value}</span>
        <span className="mt-1 text-[8px] font-black uppercase tracking-[0.2em] text-white/60">{label}</span>
    </div>
);

const Row = ({ label, value }) => (
    <div className="flex items-center justify-between py-2 border-b border-white/10 last:border-0">
        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50">{label}</span>
        <span className="text-sm font-black text-white tabular-nums">{value}</span>
    </div>
);

const compact = (n) => (n >= 10000 ? `${Math.round(n / 1000)}k` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));

/**
 * Collectible player card: tilts toward the pointer with a holographic sheen,
 * and flips (click, Enter or Space) to show the career numbers on the back.
 */
export default function PlayerCard({ user, photo }) {
    const reduceMotion = useReducedMotion();
    const tilt = useRef(null);
    const frame = useRef(0);
    const [flipped, setFlipped] = useState(false);
    const interactive = !reduceMotion && canHover();

    const xp = user.xp || 0;
    const tier = tierFor(xp);
    const next = nextTier(xp);
    const style = TIER_STYLE[tier.name];
    const stats = user.stats || {};
    const first = (user.first_name || 'Player').trim();
    const last = (user.last_name || '').trim();
    const playerId = String(user._id || '000000').slice(-6).toUpperCase();
    const memberSince = user.createdAt ? new Date(user.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) : '—';
    const sports = (user.favoriteSports || []).filter(Boolean);

    const setVars = (vars) => {
        cancelAnimationFrame(frame.current);
        frame.current = requestAnimationFrame(() => {
            const el = tilt.current;
            if (!el) return;
            Object.entries(vars).forEach(([k, v]) => el.style.setProperty(k, v));
        });
    };

    const handleMove = (e) => {
        if (!interactive) return;
        const r = tilt.current.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        setVars({ '--rx': `${(0.5 - py) * 18}deg`, '--ry': `${(px - 0.5) * 22}deg`, '--mx': `${px * 100}%`, '--my': `${py * 100}%`, '--shine': '1', '--speed': '80ms' });
    };
    const handleLeave = () => {
        if (!interactive) return;
        setVars({ '--rx': '0deg', '--ry': '0deg', '--mx': '50%', '--my': '50%', '--shine': '0', '--speed': '700ms' });
    };

    const flip = () => setFlipped((f) => !f);
    const onKey = (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            flip();
        }
    };

    const face = 'absolute inset-0 rounded-[28px] overflow-hidden [backface-visibility:hidden] [-webkit-backface-visibility:hidden]';

    return (
        <div className="flex flex-col items-center">
            <div className="keep-dark relative w-full max-w-[320px]" style={{ perspective: 1200 }}>
                {/* tier glow behind the card */}
                <div className="absolute inset-6 rounded-[40px] blur-3xl opacity-70 pointer-events-none" style={{ background: style.glow }} />

                <div
                    ref={tilt}
                    onPointerMove={handleMove}
                    onPointerLeave={handleLeave}
                    className="relative aspect-[5/7]"
                    style={{
                        '--rx': '0deg', '--ry': '0deg', '--mx': '50%', '--my': '50%', '--shine': '0', '--speed': '700ms',
                        transform: 'rotateX(var(--rx)) rotateY(var(--ry))',
                        transition: 'transform var(--speed) cubic-bezier(0.22, 1, 0.36, 1)',
                        transformStyle: 'preserve-3d'
                    }}
                >
                    <div
                        role="button"
                        tabIndex={0}
                        aria-pressed={flipped}
                        aria-label={flipped ? 'Player card, showing career stats. Activate to flip to the front.' : `Player card for ${first} ${last}, overall ${overall(xp)}. Activate to flip for career stats.`}
                        onClick={flip}
                        onKeyDown={onKey}
                        className="absolute inset-0 cursor-pointer rounded-[28px] focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-green focus-visible:ring-offset-4 focus-visible:ring-offset-slate-950"
                        style={{
                            transformStyle: 'preserve-3d',
                            transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                            transition: reduceMotion ? 'none' : 'transform 0.8s cubic-bezier(0.22, 1, 0.36, 1)'
                        }}
                    >
                        {/* FRONT */}
                        <div className={face} style={{ background: style.face, boxShadow: `inset 0 0 0 1px ${style.accent}55, 0 30px 60px -20px rgba(0,0,0,.8)` }}>
                            {/* fine diagonal texture */}
                            <div className="absolute inset-0 opacity-[0.12]" style={{ backgroundImage: 'repeating-linear-gradient(135deg, rgba(255,255,255,.5) 0 1px, transparent 1px 9px)' }} />
                            {/* inner frame */}
                            <div className="absolute inset-3 rounded-[20px] border" style={{ borderColor: `${style.accent}40` }} />

                            {/* rating + position */}
                            <div className="absolute top-7 left-7 flex flex-col items-center leading-none z-10">
                                <span className="text-[54px] font-black italic tracking-tighter text-white" style={{ textShadow: `0 2px 20px ${style.glow}` }}>{overall(xp)}</span>
                                <span className="mt-1 text-sm font-black tracking-[0.2em]" style={{ color: style.accent }}>{positionCode(user.primaryRole)}</span>
                                <span className="mt-3 h-px w-8" style={{ background: `${style.accent}80` }} />
                                <span className="mt-3 text-[9px] font-black uppercase tracking-[0.25em] text-white/70 [writing-mode:vertical-rl] rotate-180">{tier.name}</span>
                            </div>

                            {/* photo */}
                            <div className="absolute top-8 right-6 w-[62%] aspect-square">
                                <div className="absolute inset-0 rounded-full blur-2xl opacity-60" style={{ background: style.glow }} />
                                <img
                                    src={photo}
                                    alt=""
                                    draggable={false}
                                    className="relative w-full h-full object-cover rounded-full border-4"
                                    style={{ borderColor: `${style.accent}66`, maskImage: 'linear-gradient(to bottom, #000 70%, transparent 100%)', WebkitMaskImage: 'linear-gradient(to bottom, #000 70%, transparent 100%)' }}
                                />
                            </div>

                            {/* name band */}
                            <div className="absolute left-0 right-0 top-[58%] text-center px-6">
                                <p className="text-[11px] font-black uppercase tracking-[0.35em] text-white/60 truncate">{first}</p>
                                <p className="text-[28px] leading-none font-black italic uppercase tracking-tight text-white truncate">{last || first}</p>
                                <div className="mx-auto mt-3 h-px w-3/4" style={{ background: `linear-gradient(90deg, transparent, ${style.accent}, transparent)` }} />
                            </div>

                            {/* stats */}
                            <div className="absolute left-6 right-6 bottom-12 grid grid-cols-3 gap-y-3">
                                <Stat label="XP" value={compact(xp)} accent={style.accent} />
                                <Stat label="Rank" value={`#${user.rank || 1}`} accent={style.accent} />
                                <Stat label="Matches" value={stats.totalBookings || 0} accent={style.accent} />
                                <Stat label="Cups" value={stats.tournamentEntries || 0} accent={style.accent} />
                                <Stat label="Posts" value={stats.discussionsCreated || 0} accent={style.accent} />
                                <Stat label="Badges" value={user.badges?.length || 0} accent={style.accent} />
                            </div>

                            <div className="absolute bottom-5 left-0 right-0 flex items-center justify-center gap-2 text-[8px] font-black uppercase tracking-[0.3em] text-white/45">
                                <span>Turf<span style={{ color: style.accent }}>X</span></span>
                                <span className="w-1 h-1 rounded-full bg-white/30" />
                                <span>ID {playerId}</span>
                            </div>

                            {/* holographic foil + glare follow the pointer */}
                            <div
                                className="absolute inset-0 pointer-events-none mix-blend-color-dodge transition-opacity duration-500"
                                style={{
                                    opacity: 'calc(0.25 + var(--shine) * 0.45)',
                                    backgroundImage: 'linear-gradient(115deg, transparent 20%, rgba(255,0,170,.35) 36%, rgba(255,230,0,.35) 44%, rgba(57,255,20,.35) 52%, rgba(0,240,255,.4) 60%, transparent 76%)',
                                    backgroundSize: '250% 250%',
                                    backgroundPosition: 'var(--mx) var(--my)'
                                }}
                            />
                            <div
                                className="absolute inset-0 pointer-events-none mix-blend-overlay"
                                style={{ opacity: 'var(--shine)', background: 'radial-gradient(circle at var(--mx) var(--my), rgba(255,255,255,.55), transparent 45%)', transition: 'opacity .4s' }}
                            />
                        </div>

                        {/* BACK */}
                        <div className={face} style={{ transform: 'rotateY(180deg)', background: style.face, boxShadow: `inset 0 0 0 1px ${style.accent}55` }}>
                            <div className="absolute inset-0 bg-slate-950/75" />
                            <div className="absolute inset-3 rounded-[20px] border" style={{ borderColor: `${style.accent}40` }} />
                            <div className="relative h-full flex flex-col px-8 py-8">
                                <p className="text-[9px] font-black uppercase tracking-[0.35em]" style={{ color: style.accent }}>Career file</p>
                                <p className="mt-1 text-xl font-black italic uppercase tracking-tight text-white truncate">{first} {last}</p>
                                <p className="text-[10px] font-bold uppercase tracking-widest text-white/50">{user.primaryRole || 'Athlete'} · {tier.name}</p>

                                <div className="mt-5">
                                    <Row label="Matches booked" value={stats.totalBookings || 0} />
                                    <Row label="Tournaments" value={stats.tournamentEntries || 0} />
                                    <Row label="Posts" value={stats.discussionsCreated || 0} />
                                    <Row label="Comments" value={stats.commentsPosted || 0} />
                                    <Row label="Likes received" value={stats.likesReceived || 0} />
                                    <Row label="Member since" value={memberSince} />
                                </div>

                                <div className="mt-auto">
                                    <div className="flex justify-between text-[9px] font-black uppercase tracking-[0.2em] text-white/50 mb-2">
                                        <span>{tier.name}</span>
                                        <span>{next ? `${(next.from - xp).toLocaleString()} XP to ${next.name}` : 'Max tier'}</span>
                                    </div>
                                    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                                        <div className="h-full rounded-full" style={{ width: `${tierProgress(xp)}%`, background: style.accent, boxShadow: `0 0 12px ${style.accent}` }} />
                                    </div>
                                    <p className="mt-4 text-[10px] font-bold uppercase tracking-widest text-white/40 truncate">
                                        {sports.length ? `Plays ${sports.join(' · ')}` : `Player ID ${playerId}`}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <button
                type="button"
                onClick={flip}
                className="mt-6 flex items-center gap-2 px-4 py-2 rounded-full border border-white/10 bg-white/5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 hover:text-white hover:border-white/30 transition-colors"
            >
                <RotateCw className={`w-3.5 h-3.5 transition-transform duration-500 ${flipped ? 'rotate-180' : ''}`} />
                {flipped ? 'Show front' : 'Flip for career stats'}
            </button>
        </div>
    );
}
