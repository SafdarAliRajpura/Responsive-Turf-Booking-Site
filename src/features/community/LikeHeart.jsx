import React, { useEffect, useRef, useState } from 'react';
import { Heart } from 'lucide-react';

/**
 * Plays the like burst only when this viewer's own click turned the like on,
 * not when a refresh brings in likes from elsewhere.
 */
export function useLikeBurst(liked) {
    const [burst, setBurst] = useState(0);
    const pressedAt = useRef(0);
    const prev = useRef(liked);
    useEffect(() => {
        if (liked && !prev.current && Date.now() - pressedAt.current < 3000) setBurst((b) => b + 1);
        prev.current = liked;
    }, [liked]);
    return { burst, press: () => { pressedAt.current = Date.now(); } };
}

/** Heart icon that pops, with a ring and sparks, each time `burst` goes up. */
export function LikeHeart({ liked, burst, className = 'w-4 h-4' }) {
    return (
        <span className="relative inline-flex">
            <Heart key={burst} className={`${className} ${liked ? 'fill-current' : ''} ${burst ? 'animate-heart-pop' : ''}`} />
            {burst > 0 && (
                <span key={`burst-${burst}`} className="like-burst" aria-hidden>
                    {Array.from({ length: 8 }, (_, i) => <i key={i} style={{ '--a': `${i * 45}deg` }} />)}
                </span>
            )}
        </span>
    );
}

/** A number that rolls up into place when it changes (but not on first render). */
export function LikeCount({ count, className = '' }) {
    const prev = useRef(count);
    const [moved, setMoved] = useState(false);
    useEffect(() => {
        if (prev.current !== count) {
            prev.current = count;
            setMoved(true);
        }
    }, [count]);
    return (
        <span className={`inline-flex overflow-hidden ${className}`}>
            <span key={count} className={`tabular-nums ${moved ? 'animate-count-in' : ''}`}>{count}</span>
        </span>
    );
}
