import React from 'react';
import { motion } from 'framer-motion';
import { Zap, ShieldCheck, Activity, Users, ArrowRight, Timer } from 'lucide-react';
import SplitText from '../../components/common/SplitText';
import CountUp from '../../components/fx/CountUp';
import { assetUrl } from '../../config';
import userAvatarImg from '../../assets/images/common/user-avatar.jpg';

const SLOTS = ['6:00', '7:00', '8:00', '9:00', '6:30', '7:30', '8:30', '9:30'];

const reveal = (i) => ({
    initial: { opacity: 0, y: 24 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: '0px 0px -60px 0px' },
    transition: { duration: 0.5, delay: i * 0.08, ease: 'easeOut' }
});

const Tile = ({ i, className = '', children }) => (
    <motion.div
        {...reveal(i)}
        className={`group relative overflow-hidden rounded-[2rem] border border-white/[0.07] bg-slate-900/50 backdrop-blur-sm p-6 sm:p-7 hover:border-white/15 transition-colors ${className}`}
    >
        {children}
    </motion.div>
);

const Heading = ({ icon: Icon, tone, title, children }) => (
    <div className="relative">
        <span className={`inline-flex w-11 h-11 rounded-2xl items-center justify-center mb-4 ${tone}`}><Icon className="w-5 h-5" /></span>
        <h3 className="text-xl font-black text-white tracking-tight mb-2">{title}</h3>
        <p className="text-sm text-slate-400 leading-relaxed">{children}</p>
    </div>
);

/** "Why choose us" as a mixed-size tile grid. Each tile has a small looping illustration of the feature. */
export default function WhyChooseUs({ stats, onBook }) {
    const avatars = (stats.recentAvatars || []).filter((a) => typeof a === 'string' && a).slice(0, 5).map((a) => assetUrl(a));

    return (
        <section className="mb-24" aria-labelledby="why-title">
            <div className="text-center mb-12">
                <span className="text-neon-pink font-bold tracking-widest uppercase text-xs mb-4 block">The TurfX advantage</span>
                <h2 id="why-title" className="flex justify-center flex-wrap gap-3 text-4xl md:text-5xl font-black text-white mb-5">
                    <SplitText>WHY</SplitText>
                    <span className="text-neon-green inline-flex"><SplitText>CHOOSE US?</SplitText></span>
                </h2>
                <p className="text-slate-400 max-w-2xl mx-auto text-lg">Booking, playing and competing, all in one place.</p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 lg:grid-rows-2 gap-4">
                {/* Big tile: booking */}
                <Tile i={0} className="md:col-span-2 lg:row-span-2 flex flex-col">
                    <div className="absolute -top-20 -right-20 w-72 h-72 bg-neon-green/10 rounded-full blur-[90px] pointer-events-none" />
                    <Heading icon={Zap} tone="bg-neon-green/10 text-neon-green" title="Book in seconds">
                        Pick a court, a date and a slot, then pay with Razorpay. Weekend and peak prices are shown before you pay.
                    </Heading>

                    <div className="relative mt-6 flex-1 flex flex-col justify-end">
                        <div className="rounded-3xl border border-white/10 bg-slate-950/60 p-4 sm:p-5" aria-hidden>
                            <div className="flex items-center justify-between mb-3">
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Court A · Sat</p>
                                <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-neon-yellow/10 border border-neon-yellow/30 text-[10px] font-black text-neon-yellow">
                                    <Timer className="w-3 h-3" />Held 15:00
                                </span>
                            </div>
                            <div className="grid grid-cols-4 gap-2">
                                {SLOTS.map((t, i) => (
                                    <span
                                        key={t}
                                        className={`rounded-xl border py-2.5 text-center text-xs font-bold tabular-nums ${i === 2 || i === 5 ? 'border-white/5 bg-white/[0.02] text-slate-600 line-through' : 'border-white/10 bg-white/[0.04] text-slate-400 motion-safe:[animation:slot-pick_6.4s_ease-in-out_infinite]'}`}
                                        style={{ animationDelay: `${[0, 1.6, 0, 3.2, 4.8, 0, 0.8, 2.4][i]}s` }}
                                    >
                                        {t} PM
                                    </span>
                                ))}
                            </div>
                        </div>
                        <div className="mt-5 flex items-end justify-between gap-4">
                            <div>
                                <p className="text-4xl font-black text-white tabular-nums"><CountUp value={stats.venues || 0} format={(n) => `${n}+`} /></p>
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Venues to book</p>
                            </div>
                            <button type="button" onClick={onBook} className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white text-black text-xs font-black uppercase tracking-widest hover:bg-neon-green transition-colors">
                                Find a turf <ArrowRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </Tile>

                {/* Wide tile: approved venues */}
                <Tile i={1} className="md:col-span-2 flex items-center gap-6">
                    <div className="flex-1 min-w-0">
                        <Heading icon={ShieldCheck} tone="bg-neon-blue/10 text-neon-blue" title="Approved venues only">
                            Every turf is reviewed by our team before it goes live, with real photos, courts and opening hours.
                        </Heading>
                    </div>
                    <svg viewBox="0 0 120 140" className="hidden sm:block w-28 shrink-0 text-neon-blue" aria-hidden>
                        <path d="M60 8 L108 26 V66 C108 98 88 122 60 132 C32 122 12 98 12 66 V26 Z" fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeOpacity="0.5" strokeWidth="3" />
                        <path
                            d="M38 70 L54 86 L84 54"
                            fill="none"
                            stroke="#39ff14"
                            strokeWidth="8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeDasharray="80"
                            className="motion-safe:[animation:draw-line_2.8s_ease-out_infinite]"
                            style={{ '--dash': 80, filter: 'drop-shadow(0 0 6px rgba(57,255,20,0.6))' }}
                        />
                    </svg>
                </Tile>

                {/* Live availability */}
                <Tile i={2}>
                    <Heading icon={Activity} tone="bg-neon-pink/10 text-neon-pink" title="Live availability">
                        Taken slots are blocked instantly, and yours is held while you pay.
                    </Heading>
                    <svg viewBox="0 0 240 48" className="mt-5 w-full h-12 text-neon-pink" aria-hidden>
                        <path d="M0 24 H70 L82 8 L96 40 L110 4 L124 44 L136 24 H240" fill="none" stroke="currentColor" strokeOpacity="0.15" strokeWidth="2" />
                        <path
                            d="M0 24 H70 L82 8 L96 40 L110 4 L124 44 L136 24 H240"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeDasharray="300"
                            className="motion-safe:[animation:pulse-line_2.4s_linear_infinite]"
                            style={{ filter: 'drop-shadow(0 0 6px rgba(236,72,153,0.7))' }}
                        />
                    </svg>
                </Tile>

                {/* Players */}
                <Tile i={3}>
                    <Heading icon={Users} tone="bg-neon-yellow/10 text-neon-yellow" title="A real community">
                        Earn XP, climb from Rookie to Legend and find teammates.
                    </Heading>
                    <div className="mt-5 flex items-center gap-3">
                        <div className="flex -space-x-3">
                            {(avatars.length ? avatars : [null, null, null]).map((a, i) => (
                                <img
                                    key={i}
                                    src={a || userAvatarImg}
                                    alt=""
                                    loading="lazy"
                                    onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = userAvatarImg; }}
                                    className="w-10 h-10 rounded-full border-2 border-slate-900 bg-slate-800 object-cover motion-safe:[animation:float-y_3s_ease-in-out_infinite]"
                                    style={{ animationDelay: `${i * 0.35}s` }}
                                />
                            ))}
                        </div>
                        <p className="text-2xl font-black text-white tabular-nums"><CountUp value={stats.users || 0} format={(n) => `${n.toLocaleString()}+`} /></p>
                    </div>
                </Tile>
            </div>
        </section>
    );
}
