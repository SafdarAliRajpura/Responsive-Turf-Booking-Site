import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useParams } from 'react-router-dom';
import {
    MapPin, IndianRupee,
    CheckCircle, Star,
    ChevronDown, ArrowLeft, ArrowRight, MessageSquare, Send, Navigation
} from 'lucide-react';
import VenueMap from '../components/common/VenueMap';
import useNavigation from '../hooks/useNavigation';

// Reuse images
import carbonFibrePattern from '../assets/images/common/carbon-fibre.png';
import { 
    Car, Wifi, Coffee, Zap, 
    Activity, Luggage, ShowerHead, Award
} from 'lucide-react';

import Header from '../components/common/Header';
import Footer from '../components/common/Footer';
import { API_BASE_URL } from '../config';
import { formatBookingDate, getLocalTodayDate, parseTimeToMinutes, quoteRate } from '../utils/bookingPricing';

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
                            courtLookup[label] = { name: c.name, price: Number(c.price) };
                        });
                    } else {
                        // Fallback logic for legacy turfs without court mapping
                        parsedCourts = {};
                        (v.sports || ["Football"]).forEach(s => {
                            const label = `Main Arena (${s}) - ₹${v.price}/hr`;
                            parsedCourts[s] = [label];
                            courtLookup[label] = { name: 'Main Arena', price: Number(v.price) };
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
                        images: (v.images && v.images.length > 0) ? v.images : [v.image || carbonFibrePattern],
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
                            setLastBooking(bookingData);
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

    const isSlotBooked = (t) => selectedCourt && (isSlotPast(t) || isSlotTaken(t));

    const selectedCourtInfo = venue.courtLookup?.[selectedCourt];
    const displayQuote = quoteRate({
        courtPrice: selectedCourtInfo ? selectedCourtInfo.price : venue.price,
        weekendPrice: venue.weekendPrice,
        peakHourPrice: venue.peakHourPrice,
        date: selectedDate,
        time: selectedTime
    });

    return (
        <div className="min-h-screen bg-slate-950 text-white font-sans selection:bg-neon-green selection:text-black flex flex-col relative">

            <AnimatePresence>
                {showPaymentModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
                            onClick={() => setShowPaymentModal(false)}
                        />
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            className="relative bg-slate-900 border border-white/10 p-8 rounded-3xl shadow-2xl max-w-md w-full text-center"
                        >
                            <div className="w-20 h-20 bg-neon-green/10 rounded-full flex items-center justify-center mx-auto mb-6 border border-neon-green/20">
                                <CheckCircle className="w-10 h-10 text-neon-green" />
                            </div>
                            <h2 className="text-2xl font-black italic uppercase text-white mb-2">
                                Match Secured!
                            </h2>
                            <p className="text-slate-400 mb-8 text-sm">Your reservation is confirmed. Get ready to play!</p>
                            {lastBooking && (
                                <div className="bg-white/5 rounded-xl p-4 mb-8 text-left border border-white/5 text-xs space-y-2">
                                    <div className="flex justify-between font-bold"><span>Ground</span><span>{lastBooking.turfName}</span></div>
                                    <div className="flex justify-between"><span>Date</span><span>{lastBooking.date}</span></div>
                                    <div className="flex justify-between"><span>Slot</span><span>{lastBooking.timeSlot.split(' - ')[0]}</span></div>
                                </div>
                            )}
                            <button
                                onClick={() => navigate('/bookings')}
                                className="w-full py-4 bg-neon-green text-black font-black uppercase tracking-wider rounded-xl shadow-[0_0_20px_rgba(57,255,20,0.3)] hover:scale-[1.02] active:scale-[0.98] transition-all"
                            >
                                View My Bookings
                            </button>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            <Header />

            <main className="relative z-10 flex-grow max-w-5xl mx-auto px-6 py-12 w-full">

                {/* Header Section */}
                <div className="mb-12 border-b border-white/10 pb-8">
                    <button onClick={() => navigate(-1)} className="group flex items-center gap-2 mb-6 text-slate-400 hover:text-white transition-colors">
                        <div className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center group-hover:bg-neon-green group-hover:text-black transition-all">
                            <ArrowLeft className="w-4 h-4" />
                        </div>
                        <span className="text-xs font-bold uppercase tracking-wider">Return</span>
                    </button>
                    <h1 className="text-4xl md:text-5xl font-black italic uppercase text-white mb-4 tracking-tighter">{venue.name}</h1>
                    <div className="flex flex-wrap items-center gap-4 text-slate-400 text-sm">
                        <div className="flex items-center gap-2"><MapPin className="w-4 h-4 text-neon-pink" /> {venue.location}</div>
                        <div className="flex items-center gap-2 border-l border-white/10 pl-4"><Star className="w-4 h-4 text-neon-yellow fill-current" /> <span className="font-bold text-white">{venue.rating}</span> <span className="text-xs opacity-50">(Community Score)</span></div>
                    </div>
                </div>

                <div className="max-w-3xl mx-auto space-y-12">
                    {/* Arena Amenities Pill Row */}
                    <div className="flex flex-wrap gap-3 justify-center">
                        {(venue.amenities.length > 0 ? venue.amenities : ['parking', 'wifi', 'showers', 'power_backup']).map(id => {
                            const icons = {
                                parking: { label: 'Parking', icon: Car },
                                wifi: { label: 'Free WiFi', icon: Wifi },
                                showers: { label: 'Showers', icon: ShowerHead },
                                power_backup: { label: 'Power', icon: Zap },
                                canteen: { label: 'Café', icon: Coffee },
                                locker: { label: 'Locker', icon: Luggage },
                                first_aid: { label: 'First Aid', icon: Activity }
                            };
                            const item = icons[id] || { label: id, icon: Award };
                            return (
                                <span key={id} className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/5 rounded-full text-[10px] font-bold uppercase tracking-widest text-slate-400">
                                    <item.icon className="w-4 h-4 text-neon-blue" />
                                    {item.label}
                                </span>
                            );
                        })}
                    </div>

                    <div className="text-center space-y-6">
                        <h2 className="text-2xl font-black italic uppercase text-white tracking-widest">Arena Overview</h2>
                        <p className="text-slate-400 leading-relaxed font-medium text-lg">
                            {venue.description}
                        </p>
                    </div>

                {/* Unified Booking Panel */}
                <div className="bg-slate-900 border border-white/10 rounded-[2.5rem] p-8 md:p-12 shadow-2xl relative overflow-hidden mb-16">
                    {/* Decorative Background Pattern */}
                    <div className="absolute top-0 right-0 w-64 h-64 bg-neon-green/5 rounded-full blur-[100px] pointer-events-none" />
                    
                    <div className="max-w-3xl mx-auto space-y-10">
                        {/* Highlights */}
                        <div className="flex flex-wrap gap-4 justify-center">
                            {venue.sports?.map(s => (
                                <span key={s} className="px-4 py-2 bg-white/5 border border-white/10 rounded-full text-[10px] font-black uppercase tracking-widest text-slate-300">{s} Certified</span>
                            ))}
                        </div>

                        {/* Config Selectors */}
                        <div className="grid md:grid-cols-2 gap-8">
                            <div className="space-y-4">
                                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-neon-blue ml-1">Choose Sport</label>
                                <div className="relative">
                                    <select value={selectedSport} onChange={(e) => { setSelectedSport(e.target.value); setSelectedCourt(''); }} className="w-full bg-slate-950 border border-white/10 rounded-2xl px-6 py-4 text-white font-bold appearance-none focus:border-neon-blue transition-colors">
                                        {venue.sports?.map((s) => <option key={s} value={s}>{s}</option>)}
                                    </select>
                                    <ChevronDown className="absolute right-5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                                </div>
                            </div>
                            <div className="space-y-4">
                                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-neon-pink ml-1">Select Date</label>
                                <input type="date" value={selectedDate} min={getLocalTodayDate()} onChange={(e) => { setSelectedDate(e.target.value); setSelectedTime(null); }} className="w-full bg-slate-950 border border-white/10 rounded-2xl px-6 py-4 text-white font-bold tracking-widest focus:border-neon-pink transition-colors appearance-none [&::-webkit-calendar-picker-indicator]:invert" />
                            </div>
                        </div>

                        <div className="space-y-4">
                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-neon-green ml-1">Pick Arena / Court</label>
                            <div className="relative">
                                <select value={selectedCourt} onChange={(e) => { setSelectedCourt(e.target.value); setSelectedTime(null); }} className="w-full bg-slate-950 border border-white/10 rounded-2xl px-6 py-4 text-white font-bold appearance-none focus:border-neon-green transition-colors">
                                    <option value="">Choose your preferred ground...</option>
                                    {venue.courts[selectedSport]?.map((c) => <option key={c} value={c}>{c}</option>)}
                                </select>
                                <ChevronDown className="absolute right-5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                            </div>
                        </div>

                        <div className="space-y-4">
                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 ml-1">Available Matches</label>
                            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
                                {times.map((t, i) => {
                                    const booked = isSlotBooked(t);
                                    return (
                                        <button key={i} disabled={booked || !selectedCourt} onClick={() => setSelectedTime(t)} title={booked ? (isSlotTaken(t) ? 'Already booked' : 'This time has passed') : undefined} className={`py-4 rounded-2xl border text-xs font-black transition-all ${booked ? 'bg-slate-900 border-red-500/30 text-red-500/30 cursor-not-allowed line-through' : !selectedCourt ? 'bg-slate-950/50 border-white/5 text-slate-600 cursor-not-allowed' : selectedTime === t ? 'bg-neon-green text-black border-neon-green shadow-lg scale-105' : 'bg-slate-950 border-white/10 text-slate-400 hover:border-white/30 hover:text-white'}`}>
                                            {booked ? (isSlotTaken(t) ? 'FULL' : 'PAST') : t}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Summary & Confirm Block */}
                        <div className="pt-10 border-t border-white/5">
                            <div className="flex flex-col md:flex-row items-center justify-between gap-8">
                                <div className="text-center md:text-left">
                                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">Total Fee</p>
                                    <h4 className="text-4xl font-black text-white italic flex items-center gap-2 justify-center md:justify-start">
                                        <IndianRupee className="w-8 h-8 text-neon-green" />
                                        {displayQuote.amount}
                                    </h4>
                                    {(displayQuote.isWeekend || displayQuote.isPeak) && (
                                        <p className="mt-1 text-[10px] font-black uppercase tracking-widest text-neon-yellow">
                                            {[displayQuote.isWeekend && 'Weekend rate', displayQuote.isPeak && 'Peak-hour rate (6–10 PM)'].filter(Boolean).join(' · ')}
                                        </p>
                                    )}
                                </div>
                                <div className="w-full md:w-auto">
                                    <button
                                        onClick={processImmediateBooking}
                                        disabled={!selectedTime || !selectedCourt || bookingInProgress}
                                        className={`w-full px-12 py-5 rounded-2xl font-black uppercase tracking-widest transition-all text-sm flex items-center justify-center gap-3 ${!selectedTime || !selectedCourt ? 'bg-slate-800 text-slate-500 cursor-not-allowed opacity-50' : 'bg-white text-black hover:bg-neon-green hover:shadow-[0_0_30px_rgba(57,255,20,0.3)] group/btn active:scale-95'}`}
                                    >
                                        {bookingInProgress ? (
                                            <div className="w-5 h-5 border-3 border-black/20 border-t-black rounded-full animate-spin" />
                                        ) : (
                                            <>
                                                Confirm & Secure <ArrowRight className="w-5 h-5 group-hover/btn:translate-x-1 transition-transform" />
                                            </>
                                        )}
                                    </button>
                                    <div className="mt-4 flex items-center justify-between px-2 opacity-40">
                                        <div className="flex items-center gap-1.5 text-[8px] font-black uppercase tracking-widest text-slate-400">
                                            <Zap className="w-3 h-3 text-neon-yellow" fill="currentColor" /> Instant
                                        </div>
                                        <div className="flex items-center gap-1.5 text-[8px] font-black uppercase tracking-widest text-slate-400">
                                            <div className="w-1.5 h-1.5 rounded-full bg-neon-green" /> Secure
                                        </div>
                                    </div>
                                </div>
                            </div>
                            {bookingNotice && (
                                <div role="status" className={`mt-6 rounded-2xl border px-5 py-4 text-sm font-bold ${bookingNotice.type === 'error' ? 'border-red-500/30 bg-red-500/10 text-red-300' : 'border-neon-yellow/30 bg-neon-yellow/10 text-neon-yellow'}`}>
                                    {bookingNotice.message}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
                </div>
                {/* Location Section */}
                <div className="mb-16">
                    <h2 className="text-3xl font-black italic uppercase text-white tracking-tighter flex items-center gap-3 mb-8">
                        <MapPin className="w-8 h-8 text-neon-pink" /> Turf <span className="text-neon-pink">Location</span>
                    </h2>
                    <div className="bg-slate-900 border border-white/10 rounded-[2.5rem] p-8 space-y-6">
                        {/* Notification banner */}
                        {navNotification && (
                            <div className="flex items-center gap-3 px-4 py-3 bg-neon-blue/10 border border-neon-blue/30 rounded-xl text-neon-blue text-sm font-bold">
                                <Navigation className="w-4 h-4 shrink-0" />
                                {navNotification}
                            </div>
                        )}
                        {/* Error banner */}
                        {navError && (
                            <div className="flex items-center gap-3 px-4 py-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm font-bold">
                                {navError}
                            </div>
                        )}
                        {/* Map */}
                        <VenueMap coordinates={venue.coordinates} />
                        {/* Navigation button */}
                        {venue.coordinates && venue.coordinates.lat !== 0 && (
                            <button
                                onClick={() => startNavigation(venue.coordinates)}
                                disabled={navLoading}
                                className="flex items-center gap-3 px-6 py-3 bg-neon-blue/10 border border-neon-blue/30 text-neon-blue font-black uppercase tracking-widest text-sm rounded-xl hover:bg-neon-blue hover:text-black transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {navLoading ? (
                                    <><div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" /> Getting Location...</>
                                ) : (
                                    <><Navigation className="w-4 h-4" /> Start Navigation</>
                                )}
                            </button>
                        )}
                    </div>
                </div>

                {/* Reviews Section */}
                <div className="mt-20">
                    <div className="flex items-center justify-between mb-10">
                        <h2 className="text-3xl font-black italic uppercase text-white tracking-tighter flex items-center gap-3">
                            <MessageSquare className="w-8 h-8 text-neon-blue" /> Athlete <span className="text-neon-blue">Feedback</span>
                        </h2>
                        <div className="px-4 py-2 bg-white/5 border border-white/10 rounded-full text-[10px] font-black uppercase tracking-widest text-slate-400">
                            {reviews.length} Feedbacks
                        </div>
                    </div>

                    <div className="grid lg:grid-cols-12 gap-12">
                        <div className="lg:col-span-12 space-y-4">
                            {reviews.length === 0 ? (
                                <div className="text-center py-20 bg-slate-900/50 rounded-[2.5rem] border border-white/5 border-dashed">
                                    <Star className="w-12 h-12 text-slate-800 mx-auto mb-4" />
                                    <p className="text-slate-500 font-bold uppercase text-xs tracking-widest">No match feedback yet</p>
                                </div>
                            ) : (
                                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {reviews.map((rev) => (
                                        <motion.div key={rev._id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-slate-900/50 p-8 rounded-3xl border border-white/5 hover:border-white/10 transition-all">
                                            <div className="flex justify-between items-start mb-6">
                                                <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-neon-blue font-black border border-white/10">{rev.user.charAt(0)}</div>
                                                <div className="flex items-center gap-1 bg-black/30 px-3 py-1 rounded-full text-[10px] font-black text-neon-yellow">★ {rev.rating}</div>
                                            </div>
                                            <h4 className="text-white font-bold mb-1">{rev.user}</h4>
                                            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-4">{new Date(rev.createdAt).toLocaleDateString()}</p>
                                            <p className="text-slate-400 text-sm leading-relaxed italic">"{rev.comment}"</p>
                                        </motion.div>
                                    ))}
                                </div>
                            )}
                        </div>
                        
                        {/* Floating Add Review Box */}
                        <div className="lg:col-span-12 mt-12 bg-slate-900 p-10 rounded-[2.5rem] border border-white/10">
                            <h3 className="text-xl font-black italic uppercase text-white mb-8">Post Match Report</h3>
                            <div className="grid md:grid-cols-2 gap-10">
                                <div className="space-y-6">
                                    <div className="flex gap-3">
                                        {[1, 2, 3, 4, 5].map((s) => (
                                            <button key={s} onClick={() => setNewReview(prev => ({ ...prev, rating: s }))} className="transition-transform hover:scale-125 focus:outline-none">
                                                <Star className={`w-10 h-10 ${newReview.rating >= s ? 'text-neon-yellow fill-neon-yellow drop-shadow-[0_0_15px_rgba(255,255,0,0.3)]' : 'text-slate-800'}`} />
                                            </button>
                                        ))}
                                    </div>
                                    <p className="text-xs font-bold text-slate-500 uppercase tracking-widest leading-relaxed">Rate your ground experience, lighting conditions, and staff behavior.</p>
                                </div>
                                <div className="space-y-4">
                                    <textarea value={newReview.comment} onChange={(e) => setNewReview(prev => ({ ...prev, comment: e.target.value }))} placeholder="Drop your feedback here..." className="w-full bg-slate-950 border border-white/10 rounded-2xl p-6 text-white text-sm focus:border-neon-yellow transition-all h-32 resize-none" />
                                    <button onClick={submitReview} disabled={submittingReview || !newReview.comment.trim()} className={`w-full py-4 rounded-xl font-black uppercase tracking-widest transition-all ${!newReview.comment.trim() ? 'bg-slate-800 text-slate-500 cursor-not-allowed' : 'bg-neon-yellow text-black hover:bg-white hover:shadow-lg'}`}>{submittingReview ? 'POSTING...' : <><Send className="w-4 h-4 inline mr-2" /> SUBMIT REPORT</>}</button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

            </main>
            <Footer />
        </div>
    );
}
