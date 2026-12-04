import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useSearchParams } from 'react-router-dom';
import {
    MessageSquare, Calendar, MessageCircle, Plus, X, Send, MapPin, Users,
    ChevronDown, ArrowDown, Zap, Flame, Clock
} from 'lucide-react';
import { TypeAnimation } from 'react-type-animation';
import SplitText from '../components/common/SplitText';

import Header from '../components/common/Header';
import Footer from '../components/common/Footer';
import Toast from '../components/ui/Toast';
import carbonFibrePattern from '../assets/images/common/carbon-fibre.png';
import userAvatarImg from '../assets/images/common/user-avatar.jpg';
import apiClient from '../utils/apiClient';
import LeaderboardPodium, { TierChip } from '../features/community/LeaderboardPodium';
import DiscussionCard, { CATEGORY_STYLE, categoryStyle, timeAgo } from '../features/community/DiscussionCard';
import ActivityTicker from '../features/community/ActivityTicker';
import { useLikeBurst, LikeHeart, LikeCount } from '../features/community/LikeHeart';

const FEED_REFRESH_MS = 60000;

const ThreadLike = ({ liked, count, onLike }) => {
    const { burst, press } = useLikeBurst(liked);
    return (
        <button
            type="button"
            onClick={() => { press(); onLike(); }}
            aria-pressed={liked}
            aria-label={`${liked ? 'Unlike' : 'Like'} this discussion (${count} likes)`}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl border font-bold transition-[color,background-color,border-color,transform] active:scale-90 ${liked ? 'text-neon-pink border-neon-pink/40 bg-neon-pink/10' : 'text-slate-400 border-white/10 hover:text-neon-pink'}`}
        >
            <LikeHeart liked={liked} burst={burst} className="w-5 h-5" /> <LikeCount count={count} />
        </button>
    );
};

const CATEGORIES = Object.keys(CATEGORY_STYLE);
const XP_RULES = [
    ['Book a game online', '+50'],
    ['Check in at the venue', '+25'],
    ['Start a discussion', '+30'],
    ['Write a review', '+20'],
    ['Reply to a thread', '+10'],
    ['Each like you receive', '+5']
];

const sameId = (a, id) => String(a?._id || a) === String(id);

export default function Community() {
    const reduceMotion = useReducedMotion();
    const [searchParams, setSearchParams] = useSearchParams();
    const [discussions, setDiscussions] = useState([]);
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isCreatingPost, setIsCreatingPost] = useState(false);
    const [isCreatingEvent, setIsCreatingEvent] = useState(false);
    const [newPost, setNewPost] = useState({ title: '', content: '', category: 'General' });
    const [newEvent, setNewEvent] = useState({ title: '5v5 Friendly Match', date: '', location: '', maxAttendees: 10 });
    const [venues, setVenues] = useState([]);
    const [user, setUser] = useState(null);
    const [commentText, setCommentText] = useState('');
    const [platformStats, setPlatformStats] = useState({ users: 0, venues: 0, tournaments: 0, recentAvatars: [] });
    const [selectedDiscussion, setSelectedDiscussion] = useState(null);
    const [activeTab, setActiveTab] = useState('Discussions');
    const [topic, setTopic] = useState('All');
    const [sort, setSort] = useState('Latest');
    const [toast, setToast] = useState({ message: null, type: 'info' });

    const fetchData = useCallback(async () => {
        try {
            const [discRes, eventRes, statsRes, venueRes] = await Promise.all([
                apiClient.get('/community/discussions'),
                apiClient.get('/community/events'),
                apiClient.get('/analytics/platform-stats'),
                apiClient.get('/venues')
            ]);
            setDiscussions(Array.isArray(discRes.data) ? discRes.data : []);
            setEvents(Array.isArray(eventRes.data) ? eventRes.data : []);
            const v = venueRes.data?.success ? venueRes.data.data : venueRes.data;
            setVenues(Array.isArray(v) ? v : []);
            if (statsRes.data?.success) setPlatformStats(statsRes.data.data);
        } catch (err) {
            console.error('Failed to fetch community data:', err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const u = localStorage.getItem('user');
        if (u) { try { setUser(JSON.parse(u)); } catch { /* ignore a corrupt value */ } }
        fetchData();
    }, [fetchData]);

    // Just the feed (discussions and meetups), for likes and the live activity strip
    const refreshFeed = useCallback(async () => {
        try {
            const [discRes, eventRes] = await Promise.all([apiClient.get('/community/discussions'), apiClient.get('/community/events')]);
            if (Array.isArray(discRes.data)) setDiscussions(discRes.data);
            if (Array.isArray(eventRes.data)) setEvents(eventRes.data);
        } catch (err) {
            console.error('Feed refresh failed:', err);
        }
    }, []);

    // Keep the activity strip current while the tab is visible
    useEffect(() => {
        const id = setInterval(() => { if (document.visibilityState === 'visible') refreshFeed(); }, FEED_REFRESH_MS);
        return () => clearInterval(id);
    }, [refreshFeed]);

    // Shared links open the thread straight away: /community?post=<id>
    const sharedId = searchParams.get('post');
    useEffect(() => {
        if (!sharedId || !discussions.length) return;
        const post = discussions.find((d) => d._id === sharedId);
        if (post) setSelectedDiscussion(post);
    }, [sharedId, discussions]);

    // Keep the open thread in sync after likes and comments refetch the list
    useEffect(() => {
        if (!selectedDiscussion) return;
        const updated = discussions.find((d) => d._id === selectedDiscussion._id);
        if (updated && updated !== selectedDiscussion) setSelectedDiscussion(updated);
    }, [discussions, selectedDiscussion]);

    const closeDiscussion = useCallback(() => {
        setSelectedDiscussion(null);
        setCommentText('');
        if (searchParams.has('post')) {
            const next = new URLSearchParams(searchParams);
            next.delete('post');
            setSearchParams(next, { replace: true });
        }
    }, [searchParams, setSearchParams]);

    const anyModalOpen = Boolean(selectedDiscussion || isCreatingPost || isCreatingEvent);
    useEffect(() => {
        if (!anyModalOpen) return undefined;
        const onKey = (e) => {
            if (e.key !== 'Escape') return;
            if (selectedDiscussion) closeDiscussion();
            setIsCreatingPost(false);
            setIsCreatingEvent(false);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [anyModalOpen, selectedDiscussion, closeDiscussion]);

    const handleCreatePost = async (e) => {
        e.preventDefault();
        if (!newPost.title || !newPost.content) return;
        try {
            await apiClient.post('/community/discussions', newPost);
            setIsCreatingPost(false);
            setNewPost({ title: '', content: '', category: 'General' });
            setToast({ message: 'Discussion posted. +30 XP', type: 'success' });
            fetchData();
        } catch (err) {
            console.error('Failed to create post:', err);
            setToast({ message: 'Please login to post a discussion.', type: 'error' });
        }
    };

    // Likes show straight away; the server's answer then confirms (or corrects) them
    const handleLike = async (id) => {
        if (!user) return setToast({ message: 'Please login first.', type: 'error' });
        setDiscussions((prev) => prev.map((d) => {
            if (d._id !== id) return d;
            const likes = d.likes || [];
            return { ...d, likes: likes.some((l) => sameId(l, user._id)) ? likes.filter((l) => !sameId(l, user._id)) : [...likes, user._id] };
        }));
        try {
            await apiClient.put(`/community/discussions/${id}/like`);
        } catch (err) {
            console.error('Like error:', err);
            setToast({ message: 'Could not save your like.', type: 'error' });
        }
        refreshFeed();
    };

    const handleComment = async (id) => {
        if (!user) return setToast({ message: 'Please login to participate.', type: 'error' });
        if (!commentText.trim()) return;
        try {
            await apiClient.post(`/community/discussions/${id}/comment`, { text: commentText });
            setCommentText('');
            setToast({ message: 'Reply posted. +10 XP', type: 'success' });
            fetchData();
        } catch (err) {
            console.error('Comment error:', err);
            setToast({ message: 'Failed to post comment.', type: 'error' });
        }
    };

    const handleShare = async (post) => {
        const url = `${window.location.origin}/community?post=${post._id}`;
        if (navigator.share) {
            try {
                await navigator.share({ title: post.title, text: `${post.title} on TurfX`, url });
                return;
            } catch (err) {
                if (err?.name === 'AbortError') return;
            }
        }
        try {
            await navigator.clipboard.writeText(url);
            setToast({ message: 'Link copied to clipboard.', type: 'success' });
        } catch {
            setToast({ message: 'Could not copy the link.', type: 'error' });
        }
    };

    const handleCreateEvent = async (e) => {
        e.preventDefault();
        if (!newEvent.title || !newEvent.date || !newEvent.location) {
            return setToast({ message: 'Please fill all fields including Location.', type: 'error' });
        }
        try {
            await apiClient.post('/community/events', newEvent);
            setToast({ message: 'Event organised successfully!', type: 'success' });
            setIsCreatingEvent(false);
            setNewEvent({ title: '5v5 Friendly Match', date: '', location: '', maxAttendees: 10 });
            fetchData();
        } catch (err) {
            console.error('Failed to create event:', err);
            setToast({ message: 'Error organising event. Are you logged in?', type: 'error' });
        }
    };

    const handleJoinEvent = async (id) => {
        if (!user) return setToast({ message: 'Please login to join events.', type: 'error' });
        try {
            const res = await apiClient.put(`/community/events/${id}/join`);
            setToast({ message: res.data.message || 'Action successful', type: 'success' });
            fetchData();
        } catch (err) {
            console.error('Join event error:', err);
            setToast({ message: 'Failed to join event.', type: 'error' });
        }
    };

    const isLiked = (post) => Boolean(user && post.likes?.some((l) => sameId(l, user._id)));

    const topicCounts = useMemo(() => {
        const counts = { All: discussions.length };
        for (const d of discussions) counts[d.category] = (counts[d.category] || 0) + 1;
        return counts;
    }, [discussions]);

    const visibleDiscussions = useMemo(() => {
        const list = discussions.filter((d) => topic === 'All' || d.category === topic);
        if (sort === 'Top') {
            const score = (d) => (d.likes?.length || 0) * 2 + (d.comments?.length || 0);
            return [...list].sort((a, b) => score(b) - score(a));
        }
        return list;
    }, [discussions, topic, sort]);

    const pulse = useMemo(() => [...discussions, ...events]
        .sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date))
        .slice(0, 3), [discussions, events]);

    const scrollToFeed = () => document.getElementById('community-feed')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });

    return (
        <div className="min-h-screen bg-slate-950 text-white font-sans selection:bg-neon-green selection:text-black overflow-x-clip">
            <div className="fixed inset-0 pointer-events-none">
                <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-neon-purple/5 rounded-full blur-[120px]" />
                <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-neon-blue/5 rounded-full blur-[120px]" />
                <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: `url(${carbonFibrePattern})` }} />
            </div>

            <Header />

            <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
                {/* Hero */}
                <div className="relative mb-12 sm:mb-16 grid lg:grid-cols-2 gap-10 items-center">
                    <div className="absolute top-1/2 left-0 -translate-y-1/2 w-[800px] h-[500px] bg-neon-blue/10 rounded-full blur-[120px] pointer-events-none -z-10" />

                    <div className="relative z-10 flex flex-col items-start text-left">
                        <motion.div
                            initial={{ opacity: 0, x: -30 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.8, ease: 'easeOut' }}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-900/80 border border-white/10 mb-6 backdrop-blur-md"
                        >
                            <span className="relative flex h-3 w-3">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-neon-green opacity-75" />
                                <span className="relative inline-flex rounded-full h-3 w-3 bg-neon-green" />
                            </span>
                            <span className="text-xs font-bold uppercase tracking-widest text-slate-300">Community live hub</span>
                        </motion.div>

                        <motion.h1
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
                            className="text-5xl md:text-7xl font-black italic uppercase mb-6 tracking-tighter leading-tight"
                        >
                            <span className="block mb-2"><SplitText>Connect.</SplitText></span>
                            <span className="block text-transparent bg-clip-text bg-gradient-to-r from-neon-blue via-violet-500 to-purple-500">
                                {reduceMotion ? 'Compete.' : <TypeAnimation sequence={['Compete.', 2000, 'Collaborate.', 2000, 'Challenge.', 2000]} wrapper="span" speed={50} repeat={Infinity} cursor={false} />}
                            </span>
                            <span className="block mt-2"><SplitText>Conquer.</SplitText></span>
                        </motion.h1>

                        <motion.p
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8, ease: 'easeOut', delay: 0.4 }}
                            className="text-slate-400 max-w-xl text-lg sm:text-xl mb-8 leading-relaxed font-light"
                        >
                            Find reliable teammates, swap strategies and join meetups across the city. Every post, reply and like earns XP toward your next tier.
                        </motion.p>

                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8, ease: 'easeOut', delay: 0.6 }}
                            className="flex flex-wrap items-center gap-3 sm:gap-4"
                        >
                            <button
                                type="button"
                                onClick={() => setIsCreatingPost(true)}
                                className="px-5 sm:px-8 py-3.5 sm:py-4 text-sm sm:text-base bg-white text-black font-black uppercase tracking-wider rounded-2xl hover:bg-neon-blue transition-colors flex items-center gap-2"
                            >
                                Start post <Plus className="w-5 h-5" />
                            </button>
                            <button
                                type="button"
                                onClick={() => setIsCreatingEvent(true)}
                                className="px-5 sm:px-8 py-3.5 sm:py-4 text-sm sm:text-base bg-slate-900 border border-white/10 text-white font-black uppercase tracking-wider rounded-2xl hover:border-neon-green/50 hover:text-neon-green transition-colors flex items-center gap-2"
                            >
                                Host event <Calendar className="w-5 h-5" />
                            </button>
                            <div className="flex -space-x-3" aria-label={`${platformStats.users || 0} players on TurfX`}>
                                {(platformStats.recentAvatars?.length ? platformStats.recentAvatars.slice(0, 4) : [null, null, null]).map((avatar, i) => (
                                    <img key={i} src={typeof avatar === 'string' ? avatar : userAvatarImg} alt="" loading="lazy" className="w-11 h-11 rounded-full border-4 border-slate-950 bg-slate-800 object-cover" />
                                ))}
                                <span className="w-11 h-11 rounded-full border-4 border-slate-950 bg-gradient-to-br from-neon-blue to-purple-600 flex items-center justify-center text-[9px] font-black text-white">
                                    {platformStats.users > 4 ? `${(platformStats.users - 4).toLocaleString()}+` : 'JOIN'}
                                </span>
                            </div>
                        </motion.div>
                    </div>

                    <motion.div
                        initial={{ opacity: 0, x: 50 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 1, delay: 0.4, ease: 'easeOut' }}
                        className="relative hidden lg:flex items-center justify-center"
                    >
                        <div className="relative w-full max-w-sm bg-slate-900/50 backdrop-blur-2xl border border-white/10 rounded-[30px] p-8 shadow-2xl overflow-hidden">
                            <div className="mb-8">
                                <div className="flex items-center gap-2 mb-2">
                                    <span className="relative flex h-3 w-3">
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-neon-green opacity-75" />
                                        <span className="relative inline-flex rounded-full h-3 w-3 bg-neon-green" />
                                    </span>
                                    <span className="text-xs font-bold text-neon-green uppercase tracking-wider">Live pulse</span>
                                </div>
                                <p className="text-4xl font-black text-white tracking-tight">{(platformStats.users || 0).toLocaleString()}+</p>
                                <p className="text-sm text-slate-400 font-medium mt-1">Players on the platform</p>
                            </div>
                            <ul className="space-y-5">
                                {pulse.map((item, i) => {
                                    const isEvent = !item.author;
                                    const Icon = isEvent ? Calendar : MessageCircle;
                                    return (
                                        <li key={item._id || i} className="flex items-center gap-4">
                                            <span className={`w-10 h-10 rounded-full bg-white/5 flex items-center justify-center border border-white/5 shrink-0 ${isEvent ? 'text-neon-green' : 'text-neon-blue'}`}><Icon className="w-5 h-5" /></span>
                                            <div className="min-w-0">
                                                <p className="text-sm font-bold text-white truncate">{item.title}</p>
                                                <p className="text-xs text-slate-500 truncate">
                                                    {isEvent ? `Event by ${item.organizer?.first_name || 'Admin'}` : `${item.author?.first_name || 'Someone'} posted ${timeAgo(item.createdAt)}`}
                                                </p>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                            <button
                                type="button"
                                onClick={scrollToFeed}
                                className="mt-8 w-full py-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl text-xs font-bold text-white uppercase tracking-widest transition-colors flex items-center justify-center gap-2"
                            >
                                Join the conversation <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    </motion.div>
                </div>

                {/* Live activity strip */}
                <ActivityTicker
                    discussions={discussions}
                    events={events}
                    onOpenPost={setSelectedDiscussion}
                    onOpenEvents={() => { setActiveTab('Events'); scrollToFeed(); }}
                />

                {/* Leaderboard podium */}
                <LeaderboardPodium meId={user?._id} />

                {/* Feed */}
                <div id="community-feed" className="mt-14 grid lg:grid-cols-12 gap-8 scroll-mt-24">
                    <div className="lg:col-span-8 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                            <div className="flex items-center gap-6" role="tablist" aria-label="Community sections">
                                {[['Discussions', 'bg-neon-blue', discussions.length], ['Events', 'bg-neon-green', events.length]].map(([tab, bar, count]) => (
                                    <button
                                        key={tab}
                                        type="button"
                                        role="tab"
                                        aria-selected={activeTab === tab}
                                        onClick={() => setActiveTab(tab)}
                                        className={`relative py-2 text-xl font-black italic uppercase tracking-tighter transition-colors ${activeTab === tab ? 'text-white' : 'text-slate-600 hover:text-slate-400'}`}
                                    >
                                        {tab === 'Events' ? 'Meetups' : tab} <span className="text-xs not-italic text-slate-500 tabular-nums">{count}</span>
                                        {activeTab === tab && <motion.span layoutId="community-tab" className={`absolute -bottom-1 left-0 right-0 h-1 rounded-full ${bar}`} />}
                                    </button>
                                ))}
                            </div>
                            {activeTab === 'Discussions' && (
                                <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-900/70 border border-white/10" role="group" aria-label="Sort discussions">
                                    {[['Latest', Clock], ['Top', Flame]].map(([s, Icon]) => (
                                        <button
                                            key={s}
                                            type="button"
                                            aria-pressed={sort === s}
                                            onClick={() => setSort(s)}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase tracking-widest flex items-center gap-1.5 transition-colors ${sort === s ? 'bg-white text-black' : 'text-slate-400 hover:text-white'}`}
                                        >
                                            <Icon className="w-3.5 h-3.5" />{s}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        {activeTab === 'Discussions' && (
                            <div className="flex gap-2 overflow-x-auto pb-2 mb-4 -mx-4 px-4 sm:mx-0 sm:px-0 lg:hidden">
                                {['All', ...CATEGORIES].map((c) => (
                                    <button
                                        key={c}
                                        type="button"
                                        aria-pressed={topic === c}
                                        onClick={() => setTopic(c)}
                                        className={`shrink-0 px-3.5 py-1.5 rounded-full border text-xs font-bold transition-colors ${topic === c ? 'bg-white text-black border-white' : 'text-slate-400 border-white/10 bg-slate-900/60'}`}
                                    >
                                        {c} <span className="opacity-60 tabular-nums">{topicCounts[c] || 0}</span>
                                    </button>
                                ))}
                            </div>
                        )}

                        {loading ? (
                            <div className="space-y-4">{Array.from({ length: 3 }, (_, i) => <div key={i} className="h-40 rounded-3xl bg-white/[0.04] animate-pulse" />)}</div>
                        ) : activeTab === 'Discussions' ? (
                            visibleDiscussions.length ? (
                                <div className="space-y-4">
                                    {visibleDiscussions.map((post, i) => (
                                        <DiscussionCard
                                            key={post._id}
                                            post={post}
                                            index={i}
                                            liked={isLiked(post)}
                                            onOpen={setSelectedDiscussion}
                                            onLike={handleLike}
                                            onShare={handleShare}
                                        />
                                    ))}
                                </div>
                            ) : (
                                <div className="py-16 text-center rounded-3xl border border-dashed border-white/10 bg-slate-900/30">
                                    <MessageSquare className="w-10 h-10 mx-auto mb-3 text-slate-700" />
                                    <p className="text-slate-400 font-bold">No {topic === 'All' ? '' : `${topic} `}threads yet.</p>
                                    <button type="button" onClick={() => { setNewPost((p) => ({ ...p, category: topic === 'All' ? 'General' : topic })); setIsCreatingPost(true); }} className="mt-4 text-sm font-black text-neon-blue hover:underline">Start the first one</button>
                                </div>
                            )
                        ) : events.length === 0 ? (
                            <div className="py-16 text-center rounded-3xl border border-dashed border-white/10 bg-slate-900/30">
                                <Calendar className="w-10 h-10 mx-auto mb-3 text-slate-700" />
                                <p className="text-slate-400 font-bold">No upcoming meetups.</p>
                                <button type="button" onClick={() => setIsCreatingEvent(true)} className="mt-4 text-sm font-black text-neon-green hover:underline">Host one</button>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {events.map((event, i) => {
                                    const isJoined = Boolean(user && event.attendees?.some((a) => sameId(a, user._id)));
                                    const going = event.attendees?.length || 0;
                                    const max = Number(event.maxAttendees) || 0;
                                    const date = new Date(event.date);
                                    const past = date.getTime() < new Date().setHours(0, 0, 0, 0);
                                    return (
                                        <motion.article
                                            key={event._id}
                                            initial={{ opacity: 0, y: 20 }}
                                            whileInView={{ opacity: 1, y: 0 }}
                                            viewport={{ once: true }}
                                            transition={{ duration: 0.45, delay: Math.min(i, 4) * 0.06 }}
                                            className="flex flex-col sm:flex-row gap-5 sm:items-center rounded-3xl border border-white/[0.07] bg-slate-900/50 p-5 sm:p-6 hover:border-neon-green/30 transition-colors"
                                        >
                                            <div className={`shrink-0 w-16 h-16 rounded-2xl border flex flex-col items-center justify-center ${past ? 'border-white/10 text-slate-500' : 'border-neon-green/30 bg-neon-green/10 text-neon-green'}`}>
                                                <span className="text-[10px] font-black uppercase">{date.toLocaleDateString('en-IN', { month: 'short' })}</span>
                                                <span className="text-2xl font-black leading-none">{date.getDate()}</span>
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h3 className="text-xl font-black italic uppercase text-white tracking-tight">{event.title}</h3>
                                                <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-400">
                                                    <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4 text-neon-pink" />{event.location}</span>
                                                    <span className="flex items-center gap-1.5"><Users className="w-4 h-4 text-neon-blue" />{going}{max ? ` / ${max}` : ''} going</span>
                                                </div>
                                                {max > 0 && (
                                                    <div className="mt-3 h-1.5 rounded-full bg-white/[0.06] overflow-hidden max-w-xs">
                                                        <span className="block h-full rounded-full bg-neon-green" style={{ width: `${Math.min(100, (going / max) * 100)}%` }} />
                                                    </div>
                                                )}
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => handleJoinEvent(event._id)}
                                                disabled={past}
                                                className={`px-6 py-3.5 rounded-2xl font-black uppercase tracking-widest text-xs transition-colors ${past ? 'bg-slate-800 text-slate-500 cursor-not-allowed' : isJoined ? 'bg-neon-green/10 text-neon-green border border-neon-green/30' : 'bg-white text-black hover:bg-neon-green'}`}
                                            >
                                                {past ? 'Ended' : isJoined ? 'Joined ✓' : 'Reserve spot'}
                                            </button>
                                        </motion.article>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24 self-start">
                        <div className="hidden lg:block rounded-3xl border border-white/10 bg-slate-900/50 p-6">
                            <h3 className="text-sm font-black uppercase tracking-widest text-slate-300 mb-4">Topics</h3>
                            <ul className="space-y-1">
                                {['All', ...CATEGORIES].map((c) => {
                                    const active = topic === c;
                                    return (
                                        <li key={c}>
                                            <button
                                                type="button"
                                                aria-pressed={active}
                                                onClick={() => { setTopic(c); setActiveTab('Discussions'); }}
                                                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm font-bold transition-colors ${active ? 'bg-white/10 text-white' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
                                            >
                                                <span className="flex items-center gap-2">
                                                    <span className={`w-2 h-2 rounded-full border ${c === 'All' ? 'border-white/40' : categoryStyle(c).chip}`} />
                                                    {c}
                                                </span>
                                                <span className="text-xs text-slate-500 tabular-nums">{topicCounts[c] || 0}</span>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>

                        <div className="rounded-3xl border border-white/10 bg-gradient-to-b from-neon-yellow/[0.07] to-slate-900/50 p-6">
                            <h3 className="text-sm font-black uppercase tracking-widest text-slate-300 mb-1 flex items-center gap-2"><Zap className="w-4 h-4 text-neon-yellow" />How to earn XP</h3>
                            <p className="text-xs text-slate-500 mb-4">Climb from Rookie to Legend and your player card changes colour.</p>
                            <ul className="space-y-2">
                                {XP_RULES.map(([label, xp]) => (
                                    <li key={label} className="flex items-center justify-between text-sm">
                                        <span className="text-slate-300">{label}</span>
                                        <span className="font-black text-neon-yellow tabular-nums">{xp}</span>
                                    </li>
                                ))}
                            </ul>
                            <button type="button" onClick={() => setIsCreatingPost(true)} className="mt-5 w-full py-3 rounded-2xl bg-white text-black text-xs font-black uppercase tracking-widest hover:bg-neon-yellow transition-colors flex items-center justify-center gap-2">
                                Start a discussion <Plus className="w-4 h-4" />
                            </button>
                        </div>
                    </aside>
                </div>

                <AnimatePresence>
                    {selectedDiscussion && (
                        <motion.div
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4 bg-slate-950/90 backdrop-blur-xl"
                            onClick={closeDiscussion}
                        >
                            <motion.div
                                role="dialog"
                                aria-modal="true"
                                aria-labelledby="thread-title"
                                initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }}
                                onClick={(e) => e.stopPropagation()}
                                className="bg-slate-900 border border-white/10 rounded-t-[2rem] sm:rounded-[2.5rem] w-full max-w-3xl max-h-[92vh] shadow-2xl relative overflow-hidden flex flex-col"
                            >
                                <div className="p-6 sm:p-10 overflow-y-auto custom-scrollbar">
                                    <button type="button" onClick={closeDiscussion} aria-label="Close thread" className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-slate-400 hover:text-white z-20"><X className="w-5 h-5" /></button>
                                    <div className="flex items-center gap-3 mb-4 pr-12">
                                        <span className={`px-3 py-1 rounded-full border text-[10px] font-black uppercase tracking-widest ${categoryStyle(selectedDiscussion.category).chip}`}>{selectedDiscussion.category}</span>
                                        <span className="text-xs text-slate-500">{timeAgo(selectedDiscussion.createdAt)}</span>
                                    </div>
                                    <h2 id="thread-title" className="text-3xl sm:text-4xl font-black text-white italic uppercase tracking-tighter mb-6 break-words">{selectedDiscussion.title}</h2>
                                    <div className="flex items-center gap-3 mb-6">
                                        <img src={selectedDiscussion.author?.user_profile || userAvatarImg} className="w-11 h-11 rounded-full border-2 border-white/10 bg-slate-800 object-cover" alt="" />
                                        <div>
                                            <p className="font-bold text-white">{selectedDiscussion.author?.first_name} {selectedDiscussion.author?.last_name}</p>
                                            <div className="flex items-center gap-2 mt-0.5">
                                                {typeof selectedDiscussion.author?.xp === 'number' && <TierChip xp={selectedDiscussion.author.xp} />}
                                                <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">{selectedDiscussion.author?.primaryRole || 'Athlete'}</span>
                                            </div>
                                        </div>
                                    </div>
                                    <p className="text-lg text-slate-300 leading-relaxed mb-8 whitespace-pre-line">{selectedDiscussion.content}</p>
                                    <div className="flex items-center gap-3 py-4 border-y border-white/5 mb-8">
                                        <ThreadLike
                                            liked={isLiked(selectedDiscussion)}
                                            count={selectedDiscussion.likes.length}
                                            onLike={() => handleLike(selectedDiscussion._id)}
                                        />
                                        <span className="flex items-center gap-2 px-2 text-slate-400 font-bold"><MessageSquare className="w-5 h-5 text-neon-blue" /> {selectedDiscussion.comments.length} replies</span>
                                        <button type="button" onClick={() => handleShare(selectedDiscussion)} className="ml-auto px-4 py-2 rounded-xl border border-white/10 text-slate-300 hover:text-white text-sm font-bold">Share</button>
                                    </div>

                                    <div className="flex items-start gap-3 p-4 rounded-3xl bg-slate-950/50 border border-white/10 mb-8">
                                        <img src={user?.user_profile || userAvatarImg} className="w-10 h-10 rounded-full shrink-0 bg-slate-800 object-cover" alt="" />
                                        <div className="flex-1 min-w-0">
                                            <label htmlFor="reply" className="sr-only">Your reply</label>
                                            <textarea id="reply" value={commentText} onChange={(e) => setCommentText(e.target.value)} placeholder={user ? 'Share your insight...' : 'Log in to reply'} className="w-full bg-transparent border-none text-white focus:outline-none resize-none min-h-[80px]" />
                                            <div className="flex items-center justify-between gap-3">
                                                <span className="text-[10px] font-black uppercase tracking-widest text-slate-600">+10 XP per reply</span>
                                                <button type="button" onClick={() => handleComment(selectedDiscussion._id)} disabled={!commentText.trim()} className="px-5 py-2.5 bg-neon-blue text-black font-black uppercase text-xs tracking-widest rounded-xl disabled:opacity-40 flex items-center gap-2">Reply <Send className="w-3.5 h-3.5" /></button>
                                            </div>
                                        </div>
                                    </div>

                                    <ul className="space-y-4">
                                        {selectedDiscussion.comments.map((comment, idx) => (
                                            <li key={comment._id || idx} className="flex gap-3 items-start">
                                                <img src={comment.user?.user_profile || userAvatarImg} className="w-9 h-9 rounded-full shrink-0 border border-white/10 bg-slate-800 object-cover" alt="" />
                                                <div className="flex-1 min-w-0 bg-white/[0.04] border border-white/5 rounded-2xl p-4">
                                                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                                                        <p className="font-bold text-white text-sm">{comment.user?.first_name} {comment.user?.last_name || ''}</p>
                                                        {typeof comment.user?.xp === 'number' && <TierChip xp={comment.user.xp} />}
                                                        <span className="ml-auto text-[10px] text-slate-500">{timeAgo(comment.createdAt)}</span>
                                                    </div>
                                                    <p className="text-slate-300 text-sm break-words">{comment.text}</p>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </motion.div>
                        </motion.div>
                    )}

                    {isCreatingPost && (
                        <motion.div
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
                            onClick={() => setIsCreatingPost(false)}
                        >
                            <motion.div role="dialog" aria-modal="true" aria-labelledby="new-post-title" onClick={(e) => e.stopPropagation()} initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }} className="bg-slate-900 border border-white/10 rounded-3xl p-6 sm:p-8 w-full max-w-lg shadow-2xl relative">
                                <button type="button" aria-label="Close" onClick={() => setIsCreatingPost(false)} className="absolute top-6 right-6 text-slate-500 hover:text-white"><X className="w-6 h-6" /></button>
                                <h3 id="new-post-title" className="text-2xl font-black italic uppercase mb-6 flex items-center gap-2"><MessageSquare className="w-6 h-6 text-neon-blue" /> New <span className="text-neon-blue">discussion</span></h3>
                                <form onSubmit={handleCreatePost} className="space-y-4">
                                    <input type="text" aria-label="Title" value={newPost.title} onChange={(e) => setNewPost({ ...newPost, title: e.target.value })} className="w-full bg-slate-950/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-neon-blue/60" placeholder="Title" required />
                                    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Topic">
                                        {CATEGORIES.map((c) => (
                                            <button
                                                key={c}
                                                type="button"
                                                role="radio"
                                                aria-checked={newPost.category === c}
                                                onClick={() => setNewPost({ ...newPost, category: c })}
                                                className={`px-3 py-1.5 rounded-full border text-xs font-bold transition-colors ${newPost.category === c ? categoryStyle(c).chip : 'text-slate-500 border-white/10 hover:text-white'}`}
                                            >
                                                {c}
                                            </button>
                                        ))}
                                    </div>
                                    <textarea aria-label="Content" value={newPost.content} onChange={(e) => setNewPost({ ...newPost, content: e.target.value })} className="w-full bg-slate-950/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-neon-blue/60 resize-none" rows="5" placeholder="What's on your mind?" required />
                                    <button type="submit" className="w-full py-4 bg-neon-blue text-black font-black uppercase rounded-xl flex items-center justify-center gap-2">Post now <Send className="w-4 h-4" /></button>
                                </form>
                            </motion.div>
                        </motion.div>
                    )}

                    {isCreatingEvent && (
                        <motion.div
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
                            onClick={() => setIsCreatingEvent(false)}
                        >
                            <motion.div role="dialog" aria-modal="true" aria-labelledby="new-event-title" onClick={(e) => e.stopPropagation()} initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }} className="bg-slate-900 border border-white/10 rounded-[2.5rem] p-6 sm:p-10 w-full max-w-xl shadow-2xl relative overflow-hidden">
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-neon-green via-emerald-500 to-teal-500" />
                                <button type="button" aria-label="Close" onClick={() => setIsCreatingEvent(false)} className="absolute top-6 right-6 text-slate-500 hover:text-white"><X className="w-6 h-6" /></button>
                                <div className="mb-8">
                                    <h3 id="new-event-title" className="text-3xl font-black italic uppercase text-white flex items-center gap-3"><Calendar className="w-8 h-8 text-neon-green" /> Organise <span className="text-neon-green">event</span></h3>
                                    <p className="text-slate-400 mt-2 font-medium">Create a meetup or trial session for the community.</p>
                                </div>
                                <form onSubmit={handleCreateEvent} className="space-y-4">
                                    <div className="space-y-2">
                                        <label htmlFor="ev-title" className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Event type</label>
                                        <div className="relative">
                                            <select id="ev-title" value={newEvent.title} onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })} className="w-full bg-slate-950/50 border border-white/10 rounded-2xl px-5 py-4 text-white focus:outline-none focus:border-neon-green appearance-none cursor-pointer" required>
                                                {['5v5 Friendly Match', 'Turf Trials & Scouting', 'Pro Strategy Bootcamp', 'Under-The-Lights Challenge', 'Skill Drills Session', 'Weekend Community League'].map((o) => <option key={o} className="bg-slate-900">{o}</option>)}
                                            </select>
                                            <ChevronDown className="absolute right-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 pointer-events-none" />
                                        </div>
                                    </div>
                                    <div className="grid sm:grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <label htmlFor="ev-date" className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Date</label>
                                            <input id="ev-date" type="date" min={new Date().toISOString().slice(0, 10)} value={newEvent.date} onChange={(e) => setNewEvent({ ...newEvent, date: e.target.value })} className="w-full bg-slate-950/50 border border-white/10 rounded-2xl px-5 py-4 text-white focus:outline-none focus:border-neon-green [&::-webkit-calendar-picker-indicator]:invert" required />
                                        </div>
                                        <div className="space-y-2">
                                            <label htmlFor="ev-max" className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Max athletes</label>
                                            <input id="ev-max" type="number" min="2" value={newEvent.maxAttendees} onChange={(e) => setNewEvent({ ...newEvent, maxAttendees: e.target.value })} className="w-full bg-slate-950/50 border border-white/10 rounded-2xl px-5 py-4 text-white focus:outline-none focus:border-neon-green" required />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <label htmlFor="ev-venue" className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Venue</label>
                                        <div className="relative">
                                            <select id="ev-venue" value={newEvent.location} onChange={(e) => setNewEvent({ ...newEvent, location: e.target.value })} className="w-full bg-slate-950/50 border border-white/10 rounded-2xl px-5 py-4 text-white focus:outline-none focus:border-neon-green appearance-none cursor-pointer" required>
                                                <option value="" className="bg-slate-900">Select a turf...</option>
                                                {venues.map((venue) => <option key={venue._id || venue.name} value={venue.name} className="bg-slate-900">{venue.name} - {venue.location}</option>)}
                                            </select>
                                            <ChevronDown className="absolute right-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 pointer-events-none" />
                                        </div>
                                    </div>
                                    <button type="submit" className="w-full py-5 bg-white text-black font-black uppercase tracking-widest rounded-2xl hover:bg-neon-green transition-colors flex items-center justify-center gap-2">
                                        Launch event <Send className="w-4 h-4" />
                                    </button>
                                </form>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </main>
            <Footer />
            <Toast message={toast.message} type={toast.type} onClose={() => setToast({ ...toast, message: null })} />
        </div>
    );
}
