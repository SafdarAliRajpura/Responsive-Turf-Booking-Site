import cricketImg from '../../assets/images/home/cricket.jpg';
import footballImg from '../../assets/images/home/night-football.jpg';
import badmintonImg from '../../assets/images/home/badminton.jpg';

// Tournament dates are stored as strings: "2026-04-29" or "April 15, 2026". Times as "18:00" or "09:00 AM".
export const parseDay = (value) => {
    if (!value) return null;
    const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value).trim());
    const d = iso ? new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])) : new Date(value);
    if (Number.isNaN(d.getTime())) return null;
    d.setHours(0, 0, 0, 0);
    return d;
};

const withTime = (day, time) => {
    const d = new Date(day);
    const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec(String(time || '').trim());
    if (m) {
        let h = Number(m[1]) % 24;
        if (m[3]) h = (h % 12) + (/pm/i.test(m[3]) ? 12 : 0);
        d.setHours(h, Number(m[2]), 0, 0);
    }
    return d;
};

/** When the event kicks off (date + time). */
export const kickoffOf = (t) => {
    const day = parseDay(t.date);
    return day ? withTime(day, t.time) : null;
};

/** When registration closes: the end of the last registration day, or kick-off if there is none. Matches the API. */
export const deadlineOf = (t) => {
    const last = parseDay(t.lastRegistrationDate);
    if (last) { last.setHours(23, 59, 59, 999); return last; }
    return kickoffOf(t);
};

export const fallbackImage = (category) =>
    category === 'Cricket' ? cricketImg : /badminton|pickleball|tennis/i.test(category || '') ? badmintonImg : footballImg;

export const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export const formatDay = (d) => (d ? d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }) : 'Date TBA');
export const formatTime = (d) => (d ? d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) : '');

// Open → Filling Fast → Housefull / Closed → Live (results coming in) → Completed
export const STATUS_STYLE = {
    Open: { chip: 'bg-slate-950/85 border-neon-green/50 text-neon-green', dot: 'bg-neon-green animate-pulse', bar: 'bg-neon-green' },
    'Filling Fast': { chip: 'bg-slate-950/85 border-neon-yellow/50 text-neon-yellow', dot: 'bg-neon-yellow animate-pulse', bar: 'bg-neon-yellow' },
    Housefull: { chip: 'bg-slate-950/85 border-red-500/50 text-red-400', dot: 'bg-red-500', bar: 'bg-red-500' },
    Closed: { chip: 'bg-slate-950/85 border-white/15 text-slate-300', dot: 'bg-slate-400', bar: 'bg-slate-500' },
    Live: { chip: 'bg-slate-950/85 border-neon-pink/50 text-neon-pink', dot: 'bg-neon-pink animate-pulse', bar: 'bg-neon-pink' },
    Completed: { chip: 'bg-slate-950/85 border-white/10 text-slate-400', dot: 'bg-slate-500', bar: 'bg-slate-600' }
};

export const isOpen = (t) => t.status === 'Open' || t.status === 'Filling Fast';

/** Knockout rounds to the final, matching BracketPreview (more than 16 squads play groups into a round of 16). */
export const bracketRounds = (total) => Math.log2(Math.max(2 ** Math.ceil(Math.log2(Math.min(Math.max(total, 2), 16))), 4));

/** Maps an API tournament to what the pages render. The API's computed state wins over local guesses. */
export const toTournament = (t) => {
    const total = Number(t.totalSlots || 0);
    const registered = Number(t.registeredTeams || 0);
    const slotsLeft = t.slotsLeft ?? Math.max(0, total - registered);
    const raw = t.computedStatus || t.status;

    let status;
    if (raw === 'Completed') status = 'Completed';
    else if (raw === 'Ongoing') status = 'Live';
    else if (slotsLeft === 0) status = 'Housefull';
    else if (t.isRegistrationOpen === false) status = 'Closed';
    else if (slotsLeft <= 2 || (total && slotsLeft / total <= 0.35)) status = 'Filling Fast';
    else status = 'Open';

    return {
        id: t._id,
        name: t.name,
        category: t.category,
        description: t.description,
        image: t.image || fallbackImage(t.category),
        status,
        kickoff: kickoffOf(t),
        deadline: deadlineOf(t),
        location: t.location,
        prizePool: Number(t.prizePool || 0),
        entryFee: Number(t.entryFee || 0),
        format: t.teamSize ? `${t.teamSize}v${t.teamSize}` : (t.format || 'Open'),
        teamSize: Number(t.teamSize || 0),
        minPlayers: Number(t.minPlayers || 0),
        maxPlayers: Number(t.maxPlayers || 0),
        totalSlots: total,
        registered,
        slotsLeft,
        closedReason: t.closedReason || null,
        bracket: t.bracket && Array.isArray(t.bracket.matches) && t.bracket.matches.length ? t.bracket : null,
        champion: t.bracket && t.bracket.champion && t.bracket.champion.name ? t.bracket.champion : null
    };
};
