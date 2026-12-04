import React, { Suspense } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    LayoutDashboard, MapPin, Calendar, Settings,
    LogOut, Search, Briefcase, Plus, TrendingUp, Trophy, Maximize, LayoutGrid, Menu, X
} from 'lucide-react';
import NotificationDropdown from '../../../components/common/NotificationDropdown';
import ThemeToggle from '../../../components/common/ThemeToggle';
import apiClient from '../../../utils/apiClient';
import userAvatarImg from '../../../assets/images/common/avatar-1.jpg'; // Placeholder for partner avatar
import carbonFibrePattern from '../../../assets/images/common/carbon-fibre.png';
import PremiumLoader from '../../../components/ui/PremiumLoader';

const SidebarItem = ({ icon: Icon, label, active, onClick }) => (
    <button
        onClick={onClick}
        aria-current={active ? 'page' : undefined}
        className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 group ${active
            ? 'bg-neon-purple/10 text-neon-purple border border-neon-purple/20'
            : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
    >
        <Icon className={`w-5 h-5 ${active ? 'fill-current' : 'group-hover:scale-110 transition-transform'}`} />
        <span className="font-bold tracking-wide text-sm">{label}</span>
        {active && (
            <motion.div
                layoutId="active-pill"
                className="ml-auto w-1.5 h-1.5 rounded-full bg-neon-purple shadow-[0_0_10px_rgba(168,85,247,0.5)]"
            />
        )}
    </button>
);

const Brand = ({ onClick, compact = false }) => (
    <button type="button" className="flex items-center gap-2 min-w-0" onClick={onClick} aria-label="TurfX home">
        <span className="w-8 h-8 shrink-0 bg-gradient-to-tr from-neon-purple to-fuchsia-600 rounded-lg flex items-center justify-center shadow-lg shadow-neon-purple/20">
            <Briefcase className="w-5 h-5 text-pure-white" />
        </span>
        <span className="text-xl font-black tracking-tighter text-white whitespace-nowrap">
            TURF<span className="text-neon-purple">X</span>
            {!compact && <span className="text-[10px] font-medium text-slate-500 ml-1 uppercase tracking-widest border border-slate-700 px-1 rounded">Partner</span>}
        </span>
    </button>
);

export default function PartnerLayout() {
    const navigate = useNavigate();
    const location = useLocation();
    const [searchQuery, setSearchQuery] = React.useState('');
    const [results, setResults] = React.useState({ venues: [], tournaments: [] });
    const [allData, setAllData] = React.useState({ venues: [], tournaments: [] });
    const [showResults, setShowResults] = React.useState(false);
    // Phones and tablets: the sidebar slides in from the left
    const [menuOpen, setMenuOpen] = React.useState(false);
    // Phones: the search box opens over the header
    const [searchOpen, setSearchOpen] = React.useState(false);
    const searchInputRef = React.useRef(null);
    const menuButtonRef = React.useRef(null);

    // Enhanced Security Check - Defined at component level for scope
    const userString = localStorage.getItem('user');
    const user = userString ? JSON.parse(userString) : null;

    React.useEffect(() => {
        if (!user || (user.role.toLowerCase() !== 'partner' && user.role.toLowerCase() !== 'admin')) {
            navigate('/partner/login');
        } else if (user.role.toLowerCase() === 'partner' && !user.isOnboarded) {
            navigate('/partner/onboarding');
        } else {
            // Pre-fetch all searchable data
            const fetchData = async () => {
                try {
                    const [vRes, tRes] = await Promise.all([
                        apiClient.get(`/venues?owner=${user.id || user._id}`),
                        apiClient.get('/tournaments/my-tournaments')
                    ]);
                    setAllData({
                        venues: vRes.data.data || [],
                        tournaments: tRes.data.data || []
                    });
                } catch (e) {
                    console.error("Search data fetch failed", e);
                }
            };
            fetchData();
        }
    }, [navigate, user?.id, user?._id]); // Stable dependencies

    React.useEffect(() => {
        if (!searchQuery.trim()) {
            setResults({ venues: [], tournaments: [] });
            return;
        }

        const query = searchQuery.toLowerCase();
        const filteredVenues = allData.venues.filter(v =>
            v.name.toLowerCase().includes(query) || v.location.toLowerCase().includes(query)
        ).slice(0, 4);

        const filteredTournaments = allData.tournaments.filter(t =>
            t.name.toLowerCase().includes(query) || t.category.toLowerCase().includes(query)
        ).slice(0, 4);

        setResults({ venues: filteredVenues, tournaments: filteredTournaments });
    }, [searchQuery, allData]);

    // Moving to another page closes the menu and the phone search
    React.useEffect(() => {
        setMenuOpen(false);
        setSearchOpen(false);
    }, [location.pathname]);

    // Escape closes the menu / search; the page behind the open menu doesn't scroll
    React.useEffect(() => {
        if (!menuOpen && !searchOpen) return undefined;
        const onKey = (e) => {
            if (e.key !== 'Escape') return;
            if (menuOpen) {
                setMenuOpen(false);
                menuButtonRef.current?.focus();
            }
            if (searchOpen) {
                setSearchOpen(false);
                setShowResults(false);
            }
        };
        window.addEventListener('keydown', onKey);
        const prevOverflow = document.body.style.overflow;
        if (menuOpen) document.body.style.overflow = 'hidden';
        return () => {
            window.removeEventListener('keydown', onKey);
            document.body.style.overflow = prevOverflow;
        };
    }, [menuOpen, searchOpen]);

    React.useEffect(() => {
        if (searchOpen) searchInputRef.current?.focus();
    }, [searchOpen]);

    if (!user || (user.role.toLowerCase() !== 'partner' && user.role.toLowerCase() !== 'admin')) {
        return null; // Or a loading spinner
    }

    if (user.role.toLowerCase() === 'partner' && !user.isOnboarded) {
        return null; // prevent rendering layout while redirecting
    }

    const sidebarItems = [
        { icon: LayoutDashboard, label: 'Dashboard', path: '/partner/dashboard' },
        { icon: MapPin, label: 'My Turfs', path: '/partner/turfs' },
        { icon: LayoutGrid, label: 'Schedule', path: '/partner/schedule' },
        { icon: Calendar, label: 'Bookings', path: '/partner/bookings' },
        { icon: Maximize, label: 'Entry Scanner', path: '/partner/scanner' },
        { icon: Trophy, label: 'Tournaments', path: '/partner/tournaments' },
        { icon: TrendingUp, label: 'Analytics', path: '/partner/analytics' },
        { icon: Settings, label: 'Settings', path: '/partner/settings' },
    ];

    const go = (path) => {
        setMenuOpen(false);
        navigate(path);
    };

    return (
        <div className="min-h-screen bg-slate-950 text-white font-sans selection:bg-neon-purple selection:text-white flex overflow-x-clip">

            {/* Background Ambience */}
            <div className="fixed inset-0 pointer-events-none z-0 print:hidden">
                <div className="absolute top-0 left-0 w-[500px] h-[500px] max-w-full bg-neon-purple/5 rounded-full blur-[120px]" />
                <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: `url(${carbonFibrePattern})` }} />
            </div>

            {/* Menu backdrop (phones and tablets) */}
            <AnimatePresence>
                {menuOpen && (
                    <motion.div
                        key="partner-menu-backdrop"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        onClick={() => setMenuOpen(false)}
                        className="fixed inset-0 z-40 bg-pure-black/60 backdrop-blur-sm lg:hidden"
                        aria-hidden="true"
                    />
                )}
            </AnimatePresence>

            {/* Sidebar: always shown on large screens, a slide-out menu below that */}
            <aside
                id="partner-menu"
                aria-label="Partner menu"
                className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] flex flex-col bg-slate-900 border-r border-white/10 print:hidden
                    transition-[transform,visibility] duration-300 ease-out
                    lg:sticky lg:top-0 lg:z-20 lg:h-screen lg:w-64 lg:max-w-none lg:shrink-0 lg:bg-slate-900/50 lg:backdrop-blur-xl lg:translate-x-0 lg:visible lg:transition-none
                    ${menuOpen ? 'translate-x-0 visible shadow-2xl' : '-translate-x-full invisible'}`}
            >
                <div className="flex-1 min-h-0 overflow-y-auto scrollbar-hide p-6">
                    <div className="flex items-center justify-between gap-2 mb-8">
                        <Brand onClick={() => go('/home')} />
                        <button
                            type="button"
                            onClick={() => { setMenuOpen(false); menuButtonRef.current?.focus(); }}
                            className="lg:hidden w-10 h-10 shrink-0 rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/5"
                            aria-label="Close menu"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="mb-6">
                        <button
                            onClick={() => go('/partner/turfs/add')}
                            className="w-full py-3 bg-neon-purple text-pure-white font-bold rounded-xl hover:bg-fuchsia-600 transition-colors flex items-center justify-center gap-2 shadow-lg shadow-neon-purple/20"
                        >
                            <Plus className="w-4 h-4" /> Add New Turf
                        </button>
                    </div>

                    <nav className="space-y-2">
                        {sidebarItems.map((item) => (
                            <SidebarItem
                                key={item.path}
                                icon={item.icon}
                                label={item.label}
                                active={location.pathname === item.path}
                                onClick={() => go(item.path)}
                            />
                        ))}
                    </nav>
                </div>

                <div className="shrink-0 p-6 border-t border-white/5">
                    <button
                        onClick={() => {
                            localStorage.removeItem('user');
                            localStorage.removeItem('token');
                            go('/partner/login');
                        }}
                        className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors"
                    >
                        <LogOut className="w-5 h-5" />
                        <span className="font-bold text-sm">Log Out</span>
                    </button>

                    <div className="mt-4 flex items-center gap-3 bg-slate-950 p-3 rounded-xl border border-white/5">
                        <img
                            src={user.user_profile || userAvatarImg}
                            alt=""
                            className="w-10 h-10 rounded-lg border border-white/10 bg-pure-white object-cover"
                        />
                        <div className="overflow-hidden">
                            <p className="text-sm font-bold text-white truncate">{user.first_name || 'Partner'}</p>
                            <p className="text-[10px] text-slate-500 uppercase tracking-wider">{user.role}</p>
                        </div>
                    </div>
                </div>
            </aside>

            {/* Main Content */}
            <div className="flex-1 flex flex-col relative min-w-0">

                {/* Topbar */}
                <header className="print:hidden h-16 sm:h-20 border-b border-white/10 flex items-center gap-3 sm:gap-4 px-4 sm:px-6 lg:px-8 bg-slate-900/80 lg:bg-slate-900/30 backdrop-blur-md sticky top-0 z-30">
                    <button
                        ref={menuButtonRef}
                        type="button"
                        onClick={() => setMenuOpen(true)}
                        className="lg:hidden w-11 h-11 shrink-0 -ml-1 rounded-xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/5"
                        aria-label="Open menu"
                        aria-expanded={menuOpen}
                        aria-controls="partner-menu"
                    >
                        <Menu className="w-6 h-6" />
                    </button>

                    <div className={`lg:hidden min-w-0 ${searchOpen ? 'hidden' : 'sm:hidden'}`}>
                        <Brand compact onClick={() => navigate('/home')} />
                    </div>

                    <div className={`relative min-w-0 flex-1 max-w-md ${searchOpen ? 'flex' : 'hidden sm:flex'}`}>
                        <form
                            role="search"
                            onSubmit={(e) => {
                                e.preventDefault();
                                if (searchQuery.trim()) {
                                    setShowResults(false);
                                    setSearchOpen(false);
                                    navigate(`/partner/turfs?search=${encodeURIComponent(searchQuery.trim())}`);
                                }
                            }}
                            className="flex items-center bg-slate-900 border border-white/10 rounded-xl px-4 py-2 w-full focus-within:border-neon-purple/50 transition-colors"
                        >
                            <Search className="w-4 h-4 shrink-0 text-slate-500 mr-3" />
                            <input
                                ref={searchInputRef}
                                type="search"
                                value={searchQuery}
                                onFocus={() => setShowResults(true)}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search venues or tournaments..."
                                aria-label="Search your venues or tournaments"
                                className="bg-transparent border-none text-white text-sm placeholder-slate-500 focus:outline-none w-full min-w-0 font-medium"
                            />
                        </form>

                        {/* Search Results Dropdown */}
                        <AnimatePresence>
                            {showResults && searchQuery.trim() && (
                                <>
                                    <div className="fixed inset-0 z-40" onClick={() => setShowResults(false)} />
                                    <motion.div
                                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                        className="absolute top-full left-0 right-0 mt-2 bg-slate-900 border border-white/10 rounded-2xl shadow-2xl z-50 overflow-hidden backdrop-blur-xl"
                                    >
                                        <div className="max-h-[400px] overflow-y-auto custom-scrollbar p-2">
                                            {results.venues.length > 0 && (
                                                <div className="mb-4">
                                                    <h4 className="px-3 py-2 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Venues</h4>
                                                    {results.venues.map(v => (
                                                        <button
                                                            key={v._id}
                                                            onClick={() => {
                                                                setShowResults(false);
                                                                setSearchOpen(false);
                                                                navigate(`/partner/turfs`);
                                                            }}
                                                            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-white/5 transition-colors group text-left"
                                                        >
                                                            <div className="w-8 h-8 shrink-0 rounded-lg bg-teal-500/10 flex items-center justify-center border border-teal-500/20">
                                                                <MapPin className="w-4 h-4 text-teal-500" />
                                                            </div>
                                                            <div className="min-w-0">
                                                                <p className="text-sm font-bold text-white group-hover:text-neon-purple transition-colors truncate">{v.name}</p>
                                                                <p className="text-[10px] text-slate-500 font-medium truncate">{v.location}</p>
                                                            </div>
                                                        </button>
                                                    ))}
                                                </div>
                                            )}

                                            {results.tournaments.length > 0 && (
                                                <div className="mb-2">
                                                    <h4 className="px-3 py-2 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Tournaments</h4>
                                                    {results.tournaments.map(t => (
                                                        <button
                                                            key={t._id}
                                                            onClick={() => {
                                                                setShowResults(false);
                                                                setSearchOpen(false);
                                                                navigate(`/partner/tournaments`);
                                                            }}
                                                            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-white/5 transition-colors group text-left"
                                                        >
                                                            <div className="w-8 h-8 shrink-0 rounded-lg bg-neon-purple/10 flex items-center justify-center border border-neon-purple/20">
                                                                <Trophy className="w-4 h-4 text-neon-purple" />
                                                            </div>
                                                            <div className="min-w-0">
                                                                <p className="text-sm font-bold text-white group-hover:text-fuchsia-400 transition-colors truncate">{t.name}</p>
                                                                <p className="text-[10px] text-slate-500 font-medium truncate">{t.category} • {t.date}</p>
                                                            </div>
                                                        </button>
                                                    ))}
                                                </div>
                                            )}

                                            {results.venues.length === 0 && results.tournaments.length === 0 && (
                                                <div className="py-8 text-center">
                                                    <p className="text-xs font-bold text-slate-600 uppercase tracking-widest">No Matches Found</p>
                                                </div>
                                            )}
                                        </div>
                                    </motion.div>
                                </>
                            )}
                        </AnimatePresence>
                    </div>

                    <div className="ml-auto flex items-center gap-2 sm:gap-4 shrink-0">
                        {searchOpen ? (
                            <button
                                type="button"
                                onClick={() => { setSearchOpen(false); setShowResults(false); }}
                                className="sm:hidden w-11 h-11 rounded-xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/5"
                                aria-label="Close search"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        ) : (
                            <>
                                <button
                                    type="button"
                                    onClick={() => setSearchOpen(true)}
                                    className="sm:hidden w-11 h-11 rounded-xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/5"
                                    aria-label="Search"
                                >
                                    <Search className="w-5 h-5" />
                                </button>
                                <ThemeToggle />
                                <NotificationDropdown color="neon-green" />
                            </>
                        )}
                    </div>
                </header>

                {/* Page Content */}
                <main
                    key={location.pathname}
                    className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 print:p-0"
                >
                    <Suspense fallback={<PremiumLoader />}>
                        <Outlet />
                    </Suspense>
                </main>

            </div>
        </div>
    );
}
