// Skill tiers, kept in step with the XP thresholds the backend uses in getMe
export const TIERS = [
    { name: 'Rookie', from: 0, to: 100, ovr: [50, 59] },
    { name: 'Amateur', from: 100, to: 500, ovr: [60, 69] },
    { name: 'Semi-Pro', from: 500, to: 1000, ovr: [70, 79] },
    { name: 'Pro', from: 1000, to: 2500, ovr: [80, 87] },
    { name: 'Elite', from: 2500, to: 5000, ovr: [88, 94] },
    { name: 'Legend', from: 5000, to: Infinity, ovr: [95, 99] }
];

export const tierFor = (xp = 0) => [...TIERS].reverse().find((t) => xp >= t.from) || TIERS[0];

export const nextTier = (xp = 0) => TIERS[TIERS.indexOf(tierFor(xp)) + 1] || null;

// 0-100 progress through the current tier (100 once Legend)
export const tierProgress = (xp = 0) => {
    const t = tierFor(xp);
    if (t.to === Infinity) return 100;
    return Math.min(100, Math.max(0, ((xp - t.from) / (t.to - t.from)) * 100));
};

// Card "overall" rating: each tier covers a band and XP moves you through it
export const overall = (xp = 0) => {
    const t = tierFor(xp);
    const [lo, hi] = t.ovr;
    if (t.to === Infinity) return Math.min(hi, lo + Math.floor((xp - t.from) / 1250));
    return Math.round(lo + ((xp - t.from) / (t.to - t.from)) * (hi - lo));
};

const POSITIONS = {
    Striker: 'ST',
    Midfielder: 'MID',
    Defender: 'DEF',
    Goalkeeper: 'GK',
    'All-Rounder': 'AR',
    'Opening Batsman': 'BAT',
    'Fast Bowler': 'FB',
    'Spin Bowler': 'SB',
    'Wicket Keeper': 'WK'
};
export const positionCode = (role) => POSITIONS[role] || 'ATH';

// Card finish per tier: face gradient, accent colour and the glow behind the card
export const TIER_STYLE = {
    Rookie: { face: 'linear-gradient(150deg,#2a1d12 0%,#7c5a36 45%,#3b2a1a 70%,#1c130b 100%)', accent: '#e0b27a', glow: 'rgba(224,178,122,.35)' },
    Amateur: { face: 'linear-gradient(150deg,#1e293b 0%,#94a3b8 45%,#334155 70%,#0f172a 100%)', accent: '#e2e8f0', glow: 'rgba(226,232,240,.3)' },
    'Semi-Pro': { face: 'linear-gradient(150deg,#022c22 0%,#16a34a 45%,#052e16 72%,#01140d 100%)', accent: '#39ff14', glow: 'rgba(57,255,20,.35)' },
    Pro: { face: 'linear-gradient(150deg,#0c1a3a 0%,#0ea5e9 45%,#082f49 72%,#020617 100%)', accent: '#00f0ff', glow: 'rgba(0,240,255,.35)' },
    Elite: { face: 'linear-gradient(150deg,#1e1b4b 0%,#7c3aed 45%,#2e1065 72%,#0b0420 100%)', accent: '#c084fc', glow: 'rgba(192,132,252,.4)' },
    Legend: { face: 'linear-gradient(150deg,#4a044e 0%,#db2777 40%,#a16207 70%,#1c0a00 100%)', accent: '#facc15', glow: 'rgba(250,204,21,.4)' }
};
