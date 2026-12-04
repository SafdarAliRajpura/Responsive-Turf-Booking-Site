// The framed card that holds the login / sign-up form. It stays mounted across both pages:
// a thin gradient frame with a neon edge along the top in the current accent colour,
// and a Log in / Sign up switcher whose pill slides across when you switch.
// The forgot / reset password forms sit on the "Log in" side; its tab takes you back to the login form.
import React from 'react';

export default function AuthCard({ mode, onSelect, accent, sweep = 0, children }) {
    const isLogin = mode !== 'register';

    const tab = (target, active, label) => (
        <button
            type="button"
            onClick={mode === target ? undefined : () => onSelect(target)}
            aria-current={mode === target ? 'page' : undefined}
            className={`relative z-10 py-2 text-sm font-bold rounded-full transition-colors duration-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-blue ${active ? `text-black ${mode === target ? 'cursor-default' : ''}` : 'text-slate-400 hover:text-white'}`}
        >
            {label}
        </button>
    );

    return (
        <div className="relative motion-safe:animate-[rise-in_0.7s_cubic-bezier(0.22,1,0.36,1)_backwards]" style={{ '--accent': accent }}>
            {/* Soft accent glow behind the card */}
            <div className="pointer-events-none absolute -inset-x-6 -top-10 h-40 rounded-full blur-3xl opacity-20 transition-colors duration-700" style={{ background: 'var(--accent)' }} aria-hidden />

            {/* Gradient frame */}
            <div className="relative rounded-[1.75rem] p-px bg-gradient-to-b from-white/20 via-white/[0.06] to-white/[0.03] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)]">
                {/* Neon edge along the top */}
                <div
                    className="pointer-events-none absolute top-0 left-10 right-10 h-px transition-[background] duration-700"
                    style={{ background: 'linear-gradient(90deg, transparent, var(--accent), transparent)' }}
                    aria-hidden
                />
                <div className="relative rounded-[calc(1.75rem-1px)] bg-slate-900/80 backdrop-blur-2xl px-6 pt-6 pb-7 sm:px-9 sm:pt-7 sm:pb-9 overflow-hidden">
                    {/* Faint pitch markings in the corner */}
                    <svg className="pointer-events-none absolute -right-20 -bottom-20 w-56 h-56 text-white/[0.035]" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
                        <circle cx="50" cy="50" r="30" />
                        <circle cx="50" cy="50" r="2" fill="currentColor" />
                        <path d="M0 50h100" />
                    </svg>

                    {/* A band of light sweeps across the card on every switch */}
                    {sweep > 0 && (
                        <span key={sweep} className="auth-sweep pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 z-20" aria-hidden />
                    )}

                    {/* Log in / Sign up switcher */}
                    <div className="relative grid grid-cols-2 p-1 mb-7 rounded-full bg-slate-950/70 border border-white/10" role="group" aria-label="Account">
                        <span
                            className="absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full overflow-hidden transition-transform duration-500 ease-[cubic-bezier(0.34,1.4,0.64,1)] motion-reduce:transition-none"
                            style={{ transform: isLogin ? 'translateX(0)' : 'translateX(100%)' }}
                            aria-hidden
                        >
                            {/* Both colours stacked; the active one fades in, so the pill changes colour as it moves */}
                            <span className={`absolute inset-0 bg-gradient-to-r from-neon-blue to-cyan-400 transition-opacity duration-500 ${isLogin ? 'opacity-100' : 'opacity-0'}`} />
                            <span className={`absolute inset-0 bg-gradient-to-r from-neon-green to-emerald-400 transition-opacity duration-500 ${isLogin ? 'opacity-0' : 'opacity-100'}`} />
                        </span>
                        {tab('login', isLogin, 'Log in')}
                        {tab('register', !isLogin, 'Sign up')}
                    </div>

                    {children}
                </div>
            </div>
        </div>
    );
}

/** Eyebrow, heading and one-line description at the top of the form */
export function CardIntro({ eyebrow, title, subtitle }) {
    return (
        <div className="mb-6">
            {eyebrow && <p className="text-[11px] font-bold uppercase tracking-[0.25em] mb-2 transition-colors duration-700" style={{ color: 'var(--accent)' }}>{eyebrow}</p>}
            <h1 className="text-3xl sm:text-[2rem] font-black text-white tracking-tight leading-tight">{title}</h1>
            {subtitle && <p className="mt-2 text-sm text-slate-400 leading-relaxed">{subtitle}</p>}
        </div>
    );
}

export function CardFooter({ children }) {
    return <div className="mt-7 pt-6 border-t border-white/[0.07]">{children}</div>;
}
