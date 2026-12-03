import React from 'react';
import { MapPin, Star, Quote } from 'lucide-react';
import SplitText from '../../components/common/SplitText';
import { assetUrl } from '../../config';
import userAvatarImg from '../../assets/images/common/user-avatar.jpg';

// Each row repeats its reviews until it is wide enough to loop without a gap, then doubles for the seamless wrap
const MIN_CARDS = 6;
const fill = (list) => {
    if (!list.length) return [];
    const out = [];
    while (out.length < MIN_CARDS) out.push(...list);
    return out;
};

const ReviewCard = ({ review, onVenue, hidden }) => (
    <figure
        aria-hidden={hidden || undefined}
        className={`relative shrink-0 rounded-[2rem] border border-white/[0.07] bg-slate-900/50 backdrop-blur-md p-6 hover:border-neon-blue/40 hover:bg-slate-900/70 transition-colors select-none ${String(review.comment || '').length > 40 ? 'w-[340px] sm:w-[420px]' : 'w-[280px] sm:w-[320px]'}`}
    >
        <Quote className="absolute top-5 right-6 w-10 h-10 text-white/[0.06]" />
        <div className="flex items-center gap-1 mb-3" aria-label={`${review.rating} out of 5 stars`}>
            {[0, 1, 2, 3, 4].map((i) => (
                <Star key={i} className={`w-3.5 h-3.5 ${i < review.rating ? 'text-neon-yellow fill-current' : 'text-slate-700'}`} />
            ))}
        </div>
        <blockquote className="text-lg font-bold text-white leading-snug line-clamp-3 mb-5">“{review.comment}”</blockquote>
        <figcaption className="flex items-center gap-3">
            <img
                src={assetUrl(review.userId?.user_profile, userAvatarImg)}
                alt=""
                loading="lazy"
                onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = userAvatarImg; }}
                className="w-9 h-9 rounded-full object-cover border border-white/10 bg-slate-800"
            />
            <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-white truncate">{review.user}</p>
                {review.venueId?._id ? (
                    <button
                        type="button"
                        tabIndex={hidden ? -1 : 0}
                        onClick={() => onVenue(review.venueId._id)}
                        className="flex items-center gap-1 text-[11px] font-bold text-slate-400 hover:text-neon-blue transition-colors truncate max-w-full"
                    >
                        <MapPin className="w-3 h-3 text-neon-pink shrink-0" /><span className="truncate">{review.venueId.name}</span>
                    </button>
                ) : (
                    <p className="text-[11px] text-slate-500">Verified player</p>
                )}
            </div>
        </figcaption>
    </figure>
);

const Row = ({ reviews, reverse, onVenue }) => {
    const items = fill(reviews);
    return (
        <div className="group overflow-hidden motion-reduce:overflow-x-auto scrollbar-hide">
            <div className={`flex gap-5 pr-5 w-max group-hover:[animation-play-state:paused] motion-reduce:animate-none ${reverse ? 'animate-marquee-reverse' : 'animate-marquee'}`}>
                {items.map((r, i) => <ReviewCard key={`a-${r._id}-${i}`} review={r} onVenue={onVenue} />)}
                {items.map((r, i) => <ReviewCard key={`b-${r._id}-${i}`} review={r} onVenue={onVenue} hidden />)}
            </div>
        </div>
    );
};

/** Player reviews as two strips scrolling in opposite directions. Hover pauses; reduced motion makes them swipeable. */
export default function AthletePulse({ reviews, onVenue }) {
    if (!reviews.length) return null;
    const half = Math.ceil(reviews.length / 2);
    const top = reviews.length >= 4 ? reviews.slice(0, half) : reviews;
    const bottom = reviews.length >= 4 ? reviews.slice(half) : [...reviews].reverse();

    return (
        <section className="mb-24 -mx-6" aria-labelledby="pulse-title">
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4 px-6">
                <div>
                    <span className="text-neon-blue font-bold tracking-[0.2em] uppercase text-xs mb-4 block">Voice of the pulse</span>
                    <h2 id="pulse-title" className="flex flex-wrap gap-3 text-4xl md:text-6xl font-black text-white italic">
                        <SplitText>ATHLETE</SplitText>
                        <span className="text-neon-blue inline-flex"><SplitText>PULSE.</SplitText></span>
                    </h2>
                </div>
                <p className="text-slate-500 text-sm max-w-sm md:text-right font-medium">Reviews from players who booked and played.</p>
            </div>

            <div className="relative space-y-5">
                <Row reviews={top} onVenue={onVenue} />
                <Row reviews={bottom} onVenue={onVenue} reverse />
                <div className="absolute inset-y-0 left-0 w-16 sm:w-28 bg-gradient-to-r from-slate-950 to-transparent pointer-events-none" />
                <div className="absolute inset-y-0 right-0 w-16 sm:w-28 bg-gradient-to-l from-slate-950 to-transparent pointer-events-none" />
            </div>
        </section>
    );
}
