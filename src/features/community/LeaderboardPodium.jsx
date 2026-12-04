import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Crown, Medal, Trophy, User } from 'lucide-react';
import apiClient from '../../utils/apiClient';
import CountUp from '../../components/fx/CountUp';
import TiltCard from '../../components/fx/TiltCard';
import { tierFor, nextTier, tierProgress, TIER_STYLE, positionCode } from '../profile/tiers';
import userAvatarImg from '../../assets/images/common/user-avatar.jpg';

export const TierChip = ({ xp, className = '' }) => {
    const tier = tierFor(xp);
    const { accent } = TIER_STYLE[tier.name];
    return (
        <span
            className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[9px] font-black uppercase tracking-widest whitespace-nowrap ${className}`}
            style={{ color: accent, borderColor: `${accent}55`, background: `${accent}14` }}
        >
            {tier.name}
        </span>
    );
};

// Podium order on screen: 2nd, 1st, 3rd
const PLACES = [
    { rank: 2, plinth: 'h-16 sm:h-20', icon: Medal, medal: '#cbd5e1' },
    { rank: 1, plinth: 'h-24 sm:h-28', icon: Crown, medal: '#facc15' },
    { rank: 3, plinth: 'h-12 sm:h-14', icon: Medal, medal: '#d97706' }
];

const fullName = (p) => [p.first_name, p.last_name].filter(Boolean).join(' ') || 'Player';

const PodiumSpot = ({ player, place, isMe, delay }) => {
    const tier = tierFor(player.xp);
    const style = TIER_STYLE[tier.name];
    const first = place.rank === 1;
    const Icon = place.icon;

    return (
        <motion.li
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay, ease: 'easeOut' }}
            className="flex-1 min-w-0 flex flex-col items-center"
            aria-label={`Rank ${place.rank}: ${fullName(player)}, ${tier.name}, ${player.xp} XP`}
        >
            {/* Mini player card in the player's tier colours. It tilts toward the pointer (desktop only),
                and the champion's card floats gently. */}
            <div className={`w-full max-w-[170px] ${first ? 'sm:-mb-1 motion-safe:[animation:float-y_4s_ease-in-out_infinite]' : ''}`}>
            <TiltCard max={16} scale={1.06} glareOpacity={0.28} radius="1rem">
            <div
                className="relative w-full rounded-2xl p-[1.5px] transition-shadow duration-300"
                style={{ background: `linear-gradient(160deg, ${style.accent}, transparent 60%)`, boxShadow: `0 0 ${first ? 40 : 24}px ${style.glow}` }}
            >
                <div className="relative rounded-[15px] overflow-hidden px-2 sm:px-3 pt-4 pb-3 text-center" style={{ background: style.face }}>
                    <div className="absolute inset-0 bg-slate-950/45" />
                    <div className="relative">
                        <Icon className={`mx-auto mb-1 ${first ? 'w-6 h-6' : 'w-5 h-5'}`} style={{ color: place.medal, filter: `drop-shadow(0 0 8px ${place.medal}99)` }} />
                        <div className={`mx-auto rounded-full overflow-hidden border-2 bg-slate-800 ${first ? 'w-16 h-16 sm:w-20 sm:h-20' : 'w-12 h-12 sm:w-16 sm:h-16'}`} style={{ borderColor: style.accent }}>
                            <img src={player.user_profile || userAvatarImg} alt="" className="w-full h-full object-cover" />
                        </div>
                        <p className="mt-2 text-xs sm:text-sm font-black text-white truncate">{player.first_name || 'Player'}</p>
                        <p className="text-[9px] font-black uppercase tracking-widest truncate" style={{ color: style.accent }}>
                            {tier.name}<span className="hidden sm:inline"> · {positionCode(player.primaryRole)}</span>
                        </p>
                        <p className="mt-1.5 text-base sm:text-xl font-black text-white tabular-nums">
                            <CountUp value={player.xp || 0} /> <span className="text-[9px] text-slate-400">XP</span>
                        </p>
                        {isMe && <span className="absolute -top-3 -right-1 px-1.5 py-0.5 rounded bg-white text-black text-[8px] font-black uppercase">You</span>}
                    </div>
                </div>
            </div>
            </TiltCard>
            </div>

            {/* Plinth */}
            <div
                className={`mt-3 w-full rounded-t-2xl border border-b-0 border-white/10 flex items-start justify-center pt-2 ${place.plinth}`}
                style={{ background: `linear-gradient(180deg, ${style.accent}26, transparent)` }}
            >
                <span className="text-2xl sm:text-3xl font-black italic text-white/80">{place.rank}</span>
            </div>
        </motion.li>
    );
};

const RankRow = ({ player, rank, isMe, index }) => {
    const tier = tierFor(player.xp);
    const next = nextTier(player.xp);
    const { accent } = TIER_STYLE[tier.name];
    return (
        <motion.li
            initial={{ opacity: 0, x: 16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: Math.min(index, 6) * 0.05 }}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-2xl border ${isMe ? 'bg-white/[0.07] border-white/20' : 'bg-white/[0.02] border-transparent hover:border-white/10'} transition-colors`}
        >
            <span className="w-6 text-center text-xs font-black text-slate-500 tabular-nums">{rank}</span>
            <img src={player.user_profile || userAvatarImg} alt="" className="w-9 h-9 rounded-full object-cover border-2 bg-slate-800 shrink-0" style={{ borderColor: `${accent}88` }} />
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                    <p className="text-sm font-bold text-white truncate">{fullName(player)}</p>
                    {isMe && <span className="px-1.5 py-0.5 rounded bg-white text-black text-[8px] font-black uppercase shrink-0">You</span>}
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                    <TierChip xp={player.xp} />
                    <div className="flex-1 h-1 rounded-full bg-white/[0.06] overflow-hidden" title={next ? `${next.from - player.xp} XP to ${next.name}` : 'Top tier'}>
                        <span className="block h-full rounded-full" style={{ width: `${tierProgress(player.xp)}%`, background: accent }} />
                    </div>
                </div>
            </div>
            <p className="text-sm font-black text-white tabular-nums shrink-0">{(player.xp || 0).toLocaleString('en-IN')}<span className="ml-1 text-[9px] text-slate-500">XP</span></p>
        </motion.li>
    );
};

const Skeleton = ({ className = '' }) => <div className={`animate-pulse rounded-2xl bg-white/[0.06] ${className}`} />;

/** Season leaderboard: a top-three podium plus ranks 4-10, coloured by each player's skill tier. */
export default function LeaderboardPodium({ meId }) {
    const [players, setPlayers] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        apiClient.get('/leaderboard')
            .then((res) => { if (res.data?.success) setPlayers(res.data.data || []); })
            .catch((err) => console.error('Leaderboard Fetch Error:', err))
            .finally(() => setLoading(false));
    }, []);

    const top = players.slice(0, 3);
    const rest = players.slice(3, 10);

    return (
        <section aria-labelledby="hall-title" className="relative rounded-[2.5rem] border border-white/10 bg-slate-900/50 p-5 sm:p-8 overflow-hidden">
            <div className="absolute -top-24 left-1/3 w-96 h-96 bg-neon-yellow/[0.07] rounded-full blur-[100px] pointer-events-none" />
            <div className="relative flex flex-wrap items-end justify-between gap-3 mb-8">
                <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.25em] text-neon-yellow mb-1 flex items-center gap-2"><Trophy className="w-3.5 h-3.5" />Season leaderboard</p>
                    <h2 id="hall-title" className="text-3xl sm:text-4xl font-black italic uppercase tracking-tight">Hall of <span className="text-neon-yellow">fame</span></h2>
                </div>
                <p className="text-xs text-slate-500 max-w-xs">Earn XP by booking, checking in, posting and helping others. Your tier sets your card colour.</p>
            </div>

            {loading ? (
                <div className="relative grid lg:grid-cols-[1.1fr_1fr] gap-8">
                    <div className="flex items-end gap-3 h-72"><Skeleton className="flex-1 h-52" /><Skeleton className="flex-1 h-64" /><Skeleton className="flex-1 h-44" /></div>
                    <div className="space-y-2">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-14" />)}</div>
                </div>
            ) : players.length === 0 ? (
                <div className="py-14 text-center text-slate-500">
                    <User className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    <p className="text-sm">The season just started. Book a game to get on the board.</p>
                </div>
            ) : (
                <div className="relative grid lg:grid-cols-[1.1fr_1fr] gap-8 items-end">
                    <ol className="flex items-end gap-2 sm:gap-4" aria-label="Top three players">
                        {PLACES.map((place, i) => {
                            const player = top[place.rank - 1];
                            if (!player) return <li key={place.rank} className="flex-1" aria-hidden />;
                            return <PodiumSpot key={player._id} player={player} place={place} isMe={player._id === meId} delay={[0.15, 0, 0.3][i]} />;
                        })}
                    </ol>
                    {rest.length > 0 && (
                        <ol start={4} className="space-y-1.5" aria-label="Ranks 4 to 10">
                            {rest.map((p, i) => <RankRow key={p._id} player={p} rank={i + 4} index={i} isMe={p._id === meId} />)}
                        </ol>
                    )}
                </div>
            )}
        </section>
    );
}
