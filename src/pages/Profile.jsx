import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Trophy, Medal, Star, Shield, Edit2, X,
    User, Camera, Lock, TrendingUp, Zap, Target,
    MessageSquare, Award, ChevronDown, Upload, Smartphone
} from 'lucide-react';
import { Link } from 'react-router-dom';
import Header from '../components/common/Header';
import Footer from '../components/common/Footer';
import Toast from '../components/ui/Toast';
import userAvatarImg from '../assets/images/common/user-avatar.jpg';
import carbonFibrePattern from '../assets/images/common/carbon-fibre.png';
import apiClient from '../utils/apiClient';
import { compressImage } from '../utils/imageCompress';
import { ThemeChoice } from '../components/common/ThemeToggle';
import CountUp from '../components/fx/CountUp';
import PlayerCard from '../features/profile/PlayerCard';
import { TIERS, TIER_STYLE, tierFor, nextTier, tierProgress } from '../features/profile/tiers';

const BADGE_ICONS = { Trophy, Medal, Star, Shield, Award, Zap, Target, TrendingUp };

export default function Profile() {
    const [user, setUser] = useState(null);
    const [isEditing, setIsEditing] = useState(false);
    const [editForm, setEditForm] = useState({});
    const [isSaving, setIsSaving] = useState(false);
    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState({ message: null, type: 'info' });
    const fileInputRef = useRef(null);

    useEffect(() => {
        fetchProfile();
    }, []);

    const fetchProfile = async () => {
        try {
            const res = await apiClient.get('/auth/me');
            if (res.data?.success) {
                const userData = res.data.data;
                setUser(userData);
                setEditForm(userData);
                localStorage.setItem('user', JSON.stringify(userData));
            }
        } catch (err) {
            console.error('Profile Fetch Error:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleFileChange = async (e) => {
        const file = e.target.files[0];
        e.target.value = '';
        if (!file) return;
        try {
            // Shrunk in the browser, so big phone photos work too
            const photo = await compressImage(file, { maxSize: 512 });
            setEditForm(prev => ({ ...prev, user_profile: photo }));
        } catch (err) {
            console.error('File Read Error:', err);
            setToast({ message: "That photo couldn't be read. Please try a different one.", type: 'error' });
        }
    };

    const handleSaveProfile = async () => {
        setIsSaving(true);
        try {
            const res = await apiClient.put('/auth/profile', editForm);
            if (res.data?.success) {
                const updated = res.data.data;
                setUser(updated);
                localStorage.setItem('user', JSON.stringify(updated));
                setIsEditing(false);
                setToast({ message: 'Profile synchronization complete!', type: 'success' });
            }
        } catch (err) {
            console.error('Profile Save Error:', err);
            setToast({ message: 'Failed to update tactical profile. Verify network.', type: 'error' });
        } finally {
            setIsSaving(false);
        }
    };

    const getXpProgress = () => tierProgress(user?.xp || 0);
    const getNextTier = () => nextTier(user?.xp || 0)?.name || 'MAX';

    if (loading) return (
        <div className="min-h-screen bg-slate-950 flex items-center justify-center">
            <div className="w-16 h-16 border-4 border-neon-blue border-t-transparent rounded-full animate-spin" />
        </div>
    );

    // Session expired or the request failed: the route guard will send them to log in, so don't crash meanwhile
    if (!user) return (
        <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center gap-4 text-center px-6">
            <p className="text-white font-black uppercase tracking-widest">Couldn't load your player card</p>
            <Link to="/login" className="px-6 py-3 bg-white text-black font-black uppercase tracking-widest text-[10px] rounded-2xl hover:bg-neon-green transition-all">Sign in again</Link>
        </div>
    );

    const userProfilePic = user.user_profile || userAvatarImg;

    return (
        <div className="min-h-screen bg-slate-950 text-white font-sans overflow-x-clip selection:bg-neon-green selection:text-black">
            <div className="fixed inset-0 pointer-events-none">
                <div className="absolute top-[-10%] right-[10%] w-[500px] h-[500px] bg-neon-purple/5 rounded-full blur-[120px]" />
                <div className="absolute bottom-[20%] left-[-10%] w-[400px] h-[400px] bg-neon-blue/5 rounded-full blur-[100px]" />
                <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: `url(${carbonFibrePattern})` }} />
            </div>

            <Header />

            <main className="relative z-10 max-w-7xl mx-auto px-6 py-12">
                <div className="grid lg:grid-cols-12 gap-12">

                    {/* Left Column: The Player Card */}
                    <div className="lg:col-span-4">
                        <motion.div
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.7, ease: 'easeOut' }}
                            className="lg:sticky lg:top-28 space-y-8"
                        >
                            <PlayerCard user={user} photo={userProfilePic} />

                            {user.bio && (
                                <div className="px-5 py-4 bg-white/5 border border-white/5 rounded-2xl relative max-w-[320px] mx-auto">
                                    <div className="absolute -top-2 left-4 px-2 bg-slate-950 text-[8px] font-black uppercase text-neon-blue tracking-widest">Athlete Bio</div>
                                    <p className="text-sm text-slate-400 font-medium italic leading-relaxed line-clamp-3">"{user.bio}"</p>
                                </div>
                            )}

                            <div className="max-w-[320px] mx-auto w-full space-y-3">
                                <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
                                    <span className="text-slate-400">Progression</span>
                                    <span className="text-neon-blue">Next: {getNextTier()}</span>
                                </div>
                                <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden border border-white/5 relative">
                                    <motion.div
                                        initial={{ width: 0 }}
                                        animate={{ width: `${getXpProgress()}%` }}
                                        transition={{ duration: 1, ease: "easeOut" }}
                                        className="h-full bg-gradient-to-r from-neon-green to-emerald-600 shadow-[0_0_15px_rgba(57,255,20,0.4)]"
                                    />
                                </div>
                                <p className="text-[9px] text-center text-slate-600 font-bold uppercase tracking-tighter">
                                    {getXpProgress().toFixed(0)}% to next skill tier
                                </p>
                                <button
                                    onClick={() => setIsEditing(true)}
                                    className="w-full mt-2 py-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all text-slate-400 hover:text-white flex items-center justify-center gap-2"
                                >
                                    <Edit2 className="w-3 h-3" /> Edit Profile
                                </button>
                                <div className="pt-2">
                                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">Appearance</p>
                                    <ThemeChoice fill />
                                </div>
                            </div>
                        </motion.div>
                    </div>

                    {/* Right Column: Experience Hub */}
                    <div className="lg:col-span-8 space-y-12">

                        {/* Summary Cards */}
                        <div className="grid sm:grid-cols-3 gap-6">
                            {[
                                { label: 'Arena Matches', val: user.stats?.totalBookings || 0, icon: Target, color: 'text-neon-green' },
                                { label: 'Social Insights', val: user.stats?.discussionsCreated || 0, icon: MessageSquare, color: 'text-neon-blue' },
                                { label: 'Badge Score', val: user.badges?.length || 0, icon: Trophy, color: 'text-neon-yellow' },
                            ].map((s, i) => (
                                <motion.div
                                    key={i}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.2 + (i * 0.1) }}
                                    className="bg-slate-900 border border-white/10 rounded-3xl p-6 flex items-center gap-6"
                                >
                                    <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center border border-white/10">
                                        <s.icon className={`w-6 h-6 ${s.color}`} />
                                    </div>
                                    <div>
                                        <h4 className="text-2xl font-black text-white">
                                            <CountUp value={s.val} duration={1} />
                                        </h4>
                                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{s.label}</p>
                                    </div>
                                </motion.div>
                            ))}
                        </div>

                        {/* Career path: every tier, lit up to where the player is now */}
                        <motion.section
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            className="bg-slate-900/60 border border-white/10 rounded-[2rem] p-8"
                        >
                            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
                                <div>
                                    <p className="text-[10px] font-black uppercase tracking-[0.3em] text-neon-green mb-1">Career path</p>
                                    <h2 className="text-2xl font-black italic uppercase tracking-tight">From Rookie to <span className="text-neon-pink">Legend</span></h2>
                                </div>
                                <p className="text-xs font-bold text-slate-500">
                                    <span className="text-white font-black tabular-nums">{(user.xp || 0).toLocaleString()}</span> XP earned
                                </p>
                            </div>
                            <ol className="grid grid-cols-3 sm:grid-cols-6 gap-y-8 relative">
                                {TIERS.map((t, i) => {
                                    const current = tierFor(user.xp || 0).name === t.name;
                                    const reached = (user.xp || 0) >= t.from;
                                    const accent = TIER_STYLE[t.name].accent;
                                    return (
                                        <li key={t.name} className="relative flex flex-col items-center text-center">
                                            {i > 0 && (
                                                <span
                                                    aria-hidden
                                                    className={`absolute top-5 right-1/2 w-full h-0.5 -z-0 ${i % 3 === 0 ? 'hidden sm:block' : ''}`}
                                                    style={{ background: reached ? accent : 'rgba(255,255,255,0.08)' }}
                                                />
                                            )}
                                            <span
                                                className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center border-2 text-xs font-black ${current ? 'scale-125' : ''} transition-transform`}
                                                style={{
                                                    borderColor: reached ? accent : 'rgba(255,255,255,0.1)',
                                                    background: reached ? `${accent}22` : '#0f172a',
                                                    color: reached ? accent : '#475569',
                                                    boxShadow: current ? `0 0 0 6px ${accent}22, 0 0 24px ${accent}66` : 'none'
                                                }}
                                            >
                                                {reached ? (current ? <Star className="w-4 h-4 fill-current" /> : <Shield className="w-4 h-4" />) : <Lock className="w-3.5 h-3.5" />}
                                            </span>
                                            <span className={`mt-3 text-[11px] font-black uppercase tracking-wider ${reached ? 'text-white' : 'text-slate-600'}`}>{t.name}</span>
                                            <span className="text-[9px] font-bold text-slate-500 tabular-nums">{t.from.toLocaleString()} XP</span>
                                            {current && <span className="mt-1 text-[8px] font-black uppercase tracking-widest" style={{ color: accent }}>You are here</span>}
                                        </li>
                                    );
                                })}
                            </ol>
                        </motion.section>

                        {/* Badge cabinet */}
                        <motion.section
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            className="bg-slate-900/60 border border-white/10 rounded-[2rem] p-8"
                        >
                            <div className="flex items-end justify-between gap-4 mb-6">
                                <div>
                                    <p className="text-[10px] font-black uppercase tracking-[0.3em] text-neon-yellow mb-1">Trophy cabinet</p>
                                    <h2 className="text-2xl font-black italic uppercase tracking-tight">Badges</h2>
                                </div>
                                <span className="text-xs font-bold text-slate-500"><span className="text-white font-black">{user.badges?.length || 0}</span> unlocked</span>
                            </div>
                            {user.badges?.length ? (
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                    {user.badges.map((b, i) => {
                                        const Icon = BADGE_ICONS[b.icon] || Award;
                                        return (
                                            <div key={b._id || i} className="group rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-center hover:border-neon-yellow/40 transition-colors">
                                                <div className="mx-auto w-12 h-12 rounded-2xl bg-neon-yellow/10 border border-neon-yellow/30 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                                                    <Icon className="w-6 h-6 text-neon-yellow" />
                                                </div>
                                                <p className="text-xs font-black text-white uppercase tracking-wide truncate">{b.name}</p>
                                                {b.unlockedAt && <p className="text-[9px] font-bold text-slate-500 mt-1">{new Date(b.unlockedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>}
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                    {[Medal, Trophy, Zap, Award].map((Icon, i) => (
                                        <div key={i} className="rounded-2xl border border-dashed border-white/10 p-4 flex flex-col items-center text-center">
                                            <div className="w-12 h-12 rounded-2xl bg-white/[0.03] border border-white/5 flex items-center justify-center mb-3">
                                                <Icon className="w-6 h-6 text-slate-700" />
                                            </div>
                                            <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest">Locked</p>
                                        </div>
                                    ))}
                                    <p className="col-span-full text-xs font-bold text-slate-500 text-center">Book matches, join tournaments and post in Community to unlock your first badge.</p>
                                </div>
                            )}
                        </motion.section>

                    </div>
                </div>
            </main>
            <AnimatePresence>
                {isEditing && (
                    <motion.div 
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-xl"
                    >
                        <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
                            className="bg-slate-900 border border-white/10 rounded-[40px] p-8 md:p-10 w-full max-w-2xl shadow-2xl overflow-y-auto max-h-[90vh] relative"
                        >
                            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-neon-green to-neon-blue" />
                            <div className="flex justify-between items-center mb-6">
                                <div>
                                    <h3 className="text-3xl font-black text-white italic uppercase leading-none mb-2">Athlete <span className="text-neon-green">Bio Hub</span></h3>
                                    <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest">Update your identity matrix and tactical bio.</p>
                                </div>
                                <button onClick={() => setIsEditing(false)} className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center text-slate-500 hover:text-white transition-all"><X className="w-6 h-6" /></button>
                            </div>

                            {/* Dynamic Progression Insight */}
                            <div className="mb-10 bg-slate-950/50 border border-white/5 rounded-3xl p-6">
                                <div className="flex justify-between text-[10px] font-black uppercase tracking-widest mb-3">
                                    <span className="text-slate-500">Current Standing: <span className="text-white">{user.skillLevel}</span></span>
                                    <span className="text-neon-blue">Target: {getNextTier()}</span>
                                </div>
                                <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden border border-white/5 mb-2">
                                    <motion.div 
                                        initial={{ width: 0 }}
                                        animate={{ width: `${getXpProgress()}%` }}
                                        className="h-full bg-gradient-to-r from-neon-green to-emerald-600 shadow-[0_0_10px_rgba(57,255,20,0.3)]"
                                    />
                                </div>
                                <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest text-right">
                                    {getXpProgress().toFixed(0)}% completion to {getNextTier()}
                                </p>
                            </div>

                            <div className="grid md:grid-cols-2 gap-8 mb-10">
                                <div className="space-y-6">
                                    <div className="space-y-4">
                                        <label className="text-[10px] font-black uppercase tracking-[0.2em] text-neon-blue ml-1 flex items-center gap-2">
                                            <User className="w-3 h-3" /> Identity Matrix
                                        </label>
                                        <div className="flex gap-4">
                                            <input type="text" value={editForm.first_name || ''} onChange={(e) => setEditForm({...editForm, first_name: e.target.value})} placeholder="First Name" className="flex-1 bg-slate-950 border border-white/5 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-neon-blue/50 text-sm transition-all" />
                                            <input type="text" value={editForm.last_name || ''} onChange={(e) => setEditForm({...editForm, last_name: e.target.value})} placeholder="Last Name" className="flex-1 bg-slate-950 border border-white/5 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-neon-blue/50 text-sm transition-all" />
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <label className="text-[10px] font-black uppercase tracking-[0.2em] text-neon-blue ml-1 flex items-center gap-2">
                                            <Smartphone className="w-3 h-3" /> Tactical Contact
                                        </label>
                                        <input type="text" value={editForm.mobileNumber || ''} onChange={(e) => setEditForm({...editForm, mobileNumber: e.target.value})} placeholder="Mobile Number" className="w-full bg-slate-950 border border-white/5 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-neon-blue/50 text-sm transition-all" />
                                    </div>

                                    <div className="space-y-4">
                                        <label className="text-[10px] font-black uppercase tracking-[0.2em] text-neon-blue ml-1 flex items-center gap-2">
                                            <Target className="w-3 h-3" /> Primary Field Role
                                        </label>
                                        <div className="relative group/select">
                                            <select 
                                                value={editForm.primaryRole || 'Athlete'} 
                                                onChange={(e) => setEditForm({...editForm, primaryRole: e.target.value})}
                                                className="w-full bg-slate-950 border border-white/5 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-neon-blue/50 text-sm appearance-none cursor-pointer relative z-10 transition-all font-bold"
                                            >
                                                <option className="bg-slate-900">Striker</option>
                                                <option className="bg-slate-900">Midfielder</option>
                                                <option className="bg-slate-900">Defender</option>
                                                <option className="bg-slate-900">Goalkeeper</option>
                                                <option className="bg-slate-900">All-Rounder</option>
                                                <option className="bg-slate-900">Opening Batsman</option>
                                                <option className="bg-slate-900">Fast Bowler</option>
                                                <option className="bg-slate-900">Spin Bowler</option>
                                                <option className="bg-slate-900">Wicket Keeper</option>
                                            </select>
                                            <ChevronDown className="absolute right-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within/select:text-neon-blue opacity-50 transition-colors z-0" />
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-6">
                                    <div className="space-y-4 text-center pb-4 border-b border-white/5">
                                        <label className="text-[10px] font-black uppercase tracking-[0.2em] text-neon-blue ml-1 flex items-center justify-center gap-2">
                                            <Camera className="w-3 h-3" /> Digital Avatar
                                        </label>
                                        <div className="relative inline-block group/avatar">
                                            <div className="w-24 h-24 rounded-full bg-slate-950 border-2 border-white/10 overflow-hidden shadow-2xl relative mx-auto">
                                                <img src={editForm.user_profile || userAvatarImg} alt="Preview" className="w-full h-full object-cover opacity-80" />
                                                <div 
                                                    onClick={() => fileInputRef.current?.click()}
                                                    className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover/avatar:opacity-100 transition-all cursor-pointer"
                                                >
                                                    <Upload className="w-6 h-6 text-white" />
                                                </div>
                                            </div>
                                            <input 
                                                type="file" 
                                                ref={fileInputRef} 
                                                onChange={handleFileChange} 
                                                className="hidden" 
                                                accept="image/*" 
                                            />
                                            <button 
                                                onClick={() => fileInputRef.current?.click()}
                                                className="mt-3 px-4 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-full text-[9px] font-black text-slate-400 uppercase tracking-widest transition-all"
                                            >
                                                Upload New Photo
                                            </button>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <label className="text-[10px] font-black uppercase tracking-[0.2em] text-neon-blue ml-1 flex items-center gap-2">
                                            <MessageSquare className="w-3 h-3" /> Player Bio (Max 150)
                                        </label>
                                        <textarea 
                                            value={editForm.bio || ''} 
                                            onChange={(e) => {
                                                if(e.target.value.length <= 150) setEditForm({...editForm, bio: e.target.value});
                                            }}
                                            rows="2" 
                                            placeholder="Write something cool about your playstyle..." 
                                            className="w-full bg-slate-950 border border-white/5 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-neon-blue/50 text-sm resize-none"
                                        />
                                    </div>
                                </div>
                            </div>



                            <button onClick={handleSaveProfile} disabled={isSaving} className="w-full py-5 bg-white text-black font-black uppercase rounded-2xl shadow-xl hover:bg-neon-green transition-all shadow-neon-green/20">
                                {isSaving ? 'Synchronizing Data...' : 'Commit All Changes'}
                            </button>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
            <Footer />
            <Toast 
                message={toast.message} 
                type={toast.type} 
                onClose={() => setToast({...toast, message: null})} 
            />
        </div>
    );
}
