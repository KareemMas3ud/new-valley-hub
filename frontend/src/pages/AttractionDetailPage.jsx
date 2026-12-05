import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getAttractionById, resolveMediaUrl } from '../services/api';

const formatTime = (timeStr) => {
    if (!timeStr) return null;
    const parts = String(timeStr).split(':');
    return parts.length >= 2 ? `${parts[0]}:${parts[1]}` : timeStr;
};

const AttractionDetailPage = () => {
    const { id } = useParams();
    const [attraction, setAttraction] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;
        getAttractionById(id)
            .then((res) => {
                if (active) {
                    setAttraction(res.data);
                    setLoading(false);
                }
            })
            .catch((err) => {
                console.error('Error fetching attraction detail:', err);
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [id]);

    if (loading) {
        return (
            <div className="min-h-screen pt-10 px-5 md:px-16 mx-auto" style={{ backgroundColor: 'var(--bg-primary)', maxWidth: '1280px' }}>
                <div className="h-10 w-48 animate-pulse rounded mb-4" style={{ backgroundColor: 'var(--bg-muted)' }} />
                <div className="h-[40vh] w-full animate-pulse rounded-2xl mb-8" style={{ backgroundColor: 'var(--bg-muted)' }} />
                <div className="h-6 w-3/4 animate-pulse rounded mb-4" style={{ backgroundColor: 'var(--bg-muted)' }} />
                <div className="h-6 w-1/2 animate-pulse rounded" style={{ backgroundColor: 'var(--bg-muted)' }} />
            </div>
        );
    }

    if (!attraction) {
        return (
            <div className="min-h-screen flex items-center justify-center text-center p-5" style={{ backgroundColor: 'var(--bg-primary)' }}>
                <div>
                    <h1 className="text-display-md mb-4" style={{ color: 'var(--text-primary)' }}>
                        Attraction Not Found
                    </h1>
                    <Link
                        to="/attractions"
                        className="px-6 py-3 rounded-full text-label-sm uppercase tracking-widest transition-colors inline-block font-bold"
                        style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                    >
                        Return to Attractions
                    </Link>
                </div>
            </div>
        );
    }

    const openTime = formatTime(attraction.opening_time);
    const closeTime = formatTime(attraction.closing_time);
    const hoursLabel = openTime && closeTime ? `${openTime} – ${closeTime}` : 'Open Daily';
    const hasCoords =
        attraction.latitude !== null &&
        attraction.longitude !== null &&
        Number.isFinite(Number(attraction.latitude)) &&
        Number.isFinite(Number(attraction.longitude));

    const mapUrl = hasCoords
        ? `/map?lat=${attraction.latitude}&lng=${attraction.longitude}&name=${encodeURIComponent(attraction.name)}`
        : '/map';

    const plannerUrl = `/planner?include=${attraction.id}&name=${encodeURIComponent(attraction.name)}`;

    return (
        <div className="min-h-screen pb-16" style={{ backgroundColor: 'var(--bg-primary)' }}>
            {/* Hero Banner */}
            <div className="relative w-full h-[50vh] min-h-[380px]">
                {attraction.image ? (
                    <img
                        src={resolveMediaUrl(attraction.image)}
                        alt={attraction.name}
                        className="w-full h-full object-cover"
                    />
                ) : (
                    <div
                        className="w-full h-full flex items-center justify-center"
                        style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-muted)' }}
                    >
                        <span className="material-symbols-outlined text-5xl opacity-30">image</span>
                    </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#110E0C] via-[#110E0C]/35 to-transparent opacity-90" />

                <div className="absolute bottom-0 left-0 right-0 p-5 md:p-16">
                    <div className="mx-auto" style={{ maxWidth: '1280px' }}>
                        <span
                            className="inline-flex items-center px-3 py-1 rounded-full text-label-sm uppercase tracking-widest shadow-md mb-4"
                            style={{ backgroundColor: 'var(--teal)', color: 'var(--on-teal)' }}
                        >
                            {attraction.attraction_type}
                        </span>
                        <h1 className="text-display-lg-mobile md:text-display-lg text-white mb-2 text-shadow-lg">
                            {attraction.name}
                        </h1>
                        <div className="flex flex-wrap items-center gap-4 text-white/90 text-sm md:text-base">
                            <span className="flex items-center gap-1">
                                <span className="material-symbols-outlined text-[20px]">location_on</span>
                                {attraction.address || 'New Valley Governorate'}
                            </span>
                            <span className="flex items-center gap-1">
                                <span className="material-symbols-outlined text-[20px]">schedule</span>
                                {attraction.visit_duration_minutes} mins
                            </span>
                            <span className="flex items-center gap-1">
                                <span className="material-symbols-outlined text-[20px]">payments</span>
                                {parseFloat(attraction.ticket_price) === 0 ? 'Free Entry' : `EGP ${attraction.ticket_price}`}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="mx-auto px-5 md:px-16 mt-12 grid grid-cols-1 lg:grid-cols-3 gap-12" style={{ maxWidth: '1280px' }}>
                {/* Left Column */}
                <div className="lg:col-span-2 space-y-8">
                    <section>
                        <h2 className="text-headline-md mb-4" style={{ color: 'var(--text-primary)' }}>
                            About this place
                        </h2>
                        <p className="text-body-lg leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                            {attraction.description}
                        </p>
                    </section>

                    <section
                        className="rounded-2xl p-6 border"
                        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                    >
                        <h2 className="text-title-lg mb-4" style={{ color: 'var(--text-primary)' }}>
                            Visitor Quick Facts
                        </h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                            <div className="p-3.5 rounded-xl" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                                <p className="text-xs uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                                    Location &amp; Oasis
                                </p>
                                <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                                    {attraction.address || 'New Valley Governorate, Egypt'}
                                </p>
                            </div>
                            <div className="p-3.5 rounded-xl" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                                <p className="text-xs uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                                    Visiting Hours
                                </p>
                                <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                                    {hoursLabel}
                                </p>
                            </div>
                            <div className="p-3.5 rounded-xl" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                                <p className="text-xs uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                                    Category
                                </p>
                                <p className="font-semibold capitalize" style={{ color: 'var(--text-primary)' }}>
                                    {attraction.attraction_type}
                                </p>
                            </div>
                            {hasCoords && (
                                <div className="p-3.5 rounded-xl" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                                    <p className="text-xs uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                                        GPS Coordinates
                                    </p>
                                    <p className="font-semibold font-mono text-xs" style={{ color: 'var(--text-primary)' }}>
                                        {Number(attraction.latitude).toFixed(4)}° N, {Number(attraction.longitude).toFixed(4)}° E
                                    </p>
                                </div>
                            )}
                        </div>
                    </section>
                </div>

                {/* Right Column (Sidebar Actions) */}
                <div className="space-y-6">
                    <div
                        className="p-6 rounded-2xl sticky top-24"
                        style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
                    >
                        <h3 className="text-title-lg mb-6" style={{ color: 'var(--text-primary)' }}>
                            Plan Your Visit
                        </h3>

                        <div className="space-y-4 mb-8">
                            <div
                                className="flex justify-between items-center py-2 border-b"
                                style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
                            >
                                <span>Entry Fee</span>
                                <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
                                    {parseFloat(attraction.ticket_price) === 0 ? 'Free' : `EGP ${attraction.ticket_price}`}
                                </span>
                            </div>
                            <div
                                className="flex justify-between items-center py-2 border-b"
                                style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
                            >
                                <span>Recommended Time</span>
                                <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
                                    {attraction.visit_duration_minutes} mins
                                </span>
                            </div>
                            <div
                                className="flex justify-between items-center py-2 border-b"
                                style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
                            >
                                <span>Hours</span>
                                <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
                                    {hoursLabel}
                                </span>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <Link
                                to={plannerUrl}
                                className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-full text-label-sm uppercase tracking-widest transition-all duration-300 hover:shadow-lg font-bold"
                                style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                            >
                                <span className="material-symbols-outlined text-[20px]">add_task</span>
                                Add to Trip Plan
                            </Link>
                            <Link
                                to={mapUrl}
                                className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-full text-label-sm uppercase tracking-widest transition-all duration-300 hover:opacity-85 font-bold"
                                style={{
                                    backgroundColor: 'var(--bg-elevated)',
                                    color: 'var(--text-primary)',
                                    border: '1px solid var(--border-color)',
                                }}
                            >
                                <span className="material-symbols-outlined text-[20px]">map</span>
                                View on Map
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AttractionDetailPage;
