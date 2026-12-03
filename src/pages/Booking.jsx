import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useParams } from 'react-router-dom';
import {
    MapPin, Star, MessageSquare, Send, Navigation,
    Car, Wifi, Coffee, Zap, Activity, Luggage, ShowerHead, Award
} from 'lucide-react';
import VenueMap from '../components/common/VenueMap';
import useNavigation from '../hooks/useNavigation';

import Header from '../components/common/Header';
import Footer from '../components/common/Footer';
import { API_BASE_URL } from '../config';
import { formatBookingDate, getLocalTodayDate, parseTimeToMinutes, quoteRate } from '../utils/bookingPricing';
import VenueGallery from '../features/booking/VenueGallery';
import DateStrip from '../features/booking/DateStrip';
import CourtPicker from '../features/booking/CourtPicker';
import SlotPicker from '../features/booking/SlotPicker';
import BookingSummary from '../features/booking/BookingSummary';
import SuccessTicket from '../features/booking/SuccessTicket';

const AMENITIES = {
    parking: { label: 'Parking', icon: Car },
    wifi: { label: 'Free WiFi', icon: Wifi },
    showers: { label: 'Showers', icon: ShowerHead },
    power_backup: { label: 'Power backup', icon: Zap },
    canteen: { label: 'Café', icon: Coffee },
    locker: { label: 'Lockers', icon: Luggage },
    first_aid: { label: 'First aid', icon: Activity }
};

function Step({ n, title, hint, children }) {
    return (
        <section className="space-y-4">
            <div className="flex items-baseline justify-between gap-4">
                <h3 className="flex items-center gap-3 text-sm font-black uppercase tracking-[0.2em] text-white">
                    <span className="w-7 h-7 rounded-full bg-neon-green/15 border border-neon-green/40 text-neon-green text-xs flex items-center justify-center">{n}</span>
                    {title}
                </h3>
                {hint && <span className="text-[11px] font-bold text-slate-500 text-right">{hint}</span>}
            </div>
            {children}
        </section>
    );
}

export default function Booking() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [venue, setVenue] = useState(null);
    const [loadingVenue, setLoadingVenue] = useState(true);
    const [bookedSlots, setBookedSlots] = useState([]);
    
    // Reviews State
    const [reviews, setReviews] = useState([]);
    const [newReview, setNewReview] = useState({ rating: 5, comment: '' });
    const [submittingReview, setSubmittingReview] = useState(false);

    const [selectedDate, setSelectedDate] = useState(getLocalTodayDate());
    const [selectedTime, setSelectedTime] = useState(null);
    const [selectedSport, setSelectedSport] = useState("Football");
    const [selectedCourt, setSelectedCourt] = useState('');
    const [bookingInProgress, setBookingInProgress] = useState(false);
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [lastBooking, setLastBooking] = useState(null);
    const [bookingNotice, setBookingNotice] = useState(null); // { type: 'error' | 'info', message }

    const { startNavigation, isLoading: navLoading, error: navError, notification: navNotification } = useNavigation();

    useEffect(() => {
        const fetchVenue = async () => {
            try {
                if (id === '1' || id === '2') {
                    setVenue({
                        name: id === '1' ? "Mumbai Football Arena" : "Bengaluru Sports Hub",
                        location: "City Center",
                        price: 1000,
                        sports: ["Football"],
                        rating: "4.9",
                        slots: ["06:00 AM", "07:00 AM", "08:00 PM"],
                        courts: { "Football": ["Turf A (5v5)", "Turf B (7v7)"] }
                    });
                    setLoadingVenue(false);
                    return;
                }

                const res = await fetch(`${API_BASE_URL}/venues/${id}`);
                const data = await res.json();
                
                if (data.success && data.data) {
                    const v = data.data;
                    let parsedCourts = {};
                    // label shown in the dropdown -> court details sent to the server
                    const courtLookup = {};
                    if (v.courts && v.courts.length > 0) {
                        v.courts.forEach(c => {
                            // Extract primary sport from category (e.g., "Football (5v5)" -> "Football")
                            // Fallback to "Football" if parsing fails
                            let sportName = "Football";
                            if (c.category) {
                                // Try to match from venue's sports list first
                                const matchingSport = v.sports?.find(s => c.category.toLowerCase().includes(s.toLowerCase()));
                                sportName = matchingSport || c.category.split(' ')[0];
                            }
                            
                            if (!parsedCourts[sportName]) parsedCourts[sportName] = [];
                            const label = `${c.name} (${c.category}) - ₹${c.price}/hr`;
                            parsedCourts[sportName].push(label);
                            courtLookup[label] = { name: c.name, category: c.category, price: Number(c.price) };
                        });
                    } else {
                        // Fallback logic for legacy turfs without court mapping
                        parsedCourts = {};
                        (v.sports || ["Football"]).forEach(s => {
                            const label = `Main Arena (${s}) - ₹${v.price}/hr`;
                            parsedCourts[s] = [label];
                            courtLookup[label] = { name: 'Main Arena', category: s, price: Number(v.price) };
                        });
                    }

                    const mappedVenue = {
                        name: v.name,
                        location: v.location,
                        description: v.description || "Experience gold-standard facilities with pro-grade lighting and world-class turf quality at our premier sports arena.",
                        price: v.price,
                        weekendPrice: Number(v.weekendPrice) || 0,
                        peakHourPrice: Number(v.peakHourPrice) || 0,
                        courtLookup,
                        sports: v.sports && v.sports.length > 0 ? v.sports : ["Football"],
                        rating: v.rating || 4.5,
                        slots: v.slots || [],
                        courts: parsedCourts,
                        amenities: v.amenities || [],
                        images: (v.images && v.images.length > 0) ? v.images : (v.image ? [v.image] : []),
                        coordinates: v.coordinates || { lat: 0, lng: 0 }
                    };
                    setVenue(mappedVenue);
                    setSelectedSport(mappedVenue.sports[0]);
                }
            } catch (err) {
                console.error("Error fetching single venue:", err);
            } finally {
                setLoadingVenue(false);
            }
        };

        fetchVenue();
    }, [id]);

    // Fetch dynamic availability
    const venueName = venue?.name;
    const refreshBookedSlots = useCallback(async () => {
        if (!venueName) return;
        try {
            const formattedDate = formatBookingDate(selectedDate);
            const token = localStorage.getItem('token');
            // Sending the token (optional) lets the API flag our own unpaid hold so we can retry checkout
            const res = await fetch(`${API_BASE_URL}/bookings/public?turfName=${encodeURIComponent(venueName)}&date=${encodeURIComponent(formattedDate)}`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {}
            });
            const data = await res.json();
            if (data.success) {
                setBookedSlots(data.data);
            }
        } catch(err) {
            console.error("Error fetching available slots:", err);
        }
    }, [venueName, selectedDate]);

    useEffect(() => {
        refreshBookedSlots();
    }, [refreshBookedSlots]);

    // Pre-select the court when the chosen sport has only one
    const courtsForSport = venue?.courts?.[selectedSport];
    useEffect(() => {
        if (courtsForSport?.length === 1 && !selectedCourt) setSelectedCourt(courtsForSport[0]);
    }, [courtsForSport, selectedCourt]);

    useEffect(() => {
        if (!venue || id === '1' || id === '2') return;
        const fetchReviews = async () => {
            try {
                const res = await fetch(`${API_BASE_URL}/reviews/${id}`);
                const data = await res.json();
                if (data.success) setReviews(data.data);
            } catch(e) {
                console.error("Failed to load reviews:", e);
            }
        };
        fetchReviews();
    }, [venue, id]);

    const times = venue?.slots && venue.slots.length > 0 ? venue.slots : [
        "06:00 AM", "07:00 AM", "08:00 AM", "04:00 PM", "05:00 PM", "06:00 PM", "07:00 PM", "08:00 PM", "09:00 PM"
    ];

    if (loadingVenue) {
        return (
            <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center space-y-4">
                <div className="w-12 h-12 border-4 border-slate-700 border-t-neon-green rounded-full animate-spin" />
                <p className="tracking-widest uppercase text-xs font-bold text-neon-green">Initializing Arena...</p>
            </div>
        );
    }

    if (!venue) {
        return (
            <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center space-y-4">
                <p className="tracking-widest uppercase text-lg font-bold text-red-500">Venue Not Found</p>
                <button onClick={() => navigate(-1)} className="px-6 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors">Go Back</button>
            </div>
        );
    }

    const loadRazorpay = () => {
        return new Promise((resolve) => {
            const script = document.createElement("script");
            script.src = "https://checkout.razorpay.com/v1/checkout.js";
            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);
            document.body.appendChild(script);
        });
    };

    const processImmediateBooking = async () => {
        if (!selectedTime || !selectedCourt) return;
        if (!localStorage.getItem('token')) {
            setBookingNotice({ type: 'info', message: 'Please log in to book this slot. Redirecting…' });
            setTimeout(() => navigate('/login'), 1200);
            return;
        }
        setBookingInProgress(true);

        const resSDK = await loadRazorpay();
        if (!resSDK) {
            alert("Razorpay SDK failed to load. Are you online?");
            setBookingInProgress(false);
            return;
        }

        setBookingNotice(null);
        const court = venue.courtLookup?.[selectedCourt];

        // The server prices the slot itself (weekend / peak rules); we only say what we want to book
        const orderRequest = {
            venueId: id,
            courtName: court ? court.name : undefined,
            sport: selectedSport,
            date: selectedDate,
            time: selectedTime
        };

        try {
            // Step 1: Create Order on Backend
            const orderRes = await fetch(`${API_BASE_URL}/payments/order`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify(orderRequest)
            });

            const orderData = await orderRes.json();
            if (!orderData.success) {
                if (orderRes.status === 409) refreshBookedSlots();
                throw new Error(orderData.message);
            }
            const bookingData = orderData.booking;

            // Step 2: Open Razorpay Checkout
            const options = {
                key: process.env.REACT_APP_RAZORPAY_KEY_ID,
                amount: orderData.order.amount,
                currency: "INR",
                name: "Arena Pro Elite",
                description: `Match Booking: ${venue.name}`,
                order_id: orderData.order.id,
                handler: async function (response) {
                    // Step 3: Verify Payment
                    try {
                        const verifyRes = await fetch(`${API_BASE_URL}/payments/verify`, {
                            method: 'POST',
                            headers: { 
                                'Content-Type': 'application/json',
                                'Authorization': `Bearer ${localStorage.getItem('token')}`
                            },
                            body: JSON.stringify({
                                razorpay_order_id: response.razorpay_order_id,
                                razorpay_payment_id: response.razorpay_payment_id,
                                razorpay_signature: response.razorpay_signature
                            })
                        });

                        const verifyData = await verifyRes.json();
                        if (verifyData.success) {
                            setLastBooking({ ...bookingData, id: orderData.bookingId });
                            setSelectedTime(null);
                            setShowPaymentModal(true);
                            refreshBookedSlots();
                        } else {
                            setBookingNotice({ type: 'error', message: verifyData.message || 'Payment verification failed. Please contact support.' });
                        }
                    } catch (err) {
                        console.error("Verification error:", err);
                        setBookingNotice({ type: 'error', message: 'Could not verify the payment. If money was deducted, please contact support.' });
                    }
                },
                modal: {
                    ondismiss: () => {
                        setBookingNotice({
                            type: 'info',
                            message: `Payment not completed. Your slot is held for ${orderData.holdMinutes || 15} minutes — press Confirm again to retry.`
                        });
                    }
                },
                prefill: {
                    name: (JSON.parse(localStorage.getItem('user'))?.first_name || ""),
                    email: (JSON.parse(localStorage.getItem('user'))?.email || ""),
                },
                theme: { color: "#a855f7" } // Neon Purple theme
            };

            const paymentObject = new window.Razorpay(options);
            paymentObject.open();

        } catch(e) {
            console.error("Booking/Payment failed:", e);
            setBookingNotice({ type: 'error', message: e.message || 'Failed to start the payment. Please try again.' });
        } finally {
            setBookingInProgress(false);
        }
    };

    const submitReview = async () => {
        if (!newReview.comment.trim()) return;
        setSubmittingReview(true);
        try {
            let realUserName = 'Guest';
            const lsUser = localStorage.getItem('user');
            if (lsUser) {
                const parsed = JSON.parse(lsUser);
                realUserName = parsed.first_name || parsed.email?.split('@')[0] || 'Athlete';
            }

            const res = await fetch(`${API_BASE_URL}/reviews`, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({
                    venueId: id,
                    user: realUserName,
                    rating: newReview.rating,
                    comment: newReview.comment
                })
            });
            const data = await res.json();
            if (data.success) {
                setReviews(prev => [data.data, ...prev]);
                setNewReview({ rating: 5, comment: '' });
                const newTotal = (parseFloat(venue.rating) * (reviews.length || 1) + newReview.rating) / ((reviews.length || 1) + 1);
                setVenue(prev => ({ ...prev, rating: newTotal.toFixed(1) }));
            }
        } catch (e) {
            console.error("Failed to post review", e);
        } finally {
            setSubmittingReview(false);
        }
    };

    // "12:00 AM" is listed after 11 PM, i.e. it is the last slot of the selected day
    const slotMinutes = (t) => {
        const mins = parseTimeToMinutes(t);
        return mins === 0 ? 24 * 60 : mins;
    };

    const isSlotPast = (t) => {
        if (selectedDate !== getLocalTodayDate()) return false;
        const now = new Date();
        return slotMinutes(t) <= now.getHours() * 60 + now.getMinutes();
    };

    const isSlotTaken = (t) => {
        const courtName = venue.courtLookup?.[selectedCourt]?.name;
        if (!courtName) return false;
        // Match by start time + court name (the price in the stored label may differ, e.g. weekend rates)
        const prefix = `${t} (${courtName} (`;
        return bookedSlots.some(b => !b.mine && b.timeSlot && b.timeSlot.startsWith(prefix));
    };

    const selectedCourtInfo = venue.courtLookup?.[selectedCourt];
    const displayQuote = quoteRate({
        courtPrice: selectedCourtInfo ? selectedCourtInfo.price : venue.price,
        weekendPrice: venue.weekendPrice,
        peakHourPrice: venue.peakHourPrice,
        date: selectedDate,
        time: selectedTime
    });

    const statusFor = (t) => (isSlotPast(t) ? 'past' : isSlotTaken(t) ? 'taken' : null);
    const priceFor = (t) => quoteRate({
        courtPrice: selectedCourtInfo ? selectedCourtInfo.price : venue.price,
        weekendPrice: venue.weekendPrice,
        peakHourPrice: venue.peakHourPrice,
        date: selectedDate,
        time: t
    });
    const baseRate = Number(selectedCourtInfo ? selectedCourtInfo.price : venue.price) || 0;
    const ready = !!(selectedCourt && selectedTime);
    const missingStep = !selectedCourt ? 'Choose a court to see open times.' : 'Pick a time slot to continue.';
    const amenities = venue.amenities?.length > 0 ? venue.amenities : ['parking', 'wifi', 'showers', 'power_backup'];
    const sportsList = venue.sports || [];
    const stepOffset = sportsList.length > 1 ? 1 : 0;

    return (
        <div className="min-h-screen bg-slate-950 text-white font-sans selection:bg-neon-green selection:text-black flex flex-col relative">
            {/* Ambient glow */}
            <div className="fixed inset-0 pointer-events-none" aria-hidden>
                <div className="absolute top-[-10%] right-[5%] w-[520px] h-[520px] bg-neon-green/5 rounded-full blur-[120px]" />
                <div className="absolute bottom-[-10%] left-[5%] w-[480px] h-[480px] bg-neon-blue/5 rounded-full blur-[120px]" />
            </div>

            <AnimatePresence>
                {showPaymentModal && lastBooking && (
                    <SuccessTicket
                        booking={lastBooking}
                        onClose={() => setShowPaymentModal(false)}
                        onViewBookings={() => navigate('/bookings')}
                    />
                )}
            </AnimatePresence>

            <Header />

            <main className="relative z-10 flex-grow max-w-7xl mx-auto px-4 md:px-6 pt-8 pb-36 lg:pb-16 w-full">
                <VenueGallery
                    images={venue.images}
                    name={venue.name}
                    location={venue.location}
                    rating={venue.rating}
                    sports={sportsList}
                    onBack={() => navigate(-1)}
                />

                <div className="grid lg:grid-cols-[minmax(0,1fr)_380px] gap-8 xl:gap-12 items-start">
                    <div className="space-y-10 min-w-0">
                        {/* Overview */}
                        <motion.section
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="rounded-[2rem] border border-white/10 bg-slate-900/60 p-6 md:p-8"
                        >
                            <h2 className="text-xs font-black uppercase tracking-[0.3em] text-neon-blue mb-3">About this arena</h2>
                            <p className="text-slate-300 leading-relaxed">{venue.description}</p>
                            <div className="mt-6 flex flex-wrap gap-2.5">
                                {amenities.map((key) => {
                                    const item = AMENITIES[key] || { label: key.replace(/_/g, ' '), icon: Award };
                                    return (
                                        <span key={key} className="flex items-center gap-2 px-3.5 py-2 bg-white/5 border border-white/10 rounded-full text-[11px] font-bold uppercase tracking-wider text-slate-300">
                                            <item.icon className="w-4 h-4 text-neon-blue" /> {item.label}
                                        </span>
                                    );
                                })}
                            </div>
                        </motion.section>

                        {/* Booking steps */}
                        <motion.section
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.08 }}
                            className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-slate-900 p-6 md:p-8 space-y-10 shadow-2xl"
                        >
                            <div className="relative">
                                <div className="absolute -top-8 -right-8 w-64 h-64 bg-neon-green/5 rounded-full blur-[100px] pointer-events-none" />
                                <p className="text-xs font-black uppercase tracking-[0.3em] text-neon-green">Book a slot</p>
                                <h2 className="text-3xl font-black italic uppercase tracking-tighter text-white">Lock in your match</h2>
                            </div>

                            {sportsList.length > 1 && (
                                <Step n={1} title="Sport">
                                    <div className="flex flex-wrap gap-2.5">
                                        {sportsList.map((s) => (
                                            <button
                                                key={s}
                                                type="button"
                                                aria-pressed={selectedSport === s}
                                                onClick={() => { setSelectedSport(s); setSelectedCourt(''); setSelectedTime(null); }}
                                                className={`px-5 py-2.5 rounded-full border text-sm font-black uppercase tracking-wider transition-all ${selectedSport === s ? 'bg-neon-blue text-black border-neon-blue' : 'bg-slate-950 border-white/10 text-slate-300 hover:border-white/30'}`}
                                            >
                                                {s}
                                            </button>
                                        ))}
                                    </div>
                                </Step>
                            )}

                            <Step n={1 + stepOffset} title="Date" hint={venue.weekendPrice > baseRate ? `Weekends ₹${venue.weekendPrice}/hr` : null}>
                                <DateStrip
                                    value={selectedDate}
                                    onChange={(d) => { setSelectedDate(d); setSelectedTime(null); }}
                                    weekendSurcharge={venue.weekendPrice > baseRate}
                                />
                            </Step>

                            <Step n={2 + stepOffset} title="Court">
                                <CourtPicker
                                    courts={courtsForSport || []}
                                    lookup={venue.courtLookup}
                                    value={selectedCourt}
                                    onChange={(c) => { setSelectedCourt(c); setSelectedTime(null); }}
                                />
                            </Step>

                            <Step n={3 + stepOffset} title="Time" hint={venue.peakHourPrice > baseRate ? `Peak 6–10 PM ₹${venue.peakHourPrice}/hr` : null}>
                                <SlotPicker
                                    times={times}
                                    value={selectedTime}
                                    onChange={setSelectedTime}
                                    status={statusFor}
                                    price={priceFor}
                                    disabled={!selectedCourt}
                                />
                                {!selectedCourt && <p className="text-sm text-slate-500">Choose a court above to see open times.</p>}
                            </Step>
                        </motion.section>

                        {/* Location */}
                        <section>
                            <h2 className="text-2xl md:text-3xl font-black italic uppercase text-white tracking-tighter flex items-center gap-3 mb-6">
                                <MapPin className="w-7 h-7 text-neon-pink" /> Turf <span className="text-neon-pink">location</span>
                            </h2>
                            <div className="bg-slate-900 border border-white/10 rounded-[2rem] p-6 md:p-8 space-y-6">
                                {navNotification && (
                                    <div className="flex items-center gap-3 px-4 py-3 bg-neon-blue/10 border border-neon-blue/30 rounded-xl text-neon-blue text-sm font-bold">
                                        <Navigation className="w-4 h-4 shrink-0" />
                                        {navNotification}
                                    </div>
                                )}
                                {navError && (
                                    <div className="flex items-center gap-3 px-4 py-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm font-bold">
                                        {navError}
                                    </div>
                                )}
                                <VenueMap coordinates={venue.coordinates} />
                                {venue.coordinates && venue.coordinates.lat !== 0 && (
                                    <button
                                        onClick={() => startNavigation(venue.coordinates)}
                                        disabled={navLoading}
                                        className="flex items-center gap-3 px-6 py-3 bg-neon-blue/10 border border-neon-blue/30 text-neon-blue font-black uppercase tracking-widest text-sm rounded-xl hover:bg-neon-blue hover:text-black transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {navLoading ? (
                                            <><div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" /> Getting location...</>
                                        ) : (
                                            <><Navigation className="w-4 h-4" /> Start navigation</>
                                        )}
                                    </button>
                                )}
                            </div>
                        </section>

                        {/* Reviews */}
                        <section>
                            <div className="flex items-center justify-between mb-6">
                                <h2 className="text-2xl md:text-3xl font-black italic uppercase text-white tracking-tighter flex items-center gap-3">
                                    <MessageSquare className="w-7 h-7 text-neon-blue" /> Athlete <span className="text-neon-blue">feedback</span>
                                </h2>
                                <div className="px-4 py-2 bg-white/5 border border-white/10 rounded-full text-[10px] font-black uppercase tracking-widest text-slate-400">
                                    {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
                                </div>
                            </div>

                            {reviews.length === 0 ? (
                                <div className="text-center py-14 bg-slate-900/50 rounded-[2rem] border border-white/5 border-dashed">
                                    <Star className="w-10 h-10 text-slate-700 mx-auto mb-3" />
                                    <p className="text-slate-500 font-bold uppercase text-xs tracking-widest">No match feedback yet</p>
                                </div>
                            ) : (
                                <div className="grid md:grid-cols-2 gap-4">
                                    {reviews.map((rev) => (
                                        <motion.div key={rev._id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-slate-900/50 p-6 rounded-3xl border border-white/5 hover:border-white/10 transition-all">
                                            <div className="flex justify-between items-start mb-4">
                                                <div className="w-11 h-11 rounded-2xl bg-white/5 flex items-center justify-center text-neon-blue font-black border border-white/10">{rev.user?.charAt(0)}</div>
                                                <div className="flex items-center gap-1 bg-black/30 px-3 py-1 rounded-full text-[10px] font-black text-neon-yellow">★ {rev.rating}</div>
                                            </div>
                                            <h4 className="text-white font-bold mb-1">{rev.user}</h4>
                                            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-3">{new Date(rev.createdAt).toLocaleDateString()}</p>
                                            <p className="text-slate-400 text-sm leading-relaxed italic">"{rev.comment}"</p>
                                        </motion.div>
                                    ))}
                                </div>
                            )}

                            <div className="mt-6 bg-slate-900 p-6 md:p-8 rounded-[2rem] border border-white/10">
                                <h3 className="text-lg font-black italic uppercase text-white mb-6">Post a match report</h3>
                                <div className="grid md:grid-cols-2 gap-8">
                                    <div className="space-y-4">
                                        <div className="flex gap-2">
                                            {[1, 2, 3, 4, 5].map((s) => (
                                                <button key={s} aria-label={`${s} star${s > 1 ? 's' : ''}`} onClick={() => setNewReview(prev => ({ ...prev, rating: s }))} className="transition-transform hover:scale-125 focus:outline-none">
                                                    <Star className={`w-9 h-9 ${newReview.rating >= s ? 'text-neon-yellow fill-neon-yellow drop-shadow-[0_0_15px_rgba(255,255,0,0.3)]' : 'text-slate-800'}`} />
                                                </button>
                                            ))}
                                        </div>
                                        <p className="text-xs font-bold text-slate-500 uppercase tracking-widest leading-relaxed">Rate the ground, the lighting and the staff.</p>
                                    </div>
                                    <div className="space-y-4">
                                        <textarea value={newReview.comment} onChange={(e) => setNewReview(prev => ({ ...prev, comment: e.target.value }))} placeholder="Drop your feedback here..." className="w-full bg-slate-950 border border-white/10 rounded-2xl p-5 text-white text-sm focus:border-neon-yellow transition-all h-28 resize-none" />
                                        <button onClick={submitReview} disabled={submittingReview || !newReview.comment.trim()} className={`w-full py-4 rounded-xl font-black uppercase tracking-widest transition-all ${!newReview.comment.trim() ? 'bg-slate-800 text-slate-500 cursor-not-allowed' : 'bg-neon-yellow text-black hover:bg-white hover:shadow-lg'}`}>{submittingReview ? 'Posting...' : <><Send className="w-4 h-4 inline mr-2" /> Submit report</>}</button>
                                    </div>
                                </div>
                            </div>
                        </section>
                    </div>

                    <BookingSummary
                        venueName={venue.name}
                        cover={venue.images?.[0]}
                        selection={{ sport: selectedSport, court: selectedCourtInfo, date: selectedDate, time: selectedTime }}
                        quote={displayQuote}
                        base={baseRate}
                        ready={ready}
                        busy={bookingInProgress}
                        onConfirm={processImmediateBooking}
                        notice={bookingNotice}
                        missingStep={missingStep}
                    />
                </div>
            </main>
            <Footer />
        </div>
    );
}
