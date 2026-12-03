import React from 'react';
import { Trophy } from 'lucide-react';
import { inr } from './tournamentUtils';

const ROUND_NAMES = { 2: 'Final', 4: 'Semi-finals', 8: 'Quarter-finals', 16: 'Round of 16' };
const MATCH_H = 64; // px per first-round match, sets the bracket height

const nextPow2 = (n) => 2 ** Math.ceil(Math.log2(Math.max(n, 2)));

const SEAT_STYLE = {
    team: 'text-white',
    open: 'text-slate-500 italic',
    bye: 'text-slate-600',
    tbd: 'text-slate-400'
};

const Seat = ({ kind, label }) => (
    <div className={`flex items-center gap-2 px-2.5 h-[22px] text-[10px] font-bold truncate ${SEAT_STYLE[kind]}`}>
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${kind === 'team' ? 'bg-neon-green' : kind === 'open' ? 'border border-dashed border-slate-500' : 'bg-white/10'}`} />
        <span className="truncate">{label}</span>
    </div>
);

const Match = ({ seats, number, stubLeft, stubRight }) => (
    <div className={`relative w-full ${stubLeft ? 'pl-3' : ''} ${stubRight ? 'pr-3' : ''}`}>
        {stubLeft && <span aria-hidden className="absolute left-0 top-1/2 w-3 border-t border-white/15" />}
        {stubRight && <span aria-hidden className="absolute right-0 top-1/2 w-3 border-t border-white/15" />}
        <div className="relative rounded-lg border border-white/10 bg-slate-950/80 divide-y divide-white/5">
            <span className="absolute -top-2 left-2 px-1 text-[8px] font-black tracking-widest text-slate-600 bg-slate-900 rounded">M{number}</span>
            <Seat {...seats[0]} />
            <Seat {...seats[1]} />
        </div>
    </div>
);

/**
 * A knockout bracket outline for a tournament: who is in, which seats are still open, and the path to the final.
 * The real draw happens after registration closes, so teams are shown by seed only.
 */
export default function BracketPreview({ total, registered, prizePool }) {
    const capped = Math.min(Math.max(total, 2), 16);
    const size = Math.max(nextPow2(capped), 4);
    const fromGroups = total > 16;

    // Seat i is seed i+1. Byes go to the highest seeds' opponents, as in a standard draw.
    const seat = (i) => {
        if (fromGroups) return { kind: 'tbd', label: `Group qualifier ${i + 1}` };
        if (i < registered) return { kind: 'team', label: `Seed ${i + 1}` };
        if (i < total) return { kind: 'open', label: 'Open slot' };
        return { kind: 'bye', label: 'Bye' };
    };

    const rounds = [];
    let nextNumber = 1;
    for (let teams = size; teams >= 2; teams /= 2) {
        const r = rounds.length;
        const first = nextNumber;
        const prevFirst = r > 0 ? rounds[r - 1].first : 0;
        const matches = Array.from({ length: teams / 2 }, (_, k) => ({
            number: first + k,
            seats: r === 0
                ? [seat(k), seat(size - 1 - k)]
                : [0, 1].map((x) => ({ kind: 'tbd', label: `Winner M${prevFirst + 2 * k + x}` }))
        }));
        rounds.push({ name: ROUND_NAMES[teams] || `Round of ${teams}`, first, matches });
        nextNumber += teams / 2;
    }

    const height = (size / 2) * MATCH_H;
    const cols = `repeat(${rounds.length}, minmax(140px, 1fr)) minmax(110px, 0.8fr)`;

    return (
        <div>
            <div className="overflow-x-auto -mx-1 px-1 pb-2">
                <div className="min-w-max sm:min-w-0">
                    <div className="grid mb-3" style={{ gridTemplateColumns: cols }}>
                        {rounds.map((r) => (
                            <p key={r.name} className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-500 pl-3">{r.name}</p>
                        ))}
                        <p className="text-[9px] font-black uppercase tracking-[0.2em] text-neon-yellow pl-3">Champion</p>
                    </div>

                    <div className="grid" style={{ gridTemplateColumns: cols, height }}>
                        {rounds.map((round, r) => {
                            const last = r === rounds.length - 1;
                            if (last) {
                                return (
                                    <div key={round.name} className="flex items-center">
                                        <Match {...round.matches[0]} stubLeft={r > 0} stubRight />
                                    </div>
                                );
                            }
                            const pairs = [];
                            for (let i = 0; i < round.matches.length; i += 2) pairs.push(round.matches.slice(i, i + 2));
                            return (
                                <div key={round.name} className="flex flex-col">
                                    {pairs.map((pair) => (
                                        <div key={pair[0].number} className="relative flex-1 flex flex-col pr-3">
                                            <span aria-hidden className="absolute right-0 top-1/4 bottom-1/4 w-3 border-y border-r border-white/15 rounded-r-md" />
                                            {pair.map((m) => (
                                                <div key={m.number} className="flex-1 flex items-center">
                                                    <Match {...m} stubLeft={r > 0} />
                                                </div>
                                            ))}
                                        </div>
                                    ))}
                                </div>
                            );
                        })}

                        <div className="flex items-center pl-3 relative">
                            <span aria-hidden className="absolute left-0 top-1/2 w-3 border-t border-white/15" />
                            <div className="w-full rounded-2xl border border-neon-yellow/30 bg-gradient-to-b from-neon-yellow/15 to-transparent p-3 text-center shadow-[0_0_30px_rgba(250,204,21,0.12)]">
                                <Trophy className="w-6 h-6 mx-auto text-neon-yellow drop-shadow-[0_0_10px_rgba(250,204,21,0.6)]" />
                                <p className="mt-1 text-[9px] font-black uppercase tracking-widest text-slate-400">Prize</p>
                                <p className="text-sm font-black text-white tabular-nums">{inr(prizePool)}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[10px] font-bold text-slate-500">
                <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-neon-green" />Registered squad</span>
                <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full border border-dashed border-slate-500" />Open slot</span>
                {!fromGroups && size > total && <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-white/10" />Bye (top seed advances)</span>}
                <span className="sm:ml-auto">{fromGroups ? `${total} squads play a group stage; the top 16 reach the knockouts.` : 'Seeds are drawn once registration closes.'}</span>
            </div>
        </div>
    );
}
