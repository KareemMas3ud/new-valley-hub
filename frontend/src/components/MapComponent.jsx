import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, CircleMarker, useMap, useMapEvents } from 'react-leaflet';
import { MapPin, Star, WifiOff, Phone, Navigation } from 'lucide-react';
import { getAttractions, getServices, getHotels } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { OASES, getOasisByKey } from '../data/oases';
import { localizeRecord } from '../i18n/catalogAr';
import { OasisIcon } from './BrandIcons';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

const DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41],
});
L.Marker.prototype.options.icon = DefaultIcon;

const OVERVIEW_CENTER = [25.65, 29.35];
const OVERVIEW_ZOOM = 7;
const CLUSTER_DISABLE_ZOOM = 11;
const OVERLAP_THRESHOLD_DEG = 0.0005;
const GOLDEN_ANGLE = 2.399963229728653;

const TYPE_PRIORITY = {
    Attraction: 0,
    Hotel: 1,
    Service: 2,
};

/**
 * Resolve category-specific color + Material Symbol icon for every Attraction, Hotel, and Service.
 */
const getPinStyle = (loc) => {
    if (loc.type === 'Hotel') {
        return {
            key: 'hotel',
            bg: '#C2410C',
            icon: 'hotel',
            labelEn: 'Hotel / Eco-Lodge',
            labelAr: 'فندق / نزل بيئي',
        };
    }

    if (loc.type === 'Attraction') {
        const attrType = String(loc.attraction_type || '').toLowerCase();
        if (attrType === 'natural') {
            return {
                key: 'attraction-natural',
                bg: '#10B981',
                icon: 'landscape',
                labelEn: 'Natural Wonder',
                labelAr: 'معلم طبيعي',
            };
        }
        return {
            key: attrType === 'cultural' ? 'attraction-cultural' : 'attraction-historical',
            bg: '#D97706',
            icon: 'temple_hindu',
            labelEn: attrType === 'cultural' ? 'Cultural Heritage' : 'Historical Monument',
            labelAr: attrType === 'cultural' ? 'معلم ثقافي' : 'معلم أثري',
        };
    }

    // Service pin mapping (specific subcategories checked before parent categories)
    const slug = String(loc.category_slug || '').toLowerCase();
    const parentSlug = String(loc.parent_category_slug || loc.parent_category?.slug || '').toLowerCase();
    const catName = String(loc.category_name || '').toLowerCase();
    const name = String(loc.name || '').toLowerCase();

    // 1. Pharmacies
    if (
        slug.includes('pharmacy') ||
        catName.includes('pharmacy') ||
        name.includes('pharmacy') ||
        name.includes('صيدلي')
    ) {
        return {
            key: 'svc-pharmacy',
            bg: '#16A34A',
            icon: 'local_pharmacy',
            labelEn: 'Pharmacy',
            labelAr: 'صيدلية',
        };
    }

    // 2. Civil Protection / Fire
    if (
        slug.includes('fire') ||
        slug.includes('civil') ||
        catName.includes('fire') ||
        catName.includes('civil protection') ||
        name.includes('fire') ||
        name.includes('civil protection') ||
        name.includes('إطفاء') ||
        name.includes('حماية مدنية')
    ) {
        return {
            key: 'svc-fire',
            bg: '#D97706',
            icon: 'local_fire_department',
            labelEn: 'Civil Protection / Fire',
            labelAr: 'الإطفاء والحماية المدنية',
        };
    }

    // 3. Police / Permits / Border Guard
    if (
        slug.includes('police') ||
        slug.includes('permit') ||
        slug.includes('security') ||
        slug.includes('border') ||
        catName.includes('police') ||
        catName.includes('permit') ||
        name.includes('police') ||
        name.includes('permit') ||
        name.includes('border') ||
        name.includes('شرطة') ||
        name.includes('تصاريح')
    ) {
        return {
            key: 'svc-police',
            bg: '#57534E',
            icon: 'local_police',
            labelEn: 'Police / Permits',
            labelAr: 'الشرطة والتصاريح',
        };
    }

    // 4. Hospitals / Clinics / Ambulance
    if (
        slug.includes('hospital') ||
        slug.includes('clinic') ||
        slug.includes('ambulance') ||
        parentSlug === 'medical' ||
        parentSlug === 'emergency' ||
        catName.includes('hospital') ||
        catName.includes('clinic') ||
        catName.includes('ambulance') ||
        catName.includes('medical') ||
        name.includes('hospital') ||
        name.includes('clinic') ||
        name.includes('ambulance') ||
        name.includes('مستشفى') ||
        name.includes('إسعاف')
    ) {
        const isClinic = slug.includes('clinic') || catName.includes('clinic') || name.includes('clinic');
        return {
            key: isClinic ? 'svc-clinic' : 'svc-hospital',
            bg: '#DC2626',
            icon: isClinic ? 'medical_services' : 'local_hospital',
            labelEn: loc.category_name || (isClinic ? 'Medical Clinic' : 'Hospital / Ambulance'),
            labelAr: isClinic ? 'عيادة طبية' : 'مستشفى / إسعاف',
        };
    }

    // 5. Banks / ATMs / Post Office
    if (
        slug.includes('post') ||
        catName.includes('post') ||
        name.includes('post office') ||
        name.includes('بريد')
    ) {
        return {
            key: 'svc-post',
            bg: '#A16207',
            icon: 'local_post_office',
            labelEn: 'Post Office',
            labelAr: 'مكتب بريد',
        };
    }
    if (
        slug.includes('bank') ||
        slug.includes('atm') ||
        catName.includes('bank') ||
        name.includes('bank') ||
        name.includes('atm') ||
        name.includes('بنك')
    ) {
        return {
            key: 'svc-bank',
            bg: '#A16207',
            icon: 'account_balance',
            labelEn: 'Bank / ATM',
            labelAr: 'بنك / صراف آلي',
        };
    }

    // 6. Gas Stations / 4x4 Recovery
    if (
        slug.includes('fuel') ||
        slug.includes('gas') ||
        slug.includes('recovery') ||
        catName.includes('gas') ||
        catName.includes('fuel') ||
        catName.includes('recovery') ||
        name.includes('gas') ||
        name.includes('fuel') ||
        name.includes('petrol') ||
        name.includes('recovery') ||
        name.includes('4x4') ||
        name.includes('وقود') ||
        name.includes('بنزين')
    ) {
        return {
            key: 'svc-fuel',
            bg: '#EA580C',
            icon: 'local_gas_station',
            labelEn: 'Fuel / 4x4 Recovery',
            labelAr: 'محطة وقود / إنقاذ صحراوي',
        };
    }

    // 7. Transportation / Airport / Bus
    if (
        slug.includes('transport') ||
        slug.includes('airport') ||
        slug.includes('bus') ||
        catName.includes('transport') ||
        name.includes('airport') ||
        name.includes('bus') ||
        name.includes('superjet') ||
        name.includes('مطار') ||
        name.includes('موقف')
    ) {
        const isAirport =
            slug.includes('airport') ||
            catName.includes('airport') ||
            name.includes('airport') ||
            name.includes('مطار');
        return {
            key: isAirport ? 'svc-airport' : 'svc-bus',
            bg: '#92400E',
            icon: isAirport ? 'flight' : 'directions_bus',
            labelEn: isAirport ? 'Airport' : 'Transportation',
            labelAr: isAirport ? 'مطار' : 'نقل ومواصلات',
        };
    }

    // 8. Restaurants / Cafés
    if (
        slug.includes('cafe') ||
        catName.includes('caf') ||
        name.includes('caf') ||
        name.includes('coffee') ||
        name.includes('bakery') ||
        name.includes('كافيه')
    ) {
        return {
            key: 'svc-cafe',
            bg: '#B45309',
            icon: 'local_cafe',
            labelEn: 'Café & Bakery',
            labelAr: 'مقهى ومخبز',
        };
    }
    if (
        slug.includes('restaurant') ||
        slug.includes('dining') ||
        slug.includes('fast-food') ||
        slug.includes('local-cuisine') ||
        parentSlug.includes('dining') ||
        catName.includes('restaurant') ||
        catName.includes('dining') ||
        catName.includes('cuisine') ||
        name.includes('restaurant') ||
        name.includes('pizza') ||
        name.includes('مطعم')
    ) {
        return {
            key: 'svc-restaurant',
            bg: '#B45309',
            icon: 'restaurant',
            labelEn: 'Restaurant',
            labelAr: 'مطعم',
        };
    }

    // 9. Innovation / General fallback
    return {
        key: 'svc-general',
        bg: '#475569',
        icon: 'business',
        labelEn: loc.category_name || 'Service / Hub',
        labelAr: 'خدمة عامة / مركز ابتكار',
    };
};

const pinIconCache = {};
const getCustomPinIcon = (style, isFocused = false) => {
    const cacheKey = `${style.bg}|${style.icon}|${isFocused ? '1' : '0'}`;
    if (pinIconCache[cacheKey]) return pinIconCache[cacheKey];

    const size = isFocused ? 42 : 34;
    const iconFontSize = isFocused ? 20 : 17;
    const ringStyle = isFocused
        ? `box-shadow: 0 0 0 5px ${style.bg}44, 0 8px 18px rgba(0,0,0,0.35);`
        : `box-shadow: 0 5px 12px rgba(0,0,0,0.28);`;

    const divIcon = L.divIcon({
        className: 'nvh-map-pin',
        html: `
            <div style="position:relative;width:${size}px;height:${size + 8}px;">
                <div style="
                    background-color:${style.bg};
                    border:2.5px solid #ffffff;
                    border-radius:50%;
                    width:${size}px;
                    height:${size}px;
                    display:flex;
                    align-items:center;
                    justify-content:center;
                    ${ringStyle}
                ">
                    <span class="material-symbols-outlined" style="
                        font-size:${iconFontSize}px;
                        line-height:1;
                        color:#ffffff;
                        font-variation-settings:'FILL' 1,'wght' 500,'GRAD' 0,'opsz' 24;
                    ">${style.icon}</span>
                </div>
                <div style="
                    width:0;
                    height:0;
                    border-left:6px solid transparent;
                    border-right:6px solid transparent;
                    border-top:8px solid ${style.bg};
                    position:absolute;
                    bottom:1px;
                    left:50%;
                    transform:translateX(-50%);
                "></div>
            </div>
        `,
        iconSize: [size, size + 8],
        iconAnchor: [size / 2, size + 8],
        popupAnchor: [0, -(size + 6)],
    });

    pinIconCache[cacheKey] = divIcon;
    return divIcon;
};

const clusterIconCache = {};
const getClusterIcon = (count, dominantBg = '#735c00') => {
    const bucket = count >= 20 ? 'lg' : count >= 8 ? 'md' : 'sm';
    const cacheKey = `${count}|${dominantBg}|${bucket}`;
    if (clusterIconCache[cacheKey]) return clusterIconCache[cacheKey];

    const size = bucket === 'lg' ? 48 : bucket === 'md' ? 42 : 38;
    const fontSize = bucket === 'lg' ? 15 : 13;

    const divIcon = L.divIcon({
        className: 'nvh-cluster-badge',
        html: `
            <div style="
                width:${size}px;
                height:${size}px;
                border-radius:50%;
                background:linear-gradient(135deg, ${dominantBg}, #2b211a);
                border:3px solid #ffffff;
                box-shadow:0 0 0 4px ${dominantBg}38, 0 6px 16px rgba(0,0,0,0.32);
                color:#ffffff;
                display:flex;
                align-items:center;
                justify-content:center;
                font-family:'Outfit',sans-serif;
                font-weight:800;
                font-size:${fontSize}px;
                cursor:pointer;
            ">
                ${count}
            </div>
        `,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
    });

    clusterIconCache[cacheKey] = divIcon;
    return divIcon;
};

/**
 * Deterministic golden-angle spiral separation so overlapping pins (e.g., Temple of Hibis
 * or downtown Kharga landmarks sharing identical coordinates) are NEVER buried under another pin.
 */
const separateOverlappingPins = (items) => {
    const sorted = [...items].sort((a, b) => {
        const typeDiff = (TYPE_PRIORITY[a.type] ?? 9) - (TYPE_PRIORITY[b.type] ?? 9);
        if (typeDiff !== 0) return typeDiff;
        const rankDiff = (a.popularity_rank ?? 50) - (b.popularity_rank ?? 50);
        if (rankDiff !== 0) return rankDiff;
        return Number(a.id || 0) - Number(b.id || 0);
    });

    const groups = [];
    sorted.forEach((loc) => {
        const origLat = Number(loc.latitude);
        const origLng = Number(loc.longitude);
        let placed = false;

        for (const group of groups) {
            const anchor = group[0];
            if (Math.hypot(origLat - anchor.origLat, origLng - anchor.origLng) < OVERLAP_THRESHOLD_DEG) {
                group.push({ ...loc, origLat, origLng });
                placed = true;
                break;
            }
        }
        if (!placed) {
            groups.push([{ ...loc, origLat, origLng }]);
        }
    });

    const result = [];
    groups.forEach((group) => {
        if (group.length === 1) {
            const item = group[0];
            result.push({
                ...item,
                displayLat: item.origLat,
                displayLng: item.origLng,
                wasSeparated: false,
            });
            return;
        }

        group.forEach((item, idx) => {
            if (idx === 0) {
                result.push({
                    ...item,
                    displayLat: item.origLat,
                    displayLng: item.origLng,
                    wasSeparated: false,
                });
            } else {
                const angle = idx * GOLDEN_ANGLE;
                const radius = 0.00095 * Math.sqrt(idx);
                result.push({
                    ...item,
                    displayLat: item.origLat + radius * Math.cos(angle),
                    displayLng: item.origLng + radius * Math.sin(angle) * 1.08,
                    wasSeparated: true,
                });
            }
        });
    });

    return result;
};

/**
 * Pure zoom-aware spatial clustering (zero React 19 peer dependency conflicts).
 * At zoom < 11, groups nearby pins into clickable numbered cluster badges.
 * At zoom >= 11, renders every individual distinct pin cleanly.
 */
const clusterLocationsByZoom = (locations, zoom) => {
    if (zoom >= CLUSTER_DISABLE_ZOOM) {
        return locations.map((item) => ({ isCluster: false, item }));
    }

    const radiusDeg = (180 / Math.pow(2, zoom)) * 0.42;
    const clusters = [];

    locations.forEach((loc) => {
        let matchedCluster = null;
        let bestDist = Infinity;

        for (const cl of clusters) {
            const d = Math.hypot(loc.displayLat - cl.lat, loc.displayLng - cl.lng);
            if (d <= radiusDeg && d < bestDist) {
                bestDist = d;
                matchedCluster = cl;
            }
        }

        if (matchedCluster) {
            const n = matchedCluster.items.length;
            matchedCluster.lat = (matchedCluster.lat * n + loc.displayLat) / (n + 1);
            matchedCluster.lng = (matchedCluster.lng * n + loc.displayLng) / (n + 1);
            matchedCluster.items.push(loc);
        } else {
            clusters.push({
                lat: loc.displayLat,
                lng: loc.displayLng,
                items: [loc],
            });
        }
    });

    return clusters.map((cl, idx) => {
        if (cl.items.length === 1) {
            return { isCluster: false, item: cl.items[0] };
        }
        // Choose dominant category color for the cluster badge
        const colorCounts = {};
        cl.items.forEach((item) => {
            const bg = item.pinStyle.bg;
            colorCounts[bg] = (colorCounts[bg] || 0) + 1;
        });
        const dominantBg =
            Object.entries(colorCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '#735c00';

        return {
            isCluster: true,
            id: `cluster-${idx}-${cl.items.length}-${cl.lat.toFixed(3)}`,
            lat: cl.lat,
            lng: cl.lng,
            count: cl.items.length,
            items: cl.items,
            dominantBg,
        };
    });
};

const MapEventsAndController = ({ flyRequest, onZoomChange, mapRef }) => {
    const map = useMap();

    useEffect(() => {
        mapRef.current = map;
        onZoomChange(map.getZoom());
    }, [map, mapRef, onZoomChange]);

    useMapEvents({
        zoomend: () => {
            onZoomChange(map.getZoom());
        },
        moveend: () => {
            onZoomChange(map.getZoom());
        },
    });

    useEffect(() => {
        if (!flyRequest) return;
        if (flyRequest.bounds) {
            map.fitBounds(flyRequest.bounds, { padding: [48, 48], maxZoom: 13, animate: true });
        } else if (
            Array.isArray(flyRequest.center) &&
            Number.isFinite(flyRequest.center[0]) &&
            Number.isFinite(flyRequest.center[1])
        ) {
            map.flyTo(flyRequest.center, flyRequest.zoom ?? 12, { duration: 0.9 });
        }
    }, [map, flyRequest]);

    return null;
};

const LEGEND_ITEMS = [
    { bg: '#D97706', icon: 'temple_hindu', en: 'Heritage', ar: 'أثري / ثقافي' },
    { bg: '#10B981', icon: 'landscape', en: 'Natural', ar: 'طبيعي' },
    { bg: '#C2410C', icon: 'hotel', en: 'Hotels', ar: 'فنادق' },
    { bg: '#DC2626', icon: 'local_hospital', en: 'Medical', ar: 'طبي' },
    { bg: '#57534E', icon: 'local_police', en: 'Police', ar: 'شرطة' },
    { bg: '#D97706', icon: 'local_fire_department', en: 'Fire', ar: 'إطفاء' },
    { bg: '#16A34A', icon: 'local_pharmacy', en: 'Pharmacy', ar: 'صيدلية' },
    { bg: '#A16207', icon: 'account_balance', en: 'Bank / Post', ar: 'بنك / بريد' },
    { bg: '#EA580C', icon: 'local_gas_station', en: 'Fuel', ar: 'وقود' },
    { bg: '#92400E', icon: 'directions_bus', en: 'Transport', ar: 'مواصلات' },
    { bg: '#B45309', icon: 'restaurant', en: 'Dining', ar: 'مطاعم' },
];

const MapComponent = ({ focusLat, focusLng, focusName }) => {
    const { lang, isRtl, t } = useLanguage();
    const [searchParams] = useSearchParams();
    const mapRef = useRef(null);

    const parsedLat = Number(focusLat ?? searchParams.get('lat'));
    const parsedLng = Number(focusLng ?? searchParams.get('lng'));
    const focusedLabel = focusName || searchParams.get('name') || '';
    const hasFocus =
        Number.isFinite(parsedLat) &&
        Number.isFinite(parsedLng) &&
        parsedLat !== 0 &&
        parsedLng !== 0;

    const oasisParam = searchParams.get('oasis');
    const initialOasis = oasisParam ? getOasisByKey(oasisParam) : null;

    const initialFilterParam = (searchParams.get('filter') || '').toLowerCase();
    const resolveInitialFilter = () => {
        if (initialFilterParam === 'all') return 'All';
        if (initialFilterParam === 'attractions' || initialFilterParam === 'attraction') return 'Attraction';
        if (initialFilterParam === 'hotels' || initialFilterParam === 'hotel') return 'Hotel';
        if (initialFilterParam === 'services' || initialFilterParam === 'service') return 'Service';
        return 'Explore';
    };

    const [locations, setLocations] = useState([]);
    const [activeFilter, setActiveFilter] = useState(resolveInitialFilter);
    const [activeOasis, setActiveOasis] = useState(initialOasis?.key || 'all');
    const [loading, setLoading] = useState(() => navigator.onLine);
    const [fetchError, setFetchError] = useState(false);
    const [isOffline, setIsOffline] = useState(() => !navigator.onLine);
    const [tileError, setTileError] = useState(false);
    const [tileKey, setTileKey] = useState(0);
    const [showLegend, setShowLegend] = useState(true);

    const initialCenter = useMemo(() => {
        if (hasFocus) return [parsedLat, parsedLng];
        if (initialOasis) return [initialOasis.lat, initialOasis.lng];
        return OVERVIEW_CENTER;
    }, [hasFocus, parsedLat, parsedLng, initialOasis]);

    const initialZoom = hasFocus ? 13 : initialOasis ? initialOasis.zoom || 11 : OVERVIEW_ZOOM;

    const [currentZoom, setCurrentZoom] = useState(initialZoom);
    const [flyRequest, setFlyRequest] = useState(null);

    // GPS "Locate Me" state
    const [userLocation, setUserLocation] = useState(null);
    const [locating, setLocating] = useState(false);
    const [locateError, setLocateError] = useState('');

    const fetchData = useCallback(async () => {
        if (!navigator.onLine) {
            setLoading(false);
            return;
        }
        setFetchError(false);
        try {
            const [attractionsRes, servicesRes, hotelsRes] = await Promise.all([
                getAttractions(),
                getServices(),
                getHotels(),
            ]);

            const combined = [
                ...(attractionsRes.data || []).map((item) => ({ ...item, type: 'Attraction' })),
                ...(hotelsRes.data || []).map((item) => ({ ...item, type: 'Hotel' })),
                ...(servicesRes.data || []).map((item) => ({ ...item, type: 'Service' })),
            ]
                .filter(
                    (loc) =>
                        loc.latitude !== null &&
                        loc.longitude !== null &&
                        Number.isFinite(Number(loc.latitude)) &&
                        Number.isFinite(Number(loc.longitude))
                )
                .map((loc) => ({
                    ...loc,
                    pinStyle: getPinStyle(loc),
                }));

            setLocations(combined);

            // If focused on a specific service via query params, reveal Services automatically
            if (hasFocus) {
                const nearest = combined.find(
                    (item) =>
                        Math.hypot(Number(item.latitude) - parsedLat, Number(item.longitude) - parsedLng) < 0.002
                );
                if (nearest && nearest.type === 'Service') {
                    setActiveFilter('All');
                }
            }
        } catch (error) {
            console.error('Error loading map data:', error);
            setFetchError(true);
        } finally {
            setLoading(false);
        }
    }, [hasFocus, parsedLat, parsedLng]);

    useEffect(() => {
        fetchData();

        const handleOnline = () => {
            setIsOffline(false);
            setTileError(false);
            setTileKey((k) => k + 1);
            setLoading(true);
            fetchData();
        };
        const handleOffline = () => {
            setIsOffline(true);
        };

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);
        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, [fetchData]);

    // Update flyTo when URL focus coords change
    useEffect(() => {
        if (hasFocus) {
            setFlyRequest({ center: [parsedLat, parsedLng], zoom: 13, ts: Date.now() });
        }
    }, [hasFocus, parsedLat, parsedLng]);

    const separatedLocations = useMemo(() => separateOverlappingPins(locations), [locations]);

    const filteredLocations = useMemo(() => {
        if (activeFilter === 'All') return separatedLocations;
        if (activeFilter === 'Explore') {
            return separatedLocations.filter((loc) => loc.type === 'Attraction' || loc.type === 'Hotel');
        }
        return separatedLocations.filter((loc) => loc.type === activeFilter);
    }, [separatedLocations, activeFilter]);

    const counts = useMemo(() => {
        const attrCount = locations.filter((l) => l.type === 'Attraction').length;
        const hotelCount = locations.filter((l) => l.type === 'Hotel').length;
        const serviceCount = locations.filter((l) => l.type === 'Service').length;
        return {
            Explore: attrCount + hotelCount,
            All: locations.length,
            Attraction: attrCount,
            Hotel: hotelCount,
            Service: serviceCount,
        };
    }, [locations]);

    const renderedNodes = useMemo(
        () => clusterLocationsByZoom(filteredLocations, currentZoom),
        [filteredLocations, currentZoom]
    );

    const handleOasisJump = (oasis) => {
        if (!oasis) {
            setActiveOasis('all');
            setFlyRequest({ center: OVERVIEW_CENTER, zoom: OVERVIEW_ZOOM, ts: Date.now() });
            return;
        }
        setActiveOasis(oasis.key);
        setFlyRequest({
            center: [oasis.lat, oasis.lng],
            zoom: oasis.zoom || 11,
            ts: Date.now(),
        });
    };

    const handleClusterClick = (cluster) => {
        const lats = cluster.items.map((i) => i.displayLat);
        const lngs = cluster.items.map((i) => i.displayLng);
        const latSpan = Math.max(...lats) - Math.min(...lats);
        const lngSpan = Math.max(...lngs) - Math.min(...lngs);

        if (latSpan < 0.015 && lngSpan < 0.015) {
            setFlyRequest({
                center: [cluster.lat, cluster.lng],
                zoom: Math.max(13, currentZoom + 3),
                ts: Date.now(),
            });
        } else {
            const bounds = L.latLngBounds(cluster.items.map((i) => [i.displayLat, i.displayLng]));
            setFlyRequest({ bounds, ts: Date.now() });
        }
    };

    const handleLocateMe = () => {
        setLocateError('');
        if (!('geolocation' in navigator)) {
            setLocateError(t('Geolocation is not supported on this device.', 'تحديد الموقع غير مدعوم على هذا الجهاز.'));
            return;
        }
        setLocating(true);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const coords = [pos.coords.latitude, pos.coords.longitude];
                setUserLocation(coords);
                setActiveOasis('gps');
                setFlyRequest({ center: coords, zoom: 12, ts: Date.now() });
                setLocating(false);
            },
            () => {
                setLocateError(
                    t(
                        'Unable to access GPS location. Please allow location permission.',
                        'تعذر الوصول لموقعك. يرجى السماح بصلاحية الموقع.'
                    )
                );
                setLocating(false);
            },
            { enableHighAccuracy: true, timeout: 9000, maximumAge: 60000 }
        );
    };

    const filterTabs = [
        { key: 'Explore', label: t('Attractions & Hotels', 'المعالم والفنادق'), icon: 'explore' },
        { key: 'All', label: t('All Pins', 'كل المواقع'), icon: 'map' },
        { key: 'Attraction', label: t('Attractions', 'المعالم'), icon: 'temple_hindu' },
        { key: 'Hotel', label: t('Hotels', 'الفنادق'), icon: 'hotel' },
        { key: 'Service', label: t('Services', 'الخدمات'), icon: 'medical_services' },
    ];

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
                    {t('Loading New Valley interactive map...', 'جارٍ تحميل خريطة الوادي الجديد التفاعلية...')}
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {/* Oasis Quick-Jump Pills + Locate Me */}
            {!isOffline && (
                <div
                    className="p-3.5 rounded-2xl border space-y-3"
                    style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                            <span
                                className="text-[11px] font-bold uppercase tracking-wider px-1.5 flex items-center gap-1"
                                style={{ color: 'var(--text-muted)' }}
                            >
                                <span className="material-symbols-outlined text-[15px]">public</span>
                                {t('Jump to Oasis:', 'انتقل إلى الواحة:')}
                            </span>
                            <button
                                type="button"
                                onClick={() => handleOasisJump(null)}
                                className="px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer"
                                style={
                                    activeOasis === 'all'
                                        ? {
                                              backgroundColor: 'var(--accent)',
                                              color: 'var(--on-accent)',
                                              borderColor: 'var(--accent)',
                                          }
                                        : {
                                              backgroundColor: 'var(--bg-secondary)',
                                              color: 'var(--text-primary)',
                                              borderColor: 'var(--border-color)',
                                          }
                                }
                            >
                                {t('All New Valley', 'كل الوادي الجديد')}
                            </button>
                            {OASES.map((oasis) => {
                                const isSelected = activeOasis === oasis.key;
                                return (
                                    <button
                                        key={oasis.key}
                                        type="button"
                                        onClick={() => handleOasisJump(oasis)}
                                        className="px-3 py-1.5 rounded-full text-xs font-bold border transition-all flex items-center gap-1 cursor-pointer"
                                        style={
                                            isSelected
                                                ? {
                                                      backgroundColor: 'var(--accent)',
                                                      color: 'var(--on-accent)',
                                                      borderColor: 'var(--accent)',
                                                  }
                                                : {
                                                      backgroundColor: 'var(--bg-secondary)',
                                                      color: 'var(--text-primary)',
                                                      borderColor: 'var(--border-color)',
                                                  }
                                        }
                                    >
                                        <OasisIcon oasisKey={oasis.key} className="w-3.5 h-3.5" />
                                        <span>{lang === 'ar' ? oasis.nameAr : oasis.nameEn}</span>
                                    </button>
                                );
                            })}
                        </div>

                        <button
                            type="button"
                            onClick={handleLocateMe}
                            disabled={locating}
                            className="px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60"
                            style={{
                                backgroundColor: 'rgba(245, 158, 11, 0.14)',
                                borderColor: 'var(--accent)',
                                color: 'var(--accent)',
                            }}
                        >
                            <span
                                className={`material-symbols-outlined text-[16px] ${locating ? 'animate-spin' : ''}`}
                            >
                                {locating ? 'progress_activity' : 'my_location'}
                            </span>
                            <span>{locating ? t('Locating...', 'جارٍ التحديد...') : t('Locate Me', 'موقعي الحالي')}</span>
                        </button>
                    </div>

                    {locateError && (
                        <p className="text-xs font-semibold text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-[15px]">warning</span>
                            {locateError}
                        </p>
                    )}

                    {/* Category Filter Pills + Focus / Legend Toggle */}
                    <div
                        className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t"
                        style={{ borderColor: 'var(--border-color)' }}
                    >
                        <div className="flex flex-wrap items-center gap-1.5">
                            {filterTabs.map((tab) => {
                                const isActive = activeFilter === tab.key;
                                return (
                                    <button
                                        key={tab.key}
                                        type="button"
                                        onClick={() => setActiveFilter(tab.key)}
                                        className="px-3.5 py-1.5 rounded-full text-xs font-bold tracking-wide border transition-all flex items-center gap-1.5 cursor-pointer"
                                        style={
                                            isActive
                                                ? {
                                                      backgroundColor: 'var(--accent)',
                                                      color: 'var(--on-accent)',
                                                      borderColor: 'var(--accent)',
                                                  }
                                                : {
                                                      backgroundColor: 'var(--bg-primary)',
                                                      color: 'var(--text-primary)',
                                                      borderColor: 'var(--border-color)',
                                                  }
                                        }
                                    >
                                        <span className="material-symbols-outlined text-[15px]">{tab.icon}</span>
                                        <span>{tab.label}</span>
                                        <span className="opacity-75">({counts[tab.key]})</span>
                                    </button>
                                );
                            })}
                        </div>

                        <div className="flex items-center gap-2">
                            {hasFocus && focusedLabel && (
                                <div
                                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border"
                                    style={{
                                        backgroundColor: 'var(--bg-secondary)',
                                        borderColor: 'var(--accent)',
                                        color: 'var(--text-primary)',
                                    }}
                                >
                                    <span className="material-symbols-outlined text-sm" style={{ color: 'var(--accent)' }}>
                                        location_on
                                    </span>
                                    <span>
                                        {t('Focused:', 'تم التركيز على:')}{' '}
                                        {localizeRecord({ name: focusedLabel }, lang, 'auto').name}
                                    </span>
                                </div>
                            )}

                            <button
                                type="button"
                                onClick={() => setShowLegend((prev) => !prev)}
                                className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold border cursor-pointer"
                                style={{
                                    backgroundColor: 'var(--bg-secondary)',
                                    borderColor: 'var(--border-color)',
                                    color: 'var(--text-secondary)',
                                }}
                            >
                                <span className="material-symbols-outlined text-[15px]">legend_toggle</span>
                                <span>{showLegend ? t('Hide Legend', 'إخفاء الدليل') : t('Pin Legend', 'دليل الرموز')}</span>
                            </button>
                        </div>
                    </div>

                    {/* Compact Pin Icon Legend */}
                    {showLegend && (
                        <div
                            className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-2 border-t text-[11px]"
                            style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
                        >
                            {LEGEND_ITEMS.map((item) => (
                                <span key={item.en} className="inline-flex items-center gap-1 font-medium">
                                    <span
                                        className="w-5 h-5 rounded-full inline-flex items-center justify-center text-white shrink-0"
                                        style={{ backgroundColor: item.bg }}
                                    >
                                        <span className="material-symbols-outlined text-[12px] leading-none">
                                            {item.icon}
                                        </span>
                                    </span>
                                    <span>{lang === 'ar' ? item.ar : item.en}</span>
                                </span>
                            ))}
                            <span
                                className="ms-auto text-[11px] font-semibold"
                                style={{ color: 'var(--text-muted)' }}
                            >
                                {currentZoom < CLUSTER_DISABLE_ZOOM
                                    ? t('Zoom in or tap a cluster to inspect pins', 'قرّب الخريطة أو اضغط على التجمع لعرض المواقع')
                                    : t('Showing individual pins', 'عرض المواقع الفردية')}
                            </span>
                        </div>
                    )}
                </div>
            )}

            {/* Fetch Error Retry Banner */}
            {fetchError && !isOffline && (
                <div
                    className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-xs font-semibold"
                    style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--terracotta)',
                        color: 'var(--text-primary)',
                    }}
                >
                    <span>
                        {t(
                            'Some map pins could not be loaded. Check your connection and retry.',
                            'تعذر تحميل بعض المواقع على الخريطة. تحقق من الاتصال وحاول مجدداً.'
                        )}
                    </span>
                    <button
                        type="button"
                        onClick={() => {
                            setLoading(true);
                            fetchData();
                        }}
                        className="px-3 py-1 rounded-full font-bold cursor-pointer shrink-0"
                        style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                    >
                        {t('Retry', 'إعادة المحاولة')}
                    </button>
                </div>
            )}

            {/* Map Frame */}
            <div
                className="h-[580px] sm:h-[620px] min-h-[420px] w-full rounded-2xl overflow-hidden shadow-lg border z-0 relative"
                style={{ borderColor: 'var(--border-color)' }}
            >
                {/* Tile Load Error Banner */}
                {tileError && !isOffline && (
                    <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[450] max-w-[92%] bg-amber-100/95 border border-amber-500 text-amber-950 px-4 py-2 rounded-full shadow-lg flex items-center gap-2.5 text-xs font-semibold">
                        <span className="material-symbols-outlined text-[16px]">wifi_off</span>
                        <span>
                            {t(
                                'Map tiles are slow to load on weak signal — pins remain interactive.',
                                'خلفية الخريطة بطيئة بسبب ضعف الشبكة — الدبابيس لا تزال تفاعلية.'
                            )}
                        </span>
                        <button
                            type="button"
                            onClick={() => {
                                setTileError(false);
                                setTileKey((k) => k + 1);
                            }}
                            className="underline font-bold cursor-pointer"
                        >
                            {t('Reload', 'تحديث')}
                        </button>
                    </div>
                )}

                {isOffline ? (
                    <div
                        className="w-full h-full relative flex items-center justify-center"
                        style={{ backgroundColor: 'var(--bg-secondary)' }}
                    >
                        <img
                            src="/offline-map.jpg"
                            alt={t('Offline Map of New Valley', 'خريطة الوادي الجديد أوفلاين')}
                            className="w-full h-full object-cover block"
                        />
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-amber-100 border-2 border-amber-500 text-amber-950 px-6 py-4 rounded-xl shadow-2xl flex flex-col items-center z-10 text-center max-w-xs">
                            <WifiOff className="w-8 h-8 mb-2 text-amber-700" />
                            <h3 className="font-bold text-lg">
                                {t('Offline Map Mode', 'وضع الخريطة بدون إنترنت')}
                            </h3>
                            <p className="text-sm opacity-85 mt-1">
                                {t(
                                    'Reconnect to automatically restore live interactive pins and routing.',
                                    'أعد الاتصال بالإنترنت لاستعادة الخريطة التفاعلية والدبابيس تلقائياً.'
                                )}
                            </p>
                        </div>
                    </div>
                ) : (
                    <MapContainer
                        center={initialCenter}
                        zoom={initialZoom}
                        style={{ height: '100%', width: '100%' }}
                        scrollWheelZoom
                    >
                        <MapEventsAndController
                            flyRequest={flyRequest}
                            onZoomChange={setCurrentZoom}
                            mapRef={mapRef}
                        />
                        <TileLayer
                            key={tileKey}
                            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                            eventHandlers={{
                                tileerror: () => setTileError(true),
                                tileload: () => setTileError(false),
                            }}
                        />

                        {/* User live GPS marker */}
                        {userLocation && (
                            <CircleMarker
                                center={userLocation}
                                radius={9}
                                pathOptions={{
                                    color: '#ffffff',
                                    weight: 3,
                                    fillColor: '#F59E0B',
                                    fillOpacity: 1,
                                }}
                            >
                                <Popup>
                                    <div className="p-1 text-center font-bold text-xs inline-flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                                        <MapPin className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                                        <span>{t('Your Current GPS Location', 'موقعك الحالي عبر GPS')}</span>
                                    </div>
                                </Popup>
                            </CircleMarker>
                        )}

                        {renderedNodes.map((node) => {
                            if (node.isCluster) {
                                return (
                                    <Marker
                                        key={node.id}
                                        position={[node.lat, node.lng]}
                                        icon={getClusterIcon(node.count, node.dominantBg)}
                                        eventHandlers={{
                                            click: () => handleClusterClick(node),
                                        }}
                                    />
                                );
                            }

                            const loc = node.item;
                            const locKind =
                                loc.type === 'Attraction'
                                    ? 'attraction'
                                    : loc.type === 'Hotel'
                                        ? 'hotel'
                                        : 'service';
                            const displayLoc = localizeRecord(loc, lang, locKind);
                            const style = loc.pinStyle;
                            const isFocusedPin =
                                hasFocus &&
                                Math.hypot(loc.origLat - parsedLat, loc.origLng - parsedLng) < 0.0015;

                            const detailLink =
                                loc.type === 'Attraction'
                                    ? `/attractions/${loc.id}`
                                    : loc.type === 'Hotel'
                                        ? '/hotels'
                                        : '/services';

                            const gmapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${loc.origLat},${loc.origLng}`;

                            return (
                                <Marker
                                    key={`${loc.type}-${loc.id}`}
                                    position={[loc.displayLat, loc.displayLng]}
                                    icon={getCustomPinIcon(style, isFocusedPin)}
                                    zIndexOffset={isFocusedPin ? 1000 : loc.type === 'Attraction' ? 200 : 0}
                                >
                                    <Popup className="custom-popup">
                                        <div
                                            dir={isRtl ? 'rtl' : 'ltr'}
                                            className="p-1 min-w-[215px] max-w-[260px]"
                                        >
                                            <div className="flex items-start justify-between gap-2 mb-1.5">
                                                <h3
                                                    className="font-bold text-sm leading-snug"
                                                    style={{ color: 'var(--text-primary)' }}
                                                >
                                                    {displayLoc.name}
                                                </h3>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-1.5 mb-2">
                                                <span
                                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold text-white"
                                                    style={{ backgroundColor: style.bg }}
                                                >
                                                    <span className="material-symbols-outlined text-[12px] leading-none">
                                                        {style.icon}
                                                    </span>
                                                    {lang === 'ar' ? style.labelAr : style.labelEn}
                                                </span>
                                                {loc.is_24_hours && (
                                                    <span
                                                        className="px-1.5 py-0.5 rounded-full text-[10px] font-bold"
                                                        style={{ backgroundColor: 'rgba(245, 158, 11, 0.16)', color: 'var(--accent)' }}
                                                    >
                                                        24/7
                                                    </span>
                                                )}
                                                {loc.stars && (
                                                    <span className="inline-flex items-center gap-0.5 text-amber-500">
                                                        {Array.from({ length: Math.min(5, Number(loc.stars)) }).map((_, sIdx) => (
                                                            <Star key={sIdx} className="w-3 h-3 fill-current" />
                                                        ))}
                                                    </span>
                                                )}
                                            </div>

                                            {displayLoc.address && (
                                                <p
                                                    className="text-[11px] mb-1 flex items-center gap-1"
                                                    style={{ color: 'var(--text-muted)' }}
                                                >
                                                    <MapPin className="w-3 h-3 shrink-0" style={{ color: 'var(--accent)' }} />
                                                    <span className="truncate">{displayLoc.address}</span>
                                                </p>
                                            )}

                                            {displayLoc.description && (
                                                <p
                                                    className="text-xs line-clamp-3 my-1 leading-relaxed"
                                                    style={{ color: 'var(--text-secondary)' }}
                                                >
                                                    {displayLoc.description}
                                                </p>
                                            )}

                                            {loc.phone_number && (
                                                <a
                                                    href={`tel:${loc.phone_number}`}
                                                    className="inline-flex items-center gap-1 text-xs font-bold mt-1 hover:underline"
                                                    style={{ color: 'var(--accent)' }}
                                                >
                                                    <Phone className="w-3.5 h-3.5" />
                                                    <span dir="ltr">{loc.phone_number}</span>
                                                </a>
                                            )}

                                            <div
                                                className="mt-2.5 pt-2 border-t flex items-center justify-between gap-2"
                                                style={{ borderColor: 'var(--border-color)' }}
                                            >
                                                <Link
                                                    to={detailLink}
                                                    className="text-xs font-bold inline-flex items-center gap-1 hover:underline"
                                                    style={{ color: 'var(--accent)' }}
                                                >
                                                    {loc.type === 'Attraction'
                                                        ? t('Details', 'التفاصيل')
                                                        : loc.type === 'Hotel'
                                                            ? t('Hotels', 'الفنادق')
                                                            : t('Services', 'الخدمات')}
                                                    <span className="material-symbols-outlined text-[14px]">
                                                        {isRtl ? 'arrow_back' : 'arrow_forward'}
                                                    </span>
                                                </Link>

                                                <a
                                                    href={gmapsUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition-opacity hover:opacity-90"
                                                    style={{
                                                        backgroundColor: 'var(--accent)',
                                                        color: 'var(--on-accent)',
                                                    }}
                                                >
                                                    <Navigation className="w-3 h-3" />
                                                    {t('Directions', 'الاتجاهات')}
                                                </a>
                                            </div>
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
