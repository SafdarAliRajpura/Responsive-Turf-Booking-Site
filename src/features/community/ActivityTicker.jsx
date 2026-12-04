import React, { useMemo } from 'react';
import { MessageSquare, MessageCircle, Calendar } from 'lucide-react';
import { timeAgo } from './DiscussionCard';
import userAvatarImg from '../../assets/images/common/user-avatar.jpg';

const MAX_ITEMS = 14;
const MIN_CARDS = 8; // repeat short lists so the strip always loops without a gap

const KIND = {
    post: { icon: MessageSquare, tone: 'text-neon-blue' },
    reply: { icon: MessageCircle, tone: 'text-neon-pink' },
    event: { icon: Calendar, tone: 'text-neon-green' }
};

const firstName = (u, fallback) => u?.first_name || (u?.name ? String(u.name).split(' ')[0] : fallback);

/** Builds the activity list from what the page already loaded: new posts, replies and meetups. */
function useActivity(discussions, events) {
    return useMemo(() => {
        const list = [];
        for (const d of discussions) {
            list.push({ id: `p-${d._id}`, kind: 'post', at: d.createdAt, who: firstName(d.author, 'Someone'), avatar: d.author?.user_profile, verb: 'started', title: d.title, extra: d.category, post: d });
            for (const c of d.comments || []) {
                list.push({ id: `c-${c._id || `${d._id}-${c.createdAt}`}`, kind: 'reply', at: c.createdAt, who: firstName(c.user, 'Someone'), avatar: c.user?.user_profile, verb: 'replied to', title: d.title, post: d });
            }
        }
        for (const e of events) {
            list.push({ id: `e-${e._id}`, kind: 'event', at: e.createdAt || e.date, who: firstName(e.organizer, 'An organiser'), verb: 'is hosting', title: e.title, extra: e.location });
        }
        return list
            .filter((i) => i.at && Number.isFinite(new Date(i.at).getTime()))
            .sort((a, b) => new Date(b.at) - new Date(a.at))
            .slice(0, MAX_ITEMS);
    }, [discussions, events]);
}

const Item = ({ item, hidden, onOpenPost, onOpenEvents }) => {
    const { icon: Icon, tone } = KIND[item.kind];
    return (
        <li aria-hidden={hidden || undefined} className="shrink-0">
            <button
                type="button"
                tabIndex={hidden ? -1 : 0}
                onClick={() => (item.post ? onOpenPost(item.post) : onOpenEvents())}
                className="group/item flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-xl text-xs text-slate-400 whitespace-nowrap hover:bg-white/[0.06] focus-visible:bg-white/[0.06] focus:outline-none transition-colors"
            >
                {item.kind !== 'event' ? (
                    <img src={item.avatar || userAvatarImg} alt="" className="w-6 h-6 rounded-full object-cover bg-slate-800 border border-white/10" />
                ) : (
                    <span className={`w-6 h-6 rounded-full bg-white/5 border border-white/10 flex items-center justify-center ${tone}`}><Icon className="w-3.5 h-3.5" /></span>
                )}
                <Icon className={`w-3.5 h-3.5 ${tone}`} aria-hidden />
                <span>
                    <b className="text-white font-bold">{item.who}</b> {item.verb}{' '}
                    <span className="text-slate-200 font-semibold group-hover/item:text-neon-blue transition-colors">“{item.title.length > 42 ? `${item.title.slice(0, 40)}…` : item.title}”</span>
                    {item.extra && <span className="text-slate-500"> · {item.extra}</span>}
                </span>
                <span className="text-slate-600">{timeAgo(item.at)}</span>
            </button>
        </li>
    );
};

/**
 * A strip of the latest community activity that scrolls by on its own.
 * Hover or keyboard focus pauses it; with reduced motion it stands still and scrolls sideways by hand.
 */
export default function ActivityTicker({ discussions, events, onOpenPost, onOpenEvents }) {
    const items = useActivity(discussions, events);
    if (!items.length) return null;

    const loop = [];
    while (loop.length < MIN_CARDS) loop.push(...items);
    const duration = `${Math.max(30, loop.length * 5)}s`;

    return (
        <section aria-label="Latest community activity" className="mb-10 flex items-stretch rounded-2xl border border-white/10 bg-slate-900/60 backdrop-blur-md overflow-hidden">
            <div className="shrink-0 flex items-center gap-2 px-3 sm:px-4 border-r border-white/10 bg-slate-950/60">
                <span className="relative flex h-2.5 w-2.5" aria-hidden>
                    <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-neon-green opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-neon-green" />
                </span>
                <span className="text-[10px] font-black uppercase tracking-widest text-neon-green">Live</span>
            </div>
            <div className="group relative flex-1 min-w-0 overflow-hidden motion-reduce:overflow-x-auto scrollbar-hide">
                <ul
                    className="flex w-max gap-1 py-2 px-1 animate-marquee group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused] motion-reduce:animate-none"
                    style={{ animationDuration: duration }}
                >
                    {loop.map((item, i) => <Item key={`a-${item.id}-${i}`} item={item} onOpenPost={onOpenPost} onOpenEvents={onOpenEvents} hidden={i >= items.length} />)}
                    {loop.map((item, i) => <Item key={`b-${item.id}-${i}`} item={item} onOpenPost={onOpenPost} onOpenEvents={onOpenEvents} hidden />)}
                </ul>
                <div className="absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-slate-900 to-transparent pointer-events-none" />
                <div className="absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-slate-900 to-transparent pointer-events-none" />
            </div>
        </section>
    );
}
