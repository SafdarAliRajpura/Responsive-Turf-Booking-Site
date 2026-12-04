import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import {
    Download, Printer, Loader2, IndianRupee, TrendingUp, TrendingDown, Users, Target, CalendarCheck,
    MapPin, LayoutGrid, Flame, Wallet, RefreshCcw
} from 'lucide-react';
import { useChartColors } from '../../../utils/chartTheme';
import apiClient from '../../../utils/apiClient';

const RANGES = [
    { id: '30d', label: '30 days', long: 'the last 30 days', previous: 'the 30 days before' },
    { id: '90d', label: '90 days', long: 'the last 90 days', previous: 'the 90 days before' },
    { id: '12m', label: '12 months', long: 'the last 12 months', previous: 'the 12 months before' },
    { id: 'all', label: 'All time', long: 'all time', previous: null },
];
const RANGE_KEY = 'partnerAnalyticsRange';

const rupees = (n) => `₹${Math.round(Number(n) || 0).toLocaleString('en-IN')}`;
const shortRupees = (n) => {
    const v = Number(n) || 0;
    if (v >= 100000) return `₹${(v / 100000).toFixed(v >= 1000000 ? 0 : 1)}L`;
    if (v >= 1000) return `₹${(v / 1000).toFixed(v >= 10000 ? 0 : 1)}k`;
    return `₹${v}`;
};

// ---------------------------------------------------------------------------
// CSV export
// ---------------------------------------------------------------------------

const csvCell = (v) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const buildCsv = (r, rangeLabel) => {
    const rows = [];
    const add = (...cells) => rows.push(cells.map(csvCell).join(','));
    const t = r.totals;
    add('TurfX earnings report', rangeLabel, `${r.fromDate} to ${r.today}`);
    add('Dates are the day each game is played. Amounts in rupees.');
    add();
    add('Summary');
    add('Your earnings', t.net);
    add('Paid by players', t.gross);
    add(`TurfX commission (${r.payout.commissionRate}% of online bookings)`, t.platform);
    add('Bookings played', t.bookings);
    add('Players', t.players);
    add('No-shows', t.noShows);
    add('Occupancy %', t.occupancy);
    add('Average earnings per booking', t.avgNet);
    add();
    add('Where the money comes from', 'Bookings', 'Paid by players', 'TurfX commission', 'Your earnings');
    add('Paid online', r.payout.online.count, r.payout.online.gross, r.payout.online.commission, r.payout.online.net);
    add('Paid at the venue', r.payout.atVenue.count, r.payout.atVenue.gross, 0, r.payout.atVenue.gross);
    add('Late-cancellation fees kept', r.payout.cancelFees.count, r.payout.cancelFees.gross, r.payout.cancelFees.commission, r.payout.cancelFees.net);
    add('Total', '', t.gross, t.platform, t.net);
    add('Refunded to players', r.payout.refunds.count, r.payout.refunds.amount);
    add('Booked ahead (not played yet)', r.payout.ahead.count, '', '', r.payout.ahead.net);
    add();
    add('Earnings over time', 'Your earnings', 'Paid by players', 'Bookings');
    r.series.forEach((p) => add(p.label, p.net, p.gross, p.bookings));
    add();
    add('Venue', 'Your earnings', 'Paid by players', 'Bookings', 'No-shows', 'Occupancy %');
    r.venues.forEach((v) => add(v.name, v.net, v.gross, v.bookings, v.noShows, v.occupancy));
    add();
    add('Venue', 'Court', 'Your earnings', 'Paid by players', 'Bookings');
    r.courts.forEach((c) => add(c.venue, c.court, c.net, c.gross, c.bookings));
    add();
    add('Bookings by day and hour', ...r.heatmap.hours);
    r.heatmap.days.forEach((d, i) => add(d, ...r.heatmap.cells[i]));
    return `﻿${rows.join('\r\n')}\r\n`;
};

const downloadCsv = (text, filename) => {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// Print (or "Save as PDF") always uses the light colours, whatever the screen theme
const printReport = (onDone) => {
    const root = document.documentElement;
    const theme = root.dataset.theme;
    root.dataset.themeSwitch = 'instant';
    root.dataset.theme = 'light';
    const restore = () => {
        window.removeEventListener('afterprint', restore);
        root.dataset.theme = theme;
        if (onDone) onDone();
        requestAnimationFrame(() => requestAnimationFrame(() => {
            if (root.dataset.themeSwitch === 'instant') delete root.dataset.themeSwitch;
        }));
    };
    window.addEventListener('afterprint', restore);
    window.print();
};

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------

const Change = ({ now, before, points = false, label }) => {
    if (before === null || before === undefined || (!points && !before)) {
        return <span className="text-[11px] font-medium text-slate-500">{label ? 'No earlier data' : ''}</span>;
    }
    const diff = points ? Math.round((now - before) * 10) / 10 : Math.round(((now - before) / before) * 100);
    const up = diff >= 0;
    const Icon = up ? TrendingUp : TrendingDown;
    return (
        <span className={`inline-flex items-center gap-1 text-[11px] font-bold ${up ? 'text-neon-green' : 'text-red-400'}`}>
            <Icon className="w-3 h-3" /> {up ? '+' : ''}{diff}{points ? ' pts' : '%'}
            {label && <span className="font-medium text-slate-500">vs {label}</span>}
        </span>
    );
};

const Kpi = ({ icon: Icon, label, value, change, sub }) => (
    <div className="bg-slate-900 border border-white/5 rounded-3xl p-4 sm:p-5 min-w-0 break-inside-avoid">
        <div className="flex items-center gap-2 mb-2">
            <span className="w-8 h-8 rounded-xl bg-white/5 flex items-center justify-center text-slate-400"><Icon className="w-4 h-4" /></span>
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider truncate">{label}</p>
        </div>
        <p className="text-2xl sm:text-3xl font-black text-white tracking-tight tabular-nums truncate">{value}</p>
        <div className="mt-1 min-h-[1rem]">{change}</div>
        {sub && <p className="text-[11px] text-slate-500 font-medium mt-0.5 truncate">{sub}</p>}
    </div>
);

const Section = ({ title, icon: Icon, note, children, className = '' }) => (
    <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className={`bg-slate-900 border border-white/5 rounded-3xl p-5 sm:p-6 min-w-0 break-inside-avoid ${className}`}
    >
        <div className="mb-4">
            <h2 className="text-base sm:text-lg font-black text-white uppercase italic tracking-tight flex items-center gap-2">
                {Icon && <Icon className="w-5 h-5 text-neon-purple shrink-0" />} {title}
            </h2>
            {note && <p className="text-xs text-slate-500 font-medium mt-1">{note}</p>}
        </div>
        {children}
    </motion.section>
);

const Bar = ({ value, max, className = 'bg-neon-purple' }) => (
    <div className="h-2 rounded-full bg-slate-950 border border-white/5 overflow-hidden">
        <motion.div
            className={`h-full rounded-full ${className}`}
            initial={{ width: 0 }}
            animate={{ width: `${max > 0 ? Math.max(value > 0 ? 2 : 0, (value / max) * 100) : 0}%` }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
        />
    </div>
);

// five steps from "quiet" to "busiest"
const HEAT = ['bg-white/5', 'bg-neon-purple/20', 'bg-neon-purple/40', 'bg-neon-purple/65', 'bg-neon-purple'];
const heatClass = (n, max) => (n <= 0 || max <= 0 ? HEAT[0] : HEAT[Math.min(4, Math.ceil((n / max) * 4))]);

const Heatmap = ({ heatmap }) => {
    const { days, hours, cells, max } = heatmap;
    let best = null;
    cells.forEach((row, d) => row.forEach((n, h) => { if (n > 0 && (!best || n > best.n)) best = { n, d, h }; }));
    if (!hours.length) return <p className="text-sm text-slate-500 font-medium">No opening hours set yet.</p>;
    return (
        <div>
            {best ? (
                <p className="text-sm text-slate-300 font-medium mb-4">
                    Busiest: <span className="font-black text-white">{days[best.d]} {hours[best.h]}</span> ({best.n} booking{best.n === 1 ? '' : 's'})
                </p>
            ) : (
                <p className="text-sm text-slate-500 font-medium mb-4">No games played in this period yet.</p>
            )}
            <div className="overflow-x-auto -mx-5 sm:mx-0 px-5 sm:px-0 pb-1">
                <table className="border-separate border-spacing-1 text-[10px] font-bold text-slate-500">
                    <thead>
                        <tr>
                            <th className="w-9" />
                            {hours.map((h) => (
                                <th key={h} scope="col" className="w-9 min-w-[2.25rem] font-bold text-center whitespace-nowrap leading-tight">
                                    {h.replace(' ', ' ')}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {days.map((d, di) => (
                            <tr key={d}>
                                <th scope="row" className="pr-1 text-left font-bold">{d}</th>
                                {cells[di].map((n, hi) => (
                                    <td
                                        key={hours[hi]}
                                        title={`${d} ${hours[hi]}: ${n} booking${n === 1 ? '' : 's'}`}
                                        className={`h-8 rounded-md text-center align-middle tabular-nums ${heatClass(n, max)} ${n / max > 0.6 ? 'text-pure-white' : 'text-slate-400'}`}
                                    >
                                        {n > 0 ? n : ''}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-[10px] font-bold text-slate-500">
                Quiet {HEAT.map((c) => <span key={c} className={`w-4 h-3 rounded ${c}`} />)} Busy
            </div>
        </div>
    );
};

const MoneyRow = ({ label, sub, value, strong, minus }) => (
    <div className={`flex items-start justify-between gap-3 py-2.5 ${strong ? 'border-t border-white/10 mt-1 pt-3' : ''}`}>
        <div className="min-w-0">
            <p className={`text-sm ${strong ? 'font-black text-white' : 'font-bold text-slate-300'}`}>{label}</p>
            {sub && <p className="text-[11px] text-slate-500 font-medium">{sub}</p>}
        </div>
        <p className={`shrink-0 tabular-nums ${strong ? 'text-lg font-black text-neon-green' : minus ? 'text-sm font-bold text-red-400' : 'text-sm font-bold text-white'}`}>
            {minus ? '−' : ''}{rupees(value)}
        </p>
    </div>
);

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function Analytics() {
    const chart = useChartColors('purple');
    const [range, setRange] = useState(() => {
        try { return RANGES.some((r) => r.id === localStorage.getItem(RANGE_KEY)) ? localStorage.getItem(RANGE_KEY) : '30d'; } catch { return '30d'; }
    });
    const [state, setState] = useState({ data: null, loading: true, error: null });
    // while printing, the chart is drawn without animation so the page is complete
    const [printing, setPrinting] = useState(false);

    useEffect(() => {
        if (!printing) return undefined;
        const frame = requestAnimationFrame(() => printReport(() => setPrinting(false)));
        return () => cancelAnimationFrame(frame);
    }, [printing]);

    const load = useCallback(async (which) => {
        setState((s) => ({ ...s, loading: true, error: null }));
        try {
            const res = await apiClient.get('/analytics/partner-report', { params: { range: which } });
            setState({ data: res.data.data, loading: false, error: null });
        } catch (err) {
            setState((s) => ({ ...s, loading: false, error: err.response?.data?.message || "Couldn't load your report. Please try again." }));
        }
    }, []);

    useEffect(() => {
        load(range);
        try { localStorage.setItem(RANGE_KEY, range); } catch { /* private mode */ }
    }, [range, load]);

    const r = state.data;
    const meta = RANGES.find((x) => x.id === range);
    const user = useMemo(() => { try { return JSON.parse(localStorage.getItem('user')) || {}; } catch { return {}; } }, []);

    const exportCsv = () => {
        if (!r) return;
        downloadCsv(buildCsv(r, meta.label), `turfx-earnings-${range}-${r.today}.csv`);
    };

    const t = r?.totals;
    const p = r?.previous;
    const venueMax = Math.max(0, ...(r?.venues || []).map((v) => v.net));
    const courtMax = Math.max(0, ...(r?.courts || []).map((c) => c.net));
    const manyVenues = (r?.venueCount || 0) > 1;
    const hasEarnings = (r?.series || []).some((s) => s.net > 0);

    return (
        <div className="space-y-5 sm:space-y-6 print:space-y-4">
            {/* Print-only heading */}
            <div className="hidden print:block">
                <p className="text-xl font-black text-white">TurfX earnings report · {meta.label}</p>
                <p className="text-xs text-slate-500">{user.first_name ? `${user.first_name}${user.last_name ? ` ${user.last_name}` : ''} · ` : ''}{r ? `${r.fromDate} to ${r.today}` : ''} · printed {new Date().toLocaleDateString('en-IN')}</p>
            </div>

            {/* Header */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 print:hidden">
                <div className="min-w-0">
                    <h1 className="text-2xl sm:text-4xl font-black text-white italic tracking-tighter uppercase">
                        Business <span className="text-neon-purple">analytics</span>
                    </h1>
                    <p className="text-slate-500 text-xs sm:text-sm font-medium mt-1">Your earnings by the day each game is played.</p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
                    <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-slate-900 border border-white/10" role="tablist" aria-label="Period">
                        {RANGES.map((x) => (
                            <button
                                key={x.id}
                                type="button"
                                role="tab"
                                aria-selected={range === x.id}
                                onClick={() => setRange(x.id)}
                                className={`px-3 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider whitespace-nowrap transition-colors ${range === x.id ? 'bg-neon-purple text-pure-white' : 'text-slate-400 hover:text-white'}`}
                            >
                                {x.label}
                            </button>
                        ))}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <button
                            type="button"
                            onClick={exportCsv}
                            disabled={!r}
                            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-slate-900 border border-white/10 text-white text-[11px] font-black uppercase tracking-widest hover:bg-white/5 disabled:opacity-40"
                        >
                            <Download className="w-4 h-4" /> CSV
                        </button>
                        <button
                            type="button"
                            onClick={() => setPrinting(true)}
                            disabled={!r || printing}
                            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-slate-900 border border-white/10 text-white text-[11px] font-black uppercase tracking-widest hover:bg-white/5 disabled:opacity-40"
                            title="Print, or choose “Save as PDF” in the print window"
                        >
                            <Printer className="w-4 h-4" /> PDF
                        </button>
                    </div>
                </div>
            </div>

            {state.error && (
                <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-between gap-3">
                    <p className="text-sm text-red-400 font-medium">{state.error}</p>
                    <button type="button" onClick={() => load(range)} className="shrink-0 inline-flex items-center gap-1 text-xs font-black uppercase tracking-widest text-red-400"><RefreshCcw className="w-3.5 h-3.5" /> Retry</button>
                </div>
            )}

            {!r && state.loading ? (
                <div className="h-[50vh] flex flex-col items-center justify-center gap-3">
                    <Loader2 className="w-8 h-8 text-neon-purple animate-spin" />
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Adding up your numbers…</p>
                </div>
            ) : r && (
                <div className={`space-y-5 sm:space-y-6 transition-opacity ${state.loading ? 'opacity-60' : ''}`} aria-busy={state.loading}>
                    {/* KPIs */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 print:grid-cols-4">
                        <Kpi icon={IndianRupee} label="Your earnings" value={rupees(t.net)} change={<Change now={t.net} before={p?.net} label={meta.previous && 'before'} />} />
                        <Kpi icon={Wallet} label="Paid by players" value={rupees(t.gross)} change={<Change now={t.gross} before={p?.gross} />} sub={t.platform ? `${rupees(t.platform)} TurfX commission` : null} />
                        <Kpi icon={CalendarCheck} label="Bookings" value={t.bookings} change={<Change now={t.bookings} before={p?.bookings} />} sub={`${t.players} player${t.players === 1 ? '' : 's'}${t.noShows ? ` · ${t.noShows} no-show${t.noShows === 1 ? '' : 's'}` : ''}`} />
                        <Kpi icon={Target} label="Occupancy" value={`${t.occupancy}%`} change={<Change now={t.occupancy} before={p?.occupancy} points />} sub="of open court-hours booked" />
                    </div>

                    {/* Earnings over time */}
                    <Section title="Your earnings" icon={TrendingUp} note={`${meta.long.charAt(0).toUpperCase()}${meta.long.slice(1)}, ${range === '90d' ? 'week by week' : range === '30d' ? 'day by day' : 'month by month'}.`}>
                        {hasEarnings ? (
                            <div className="h-[240px] sm:h-[300px] -ml-2">
                                <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height: 240 }}>
                                    <AreaChart data={r.series} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                                        <defs>
                                            <linearGradient id="earnFill" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor={chart.line} stopOpacity={0.3} />
                                                <stop offset="95%" stopColor={chart.line} stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" stroke={chart.grid} vertical={false} />
                                        <XAxis dataKey="label" stroke={chart.axis} fontSize={10} tickLine={false} axisLine={false} fontWeight={700} minTickGap={16} dy={8} />
                                        <YAxis stroke={chart.axis} fontSize={10} tickLine={false} axisLine={false} tickFormatter={shortRupees} fontWeight={700} width={48} allowDecimals={false} />
                                        <Tooltip
                                            formatter={(value, name) => [rupees(value), name === 'net' ? 'Your earnings' : 'Paid by players']}
                                            labelStyle={{ color: chart.tooltipText, fontWeight: 800, fontSize: 12 }}
                                            contentStyle={{ backgroundColor: chart.tooltipBg, borderRadius: '14px', border: `1px solid ${chart.tooltipBorder}` }}
                                            itemStyle={{ color: chart.tooltipText, fontWeight: 700, fontSize: 12 }}
                                            cursor={{ stroke: chart.line, strokeWidth: 1 }}
                                        />
                                        <Area type="monotone" dataKey="net" stroke={chart.line} strokeWidth={3} fill="url(#earnFill)" dot={false} activeDot={{ r: 5, strokeWidth: 2, stroke: chart.dotRing }} isAnimationActive={!state.loading && !printing} />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        ) : (
                            <p className="py-10 text-center text-sm text-slate-500 font-medium">No earnings in {meta.long} yet.</p>
                        )}
                    </Section>

                    <div className="grid gap-5 sm:gap-6 lg:grid-cols-5">
                        {/* By venue */}
                        <Section title="By venue" icon={MapPin} className="lg:col-span-3" note="Your earnings at each venue.">
                            {r.venues.length === 0 ? (
                                <p className="text-sm text-slate-500 font-medium">You haven't added a venue yet.</p>
                            ) : (
                                <ul className="space-y-4">
                                    {r.venues.map((v) => (
                                        <li key={v.name}>
                                            <div className="flex items-end justify-between gap-3 mb-1.5">
                                                <div className="min-w-0">
                                                    <p className="text-sm font-black text-white truncate">{v.name}</p>
                                                    <p className="text-[11px] text-slate-500 font-medium">
                                                        {v.bookings} booking{v.bookings === 1 ? '' : 's'} · {v.occupancy}% full{v.noShows ? ` · ${v.noShows} no-show${v.noShows === 1 ? '' : 's'}` : ''}
                                                    </p>
                                                </div>
                                                <div className="text-right shrink-0">
                                                    <p className="text-sm font-black text-white tabular-nums">{rupees(v.net)}</p>
                                                    {v.gross !== v.net && <p className="text-[10px] text-slate-500 font-medium tabular-nums">{rupees(v.gross)} paid</p>}
                                                </div>
                                            </div>
                                            <Bar value={v.net} max={venueMax} />
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </Section>

                        {/* Money breakdown */}
                        <Section title="Where it comes from" icon={Wallet} className="lg:col-span-2" note={`Games played in ${meta.long}.`}>
                            <MoneyRow
                                label="Paid online"
                                sub={`${r.payout.online.count} booking${r.payout.online.count === 1 ? '' : 's'} · players paid ${rupees(r.payout.online.gross)}`}
                                value={r.payout.online.gross}
                            />
                            {r.payout.online.commission > 0 && (
                                <MoneyRow label={`TurfX commission (${r.payout.commissionRate}%)`} sub="Taken from online bookings" value={r.payout.online.commission} minus />
                            )}
                            <MoneyRow
                                label="Paid at the venue"
                                sub={`${r.payout.atVenue.count} booking${r.payout.atVenue.count === 1 ? '' : 's'} · collected by you, no commission`}
                                value={r.payout.atVenue.gross}
                            />
                            {r.payout.cancelFees.count > 0 && (
                                <MoneyRow
                                    label="Late-cancellation fees"
                                    sub={`${r.payout.cancelFees.count} cancellation${r.payout.cancelFees.count === 1 ? '' : 's'} · your share after commission`}
                                    value={r.payout.cancelFees.net}
                                />
                            )}
                            <MoneyRow label="Your earnings" value={r.payout.total} strong />
                            <div className="mt-3 space-y-1.5 text-[11px] text-slate-500 font-medium">
                                <p>Of this, {rupees(r.payout.online.net + r.payout.cancelFees.net)} comes to you from TurfX for online payments.</p>
                                {r.payout.refunds.count > 0 && (
                                    <p>{rupees(r.payout.refunds.amount)} refunded to players on {r.payout.refunds.count} cancelled booking{r.payout.refunds.count === 1 ? '' : 's'}{r.payout.refunds.pending ? ` (${r.payout.refunds.pending} still being processed)` : ''}.</p>
                                )}
                                {r.payout.ahead.count > 0 && (
                                    <p className="text-neon-green font-bold">Booked ahead: {rupees(r.payout.ahead.net)} from {r.payout.ahead.count} upcoming game{r.payout.ahead.count === 1 ? '' : 's'}.</p>
                                )}
                            </div>
                        </Section>
                    </div>

                    {/* By court */}
                    <Section title="By court" icon={LayoutGrid} note="Which courts earn the most.">
                        {r.courts.length === 0 ? (
                            <p className="text-sm text-slate-500 font-medium">No games played in {meta.long} yet.</p>
                        ) : (
                            <ul className="grid gap-x-8 gap-y-4 md:grid-cols-2">
                                {r.courts.map((c) => (
                                    <li key={`${c.venue}|${c.court}`} className="min-w-0">
                                        <div className="flex items-end justify-between gap-3 mb-1.5">
                                            <div className="min-w-0">
                                                <p className="text-sm font-bold text-white truncate">{c.court}</p>
                                                <p className="text-[11px] text-slate-500 font-medium truncate">
                                                    {manyVenues ? `${c.venue} · ` : ''}{c.bookings} booking{c.bookings === 1 ? '' : 's'}
                                                </p>
                                            </div>
                                            <p className="shrink-0 text-sm font-black text-white tabular-nums">{rupees(c.net)}</p>
                                        </div>
                                        <Bar value={c.net} max={courtMax} className="bg-neon-blue" />
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Section>

                    {/* Heatmap */}
                    <Section title="Busiest days and hours" icon={Flame} note={`Games played in ${meta.long}, by start time.`}>
                        <Heatmap heatmap={r.heatmap} />
                    </Section>

                    {!r.venues.length && (
                        <p className="text-center text-sm text-slate-500 font-medium flex items-center justify-center gap-2"><Users className="w-4 h-4" /> Add a venue to start seeing your numbers.</p>
                    )}
                </div>
            )}
        </div>
    );
}
