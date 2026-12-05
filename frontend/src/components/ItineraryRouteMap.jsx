import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import { MapPin, Route as RouteIcon, Navigation } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { localizeRecord, localizeOasisName } from '../i18n/catalogAr';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

const DAY_COLORS = [
    '#D97706', // Day 1: Royal Pharaonic Gold
    '#E05A47', // Day 2: Desert Terracotta
    '#B45309', // Day 3: Deep Bronze Ochre
    '#10B981', // Day 4: Oasis Sage
    '#92400E', // Day 5: Warm Sienna
    '#F59E0B', // Day 6: Amber Gold
    '#C2410C', // Day 7: Sunset Clay
];

const getDayColor = (dayNumber) => DAY_COLORS[(Math.max(1, Number(dayNumber) || 1) - 1) % DAY_COLORS.length];

const stopIconCache = {};
const getStopMarkerIcon = (label, color) => {
    const key = `${label}|${color}`;
    if (stopIconCache[key]) return stopIconCache[key];

    const divIcon = L.divIcon({
        className: 'nvh-itinerary-marker',
        html: `
            <div style="position:relative;width:34px;height:42px;">
                <div style="
                    width:34px;
                    height:34px;
                    border-radius:50%;
                    background-color:${color};
                    border:3px solid #ffffff;
                    box-shadow:0 5px 12px rgba(0,0,0,0.3);
                    color:#ffffff;
                    display:flex;
                    align-items:center;
                    justify-content:center;
                    font-family:'Outfit',sans-serif;
                    font-weight:800;
                    font-size:12px;
                    line-height:1;
                ">${label}</div>
                <div style="
                    width:0;
                    height:0;
                    border-left:5px solid transparent;
                    border-right:5px solid transparent;
                    border-top:8px solid ${color};
                    position:absolute;
                    bottom:1px;
                    left:50%;
                    transform:translateX(-50%);
                "></div>
            </div>
        `,
        iconSize: [34, 42],
        iconAnchor: [17, 42],
        popupAnchor: [0, -40],
    });

    stopIconCache[key] = divIcon;
    return divIcon;
};

const FitRouteBounds = ({ points, focusBounds }) => {
    const map = useMap();

    useEffect(() => {
        if (focusBounds && focusBounds.length > 0) {
            if (focusBounds.length === 1) {
                map.flyTo(focusBounds[0], 12, { duration: 0.8 });
            } else {
                const bounds = L.latLngBounds(focusBounds);
                map.fitBounds(bounds, { padding: [46, 46], maxZoom: 12, animate: true });
            }
            return;
        }

        if (!points || points.length === 0) return;
        if (points.length === 1) {
            map.setView(points[0], 12);
        } else {
            const bounds = L.latLngBounds(points);
            map.fitBounds(bounds, { padding: [46, 46], maxZoom: 12 });
        }
    }, [map, points, focusBounds]);

    return null;
};

const ItineraryRouteMap = ({ itinerary = [] }) => {
    const { lang, isRtl, t } = useLanguage();
    const [selectedDay, setSelectedDay] = useState(null);
    const [tileError, setTileError] = useState(false);
    const [isOffline, setIsOffline] = useState(() => !navigator.onLine);

    useEffect(() => {
        const onOnline = () => {
            setIsOffline(false);
            setTileError(false);
        };
        const onOffline = () => setIsOffline(true);
        window.addEventListener('online', onOnline);
        window.addEventListener('offline', onOffline);
        return () => {
            window.removeEventListener('online', onOnline);
            window.removeEventListener('offline', onOffline);
        };
    }, []);

    // Build day-grouped stops with tiny spiral separation if two itinerary stops share coords
    const { dayRoutes, allStops, interDaySegments } = useMemo(() => {
        const routes = [];
        const flatStops = [];
        const seenCoords = [];
        let globalStep = 0;

        (itinerary || []).forEach((dayObj) => {
            const dayNum = dayObj.day;
            const color = getDayColor(dayNum);
            const dayPoints = [];

            (dayObj.activities || []).forEach((act, idx) => {
                const origLat = Number(act.latitude);
                const origLng = Number(act.longitude);
                if (!Number.isFinite(origLat) || !Number.isFinite(origLng) || (origLat === 0 && origLng === 0)) {
                    return;
                }

                // Check for overlap with earlier stops
                const overlapCount = seenCoords.filter(
                    (p) => Math.hypot(p.lat - origLat, p.lng - origLng) < 0.0006
                ).length;
                seenCoords.push({ lat: origLat, lng: origLng });

                let displayLat = origLat;
                let displayLng = origLng;
                if (overlapCount > 0) {
                    const angle = overlapCount * 2.399963229728653;
                    const r = 0.0012 * Math.sqrt(overlapCount);
                    displayLat = origLat + r * Math.cos(angle);
                    displayLng = origLng + r * Math.sin(angle);
                }

                globalStep += 1;
                const stop = {
                    ...act,
                    day: dayNum,
                    dayTheme: dayObj.theme || '',
                    stopInDay: idx + 1,
                    globalStep,
                    color,
                    origLat,
                    origLng,
                    displayLat,
                    displayLng,
                };
                dayPoints.push(stop);
                flatStops.push(stop);
            });

            if (dayPoints.length > 0) {
                routes.push({
                    day: dayNum,
                    theme: dayObj.theme || '',
                    color,
                    stops: dayPoints,
                    positions: dayPoints.map((s) => [s.displayLat, s.displayLng]),
                });
            }
        });

        const connectors = [];
        for (let i = 0; i < routes.length - 1; i++) {
            const prevStops = routes[i].stops;
            const nextStops = routes[i + 1].stops;
            if (prevStops.length > 0 && nextStops.length > 0) {
                const last = prevStops[prevStops.length - 1];
                const first = nextStops[0];
                connectors.push({
                    key: `connector-${routes[i].day}-${routes[i + 1].day}`,
                    positions: [
                        [last.displayLat, last.displayLng],
                        [first.displayLat, first.displayLng],
                    ],
                });
            }
        }

        return { dayRoutes: routes, allStops: flatStops, interDaySegments: connectors };
    }, [itinerary]);

    const allPoints = useMemo(() => allStops.map((s) => [s.displayLat, s.displayLng]), [allStops]);

    const focusBounds = useMemo(() => {
        if (!selectedDay) return null;
        const found = dayRoutes.find((r) => r.day === selectedDay);
        return found ? found.positions : null;
    }, [selectedDay, dayRoutes]);

    if (allStops.length === 0) return null;

    return (
        <div
            className="mb-8 rounded-2xl border overflow-hidden shadow-md print:hidden"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
        >
            {/* Header & Day Legend */}
            <div
                className="p-4 border-b flex flex-wrap items-center justify-between gap-3"
                style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-secondary)' }}
            >
                <div className="flex items-center gap-2">
                    <RouteIcon className="w-5 h-5" style={{ color: 'var(--accent)' }} />
                    <div>
                        <h3 className="font-bold text-sm sm:text-base leading-tight" style={{ color: 'var(--text-primary)' }}>
                            {t('Interactive Eco-Route Map', 'خريطة مسار الرحلة التفاعلية')}
                        </h3>
                        <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            {t(
                                'Color-coded by day — click any day chip to focus or tap a stop for directions.',
                                'ملوّنة حسب كل يوم — اضغط على أي يوم للتركيز أو على أي محطة للحصول على الاتجاهات.'
                            )}
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                    <button
                        type="button"
                        onClick={() => setSelectedDay(null)}
                        className="px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer"
                        style={
                            selectedDay === null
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
                        {t('Full Route', 'المسار الكامل')}
                    </button>
                    {dayRoutes.map((r) => {
                        const isSelected = selectedDay === r.day;
                        return (
                            <button
                                key={r.day}
                                type="button"
                                onClick={() => setSelectedDay(isSelected ? null : r.day)}
                                className="px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all inline-flex items-center gap-1.5 cursor-pointer"
                                style={{
                                    backgroundColor: isSelected ? r.color : 'var(--bg-card)',
                                    color: isSelected ? '#ffffff' : 'var(--text-primary)',
                                    borderColor: r.color,
                                }}
                            >
                                <span
                                    className="w-2.5 h-2.5 rounded-full shrink-0"
                                    style={{ backgroundColor: isSelected ? '#ffffff' : r.color }}
                                />
                                <span>
                                    {t(`Day ${r.day}`, `اليوم ${r.day}`)}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Map Body */}
            <div className="h-[340px] sm:h-[390px] w-full relative z-0">
                {isOffline ? (
                    <div
                        className="w-full h-full flex flex-col items-center justify-center p-6 text-center"
                        style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}
                    >
                        <span className="material-symbols-outlined text-4xl mb-2 opacity-60">wifi_off</span>
                        <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                            {t('Offline Mode — Route Map Paused', 'الوضع أوفلاين — تم إيقاف خريطة المسار مؤقتاً')}
                        </p>
                        <p className="text-xs mt-1 max-w-sm">
                            {t(
                                'Your day-by-day stops and Eco-Pass below remain fully accessible offline.',
                                'تظل تفاصيل الأيام وبطاقة الرحلة بالأسفل متاحة بالكامل بدون إنترنت.'
                            )}
                        </p>
                    </div>
                ) : (
                    <>
                        {tileError && (
                            <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-[450] bg-amber-100/95 border border-amber-500 text-amber-950 px-3 py-1 rounded-full text-[11px] font-bold shadow">
                                {t('Map tiles slow to load — route pins remain active.', 'بطء في تحميل الخريطة — الدبابيس لا تزال نشطة.')}
                            </div>
                        )}
                        <MapContainer
                            center={allPoints[0]}
                            zoom={8}
                            style={{ height: '100%', width: '100%' }}
                            scrollWheelZoom={false}
                        >
                            <FitRouteBounds points={allPoints} focusBounds={focusBounds} />
                            <TileLayer
                                url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                                eventHandlers={{
                                    tileerror: () => setTileError(true),
                                    tileload: () => setTileError(false),
                                }}
                            />

                            {/* Dashed inter-day transitions */}
                            {interDaySegments.map((seg) => (
                                <Polyline
                                    key={seg.key}
                                    positions={seg.positions}
                                    pathOptions={{
                                        color: '#64748B',
                                        weight: 2.5,
                                        opacity: 0.65,
                                        dashArray: '7, 8',
                                    }}
                                />
                            ))}

                            {/* Solid color-coded daily routes */}
                            {dayRoutes.map((route) =>
                                route.positions.length >= 2 ? (
                                    <Polyline
                                        key={`day-poly-${route.day}`}
                                        positions={route.positions}
                                        pathOptions={{
                                            color: route.color,
                                            weight: selectedDay === null || selectedDay === route.day ? 4.5 : 2,
                                            opacity: selectedDay === null || selectedDay === route.day ? 0.92 : 0.35,
                                        }}
                                    />
                                ) : null
                            )}

                            {/* Numbered day-stop markers */}
                            {allStops.map((stop) => {
                                const gmapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${stop.origLat},${stop.origLng}`;
                                return (
                                    <Marker
                                        key={`stop-${stop.day}-${stop.stopInDay}-${stop.id || stop.name}`}
                                        position={[stop.displayLat, stop.displayLng]}
                                        icon={getStopMarkerIcon(`D${stop.day}`, stop.color)}
                                        opacity={selectedDay === null || selectedDay === stop.day ? 1 : 0.45}
                                    >
                                        <Popup className="custom-popup">
                                            <div dir={isRtl ? 'rtl' : 'ltr'} className="p-1 min-w-[200px]">
                                                <div className="flex items-center gap-1.5 mb-1">
                                                    <span
                                                        className="px-2 py-0.5 rounded-full text-[10px] font-bold text-white"
                                                        style={{ backgroundColor: stop.color }}
                                                    >
                                                        {t(`Day ${stop.day} · Stop ${stop.stopInDay}`, `اليوم ${stop.day} · محطة ${stop.stopInDay}`)}
                                                    </span>
                                                    {stop.time && (
                                                        <span className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                                                            {stop.time}
                                                        </span>
                                                    )}
                                                </div>
                                                <h4 className="font-bold text-sm leading-snug mb-1" style={{ color: 'var(--text-primary)' }}>
                                                    {localizeRecord(stop, lang, 'attraction').name}
                                                </h4>
                                                {stop.oasis && (
                                                    <p className="text-[11px] mb-2 inline-flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
                                                        <MapPin className="w-3 h-3 shrink-0" style={{ color: 'var(--accent)' }} />
                                                        <span>{localizeOasisName(stop.oasis, lang)}</span>
                                                    </p>
                                                )}
                                                <div
                                                    className="pt-2 border-t flex items-center justify-between gap-2"
                                                    style={{ borderColor: 'var(--border-color)' }}
                                                >
                                                    {stop.id ? (
                                                        <Link
                                                            to={`/attractions/${stop.id}`}
                                                            className="text-xs font-bold hover:underline"
                                                            style={{ color: 'var(--accent)' }}
                                                        >
                                                            {t('View Site', 'عرض المعلم')}
                                                        </Link>
                                                    ) : (
                                                        <span />
                                                    )}
                                                    <a
                                                        href={gmapsUrl}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold"
                                                        style={{
                                                            backgroundColor: 'var(--accent)',
                                                            color: 'var(--on-accent)',
                                                        }}
                                                    >
                                                        <Navigation className="w-3 h-3" />
                                                        {t('Go', 'اتجاهات')}
                                                    </a>
                                                </div>
                                            </div>
                                        </Popup>
                                    </Marker>
                                );
                            })}
                        </MapContainer>
                    </>
                )}
            </div>
        </div>
    );
};

export default ItineraryRouteMap;
