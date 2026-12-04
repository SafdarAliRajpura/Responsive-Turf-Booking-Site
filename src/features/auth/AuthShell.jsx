// Split-screen frame shared by Login and Register.
// Large screens: a visual panel on the left (3D arena scene, or a still version) and the form on the right.
// Phones and tablets: just the form, over a faint photo with soft glows, so nothing heavy loads there.
import React from 'react';
import { Link } from 'react-router-dom';
import { Zap } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import Lazy3D from '../../components/fx/Lazy3D';
import loginBg from '../../assets/images/auth/login-bg.jpg';
import registerBg from '../../assets/images/auth/register-bg.jpg';

const loadScene = () => import('./AuthScene');

// Still version of the scene for reduced motion, browsers without WebGL and the moment before the scene loads
function AuthStill({ accent }) {
    return (
        <div className="absolute inset-0 overflow-hidden" aria-hidden style={{ '--accent': accent }}>
            {/* Pitch grid in perspective */}
            <div className="absolute inset-x-[-30%] bottom-[-10%] h-[45%] [transform:perspective(500px)_rotateX(62deg)] origin-bottom opacity-40 [background-image:linear-gradient(to_right,rgba(148,163,184,0.18)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.18)_1px,transparent_1px)] [background-size:44px_44px] [mask-image:linear-gradient(to_top,black,transparent)]" />
            <div className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 w-[min(60%,340px)] aspect-square">
                <div className="absolute inset-[-25%] rounded-full blur-3xl opacity-25 transition-colors duration-500" style={{ background: 'var(--accent)' }} />
                <svg viewBox="-100 -100 200 200" className="absolute inset-[-30%] w-[160%] h-[160%] overflow-visible">
                    <ellipse rx="92" ry="24" fill="none" stroke="var(--accent)" strokeOpacity="0.55" strokeWidth="0.8" transform="rotate(-14)" className="transition-[stroke] duration-500" />
                    <ellipse rx="78" ry="16" fill="none" stroke="#00f3ff" strokeOpacity="0.45" strokeWidth="0.6" transform="rotate(18)" />
                    <circle cx="88" cy="-22" r="2.4" fill="var(--accent)" className="transition-[fill] duration-500" />
                    <circle cx="-70" cy="-28" r="2" fill="#00f3ff" />
                </svg>
                <div
                    className="absolute inset-[12%] rounded-full border-2 transition-[border-color,box-shadow] duration-500 bg-[radial-gradient(circle_at_35%_30%,#1e293b,#020617_70%)]"
                    style={{ borderColor: 'var(--accent)', boxShadow: '0 0 40px -6px var(--accent), inset 0 0 30px -10px var(--accent)' }}
                >
                    <svg viewBox="0 0 100 100" className="w-full h-full opacity-70">
                        <g fill="none" stroke="var(--accent)" strokeWidth="1" className="transition-[stroke] duration-500">
                            <polygon points="50,30 69,44 62,66 38,66 31,44" />
                            <path d="M50 30V8M69 44l20-8M62 66l13 18M38 66L25 84M31 44l-20-8" />
                        </g>
                    </svg>
                </div>
            </div>
        </div>
    );
}

export function Brand({ className = '' }) {
    return (
        <span className={`inline-flex items-center gap-2 ${className}`}>
            <span className="bg-gradient-to-tr from-neon-green to-emerald-500 rounded-xl flex items-center justify-center shadow-lg shadow-neon-green/20 w-10 h-10">
                <Zap className="w-6 h-6 text-black fill-current" />
            </span>
            <span className="text-2xl font-black italic tracking-tighter text-white">
                TURF<span className="text-neon-green">X</span>
            </span>
        </span>
    );
}

// Both photos stay mounted and crossfade, so switching pages never flashes an unloaded image
function Photos({ mode, opacity }) {
    return [['login', loginBg], ['register', registerBg]].map(([key, src]) => (
        <div
            key={key}
            className="absolute inset-0 bg-cover bg-center transition-opacity duration-700"
            style={{ backgroundImage: `url(${src})`, opacity: mode === key ? opacity : 0 }}
        />
    ));
}

const asideMotion = {
    initial: { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1], delay: 0.1 } },
    exit: { opacity: 0, y: -16, transition: { duration: 0.25, ease: 'easeIn' } },
};

/**
 * mode      – 'login' | 'register': picks the photo and keys the side content's transition
 * accent    – neon colour of the scene (follows the focused field)
 * celebrate – spins the ball up (on success, and briefly on every switch)
 * aside     – content laid over the visual panel (headline, perks, a preview card)
 */
export default function AuthShell({ mode, asideKey = mode, accent, celebrate = false, aside, children }) {
    const reduceMotion = useReducedMotion();
    return (
        <div className="relative min-h-screen w-full bg-slate-950 text-white font-sans selection:bg-neon-green selection:text-black lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
            {/* Visual panel: large screens only */}
            <aside className="keep-dark hidden lg:block sticky top-0 h-screen overflow-hidden border-r border-white/5 bg-[radial-gradient(ellipse_at_50%_40%,#0f172a,#020617_70%)]">
                <Photos mode={mode} opacity={0.07} />
                {/* The scene keeps to the top part, so the headline below always reads cleanly */}
                <div className="absolute inset-x-0 top-0 h-[62%]">
                    <Lazy3D
                        load={loadScene}
                        smallScreen="(max-width: 1023px)"
                        fallback={<AuthStill accent={accent} />}
                        accent={accent}
                        celebrate={celebrate}
                    />
                </div>
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-transparent" />
                <div className="relative z-10 flex h-full flex-col justify-between p-10 xl:p-14 pointer-events-none">
                    <Link to="/home" className="pointer-events-auto self-start rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-green" aria-label="TurfX home">
                        <Brand />
                    </Link>
                    <div className="max-w-md">
                        <AnimatePresence mode="wait" initial={false}>
                            <motion.div key={asideKey} {...(reduceMotion ? {} : asideMotion)}>{aside}</motion.div>
                        </AnimatePresence>
                    </div>
                </div>
            </aside>

            {/* Form panel */}
            <div className="relative min-h-screen flex flex-col">
                {/* Phones and tablets: soft glows and a faint photo instead of the scene */}
                <div className="lg:hidden fixed inset-0 overflow-hidden pointer-events-none" aria-hidden>
                    <div className="absolute top-[-20%] left-[-10%] w-[420px] h-[420px] bg-neon-blue/20 rounded-full blur-[100px]" />
                    <div className="absolute bottom-[-20%] right-[-10%] w-[420px] h-[420px] bg-neon-green/20 rounded-full blur-[100px]" />
                    <Photos mode={mode} opacity={0.1} />
                </div>
                <div className="pointer-events-none absolute inset-0 hidden lg:block bg-[radial-gradient(ellipse_at_top_right,rgba(0,243,255,0.07),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(57,255,20,0.06),transparent_55%)]" aria-hidden />
                <main className="relative z-10 flex-1 flex flex-col w-full px-4 py-8 sm:px-6 lg:px-12 xl:px-16">
                    <Link to="/home" className="lg:hidden self-center mb-8 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-green" aria-label="TurfX home">
                        <Brand />
                    </Link>
                    <div className="w-full max-w-md mx-auto my-auto">{children}</div>
                </main>
            </div>
        </div>
    );
}
