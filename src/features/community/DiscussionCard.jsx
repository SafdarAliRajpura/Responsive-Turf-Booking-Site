import React from 'react';
import { motion } from 'framer-motion';
import { MessageCircle, Share2 } from 'lucide-react';
import { TierChip } from './LeaderboardPodium';
import { useLikeBurst, LikeHeart, LikeCount } from './LikeHeart';
import userAvatarImg from '../../assets/images/common/user-avatar.jpg';

export const CATEGORY_STYLE = {
    General: { chip: 'text-slate-300 border-white/15 bg-white/5', line: 'from-slate-400/60' },
    Strategy: { chip: 'text-neon-blue border-neon-blue/30 bg-neon-blue/10', line: 'from-neon-blue/80' },
    'Team Up': { chip: 'text-neon-green border-neon-green/30 bg-neon-green/10', line: 'from-neon-green/80' },
    Reviews: { chip: 'text-neon-yellow border-neon-yellow/30 bg-neon-yellow/10', line: 'from-neon-yellow/80' },
    Equipment: { chip: 'text-neon-pink border-neon-pink/30 bg-neon-pink/10', line: 'from-neon-pink/80' }
};
export const categoryStyle = (c) => CATEGORY_STYLE[c] || CATEGORY_STYLE.General;

export const timeAgo = (date) => {
    const s = Math.max(0, (Date.now() - new Date(date).getTime()) / 1000);
    if (!Number.isFinite(s)) return '';
    if (s < 60) return 'just now';
    const units = [['y', 31536000], ['mo', 2592000], ['w', 604800], ['d', 86400], ['h', 3600], ['m', 60]];
    const [u, n] = units.find(([, secs]) => s >= secs);
    return `${Math.floor(s / n)}${u} ago`;
};

const authorName = (a) => [a?.first_name, a?.last_name].filter(Boolean).join(' ') || 'Anonymous';

export default function DiscussionCard({ post, index, liked, onOpen, onLike, onShare }) {
    const cat = categoryStyle(post.category);
    const { burst, press } = useLikeBurst(liked);
    const commenters = [];
    for (const c of [...(post.comments || [])].reverse()) {
        if (c.user?._id && !commenters.some((u) => u._id === c.user._id)) commenters.push(c.user);
        if (commenters.length === 3) break;
    }

    const likeButton = (className) => (
        <button
            type="button"
            onClick={() => { press(); onLike(post._id); }}
            aria-pressed={liked}
            aria-label={`${liked ? 'Unlike' : 'Like'} "${post.title}" (${post.likes.length} likes)`}
            className={`relative z-10 flex items-center justify-center gap-1.5 rounded-2xl border font-black tabular-nums transition-[color,background-color,border-color,transform] active:scale-90 ${liked ? 'text-neon-pink border-neon-pink/40 bg-neon-pink/10 shadow-[0_0_18px_rgba(255,0,255,0.15)]' : 'text-slate-400 border-white/10 bg-white/[0.03] hover:text-neon-pink hover:border-neon-pink/30'} ${className}`}
        >
            <LikeHeart liked={liked} burst={burst} />
            <LikeCount count={post.likes.length} className="text-sm" />
        </button>
    );

    return (
        <motion.article
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '0px 0px -40px 0px' }}
            transition={{ duration: 0.45, delay: Math.min(index, 4) * 0.06, ease: 'easeOut' }}
            className="group relative flex gap-4 sm:gap-5 rounded-3xl border border-white/[0.07] bg-slate-900/50 backdrop-blur-md p-5 sm:p-6 hover:border-white/20 hover:bg-slate-900/70 transition-colors overflow-hidden"
        >
            <span aria-hidden className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r ${cat.line} via-transparent to-transparent`} />

            {/* Like rail */}
            {likeButton('hidden sm:flex flex-col w-14 shrink-0 self-start py-3')}

            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2 text-[11px] text-slate-500">
                    <span className={`px-2.5 py-0.5 rounded-full border text-[9px] font-black uppercase tracking-widest ${cat.chip}`}>{post.category}</span>
                    <span>{timeAgo(post.createdAt)}</span>
                </div>

                <h3 className="text-lg sm:text-xl font-black text-white leading-snug group-hover:text-neon-blue transition-colors">
                    {/* The title button stretches over the card so the whole card opens the thread */}
                    <button type="button" onClick={() => onOpen(post)} className="text-left after:absolute after:inset-0 after:content-[''] focus:outline-none focus-visible:after:ring-2 focus-visible:after:ring-neon-blue/60 focus-visible:after:rounded-3xl">
                        {post.title}
                    </button>
                </h3>
                <p className="mt-1.5 text-sm text-slate-400 line-clamp-2">{post.content}</p>

                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">
                    <div className="flex items-center gap-2 min-w-0 mr-auto">
                        <img src={post.author?.user_profile || userAvatarImg} alt="" className="w-7 h-7 rounded-full object-cover border border-white/10 bg-slate-800 shrink-0" />
                        <span className="text-xs font-bold text-white truncate max-w-[9rem]">{authorName(post.author)}</span>
                        {post.author && typeof post.author.xp === 'number' && <TierChip xp={post.author.xp} />}
                    </div>

                    <div className="flex items-center gap-2">
                        {likeButton('sm:hidden px-3 py-1.5')}
                        <span className="flex items-center gap-2 px-3 py-1.5 rounded-2xl text-slate-400 text-sm font-bold">
                            {commenters.length > 0 && (
                                <span className="flex -space-x-2" aria-hidden>
                                    {commenters.map((u) => <img key={u._id} src={u.user_profile || userAvatarImg} alt="" className="w-5 h-5 rounded-full border-2 border-slate-900 object-cover bg-slate-800" />)}
                                </span>
                            )}
                            <MessageCircle className="w-4 h-4" />
                            <span className="tabular-nums">{post.comments.length}</span>
                            <span className="sr-only">replies</span>
                        </span>
                        <button
                            type="button"
                            onClick={() => onShare(post)}
                            aria-label={`Share "${post.title}"`}
                            className="relative z-10 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
                        >
                            <Share2 className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </div>
        </motion.article>
    );
}
