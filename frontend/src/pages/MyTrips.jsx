import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    Stamp,
    Trophy,
    Check,
    Star,
    Footprints,
    Bus,
    Car,
    Map as MapIcon,
    Trash2,
    Loader2,
    Download,
    Compass,
    Lock,
    AlertTriangle,
    Leaf,
    Sparkles,
    Camera,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { getMyTrips, deleteTrip, getMySouvenirs, deleteSouvenir } from '../services/api';
import { CORE_FIVE_OASES, getOasisByKey } from '../data/oases';
import { getPassportStamps, getUnlockedOasesCount } from '../utils/passport';
import { localizeRecord } from '../i18n/catalogAr';
import { OasisIcon, AmphoraEmblem } from '../components/BrandIcons';
import LoginModal from '../components/LoginModal';

function ExplorerPassportCard() {
    const { lang, t } = useLanguage();
    const [stamps, setStamps] = useState(() => getPassportStamps());

    useEffect(() => {
        const refresh = () => setStamps(getPassportStamps());
        window.addEventListener('nvh-passport-updated', refresh);
        window.addEventListener('storage', refresh);
        return () => {
            window.removeEventListener('nvh-passport-updated', refresh);
            window.removeEventListener('storage', refresh);
        };
    }, []);

    const unlockedCoreCount = useMemo(() => getUnlockedOasesCount(stamps), [stamps]);
    const isAmbassador = unlockedCoreCount >= CORE_FIVE_OASES.length;
    const progressPct = Math.min(100, Math.round((unlockedCoreCount / CORE_FIVE_OASES.length) * 100));

    const stampsByOasis = useMemo(() => {
        const grouped = {};
        for (const stamp of stamps) {
            const k = String(stamp?.oasisKey || '').toLowerCase();
            if (!grouped[k]) grouped[k] = [];
            grouped[k].push(stamp);
        }
        return grouped;
    }, [stamps]);

    const gilfOasis = getOasisByKey('gilf_kebir');
    const gilfStamps = stampsByOasis.gilf_kebir || [];

    return (
        <section
            className="rounded-3xl border shadow-xl overflow-hidden mb-10"
            style={{
                background: 'linear-gradient(135deg, var(--bg-card), var(--bg-secondary))',
                borderColor: isAmbassador ? 'var(--accent-hover)' : 'var(--border-color)',
            }}
        >
            {/* Top Passport Ribbon */}
            <div
                className="px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b"
                style={{
                    background: 'linear-gradient(135deg, #3D2817, #6B4423)',
                    borderColor: 'rgba(212,175,55,0.35)',
                }}
            >
                <div className="flex items-center gap-3.5 text-white">
                    <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border"
                        style={{
                            backgroundColor: 'rgba(245, 158, 11, 0.2)',
                            borderColor: 'rgba(245, 158, 11, 0.55)',
                            color: '#FDE68A',
                        }}
                    >
                        <Stamp className="w-6 h-6" />
                    </div>
                    <div>
                        <p
                            className="text-[11px] font-bold uppercase tracking-widest"
                            style={{ color: '#F5D08A' }}
                        >
                            {t('Digital Heritage Gamification', 'جواز المستكشف الرقمي')}
                        </p>
                        <h2 className="text-xl sm:text-2xl font-extrabold">
                            {t('5-Oasis Explorer Passport', 'جواز سفر مستكشف الوادي الجديد')}
                        </h2>
                    </div>
                </div>

                {/* Ambassador Badge or Progress Counter */}
                <div className="flex items-center gap-3">
                    {isAmbassador ? (
                        <div
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-full font-extrabold text-xs sm:text-sm shadow-lg"
                            style={{ backgroundColor: '#F59E0B', color: '#1C1C19' }}
                        >
                            <Trophy className="w-4 h-4" />
                            <span>{t('Oasis Ambassador', 'سفير الوادي الجديد')}</span>
                        </div>
                    ) : (
                        <div className="text-start sm:text-end text-white">
                            <p className="text-lg font-extrabold leading-none" style={{ color: '#F5D08A' }}>
                                {unlockedCoreCount} / {CORE_FIVE_OASES.length}
                            </p>
                            <p className="text-[11px] text-white/80">
                                {t('Core Oases Unlocked', 'واحات مفتوحة')}
                            </p>
                        </div>
                    )}
                </div>
            </div>

            <div className="p-6">
                {/* Progress Bar */}
                <div className="mb-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold mb-2">
                        <span style={{ color: 'var(--text-primary)' }}>
                            {isAmbassador
                                ? t(
                                      'All 5 Administrative Centers Explored! You are an Official New Valley Oasis Ambassador.',
                                      'رائع! استكشفت المراكز الإدارية الخمسة وحصلت على لقب «سفير الوادي الجديد»!'
                                  )
                                : t(
                                      'Visit any landmark in each of the 5 centers and tap "Collect Oasis Stamp" to unlock Oasis Ambassador.',
                                      'زُر أي معلم في كل مركز من المراكز الخمسة واضغط «اجمع ختم الواحة» للحصول على شارة سفير الوادي الجديد.'
                                  )}
                        </span>
                        <span style={{ color: 'var(--accent)' }}>
                            {stamps.length} {t(stamps.length === 1 ? 'stamp' : 'stamps', 'ختم')} · {progressPct}%
                        </span>
                    </div>
                    <div
                        className="w-full h-3 rounded-full overflow-hidden border"
                        style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)' }}
                    >
                        <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                                width: `${progressPct}%`,
                                background: 'linear-gradient(90deg, #D97706, #F59E0B, #FDE68A)',
                            }}
                        />
                    </div>
                </div>

                {/* 5 Core Centers Stamp Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                    {CORE_FIVE_OASES.map((oasis) => {
                        const oasisStamps = stampsByOasis[oasis.key] || [];
                        const isStamped = oasisStamps.length > 0;
                        const latest = oasisStamps[oasisStamps.length - 1];
                        const latestName = latest?.attractionName
                            ? localizeRecord({ name: latest.attractionName }, lang, 'attraction').name
                            : '';
                        return (
                            <div
                                key={oasis.key}
                                className={`rounded-2xl p-4 border-2 flex flex-col justify-between transition-all ${
                                    isStamped ? 'shadow-md' : 'border-dashed opacity-85'
                                }`}
                                style={{
                                    backgroundColor: isStamped ? 'var(--bg-card)' : 'var(--bg-primary)',
                                    borderColor: isStamped ? 'var(--accent)' : 'var(--border-color)',
                                }}
                            >
                                <div>
                                    <div className="flex items-center justify-between mb-2">
                                        <div
                                            className="w-9 h-9 rounded-xl flex items-center justify-center"
                                            style={{
                                                backgroundColor: isStamped ? 'rgba(245, 158, 11, 0.16)' : 'var(--bg-secondary)',
                                                color: isStamped ? 'var(--accent)' : 'var(--text-muted)',
                                            }}
                                        >
                                            <OasisIcon oasisKey={oasis.key} className="w-5 h-5" />
                                        </div>
                                        {isStamped ? (
                                            <span
                                                className="inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider"
                                                style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                                            >
                                                <Check className="w-3 h-3" />
                                                {t('Stamped', 'مختوم')}
                                            </span>
                                        ) : (
                                            <span
                                                className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                                                style={{
                                                    backgroundColor: 'var(--bg-secondary)',
                                                    color: 'var(--text-muted)',
                                                }}
                                            >
                                                {t('Locked', 'غير مفتوح')}
                                            </span>
                                        )}
                                    </div>
                                    <h3
                                        className="font-extrabold text-sm mb-1"
                                        style={{ color: 'var(--text-primary)' }}
                                    >
                                        {lang === 'ar' ? oasis.nameAr : oasis.nameEn}
                                    </h3>
                                    {isStamped ? (
                                        <p className="text-[11px] line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                                            {latestName}
                                            {oasisStamps.length > 1
                                                ? ` (+${oasisStamps.length - 1})`
                                                : ''}
                                        </p>
                                    ) : (
                                        <p className="text-[11px] line-clamp-2" style={{ color: 'var(--text-muted)' }}>
                                            {lang === 'ar' ? oasis.specialtyAr : oasis.specialtyEn}
                                        </p>
                                    )}
                                </div>

                                <div className="mt-3 pt-2 border-t" style={{ borderColor: 'var(--border-color)' }}>
                                    <Link
                                        to={`/attractions?oasis=${oasis.key}`}
                                        className="text-[11px] font-bold hover:underline inline-flex items-center gap-1"
                                        style={{ color: 'var(--accent)' }}
                                    >
                                        {isStamped
                                            ? t('Explore More', 'استكشف المزيد')
                                            : t('Collect Stamp', 'اجمع الختم')}
                                    </Link>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Gilf Kebir Deep Sahara Bonus Stamp */}
                {gilfOasis && (
                    <div
                        className="mt-4 rounded-2xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        style={{
                            backgroundColor:
                                gilfStamps.length > 0 ? 'rgba(245, 158, 11, 0.12)' : 'var(--bg-primary)',
                            borderColor:
                                gilfStamps.length > 0 ? 'var(--accent-hover)' : 'var(--border-color)',
                        }}
                    >
                        <div className="flex items-center gap-3">
                            <div
                                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                                style={{
                                    backgroundColor: 'rgba(245, 158, 11, 0.14)',
                                    color: 'var(--accent)',
                                }}
                            >
                                <OasisIcon oasisKey={gilfOasis.key} className="w-5 h-5" />
                            </div>
                            <div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <span
                                        className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full"
                                        style={{
                                            backgroundColor: 'var(--accent-hover)',
                                            color: 'var(--on-accent-hover)',
                                        }}
                                    >
                                        <Star className="w-3 h-3 fill-current" />
                                        {t('Bonus Expedition Stamp', 'ختم استكشافي إضافي')}
                                    </span>
                                    <h4 className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
                                        {lang === 'ar' ? gilfOasis.nameAr : gilfOasis.nameEn}
                                    </h4>
                                </div>
                                <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                                    {gilfStamps.length > 0
                                        ? t(
                                              `Unlocked via ${gilfStamps.map((s) => localizeRecord({ name: s.attractionName }, lang, 'attraction').name).join(', ')}`,
                                              `تم الفتح عبر: ${gilfStamps.map((s) => localizeRecord({ name: s.attractionName }, lang, 'attraction').name).join('، ')}`
                                          )
                                        : t(
                                              'Bonus stamp for exploring Gilf Kebir National Park, Cave of Swimmers, or the Great Sand Sea.',
                                              'ختم إضافي لمستكشفي محمية الجلف الكبير أو كهف السباحين أو بحر الرمال الأعظم.'
                                          )}
                                </p>
                            </div>
                        </div>
                        <Link
                            to="/attractions?oasis=gilf_kebir"
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold shrink-0 text-center border"
                            style={
                                gilfStamps.length > 0
                                    ? {
                                          backgroundColor: 'var(--accent)',
                                          color: 'var(--on-accent)',
                                          borderColor: 'var(--accent)',
                                      }
                                    : {
                                          backgroundColor: 'var(--bg-card)',
                                          color: 'var(--accent)',
                                          borderColor: 'var(--accent)',
                                      }
                            }
                        >
                            {gilfStamps.length > 0 ? (
                                <>
                                    <Check className="w-3.5 h-3.5" />
                                    <span>{t('Bonus Unlocked', 'تم فتح الختم الإضافي')}</span>
                                </>
                            ) : (
                                t('Discover Deep Sahara', 'استكشف الجلف الكبير')
                            )}
                        </Link>
                    </div>
                )}
            </div>
        </section>
    );
}

function TripCard({ trip, index, token, onDeleted }) {
    const { lang, t } = useLanguage();
    const [deleting, setDeleting] = useState(false);
    const date = new Date(trip.created_at).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });

    const localizedStops = useMemo(() => {
        const stops = Array.isArray(trip.route_data) ? trip.route_data : [];
        return stops.map((s) => {
            if (typeof s === 'string') {
                return localizeRecord({ name: s }, lang, 'attraction').name;
            }
            return localizeRecord(s, lang, 'attraction').name || String(s);
        });
    }, [trip.route_data, lang]);

    const transportConfig = {
        walk: { Icon: Footprints, label: t('Walk / Bike', 'مشي / دراجة'), isEco: true },
        ebus: { Icon: Bus, label: t('Eco-Bus', 'أتوبيس كهربائي'), isEco: true },
        car: { Icon: Car, label: t('Gas Car', 'سيارة بنزين'), isEco: false },
    };
    const modeInfo = transportConfig[trip.transport_mode] || transportConfig.ebus;
    const ModeIcon = modeInfo.Icon;

    const handleDelete = async () => {
        if (!window.confirm(t('Delete this trip?', 'هل تريد حذف هذه الرحلة؟'))) return;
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
            <div
                className="h-1.5 w-full"
                style={{
                    background: modeInfo.isEco
                        ? 'linear-gradient(90deg, var(--accent), var(--eco))'
                        : 'linear-gradient(90deg, var(--accent), var(--terracotta))',
                }}
            />
            <div className="p-5">
                <div className="flex items-start justify-between mb-3 gap-2">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                            <p
                                className="text-[10px] font-bold uppercase tracking-widest"
                                style={{ color: 'var(--text-muted)' }}
                            >
                                {t(`Trip #${index + 1}`, `رحلة #${index + 1}`)}
                            </p>
                            <span
                                className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full"
                                style={{
                                    backgroundColor: modeInfo.isEco ? 'var(--eco-light)' : 'var(--bg-secondary)',
                                    color: modeInfo.isEco ? 'var(--eco)' : 'var(--accent)',
                                }}
                            >
                                <ModeIcon className="w-3 h-3" />
                                {modeInfo.label}
                            </span>
                        </div>
                        <h3
                            className="text-base font-extrabold leading-tight truncate"
                            style={{ color: 'var(--text-primary)' }}
                        >
                            {localizedStops.length > 0
                                ? localizedStops.slice(0, 2).join(' → ') +
                                  (localizedStops.length > 2 ? ` +${localizedStops.length - 2}` : '')
                                : t('New Valley Journey', 'رحلة الوادي الجديد')}
                        </h3>
                    </div>
                    <MapIcon className="w-5 h-5 shrink-0" style={{ color: 'var(--accent)' }} />
                </div>

                <div className="grid grid-cols-3 gap-2 mb-3">
                    {[
                        [t('Stops', 'المحطات'), localizedStops.length, false],
                        [t('CO₂ kg', 'كجم CO₂'), Number(trip.total_co2 || 0).toFixed(1), true],
                        [t('Saved', 'التاريخ'), date, false],
                    ].map(([label, val, isEcoStat]) => (
                        <div
                            key={label}
                            className="border rounded-xl p-2 text-center"
                            style={{
                                backgroundColor: isEcoStat ? 'var(--eco-light)' : 'var(--bg-secondary)',
                                borderColor: isEcoStat ? 'var(--eco)' : 'var(--border-color)',
                            }}
                        >
                            <p
                                className="text-[9px] uppercase tracking-wide mb-0.5"
                                style={{ color: isEcoStat ? 'var(--eco)' : 'var(--text-muted)' }}
                            >
                                {label}
                            </p>
                            <p
                                className="text-xs font-extrabold leading-tight"
                                style={{ color: isEcoStat ? 'var(--eco)' : 'var(--text-primary)' }}
                            >
                                {val}
                            </p>
                        </div>
                    ))}
                </div>

                <div className="space-y-1.5">
                    {localizedStops.slice(0, 3).map((s, i) => (
                        <div
                            key={`${s}-${i}`}
                            className="flex items-center gap-2 text-xs"
                            style={{ color: 'var(--text-secondary)' }}
                        >
                            <span
                                className="w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold shrink-0"
                                style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                            >
                                {i + 1}
                            </span>
                            <span className="truncate">{s}</span>
                        </div>
                    ))}
                    {localizedStops.length > 3 && (
                        <p className="text-[10px] italic ps-6" style={{ color: 'var(--text-muted)' }}>
                            {t(`+${localizedStops.length - 3} more stops`, `+${localizedStops.length - 3} محطات أخرى`)}
                        </p>
                    )}
                </div>

                <button
                    type="button"
                    onClick={handleDelete}
                    disabled={deleting}
                    className="mt-4 w-full flex items-center justify-center gap-1.5 text-xs font-bold border py-2 rounded-xl transition-all duration-200 cursor-pointer disabled:opacity-50 text-red-600 dark:text-red-400 border-red-500/30 hover:bg-red-500/10"
                >
                    {deleting ? (
                        <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>{t('Deleting...', 'جارٍ الحذف...')}</span>
                        </>
                    ) : (
                        <>
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{t('Delete Trip', 'حذف الرحلة')}</span>
                        </>
                    )}
                </button>
            </div>
        </div>
    );
}

function SouvenirCard({ souvenir, token, onDeleted }) {
    const { lang, t } = useLanguage();
    const [deleting, setDeleting] = useState(false);
    const date = new Date(souvenir.created_at).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });

    const handleDelete = async () => {
        if (!window.confirm(t('Delete this souvenir?', 'هل تريد حذف هذا التذكار؟'))) return;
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
            <img
                src={souvenir.image_data}
                alt={souvenir.caption || t('Souvenir', 'تذكار رقمي')}
                className="w-full aspect-video object-cover"
            />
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
                        download={`souvenir-${souvenir.id}.jpg`}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 text-center text-xs font-bold border py-2 rounded-xl transition-all"
                        style={{
                            backgroundColor: 'var(--bg-secondary)',
                            borderColor: 'var(--border-color)',
                            color: 'var(--text-primary)',
                        }}
                    >
                        <Download className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                        <span>{t('Download', 'تحميل')}</span>
                    </a>
                    <button
                        type="button"
                        onClick={handleDelete}
                        disabled={deleting}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 text-xs font-bold border py-2 rounded-xl transition-all cursor-pointer disabled:opacity-50 text-red-600 dark:text-red-400 border-red-500/30 hover:bg-red-500/10"
                    >
                        {deleting ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                            <>
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>{t('Delete', 'حذف')}</span>
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}

const MyTrips = () => {
    const { user, accessToken } = useAuth();
    const { t } = useLanguage();
    const token = accessToken || localStorage.getItem('nvh_access');

    const [trips, setTrips] = useState([]);
    const [souvenirs, setSouvenirs] = useState([]);
    const [loadedToken, setLoadedToken] = useState(null);
    const [error, setError] = useState(null);
    const [showLogin, setShowLogin] = useState(false);

    const loading = Boolean(token && user && loadedToken !== token);

    useEffect(() => {
        if (!token || !user) return;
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
                setError(
                    t(
                        'Could not load your saved trips right now. Please try again.',
                        'تعذر تحميل رحلاتك المحفوظة حالياً. يرجى المحاولة مرة أخرى.'
                    )
                );
            })
            .finally(() => {
                if (active) setLoadedToken(token);
            });

        return () => {
            active = false;
        };
    }, [token, user, t]);

    const displayName = user?.email ? user.email.split('@')[0] : t('Explorer', 'المستكشف');

    return (
        <div className="container mx-auto px-4 py-10 max-w-5xl min-h-[75vh]">
            {/* Header */}
            <div className="text-center mb-8">
                <span
                    className="inline-flex items-center gap-1.5 text-xs font-bold px-4 py-1.5 rounded-full mb-3 tracking-wide uppercase border"
                    style={{
                        backgroundColor: 'var(--bg-secondary)',
                        color: 'var(--accent)',
                        borderColor: 'var(--border-color)',
                    }}
                >
                    <Compass className="w-3.5 h-3.5" />
                    <span>{t('My Explorer Dashboard', 'لوحة المستكشف الخاصة بي')}</span>
                </span>
                <h1 className="text-3xl md:text-4xl font-extrabold mb-2" style={{ color: 'var(--text-primary)' }}>
                    {user ? (
                        <>
                            {t('Welcome back,', 'أهلاً بعودتك،')}{' '}
                            <span style={{ color: 'var(--accent)' }}>{displayName}</span>
                        </>
                    ) : (
                        t('Explorer Passport & Saved Trips', 'جواز المستكشف والرحلات المحفوظة')
                    )}
                </h1>
                <p className="text-sm max-w-lg mx-auto" style={{ color: 'var(--text-secondary)' }}>
                    {t(
                        'Track your 5-Oasis Explorer Passport stamps, saved eco-itineraries, and digital souvenirs.',
                        'تابع أختام جواز سفر المراكز الخمسة، برامج رحلاتك البيئية، وتذكاراتك الرقمية من الوادي الجديد.'
                    )}
                </p>
            </div>

            {/* 5-Oasis Explorer Passport (always accessible even before sign-in!) */}
            <ExplorerPassportCard />

            {!user ? (
                <div
                    className="rounded-3xl border p-8 sm:p-12 text-center shadow-sm"
                    style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                >
                    <div
                        className="w-14 h-14 mx-auto mb-4 rounded-2xl flex items-center justify-center border"
                        style={{
                            backgroundColor: 'rgba(245, 158, 11, 0.14)',
                            borderColor: 'rgba(245, 158, 11, 0.35)',
                            color: 'var(--accent)',
                        }}
                    >
                        <Lock className="w-7 h-7" />
                    </div>
                    <h2 className="text-2xl font-extrabold mb-2" style={{ color: 'var(--text-primary)' }}>
                        {t('Sign In for Cloud Trips & Souvenirs', 'سجّل الدخول لحفظ الرحلات والتذكارات')}
                    </h2>
                    <p className="mb-6 max-w-md mx-auto text-sm" style={{ color: 'var(--text-secondary)' }}>
                        {t(
                            'Your Explorer Passport stamps are saved on this device. Sign in to sync saved AI eco-itineraries and digital souvenirs across devices.',
                            'أختام جواز السفر محفوظة على جهازك. سجّل الدخول لعرض ومزامنة برامج الرحلات البيئية والتذكارات الرقمية.'
                        )}
                    </p>
                    <div className="flex flex-wrap justify-center gap-3">
                        <button
                            type="button"
                            onClick={() => setShowLogin(true)}
                            className="font-bold px-8 py-3 rounded-full transition-all shadow-md cursor-pointer text-sm"
                            style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                        >
                            {t('Sign In / Create Account', 'تسجيل الدخول / إنشاء حساب')}
                        </button>
                        <Link
                            to="/planner"
                            className="font-bold px-8 py-3 rounded-full transition-all border text-sm"
                            style={{
                                backgroundColor: 'var(--bg-secondary)',
                                borderColor: 'var(--border-color)',
                                color: 'var(--text-primary)',
                            }}
                        >
                            {t('Go to Trip Planner', 'اذهب لمخطط الرحلات')}
                        </Link>
                    </div>
                    <LoginModal open={showLogin} onClose={() => setShowLogin(false)} />
                </div>
            ) : loading ? (
                <div className="py-16 flex items-center justify-center">
                    <div className="text-center">
                        <div
                            className="w-12 h-12 border-4 border-t-transparent rounded-full animate-spin mx-auto mb-4"
                            style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }}
                        />
                        <p className="font-semibold" style={{ color: 'var(--text-secondary)' }}>
                            {t('Loading your saved trips...', 'جارٍ تحميل رحلاتك وتذكاراتك...')}
                        </p>
                    </div>
                </div>
            ) : error ? (
                <div
                    className="rounded-2xl p-8 text-center border"
                    style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--terracotta-warm)' }}
                >
                    <AlertTriangle className="w-10 h-10 mx-auto mb-3" style={{ color: 'var(--terracotta-warm)' }} />
                    <p className="text-red-600 dark:text-red-400 font-semibold">{error}</p>
                </div>
            ) : (
                <>
                    {/* Saved Trips */}
                    <h2 className="text-xl font-extrabold mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                        <Leaf className="w-5 h-5" style={{ color: 'var(--eco)' }} />
                        <span>{t('Saved Eco-Trips', 'الرحلات البيئية المحفوظة')}</span>
                        <span className="text-sm font-normal" style={{ color: 'var(--text-muted)' }}>
                            ({trips.length})
                        </span>
                    </h2>
                    {trips.length === 0 ? (
                        <div
                            className="rounded-2xl border-2 border-dashed p-12 text-center mb-10"
                            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                        >
                            <AmphoraEmblem className="w-12 h-12 mx-auto mb-3" style={{ color: 'var(--accent)' }} />
                            <p className="font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
                                {t('No trips saved yet', 'لا توجد رحلات محفوظة بعد')}
                            </p>
                            <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
                                {t(
                                    'Generate an itinerary and save it to track your sustainable routes here.',
                                    'أنشئ برنامج رحلة بالذكاء الاصطناعي واحفظه لمتابعة مساراتك المستدامة هنا.'
                                )}
                            </p>
                            <Link
                                to="/planner"
                                className="inline-flex items-center gap-2 font-bold px-6 py-2.5 rounded-full transition-all shadow-md"
                                style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                            >
                                <Sparkles className="w-4 h-4" />
                                <span>{t('Plan a Trip', 'خطط لرحلتك')}</span>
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
                                    onDeleted={(deletedId) =>
                                        setTrips((prev) => prev.filter((item) => item.id !== deletedId))
                                    }
                                />
                            ))}
                        </div>
                    )}

                    {/* Saved Souvenirs */}
                    <h2 className="text-xl font-extrabold mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                        <Camera className="w-5 h-5" style={{ color: 'var(--accent)' }} />
                        <span>{t('My Saved Souvenirs', 'تذكاراتي الرقمية المحفوظة')}</span>
                        <span className="text-sm font-normal" style={{ color: 'var(--text-muted)' }}>
                            ({souvenirs.length})
                        </span>
                    </h2>
                    {souvenirs.length === 0 ? (
                        <div
                            className="rounded-2xl border-2 border-dashed p-12 text-center"
                            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                        >
                            <Camera className="w-12 h-12 mx-auto mb-3" style={{ color: 'var(--accent)' }} />
                            <p className="font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
                                {t('No souvenirs saved yet', 'لا توجد تذكارات محفوظة بعد')}
                            </p>
                            <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
                                {t(
                                    'Create a digital souvenir and save it to your profile.',
                                    'صمّم بطاقة تذكارية للوادي الجديد واحفظها في حسابك.'
                                )}
                            </p>
                            <Link
                                to="/souvenir"
                                className="inline-flex items-center gap-2 font-bold px-6 py-2.5 rounded-full transition-all shadow-md"
                                style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                            >
                                <Camera className="w-4 h-4" />
                                <span>{t('Make a Souvenir', 'اصنع تذكاراً رقمياً')}</span>
                            </Link>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                            {souvenirs.map((s) => (
                                <SouvenirCard
                                    key={s.id}
                                    souvenir={s}
                                    token={token}
                                    onDeleted={(deletedId) =>
                                        setSouvenirs((prev) => prev.filter((x) => x.id !== deletedId))
                                    }
                                />
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default MyTrips;
