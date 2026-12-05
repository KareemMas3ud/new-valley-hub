import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
    Check,
    Award,
    Sparkles,
    Landmark,
    BedDouble,
    Star,
    Hospital,
    Siren,
    Phone,
    Volume2,
    Square,
    ExternalLink,
    Navigation,
    MapPin,
} from 'lucide-react';
import {
    getAttractionById,
    getHotels,
    getMuseumArtifacts,
    getServices,
    resolveMediaUrl,
} from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { detectOasisCenter, findNearestItems } from '../utils/geo';
import {
    collectOasisStamp,
    getPassportStamps,
    getUnlockedOasesCount,
    hasCollectedAttraction,
} from '../utils/passport';
import { getOasisByKey } from '../data/oases';
import { localizeRecord } from '../i18n/catalogAr';
import { OasisIcon, AmphoraEmblem } from '../components/BrandIcons';
import {
    speakAudioGuide,
    stopAudioGuide,
    buildMuseumNarration,
    isSpeechSupported,
} from '../utils/audioGuide';

const formatTime = (timeStr) => {
    if (!timeStr) return null;
    const parts = String(timeStr).split(':');
    return parts.length >= 2 ? `${parts[0]}:${parts[1]}` : timeStr;
};

const AttractionDetailPage = () => {
    const { id } = useParams();
    const { lang, isRtl, t } = useLanguage();

    const [detailState, setDetailState] = useState({ id: null, data: null, error: false });
    const [reloadTick, setReloadTick] = useState(0);

    const [hotels, setHotels] = useState([]);
    const [services, setServices] = useState([]);
    const [relatedArtifacts, setRelatedArtifacts] = useState([]);

    // Audio Guide (Human-Sounding Neural Web Speech Engine)
    const [speakingKey, setSpeakingKey] = useState(null);
    const currentSpeechKey = `${id}-${lang}`;
    const isSpeaking = speakingKey === currentSpeechKey;
    const speechSupported = isSpeechSupported();

    // Explorer Passport Stamp — reactive to id changes & window events
    const [passportStamps, setPassportStamps] = useState(() => getPassportStamps());
    const [justStampedId, setJustStampedId] = useState(null);

    const loading = String(detailState.id) !== String(id);
    const rawAttraction = loading ? null : detailState.data;
    const attraction = useMemo(
        () => (rawAttraction ? localizeRecord(rawAttraction, lang, 'attraction') : null),
        [rawAttraction, lang]
    );
    const error = loading ? false : detailState.error;

    const stamped = useMemo(
        () => hasCollectedAttraction(id) || passportStamps.some((s) => String(s.attractionId) === String(id)),
        [id, passportStamps]
    );
    const justStamped = String(justStampedId) === String(id);
    const unlockedOasesCount = useMemo(
        () => getUnlockedOasesCount(passportStamps),
        [passportStamps]
    );

    const handleRetry = useCallback(() => {
        setDetailState({ id: null, data: null, error: false });
        setReloadTick((n) => n + 1);
    }, []);

    useEffect(() => {
        let active = true;
        getAttractionById(id)
            .then((res) => {
                if (active) {
                    setDetailState({ id, data: res.data, error: false });
                }
            })
            .catch((err) => {
                console.error('Error fetching attraction detail:', err);
                if (active) {
                    setDetailState({ id, data: null, error: true });
                }
            });
        return () => {
            active = false;
        };
    }, [id, reloadTick]);

    useEffect(() => {
        let active = true;
        Promise.allSettled([getHotels(), getServices(), getMuseumArtifacts()]).then(
            ([hotelsRes, servicesRes, artifactsRes]) => {
                if (!active) return;
                if (hotelsRes.status === 'fulfilled') {
                    setHotels(Array.isArray(hotelsRes.value?.data) ? hotelsRes.value.data : []);
                }
                if (servicesRes.status === 'fulfilled') {
                    setServices(Array.isArray(servicesRes.value?.data) ? servicesRes.value.data : []);
                }
                if (artifactsRes.status === 'fulfilled') {
                    const list = Array.isArray(artifactsRes.value?.data)
                        ? artifactsRes.value.data
                        : [];
                    setRelatedArtifacts(
                        list.filter((art) => String(art.related_attraction) === String(id))
                    );
                }
            }
        );
        return () => {
            active = false;
        };
    }, [id]);

    // Sync passport state if updated elsewhere
    useEffect(() => {
        const handleUpdate = () => {
            setPassportStamps(getPassportStamps());
        };
        window.addEventListener('nvh-passport-updated', handleUpdate);
        return () => window.removeEventListener('nvh-passport-updated', handleUpdate);
    }, []);

    // Stop speech synthesis on unmount, route change, or language toggle
    useEffect(() => {
        stopAudioGuide();
        return () => {
            stopAudioGuide();
        };
    }, [id, lang]);

    const oasisKey = useMemo(() => {
        if (!rawAttraction) return 'kharga';
        return rawAttraction.oasis_center || detectOasisCenter(rawAttraction);
    }, [rawAttraction]);

    const oasisInfo = useMemo(() => getOasisByKey(oasisKey), [oasisKey]);

    const hasCoords =
        rawAttraction &&
        rawAttraction.latitude !== null &&
        rawAttraction.longitude !== null &&
        Number.isFinite(Number(rawAttraction.latitude)) &&
        Number.isFinite(Number(rawAttraction.longitude));

    const nearestHotels = useMemo(() => {
        if (!hasCoords || hotels.length === 0) return [];
        return findNearestItems(rawAttraction.latitude, rawAttraction.longitude, hotels, 3).map((h) =>
            localizeRecord(h, lang, 'hotel')
        );
    }, [hasCoords, rawAttraction, hotels, lang]);

    const nearestServices = useMemo(() => {
        if (!hasCoords || services.length === 0) return [];
        return findNearestItems(rawAttraction.latitude, rawAttraction.longitude, services, 3).map((s) =>
            localizeRecord(s, lang, 'service')
        );
    }, [hasCoords, rawAttraction, services, lang]);

    const localizedArtifacts = useMemo(
        () => relatedArtifacts.map((art) => localizeRecord(art, lang, 'artifact')),
        [relatedArtifacts, lang]
    );

    const isMuseumRelated = useMemo(() => {
        if (!rawAttraction) return false;
        if (relatedArtifacts.length > 0) return true;
        const nameLower = String(rawAttraction.name || '').toLowerCase();
        return (
            nameLower.includes('new valley museum') ||
            nameLower.includes('متحف الوادي') ||
            nameLower.includes('silica glass')
        );
    }, [rawAttraction, relatedArtifacts]);

    const handleToggleAudioGuide = () => {
        if (!speechSupported || !attraction) return;
        if (isSpeaking) {
            stopAudioGuide();
            setSpeakingKey(null);
            return;
        }

        const oasisName = oasisInfo
            ? lang === 'ar'
                ? oasisInfo.nameAr
                : oasisInfo.nameEn
            : t('New Valley Governorate', 'محافظة الوادي الجديد');

        const feeSpoken =
            parseFloat(attraction.ticket_price) === 0
                ? t('Entry is free.', 'الدخول مجاني.')
                : t(
                      `Entry ticket is ${attraction.ticket_price} Egyptian pounds.`,
                      `سعر تذكرة الدخول ${attraction.ticket_price} جنيه مصري.`
                  );

        const durationSpoken = t(
            `Recommended visit duration is ${attraction.visit_duration_minutes || 60} minutes.`,
            `المدة المقترحة للزيارة ${attraction.visit_duration_minutes || 60} دقيقة.`
        );

        const baseNarration = buildMuseumNarration({
            name: attraction.name,
            description: `${attraction.description || ''} ${durationSpoken} ${feeSpoken}`,
            location: oasisName,
            kind: 'attraction',
            lang,
        });

        setSpeakingKey(currentSpeechKey);
        speakAudioGuide(baseNarration, {
            lang,
            rate: 0.92,
            pitch: 0.98,
            onEnd: () => setSpeakingKey(null),
            onError: () => setSpeakingKey(null),
        });
    };

    const handleCollectStamp = () => {
        if (!rawAttraction) return;
        const updated = collectOasisStamp(oasisKey, rawAttraction.id, rawAttraction.name);
        setPassportStamps(updated);
        setJustStampedId(rawAttraction.id);
    };

    const translateType = (type) => {
        switch (String(type || '').toLowerCase()) {
            case 'natural':
                return t('Natural Wonder', 'معلم طبيعي');
            case 'historical':
                return t('Historical Site', 'موقع أثري');
            case 'cultural':
                return t('Cultural Heritage', 'تراث ثقافي');
            default:
                return type || t('Attraction', 'معلم سياحي');
        }
    };

    if (loading) {
        return (
            <div
                className="min-h-screen pt-10 px-5 md:px-16 mx-auto"
                style={{ backgroundColor: 'var(--bg-primary)', maxWidth: '1280px' }}
            >
                <div className="h-10 w-48 animate-pulse rounded mb-4" style={{ backgroundColor: 'var(--bg-muted)' }} />
                <div className="h-[40vh] w-full animate-pulse rounded-2xl mb-8" style={{ backgroundColor: 'var(--bg-muted)' }} />
                <div className="h-6 w-3/4 animate-pulse rounded mb-4" style={{ backgroundColor: 'var(--bg-muted)' }} />
                <div className="h-6 w-1/2 animate-pulse rounded" style={{ backgroundColor: 'var(--bg-muted)' }} />
            </div>
        );
    }

    if (error || !attraction) {
        return (
            <div
                className="min-h-screen flex items-center justify-center text-center p-5"
                style={{ backgroundColor: 'var(--bg-primary)' }}
            >
                <div className="max-w-md">
                    <span className="material-symbols-outlined text-5xl mb-3 block" style={{ color: 'var(--accent)' }}>
                        {error ? 'cloud_off' : 'location_off'}
                    </span>
                    <h1 className="text-display-md mb-3" style={{ color: 'var(--text-primary)' }}>
                        {error
                            ? t('Unable to Load Landmark', 'تعذر تحميل بيانات المعلم')
                            : t('Attraction Not Found', 'المعلم غير موجود')}
                    </h1>
                    <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
                        {error
                            ? t('Please check your connection and try again.', 'يرجى التحقق من اتصالك والمحاولة مرة أخرى.')
                            : t('The requested site could not be located.', 'تعذر العثور على المعلم المطلوب.')}
                    </p>
                    <div className="flex flex-wrap justify-center gap-3">
                        {error && (
                            <button
                                type="button"
                                onClick={handleRetry}
                                className="px-6 py-3 rounded-full text-label-sm uppercase tracking-widest font-bold cursor-pointer"
                                style={{ backgroundColor: 'var(--accent-hover)', color: 'var(--on-accent-hover)' }}
                            >
                                {t('Try Again', 'إعادة المحاولة')}
                            </button>
                        )}
                        <Link
                            to="/attractions"
                            className="px-6 py-3 rounded-full text-label-sm uppercase tracking-widest transition-colors inline-block font-bold"
                            style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                        >
                            {t('Return to Attractions', 'العودة إلى المعالم')}
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    const openTime = formatTime(attraction.opening_time);
    const closeTime = formatTime(attraction.closing_time);
    const hoursLabel =
        openTime && closeTime ? `${openTime} – ${closeTime}` : t('Open Daily', 'مفتوح يومياً');

    const mapUrl = hasCoords
        ? `/map?lat=${attraction.latitude}&lng=${attraction.longitude}&name=${encodeURIComponent(attraction.name)}`
        : '/map';

    const plannerUrl = `/planner?include=${attraction.id}&name=${encodeURIComponent(attraction.name)}`;
    const ticketNum = parseFloat(attraction.ticket_price);
    const feeLabel =
        !Number.isFinite(ticketNum) || ticketNum === 0
            ? t('Free Entry', 'دخول مجاني')
            : lang === 'ar'
                ? `${ticketNum} ج.م`
                : `EGP ${attraction.ticket_price}`;

    const oasisDisplayName = oasisInfo
        ? (lang === 'ar' ? oasisInfo.nameAr : oasisInfo.nameEn)
        : attraction.address || t('New Valley Governorate', 'محافظة الوادي الجديد');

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
                <div className="absolute inset-0 bg-gradient-to-t from-[#110E0C] via-[#110E0C]/40 to-transparent opacity-95" />

                <div className="absolute bottom-0 left-0 right-0 p-5 md:p-16">
                    <div className="mx-auto" style={{ maxWidth: '1280px' }}>
                        <div className="flex flex-wrap items-center gap-2 mb-4">
                            <span
                                className="inline-flex items-center px-3 py-1 rounded-full text-label-sm uppercase tracking-widest shadow-md"
                                style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                            >
                                {translateType(attraction.attraction_type)}
                            </span>
                            {oasisInfo && (
                                <Link
                                    to={`/attractions?oasis=${oasisInfo.key}`}
                                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold shadow-md backdrop-blur-sm hover:opacity-90"
                                    style={{ backgroundColor: 'rgba(17, 14, 12, 0.72)', color: '#FDE68A', border: '1px solid rgba(245, 158, 11, 0.35)' }}
                                >
                                    <OasisIcon oasisKey={oasisInfo.key} className="w-3.5 h-3.5 text-amber-400" />
                                    <span>{lang === 'ar' ? oasisInfo.nameAr : oasisInfo.nameEn}</span>
                                </Link>
                            )}
                            {stamped && (
                                <span
                                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold shadow-md"
                                    style={{ backgroundColor: 'var(--accent-hover)', color: 'var(--on-accent-hover)' }}
                                >
                                    <Check className="w-3.5 h-3.5" />
                                    {t('Passport Stamped', 'تم ختم الجواز')}
                                </span>
                            )}
                        </div>
                        <h1 className="text-display-lg-mobile md:text-display-lg text-white mb-2 text-shadow-lg">
                            {attraction.name}
                        </h1>
                        <div className="flex flex-wrap items-center gap-4 text-white/90 text-sm md:text-base">
                            <span className="flex items-center gap-1">
                                <span className="material-symbols-outlined text-[20px]">location_on</span>
                                {attraction.address || oasisDisplayName}
                            </span>
                            <span className="flex items-center gap-1">
                                <span className="material-symbols-outlined text-[20px]">schedule</span>
                                {attraction.visit_duration_minutes} {t('mins', 'دقيقة')}
                            </span>
                            <span className="flex items-center gap-1">
                                <span className="material-symbols-outlined text-[20px]">payments</span>
                                {feeLabel}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div
                className="mx-auto px-5 md:px-16 mt-10 grid grid-cols-1 lg:grid-cols-3 gap-10"
                style={{ maxWidth: '1280px' }}
            >
                {/* Left Column */}
                <div className="lg:col-span-2 space-y-8">
                    {/* Interactive Audio Guide + Explorer Passport Action Bar */}
                    <div
                        className="rounded-2xl p-5 border flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 shadow-sm"
                        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                    >
                        {/* Audio Guide TTS */}
                        <div className="flex items-center gap-3 flex-1">
                            <button
                                type="button"
                                onClick={handleToggleAudioGuide}
                                disabled={!speechSupported}
                                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full font-bold text-sm shadow-sm transition-all cursor-pointer disabled:opacity-50"
                                style={
                                    isSpeaking
                                        ? { backgroundColor: 'var(--terracotta-warm)', color: 'var(--on-terracotta)' }
                                        : { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                                }
                            >
                                {isSpeaking ? (
                                    <Square className="w-4 h-4 fill-current" />
                                ) : (
                                    <Volume2 className="w-4 h-4" />
                                )}
                                <span>
                                    {isSpeaking
                                        ? t('Stop Audio Guide', 'إيقاف الدليل الصوتي')
                                        : t('Listen to Audio Guide', 'استمع للدليل الصوتي')}
                                </span>
                            </button>
                            {!speechSupported && (
                                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                                    {t('TTS unavailable in this browser', 'النطق الصوتي غير مدعوم في هذا المتصفح')}
                                </span>
                            )}
                        </div>

                        {/* Collect Oasis Stamp */}
                        <div className="flex items-center gap-3">
                            {stamped ? (
                                <div className="flex flex-wrap items-center gap-2.5">
                                    <span
                                        className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full font-bold text-xs sm:text-sm border ${
                                            justStamped ? 'animate-bounce' : ''
                                        }`}
                                        style={{
                                            backgroundColor: 'rgba(245, 158, 11, 0.14)',
                                            borderColor: 'var(--accent)',
                                            color: 'var(--accent)',
                                        }}
                                    >
                                        <Award className="w-4 h-4" />
                                        <span>
                                            {t('Oasis Stamp Collected!', 'تم جمع ختم الواحة!')} ({unlockedOasesCount}/5)
                                        </span>
                                    </span>
                                    <Link
                                        to="/my-trips"
                                        className="text-xs font-bold underline"
                                        style={{ color: 'var(--accent)' }}
                                    >
                                        {t('View Passport', 'عرض جواز السفر')}
                                    </Link>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={handleCollectStamp}
                                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full font-bold text-sm shadow-sm transition-all hover:scale-[1.02] cursor-pointer border"
                                    style={{
                                        backgroundColor: 'var(--bg-secondary)',
                                        borderColor: 'var(--accent)',
                                        color: 'var(--accent)',
                                    }}
                                >
                                    <Award className="w-4 h-4" />
                                    <span>{t('Collect Oasis Stamp', 'اجمع ختم الواحة')}</span>
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Celebratory Stamp Banner when just stamped */}
                    {justStamped && (
                        <div
                            className="rounded-2xl p-4 border flex flex-wrap items-center justify-between gap-3 animate-fade-in"
                            style={{
                                backgroundColor: 'rgba(245, 158, 11, 0.14)',
                                borderColor: 'var(--accent-hover)',
                            }}
                        >
                            <div className="flex items-center gap-3">
                                <div
                                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                                    style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                                >
                                    <Sparkles className="w-5 h-5" />
                                </div>
                                <div>
                                    <p className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
                                        {t(
                                            `Stamp Unlocked for ${oasisInfo?.nameEn || 'New Valley'}!`,
                                            `تم فتح ختم ${oasisInfo?.nameAr || 'الوادي الجديد'} في جواز المستكشف!`
                                        )}
                                    </p>
                                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                                        {unlockedOasesCount >= 5
                                            ? t(
                                                  'Congratulations! You earned the Oasis Ambassador badge across all 5 centers!',
                                                  'مبروك! حصلت على شارة «سفير الوادي الجديد» لاستكشافك المراكز الخمسة!'
                                              )
                                            : t(
                                                  `You have unlocked ${unlockedOasesCount} of 5 New Valley centers. Collect all 5 to become an Oasis Ambassador!`,
                                                  `فتحت ${unlockedOasesCount} من أصل 5 مراكز في الوادي الجديد. اجمع الـ 5 أختام لتحصل على لقب سفير الوادي الجديد!`
                                              )}
                                    </p>
                                </div>
                            </div>
                            <Link
                                to="/my-trips"
                                className="px-4 py-2 rounded-full text-xs font-bold"
                                style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                            >
                                {t('Open Explorer Passport', 'افتح جواز السفر')}
                            </Link>
                        </div>
                    )}

                    {/* About Section */}
                    <section>
                        <h2 className="text-headline-md mb-4" style={{ color: 'var(--text-primary)' }}>
                            {t('About this place', 'عن هذا المعلم')}
                        </h2>
                        <p className="text-body-lg leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                            {attraction.description}
                        </p>
                    </section>

                    {/* Related Virtual Museum 3D/AR Link */}
                    {isMuseumRelated && (
                        <section
                            className="rounded-2xl p-6 border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-md"
                            style={{
                                background: 'linear-gradient(135deg, var(--bg-secondary), var(--bg-card))',
                                borderColor: 'var(--accent)',
                            }}
                        >
                            <div className="flex items-start gap-4">
                                <div
                                    className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                                    style={{ backgroundColor: 'rgba(245, 158, 11, 0.16)', color: 'var(--accent)' }}
                                >
                                    <AmphoraEmblem className="w-6 h-6" />
                                </div>
                                <div>
                                    <p
                                        className="text-xs font-bold uppercase tracking-wider mb-1"
                                        style={{ color: 'var(--accent)' }}
                                    >
                                        {t('3D & Augmented Reality Collection', 'مجموعة ثلاثية الأبعاد والواقع المعزز')}
                                    </p>
                                    <h3 className="text-lg font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
                                        {t(
                                            'Inspect Related Artifacts in the Virtual Museum',
                                            'استكشف القطع الأثرية المرتبطة في المتحف الافتراضي'
                                        )}
                                    </h3>
                                    <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                                        {localizedArtifacts.length > 0
                                            ? t(
                                                  `View ${localizedArtifacts.map((a) => a.name).join(' & ')} in interactive 360° 3D and AR.`,
                                                  `شاهد ${localizedArtifacts.map((a) => a.name).join(' و ')} بتقنية العرض ثلاثي الأبعاد والواقع المعزز.`
                                              )
                                            : t(
                                                  'Rotate ancient New Valley statues in 360° 3D or place them in your room using AR.',
                                                  'تصفح التماثيل والقطع الأثرية للوادي الجديد بدوران 360° أو اعرضها في غرفتك بالواقع المعزز.'
                                              )}
                                    </p>
                                </div>
                            </div>
                            <Link
                                to="/museum"
                                className="px-6 py-3 rounded-full text-xs sm:text-sm font-bold uppercase tracking-wider shrink-0 inline-flex items-center gap-2 shadow-sm"
                                style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                            >
                                <Landmark className="w-4 h-4" />
                                <span>{t('Open Virtual Museum', 'افتح المتحف الافتراضي')}</span>
                            </Link>
                        </section>
                    )}

                    {/* Visitor Quick Facts */}
                    <section
                        className="rounded-2xl p-6 border"
                        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                    >
                        <h2 className="text-title-lg mb-4" style={{ color: 'var(--text-primary)' }}>
                            {t('Visitor Quick Facts', 'معلومات سريعة للزوار')}
                        </h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                            <div className="p-3.5 rounded-xl" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                                <p className="text-xs uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                                    {t('Location & Oasis', 'الموقع والواحة')}
                                </p>
                                <p className="font-semibold inline-flex items-center gap-1.5 flex-wrap" style={{ color: 'var(--text-primary)' }}>
                                    {oasisInfo ? (
                                        <OasisIcon oasisKey={oasisInfo.key} className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                                    ) : (
                                        <MapPin className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                                    )}
                                    <span>
                                        {oasisDisplayName}
                                        {attraction.address ? ` · ${attraction.address}` : ''}
                                    </span>
                                </p>
                            </div>
                            <div className="p-3.5 rounded-xl" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                                <p className="text-xs uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                                    {t('Visiting Hours', 'ساعات الزيارة')}
                                </p>
                                <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                                    {hoursLabel}
                                </p>
                            </div>
                            <div className="p-3.5 rounded-xl" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                                <p className="text-xs uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                                    {t('Category', 'التصنيف')}
                                </p>
                                <p className="font-semibold capitalize" style={{ color: 'var(--text-primary)' }}>
                                    {translateType(attraction.attraction_type)}
                                </p>
                            </div>
                            {hasCoords && (
                                <div className="p-3.5 rounded-xl" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                                    <p className="text-xs uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                                        {t('GPS Coordinates', 'إحداثيات الـ GPS')}
                                    </p>
                                    <p className="font-semibold font-mono text-xs" style={{ color: 'var(--text-primary)' }}>
                                        {Number(attraction.latitude).toFixed(4)}° N, {Number(attraction.longitude).toFixed(4)}° E
                                    </p>
                                </div>
                            )}
                        </div>
                    </section>

                    {/* Nearby Eco-Lodges & Essential Services */}
                    {(nearestHotels.length > 0 || nearestServices.length > 0) && (
                        <section
                            className="rounded-2xl p-6 border space-y-6"
                            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                        >
                            <div>
                                <h2 className="text-title-lg mb-1" style={{ color: 'var(--text-primary)' }}>
                                    {t(
                                        'Nearby Eco-Lodges & Essential Services',
                                        'أقرب الفنادق البيئية والخدمات الأساسية'
                                    )}
                                </h2>
                                <p className="text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
                                    {t(
                                        'Calculated automatically using real GPS Haversine distance from this landmark.',
                                        'محسوبة تلقائياً بالمسافة الجغرافية الحقيقية (GPS) من هذا المعلم.'
                                    )}
                                </p>
                            </div>

                            {nearestHotels.length > 0 && (
                                <div>
                                    <div className="flex items-center justify-between mb-3">
                                        <h3
                                            className="text-sm font-bold uppercase tracking-wider flex items-center gap-1.5"
                                            style={{ color: 'var(--accent)' }}
                                        >
                                            <BedDouble className="w-4 h-4" />
                                            {t('Nearest Hotels & Eco-Lodges', 'أقرب الفنادق والنُزُل البيئية')}
                                        </h3>
                                        <Link
                                            to={`/hotels?oasis=${oasisKey}`}
                                            className="text-xs font-bold hover:underline"
                                            style={{ color: 'var(--accent)' }}
                                        >
                                            {t('All Hotels', 'كل الفنادق')} {isRtl ? '←' : '→'}
                                        </Link>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                        {nearestHotels.map((hotel) => (
                                            <div
                                                key={hotel.id}
                                                className="p-4 rounded-xl border flex flex-col justify-between"
                                                style={{
                                                    backgroundColor: 'var(--bg-secondary)',
                                                    borderColor: 'var(--border-color)',
                                                }}
                                            >
                                                <div>
                                                    <div className="flex items-center justify-between gap-2 mb-1.5">
                                                        <span
                                                            className="text-[11px] font-bold px-2 py-0.5 rounded-full"
                                                            style={{
                                                                backgroundColor: 'rgba(245, 158, 11, 0.14)',
                                                                color: 'var(--accent)',
                                                            }}
                                                        >
                                                            ~{hotel.roadKm || hotel.distanceKm} {t('km', 'كم')}
                                                        </span>
                                                        <span className="text-xs font-bold inline-flex items-center gap-1" style={{ color: 'var(--accent)' }}>
                                                            <span>{hotel.stars}</span>
                                                            <Star className="w-3 h-3 fill-current" />
                                                            <span>· {hotel.price_range}</span>
                                                        </span>
                                                    </div>
                                                    <h4
                                                        className="font-bold text-sm mb-1 line-clamp-2"
                                                        style={{ color: 'var(--text-primary)' }}
                                                    >
                                                        {hotel.name}
                                                    </h4>
                                                    <p className="text-xs line-clamp-2 mb-3" style={{ color: 'var(--text-muted)' }}>
                                                        {hotel.address || hotel.description}
                                                    </p>
                                                </div>
                                                {hotel.booking_url && (
                                                    <a
                                                        href={hotel.booking_url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="text-xs font-bold inline-flex items-center gap-1 hover:underline"
                                                        style={{ color: 'var(--accent)' }}
                                                    >
                                                        <span>{t('View Stay', 'عرض الإقامة')}</span>
                                                        <ExternalLink className="w-3 h-3" />
                                                    </a>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {nearestServices.length > 0 && (
                                <div>
                                    <div className="flex items-center justify-between mb-3">
                                        <h3
                                            className="text-sm font-bold uppercase tracking-wider flex items-center gap-1.5"
                                            style={{ color: 'var(--accent)' }}
                                        >
                                            <Hospital className="w-4 h-4" />
                                            {t('Nearest Essential Services', 'أقرب الخدمات الأساسية والطوارئ')}
                                        </h3>
                                        <Link
                                            to="/services"
                                            className="text-xs font-bold hover:underline"
                                            style={{ color: 'var(--accent)' }}
                                        >
                                            {t('All Services', 'كل الخدمات')} {isRtl ? '←' : '→'}
                                        </Link>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                        {nearestServices.map((svc) => (
                                            <div
                                                key={svc.id}
                                                className="p-4 rounded-xl border flex flex-col justify-between"
                                                style={{
                                                    backgroundColor: 'var(--bg-secondary)',
                                                    borderColor: 'var(--border-color)',
                                                }}
                                            >
                                                <div>
                                                    <div className="flex items-center justify-between gap-2 mb-1.5">
                                                        <span
                                                            className="text-[11px] font-bold px-2 py-0.5 rounded-full"
                                                            style={{
                                                                backgroundColor: 'var(--bg-card)',
                                                                color: 'var(--accent)',
                                                            }}
                                                        >
                                                            ~{svc.roadKm || svc.distanceKm} {t('km', 'كم')}
                                                        </span>
                                                        {svc.is_emergency && (
                                                            <span
                                                                className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full"
                                                                style={{
                                                                    backgroundColor: '#DC2626',
                                                                    color: '#FFFFFF',
                                                                }}
                                                            >
                                                                <Siren className="w-3 h-3" />
                                                                {t('24/7', 'طوارئ')}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <h4
                                                        className="font-bold text-sm mb-1 line-clamp-2"
                                                        style={{ color: 'var(--text-primary)' }}
                                                    >
                                                        {svc.name}
                                                    </h4>
                                                    <p className="text-[11px] mb-2" style={{ color: 'var(--text-muted)' }}>
                                                        {svc.category_name}
                                                    </p>
                                                </div>
                                                {svc.phone_number && (
                                                    <a
                                                        href={`tel:${svc.phone_number}`}
                                                        className="text-xs font-bold hover:underline inline-flex items-center gap-1"
                                                        style={{ color: 'var(--accent)' }}
                                                        dir="ltr"
                                                    >
                                                        <Phone className="w-3.5 h-3.5" />
                                                        <span>{svc.phone_number}</span>
                                                    </a>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </section>
                    )}
                </div>

                {/* Right Column (Sidebar Actions) */}
                <div className="space-y-6">
                    <div
                        className="p-6 rounded-2xl sticky top-24"
                        style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
                    >
                        <h3 className="text-title-lg mb-6" style={{ color: 'var(--text-primary)' }}>
                            {t('Plan Your Visit', 'خطط لزيارتك')}
                        </h3>

                        <div className="space-y-4 mb-8">
                            <div
                                className="flex justify-between items-center py-2 border-b"
                                style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
                            >
                                <span>{t('Entry Fee', 'رسوم الدخول')}</span>
                                <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
                                    {feeLabel}
                                </span>
                            </div>
                            <div
                                className="flex justify-between items-center py-2 border-b"
                                style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
                            >
                                <span>{t('Recommended Time', 'المدة المقترحة')}</span>
                                <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
                                    {attraction.visit_duration_minutes} {t('mins', 'دقيقة')}
                                </span>
                            </div>
                            <div
                                className="flex justify-between items-center py-2 border-b"
                                style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
                            >
                                <span>{t('Hours', 'ساعات العمل')}</span>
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
                                {t('Add to Trip Plan', 'أضف لخطة الرحلة')}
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
                                {t('View on Map', 'عرض على الخريطة')}
                            </Link>
                            {hasCoords && (
                                <a
                                    href={`https://www.google.com/maps/search/?api=1&query=${attraction.latitude},${attraction.longitude}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-full flex items-center justify-center gap-2 px-6 py-2.5 rounded-full text-xs uppercase tracking-wider font-bold border transition-opacity hover:opacity-80"
                                    style={{
                                        borderColor: 'var(--accent)',
                                        color: 'var(--accent)',
                                    }}
                                >
                                    <Navigation className="w-4 h-4" />
                                    {t('Google Maps Directions', 'الاتجاهات عبر خرائط جوجل')}
                                </a>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AttractionDetailPage;
