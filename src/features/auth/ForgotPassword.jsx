// "Forgot password" form. Rendered inside <AuthLayout>, like the login form.
// Sends a one-time reset link by email. The server answers the same way whether or not
// the email has an account, so the confirmation never says which it was.
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { Link, useLocation } from 'react-router-dom';
import { Mail, ArrowRight, ArrowLeft, Loader2, MailCheck, KeyRound, ShieldCheck, Clock } from 'lucide-react';

import Toast from '../../components/ui/Toast';
import { API_BASE_URL } from '../../config';
import { CardIntro, CardFooter } from './AuthCard';
import AuthField, { NEON } from './AuthField';
import { useAuthFrame } from './authFrame';

const RESEND_SECONDS = 30;

const STEPS = [
    { icon: Mail, text: 'Enter the email you signed up with' },
    { icon: MailCheck, text: 'Open the link we send you (it works for 30 minutes)' },
    { icon: KeyRound, text: 'Choose a new password and log straight back in' },
];

export function ResetAside() {
    return (
        <>
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-neon-blue mb-3">Account help</p>
            <h2 className="text-5xl xl:text-6xl font-black italic tracking-tighter leading-[0.95] mb-6">
                LOCKED OUT?<br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-neon-blue to-neon-green">BACK IN A MINUTE.</span>
            </h2>
            <ol className="space-y-3">
                {STEPS.map(({ icon: Icon, text }, i) => (
                    <li
                        key={text}
                        className="flex items-center gap-3 text-slate-300 motion-safe:animate-[rise-in_0.6s_cubic-bezier(0.22,1,0.36,1)_backwards]"
                        style={{ animationDelay: `${250 + i * 110}ms` }}
                    >
                        <span className="w-9 h-9 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                            <Icon className="w-4 h-4 text-neon-green" />
                        </span>
                        {text}
                    </li>
                ))}
            </ol>
        </>
    );
}

export function BackToLogin({ children = 'Back to log in' }) {
    return (
        <Link
            to="/login"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-400 hover:text-white transition-colors rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-blue"
        >
            <ArrowLeft className="w-4 h-4" /> {children}
        </Link>
    );
}

export default function ForgotPassword() {
    const location = useLocation();
    const [email, setEmail] = useState(() => location.state?.email || '');
    const [submitting, setSubmitting] = useState(false);
    const [sentTo, setSentTo] = useState(null);
    const [cooldown, setCooldown] = useState(0);
    const [toast, setToast] = useState({ message: null, type: 'info' });

    const accent = sentTo ? NEON.green : NEON.blue;
    useAuthFrame({ accent, celebrate: Boolean(sentTo) }, [accent, sentTo]);

    useEffect(() => {
        if (cooldown <= 0) return undefined;
        const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
        return () => clearTimeout(t);
    }, [cooldown]);

    const send = async (e) => {
        e?.preventDefault();
        if (submitting || cooldown > 0) return;
        const value = email.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
            setToast({ message: 'Please enter a valid email address.', type: 'error' });
            return;
        }
        setSubmitting(true);
        try {
            const response = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: value }),
            });
            const result = await response.json().catch(() => ({}));
            if (response.ok && result.success) {
                setToast((t) => ({ ...t, message: null }));
                setSentTo(value);
                setCooldown(RESEND_SECONDS);
            } else {
                setToast({ message: result.message || 'Something went wrong. Please try again.', type: 'error' });
            }
        } catch (error) {
            setToast({ message: "We couldn't reach the server. Please try again.", type: 'error' });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <>
            {sentTo ? (
                <div aria-live="polite">
                    <motion.div
                        initial={{ scale: 0.6, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                        className="w-14 h-14 mb-5 rounded-2xl bg-neon-green/10 border border-neon-green/30 flex items-center justify-center shadow-[0_0_30px_rgba(57,255,20,0.2)]"
                    >
                        <MailCheck className="w-7 h-7 text-neon-green" />
                    </motion.div>
                    <CardIntro
                        eyebrow="Check your inbox"
                        title="Link on its way"
                        subtitle={<>If <span className="text-white font-semibold break-all">{sentTo}</span> has a TurfX account, we've sent it a link to reset the password.</>}
                    />
                    <ul className="space-y-2.5 text-sm text-slate-400 mb-6">
                        <li className="flex gap-2.5"><Clock className="w-4 h-4 mt-0.5 text-neon-blue shrink-0" /> The link works for 30 minutes, and only once.</li>
                        <li className="flex gap-2.5"><ShieldCheck className="w-4 h-4 mt-0.5 text-neon-blue shrink-0" /> Can't see it? Check your spam or promotions folder.</li>
                    </ul>
                    <div className="flex flex-wrap items-center gap-3">
                        <button
                            type="button"
                            onClick={send}
                            disabled={submitting || cooldown > 0}
                            className="px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 text-sm font-bold text-white hover:bg-white/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-blue"
                        >
                            {submitting ? 'Sending…' : cooldown > 0 ? `Send again in ${cooldown}s` : 'Send it again'}
                        </button>
                        <button
                            type="button"
                            onClick={() => { setSentTo(null); setCooldown(0); }}
                            className="px-2 py-2.5 text-sm font-semibold text-slate-400 hover:text-white transition-colors rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-blue"
                        >
                            Use a different email
                        </button>
                    </div>
                </div>
            ) : (
                <>
                    <CardIntro
                        eyebrow="Reset password"
                        title={<>FORGOT YOUR <span className="text-transparent bg-clip-text bg-gradient-to-r from-neon-blue to-neon-green">PASSWORD?</span></>}
                        subtitle="Enter the email you signed up with and we'll send you a link to choose a new one."
                    />
                    <form onSubmit={send} noValidate className="space-y-4 relative z-20">
                        <AuthField
                            index={0}
                            name="email"
                            label="Email Address"
                            icon={Mail}
                            tone="blue"
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={setEmail}
                        />
                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            type="submit"
                            disabled={submitting}
                            className="group relative w-full h-14 bg-gradient-to-r from-neon-blue to-cyan-600 rounded-xl font-bold text-black text-base tracking-wide shadow-[0_0_20px_rgba(0,243,255,0.3)] hover:shadow-[0_0_40px_rgba(0,243,255,0.5)] transition-shadow duration-300 overflow-hidden mt-2 disabled:cursor-wait motion-safe:animate-[rise-in_0.6s_cubic-bezier(0.22,1,0.36,1)_backwards] [animation-delay:220ms]"
                        >
                            <span className="relative z-10 flex items-center justify-center gap-2">
                                {submitting
                                    ? <><Loader2 className="w-5 h-5 animate-spin" /> SENDING…</>
                                    : <>SEND RESET LINK <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" /></>}
                            </span>
                            <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
                        </motion.button>
                    </form>
                </>
            )}

            <CardFooter>
                <BackToLogin />
            </CardFooter>

            {createPortal(
                <Toast message={toast.message} type={toast.type} onClose={() => setToast((t) => ({ ...t, message: null }))} />,
                document.body
            )}
        </>
    );
}
