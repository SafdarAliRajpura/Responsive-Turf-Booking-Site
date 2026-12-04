// "Choose a new password" form, opened from the emailed link (/reset-password/:token).
// Rendered inside <AuthLayout>. The link works once, for 30 minutes.
import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, ArrowRight, Loader2, CheckCircle2, LinkIcon, Check } from 'lucide-react';

import Toast from '../../components/ui/Toast';
import { API_BASE_URL } from '../../config';
import { CardIntro, CardFooter } from './AuthCard';
import AuthField, { NEON } from './AuthField';
import { useAuthFrame } from './authFrame';
import { BackToLogin } from './ForgotPassword';

const MIN_LENGTH = 6;
const looksValid = (token) => /^[a-f0-9]{64}$/.test(token || '');

function Rule({ ok, children }) {
    return (
        <li className={`flex items-center gap-2 transition-colors ${ok ? 'text-neon-green' : 'text-slate-500'}`}>
            <span className={`w-4 h-4 rounded-full border flex items-center justify-center ${ok ? 'border-neon-green bg-neon-green/15' : 'border-white/15'}`}>
                {ok && <Check className="w-3 h-3" />}
            </span>
            {children}
        </li>
    );
}

export default function ResetPassword({ token }) {
    const navigate = useNavigate();
    const [data, setData] = useState({ password: '', confirm: '' });
    const [focused, setFocused] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [state, setState] = useState(() => (looksValid(token) ? 'form' : 'invalid')); // form | invalid | done
    const [invalidReason, setInvalidReason] = useState('This reset link is not valid.');
    const [toast, setToast] = useState({ message: null, type: 'info' });

    const longEnough = data.password.length >= MIN_LENGTH;
    const matches = data.confirm.length > 0 && data.confirm === data.password;
    const accent = state === 'done' ? NEON.green : state === 'invalid' ? NEON.pink : focused === 'confirm' ? NEON.green : NEON.blue;
    useAuthFrame({ accent, celebrate: state === 'done' }, [accent, state]);

    const submit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        if (!longEnough) {
            setToast({ message: `Password must be at least ${MIN_LENGTH} characters.`, type: 'error' });
            return;
        }
        if (!matches) {
            setToast({ message: "The two passwords don't match.", type: 'error' });
            return;
        }
        setSubmitting(true);
        try {
            const response = await fetch(`${API_BASE_URL}/auth/reset-password`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token, password: data.password }),
            });
            const result = await response.json().catch(() => ({}));
            if (response.ok || result.code === 'INVALID_TOKEN') setToast((t) => ({ ...t, message: null }));
            if (response.ok && result.success) {
                // Any session on this device was signed out by the reset
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                setState('done');
            } else if (result.code === 'INVALID_TOKEN') {
                setInvalidReason(result.message || 'This reset link has expired or was already used.');
                setState('invalid');
            } else {
                setToast({ message: result.message || 'Something went wrong. Please try again.', type: 'error' });
            }
        } catch (error) {
            setToast({ message: "We couldn't reach the server. Please try again.", type: 'error' });
        } finally {
            setSubmitting(false);
        }
    };

    const toast$ = createPortal(
        <Toast message={toast.message} type={toast.type} onClose={() => setToast((t) => ({ ...t, message: null }))} />,
        document.body
    );

    if (state === 'done') {
        return (
            <div aria-live="polite">
                <motion.div
                    initial={{ scale: 0.6, opacity: 0, rotate: -20 }}
                    animate={{ scale: 1, opacity: 1, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 16 }}
                    className="w-14 h-14 mb-5 rounded-2xl bg-neon-green/10 border border-neon-green/30 flex items-center justify-center shadow-[0_0_30px_rgba(57,255,20,0.25)]"
                >
                    <CheckCircle2 className="w-7 h-7 text-neon-green" />
                </motion.div>
                <CardIntro
                    eyebrow="All set"
                    title="Password updated"
                    subtitle="You can log in with your new password now. For your safety, we've signed you out everywhere else."
                />
                <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    type="button"
                    onClick={() => navigate('/login')}
                    className="group w-full h-14 bg-gradient-to-r from-neon-green to-emerald-500 rounded-xl font-bold text-black text-base tracking-wide shadow-[0_0_20px_rgba(57,255,20,0.3)] flex items-center justify-center gap-2"
                >
                    LOG IN <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </motion.button>
                <p className="mt-4 text-sm text-slate-400 text-center">
                    Own a turf? <Link to="/partner/login" className="font-semibold text-white hover:text-neon-green transition-colors">Log in to the partner dashboard</Link>
                </p>
                {toast$}
            </div>
        );
    }

    if (state === 'invalid') {
        return (
            <div aria-live="polite">
                <div className="w-14 h-14 mb-5 rounded-2xl bg-neon-pink/10 border border-neon-pink/30 flex items-center justify-center">
                    <LinkIcon className="w-7 h-7 text-neon-pink" />
                </div>
                <CardIntro
                    eyebrow="Link expired"
                    title="This link can't be used"
                    subtitle={`${invalidReason.replace(/ Please request a new one\.?$/, '')} Reset links work for 30 minutes and only once, so just ask for a fresh one.`}
                />
                <Link
                    to="/forgot-password"
                    className="group w-full h-14 bg-gradient-to-r from-neon-blue to-cyan-600 rounded-xl font-bold text-black text-base tracking-wide shadow-[0_0_20px_rgba(0,243,255,0.3)] flex items-center justify-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                    SEND A NEW LINK <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Link>
                <CardFooter><BackToLogin /></CardFooter>
                {toast$}
            </div>
        );
    }

    return (
        <>
            <CardIntro
                eyebrow="Reset password"
                title={<>CHOOSE A NEW <span className="text-transparent bg-clip-text bg-gradient-to-r from-neon-blue to-neon-green">PASSWORD</span></>}
                subtitle="Pick something you haven't used here before. You'll use it the next time you log in."
            />
            <form onSubmit={submit} noValidate className="space-y-4 relative z-20">
                <AuthField
                    index={0}
                    name="password"
                    label="New Password"
                    icon={Lock}
                    tone="blue"
                    type="password"
                    autoComplete="new-password"
                    value={data.password}
                    onChange={(password) => setData((d) => ({ ...d, password }))}
                    onFocusChange={setFocused}
                />
                <AuthField
                    index={1}
                    name="confirm"
                    label="Confirm New Password"
                    icon={Lock}
                    tone="green"
                    type="password"
                    autoComplete="new-password"
                    value={data.confirm}
                    onChange={(confirm) => setData((d) => ({ ...d, confirm }))}
                    onFocusChange={setFocused}
                />
                <ul className="space-y-1.5 text-xs font-semibold" aria-label="Password rules">
                    <Rule ok={longEnough}>At least {MIN_LENGTH} characters</Rule>
                    <Rule ok={matches}>Both passwords match</Rule>
                </ul>
                <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    disabled={submitting}
                    className="group relative w-full h-14 bg-gradient-to-r from-neon-blue to-cyan-600 rounded-xl font-bold text-black text-base tracking-wide shadow-[0_0_20px_rgba(0,243,255,0.3)] hover:shadow-[0_0_40px_rgba(0,243,255,0.5)] transition-shadow duration-300 overflow-hidden mt-2 disabled:cursor-wait"
                >
                    <span className="relative z-10 flex items-center justify-center gap-2">
                        {submitting
                            ? <><Loader2 className="w-5 h-5 animate-spin" /> SAVING…</>
                            : <>SAVE NEW PASSWORD <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" /></>}
                    </span>
                    <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
                </motion.button>
            </form>
            <CardFooter><BackToLogin /></CardFooter>
            {toast$}
        </>
    );
}
