// Sign-up form. Rendered inside <AuthLayout>, which provides the split screen, card frame and switcher.
import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, User, Phone, Shield, Loader2, Zap } from 'lucide-react';

import Toast from '../../components/ui/Toast';
import { API_BASE_URL } from '../../config';
import { CardIntro } from './AuthCard';
import AuthField, { NEON } from './AuthField';
import AvatarPicker from './AvatarPicker';
import { useAuthFrame } from './authFrame';

// Smiling DiceBear "micah" characters on two-tone gradients. The URL is saved as the profile picture,
// so it has to stay an absolute link that works anywhere the user's avatar is shown.
const avatarUrl = (seed, from, to) =>
    `https://api.dicebear.com/9.x/micah/svg?seed=${seed}&mouth=smile,laughing&backgroundType=gradientLinear&backgroundColor=${from},${to}`;

export const AVATARS = [
    { role: 'Striker', url: avatarUrl('Arjun', '4338ca', '818cf8') },
    { role: 'Playmaker', url: avatarUrl('Maya', '0f766e', '2dd4bf') },
    { role: 'Winger', url: avatarUrl('Rohan', 'be185d', 'f472b6') },
    { role: 'Captain', url: avatarUrl('Isha', 'b45309', 'fbbf24') },
    { role: 'Keeper', url: avatarUrl('Nia', '0369a1', '38bdf8') },
    { role: 'Defender', url: avatarUrl('Sam', '15803d', '4ade80') },
    { role: 'All-rounder', url: avatarUrl('Leo', '7e22ce', 'c084fc') },
    { role: 'Finisher', url: avatarUrl('Meera', 'c2410c', 'fb923c') },
    { role: 'Smasher', url: avatarUrl('Theo', '1d4ed8', '22d3ee') },
    { role: 'Sweeper', url: avatarUrl('Kabir', 'a21caf', 'f0abfc') },
];

const FIELD_COLOURS = { name: NEON.green, email: NEON.blue, phone: NEON.blue, password: NEON.pink, confirmPassword: NEON.pink };

// Live player card on the visual panel: the picked avatar and the name as it is typed
export function RegisterAside({ avatar, name }) {
    const year = new Date().getFullYear();
    return (
        <>
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-neon-green mb-3">New signing</p>
            <h2 className="text-5xl xl:text-6xl font-black italic tracking-tighter leading-[0.95] mb-8">
                JOIN THE<br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-neon-green to-neon-blue">SQUAD.</span>
            </h2>
            <div className="relative w-72 rounded-2xl p-[1px] bg-gradient-to-br from-neon-green/70 via-white/10 to-neon-blue/70 shadow-[0_20px_50px_rgba(0,0,0,0.5)] motion-safe:animate-[rise-in_0.7s_cubic-bezier(0.22,1,0.36,1)_backwards] [animation-delay:250ms]">
                <div className="rounded-2xl bg-slate-950/90 backdrop-blur-xl p-5 flex items-center gap-4">
                    <img
                        key={avatar.url}
                        src={avatar.url}
                        alt=""
                        className="w-16 h-16 rounded-xl object-cover motion-safe:animate-[jersey-pop_0.45s_cubic-bezier(0.22,1,0.36,1)]"
                    />
                    <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-slate-500">Player card</p>
                        <p className={`text-lg font-black truncate ${name.trim() ? 'text-white' : 'text-slate-600'}`}>{name.trim() || 'Your name'}</p>
                        <p className="text-xs text-slate-400 flex items-center gap-1">
                            <Zap className="w-3 h-3 text-neon-green fill-current" /> {avatar.role} · Rookie {year}
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
}

export default function Register({ onRegister }) {
    const [focusedField, setFocusedField] = useState(null);
    const [selectedAvatar, setSelectedAvatar] = useState(0);
    const [submitting, setSubmitting] = useState(false);
    const [success, setSuccess] = useState(false);
    const [toast, setToast] = useState({ message: null, type: 'info' });
    const [data, setData] = useState({
        name: '',
        email: '',
        phone: '',
        password: '',
        confirmPassword: ''
    });

    const accent = success ? NEON.green : FIELD_COLOURS[focusedField] || NEON.green;
    useAuthFrame({ accent, celebrate: success }, [accent, success]);
    useAuthFrame({ avatar: AVATARS[selectedAvatar], name: data.name }, [selectedAvatar, data.name]);

    const validateForm = () => {
        if (!data.name.trim()) {
            setToast({ message: 'Full Name is required!', type: 'error' });
            return false;
        }
        if (!data.email) {
            setToast({ message: 'Email address is required!', type: 'error' });
            return false;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
            setToast({ message: 'Please enter a valid email address.', type: 'error' });
            return false;
        }
        if (!data.phone) {
            setToast({ message: 'Phone Number is required!', type: 'error' });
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
        if (data.password !== data.confirmPassword) {
            setToast({ message: 'Passwords do not match!', type: 'error' });
            return false;
        }
        return true;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting || success || !validateForm()) return;
        setSubmitting(true);
        try {
            const response = await fetch(`${API_BASE_URL}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: data.name,
                    email: data.email,
                    phone: data.phone,
                    password: data.password,
                    user_profile: AVATARS[selectedAvatar].url
                })
            });

            const result = await response.json();

            if (response.ok && result.success) {
                setSuccess(true);
                setToast({ message: 'Account Created Successfully! Joining squad...', type: 'success' });
                if (result.data && result.data.token) {
                    localStorage.setItem('token', result.data.token);
                    localStorage.setItem('user', JSON.stringify(result.data));
                }
                setTimeout(() => {
                    onRegister();
                }, 1500);
            } else {
                setToast({ message: result.message || 'Registration failed!', type: 'error' });
            }
        } catch (error) {
            console.error("Register error:", error);
            setToast({ message: 'Server error. Please try again.', type: 'error' });
        } finally {
            setSubmitting(false);
        }
    };

    const set = (key) => (value) => setData((d) => ({ ...d, [key]: value }));

    return (
        <>
            <CardIntro eyebrow="New player" title="CLAIM YOUR SPOT" subtitle="Join the Pro league and get access to elite arenas." />

            <div className="mb-6">
                <AvatarPicker avatars={AVATARS} value={selectedAvatar} onChange={setSelectedAvatar} />
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-4 relative z-20">
                <AuthField index={0} name="name" label="Full Name" icon={User} tone="green" autoComplete="name" value={data.name} onChange={set('name')} onFocusChange={setFocusedField} />
                <AuthField index={1} name="email" label="Email Address" icon={Mail} tone="blue" type="email" autoComplete="email" value={data.email} onChange={set('email')} onFocusChange={setFocusedField} />
                <AuthField index={2} name="phone" label="Phone Number" icon={Phone} tone="blue" type="tel" inputMode="tel" autoComplete="tel" value={data.phone} onChange={set('phone')} onFocusChange={setFocusedField} />
                <AuthField index={3} name="password" label="Password" icon={Lock} tone="pink" type="password" autoComplete="new-password" value={data.password} onChange={set('password')} onFocusChange={setFocusedField} />
                <AuthField index={4} name="confirmPassword" label="Confirm Password" icon={Shield} tone="pink" type="password" autoComplete="new-password" value={data.confirmPassword} onChange={set('confirmPassword')} onFocusChange={setFocusedField} />

                <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    disabled={submitting || success}
                    className="group relative w-full h-14 bg-neon-green rounded-xl font-bold text-black text-base tracking-wide shadow-[0_0_20px_rgba(57,255,20,0.3)] hover:shadow-[0_0_40px_rgba(57,255,20,0.5)] transition-shadow duration-300 overflow-hidden mt-2 uppercase border-none disabled:cursor-wait motion-safe:animate-[rise-in_0.6s_cubic-bezier(0.22,1,0.36,1)_backwards] [animation-delay:500ms]"
                >
                    <span className="relative z-10 flex items-center justify-center gap-2">
                        {submitting ? <><Loader2 className="w-5 h-5 animate-spin" /> Signing you up…</> : success ? 'Welcome to the squad!' : 'Create Pro Account'}
                    </span>
                    <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
                </motion.button>
            </form>

            {/* Portalled: the card's blur would otherwise pin this fixed toast inside the card */}
            {createPortal(
                <Toast message={toast.message} type={toast.type} onClose={() => setToast({ ...toast, message: null })} />,
                document.body
            )}
        </>
    );
}
