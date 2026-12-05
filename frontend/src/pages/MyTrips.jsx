import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getMyTrips, deleteTrip, getMySouvenirs, deleteSouvenir } from '../services/api';
import LoginModal from '../components/LoginModal';

const TRANSPORT_LABELS = {
    walk: '🚶 Walk / Bike',
    ebus: '🚌 Eco-Bus',
    car: '🚕 Gas Car',
};

function TripCard({ trip, index, token, onDeleted }) {
    const [deleting, setDeleting] = useState(false);
    const stops = Array.isArray(trip.route_data) ? trip.route_data : [];
    const date = new Date(trip.created_at).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
    const modeLabel = TRANSPORT_LABELS[trip.transport_mode] || '🚌 Eco-Bus';

    const handleDelete = async () => {
        if (!window.confirm('Delete this trip?')) return;
        setDeleting(true);
        try {
            await deleteTrip(trip.id, token);
            onDeleted(trip.id);
        } catch (err) {
            console.error('[TripCard] delete error:', err?.response?.data ?? err.message);
            setDeleting(false);
        }
    };

    return (
        <div
            className="relative rounded-2xl border shadow-lg overflow-hidden transition-all duration-300 hover:shadow-2xl hover:-translate-y-1"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
        >
            <div className="h-1.5 w-full" style={{ background: 'linear-gradient(90deg, var(--accent), var(--teal))' }} />
            <div className="p-5">
                <div className="flex items-start justify-between mb-3 gap-2">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                            <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
                                Trip #{index + 1}
                            </p>
                            <span
                                className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                                style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--teal)' }}
                            >
                                {modeLabel}
                            </span>
                        </div>
                        <h3 className="text-base font-extrabold leading-tight truncate" style={{ color: 'var(--text-primary)' }}>
                            {stops.length > 0
                                ? stops.slice(0, 2).join(' → ') + (stops.length > 2 ? ` +${stops.length - 2}` : '')
                                : 'New Valley Journey'}
                        </h3>
                    </div>
                    <span className="text-2xl shrink-0">🗺️</span>
                </div>

                <div className="grid grid-cols-3 gap-2 mb-3">
                    {[
                        ['Stops', stops.length],
                        ['CO₂ kg', Number(trip.total_co2 || 0).toFixed(1)],
                        ['Saved', date],
                    ].map(([label, val]) => (
                        <div
                            key={label}
                            className="border rounded-xl p-2 text-center"
                            style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                        >
                            <p className="text-[9px] uppercase tracking-wide mb-0.5" style={{ color: 'var(--text-muted)' }}>
                                {label}
                            </p>
                            <p className="text-xs font-extrabold leading-tight" style={{ color: 'var(--text-primary)' }}>
                                {val}
                            </p>
                        </div>
                    ))}
                </div>

                <div className="space-y-1.5">
                    {stops.slice(0, 3).map((s, i) => (
                        <div key={`${s}-${i}`} className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
                            <span
                                className="w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold shrink-0"
                                style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                            >
                                {i + 1}
                            </span>
                            <span className="truncate">{s}</span>
                        </div>
                    ))}
                    {stops.length > 3 && (
                        <p className="text-[10px] italic pl-6" style={{ color: 'var(--text-muted)' }}>
                            +{stops.length - 3} more stops
                        </p>
                    )}
                </div>

                <button
                    type="button"
                    onClick={handleDelete}
                    disabled={deleting}
                    className="mt-4 w-full flex items-center justify-center gap-1.5 text-xs font-bold border py-2 rounded-xl transition-all duration-200 cursor-pointer disabled:opacity-50 text-red-600 dark:text-red-400 border-red-500/30 hover:bg-red-500/10"
                >
                    {deleting ? '⏳ Deleting...' : '🗑️ Delete Trip'}
                </button>
            </div>
        </div>
    );
}

function SouvenirCard({ souvenir, token, onDeleted }) {
    const [deleting, setDeleting] = useState(false);
    const date = new Date(souvenir.created_at).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });

    const handleDelete = async () => {
        if (!window.confirm('Delete this souvenir?')) return;
        setDeleting(true);
        try {
            await deleteSouvenir(souvenir.id, token);
            onDeleted(souvenir.id);
        } catch (err) {
            console.error('[SouvenirCard] delete error:', err?.response?.data ?? err.message);
            setDeleting(false);
        }
    };

    return (
        <div
            className="rounded-2xl border shadow-lg overflow-hidden transition-all duration-300 hover:shadow-2xl hover:-translate-y-1"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
        >
            <img src={souvenir.image_data} alt={souvenir.caption || 'Souvenir'} className="w-full aspect-video object-cover" />
            <div className="p-4">
                {souvenir.caption && (
                    <p className="text-sm font-semibold mb-1 truncate" style={{ color: 'var(--text-primary)' }}>
                        {souvenir.caption}
                    </p>
                )}
                <p className="text-[10px] mb-3" style={{ color: 'var(--text-muted)' }}>
                    {date}
                </p>
                <div className="flex gap-2">
                    <a
                        href={souvenir.image_data}
                        download={`souvenir-${souvenir.id}.png`}
                        className="flex-1 text-center text-xs font-bold border py-2 rounded-xl transition-all"
                        style={{
                            backgroundColor: 'var(--bg-secondary)',
                            borderColor: 'var(--border-color)',
                            color: 'var(--text-primary)',
                        }}
                    >
                        ⬇️ Download
                    </a>
                    <button
                        type="button"
                        onClick={handleDelete}
                        disabled={deleting}
                        className="flex-1 text-xs font-bold border py-2 rounded-xl transition-all cursor-pointer disabled:opacity-50 text-red-600 dark:text-red-400 border-red-500/30 hover:bg-red-500/10"
                    >
                        {deleting ? '⏳' : '🗑️ Delete'}
                    </button>
                </div>
            </div>
        </div>
    );
}

const MyTrips = () => {
    const { user, accessToken } = useAuth();
    const token = accessToken || localStorage.getItem('nvh_access');

    const [trips, setTrips] = useState([]);
    const [souvenirs, setSouvenirs] = useState([]);
    const [loading, setLoading] = useState(() => Boolean(token));
    const [error, setError] = useState(null);
    const [showLogin, setShowLogin] = useState(false);

    useEffect(() => {
        if (!token) return;
        let active = true;

        Promise.all([getMyTrips(token), getMySouvenirs(token)])
            .then(([tripsRes, souvsRes]) => {
                if (!active) return;
                setTrips(tripsRes.data || []);
                setSouvenirs(souvsRes.data || []);
                setError(null);
            })
            .catch((err) => {
                if (!active) return;
                console.error('[MyTrips] fetch error:', err?.response?.data ?? err.message);
                setError('Could not load your dashboard. Please try again.');
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [token]);

    if (!user) {
        return (
            <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-4">
                <span className="text-6xl mb-4">🔒</span>
                <h2 className="text-2xl font-extrabold mb-2" style={{ color: 'var(--text-primary)' }}>
                    Sign In Required
                </h2>
                <p className="mb-6 max-w-md" style={{ color: 'var(--text-secondary)' }}>
                    Sign in to view your saved eco-itineraries and digital souvenirs from New Valley.
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                    <button
                        type="button"
                        onClick={() => setShowLogin(true)}
                        className="font-bold px-8 py-3 rounded-full transition-all shadow-md cursor-pointer"
                        style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                    >
                        Sign In / Create Account
                    </button>
                    <Link
                        to="/planner"
                        className="font-bold px-8 py-3 rounded-full transition-all border"
                        style={{
                            backgroundColor: 'var(--bg-card)',
                            borderColor: 'var(--border-color)',
                            color: 'var(--text-primary)',
                        }}
                    >
                        Go to Trip Planner
                    </Link>
                </div>
                <LoginModal open={showLogin} onClose={() => setShowLogin(false)} />
            </div>
        );
    }

    if (loading) {
        return (
            <div className="min-h-[70vh] flex items-center justify-center">
                <div className="text-center">
                    <div
                        className="w-12 h-12 border-4 border-t-transparent rounded-full animate-spin mx-auto mb-4"
                        style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }}
                    />
                    <p className="font-semibold" style={{ color: 'var(--text-secondary)' }}>
                        Loading your dashboard...
                    </p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-[70vh] flex items-center justify-center px-4">
                <div className="text-center">
                    <span className="text-5xl mb-4 block">⚠️</span>
                    <p className="text-red-600 dark:text-red-400 font-semibold">{error}</p>
                </div>
            </div>
        );
    }

    const displayName = user?.email ? user.email.split('@')[0] : 'Explorer';

    return (
        <div className="container mx-auto px-4 py-10 max-w-5xl">
            {/* Header */}
            <div className="text-center mb-10">
                <span
                    className="inline-block text-xs font-bold px-4 py-1.5 rounded-full mb-3 tracking-wide uppercase border"
                    style={{
                        backgroundColor: 'var(--bg-secondary)',
                        color: 'var(--accent)',
                        borderColor: 'var(--border-color)',
                    }}
                >
                    🗺️ My Dashboard
                </span>
                <h1 className="text-3xl md:text-4xl font-extrabold mb-2" style={{ color: 'var(--text-primary)' }}>
                    Welcome back, <span style={{ color: 'var(--accent)' }}>{displayName}</span> 👋
                </h1>
                <p className="text-sm max-w-lg mx-auto" style={{ color: 'var(--text-secondary)' }}>
                    Your saved eco-trips and digital souvenirs from New Valley.
                </p>
            </div>

            {/* Saved Trips */}
            <h2 className="text-xl font-extrabold mb-4" style={{ color: 'var(--text-primary)' }}>
                🌿 Saved Eco-Trips{' '}
                <span className="text-sm font-normal" style={{ color: 'var(--text-muted)' }}>
                    ({trips.length})
                </span>
            </h2>
            {trips.length === 0 ? (
                <div
                    className="rounded-2xl border-2 border-dashed p-12 text-center mb-10"
                    style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                >
                    <span className="text-5xl block mb-3">🏺</span>
                    <p className="font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
                        No trips saved yet
                    </p>
                    <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
                        Generate an itinerary and save it to track your sustainable routes here.
                    </p>
                    <Link
                        to="/planner"
                        className="inline-block font-bold px-6 py-2.5 rounded-full transition-all shadow-md"
                        style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                    >
                        Plan a Trip ✨
                    </Link>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-10">
                    {trips.map((trip, i) => (
                        <TripCard
                            key={trip.id}
                            trip={trip}
                            index={i}
                            token={token}
                            onDeleted={(id) => setTrips((prev) => prev.filter((t) => t.id !== id))}
                        />
                    ))}
                </div>
            )}

            {/* Saved Souvenirs */}
            <h2 className="text-xl font-extrabold mb-4" style={{ color: 'var(--text-primary)' }}>
                📸 My Saved Souvenirs{' '}
                <span className="text-sm font-normal" style={{ color: 'var(--text-muted)' }}>
                    ({souvenirs.length})
                </span>
            </h2>
            {souvenirs.length === 0 ? (
                <div
                    className="rounded-2xl border-2 border-dashed p-12 text-center"
                    style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                >
                    <span className="text-5xl block mb-3">📷</span>
                    <p className="font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
                        No souvenirs saved yet
                    </p>
                    <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
                        Create a digital souvenir and save it to your profile.
                    </p>
                    <Link
                        to="/souvenir"
                        className="inline-block font-bold px-6 py-2.5 rounded-full transition-all shadow-md"
                        style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                    >
                        Make a Souvenir 📸
                    </Link>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {souvenirs.map((s) => (
                        <SouvenirCard
                            key={s.id}
                            souvenir={s}
                            token={token}
                            onDeleted={(id) => setSouvenirs((prev) => prev.filter((x) => x.id !== id))}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

export default MyTrips;
