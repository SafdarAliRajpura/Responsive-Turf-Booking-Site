import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, Plus, MapPin, Calendar, Users, IndianRupee, Clock, X, Trash2, Edit, CheckCircle, Upload, Image as ImageIcon, Loader2, User as UserIcon, AlertTriangle, Ban, GitBranch, Crown } from 'lucide-react';
import Toast from '../../../components/ui/Toast';
import apiClient from '../../../utils/apiClient';
import { compressImage } from '../../../utils/imageCompress';
import BracketManager from '../components/BracketManager';
import { hasDraw } from '../../tournaments/bracketUtils';

const shownStatus = (t) => t.computedStatus || t.status;

const TournamentCard = ({ tournament, onEdit, onDelete, onCancel, index, onViewRoster, onBracket }) => (
    <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.1 }}
        className="group bg-slate-900 border border-white/5 rounded-3xl overflow-hidden hover:border-neon-purple/50 transition-all duration-500 hover:shadow-[0_0_40px_rgba(168,85,247,0.15)]"
    >
        <div className="relative h-48">
            <div className="absolute inset-0 bg-slate-900/40 group-hover:bg-transparent transition-colors z-10" />
            <img 
                src={tournament.image || 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&q=80'} 
                alt={tournament.name} 
                className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-1000" 
            />
            <div className="absolute top-4 left-4 z-20">
                <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest backdrop-blur-md border ${
                    shownStatus(tournament) === 'Upcoming' ? 'bg-neon-blue/20 text-neon-blue border-neon-blue/30' :
                    shownStatus(tournament) === 'Ongoing' ? 'bg-neon-green/20 text-neon-green border-neon-green/30' :
                    shownStatus(tournament) === 'Cancelled' ? 'bg-red-500/20 text-red-300 border-red-500/30' :
                    'bg-slate-500/20 text-slate-300 border-slate-500/30'
                }`}>
                    {shownStatus(tournament) === 'Ongoing' ? 'Live' : shownStatus(tournament)}
                </span>
            </div>
            <div className="absolute bottom-4 left-4 z-20">
                <div className="flex items-center gap-1 bg-black/60 backdrop-blur-md px-3 py-1 rounded-lg border border-white/10">
                    <Trophy className="w-3 h-3 text-neon-yellow" />
                    <span className="text-white font-black text-xs">₹{tournament.prizePool.toLocaleString()}</span>
                </div>
            </div>
        </div>

        <div className="p-6">
            <h3 className="text-xl font-black text-white mb-2 uppercase italic tracking-tighter group-hover:text-neon-purple transition-colors truncate">
                {tournament.name}
            </h3>
            
            <div className="space-y-3 mb-6">
                {tournament.bracket?.champion?.name && (
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-neon-yellow/10 border border-neon-yellow/30 text-sm">
                        <Crown className="w-4 h-4 text-neon-yellow shrink-0" />
                        <span className="text-slate-400 shrink-0">Champions</span>
                        <span className="font-black text-white truncate">{tournament.bracket.champion.name}</span>
                    </div>
                )}
                <div className="flex items-center gap-2 text-slate-400 text-sm">
                    <MapPin className="w-4 h-4 text-neon-purple flex-shrink-0" />
                    <span className="truncate">{tournament.location}</span>
                </div>
                <div className="space-y-4 mb-6">
                    <div className="flex items-center justify-between text-xs font-black uppercase tracking-widest text-slate-500">
                        <span>Squad Occupancy</span>
                        <span className="text-white">{tournament.registeredTeams || 0} / {tournament.totalSlots} JOINED</span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-2">
                        <span>Team Format</span>
                        <span className="text-neon-green">{tournament.teamSize || 5} VS {tournament.teamSize || 5}</span>
                    </div>
                    <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                        <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${((tournament.registeredTeams || 0) / tournament.totalSlots) * 100}%` }}
                            className="h-full bg-neon-blue rounded-full shadow-[0_0_10px_rgba(0,243,255,0.5)]"
                        />
                    </div>
                </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-white/5">
                <div className="flex gap-2">
                    <button 
                        onClick={() => onViewRoster(tournament)}
                        className="flex items-center gap-2 px-3 py-1.5 bg-white/5 hover:bg-neon-purple/20 text-slate-400 hover:text-neon-purple rounded-xl transition-all text-[10px] font-black uppercase tracking-widest border border-white/5"
                    >
                        <Users className="w-3.5 h-3.5" /> Roster
                    </button>
                    {shownStatus(tournament) !== 'Cancelled' && (
                        <button
                            onClick={() => onBracket(tournament)}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl transition-all text-[10px] font-black uppercase tracking-widest border ${hasDraw(tournament)
                                ? 'bg-neon-purple/15 text-neon-purple border-neon-purple/30 hover:bg-neon-purple/25'
                                : 'bg-white/5 text-slate-400 hover:text-neon-purple hover:bg-neon-purple/20 border-white/5'}`}
                        >
                            <GitBranch className="w-3.5 h-3.5" /> {hasDraw(tournament) ? 'Bracket' : 'Draw'}
                        </button>
                    )}
                </div>
                <div className="flex gap-2">
                    {shownStatus(tournament) !== 'Cancelled' && (
                        <button
                            onClick={() => onEdit(tournament)}
                            title="Edit tournament"
                            aria-label="Edit tournament"
                            className="p-2 hover:bg-neon-blue/10 rounded-xl text-slate-400 hover:text-neon-blue transition-all"
                        >
                            <Edit className="w-4 h-4" />
                        </button>
                    )}
                    {!['Cancelled', 'Completed'].includes(shownStatus(tournament)) && (
                        <button
                            onClick={() => onCancel(tournament)}
                            title="Cancel tournament and refund teams"
                            aria-label="Cancel tournament"
                            className="p-2 hover:bg-orange-500/10 rounded-xl text-slate-400 hover:text-orange-400 transition-all"
                        >
                            <Ban className="w-4 h-4" />
                        </button>
                    )}
                    <button
                        onClick={() => onDelete(tournament)}
                        title="Delete tournament"
                        aria-label="Delete tournament"
                        className="p-2 hover:bg-red-500/10 rounded-xl text-slate-400 hover:text-red-500 transition-all"
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
    </motion.div>
);

export default function Tournaments() {
    const [tournaments, setTournaments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [rosterModalOpen, setRosterModalOpen] = useState(false);
    const [registrations, setRegistrations] = useState([]);
    const [selectedTournament, setSelectedTournament] = useState(null);
    const [isLoadingRoster, setIsLoadingRoster] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [tournamentToDelete, setTournamentToDelete] = useState(null);
    // 'delete' = remove a tournament nobody has entered; 'cancel' = call it off and refund the teams
    const [removeMode, setRemoveMode] = useState('delete');
    const [cancelReason, setCancelReason] = useState('');
    const [toast, setToast] = useState({ message: null, type: 'info' });
    const [bracketFor, setBracketFor] = useState(null);
    const closeBracket = useCallback(() => setBracketFor(null), []);
    // Keep the cards in step with what the bracket screen saved
    const bracketChanged = useCallback((next) => {
        setTournaments((list) => list.map((x) => (x._id === next._id ? { ...x, ...next } : x)));
    }, []);
    
    const initialFormState = {
        name: '', description: '', category: '', location: '',
        date: '', time: '', entryFee: '', prizePool: '', totalSlots: '',
        teamSize: 5, minPlayers: 5, maxPlayers: 11,
        status: 'Upcoming', image: ''
    };
    const [formData, setFormData] = useState(initialFormState);
    const [myVenues, setMyVenues] = useState([]);
    const [availableSports, setAvailableSports] = useState([]);

    const user = JSON.parse(localStorage.getItem('user') || '{}');

    const fetchMyTournaments = async () => {
        try {
            const userString = localStorage.getItem('user');
            if (!userString) return;
            const user = JSON.parse(userString);
            const res = await apiClient.get(`/tournaments?owner=${user.id || user._id}`);
            if (res.data.success) {
                setTournaments(res.data.data);
            }
        } catch (err) {
            console.error("Fetch Tournaments Error:", err);
            setToast({ message: "Network synchronization failed", type: "error" });
        } finally {
            setLoading(false);
        }
    };

    const fetchMyVenues = async () => {
        try {
            const res = await apiClient.get(`/venues?owner=${user.id || user._id}`);
            if (res.data.success) {
                setMyVenues(res.data.data);
            }
        } catch (err) {
            console.error("Fetch venues error:", err);
        }
    };

    useEffect(() => {
        fetchMyTournaments();
        fetchMyVenues();
    }, []);

    const openCreateModal = () => {
        setIsEditing(false);
        setEditingId(null);
        setFormData(initialFormState);
        setIsModalOpen(true);
    };

    const openEditModal = (tournament) => {
        setIsEditing(true);
        setEditingId(tournament._id);
        
        // Populate available sports based on existing location
        const venue = myVenues.find(v => v.name === tournament.location);
        if (venue) {
            setAvailableSports(venue.sports || []);
        }

        setFormData({
            name: tournament.name,
            description: tournament.description,
            category: tournament.category,
            location: tournament.location,
            date: tournament.date,
            time: tournament.time,
            entryFee: tournament.entryFee,
            prizePool: tournament.prizePool,
            totalSlots: tournament.totalSlots,
            teamSize: tournament.teamSize || 5,
            minPlayers: tournament.minPlayers,
            maxPlayers: tournament.maxPlayers,
            status: tournament.status,
            image: tournament.image
        });
        setIsModalOpen(true);
    };

    const handleVenueChange = (e) => {
        const venueName = e.target.value;
        const venue = myVenues.find(v => v.name === venueName);
        
        if (venue) {
            setFormData({ 
                ...formData, 
                location: venueName, 
                category: venue.sports && venue.sports.length > 0 ? venue.sports[0] : '' 
            });
            setAvailableSports(venue.sports || []);
        } else {
            setFormData({ ...formData, location: venueName, category: '' });
            setAvailableSports([]);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            const url = isEditing ? `/tournaments/${editingId}` : '/tournaments';
            const method = isEditing ? 'patch' : 'post';
            
            const res = await apiClient[method](url, formData);
            
            if (res.data.success) {
                setToast({ 
                    message: isEditing ? "Blueprint Modified Successfully" : "Championship Live!", 
                    type: "success" 
                });
                setIsModalOpen(false);
                fetchMyTournaments();
            }
        } catch (err) {
            console.error("Submission Error:", err);
            setToast({ message: "Transmission Error: Deployment failed", type: "error" });
        } finally {
            setIsSubmitting(false);
        }
    };

    const openRemoveModal = (tournament, mode) => {
        setTournamentToDelete(tournament);
        setCancelReason('');
        // Teams have entered: deleting isn't allowed, cancelling (with refunds) is
        const hasTeams = Number(tournament.registeredTeams || 0) > 0 && shownStatus(tournament) !== 'Cancelled';
        setRemoveMode(mode === 'cancel' || hasTeams ? 'cancel' : 'delete');
        setIsDeleteModalOpen(true);
    };

    const confirmDelete = async () => {
        if (!tournamentToDelete) return;
        setIsSubmitting(true);
        try {
            const res = await apiClient.delete(`/tournaments/${tournamentToDelete._id}`);
            if (res.data.success) {
                setToast({ message: `${tournamentToDelete.name} was deleted.`, type: "success" });
                setIsDeleteModalOpen(false);
                fetchMyTournaments();
            }
        } catch (err) {
            if (err.response?.data?.code === 'HAS_TEAMS') {
                // Someone entered since the list loaded: offer the cancel-and-refund route instead
                setRemoveMode('cancel');
                fetchMyTournaments();
            }
            setToast({ message: err.response?.data?.message || "Couldn't delete the tournament. Please try again.", type: "error" });
        } finally {
            setIsSubmitting(false);
        }
    };

    const confirmCancel = async () => {
        if (!tournamentToDelete) return;
        setIsSubmitting(true);
        try {
            const res = await apiClient.post(`/tournaments/${tournamentToDelete._id}/cancel`, { reason: cancelReason.trim() || undefined });
            if (res.data.success) {
                setToast({ message: res.data.message || `${tournamentToDelete.name} is cancelled.`, type: "success" });
                setIsDeleteModalOpen(false);
                fetchMyTournaments();
            }
        } catch (err) {
            setToast({ message: err.response?.data?.message || "Couldn't cancel the tournament. Please try again.", type: "error" });
            fetchMyTournaments();
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = (tournament) => openRemoveModal(tournament, 'delete');
    const handleCancel = (tournament) => openRemoveModal(tournament, 'cancel');

    const handleImageUpload = async (e) => {
        const file = e.target.files[0];
        e.target.value = '';
        if (!file) return;
        try {
            const image = await compressImage(file);
            setFormData(prev => ({ ...prev, image }));
        } catch (err) {
            setToast({ message: "That photo couldn't be read. Please try a different one.", type: 'error' });
        }
    };

    const handleViewRoster = async (tournament) => {
        setSelectedTournament(tournament);
        setRosterModalOpen(true);
        setIsLoadingRoster(true);
        try {
            const res = await apiClient.get(`/tournaments/${tournament._id}/registrations`);
            if (res.data.success) {
                setRegistrations(res.data.data);
            }
        } catch (err) {
            console.error("Fetch roster error:", err);
            setToast({ message: "Failed to load roster intel.", type: "error" });
        } finally {
            setIsLoadingRoster(false);
        }
    };

    return (
        <div className="space-y-8 pb-12">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black text-white italic tracking-tighter uppercase">CHAMPIONSHIPS <span className="text-neon-purple text-2xl">LAB</span></h1>
                    <p className="text-slate-400 font-medium tracking-tight">Engineer and manage elite sports tournaments.</p>
                </div>
                <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={openCreateModal}
                    className="bg-neon-purple text-white px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(168,85,247,0.3)] hover:bg-white hover:text-black transition-all"
                >
                    <Plus className="w-5 h-5" /> Design Tournament
                </motion.button>
            </div>

            {loading ? (
                <div className="h-64 flex flex-col items-center justify-center gap-4">
                    <Loader2 className="w-10 h-10 text-neon-purple animate-spin" />
                    <p className="text-xs font-black text-slate-500 uppercase tracking-[0.3em] animate-pulse">Syncing Arena Matrix...</p>
                </div>
            ) : tournaments.length === 0 ? (
                <div className="py-24 text-center bg-slate-900/50 border border-white/5 rounded-[2.5rem] backdrop-blur-sm">
                    <div className="w-20 h-20 bg-white/5 rounded-3xl mx-auto mb-6 flex items-center justify-center border border-white/5">
                        <Trophy className="w-10 h-10 text-slate-700" />
                    </div>
                    <h3 className="text-xl font-bold text-white mb-2 uppercase italic tracking-tighter">No Active Campaigns</h3>
                    <p className="text-slate-500 max-w-sm mx-auto text-sm font-medium">Click 'Design Tournament' to launch your first championship onto the Arena Pro network.</p>
                </div>
            ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {tournaments.map((t, i) => (
                        <TournamentCard 
                            key={t._id} 
                            tournament={t} 
                            index={i} 
                            onDelete={handleDelete}
                            onCancel={handleCancel}
                            onEdit={openEditModal} 
                            onViewRoster={handleViewRoster}
                            onBracket={setBracketFor}
                        />
                    ))}
                </div>
            )}

            {/* Premium Create/Edit Modal */}
            <AnimatePresence>
                {isModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div 
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-slate-950/90 backdrop-blur-md" 
                            onClick={() => setIsModalOpen(false)}
                        />
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0, y: 40 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 40 }}
                            className="relative bg-slate-900 border border-white/10 rounded-[2.5rem] w-full max-w-2xl p-8 md:p-10 shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto custom-scrollbar"
                            onClick={e => e.stopPropagation()}
                        >
                            <div className="absolute top-0 right-0 w-32 h-32 bg-neon-purple/20 rounded-bl-[100%] pointer-events-none blur-3xl" />
                            
                            <div className="flex justify-between items-center mb-10 relative z-10">
                                <div>
                                    <h2 className="text-3xl font-black text-white italic tracking-tighter uppercase">
                                        {isEditing ? 'Modify' : 'Campaign'} <span className="text-neon-purple">Blueprint</span>
                                    </h2>
                                    <p className="text-slate-400 text-sm font-medium">{isEditing ? 'Update the parameters of your active tournament.' : 'Define the parameters for your next elite tournament.'}</p>
                                </div>
                                <button onClick={() => setIsModalOpen(false)} className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-slate-500 hover:text-white transition-all border border-white/5">
                                    <X className="w-6 h-6" />
                                </button>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-6 relative z-10">
                                <div className="grid md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] ml-1">Championship Name</label>
                                        <input 
                                            type="text" required value={formData.name}
                                            onChange={e => setFormData({...formData, name: e.target.value})}
                                            placeholder="SUPER LEAGUE 2026"
                                            className="w-full bg-slate-950 border border-white/10 rounded-2xl px-5 py-4 text-white placeholder-slate-700 outline-none focus:border-neon-purple/50 transition-all font-bold italic uppercase tracking-tighter"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] ml-1">Host Stadium / Venue</label>
                                        <select 
                                            required value={formData.location}
                                            onChange={handleVenueChange}
                                            className="w-full bg-slate-950 border border-white/10 rounded-2xl px-5 py-4 text-white outline-none focus:border-neon-purple/50 transition-all font-bold"
                                        >
                                            <option value="">Select a Venue</option>
                                            {myVenues.map(v => (
                                                <option key={v._id} value={v.name}>{v.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] ml-1">Sport Discipline</label>
                                        <select 
                                            value={formData.category}
                                            onChange={e => setFormData({...formData, category: e.target.value})}
                                            className="w-full bg-slate-950 border border-white/10 rounded-2xl px-5 py-4 text-white outline-none focus:border-neon-purple/50 transition-all font-bold"
                                            disabled={availableSports.length === 0}
                                        >
                                            <option value="">{availableSports.length === 0 ? 'Select Venue First' : 'Select Sport'}</option>
                                            {availableSports.map(s => (
                                                <option key={s} value={s}>{s}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] ml-1">Campaign Brief</label>
                                    <textarea 
                                        required value={formData.description}
                                        onChange={e => setFormData({...formData, description: e.target.value})}
                                        placeholder="Experience the peak of local competition..."
                                        className="w-full bg-slate-950 border border-white/10 rounded-2xl px-5 py-4 text-white placeholder-slate-700 outline-none focus:border-neon-purple/50 transition-all h-24 resize-none"
                                    />
                                </div>

                                <div className="grid md:grid-cols-3 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] ml-1">Team Size</label>
                                        <input 
                                            type="number" required value={formData.teamSize}
                                            onChange={e => setFormData({...formData, teamSize: e.target.value})}
                                            placeholder="5"
                                            className="w-full bg-slate-950 border border-white/10 rounded-2xl px-5 py-4 text-white placeholder-slate-700 outline-none focus:border-neon-purple/50 transition-all font-black"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] ml-1">Min Players</label>
                                        <input 
                                            type="number" required value={formData.minPlayers}
                                            onChange={e => setFormData({...formData, minPlayers: e.target.value})}
                                            placeholder="5"
                                            className="w-full bg-slate-950 border border-white/10 rounded-2xl px-5 py-4 text-white placeholder-slate-700 outline-none focus:border-neon-purple/50 transition-all font-black"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] ml-1">Max Players</label>
                                        <input 
                                            type="number" required value={formData.maxPlayers}
                                            onChange={e => setFormData({...formData, maxPlayers: e.target.value})}
                                            placeholder="11"
                                            className="w-full bg-slate-950 border border-white/10 rounded-2xl px-5 py-4 text-white placeholder-slate-700 outline-none focus:border-neon-purple/50 transition-all font-black"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] ml-1">Visual Asset (Banner)</label>
                                    <div className="relative group/upload h-[60px]">
                                        <input 
                                            type="file" 
                                            accept="image/*"
                                            onChange={handleImageUpload}
                                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                                        />
                                        <div className={`w-full h-full border border-dashed rounded-2xl flex items-center px-4 transition-all ${
                                            formData.image ? 'border-neon-purple/50 bg-neon-purple/5' : 'border-white/10 hover:border-white/20 bg-slate-950'
                                        }`}>
                                            {formData.image ? (
                                                <div className="flex items-center gap-3 w-full h-full">
                                                    <div className="w-8 h-8 rounded-lg overflow-hidden border border-white/10 bg-black flex-shrink-0">
                                                        <img src={formData.image} alt="Preview" className="w-full h-full object-cover" />
                                                    </div>
                                                    <p className="text-neon-purple text-[10px] font-black uppercase tracking-widest truncate">Asset Loaded ✓</p>
                                                </div>
                                            ) : (
                                                <>
                                                    <Upload className="w-4 h-4 text-slate-500 mr-2" />
                                                    <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest">Upload Media</p>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                    <div className="col-span-2 space-y-2">
                                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] ml-1">Launch Date</label>
                                        <input 
                                            type="date" required value={formData.date}
                                            onChange={e => setFormData({...formData, date: e.target.value})}
                                            className="w-full bg-slate-950 border border-white/10 rounded-2xl px-4 py-4 text-white text-sm outline-none focus:border-neon-purple/50 [color-scheme:dark]"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] ml-1">Kickoff</label>
                                        <input 
                                            type="time" required value={formData.time}
                                            onChange={e => setFormData({...formData, time: e.target.value})}
                                            className="w-full bg-slate-950 border border-white/10 rounded-2xl px-4 py-4 text-white text-sm outline-none focus:border-neon-purple/50 [color-scheme:dark]"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] ml-1">Max Slots</label>
                                        <input 
                                            type="number" required value={formData.totalSlots}
                                            onChange={e => setFormData({...formData, totalSlots: e.target.value})}
                                            placeholder="16"
                                            className="w-full bg-slate-950 border border-white/10 rounded-2xl px-4 py-4 text-neon-green font-black outline-none focus:border-neon-green/50 text-center"
                                        />
                                    </div>
                                </div>

                                <div className="grid md:grid-cols-2 gap-6 bg-white/5 p-5 rounded-[1.5rem] border border-white/5">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-neon-yellow uppercase tracking-[0.2em] ml-1">Entry Bounty (₹)</label>
                                        <input 
                                            type="number" required value={formData.entryFee}
                                            onChange={e => setFormData({...formData, entryFee: e.target.value})}
                                            placeholder="500"
                                            className="w-full bg-slate-900 border border-white/10 rounded-2xl px-5 py-4 text-white outline-none focus:border-neon-yellow/50 transition-all font-black"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-neon-purple uppercase tracking-[0.2em] ml-1">Total Prize Pool (₹)</label>
                                        <input 
                                            type="number" required value={formData.prizePool}
                                            onChange={e => setFormData({...formData, prizePool: e.target.value})}
                                            placeholder="10000"
                                            className="w-full bg-slate-900 border border-white/10 rounded-2xl px-5 py-4 text-white outline-none focus:border-neon-purple/50 transition-all font-black"
                                        />
                                    </div>
                                </div>

                                <button 
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="w-full py-5 bg-neon-purple text-white font-black uppercase tracking-[0.3em] text-xs rounded-2xl shadow-2xl shadow-neon-purple/30 hover:bg-white hover:text-black disabled:bg-slate-800 disabled:text-slate-500 transition-all group overflow-hidden relative"
                                >
                                    <span className="relative z-10 flex items-center justify-center gap-3">
                                        {isSubmitting ? (
                                            <><Loader2 className="w-4 h-4 animate-spin" /> SYNCHRONIZING...</>
                                        ) : (
                                            <>{isEditing ? 'COMMIT MODIFICATIONS' : 'DEPLOY CHAMPIONSHIP'} <Trophy className="w-4 h-4" /></>
                                        )}
                                    </span>
                                </button>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Roster / Registrations Modal */}
            <AnimatePresence>
                {rosterModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div 
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-slate-950/90 backdrop-blur-md" 
                            onClick={() => setRosterModalOpen(false)}
                        />
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="relative bg-slate-900 border border-white/10 rounded-[2.5rem] w-full max-w-4xl p-8 shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto custom-scrollbar"
                            onClick={e => e.stopPropagation()}
                        >
                            <div className="flex justify-between items-center mb-8">
                                <div>
                                    <h2 className="text-3xl font-black text-white italic tracking-tighter uppercase">
                                        ROSTER <span className="text-neon-purple">INTEL</span>
                                    </h2>
                                    <p className="text-slate-400 text-sm font-bold uppercase tracking-widest">{selectedTournament?.name} • Registrations</p>
                                </div>
                                <button onClick={() => setRosterModalOpen(false)} className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-slate-500 hover:text-white transition-all border border-white/5">
                                    <X className="w-6 h-6" />
                                </button>
                            </div>

                            {isLoadingRoster ? (
                                <div className="py-20 text-center">
                                    <Loader2 className="w-10 h-10 text-neon-purple animate-spin mx-auto mb-4" />
                                    <p className="text-xs font-black text-slate-500 uppercase tracking-widest animate-pulse">Decrypting Team Ledger...</p>
                                </div>
                            ) : registrations.length === 0 ? (
                                <div className="py-20 text-center bg-white/5 rounded-3xl border border-dashed border-white/10">
                                    <Users className="w-12 h-12 text-slate-700 mx-auto mb-4" />
                                    <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">No squads have joined this campaign yet.</p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    <div className="grid grid-cols-5 px-6 pb-2 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                                        <div className="col-span-2">Team & Captain</div>
                                        <div>Contact</div>
                                        <div>Squad Size</div>
                                        <div className="text-right">Roster Status</div>
                                    </div>
                                    {registrations.map((reg, idx) => (
                                        <div key={reg._id} className="bg-white/5 border border-white/5 rounded-2xl p-6 hover:border-neon-purple/30 transition-all group">
                                            <div className="grid grid-cols-5 items-center gap-4">
                                                <div className="col-span-2 flex items-center gap-4">
                                                    <div className="w-12 h-12 rounded-xl bg-slate-950 flex flex-col items-center justify-center border border-white/10 text-white font-black text-xs">
                                                        #{idx + 1}
                                                    </div>
                                                    <div>
                                                        <h4 className="font-black text-white uppercase italic tracking-tighter group-hover:text-neon-purple transition-colors">{reg.teamName}</h4>
                                                        <p className="text-xs text-slate-500 flex items-center gap-1 font-bold">
                                                            <UserIcon className="w-3 h-3" /> Capt. {reg.captainName}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="text-xs font-bold text-slate-400">
                                                    <p>{reg.email}</p>
                                                    <p className="text-[10px] text-slate-500 font-medium">{reg.contactNumber}</p>
                                                </div>
                                                <div>
                                                    <span className="px-3 py-1 bg-white/5 rounded-lg text-[10px] font-black text-white border border-white/10">
                                                        {reg.players?.length || 0} PLAYERS
                                                    </span>
                                                </div>
                                                <div className="text-right">
                                                    <span className="px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest bg-neon-green/10 text-neon-green border border-neon-green/20">
                                                        Confirmed
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="mt-4 pt-4 border-t border-white/5">
                                                <p className="text-[9px] font-black text-slate-600 uppercase tracking-widest mb-2">Squad Composition:</p>
                                                <div className="flex flex-wrap gap-2">
                                                    {reg.players?.map((p, i) => (
                                                        <span key={i} className="px-2 py-1 bg-slate-950 rounded text-[9px] text-slate-400 border border-white/5 uppercase">
                                                            {p}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {bracketFor && <BracketManager tournament={bracketFor} onClose={closeBracket} onChanged={bracketChanged} />}
            </AnimatePresence>

            <Toast
                message={toast.message}
                type={toast.type}
                onClose={() => setToast({ ...toast, message: null })}
            />

            {/* Premium Void Protocol Modal (Delete Confirmation) */}
            <AnimatePresence>
                {isDeleteModalOpen && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                        <motion.div 
                            initial={{ opacity: 0 }} 
                            animate={{ opacity: 1 }} 
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-slate-950/95 backdrop-blur-xl"
                            onClick={() => !isSubmitting && setIsDeleteModalOpen(false)}
                        />
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0, y: 50 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 50 }}
                            className="relative bg-slate-900 border border-red-500/20 rounded-[2.5rem] w-full max-w-md p-10 shadow-[0_0_100px_rgba(239,68,68,0.1)] overflow-hidden text-center"
                            onClick={e => e.stopPropagation()}
                        >
                            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-48 bg-red-500/10 rounded-full blur-3xl pointer-events-none" />
                            
                            <div className="relative z-10">
                                <div className="w-20 h-20 bg-red-500/10 rounded-3xl mx-auto mb-8 flex items-center justify-center border border-red-500/20 group">
                                    <AlertTriangle className="w-10 h-10 text-red-500 animate-pulse group-hover:scale-110 transition-transform" />
                                </div>
                                
                                <h2 className="text-3xl font-black text-white italic tracking-tighter uppercase mb-2">
                                    {removeMode === 'cancel' ? <>Cancel <span className="text-red-500">Tournament?</span></> : <>Delete <span className="text-red-500">Tournament?</span></>}
                                </h2>

                                {removeMode === 'cancel' ? (
                                    <>
                                        <p className="text-slate-400 text-sm font-medium leading-relaxed mb-4 px-2">
                                            {Number(tournamentToDelete?.registeredTeams || 0) > 0
                                                ? `${tournamentToDelete.registeredTeams} team${Number(tournamentToDelete.registeredTeams) === 1 ? ' has' : 's have'} entered ${tournamentToDelete?.name}. Every team that paid gets its full entry fee back, and all teams are told by notification and email.`
                                                : `No teams have entered ${tournamentToDelete?.name} yet. Cancelling closes registration for good.`}
                                            {' '}This can't be undone.
                                        </p>
                                        <label htmlFor="tournament-cancel-reason" className="block text-left text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">
                                            Reason for the teams (optional)
                                        </label>
                                        <textarea
                                            id="tournament-cancel-reason"
                                            value={cancelReason}
                                            onChange={(e) => setCancelReason(e.target.value.slice(0, 200))}
                                            rows={2}
                                            placeholder="e.g. Not enough teams signed up"
                                            className="w-full mb-6 bg-slate-950 border border-white/10 rounded-2xl px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-red-500/50 resize-none"
                                        />
                                    </>
                                ) : (
                                    <p className="text-slate-400 text-sm font-medium leading-relaxed mb-8 px-4">
                                        Permanently remove {tournamentToDelete?.name || 'this tournament'}? This can't be undone.
                                    </p>
                                )}

                                <div className="space-y-3">
                                    <button
                                        onClick={removeMode === 'cancel' ? confirmCancel : confirmDelete}
                                        disabled={isSubmitting}
                                        className="w-full py-4 bg-red-500 hover:bg-white text-white hover:text-red-600 font-black uppercase tracking-widest text-xs rounded-2xl transition-all shadow-2xl shadow-red-500/20 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-wait"
                                    >
                                        {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : removeMode === 'cancel' ? 'Cancel tournament' : 'Yes, delete it'}
                                    </button>

                                    <button
                                        disabled={isSubmitting}
                                        onClick={() => setIsDeleteModalOpen(false)}
                                        className="w-full py-4 bg-white/5 hover:bg-white/10 text-slate-500 hover:text-white font-black uppercase tracking-widest text-xs rounded-2xl transition-all border border-white/5"
                                    >
                                        Go back
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}
