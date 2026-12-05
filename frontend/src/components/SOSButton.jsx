import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
    Ambulance,
    ShieldAlert,
    ShieldCheck,
    Flame,
    Route,
    TrafficCone,
    Siren,
    Hospital,
    X,
} from 'lucide-react';
import { getServices } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { findNearestItems } from '../utils/geo';
import { localizeRecord } from '../i18n/catalogAr';

const SERVICES_CACHE_KEY = 'nvh_sos_services_cache';
const KHARGA_FALLBACK_COORDS = { lat: 25.439, lng: 30.5586 };

const EMERGENCY_CONTACTS = [
    { nameEn: 'Ambulance', nameAr: 'الإسعاف', number: '123', Icon: Ambulance },
    { nameEn: 'Police', nameAr: 'الشرطة', number: '122', Icon: ShieldAlert },
    { nameEn: 'Tourist Police', nameAr: 'شرطة السياحة', number: '126', Icon: ShieldCheck },
    { nameEn: 'Fire Brigade', nameAr: 'المطافئ والحماية المدنية', number: '180', Icon: Flame },
    { nameEn: 'Highway Rescue', nameAr: 'إغاثة الطرق السريعة', number: '01221110000', Icon: Route },
    { nameEn: 'Traffic Police', nameAr: 'شرطة المرور', number: '128', Icon: TrafficCone },
];

let cachedServicesMemory = null;

function readCachedServices() {
    if (Array.isArray(cachedServicesMemory) && cachedServicesMemory.length > 0) {
        return cachedServicesMemory;
    }
    try {
        const raw = localStorage.getItem(SERVICES_CACHE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
                cachedServicesMemory = parsed;
                return parsed;
            }
        }
    } catch {
        // ignore storage errors
    }
    return [];
}

function isHospitalService(svc) {
    const slug = String(svc.category_slug || '').toLowerCase();
    const parentSlug = String(svc.parent_category_slug || svc.parent_category?.slug || '').toLowerCase();
    const name = String(svc.name || '').toLowerCase();
    const cat = String(svc.category_name || '').toLowerCase();
    if (slug.includes('pharmacy') || cat.includes('pharmacy')) return false;
    return (
        slug.includes('hospital') ||
        slug.includes('clinic') ||
        slug.includes('ambulance') ||
        parentSlug === 'medical' ||
        name.includes('hospital') ||
        name.includes('clinic') ||
        name.includes('مستشفى')
    );
}

function isPoliceService(svc) {
    const slug = String(svc.category_slug || '').toLowerCase();
    const name = String(svc.name || '').toLowerCase();
    const cat = String(svc.category_name || '').toLowerCase();
    return (
        slug.includes('police') ||
        cat.includes('police') ||
        name.includes('police') ||
        name.includes('شرطة')
    );
}

const SOSButton = () => {
    const { lang, isRtl, t } = useLanguage();
    const [isOpen, setIsOpen] = useState(false);
    const [isOffline, setIsOffline] = useState(() => !navigator.onLine);

    // GPS State
    const [coords, setCoords] = useState(null); // { lat, lng, accuracy }
    const [gpsStatus, setGpsStatus] = useState('idle'); // 'idle' | 'locating' | 'locked' | 'error'
    const [copied, setCopied] = useState(false);

    // Services State (cached for offline resilience)
    const [services, setServices] = useState(readCachedServices);
    const [servicesLoaded, setServicesLoaded] = useState(() => readCachedServices().length > 0);

    useEffect(() => {
        const onOnline = () => setIsOffline(false);
        const onOffline = () => setIsOffline(true);
        window.addEventListener('online', onOnline);
        window.addEventListener('offline', onOffline);
        return () => {
            window.removeEventListener('online', onOnline);
            window.removeEventListener('offline', onOffline);
        };
    }, []);

    const requestGpsLock = useCallback(() => {
        if (!('geolocation' in navigator)) {
            setGpsStatus('error');
            return;
        }
        setGpsStatus('locating');
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setCoords({
                    lat: pos.coords.latitude,
                    lng: pos.coords.longitude,
                    accuracy: Math.round(pos.coords.accuracy || 0),
                });
                setGpsStatus('locked');
            },
            () => {
                setGpsStatus('error');
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
        );
    }, []);

    const handleToggleDrawer = () => {
        setIsOpen((prev) => {
            const next = !prev;
            if (next && gpsStatus === 'idle') {
                requestGpsLock();
            }
            return next;
        });
    };

    // Close on Escape key when open
    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                setIsOpen(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen]);

    // Fetch services once when drawer opens (with cache fallback)
    useEffect(() => {
        if (!isOpen) return;

        if (!servicesLoaded && navigator.onLine) {
            getServices()
                .then((res) => {
                    const list = Array.isArray(res.data) ? res.data : [];
                    if (list.length > 0) {
                        cachedServicesMemory = list;
                        setServices(list);
                        setServicesLoaded(true);
                        try {
                            localStorage.setItem(SERVICES_CACHE_KEY, JSON.stringify(list));
                        } catch {
                            // ignore quota errors
                        }
                    }
                })
                .catch(() => {
                    // Fallback quietly to any cached services
                });
        }
    }, [isOpen, servicesLoaded]);

    const { nearestHospital, nearestPolice } = useMemo(() => {
        if (!services || services.length === 0) {
            return { nearestHospital: null, nearestPolice: null };
        }
        const refLat = coords ? coords.lat : KHARGA_FALLBACK_COORDS.lat;
        const refLng = coords ? coords.lng : KHARGA_FALLBACK_COORDS.lng;

        const hospitals = services.filter(isHospitalService);
        const policeStations = services.filter(isPoliceService);

        const rawHosp = findNearestItems(refLat, refLng, hospitals, 1)[0] || null;
        const rawPol = findNearestItems(refLat, refLng, policeStations, 1)[0] || null;
        return {
            nearestHospital: rawHosp ? localizeRecord(rawHosp, lang, 'service') : null,
            nearestPolice: rawPol ? localizeRecord(rawPol, lang, 'service') : null,
        };
    }, [services, coords, lang]);

    const coordText = coords ? `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}` : '';
    const mapsShareLink = coords
        ? `https://maps.google.com/?q=${coords.lat.toFixed(5)},${coords.lng.toFixed(5)}`
        : '';

    const distressMessage = useMemo(() => {
        if (coords) {
            return lang === 'ar'
                ? `نداء استغاثة طارئ (SOS) من الوادي الجديد! أحتاج مساعدة عاجلة. موقعي عبر GPS: ${coordText} - الخريطة: ${mapsShareLink}`
                : `EMERGENCY SOS from New Valley, Egypt! I need urgent assistance. My GPS coordinates: ${coordText} | Google Maps: ${mapsShareLink}`;
        }
        return lang === 'ar'
            ? 'نداء استغاثة طارئ (SOS) من محافظة الوادي الجديد! أحتاج مساعدة عاجلة (جارٍ تحديد موقع GPS).'
            : 'EMERGENCY SOS from New Valley Governorate, Egypt! I need urgent assistance.';
    }, [coords, coordText, mapsShareLink, lang]);

    const handleCopyCoords = async () => {
        if (!coordText) return;
        try {
            await navigator.clipboard.writeText(`${coordText} (${mapsShareLink})`);
            setCopied(true);
            setTimeout(() => setCopied(false), 2200);
        } catch {
            // fallback ignore
        }
    };

    const buttonPositionClass = isOffline
        ? 'bottom-44 right-4 md:bottom-16 md:left-6 md:right-auto'
        : 'bottom-36 right-4 md:bottom-6 md:left-6 md:right-auto';

    const drawerPositionClass = isOffline
        ? 'bottom-16 right-4 left-4 sm:left-auto sm:w-[356px] max-h-[calc(100dvh-152px)] md:bottom-36 md:left-6 md:right-auto md:max-h-[calc(100dvh-224px)]'
        : 'bottom-4 right-4 left-4 sm:left-auto sm:w-[356px] max-h-[calc(100dvh-132px)] md:bottom-24 md:left-6 md:right-auto md:max-h-[calc(100dvh-180px)]';

    return (
        <>
            {/* Dismissible Backdrop when Drawer is Open */}
            {isOpen && (
                <div
                    data-no-print="true"
                    className="no-print fixed inset-0 z-[61] bg-black/25 backdrop-blur-[1px] print:hidden"
                    onClick={() => setIsOpen(false)}
                    aria-hidden="true"
                />
            )}

            {/* Desert Rescue SOS Drawer (elevated to z-[62] when open, strictly constrained below top Navbar) */}
            {isOpen && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={t('Desert Rescue SOS', 'نظام الإنقاذ الصحراوي SOS')}
                    data-no-print="true"
                    dir={isRtl ? 'rtl' : 'ltr'}
                    className={`no-print fixed ${drawerPositionClass} z-[62] overflow-y-auto rounded-2xl shadow-2xl border animate-fade-in-up print:hidden`}
                    style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--terracotta)',
                        boxShadow: '0 12px 32px rgba(0,0,0,0.32)',
                    }}
                >
                    {/* Header */}
                    <div
                        className="px-4 py-3 flex items-center justify-between text-white sticky top-0 z-10"
                        style={{ backgroundColor: '#DC2626' }}
                    >
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                                <Siren className="w-4 h-4 text-white" />
                            </div>
                            <div>
                                <h3 className="font-extrabold text-sm leading-tight">
                                    {t('Desert Rescue SOS', 'نظام الإنقاذ الصحراوي SOS')}
                                </h3>
                                <p className="text-[10px] opacity-90">
                                    {t('GPS Distress · Works Offline via SMS', 'استغاثة GPS · يعمل أوفلاين برسائل SMS')}
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => setIsOpen(false)}
                            aria-label={t('Close SOS Drawer', 'إغلاق قائمة الطوارئ')}
                            className="p-1.5 rounded-full hover:bg-white/20 cursor-pointer"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>

                    <div className="p-3.5 space-y-3.5">
                        {/* Live GPS Lock Box */}
                        <div
                            className="p-3 rounded-xl border space-y-2"
                            style={{
                                backgroundColor: 'var(--bg-secondary)',
                                borderColor: 'var(--border-color)',
                            }}
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span
                                    className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1"
                                    style={{ color: gpsStatus === 'locked' ? 'var(--accent)' : 'var(--text-muted)' }}
                                >
                                    <span className="material-symbols-outlined text-[15px]">
                                        {gpsStatus === 'locked' ? 'gps_fixed' : 'gps_not_fixed'}
                                    </span>
                                    {gpsStatus === 'locked'
                                        ? t('Live GPS Locked', 'تم قفل موقعك GPS')
                                        : gpsStatus === 'locating'
                                            ? t('Locking GPS...', 'جارٍ تحديد موقعك...')
                                            : t('GPS Unavailable', 'تعذر تحديد GPS')}
                                </span>
                                <button
                                    type="button"
                                    onClick={requestGpsLock}
                                    className="text-[11px] font-bold inline-flex items-center gap-0.5 hover:underline cursor-pointer"
                                    style={{ color: 'var(--accent)' }}
                                >
                                    <span className="material-symbols-outlined text-[13px]">refresh</span>
                                    {t('Refresh', 'تحديث')}
                                </button>
                            </div>

                            {coords ? (
                                <div className="flex items-center justify-between gap-2">
                                    <code
                                        dir="ltr"
                                        className="text-xs font-bold px-2 py-1 rounded-md select-all"
                                        style={{
                                            backgroundColor: 'var(--bg-card)',
                                            color: 'var(--text-primary)',
                                        }}
                                    >
                                        {coordText}
                                    </code>
                                    <button
                                        type="button"
                                        onClick={handleCopyCoords}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer shrink-0"
                                        style={{
                                            backgroundColor: copied ? 'var(--eco)' : 'var(--accent)',
                                            color: copied ? 'var(--on-eco)' : 'var(--on-accent)',
                                        }}
                                    >
                                        <span className="material-symbols-outlined text-[13px]">
                                            {copied ? 'check' : 'content_copy'}
                                        </span>
                                        {copied ? t('Copied!', 'تم النسخ!') : t('Copy', 'نسخ')}
                                    </button>
                                </div>
                            ) : (
                                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                                    {gpsStatus === 'locating'
                                        ? t(
                                              'Acquiring desert satellite coordinates...',
                                              'جارٍ التقاط الإحداثيات الجغرافية...'
                                          )
                                        : t(
                                              'Enable location access to attach your exact GPS pin to distress messages.',
                                              'فعّل صلاحية الموقع لإرفاق إحداثياتك الدقيقة برسائل الاستغاثة.'
                                          )}
                                </p>
                            )}

                            {/* 1-Tap Offline SMS & WhatsApp Distress Buttons */}
                            <div className="grid grid-cols-2 gap-2 pt-1">
                                <a
                                    href={`sms:?body=${encodeURIComponent(distressMessage)}`}
                                    className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-bold text-white transition-opacity hover:opacity-90"
                                    style={{ backgroundColor: 'var(--terracotta)' }}
                                >
                                    <span className="material-symbols-outlined text-[16px]">sms</span>
                                    <span>{t('Offline SMS SOS', 'استغاثة SMS')}</span>
                                </a>
                                <a
                                    href={`https://wa.me/?text=${encodeURIComponent(distressMessage)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-bold text-white transition-opacity hover:opacity-90"
                                    style={{ backgroundColor: '#15803D' }}
                                >
                                    <span className="material-symbols-outlined text-[16px]">share_location</span>
                                    <span>{t('WhatsApp SOS', 'واتساب طوارئ')}</span>
                                </a>
                            </div>
                        </div>

                        {/* Nearest Hospital & Nearest Police (Live Haversine km) */}
                        {(nearestHospital || nearestPolice) && (
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <h4
                                        className="text-[11px] font-bold uppercase tracking-wider"
                                        style={{ color: 'var(--text-muted)' }}
                                    >
                                        {t('Nearest Rescue Points', 'أقرب نقاط الطوارئ')}
                                    </h4>
                                    {!coords && (
                                        <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                                            {t('from Kharga center', 'من مركز الخارجة')}
                                        </span>
                                    )}
                                </div>

                                {nearestHospital && (
                                    <div
                                        className="p-2.5 rounded-xl border flex items-center justify-between gap-2"
                                        style={{
                                            backgroundColor: 'var(--bg-secondary)',
                                            borderColor: 'var(--border-color)',
                                        }}
                                    >
                                        <div className="min-w-0">
                                            <p className="text-[10px] font-bold uppercase text-red-600 dark:text-red-400 inline-flex items-center gap-1">
                                                <Hospital className="w-3.5 h-3.5" />
                                                <span>{t('Nearest Hospital', 'أقرب مستشفى')}</span>
                                            </p>
                                            <p
                                                className="text-xs font-bold truncate"
                                                style={{ color: 'var(--text-primary)' }}
                                            >
                                                {nearestHospital.name}
                                            </p>
                                            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                                                {nearestHospital.distanceKm} {t('km away', 'كم')}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-1.5 shrink-0">
                                            {nearestHospital.phone_number && (
                                                <a
                                                    href={`tel:${nearestHospital.phone_number}`}
                                                    className="p-1.5 rounded-full text-white"
                                                    style={{ backgroundColor: '#DC2626' }}
                                                    aria-label={t('Call hospital', 'اتصل بالمستشفى')}
                                                >
                                                    <span className="material-symbols-outlined text-[15px] block">call</span>
                                                </a>
                                            )}
                                            <a
                                                href={`https://www.google.com/maps/dir/?api=1&destination=${nearestHospital.latitude},${nearestHospital.longitude}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="p-1.5 rounded-full border"
                                                style={{
                                                    borderColor: 'var(--border-color)',
                                                    color: 'var(--accent)',
                                                    backgroundColor: 'var(--bg-card)',
                                                }}
                                                aria-label={t('Hospital directions', 'الاتجاهات للمستشفى')}
                                            >
                                                <span className="material-symbols-outlined text-[15px] block">directions</span>
                                            </a>
                                        </div>
                                    </div>
                                )}

                                {nearestPolice && (
                                    <div
                                        className="p-2.5 rounded-xl border flex items-center justify-between gap-2"
                                        style={{
                                            backgroundColor: 'var(--bg-secondary)',
                                            borderColor: 'var(--border-color)',
                                        }}
                                    >
                                        <div className="min-w-0">
                                            <p className="text-[10px] font-bold uppercase inline-flex items-center gap-1" style={{ color: 'var(--accent)' }}>
                                                <ShieldAlert className="w-3.5 h-3.5" />
                                                <span>{t('Nearest Police', 'أقرب نقطة شرطة')}</span>
                                            </p>
                                            <p
                                                className="text-xs font-bold truncate"
                                                style={{ color: 'var(--text-primary)' }}
                                            >
                                                {nearestPolice.name}
                                            </p>
                                            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                                                {nearestPolice.distanceKm} {t('km away', 'كم')}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-1.5 shrink-0">
                                            {nearestPolice.phone_number && (
                                                <a
                                                    href={`tel:${nearestPolice.phone_number}`}
                                                    className="p-1.5 rounded-full"
                                                    style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                                                    aria-label={t('Call police station', 'اتصل بقسم الشرطة')}
                                                >
                                                    <span className="material-symbols-outlined text-[15px] block">call</span>
                                                </a>
                                            )}
                                            <a
                                                href={`https://www.google.com/maps/dir/?api=1&destination=${nearestPolice.latitude},${nearestPolice.longitude}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="p-1.5 rounded-full border"
                                                style={{
                                                    borderColor: 'var(--border-color)',
                                                    color: 'var(--accent)',
                                                    backgroundColor: 'var(--bg-card)',
                                                }}
                                                aria-label={t('Police directions', 'الاتجاهات للشرطة')}
                                            >
                                                <span className="material-symbols-outlined text-[15px] block">directions</span>
                                            </a>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* All 6 Critical Emergency Numbers */}
                        <div className="space-y-1.5">
                            <h4
                                className="text-[11px] font-bold uppercase tracking-wider"
                                style={{ color: 'var(--text-muted)' }}
                            >
                                {t('Direct Emergency Hotlines (1-Tap)', 'أرقام الطوارئ المباشرة (اتصال فوري)')}
                            </h4>
                            <div className="grid grid-cols-1 gap-1.5">
                                {EMERGENCY_CONTACTS.map((contact) => {
                                    const ContactIcon = contact.Icon;
                                    return (
                                    <a
                                        key={contact.number}
                                        href={`tel:${contact.number}`}
                                        className="flex items-center justify-between px-3 py-2 rounded-xl border transition-transform duration-150 hover:scale-[1.01]"
                                        style={{
                                            backgroundColor: 'var(--bg-secondary)',
                                            color: 'var(--text-primary)',
                                            borderColor: 'var(--border-color)',
                                        }}
                                    >
                                        <div className="flex items-center gap-2">
                                            <ContactIcon className="w-4 h-4 shrink-0" style={{ color: 'var(--terracotta-warm)' }} />
                                            <span className="font-bold text-xs">
                                                {lang === 'ar' ? contact.nameAr : contact.nameEn}
                                            </span>
                                        </div>
                                        <span
                                            dir="ltr"
                                            className="font-extrabold text-xs px-2 py-0.5 rounded-full"
                                            style={{
                                                color: '#DC2626',
                                                backgroundColor: 'rgba(220, 38, 38, 0.12)',
                                            }}
                                        >
                                            {contact.number}
                                        </span>
                                    </a>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Main SOS Floating Button (z-50 when closed so open Am Sa3eed z-[60] stays cleanly above) */}
            <div
                data-no-print="true"
                className={`no-print fixed ${buttonPositionClass} ${isOpen ? 'z-[62] hidden md:flex' : 'z-50 flex'} print:hidden`}
            >
                <button
                    type="button"
                    onClick={handleToggleDrawer}
                    className={`
                        w-14 h-14 md:w-16 md:h-16 rounded-full flex items-center justify-center shadow-xl transition-transform duration-300 hover:scale-110 cursor-pointer
                        ${isOpen ? 'rotate-45' : 'animate-pulse'}
                    `}
                    style={{
                        backgroundColor: isOpen ? 'var(--text-muted)' : 'var(--terracotta)',
                        color: 'var(--on-terracotta)',
                        boxShadow: isOpen ? 'none' : '0 4px 20px rgba(196, 87, 58, 0.45)',
                    }}
                    aria-label={t('SOS Desert Rescue Emergency', 'طوارئ الإنقاذ الصحراوي SOS')}
                    aria-expanded={isOpen}
                >
                    {isOpen ? (
                        <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    ) : (
                        <div className="flex flex-col items-center">
                            <Siren className="w-5 h-5 md:w-6 md:h-6 text-white" />
                            <span className="text-[10px] font-bold text-white uppercase mt-0.5">SOS</span>
                        </div>
                    )}
                </button>
            </div>
        </>
    );
};

export default SOSButton;
