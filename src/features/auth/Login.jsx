// Login form. Rendered inside <AuthLayout>, which provides the split screen, card frame and switcher.
import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Mail, Lock, ArrowRight, Loader2, MapPin, Trophy, Users, Building2 } from 'lucide-react';

import Toast from '../../components/ui/Toast';
import { API_BASE_URL } from '../../config';
import { CardIntro, CardFooter } from './AuthCard';
import AuthField, { NEON } from './AuthField';
import { useAuthFrame } from './authFrame';

const FIELD_COLOURS = { email: NEON.blue, password: NEON.green };

const PERKS = [
    { icon: MapPin, text: 'Book verified turfs near you in seconds' },
    { icon: Trophy, text: 'Enter tournaments and climb the leaderboard' },
    { icon: Users, text: 'Find players and squads in the community' },
];

export function LoginAside() {
    return (
        <>
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-neon-blue mb-3">Members area</p>
            <h2 className="text-5xl xl:text-6xl font-black italic tracking-tighter leading-[0.95] mb-6">
                YOUR GAME<br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-neon-blue to-neon-green">STARTS HERE.</span>
            </h2>
            <ul className="space-y-3">
                {PERKS.map(({ icon: Icon, text }, i) => (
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
            </ul>
        </>
    );
}

export default function Login({ onLogin }) {
    const [focusedField, setFocusedField] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [success, setSuccess] = useState(false);
    const [toast, setToast] = useState({ message: null, type: 'info' });
    const [data, setData] = useState({
        email: '',
        password: ''
    });

    const accent = success ? NEON.green : FIELD_COLOURS[focusedField] || NEON.blue;
    useAuthFrame({ accent, celebrate: success }, [accent, success]);

    const validateForm = () => {
        if (!data.email) {
            setToast({ message: 'Email address is required!', type: 'error' });
            return false;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
            setToast({ message: 'Please enter a valid email address.', type: 'error' });
            return false;
        }
        if (!data.password) {
            setToast({ message: 'Password is required!', type: 'error' });
            return false;
        }
        if (data.password.length < 6) {
            setToast({ message: 'Password must be at least 6 characters.', type: 'error' });
            return false;
        }
        return true;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting || success || !validateForm()) return;
        setSubmitting(true);
        try {
            const response = await fetch(`${API_BASE_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: data.email,
                    password: data.password
                })
            });

            const result = await response.json();

            if (response.ok && result.success) {
                setSuccess(true);
                setToast({ message: 'Login Successful! Welcome back.', type: 'success' });
                if (result.data && result.data.token) {
                    localStorage.setItem('token', result.data.token);
                    localStorage.setItem('user', JSON.stringify(result.data));
                }
                setTimeout(() => {
                    onLogin(result.data);
                }, 1000);
            } else {
                setToast({ message: result.message || 'Invalid credentials', type: 'error' });
            }
        } catch (error) {
            console.error("Login error:", error);
            setToast({ message: 'Server error. Please try again.', type: 'error' });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <>
            <CardIntro
                eyebrow="Player login"
                title={<>WELCOME <span className="text-transparent bg-clip-text bg-gradient-to-r from-neon-blue to-neon-green">BACK</span></>}
                subtitle="Log in to book turfs, join tournaments and pick up where you left off."
            />

            <form onSubmit={handleSubmit} noValidate className="space-y-4 relative z-20">
                <AuthField
                    index={0}
                    name="email"
                    label="Email Address"
                    icon={Mail}
                    tone="blue"
                    type="email"
                    autoComplete="email"
                    value={data.email}
                    onChange={(email) => setData({ ...data, email })}
                    onFocusChange={setFocusedField}
                />
                <AuthField
                    index={1}
                    name="password"
                    label="Password"
                    icon={Lock}
                    tone="green"
                    type="password"
                    autoComplete="current-password"
                    value={data.password}
                    onChange={(password) => setData({ ...data, password })}
                    onFocusChange={setFocusedField}
                />
                <div className="flex justify-end -mt-1">
                    <Link
                        to="/forgot-password"
                        state={{ email: data.email }}
                        className="text-xs font-semibold text-slate-400 hover:text-neon-blue transition-colors rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-blue"
                    >
                        Forgot password?
                    </Link>
                </div>

                <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    disabled={submitting || success}
                    className="group relative w-full h-14 bg-gradient-to-r from-neon-blue to-cyan-600 rounded-xl font-bold text-black text-base tracking-wide shadow-[0_0_20px_rgba(0,243,255,0.3)] hover:shadow-[0_0_40px_rgba(0,243,255,0.5)] transition-shadow duration-300 overflow-hidden mt-2 disabled:cursor-wait motion-safe:animate-[rise-in_0.6s_cubic-bezier(0.22,1,0.36,1)_backwards] [animation-delay:300ms]"
                >
                    <span className="relative z-10 flex items-center justify-center gap-2">
                        {submitting ? (
                            <><Loader2 className="w-5 h-5 animate-spin" /> CHECKING…</>
                        ) : success ? (
                            'YOU\'RE IN!'
                        ) : (
                            <>LOGIN NOW <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" /></>
                        )}
                    </span>
                    <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
                </motion.button>
            </form>

            <CardFooter>
                <Link
                    to="/partner/login"
                    className="group flex items-center justify-between gap-3 rounded-xl px-4 py-3 bg-white/[0.03] border border-white/[0.07] hover:border-white/20 hover:bg-white/[0.06] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-blue"
                >
                    <span className="flex items-center gap-3">
                        <span className="w-9 h-9 rounded-lg bg-neon-green/10 border border-neon-green/20 flex items-center justify-center shrink-0">
                            <Building2 className="w-4 h-4 text-neon-green" />
                        </span>
                        <span className="text-sm leading-tight">
                            <span className="block text-white font-semibold">Own a turf?</span>
                            <span className="text-slate-400">Log in to the partner dashboard</span>
                        </span>
                    </span>
                    <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                </Link>
            </CardFooter>

            {/* Portalled: the card's blur would otherwise pin this fixed toast inside the card */}
            {createPortal(
                <Toast message={toast.message} type={toast.type} onClose={() => setToast({ ...toast, message: null })} />,
                document.body
            )}
        </>
    );
}
