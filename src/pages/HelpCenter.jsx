import React, { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, ChevronDown, CalendarCheck, CreditCard, Trophy, Users, Building2, UserCircle, ArrowRight, X } from 'lucide-react';
import Header from '../components/common/Header';
import Footer from '../components/common/Footer';
import { DocTocChips, DocTocList, useReading, useReadingMinutes } from '../components/docs/DocToc';
import { CONTACT } from '../constants/contact';

const TOPICS = [
    {
        id: 'booking', title: 'Booking a turf', short: 'Booking', icon: CalendarCheck, color: 'text-neon-green', glow: 'bg-neon-green',
        blurb: 'Finding a slot, prices and your entry pass.',
        faqs: [
            { q: 'How do I book a turf?', a: 'Open Venues and pick a venue. Choose a day from the date strip and a free slot, then pay. Your slot is held for 15 minutes while you pay, and the booking appears in My Bookings as soon as the payment is confirmed.' },
            { q: 'Why do some slots cost more?', a: 'Each venue sets its own prices. Weekends and peak hours (6 PM to 10 PM) can cost more, and premium courts may have a higher price. The slot list shows these prices before you pick.' },
            { q: 'Where is my entry pass?', a: "Go to My Bookings and tap an upcoming ticket. It flips over to show your QR entry pass. Show it at the venue gate, and the venue scans it to check you in." },
        ],
    },
    {
        id: 'payments', title: 'Payments and refunds', short: 'Payments', icon: CreditCard, color: 'text-neon-blue', glow: 'bg-neon-blue',
        blurb: 'Paying, cancelling and getting money back.',
        faqs: [
            { q: 'How do I pay?', a: 'Payments go through Razorpay checkout, using whatever methods it offers, such as UPI, cards and net banking. TurfX never sees your card details.' },
            { q: 'What is the cancellation policy?', a: 'Cancel 24 hours or more before your slot starts for a full refund. Cancellations made less than 24 hours before the start have a 50% fee. If the venue cancels, you get a full refund.' },
            { q: 'How do I cancel a booking?', a: 'Open My Bookings, find the booking under Upcoming and press "Cancel booking". We show you how much you\'ll get back before you confirm, and the refund starts straight away. Bookings made at the venue itself are cancelled with the venue.' },
            { q: 'When will I get my refund?', a: `Refunds go back to the card or account you paid with, usually within 5–7 working days depending on your bank. If a booking shows "Refund pending", our team is finishing it by hand and it will reach you within 2 working days. Still waiting after that? Email ${CONTACT.email} with your booking ID.` },
            { q: 'My payment went through, but the booking failed. What now?', a: 'This can happen if the 15-minute hold ran out and someone else booked the slot before your payment finished. The booking then shows as "Refund Pending" and you are refunded in full.' },
        ],
    },
    {
        id: 'tournaments', title: 'Tournaments', short: 'Tournaments', icon: Trophy, color: 'text-neon-yellow', glow: 'bg-neon-yellow',
        blurb: 'Entering, squads and entry fees.',
        faqs: [
            { q: 'How do I enter a tournament?', a: "Open Tournaments, pick an event and press Register. Name your team, build your squad and pay the entry fee. Your place is confirmed once the payment is verified." },
            { q: 'Can I enter on my own?', a: "Tournaments are entered as a team. You'll need a team name and enough players to meet the event's minimum squad size, which is shown on the event card." },
            { q: 'What if the tournament fills up while I am paying?', a: 'If the last place goes while your payment is still going through, your entry fee is refunded.' },
        ],
    },
    {
        id: 'community', title: 'Community and Arena Pro', short: 'Community', icon: Users, color: 'text-neon-pink', glow: 'bg-neon-pink',
        blurb: 'Posts, events and the pro tools.',
        faqs: [
            { q: 'What is Arena Pro?', a: 'Arena Pro is a set of tools for organising your games: Playbook (a tactics board with lineups), ScoreHub (match records and shareable score cards) and Draft Room (a coin toss and live squad draft). Open them from the Arena Pro menu in the header.' },
            { q: 'What can I do in Community?', a: 'Start discussions, like and reply to posts, and join community events. The Hall of Fame ranks players by XP, which you earn by booking games, taking part in the community and reviewing venues.' },
            { q: 'What happens if I post something against the rules?', a: 'Posts that harass people, spam or break the law may be removed, and repeat offenders can be suspended. See the Terms of Service for details.' },
        ],
    },
    {
        id: 'partners', title: 'For venue owners', short: 'Partners', icon: Building2, color: 'text-emerald-400', glow: 'bg-emerald-400',
        blurb: 'Listing and managing your venue.',
        faqs: [
            { q: 'How do I list my venue?', a: 'Sign up as a partner from the partner login page, then complete onboarding with your venue details, courts and prices. An admin reviews each new venue before it goes live.' },
            { q: 'How do I check players in?', a: "Use the scanner in your partner dashboard to scan a player's QR entry pass, or type in their booking ID." },
        ],
    },
    {
        id: 'account', title: 'Your account', short: 'Account', icon: UserCircle, color: 'text-slate-300', glow: 'bg-slate-300',
        blurb: 'Your details, password and data.',
        faqs: [
            { q: 'I forgot my password. What can I do?', a: 'On the login page, press "Forgot password?" and enter the email you signed up with. We\'ll email you a link to choose a new password. The link works for 30 minutes and only once, and resetting signs you out on your other devices.' },
            { q: 'How do I change my details or delete my account?', a: `You can change your name, phone number and avatar on your Profile page. To change your password, use "Forgot password?" on the login page. To delete your account, email ${CONTACT.privacyEmail} from your account's email address.` },
        ],
    },
];

const FEATURED = ['booking', 'payments', 'tournaments'];

function FaqItem({ id, question, answer, isOpen, onToggle }) {
    return (
        <div className={`border rounded-2xl overflow-hidden transition-colors duration-300 ${isOpen ? 'border-neon-green/30 bg-slate-900/80' : 'border-white/5 bg-slate-900/30 hover:border-white/10'}`}>
            <h3>
                <button
                    type="button"
                    onClick={onToggle}
                    aria-expanded={isOpen}
                    aria-controls={`${id}-answer`}
                    className="w-full flex items-center justify-between gap-4 p-5 md:p-6 text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-neon-green rounded-2xl"
                >
                    <span className={`font-bold transition-colors ${isOpen ? 'text-neon-green' : 'text-slate-200 group-hover:text-white'}`}>{question}</span>
                    <span className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center transition-all duration-300 ${isOpen ? 'bg-neon-green text-black rotate-180' : 'bg-white/5 text-slate-500'}`} aria-hidden>
                        <ChevronDown size={14} />
                    </span>
                </button>
            </h3>
            <AnimatePresence initial={false}>
                {isOpen && (
                    <motion.div
                        id={`${id}-answer`}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                    >
                        <p className="px-5 md:px-6 pb-6 pt-1 text-slate-400 leading-relaxed">{answer}</p>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

export default function HelpCenter() {
    const [query, setQuery] = useState('');
    const [openId, setOpenId] = useState('booking-0');
    const [closedInSearch, setClosedInSearch] = useState({}); // while searching, every match starts open
    const article = useRef(null);

    const q = query.trim().toLowerCase();
    const topics = useMemo(() => TOPICS
        .map((t) => ({ ...t, faqs: t.faqs.map((f, i) => ({ ...f, id: `${t.id}-${i}` })).filter((f) => !q || `${f.q} ${f.a}`.toLowerCase().includes(q)) }))
        .filter((t) => t.faqs.length), [q]);
    const matches = topics.reduce((n, t) => n + t.faqs.length, 0);

    const { active, progress } = useReading(topics.map((t) => t.id), article);
    const minutes = useReadingMinutes(article, [q]);

    return (
        <div className="min-h-screen bg-slate-950 text-white font-sans selection:bg-neon-green selection:text-black">
            <Header />

            <div className="fixed inset-0 pointer-events-none" aria-hidden>
                <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-neon-green/5 rounded-full blur-[120px]" />
            </div>

            <main className="relative z-10 pt-20 pb-24 px-6">
                <div className="max-w-6xl mx-auto">
                    {/* Hero + search */}
                    <div className="text-center mb-14">
                        <p className="text-neon-green text-[11px] font-black uppercase tracking-[0.3em] mb-4">Help Center</p>
                        <h1 className="text-5xl md:text-7xl font-black italic uppercase tracking-tighter mb-8">
                            How can we <span className="text-transparent bg-clip-text bg-gradient-to-r from-neon-green to-neon-blue">help you?</span>
                        </h1>
                        <div className="relative max-w-2xl mx-auto">
                            <label htmlFor="help-search" className="sr-only">Search help articles</label>
                            <input
                                id="help-search"
                                type="search"
                                placeholder="Search bookings, refunds, tournaments…"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                className="w-full bg-slate-900/80 backdrop-blur-xl border border-white/10 rounded-2xl py-5 pl-14 pr-12 text-white focus:outline-none focus:border-neon-green/50 focus:shadow-[0_0_50px_rgba(57,255,20,0.1)] transition-all placeholder:text-slate-500 [&::-webkit-search-cancel-button]:hidden"
                            />
                            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-neon-green w-5 h-5 pointer-events-none" aria-hidden />
                            {query && (
                                <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="absolute right-4 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/5 text-slate-400 hover:text-white flex items-center justify-center">
                                    <X className="w-4 h-4" />
                                </button>
                            )}
                            <p className="sr-only" aria-live="polite">{q ? `${matches} ${matches === 1 ? 'answer' : 'answers'} found` : ''}</p>
                        </div>
                    </div>

                    {/* Topic shortcuts */}
                    {!q && (
                        <div className="grid sm:grid-cols-3 gap-4 mb-16">
                            {TOPICS.filter((t) => FEATURED.includes(t.id)).map((t) => (
                                <a
                                    key={t.id}
                                    href={`#${t.id}`}
                                    onClick={(e) => { e.preventDefault(); document.getElementById(t.id)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }}
                                    className="relative bg-slate-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6 hover:border-white/15 hover:-translate-y-1 transition-all group overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-green"
                                >
                                    <div className={`absolute -top-12 -right-12 w-32 h-32 blur-[60px] opacity-20 group-hover:opacity-40 transition-opacity ${t.glow}`} aria-hidden />
                                    <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/5 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                                        <t.icon className={`w-6 h-6 ${t.color}`} aria-hidden />
                                    </div>
                                    <p className="text-white font-black text-lg mb-1">{t.title}</p>
                                    <p className="text-slate-400 text-sm mb-4">{t.blurb}</p>
                                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 group-hover:text-white transition-colors">
                                        {t.faqs.length} answers <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                                    </span>
                                </a>
                            ))}
                        </div>
                    )}

                    <div className="flex flex-col lg:flex-row gap-10 lg:gap-14">
                        <aside className="lg:w-64 shrink-0">
                            <div className="lg:sticky lg:top-28 space-y-8">
                                {topics.length > 0 && <DocTocList sections={topics} active={active} progress={progress} minutes={minutes} label="Topics" />}
                                <div className="hidden lg:block rounded-2xl border border-white/5 bg-slate-900/40 p-5">
                                    <p className="text-white font-bold mb-1">Still stuck?</p>
                                    <p className="text-slate-400 text-sm mb-4">Send us a message and our team will get back to you.</p>
                                    <Link to="/contact" className="inline-flex items-center gap-2 text-sm font-bold text-neon-green hover:text-emerald-300">
                                        Contact support <ArrowRight className="w-4 h-4" />
                                    </Link>
                                </div>
                            </div>
                        </aside>

                        <div className="flex-1 min-w-0">
                            {topics.length > 0 && <DocTocChips sections={topics} active={active} progress={progress} label="Topics" />}
                            <div ref={article} className="space-y-14">
                                {topics.map((t) => (
                                    <section key={t.id} id={t.id} aria-labelledby={`${t.id}-title`} className="scroll-mt-36 focus:outline-none">
                                        <div className="flex items-center gap-3 mb-5">
                                            <t.icon className={`w-6 h-6 ${t.color}`} aria-hidden />
                                            <h2 id={`${t.id}-title`} className="text-2xl font-black tracking-tight">{t.title}</h2>
                                            <span className="text-xs font-bold text-slate-500 tabular-nums">{t.faqs.length}</span>
                                            <div className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent ml-2" />
                                        </div>
                                        <div className="space-y-3">
                                            {t.faqs.map((f) => (
                                                <FaqItem
                                                    key={f.id}
                                                    id={f.id}
                                                    question={f.q}
                                                    answer={f.a}
                                                    isOpen={q ? !closedInSearch[f.id] : openId === f.id}
                                                    onToggle={() => (q
                                                        ? setClosedInSearch((c) => ({ ...c, [f.id]: !c[f.id] }))
                                                        : setOpenId(openId === f.id ? null : f.id))}
                                                />
                                            ))}
                                        </div>
                                    </section>
                                ))}
                                {topics.length === 0 && (
                                    <div className="text-center py-20 border border-dashed border-white/10 rounded-3xl">
                                        <p className="text-white font-bold mb-2">No answers match "{query}"</p>
                                        <p className="text-slate-400 text-sm mb-5">Try another word, or ask our team directly.</p>
                                        <Link to="/contact" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-neon-green text-black text-sm font-black">
                                            Contact support <ArrowRight className="w-4 h-4" />
                                        </Link>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}
