// Knockout bracket helpers for the pages. The rules live on the server (Mern-Backend/utils/bracket.js);
// buildDraft mirrors its draw so organisers can preview a draw before making it.

export const roundName = (round, rounds) => {
    const teams = 2 ** (rounds - round + 1);
    return { 2: 'Final', 4: 'Semi-finals', 8: 'Quarter-finals' }[teams] || `Round of ${teams}`;
};

export const hasDraw = (t) => Boolean(t && t.bracket && Array.isArray(t.bracket.matches) && t.bracket.matches.length);
export const isPlayed = (m) => Boolean(m && m.winner && !m.bye);
export const playedCount = (bracket) => (bracket?.matches || []).filter(isPlayed).length;
export const sameId = (a, b) => a != null && b != null && String(a) === String(b);

/** Match number shown on the bracket (M1, M2, ...), counted round by round. */
export const matchNumber = (bracket, match) => {
    let n = 0;
    for (let r = 1; r < match.round; r++) n += bracket.size / 2 ** r;
    return n + match.slot + 1;
};

const nextPow2 = (n) => 2 ** Math.ceil(Math.log2(Math.max(2, n)));
const seedPositions = (size) => {
    let order = [1, 2];
    while (order.length < size) {
        const n = order.length * 2;
        order = order.flatMap((s) => [s, n + 1 - s]);
    }
    return order;
};

/** A preview of the draw for teams in seed order ([{ regId, name }]), with byes already through. */
export const buildDraft = (teams) => {
    const seeded = teams.map((t, i) => ({ regId: t.regId, name: t.name, seed: i + 1 }));
    const size = nextPow2(seeded.length);
    const rounds = Math.log2(size);
    const positions = seedPositions(size);
    const bySeed = (s) => seeded[s - 1] || null;
    const matches = [];
    for (let round = 1; round <= rounds; round++) {
        for (let slot = 0; slot < size / 2 ** round; slot++) {
            matches.push({
                key: `r${round}m${slot}`, round, slot,
                home: round === 1 ? bySeed(positions[2 * slot]) : null,
                away: round === 1 ? bySeed(positions[2 * slot + 1]) : null,
                homeScore: null, awayScore: null, winner: null, bye: false
            });
        }
    }
    matches.filter((m) => m.round === 1 && (!m.home || !m.away)).forEach((m) => {
        m.bye = true;
        m.winner = m.home ? 'home' : 'away';
        if (rounds > 1) {
            const next = matches.find((x) => x.key === `r2m${Math.floor(m.slot / 2)}`);
            next[m.slot % 2 === 0 ? 'home' : 'away'] = m.home || m.away;
        }
    });
    return { size, rounds, teams: seeded, matches, champion: null };
};

/**
 * Where a team stands: { team, state: 'next' | 'waiting' | 'out' | 'champion', match, opponent, round }.
 * 'next' = their next match has both teams; 'waiting' = they wait for the other semi (or similar).
 */
export const teamJourney = (bracket, regIds) => {
    if (!bracket || !bracket.matches) return null;
    const ids = (regIds || []).map(String);
    const team = (bracket.teams || []).find((t) => ids.includes(String(t.regId)));
    if (!team) return null;
    const mine = (m) => [m.home, m.away].some((x) => x && sameId(x.regId, team.regId));
    const theirs = bracket.matches.filter(mine).sort((a, b) => a.round - b.round);

    if (bracket.champion && sameId(bracket.champion.regId, team.regId)) return { team, state: 'champion' };
    const lost = theirs.find((m) => m.winner && !sameId((m.winner === 'home' ? m.home : m.away)?.regId, team.regId));
    if (lost) {
        const opponent = lost.winner === 'home' ? lost.home : lost.away;
        return { team, state: 'out', match: lost, opponent, round: roundName(lost.round, bracket.rounds) };
    }
    const open = theirs.find((m) => !m.winner);
    if (!open) return { team, state: 'waiting' };
    const opponent = sameId(open.home?.regId, team.regId) ? open.away : open.home;
    return { team, state: opponent ? 'next' : 'waiting', match: open, opponent, round: roundName(open.round, bracket.rounds) };
};
