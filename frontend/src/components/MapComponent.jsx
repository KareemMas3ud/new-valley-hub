import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { getAttractions, getServices, getHotels } from '../services/api';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

const DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

const TYPE_STYLES = {
    Attraction: { emoji: '🏛️', bg: '#8C6239', label: 'Attractions' },
    Hotel: { emoji: '🏨', bg: '#A33E24', label: 'Hotels' },
    Service: { emoji: '🏥', bg: '#1A7A6E', label: 'Services' },
};

const iconCache = {};
const getCustomIcon = (type) => {
    if (iconCache[type]) return iconCache[type];
    const style = TYPE_STYLES[type] || { emoji: '📍', bg: '#8C6239' };

    const divIcon = L.divIcon({
        className: 'custom-map-marker',
        html: `
            <div style="
                background-color: ${style.bg};
                border: 3px solid #FFF;
                border-radius: 50%;
                width: 36px;
                height: 36px;
                display: flex;
                align-items: center;
                justify-content: center;
                box-shadow: 0 6px 12px rgba(0,0,0,0.28);
                transition: transform 0.2s;
            ">
                <span style="font-size: 17px; line-height: 1;">${style.emoji}</span>
            </div>
            <div style="
                width: 0;
                height: 0;
                border-left: 6px solid transparent;
                border-right: 6px solid transparent;
                border-top: 8px solid ${style.bg};
                position: absolute;
                bottom: -6px;
                left: 50%;
                transform: translateX(-50%);
            "></div>
        `,
        iconSize: [36, 44],
        iconAnchor: [18, 44],
        popupAnchor: [0, -44]
    });

    iconCache[type] = divIcon;
    return divIcon;
};

const MapFocusController = ({ center, zoom }) => {
    const map = useMap();
    useEffect(() => {
        if (center && Array.isArray(center) && Number.isFinite(center[0]) && Number.isFinite(center[1])) {
            map.flyTo(center, zoom, { duration: 1.0 });
        }
    }, [map, center, zoom]);
    return null;
};

const DEFAULT_CENTER = [25.4390, 30.5586]; // Kharga Oasis

const MapComponent = ({ focusLat, focusLng, focusName }) => {
    const [searchParams] = useSearchParams();
    const [locations, setLocations] = useState([]);
    const [activeFilter, setActiveFilter] = useState('All');
    const [loading, setLoading] = useState(() => navigator.onLine);
    const [isOffline, setIsOffline] = useState(() => !navigator.onLine);

    const parsedLat = Number(focusLat ?? searchParams.get('lat'));
    const parsedLng = Number(focusLng ?? searchParams.get('lng'));
    const focusedLabel = focusName || searchParams.get('name') || '';
    const hasFocus = Number.isFinite(parsedLat) && Number.isFinite(parsedLng) && parsedLat !== 0 && parsedLng !== 0;

    const mapCenter = useMemo(
        () => (hasFocus ? [parsedLat, parsedLng] : DEFAULT_CENTER),
        [hasFocus, parsedLat, parsedLng]
    );
    const mapZoom = hasFocus ? 12 : 7;

    useEffect(() => {
        const handleOnline = () => setIsOffline(false);
        const handleOffline = () => setIsOffline(true);

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        const fetchData = async () => {
            if (!navigator.onLine) {
                setLoading(false);
                return;
            }
            try {
                const [attractionsRes, servicesRes, hotelsRes] = await Promise.all([
                    getAttractions(),
                    getServices(),
                    getHotels()
                ]);

                const combined = [
                    ...(attractionsRes.data || []).map((item) => ({ ...item, type: 'Attraction' })),
                    ...(hotelsRes.data || []).map((item) => ({ ...item, type: 'Hotel' })),
                    ...(servicesRes.data || []).map((item) => ({ ...item, type: 'Service' }))
                ].filter(
                    (loc) =>
                        loc.latitude !== null &&
                        loc.longitude !== null &&
                        Number.isFinite(Number(loc.latitude)) &&
                        Number.isFinite(Number(loc.longitude))
                );

                setLocations(combined);
            } catch (error) {
                console.error('Error loading map data:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    const filteredLocations = useMemo(() => {
        if (activeFilter === 'All') return locations;
        return locations.filter((loc) => loc.type === activeFilter);
    }, [locations, activeFilter]);

    const counts = useMemo(() => ({
        All: locations.length,
        Attraction: locations.filter((l) => l.type === 'Attraction').length,
        Hotel: locations.filter((l) => l.type === 'Hotel').length,
        Service: locations.filter((l) => l.type === 'Service').length,
    }), [locations]);

    if (loading && !isOffline) {
        return (
            <div
                className="h-[600px] min-h-[420px] w-full rounded-2xl border flex flex-col items-center justify-center gap-3"
                style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
            >
                <div
                    className="w-10 h-10 rounded-full border-4 border-t-transparent animate-spin"
                    style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }}
                />
                <p className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    Loading New Valley interactive map...
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {/* Filter & Legend Bar */}
            {!isOffline && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                        {[
                            { key: 'All', label: 'All Pins', emoji: '🗺️' },
                            { key: 'Attraction', label: 'Attractions', emoji: '🏛️' },
                            { key: 'Hotel', label: 'Hotels', emoji: '🏨' },
                            { key: 'Service', label: 'Services', emoji: '🏥' },
                        ].map((tab) => {
                            const isActive = activeFilter === tab.key;
                            return (
                                <button
                                    key={tab.key}
                                    onClick={() => setActiveFilter(tab.key)}
                                    className="px-3.5 py-2 rounded-full text-xs font-bold uppercase tracking-wider border transition-all flex items-center gap-1.5 cursor-pointer"
                                    style={
                                        isActive
                                            ? {
                                                backgroundColor: 'var(--accent)',
                                                color: 'var(--on-accent)',
                                                borderColor: 'var(--accent)',
                                            }
                                            : {
                                                backgroundColor: 'var(--bg-card)',
                                                color: 'var(--text-primary)',
                                                borderColor: 'var(--border-color)',
                                            }
                                    }
                                >
                                    <span>{tab.emoji}</span>
                                    <span>{tab.label}</span>
                                    <span className="opacity-75">({counts[tab.key]})</span>
                                </button>
                            );
                        })}
                    </div>

                    {hasFocus && focusedLabel && (
                        <div
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border"
                            style={{
                                backgroundColor: 'var(--bg-card)',
                                borderColor: 'var(--accent)',
                                color: 'var(--text-primary)',
                            }}
                        >
                            <span className="material-symbols-outlined text-sm" style={{ color: 'var(--accent)' }}>
                                my_location
                            </span>
                            <span>Focused on {focusedLabel}</span>
                        </div>
                    )}
                </div>
            )}

            {/* Map Frame */}
            <div
                className="h-[600px] min-h-[420px] w-full rounded-2xl overflow-hidden shadow-lg border z-0 relative"
                style={{ borderColor: 'var(--border-color)' }}
            >
                {isOffline ? (
                    <div className="w-full h-full relative flex items-center justify-center" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                        <img
                            src="/offline-map.jpg"
                            alt="Offline Map of New Valley"
                            className="w-full h-full object-cover block"
                        />
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-amber-100 border-2 border-amber-500 text-amber-950 px-6 py-4 rounded-xl shadow-2xl flex flex-col items-center z-10 text-center">
                            <div className="text-3xl mb-2">⚡</div>
                            <h3 className="font-bold text-lg">Offline Map Mode</h3>
                            <p className="text-sm opacity-85 mt-1">Reconnect to restore interactive map pins.</p>
                        </div>
                    </div>
                ) : (
                    <MapContainer center={mapCenter} zoom={mapZoom} style={{ height: '100%', width: '100%' }}>
                        <MapFocusController center={mapCenter} zoom={mapZoom} />
                        <TileLayer
                            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        />

                        {filteredLocations.map((loc) => {
                            const style = TYPE_STYLES[loc.type] || { bg: '#8C6239' };
                            const detailLink =
                                loc.type === 'Attraction'
                                    ? `/attractions/${loc.id}`
                                    : loc.type === 'Hotel'
                                        ? '/hotels'
                                        : '/services';

                            return (
                                <Marker
                                    key={`${loc.type}-${loc.id}`}
                                    position={[Number(loc.latitude), Number(loc.longitude)]}
                                    icon={getCustomIcon(loc.type)}
                                >
                                    <Popup className="custom-popup">
                                        <div className="p-1 min-w-[200px]">
                                            <h3 className="font-bold text-base mb-1.5 leading-snug" style={{ color: 'var(--text-primary)' }}>
                                                {loc.name}
                                            </h3>
                                            <span
                                                className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider mb-2 text-white"
                                                style={{ backgroundColor: style.bg }}
                                            >
                                                {loc.type}
                                            </span>
                                            {loc.description && (
                                                <p className="text-xs line-clamp-3 my-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                                                    {loc.description}
                                                </p>
                                            )}
                                            <Link
                                                to={detailLink}
                                                className="mt-2.5 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1 hover:underline"
                                                style={{ color: 'var(--accent)' }}
                                            >
                                                {loc.type === 'Attraction' ? 'View Details' : `Browse ${loc.type}s`}
                                                <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                                            </Link>
                                        </div>
                                    </Popup>
                                </Marker>
                            );
                        })}
                    </MapContainer>
                )}
            </div>
        </div>
    );
};

export default MapComponent;
