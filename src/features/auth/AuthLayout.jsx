// One persistent layout for /login and /register.
// Switching between them is a single animated transition instead of a page reload:
// the frame, switcher and 3D scene stay put, the switcher pill slides across, the scene
// spins up and changes colour, the side headline crossfades, and the form slides over
// while the card smoothly grows or shrinks to the new height.
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

import AuthShell from './AuthShell';
import AuthCard from './AuthCard';
import Login, { LoginAside } from './Login';
import Register, { RegisterAside, AVATARS } from './Register';
import { NEON } from './AuthField';
import { FrameContext } from './authFrame';

const EASE = [0.22, 1, 0.36, 1];

// Card content slides in the direction of travel: towards Sign up moves left, back to Log in moves right
const slide = {
    enter: (dir) => ({ opacity: 0, x: dir * 48 }),
    center: { opacity: 1, x: 0, transition: { duration: 0.45, ease: EASE } },
    exit: (dir) => ({ opacity: 0, x: dir * -48, transition: { duration: 0.22, ease: 'easeIn' } }),
};
const fade = {
    enter: { opacity: 0 },
    center: { opacity: 1, transition: { duration: 0.2 } },
    exit: { opacity: 0, transition: { duration: 0.12 } },
};

// Animates its height to fit the content, so the card grows/shrinks smoothly between the two forms
function AutoHeight({ children, instant }) {
    const inner = useRef(null);
    const [height, setHeight] = useState('auto');
    const [moving, setMoving] = useState(false); // clip only while resizing, so focus glows aren't cut off
    useLayoutEffect(() => {
        const el = inner.current;
        if (!el || !window.ResizeObserver) return undefined;
        const ro = new ResizeObserver(([entry]) => setHeight(entry.borderBoxSize?.[0]?.blockSize ?? el.offsetHeight));
        ro.observe(el);
        return () => ro.disconnect();
    }, []);
    return (
        <motion.div
            initial={false}
            animate={{ height }}
            transition={instant ? { duration: 0 } : { duration: 0.45, ease: EASE }}
            onAnimationStart={() => setMoving(true)}
            onAnimationComplete={() => setMoving(false)}
            className={moving ? 'overflow-hidden' : ''}
        >
            <div ref={inner}>{children}</div>
        </motion.div>
    );
}

export default function AuthLayout() {
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const reduceMotion = useReducedMotion();
    const mode = pathname.startsWith('/register') ? 'register' : 'login';

    const [frame, setFrame] = useState({ accent: NEON.blue, celebrate: false, avatar: AVATARS[0], name: '' });
    const report = useCallback((partial) => setFrame((f) => ({ ...f, ...partial })), []);

    // Direction of the last switch and a short spin of the ball when it happens
    const prevMode = useRef(mode);
    const [dir, setDir] = useState(1);
    const [swoosh, setSwoosh] = useState(false);
    const [sweep, setSweep] = useState(0);
    useEffect(() => {
        if (prevMode.current === mode) return undefined;
        prevMode.current = mode;
        setDir(mode === 'register' ? 1 : -1);
        setSweep((n) => n + 1);
        setSwoosh(true);
        if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
        const t = setTimeout(() => setSwoosh(false), 650);
        return () => clearTimeout(t);
    }, [mode, reduceMotion]);

    // Fetch and decode the sign-up avatars while the browser is idle, so the first switch to
    // Sign up doesn't stall on ten image downloads
    useEffect(() => {
        const warm = () => AVATARS.forEach(({ url }) => {
            const img = new Image();
            img.decoding = 'async';
            img.src = url;
            img.decode?.().catch(() => {});
        });
        if (window.requestIdleCallback) {
            const id = window.requestIdleCallback(warm, { timeout: 3000 });
            return () => window.cancelIdleCallback(id);
        }
        const t = setTimeout(warm, 1500);
        return () => clearTimeout(t);
    }, []);

    const onLogin = (user) => navigate(user?.role?.toLowerCase() === 'admin' ? '/admin' : '/home');
    const onRegister = () => navigate('/home');
    const toLogin = () => navigate('/login');
    const toRegister = () => navigate('/register');

    const variants = reduceMotion ? fade : slide;
    const aside = mode === 'login' ? <LoginAside /> : <RegisterAside avatar={frame.avatar} name={frame.name} />;

    return (
        <FrameContext.Provider value={report}>
            <AuthShell mode={mode} accent={frame.accent} celebrate={frame.celebrate || swoosh} aside={aside}>
                <AuthCard mode={mode} onSwitch={mode === 'login' ? toRegister : toLogin} accent={frame.accent} sweep={sweep}>
                    <AutoHeight instant={reduceMotion}>
                        <AnimatePresence mode="wait" custom={dir} initial={false}>
                            <motion.div key={mode} custom={dir} variants={variants} initial="enter" animate="center" exit="exit">
                                {mode === 'login'
                                    ? <Login onLogin={onLogin} />
                                    : <Register onRegister={onRegister} />}
                            </motion.div>
                        </AnimatePresence>
                    </AutoHeight>
                </AuthCard>
            </AuthShell>
        </FrameContext.Provider>
    );
}
