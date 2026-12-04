import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
    Maximize, LayoutGrid, Users, UserCheck, Clock, IndianRupee, ArrowRight, Trophy,
    CalendarDays, RefreshCcw, TrendingUp, TrendingDown, Wifi, Store
} from 'lucide-react';
import apiClient from '../../../utils/apiClient';

const rupees = (n) => `₹${Math.round(Number(n) || 0).toLocaleString('en-IN')}`;

const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
};

// "in 25 min", "now", "in 2 h 10 min"
const startsIn = (iso, now) => {
    if (!iso) return '';
    const mins = Math.round((new Date(iso).getTime() - now) / 60000);
    if (mins <= 0) return mins > -60 ? 'Playing now' : '';
    if (mins < 60) return `in ${mins} min`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `in ${h} h${m ? ` ${m} min` : ''}`;
};

// Change against the previous period; nothing when there's no earlier data to compare with
const Change = ({ now, before, points = false }) => {
    if (before === null || before === undefined || (!points && !before)) return null;
    const diff = points ? Math.round((now - before) * 10) / 10 : Math.round(((now - before) / before) * 100);
    if (!Number.isFinite(diff)) return null;
    const up = diff >= 0;
    const Icon = up ? TrendingUp : TrendingDown;
    return (
        <span
            className={`inline-flex items-center gap-1 text-[11px] font-bold ${up ? 'text-neon-green' : 'text-red-400'}`}
            title="Compared with the 30 days before"
        >
            <Icon className="w-3 h-3" /> {up ? '+' : ''}{diff}{points ? ' pts' : '%'}
        </span>
    );
};

const Tile = ({ icon: Icon, label, value, sub, tone, loading }) => (
    <div className="bg-slate-900 border border-white/5 rounded-3xl p-4 sm:p-5 min-w-0">
        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center mb-3 ${tone}`}>
            <Icon className="w-5 h-5" />
        </div>
        <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider truncate">{label}</p>
        {loading ? (
            <div className="mt-1 h-8 w-20 rounded-lg bg-white/5 animate-pulse" />
        ) : (
            <p className="mt-0.5 text-2xl sm:text-3xl font-black text-white tracking-tight tabular-nums truncate">{value}</p>
        )}
        {sub && !loading && <p className="mt-0.5 text-xs text-slate-500 font-medium truncate">{sub}</p>}
    </div>
);

const Card = ({ title, icon: Icon, action, children, className = '' }) => (
    <section className={`bg-slate-900 border border-white/5 rounded-3xl overflow-hidden min-w-0 ${className}`}>
        <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-3">
            <h2 className="text-base sm:text-lg font-black text-white uppercase italic tracking-tight flex items-center gap-2 min-w-0">
                {Icon && <Icon className="w-5 h-5 text-neon-purple shrink-0" />}
                <span className="truncate">{title}</span>
            </h2>
            {action}
        </div>
        {children}
    </section>
);

const LinkButton = ({ onClick, children }) => (
    <button type="button" onClick={onClick} className="shrink-0 inline-flex items-center gap-1 text-xs font-bold text-neon-purple hover:underline">
        {children} <ArrowRight className="w-3.5 h-3.5" />
    </button>
);

const statusChip = (b) => {
    if (b.noShow) return ['No-show', 'bg-red-500/10 text-red-400 border-red-500/20'];
    if (b.status === 'Completed') return ['Played', 'bg-neon-blue/10 text-neon-blue border-neon-blue/20'];
    if (b.status === 'Confirmed') return ['Booked', 'bg-neon-green/10 text-neon-green border-neon-green/20'];
    if (b.status === 'Pending') return ['Pending', 'bg-amber-400/10 text-amber-400 border-amber-400/20'];
    return [b.status, 'bg-white/5 text-slate-400 border-white/10'];
};

const tournamentTime = (t) => {
    const d = new Date(`${t.date} ${t.time || ''}`);
    return Number.isNaN(d.getTime()) ? new Date(t.date).getTime() || Infinity : d.getTime();
};

export default function Dashboard() {
    const navigate = useNavigate();
    const [arrivals, setArrivals] = useState({ data: null, error: null });
    const [report, setReport] = useState({ data: null, error: null });
    const [tournaments, setTournaments] = useState({ data: null, error: null });
    const [loading, setLoading] = useState(true);
    const [now, setNow] = useState(() => Date.now());

    const user = useMemo(() => {
        try { return JSON.parse(localStorage.getItem('user')) || {}; } catch { return {}; }
    }, []);

    const load = useCallback(async () => {
        setLoading(true);
        const [a, r, t] = await Promise.allSettled([
            apiClient.get('/bookings/arrivals'),
            apiClient.get('/analytics/partner-report', { params: { range: '30d' } }),
            apiClient.get('/tournaments/my-tournaments'),
        ]);
        const fail = (res, msg) => ({ data: null, error: res.reason?.response?.data?.message || msg });
        setArrivals(a.status === 'fulfilled' ? { data: a.value.data.data, error: null } : fail(a, "Couldn't load today's bookings."));
        setReport(r.status === 'fulfilled' ? { data: r.value.data.data, error: null } : fail(r, "Couldn't load your earnings."));
        setTournaments(t.status === 'fulfilled' ? { data: t.value.data.data || [], error: null } : fail(t, "Couldn't load your tournaments."));
        setNow(Date.now());
        setLoading(false);
    }, []);

    useEffect(() => { load(); }, [load]);

    // keep "in 25 min" fresh, and the lists current through the day
    useEffect(() => {
        const tick = setInterval(() => setNow(Date.now()), 60 * 1000);
        const refresh = setInterval(() => { if (document.visibilityState !== 'hidden') load(); }, 5 * 60 * 1000);
        return () => { clearInterval(tick); clearInterval(refresh); };
    }, [load]);

    const items = arrivals.data?.items || [];
    const summary = arrivals.data?.summary || { total: 0, checkedIn: 0, waiting: 0, noShows: 0 };
    const todayEarnings = items.reduce((s, i) => s + (Number(i.venueShare) || 0), 0);
    const manyVenues = (arrivals.data?.venues || []).length > 1;
    const next = items
        .filter((i) => !i.checkedIn && !i.noShow && i.status === 'Confirmed')
        .filter((i) => !i.start || new Date(i.start).getTime() + 60 * 60000 > now)
        .slice(0, 6);

    const upcoming = (tournaments.data || [])
        .filter((t) => ['Upcoming', 'Ongoing'].includes(t.computedStatus || t.status))
        .sort((a, b) => tournamentTime(a) - tournamentTime(b))
        .slice(0, 3);

    const totals = report.data?.totals;
    const prev = report.data?.previous;
    const latest = report.data?.latest || [];

    const todayLabel = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

    return (
        <div className="space-y-5 sm:space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">{todayLabel}</p>
                    <h1 className="text-2xl sm:text-3xl font-black text-white uppercase tracking-tight mt-1 truncate">
                        {greeting()}, <span className="text-neon-purple">{user.first_name || 'Partner'}</span>
                    </h1>
                </div>
                <div className="grid grid-cols-2 sm:flex gap-2">
                    <button
                        type="button"
                        onClick={() => navigate('/partner/scanner')}
                        className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-neon-green text-black text-xs font-black uppercase tracking-widest"
                    >
                        <Maximize className="w-4 h-4" /> Scanner
                    </button>
                    <button
                        type="button"
                        onClick={() => navigate('/partner/schedule')}
                        className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-slate-900 border border-white/10 text-white text-xs font-black uppercase tracking-widest hover:bg-white/5"
                    >
                        <LayoutGrid className="w-4 h-4" /> Schedule
                    </button>
                </div>
            </div>

            {/* Today */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <Tile icon={CalendarDays} label="Bookings today" value={summary.total} tone="bg-neon-purple/10 text-neon-purple" loading={loading && !arrivals.data}
                    sub={summary.noShows ? `${summary.noShows} no-show${summary.noShows === 1 ? '' : 's'}` : null} />
                <Tile icon={UserCheck} label="Checked in" value={`${summary.checkedIn}/${summary.total}`} tone="bg-neon-green/10 text-neon-green" loading={loading && !arrivals.data}
                    sub={summary.total ? `${Math.round((summary.checkedIn / summary.total) * 100)}% arrived` : null} />
                <Tile icon={Clock} label="Still to arrive" value={summary.waiting} tone="bg-amber-400/10 text-amber-400" loading={loading && !arrivals.data}
                    sub={next[0] ? `Next: ${next[0].time}` : null} />
                <Tile icon={IndianRupee} label="Today's earnings" value={rupees(todayEarnings)} tone="bg-neon-blue/10 text-neon-blue" loading={loading && !arrivals.data}
                    sub="Your share of today's bookings" />
            </div>
            {arrivals.error && (
                <p className="text-sm text-red-400 font-medium flex items-center gap-2">
                    {arrivals.error}
                    <button type="button" onClick={load} className="inline-flex items-center gap-1 text-xs font-bold underline"><RefreshCcw className="w-3 h-3" /> Retry</button>
                </p>
            )}

            <div className="grid gap-5 sm:gap-6 lg:grid-cols-3">
                {/* Next arrivals */}
                <Card title="Next arrivals" icon={Users} className="lg:col-span-2" action={<LinkButton onClick={() => navigate('/partner/scanner')}>Open scanner</LinkButton>}>
                    {loading && !arrivals.data ? (
                        <div className="px-5 pb-5 space-y-2" aria-hidden="true">{[0, 1, 2].map((i) => <div key={i} className="h-14 rounded-2xl bg-white/5 animate-pulse" />)}</div>
                    ) : next.length === 0 ? (
                        <p className="px-5 pb-6 pt-2 text-sm text-slate-500 font-medium">
                            {summary.total === 0 ? 'No bookings at your venues today.' : 'Everyone booked for today has arrived or their slot is over.'}
                        </p>
                    ) : (
                        <ul className="divide-y divide-white/5 border-t border-white/5">
                            {next.map((i) => (
                                <li key={i._id} className="flex items-center gap-3 px-5 py-3">
                                    <div className="w-[4.5rem] shrink-0">
                                        <p className="text-sm font-black text-white tabular-nums whitespace-nowrap">{i.time}</p>
                                        <p className="text-[10px] font-bold text-amber-400 whitespace-nowrap">{startsIn(i.start, now)}</p>
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-sm font-bold text-white truncate">{i.player || 'Walk-in'}</p>
                                        <p className="text-[11px] text-slate-500 font-medium truncate">
                                            {[i.courtName, manyVenues ? i.venue : i.sport].filter(Boolean).join(' · ')}
                                        </p>
                                    </div>
                                    <span className="shrink-0 inline-flex items-center gap-1 text-[10px] font-bold text-slate-500" title={i.online ? 'Paid online' : 'Pays at the venue'}>
                                        {i.online ? <Wifi className="w-3.5 h-3.5" /> : <Store className="w-3.5 h-3.5" />}
                                        <span className="hidden sm:inline">{i.online ? 'Paid online' : 'Pay at venue'}</span>
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </Card>

                {/* Upcoming tournaments */}
                <Card title="Tournaments" icon={Trophy} action={<LinkButton onClick={() => navigate('/partner/tournaments')}>Manage</LinkButton>}>
                    {loading && !tournaments.data ? (
                        <div className="px-5 pb-5 space-y-2" aria-hidden="true">{[0, 1].map((i) => <div key={i} className="h-16 rounded-2xl bg-white/5 animate-pulse" />)}</div>
                    ) : tournaments.error ? (
                        <p className="px-5 pb-6 text-sm text-red-400 font-medium">{tournaments.error}</p>
                    ) : upcoming.length === 0 ? (
                        <div className="px-5 pb-6 pt-1">
                            <p className="text-sm text-slate-500 font-medium">No upcoming tournaments.</p>
                            <button type="button" onClick={() => navigate('/partner/tournaments')} className="mt-3 px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs font-black uppercase tracking-widest text-white hover:bg-white/10">
                                Create one
                            </button>
                        </div>
                    ) : (
                        <ul className="px-5 pb-5 space-y-3">
                            {upcoming.map((t) => {
                                const filled = t.totalSlots ? Math.min(100, (Number(t.registeredTeams || 0) / t.totalSlots) * 100) : 0;
                                return (
                                    <li key={t._id} className="p-3.5 rounded-2xl bg-white/5 border border-white/5">
                                        <div className="flex items-start justify-between gap-2">
                                            <p className="text-sm font-bold text-white truncate">{t.name}</p>
                                            {(t.computedStatus || t.status) === 'Ongoing' && (
                                                <span className="shrink-0 px-2 py-0.5 rounded-full bg-neon-green/10 text-neon-green text-[9px] font-black uppercase tracking-wider">Live</span>
                                            )}
                                        </div>
                                        <p className="text-[11px] text-slate-500 font-medium truncate">{t.date}{t.time ? ` · ${t.time}` : ''}</p>
                                        <div className="mt-2.5 flex items-center gap-3">
                                            <div className="h-1.5 flex-1 rounded-full bg-slate-950 overflow-hidden">
                                                <motion.div className="h-full bg-neon-purple rounded-full" initial={{ width: 0 }} animate={{ width: `${filled}%` }} transition={{ duration: 0.6 }} />
                                            </div>
                                            <span className="text-[11px] font-bold text-slate-400 tabular-nums whitespace-nowrap">{t.registeredTeams || 0}/{t.totalSlots} teams</span>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </Card>
            </div>

            {/* Last 30 days */}
            <Card title="Last 30 days" icon={TrendingUp} action={<LinkButton onClick={() => navigate('/partner/analytics')}>Analytics</LinkButton>}>
                {report.error ? (
                    <p className="px-5 pb-6 text-sm text-red-400 font-medium">{report.error}</p>
                ) : (
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-white/5 border-t border-white/5">
                        {[
                            { label: 'Your earnings', value: totals && rupees(totals.net), change: <Change now={totals?.net} before={prev?.net} /> },
                            { label: 'Bookings played', value: totals?.bookings, change: <Change now={totals?.bookings} before={prev?.bookings} /> },
                            { label: 'Players', value: totals?.players, change: <Change now={totals?.players} before={prev?.players} /> },
                            { label: 'Occupancy', value: totals && `${totals.occupancy}%`, change: <Change now={totals?.occupancy} before={prev?.occupancy} points /> },
                        ].map((s) => (
                            <div key={s.label} className="bg-slate-900 p-4 sm:p-5 min-w-0">
                                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider truncate">{s.label}</p>
                                {loading && !report.data ? (
                                    <div className="mt-1 h-7 w-16 rounded-lg bg-white/5 animate-pulse" />
                                ) : (
                                    <p className="mt-0.5 text-xl sm:text-2xl font-black text-white tabular-nums truncate">{s.value ?? '—'}</p>
                                )}
                                <div className="h-4 mt-0.5">{s.change}</div>
                            </div>
                        ))}
                    </div>
                )}
            </Card>

            {/* Latest bookings */}
            <Card title="Latest bookings" icon={CalendarDays} action={<LinkButton onClick={() => navigate('/partner/bookings')}>All bookings</LinkButton>}>
                {loading && !report.data ? (
                    <div className="px-5 pb-5 space-y-2" aria-hidden="true">{[0, 1, 2].map((i) => <div key={i} className="h-12 rounded-2xl bg-white/5 animate-pulse" />)}</div>
                ) : latest.length === 0 ? (
                    <p className="px-5 pb-6 pt-1 text-sm text-slate-500 font-medium">No bookings yet.</p>
                ) : (
                    <ul className="divide-y divide-white/5 border-t border-white/5">
                        {latest.map((b) => {
                            const [chip, chipClass] = statusChip(b);
                            return (
                                <li key={b._id} className="flex items-center gap-3 px-5 py-3">
                                    <div className="min-w-0 flex-1">
                                        <p className="text-sm font-bold text-white truncate">{b.player}</p>
                                        <p className="text-[11px] text-slate-500 font-medium truncate">
                                            {[b.date, b.time, b.court, (report.data?.venueCount || 0) > 1 ? b.venue : null].filter(Boolean).join(' · ')}
                                        </p>
                                    </div>
                                    <span className={`shrink-0 px-2.5 py-1 rounded-full border text-[10px] font-black uppercase tracking-wider ${chipClass}`}>{chip}</span>
                                    <span className="shrink-0 w-16 text-right text-sm font-black text-white tabular-nums">{rupees(b.venueShare)}</span>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </Card>
        </div>
    );
}
