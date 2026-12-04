import React, { useMemo } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Trophy, Crown } from 'lucide-react';
import { inr } from './tournamentUtils';
import { roundName, matchNumber, sameId, teamJourney } from './bracketUtils';

const MATCH_H = 88; // px per first-round match; sets the bracket height

const line = (on) => (on ? 'border-neon-green/60' : 'border-white/15');

const Seat = ({ team, score, won, lost, decided, mine, placeholder }) => {
    if (!team) {
        return (
            <div className="flex items-center gap-2 px-2.5 h-7 text-[11px] font-bold italic text-slate-500 truncate">
                <span className="w-1.5 h-1.5 rounded-full shrink-0 border border-dashed border-slate-500" />
                <span className="truncate">{placeholder}</span>
            </div>
        );
    }
    return (
        <div className={`relative flex items-center gap-2 px-2.5 h-7 text-[11px] transition-colors duration-500 ${mine ? 'bg-neon-blue/10' : ''}`}>
            {won && <span aria-hidden className="absolute left-0 inset-y-1 w-0.5 rounded-full bg-neon-green" />}
            <span className="w-4 shrink-0 text-[9px] font-black text-slate-500 tabular-nums">{team.seed}</span>
            <span className={`flex-1 truncate font-bold ${won ? 'text-white font-black' : lost ? 'text-slate-500' : mine ? 'text-neon-blue' : 'text-slate-200'}`}>
                {team.name}
            </span>
            {mine && <span className="shrink-0 px-1 rounded bg-neon-blue/20 text-[8px] font-black uppercase tracking-wider text-neon-blue">You</span>}
            {decided && score !== null && score !== undefined && (
                <motion.span
                    key={score}
                    initial={{ scale: 1.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 18 }}
                    className={`shrink-0 w-5 text-right font-black tabular-nums ${won ? 'text-neon-green' : 'text-slate-500'}`}
                >
                    {score}
                </motion.span>
            )}
        </div>
    );
};

const MatchCard = ({ bracket, match, mineIds, nextKey, selectedKey, onMatch, stubLeft, stubRight }) => {
    const n = matchNumber(bracket, match);
    const feeder = (side) => `Winner of M${matchNumber(bracket, { round: match.round - 1, slot: match.slot * 2 + (side === 'home' ? 0 : 1) })}`;
    const isMine = (t) => t && mineIds.some((id) => sameId(id, t.regId));
    const decided = Boolean(match.winner);
    const ready = Boolean(match.home && match.away && !match.bye);
    const clickable = Boolean(onMatch && ready);
    const isNext = nextKey === match.key;
    const selected = selectedKey === match.key;
    const label = match.bye
        ? `M${n}: ${(match.home || match.away)?.name} has a bye`
        : `M${n}: ${match.home?.name || feeder('home')} v ${match.away?.name || feeder('away')}${decided ? `, ${match.homeScore}-${match.awayScore}` : ''}`;

    const Tag = clickable ? 'button' : 'div';
    return (
        <div className={`relative w-full ${stubLeft ? 'pl-3' : ''} ${stubRight ? 'pr-3' : ''}`}>
            {stubLeft && <span aria-hidden className={`absolute left-0 top-1/2 w-3 border-t transition-colors duration-700 ${line(match.home || match.away)}`} />}
            {stubRight && <span aria-hidden className={`absolute right-0 top-1/2 w-3 border-t transition-colors duration-700 ${line(decided)}`} />}
            <Tag
                {...(clickable ? { type: 'button', onClick: () => onMatch(match), 'aria-label': `${label}. ${decided ? 'Change' : 'Enter'} the result` } : { 'aria-label': label, role: 'group' })}
                className={`relative block w-full text-left rounded-xl border bg-slate-950/80 divide-y divide-white/5 transition-all duration-300
                    ${match.bye ? 'opacity-50 border-white/5' : selected ? 'border-neon-purple ring-2 ring-neon-purple/40' : isNext ? 'border-neon-blue ring-2 ring-neon-blue/30 shadow-[0_0_24px_rgba(0,243,255,0.18)]' : decided ? 'border-white/10' : ready ? 'border-neon-yellow/25' : 'border-white/10'}
                    ${clickable ? 'cursor-pointer hover:border-neon-purple/60 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-purple' : ''}`}
            >
                <span className="absolute -top-2 left-2 px-1 text-[8px] font-black tracking-widest text-slate-500 bg-slate-900 rounded">M{n}</span>
                {isNext && (
                    <span className="absolute -top-2 right-2 inline-flex items-center gap-1 px-1.5 rounded bg-neon-blue text-[8px] font-black uppercase tracking-wider text-pure-black">
                        <span className="w-1 h-1 rounded-full bg-pure-black animate-pulse" />Your next match
                    </span>
                )}
                {!isNext && ready && !decided && (
                    <span className="absolute -top-2 right-2 px-1 rounded bg-slate-900 text-[8px] font-black uppercase tracking-wider text-neon-yellow">To play</span>
                )}
                {['home', 'away'].map((side) => {
                    const team = match[side];
                    return (
                        <Seat
                            key={side}
                            team={team}
                            score={side === 'home' ? match.homeScore : match.awayScore}
                            decided={decided && !match.bye}
                            won={decided && match.winner === side && !match.bye}
                            lost={decided && match.winner !== side && !match.bye}
                            mine={isMine(team)}
                            placeholder={match.round === 1 ? 'Bye' : feeder(side)}
                        />
                    );
                })}
            </Tag>
        </div>
    );
};

/**
 * The knockout bracket as it stands: results, who went through, and the champion.
 * highlight: registration ids of the viewer's team(s). onMatch: makes playable matches clickable (organisers).
 */
export default function LiveBracket({ bracket, highlight = [], onMatch, selectedKey, prizePool }) {
    const reduce = useReducedMotion();
    const mineIds = useMemo(() => highlight.map(String), [highlight]);
    const journey = useMemo(() => teamJourney(bracket, mineIds), [bracket, mineIds]);
    const nextKey = journey && journey.state === 'next' ? journey.match.key : null;

    const rounds = useMemo(() => {
        const out = [];
        for (let r = 1; r <= bracket.rounds; r++) {
            out.push({ round: r, name: roundName(r, bracket.rounds), matches: bracket.matches.filter((m) => m.round === r).sort((a, b) => a.slot - b.slot) });
        }
        return out;
    }, [bracket]);

    const champion = bracket.champion && bracket.champion.name ? bracket.champion : null;
    const championMine = champion && mineIds.some((id) => sameId(id, champion.regId));
    const height = Math.max(bracket.size / 2, 1) * MATCH_H;
    const cols = `repeat(${rounds.length}, minmax(168px, 1fr)) minmax(128px, 0.85fr)`;
    const enter = (i) => (reduce ? {} : { initial: { opacity: 0, x: -14 }, animate: { opacity: 1, x: 0 }, transition: { duration: 0.45, delay: i * 0.09, ease: 'easeOut' } });
    const common = { bracket, mineIds, nextKey, selectedKey, onMatch };

    return (
        <div>
            <div className="overflow-x-auto overscroll-x-contain -mx-1 px-1 pt-2 pb-3 snap-x snap-mandatory sm:snap-none">
                <div className="w-full" style={{ minWidth: rounds.length * 168 + 136 }}>
                    <div className="grid mb-3" style={{ gridTemplateColumns: cols }}>
                        {rounds.map((r) => (
                            <p key={r.name} className="snap-start text-[9px] font-black uppercase tracking-[0.2em] text-slate-500 pl-3">{r.name}</p>
                        ))}
                        <p className="snap-start text-[9px] font-black uppercase tracking-[0.2em] text-neon-yellow pl-3">Champion</p>
                    </div>

                    <div className="grid" style={{ gridTemplateColumns: cols, height }}>
                        {rounds.map((round, r) => {
                            const last = r === rounds.length - 1;
                            if (last) {
                                return (
                                    <motion.div key={round.name} {...enter(r)} className="flex items-center">
                                        <MatchCard {...common} match={round.matches[0]} stubLeft={r > 0} stubRight />
                                    </motion.div>
                                );
                            }
                            const pairs = [];
                            for (let i = 0; i < round.matches.length; i += 2) pairs.push(round.matches.slice(i, i + 2));
                            return (
                                <motion.div key={round.name} {...enter(r)} className="flex flex-col">
                                    {pairs.map((pair) => (
                                        <div key={pair[0].key} className="relative flex-1 flex flex-col pr-3">
                                            <span aria-hidden className={`absolute right-0 top-1/4 h-1/4 w-3 border-t border-r rounded-tr-md transition-colors duration-700 ${line(pair[0].winner)}`} />
                                            <span aria-hidden className={`absolute right-0 top-1/2 h-1/4 w-3 border-b border-r rounded-br-md transition-colors duration-700 ${line(pair[1]?.winner)}`} />
                                            {pair.map((m) => (
                                                <div key={m.key} className="flex-1 flex items-center">
                                                    <MatchCard {...common} match={m} stubLeft={r > 0} />
                                                </div>
                                            ))}
                                        </div>
                                    ))}
                                </motion.div>
                            );
                        })}

                        <motion.div {...enter(rounds.length)} className="flex items-center pl-3 relative">
                            <span aria-hidden className={`absolute left-0 top-1/2 w-3 border-t transition-colors duration-700 ${line(champion)}`} />
                            <AnimatePresence mode="wait" initial={false}>
                                {champion ? (
                                    <motion.div
                                        key="champ"
                                        initial={reduce ? false : { scale: 0.6, opacity: 0, rotate: -6 }}
                                        animate={{ scale: 1, opacity: 1, rotate: 0 }}
                                        exit={{ scale: 0.8, opacity: 0 }}
                                        transition={{ type: 'spring', stiffness: 260, damping: 16 }}
                                        className="relative w-full rounded-2xl border border-neon-yellow/50 bg-gradient-to-b from-neon-yellow/25 to-neon-yellow/[0.04] p-3 text-center shadow-[0_0_40px_rgba(250,204,21,0.25)] overflow-hidden"
                                    >
                                        {!reduce && <span aria-hidden className="absolute inset-0 bg-[linear-gradient(110deg,transparent_30%,rgba(255,255,255,0.18)_50%,transparent_70%)] bg-[length:250%_100%] animate-[bracket-shimmer_2.8s_linear_infinite]" />}
                                        <Crown className="relative w-6 h-6 mx-auto text-neon-yellow drop-shadow-[0_0_10px_rgba(250,204,21,0.7)]" />
                                        <p className="relative mt-1 text-[9px] font-black uppercase tracking-widest text-neon-yellow">Champions</p>
                                        <p className={`relative text-sm font-black leading-tight break-words ${championMine ? 'text-neon-blue' : 'text-white'}`}>{champion.name}</p>
                                        {prizePool > 0 && <p className="relative mt-1 text-[10px] font-bold text-slate-400 tabular-nums">{inr(prizePool)}</p>}
                                    </motion.div>
                                ) : (
                                    <motion.div key="prize" initial={false} exit={{ opacity: 0 }} className="w-full rounded-2xl border border-neon-yellow/30 bg-gradient-to-b from-neon-yellow/15 to-transparent p-3 text-center shadow-[0_0_30px_rgba(250,204,21,0.12)]">
                                        <Trophy className="w-6 h-6 mx-auto text-neon-yellow drop-shadow-[0_0_10px_rgba(250,204,21,0.6)]" />
                                        <p className="mt-1 text-[9px] font-black uppercase tracking-widest text-slate-400">{prizePool > 0 ? 'Prize' : 'To be decided'}</p>
                                        {prizePool > 0 && <p className="text-sm font-black text-white tabular-nums">{inr(prizePool)}</p>}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </motion.div>
                    </div>
                </div>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-[10px] font-bold text-slate-500">
                <span className="flex items-center gap-1.5"><span className="w-0.5 h-3 rounded-full bg-neon-green" />Went through</span>
                {mineIds.length > 0 && journey && <span className="flex items-center gap-1.5"><span className="px-1 rounded bg-neon-blue/20 text-[8px] font-black uppercase text-neon-blue">You</span>Your team</span>}
                {bracket.matches.some((m) => m.bye) && <span className="flex items-center gap-1.5"><span className="w-3 h-2 rounded-sm border border-white/10 opacity-50" />Bye: the top seed goes straight through</span>}
                <span className="sm:ml-auto">Numbers beside each team are their seeds.</span>
            </div>
        </div>
    );
}
