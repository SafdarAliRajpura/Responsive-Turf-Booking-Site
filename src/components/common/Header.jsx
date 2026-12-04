import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    Zap, LogOut, LayoutDashboard, User as UserIcon,
    Search, MapPin, Trophy, Target, ChevronDown, BookOpen, Activity, Ticket, Flame
} from 'lucide-react';
import userAvatarImg from '../../assets/images/common/user-avatar.jpg';
import NotificationDropdown from './NotificationDropdown';
import ThemeToggle from './ThemeToggle';
import apiClient from '../../utils/apiClient';

const NAV_LINKS = [
    { path: '/home', label: 'Home' },
    { path: '/venues', label: 'Venues' },
    { path: '/tournaments', label: 'Tournaments' },
    { path: '/community', label: 'Community' },
    { path: '/bookings', label: 'My Bookings' },
];

const PRO_ITEMS = [
    { path: '/tactics', label: 'Playbook', desc: 'Tactics board & lineups', tag: 'PRO', icon: BookOpen, active: 'bg-neon-green/15 text-white', box: 'bg-neon-green/10 border-neon-green/30 text-neon-green', chip: 'bg-neon-green/10 text-neon-green' },
    { path: '/scorecards', label: 'ScoreHub', desc: 'Match ledger & story cards', tag: 'LIVE', icon: Activity, active: 'bg-neon-blue/15 text-white', box: 'bg-neon-blue/10 border-neon-blue/30 text-neon-blue', chip: 'bg-neon-blue/10 text-neon-blue' },
    { path: '/draft', label: 'Draft Room', desc: 'Coin toss & live squad draft', tag: 'NEW', icon: Flame, active: 'bg-neon-yellow/15 text-white', box: 'bg-neon-yellow/10 border-neon-yellow/30 text-neon-yellow', chip: 'bg-neon-yellow/10 text-neon-yellow' },
];

const MOBILE_LINKS = [
    { path: '/home', label: 'Home', icon: Zap, iconClass: 'text-neon-green' },
    { path: '/venues', label: 'Venues', icon: MapPin, iconClass: 'text-neon-pink' },
    { path: '/tournaments', label: 'Tournaments', icon: Trophy, iconClass: 'text-neon-yellow' },
    { path: '/community', label: 'Community', icon: Target, iconClass: 'text-neon-blue' },
    { path: '/bookings', label: 'Bookings', icon: Ticket, iconClass: 'text-emerald-400' },
    { path: '/tactics', label: 'Playbook PRO', icon: BookOpen, iconClass: 'text-neon-green' },
    { path: '/draft', label: 'Draft Room', icon: Flame, iconClass: 'text-neon-yellow', activeClass: 'bg-neon-yellow/15 text-neon-yellow border-neon-yellow/30' },
    { path: '/scorecards', label: 'ScoreHub Match Ledger', icon: Activity, iconClass: 'text-neon-blue', activeClass: 'bg-neon-blue/15 text-neon-blue border-neon-blue/30', wide: true, tag: 'LIVE' },
];

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

/**
 * A dropdown that opens on mouse hover, and toggles on tap, click without a mouse, or the keyboard.
 * It closes on Escape, on a click outside and when focus leaves it.
 */
function useMenu() {
    const [open, setOpen] = React.useState(false);
    const ref = React.useRef(null);
    const timer = React.useRef(0);
    const pointer = React.useRef(null);

    React.useEffect(() => {
        if (!open) return undefined;
        const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
        const onKey = (e) => {
            if (e.key !== 'Escape') return;
            setOpen(false);
            ref.current?.querySelector('[aria-expanded]')?.focus();
        };
        document.addEventListener('pointerdown', onDown);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('pointerdown', onDown);
            document.removeEventListener('keydown', onKey);
        };
    }, [open]);
    React.useEffect(() => () => clearTimeout(timer.current), []);

    const wrapper = {
        ref,
        onPointerEnter: (e) => { if (e.pointerType !== 'mouse') return; clearTimeout(timer.current); setOpen(true); },
        onPointerLeave: (e) => {
            if (e.pointerType !== 'mouse') return;
            clearTimeout(timer.current);
            timer.current = setTimeout(() => setOpen(false), 140);
        },
        onBlur: (e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false); },
    };
    const trigger = {
        'aria-expanded': open,
        onPointerDown: (e) => { pointer.current = e.pointerType; },
        // A mouse already opened it on hover, so a click keeps it open; touch and keyboard toggle it
        onClick: () => {
            const byMouse = pointer.current === 'mouse';
            pointer.current = null;
            setOpen((o) => (byMouse ? true : !o));
        },
    };
    return { open, setOpen, wrapper, trigger };
}

const panelClass = (open) =>
    `origin-top-right transition-[opacity,transform,visibility] duration-200 ${open ? 'opacity-100 scale-100 translate-y-0 visible' : 'opacity-0 scale-95 -translate-y-1 invisible pointer-events-none'}`;

// Items slide in one after another when a panel opens
const itemStyle = (open, i) => ({ transitionDelay: open ? `${50 + i * 40}ms` : '0ms' });
const itemClass = (open) => `transition-[opacity,transform] duration-300 ${open ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-2'}`;

// Where the active-page underline was last drawn, so the next page's header can slide it from there
let lastNavBar = null;

const Header = () => {
    const navigate = useNavigate();
    const location = useLocation();

    // Search State
    const [searchQuery, setSearchQuery] = React.useState('');
    const [searchResults, setSearchResults] = React.useState([]);
    const [isSearching, setIsSearching] = React.useState(false);
    const [showSearch, setShowSearch] = React.useState(false);
    const searchRef = React.useRef(null);

    // Debounced Search Logic
    React.useEffect(() => {
        const delayDebounceFn = setTimeout(async () => {
            if (searchQuery.length > 2) {
                setIsSearching(true);
                try {
                    const res = await apiClient.get(`/search?query=${encodeURIComponent(searchQuery)}`);
                    if (res.data?.success) setSearchResults(res.data.data);
                } catch (err) {
                    console.error('Search failed', err);
                } finally {
                    setIsSearching(false);
                }
            } else {
                setSearchResults([]);
            }
        }, 500);

        return () => clearTimeout(delayDebounceFn);
    }, [searchQuery]);

    // Close search on click outside
    React.useEffect(() => {
        const handleClickOutside = (event) => {
            if (searchRef.current && !searchRef.current.contains(event.target)) {
                setShowSearch(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Get user data from local storage
    const userString = localStorage.getItem('user');
    const user = userString ? JSON.parse(userString) : null;
    const userProfilePic = user?.user_profile || userAvatarImg;
    const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

    const pro = useMenu();
    const account = useMenu();
    const { setOpen: setProOpen } = pro;
    const { setOpen: setAccountOpen } = account;

    // Close every menu on route change
    React.useEffect(() => {
        setMobileMenuOpen(false);
        setProOpen(false);
        setAccountOpen(false);
    }, [location.pathname, setProOpen, setAccountOpen]);

    const isActive = (path) => location.pathname === path;
    const proActive = PRO_ITEMS.some((item) => isActive(item.path));

    // Once the page scrolls: a more solid header, a shadow and a scroll-progress line. Only paint and
    // transform change (never the header's height), so scrolling never re-lays out the page.
    const [scrolled, setScrolled] = React.useState(() => typeof window !== 'undefined' && window.scrollY > 24);
    const progressRef = React.useRef(null);
    React.useEffect(() => {
        let frame = 0;
        const update = () => {
            frame = 0;
            const y = window.scrollY;
            setScrolled((s) => (s ? y > 4 : y > 24));
            const max = document.documentElement.scrollHeight - window.innerHeight;
            if (progressRef.current) progressRef.current.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
        };
        const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
        update();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
        };
    }, []);

    // Active-page underline. The header remounts with every page, so the bar starts where it was on the
    // previous page (kept in lastNavBar) and slides to the new link.
    const navRef = React.useRef(null);
    const barRef = React.useRef(null);
    React.useLayoutEffect(() => {
        const nav = navRef.current;
        const bar = barRef.current;
        if (!nav || !bar) return undefined;
        const place = (animate) => {
            const active = nav.querySelector('[data-nav-active="true"]');
            const label = active?.querySelector('[data-nav-label]') || active;
            const n = nav.getBoundingClientRect();
            const a = label?.getBoundingClientRect();
            if (!a || !a.width) { bar.style.opacity = '0'; return; }
            const to = { left: a.left - n.left, width: a.width };
            const from = lastNavBar;
            const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
            bar.style.transition = 'none';
            if (animate && from && !still && (from.left !== to.left || from.width !== to.width)) {
                bar.style.transform = `translateX(${from.left}px)`;
                bar.style.width = `${from.width}px`;
                bar.getBoundingClientRect(); // commit the start position before animating
                bar.style.transition = `transform 420ms ${EASE}, width 420ms ${EASE}`;
            }
            bar.style.transform = `translateX(${to.left}px)`;
            bar.style.width = `${to.width}px`;
            bar.style.opacity = '1';
            lastNavBar = to;
        };
        place(true);
        const onResize = () => place(false);
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, [location.pathname]);

    // Hover highlight: a soft pill that glides to whichever link the pointer or keyboard focus is on
    const pillRef = React.useRef(null);
    const movePill = (el) => {
        const nav = navRef.current;
        const pill = pillRef.current;
        if (!nav || !pill || !el) return;
        const n = nav.getBoundingClientRect();
        const r = el.getBoundingClientRect();
        const hidden = pill.style.opacity !== '1';
        if (hidden) pill.style.transition = 'none'; // appear in place, then glide from there
        pill.style.transform = `translateX(${r.left - n.left}px)`;
        pill.style.width = `${r.width}px`;
        if (hidden) { pill.getBoundingClientRect(); pill.style.transition = ''; }
        pill.style.opacity = '1';
    };
    const hidePill = () => { if (pillRef.current) pillRef.current.style.opacity = '0'; };

    const logout = () => {
        localStorage.clear();
        window.location.href = '/login';
    };

    const accountItems = user
        ? [
            { key: 'bookings', label: 'My Bookings', icon: Ticket, iconClass: 'text-neon-green', className: 'text-slate-400 hover:text-white hover:bg-white/5', onClick: () => navigate('/bookings') },
            { key: 'profile', label: 'Profile', icon: UserIcon, iconClass: '', className: 'text-slate-400 hover:text-white hover:bg-white/5', onClick: () => navigate('/profile') },
            ...(user.role === 'partner' || user.role === 'admin'
                ? [{ key: 'dash', label: 'Dashboard', icon: LayoutDashboard, iconClass: '', className: 'text-neon-blue hover:text-white hover:bg-neon-blue/10', onClick: () => navigate(user.role === 'admin' ? '/admin' : '/partner/dashboard') }]
                : []),
            { key: 'logout', label: 'Logout', icon: LogOut, iconClass: '', className: 'text-red-400 hover:text-white hover:bg-red-500/10', onClick: logout },
        ]
        : [{ key: 'login', label: 'Login', icon: LogOut, iconClass: '', className: 'text-neon-green hover:text-white hover:bg-neon-green/10', onClick: () => navigate('/login') }];

    return (
        <nav
            className={`site-header sticky top-0 z-50 backdrop-blur-xl border-b border-white/10 px-6 py-4 transition-[background-color,box-shadow] duration-300 ${
                scrolled ? 'bg-slate-950/90 shadow-[0_12px_30px_-12px_rgba(0,0,0,0.9)]' : 'bg-slate-950/70'
            }`}
        >
            {/* Scroll progress */}
            <span
                ref={progressRef}
                aria-hidden
                className={`pointer-events-none absolute left-0 right-0 -bottom-px h-0.5 origin-left bg-gradient-to-r from-neon-green via-neon-blue to-neon-pink transition-opacity duration-300 ${scrolled ? 'opacity-100' : 'opacity-0'}`}
                style={{ transform: 'scaleX(0)' }}
            />

            <div className="max-w-7xl mx-auto flex items-center justify-between">
                <button type="button" aria-label="TurfX home" className="group/logo flex items-center gap-2" onClick={() => navigate('/home')}>
                    <span className={`bg-gradient-to-tr from-neon-green to-emerald-500 rounded-xl flex items-center justify-center shadow-lg shadow-neon-green/20 transition-all duration-300 group-hover/logo:rotate-[-8deg] group-hover/logo:scale-110 group-hover/logo:shadow-neon-green/50 group-active/logo:scale-95 w-10 h-10 ${scrolled ? 'scale-90' : ''}`}>
                        <Zap className="w-6 h-6 text-black fill-current transition-transform duration-300 group-hover/logo:scale-110" />
                    </span>
                    <span className="text-xl font-black tracking-tighter text-white">
                        TURF<span className="text-neon-green inline-block transition-transform duration-300 group-hover/logo:-translate-y-0.5 group-hover/logo:rotate-12">X</span>
                    </span>
                </button>

                <div className="hidden lg:flex flex-1 max-w-md mx-8 relative" ref={searchRef}>
                    <div className="relative w-full group">
                        <div className="absolute -inset-0.5 bg-gradient-to-r from-neon-green to-neon-blue rounded-xl opacity-20 group-hover:opacity-100 group-focus-within:opacity-100 transition duration-500 blur" />
                        <div className="relative flex items-center bg-slate-900 border border-white/10 rounded-xl px-4 py-2 hover:border-white/20 transition-all">
                            <Search className="w-5 h-5 text-slate-500 group-focus-within:text-neon-green group-focus-within:scale-110 transition-[color,transform]" />
                            <input
                                type="text"
                                placeholder="Search venues, tournaments, players..."
                                aria-label="Search venues, tournaments and players"
                                value={searchQuery}
                                onFocus={() => setShowSearch(true)}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onKeyDown={(e) => { if (e.key === 'Escape') { setShowSearch(false); e.currentTarget.blur(); } }}
                                className="bg-transparent border-none text-white text-xs font-bold placeholder-slate-600 focus:outline-none focus:ring-0 w-full px-4"
                            />
                            {isSearching && (
                                <div className="w-4 h-4 border-2 border-neon-green border-t-transparent rounded-full animate-spin" />
                            )}
                        </div>
                    </div>

                    {/* Search Results Dropdown */}
                    {showSearch && (searchQuery.length > 2) && (
                        <div className="animate-drop-in absolute top-full left-0 w-[min(420px,calc(100vw-2rem))] min-w-full mt-3 bg-slate-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden backdrop-blur-2xl z-[100] max-h-[70vh] overflow-y-auto custom-scrollbar">
                            {searchResults.length > 0 ? (
                                <div className="p-2 space-y-1">
                                    {searchResults.map((item, idx) => (
                                        <button
                                            key={idx}
                                            type="button"
                                            onClick={() => {
                                                setShowSearch(false);
                                                if (item.type === 'Venue') navigate(`/book/${item._id}`);
                                                else if (item.type === 'Tournament') navigate('/tournaments');
                                                else navigate('/profile');
                                            }}
                                            className="animate-drop-in w-full flex items-center gap-4 p-3 hover:bg-white/5 rounded-xl transition-all group/item text-left"
                                            style={{ animationDelay: `${Math.min(idx, 6) * 30}ms`, animationFillMode: 'backwards' }}
                                        >
                                            <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center flex-shrink-0 border border-white/5 group-hover/item:border-neon-green/30 group-hover/item:scale-105 transition-[border-color,transform]">
                                                {item.type === 'Venue' && <MapPin className="w-5 h-5 text-neon-pink" />}
                                                {item.type === 'Tournament' && <Trophy className="w-5 h-5 text-neon-yellow" />}
                                                {item.type === 'Player' && <Target className="w-5 h-5 text-neon-blue" />}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center justify-between">
                                                    <h4 className="text-sm font-bold text-white truncate">{item.name || `${item.first_name} ${item.last_name}`}</h4>
                                                    <span className="text-[8px] font-black uppercase tracking-widest text-slate-500">{item.type}</span>
                                                </div>
                                                <p className="text-[10px] text-slate-400 truncate">{item.location || (item.skillLevel ? `${item.skillLevel} Player` : 'Community Member')}</p>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            ) : !isSearching && (
                                <div className="p-12 text-center">
                                    <Search className="w-12 h-12 text-slate-800 mx-auto mb-4 opacity-20" />
                                    <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">No matches found in the pulse</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div
                    ref={navRef}
                    className="relative hidden md:flex items-center gap-1 text-sm font-medium text-slate-400"
                    onMouseOver={(e) => movePill(e.target.closest('[data-nav-item]'))}
                    onMouseLeave={hidePill}
                    onFocus={(e) => movePill(e.target.closest('[data-nav-item]'))}
                    onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) hidePill(); }}
                >
                    <span
                        ref={pillRef}
                        aria-hidden
                        className="pointer-events-none absolute left-0 top-0 bottom-0 my-auto h-8 w-0 rounded-full bg-white/[0.07] border border-white/10 opacity-0"
                        style={{ transition: `transform 320ms ${EASE}, width 320ms ${EASE}, opacity 200ms ease` }}
                    />
                    <span ref={barRef} aria-hidden className="pointer-events-none absolute -bottom-0.5 left-0 h-0.5 w-0 rounded-full bg-neon-green shadow-[0_0_10px_rgba(57,255,20,0.7)] opacity-0" />

                    {NAV_LINKS.map(({ path, label }) => {
                        const on = isActive(path);
                        return (
                            <button
                                key={path}
                                type="button"
                                data-nav-item
                                data-nav-active={on}
                                aria-current={on ? 'page' : undefined}
                                onClick={() => navigate(path)}
                                className={`relative px-3 py-1.5 rounded-full transition-[color,transform] duration-200 active:scale-95 ${on ? 'text-white' : 'hover:text-white'}`}
                                style={on ? { textShadow: '0 0 10px rgba(57, 255, 20, 0.5)' } : undefined}
                            >
                                <span data-nav-label className={on ? 'text-neon-green' : ''}>{label}</span>
                            </button>
                        );
                    })}

                    {/* Arena Pro: Playbook, ScoreHub and Draft Room */}
                    <div className="relative" {...pro.wrapper}>
                        <button
                            type="button"
                            data-nav-item
                            data-nav-active={proActive}
                            aria-haspopup="true"
                            aria-controls="arena-pro-menu"
                            {...pro.trigger}
                            className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-[color,transform] duration-200 active:scale-95 ${proActive || pro.open ? 'text-white' : 'hover:text-white'}`}
                            style={proActive ? { textShadow: '0 0 10px rgba(57, 255, 20, 0.5)' } : undefined}
                        >
                            <span data-nav-label className={proActive ? 'text-neon-green font-bold' : ''}>Arena Pro</span>
                            <ChevronDown size={13} className={`text-slate-400 transition-transform duration-300 ${pro.open ? 'rotate-180 text-neon-green' : ''}`} />
                        </button>

                        <div
                            id="arena-pro-menu"
                            className={`absolute right-0 top-full mt-3 w-64 bg-slate-900/95 border border-white/10 rounded-2xl shadow-2xl backdrop-blur-2xl p-2 z-50 ${panelClass(pro.open)}`}
                        >
                            {PRO_ITEMS.map((item, i) => {
                                const on = isActive(item.path);
                                const Icon = item.icon;
                                return (
                                    <button
                                        key={item.path}
                                        type="button"
                                        tabIndex={pro.open ? 0 : -1}
                                        onClick={() => navigate(item.path)}
                                        className={`group/item w-full p-2.5 rounded-xl transition-colors text-left ${i ? 'mt-1' : ''} ${on ? item.active : 'hover:bg-white/5 text-slate-300 hover:text-white'}`}
                                    >
                                        <span className={`flex items-center gap-3 ${itemClass(pro.open)}`} style={itemStyle(pro.open, i)}>
                                            <span className={`w-8 h-8 rounded-lg border flex items-center justify-center flex-shrink-0 transition-transform duration-300 group-hover/item:scale-110 group-hover/item:-rotate-6 ${item.box}`}>
                                                <Icon size={15} />
                                            </span>
                                            <span className="flex-1 min-w-0">
                                                <span className="flex items-center justify-between">
                                                    <span className="text-xs font-black uppercase tracking-tight">{item.label}</span>
                                                    <span className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase ${item.chip}`}>{item.tag}</span>
                                                </span>
                                                <span className="block text-[10px] text-slate-400 truncate">{item.desc}</span>
                                            </span>
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-4">
                    <ThemeToggle />
                    <NotificationDropdown color="neon-green" />

                    <div className="relative" {...account.wrapper}>
                        <button
                            type="button"
                            aria-label="Account menu"
                            aria-haspopup="true"
                            aria-controls="account-menu"
                            {...account.trigger}
                            className={`block w-10 h-10 rounded-full bg-gradient-to-r from-neon-blue to-purple-600 p-[2px] transition-[transform,box-shadow] duration-300 hover:scale-105 active:scale-95 ${account.open ? 'scale-105 shadow-[0_0_18px_rgba(0,243,255,0.45)]' : ''}`}
                        >
                            <span className="block w-full h-full rounded-full bg-slate-900 overflow-hidden">
                                <img src={userProfilePic} alt="" className="w-full h-full object-cover bg-white" />
                            </span>
                        </button>

                        <div
                            id="account-menu"
                            className={`absolute right-0 top-12 w-48 bg-slate-900 border border-white/10 rounded-2xl shadow-2xl z-50 overflow-hidden ${panelClass(account.open)}`}
                        >
                            <div className="p-4 border-b border-white/5 bg-white/5">
                                <p className="text-sm font-bold text-white truncate">{user ? `${user.first_name} ${user.last_name}` : 'Guest User'}</p>
                                <p className="text-[10px] text-neon-green uppercase font-black tracking-widest mt-1">{user?.role || 'Visitor'}</p>
                            </div>
                            <div className="p-2 space-y-1">
                                {accountItems.map((item, i) => {
                                    const Icon = item.icon;
                                    return (
                                        <button
                                            key={item.key}
                                            type="button"
                                            tabIndex={account.open ? 0 : -1}
                                            onClick={item.onClick}
                                            className={`group/item w-full px-3 py-2 text-sm rounded-xl transition-colors ${item.className}`}
                                        >
                                            <span className={`flex items-center gap-3 ${itemClass(account.open)}`} style={itemStyle(account.open, i)}>
                                                <Icon className={`w-4 h-4 transition-transform duration-300 group-hover/item:scale-110 group-hover/item:-translate-x-0.5 ${item.iconClass}`} />
                                                {item.label}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    {/* Hamburger that morphs into a close icon */}
                    <button
                        type="button"
                        onClick={() => setMobileMenuOpen((prev) => !prev)}
                        aria-expanded={mobileMenuOpen}
                        aria-controls="mobile-menu"
                        aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
                        className={`md:hidden relative w-10 h-10 rounded-xl border transition-colors active:scale-95 ${mobileMenuOpen ? 'bg-neon-green/10 border-neon-green/30' : 'bg-white/5 hover:bg-white/10 border-white/5'}`}
                    >
                        <span className={`absolute left-1/2 top-1/2 -ml-2.5 -mt-px h-0.5 w-5 rounded-full transition-all duration-300 ${mobileMenuOpen ? 'bg-neon-green rotate-45' : 'bg-white -translate-y-1.5'}`} />
                        <span className={`absolute left-1/2 top-1/2 -ml-2.5 -mt-px h-0.5 w-5 rounded-full bg-white transition-all duration-300 ${mobileMenuOpen ? 'opacity-0 scale-x-0' : ''}`} />
                        <span className={`absolute left-1/2 top-1/2 -ml-2.5 -mt-px h-0.5 w-5 rounded-full transition-all duration-300 ${mobileMenuOpen ? 'bg-neon-green -rotate-45' : 'bg-white translate-y-1.5'}`} />
                    </button>
                </div>
            </div>

            {/* Mobile drawer: grows open, then its tiles drop in one by one */}
            <div
                id="mobile-menu"
                inert={!mobileMenuOpen}
                className={`md:hidden grid transition-[grid-template-rows,opacity] duration-300 ease-out ${mobileMenuOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
            >
                <div className="overflow-hidden">
                    <div className="mt-4 pt-4 mb-2 border-t border-white/10 grid grid-cols-2 gap-2">
                        {MOBILE_LINKS.map((item, i) => {
                            const on = isActive(item.path);
                            const Icon = item.icon;
                            return (
                                <button
                                    key={item.path}
                                    type="button"
                                    onClick={() => navigate(item.path)}
                                    aria-current={on ? 'page' : undefined}
                                    style={{ transitionDelay: mobileMenuOpen ? `${60 + i * 35}ms` : '0ms' }}
                                    className={`p-3 rounded-xl text-left font-bold text-xs flex items-center border transition-[opacity,transform,background-color] duration-300 active:scale-95 ${
                                        item.wide ? 'col-span-2 justify-between' : 'gap-2'
                                    } ${on ? (item.activeClass || 'bg-neon-green/15 text-neon-green border-neon-green/30') : 'bg-slate-900/60 text-slate-300 border-transparent hover:bg-slate-800/80'} ${
                                        mobileMenuOpen ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'
                                    }`}
                                >
                                    <span className="flex items-center gap-2"><Icon size={14} className={item.iconClass} /> {item.label}</span>
                                    {item.tag && <span className="px-1.5 py-0.5 rounded bg-neon-blue/20 text-neon-blue text-[8px] font-black uppercase">{item.tag}</span>}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>
        </nav>
    );
};

export default Header;
