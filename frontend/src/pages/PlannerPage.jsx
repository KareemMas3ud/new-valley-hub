import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import QRCode from 'react-qr-code';
import {
    MapPin,
    X,
    AlertTriangle,
    Check,
    Sparkles,
    Lightbulb,
    Star,
    Leaf,
    Palmtree,
    BedDouble,
    Printer,
    QrCode,
    ExternalLink,
    Siren,
} from 'lucide-react';
import { generateItinerary, getHotels, resolveMediaUrl, saveTripApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { co2ToDatePalms, detectOasisCenter, findNearestItems } from '../utils/geo';
import { getOasisByKey } from '../data/oases';
import { localizeRecord, localizePlannerItinerary, localizeOasisName } from '../i18n/catalogAr';
import TripPlanner from '../components/TripPlanner';
import ItineraryRouteMap from '../components/ItineraryRouteMap';
import RevealOnScroll from '../components/RevealOnScroll';
import LoginModal from '../components/LoginModal';

const EMERGENCY_PASS_NUMBERS = [
    { labelEn: 'Ambulance', labelAr: 'الإسعاف', num: '123' },
    { labelEn: 'Police', labelAr: 'الشرطة', num: '122' },
    { labelEn: 'Tourist Police', labelAr: 'شرطة السياحة', num: '126' },
    { labelEn: 'Fire / Civil Prot.', labelAr: 'الحماية المدنية', num: '180' },
    { labelEn: 'Highway Rescue', labelAr: 'إغاثة الطرق السريعة', num: '01221110000' },
];

const PlannerPage = () => {
    const { lang, isRtl, t } = useLanguage();
    const [searchParams, setSearchParams] = useSearchParams();
    const initialIncludeId = searchParams.get('include');
    const initialIncludeName = searchParams.get('name');

    const [mustInclude, setMustInclude] = useState(() =>
        initialIncludeId
            ? { id: Number(initialIncludeId), name: initialIncludeName || `Attraction #${initialIncludeId}` }
            : null
    );
    const [formData, setFormData] = useState({ days: 3, budget: 'medium', interests: [] });
    const [daysInput, setDaysInput] = useState('3');
    const [itinerary, setItinerary] = useState(null);
    const [aiMeta, setAiMeta] = useState({ ai_powered: false, summary: '' });
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [estimatedCost, setEstimatedCost] = useState(0);
    const [hotels, setHotels] = useState([]);
    const [showEcoPass, setShowEcoPass] = useState(false);
    const [ecoStats, setEcoStats] = useState({
        transport_mode: 'ebus',
        total_co2: 0,
        total_km: 0,
        pct: 75,
        saved_co2: 0,
    });

    const { user, accessToken } = useAuth();
    const [showModal, setShowModal] = useState(false);
    const [saveStatus, setSaveStatus] = useState(null);

    // Fetch hospitality catalog once to recommend nearby Oasis Eco-Lodges per day
    useEffect(() => {
        let mounted = true;
        getHotels()
            .then((res) => {
                if (mounted && Array.isArray(res.data)) {
                    setHotels(res.data);
                }
            })
            .catch(() => {
                // Non-critical: itinerary still renders cleanly without lodge cards
            });
        return () => {
            mounted = false;
        };
    }, []);

    const interestOptions = [
        { key: 'natural', label: t('Eco-Tours', 'السياحة البيئية'), icon: 'park' },
        { key: 'historical', label: t('Heritage', 'الآثار والتاريخ'), icon: 'account_balance' },
        { key: 'cultural', label: t('Culture', 'التراث والثقافة'), icon: 'palette' },
    ];

    const handleEcoChange = useCallback((stats) => {
        setEcoStats(stats);
    }, []);

    const clearMustInclude = () => {
        setMustInclude(null);
        const nextParams = new URLSearchParams(searchParams);
        nextParams.delete('include');
        nextParams.delete('name');
        setSearchParams(nextParams, { replace: true });
    };

    const handleInterestChange = (interest) => {
        setFormData((prev) => {
            const newInterests = prev.interests.includes(interest)
                ? prev.interests.filter((i) => i !== interest)
                : [...prev.interests, interest];
            return { ...prev, interests: newInterests };
        });
    };

    const handleDaysChange = (e) => {
        const val = e.target.value;
        setDaysInput(val);
        const parsed = parseInt(val, 10);
        if (!Number.isNaN(parsed)) {
            setFormData((prev) => ({ ...prev, days: Math.min(7, Math.max(1, parsed)) }));
        }
    };

    const handleDaysBlur = () => {
        const parsed = parseInt(daysInput, 10);
        const safeDays = Number.isNaN(parsed) ? 3 : Math.min(7, Math.max(1, parsed));
        setDaysInput(String(safeDays));
        setFormData((prev) => ({ ...prev, days: safeDays }));
    };

    const executeSave = async () => {
        const token = accessToken || localStorage.getItem('nvh_access');
        if (!token) {
            setShowModal(true);
            return;
        }

        setSaveStatus('saving');
        const stops = itinerary ? itinerary.flatMap((d) => d.activities).map((a) => a.name) : [];
        try {
            await saveTripApi(
                {
                    transport_mode: ecoStats.transport_mode || 'ebus',
                    total_co2: Number(ecoStats.total_co2 || 0),
                    route_data: stops,
                },
                token
            );
            setSaveStatus('ok');
            setTimeout(() => setSaveStatus(null), 3500);
        } catch (err) {
            console.error('[PlannerPage] save error:', err?.response?.data ?? err.message);
            setSaveStatus('error');
            setTimeout(() => setSaveStatus(null), 3500);
        }
    };

    const handleLoginSuccess = () => {
        setShowModal(false);
        setTimeout(executeSave, 80);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const parsed = parseInt(daysInput, 10);
        const safeDays = Number.isNaN(parsed) ? 3 : Math.min(7, Math.max(1, parsed));
        setDaysInput(String(safeDays));

        setLoading(true);
        setErrorMsg('');
        try {
            const payload = {
                days: safeDays,
                budget: formData.budget,
                interests: formData.interests,
                ...(mustInclude?.id ? { must_include_id: mustInclude.id } : {}),
            };
            const res = await generateItinerary(payload);
            if (res.data?.itinerary) {
                setItinerary(res.data.itinerary);
                setEstimatedCost(res.data.total_estimated_cost ?? 0);
                setAiMeta({
                    ai_powered: Boolean(res.data.ai_powered),
                    summary: res.data.summary || '',
                });
            } else {
                setItinerary(Array.isArray(res.data) ? res.data : []);
            }
        } catch (err) {
            console.error('Error generating plan:', err);
            setErrorMsg(
                t(
                    'Could not generate an itinerary right now. Please try again.',
                    'تعذر إنشاء خطة الرحلة حالياً. يرجى المحاولة مجدداً.'
                )
            );
        } finally {
            setLoading(false);
        }
    };

    const localizedItinerary = useMemo(
        () => (itinerary ? localizePlannerItinerary(itinerary, lang) : null),
        [itinerary, lang]
    );

    const localizedSummary = useMemo(() => {
        if (!aiMeta.summary) return '';
        if (lang !== 'ar') return aiMeta.summary;
        return localizePlannerItinerary({ summary: aiMeta.summary, itinerary: [] }, lang)?.summary || aiMeta.summary;
    }, [aiMeta.summary, lang]);

    // Match 1-2 nearest Oasis Eco-Lodges per itinerary day using GPS centroid & oasis center
    const dayLodgeMatches = useMemo(() => {
        if (!itinerary || hotels.length === 0) return {};

        const matches = {};
        itinerary.forEach((day) => {
            const acts = day.activities || [];
            if (acts.length === 0) return;

            const validCoords = acts
                .map((a) => ({ lat: Number(a.latitude), lng: Number(a.longitude) }))
                .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng) && (p.lat !== 0 || p.lng !== 0));

            const oasisKey =
                (acts[0]?.oasis_center && getOasisByKey(acts[0].oasis_center)?.key) ||
                detectOasisCenter(acts[0]);
            const oasisMeta = getOasisByKey(oasisKey);

            let refLat = oasisMeta?.lat ?? 25.439;
            let refLng = oasisMeta?.lng ?? 30.5586;

            if (validCoords.length > 0) {
                refLat = validCoords.reduce((sum, p) => sum + p.lat, 0) / validCoords.length;
                refLng = validCoords.reduce((sum, p) => sum + p.lng, 0) / validCoords.length;
            }

            // Prefer hotels matching same oasis center or within 120km
            const nearest = findNearestItems(refLat, refLng, hotels, 4);
            const sameOasis = nearest.filter((h) => detectOasisCenter(h) === oasisKey || h.distanceKm <= 120);
            const chosen = (sameOasis.length > 0 ? sameOasis : nearest)
                .slice(0, 2)
                .map((h) => localizeRecord(h, lang, 'hotel'));

            matches[day.day] = {
                oasisKey,
                oasisName: oasisMeta ? (lang === 'ar' ? oasisMeta.nameAr : oasisMeta.nameEn) : localizeOasisName(oasisKey, lang),
                hotels: chosen,
            };
        });

        return matches;
    }, [itinerary, hotels, lang]);

    const ecoBarPct = itinerary
        ? Math.max(10, Math.min(100, ecoStats.pct))
        : formData.interests.includes('natural')
            ? 92
            : formData.interests.length > 0
                ? 82
                : 75;

    const palmsEquivalent = co2ToDatePalms(ecoStats.saved_co2);

    const budgetLabel =
        formData.budget === 'high'
            ? t('Exclusive Reserve (High-End)', 'تجربة فاخرة (مستوى مرتفع)')
            : formData.budget === 'low'
                ? t('Minimalist Nomad', 'رحالة اقتصادي (ميزانية محدودة)')
                : t('Balanced Explorer', 'مستكشف متوازن (ميزانية متوسطة)');

    const ecoPassQrValue = useMemo(() => {
        const origin = typeof window !== 'undefined' ? window.location.origin : 'https://new-valley-hub.vercel.app';
        const stopCount = itinerary ? itinerary.flatMap((d) => d.activities || []).length : 0;
        return `${origin}/planner?days=${formData.days}&budget=${formData.budget}&stops=${stopCount}`;
    }, [itinerary, formData.days, formData.budget]);

    const handlePrintPass = () => {
        window.print();
    };

    return (
        <div className="flex-grow pt-6 pb-16 md:pt-10 md:pb-24 px-5 md:px-16 mx-auto w-full" style={{ maxWidth: '1280px' }}>
            <div className={`grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 relative ${showEcoPass ? 'print:hidden' : ''}`}>
                {/* Background Decorative Element */}
                <div
                    className="absolute top-0 right-0 w-2/3 h-[520px] rounded-full blur-3xl opacity-40 -z-10 translate-x-1/4 -translate-y-1/4 pointer-events-none"
                    style={{ backgroundColor: 'var(--bg-secondary)' }}
                />

                {/* LEFT PANEL — Form */}
                <div className="lg:col-span-4 flex flex-col gap-6 lg:sticky lg:top-24 self-start">
                    <div className="space-y-3">
                        <h1 className="text-display-lg-mobile md:text-display-md leading-tight" style={{ color: 'var(--text-primary)' }}>
                            {t('Design Your Serenity', 'صمّم رحلتك البيئية الذكية')}
                        </h1>
                        <p className="text-body-md" style={{ color: 'var(--text-secondary)' }}>
                            {t(
                                "Let our AI craft a geographically smart itinerary across New Valley's oases tailored to your budget and pace.",
                                'دع الذكاء الاصطناعي يصمم لك برنامجاً ذكياً مترابطاً جغرافياً عبر واحات الوادي الجديد وفق ميزانيتك واهتماماتك.'
                            )}
                        </p>
                    </div>

                    {/* Glass Form Card */}
                    <div
                        className="rounded-2xl p-6 md:p-7 shadow-lg relative overflow-hidden border"
                        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                    >
                        <form onSubmit={handleSubmit} className="space-y-7 relative z-10">
                            {mustInclude && (
                                <div
                                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-semibold"
                                    style={{
                                        backgroundColor: 'var(--bg-secondary)',
                                        borderColor: 'var(--accent)',
                                        color: 'var(--text-primary)',
                                    }}
                                >
                                    <span className="truncate inline-flex items-center gap-1.5">
                                        <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                                        <span>{t('Must include:', 'يجب تضمين:')}</span>
                                        <strong style={{ color: 'var(--accent)' }}>
                                            {localizeRecord({ name: mustInclude.name }, lang, 'attraction').name}
                                        </strong>
                                    </span>
                                    <button
                                        type="button"
                                        onClick={clearMustInclude}
                                        className="shrink-0 hover:opacity-70 cursor-pointer"
                                        aria-label={t('Remove included attraction', 'إزالة المعلم المحدد')}
                                    >
                                        <X className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            )}

                            {/* Duration */}
                            <div className="space-y-2">
                                <label
                                    htmlFor="planner-days"
                                    className="text-label-sm uppercase tracking-widest flex items-center gap-2"
                                    style={{ color: 'var(--text-secondary)' }}
                                >
                                    <span className="material-symbols-outlined text-[16px]">calendar_month</span>{' '}
                                    {t('Duration (1–7 Days)', 'المدة (١ إلى ٧ أيام)')}
                                </label>
                                <input
                                    id="planner-days"
                                    type="number"
                                    min="1"
                                    max="7"
                                    value={daysInput}
                                    onChange={handleDaysChange}
                                    onBlur={handleDaysBlur}
                                    className="w-full bg-transparent border-0 border-b py-2 px-0 text-base sm:text-sm focus:ring-0 focus:outline-none transition-colors"
                                    style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
                                    placeholder="3"
                                />
                            </div>

                            {/* Budget */}
                            <div className="space-y-2">
                                <label
                                    htmlFor="planner-budget"
                                    className="text-label-sm uppercase tracking-widest flex items-center gap-2"
                                    style={{ color: 'var(--text-secondary)' }}
                                >
                                    <span className="material-symbols-outlined text-[16px]">account_balance_wallet</span>{' '}
                                    {t('Pace & Budget', 'الميزانية ونمط الرحلة')}
                                </label>
                                <select
                                    id="planner-budget"
                                    value={formData.budget}
                                    onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                                    className="w-full bg-transparent border-0 border-b py-2 px-0 text-base sm:text-sm focus:ring-0 focus:outline-none cursor-pointer"
                                    style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
                                >
                                    <option value="high">{t('Exclusive Reserve (High-End)', 'تجربة فاخرة (ميزانية مرتفعة)')}</option>
                                    <option value="medium">{t('Balanced Explorer', 'مستكشف متوازن (ميزانية متوسطة)')}</option>
                                    <option value="low">{t('Minimalist Nomad', 'رحالة اقتصادي (ميزانية محدودة)')}</option>
                                </select>
                            </div>

                            {/* Interests */}
                            <div className="space-y-2.5">
                                <label className="text-label-sm uppercase tracking-widest flex items-center gap-2" style={{ color: 'var(--text-secondary)' }}>
                                    <span className="material-symbols-outlined text-[16px]">explore</span>{' '}
                                    {t('Core Interests', 'الاهتمامات الأساسية')}
                                </label>
                                <div className="flex flex-wrap gap-2">
                                    {interestOptions.map((opt) => {
                                        const selected = formData.interests.includes(opt.key);
                                        return (
                                            <button
                                                key={opt.key}
                                                type="button"
                                                onClick={() => handleInterestChange(opt.key)}
                                                className="px-4 py-1.5 rounded-full border text-sm transition-all flex items-center gap-1.5 cursor-pointer font-semibold"
                                                style={
                                                    selected
                                                        ? {
                                                              backgroundColor: 'var(--accent)',
                                                              borderColor: 'var(--accent)',
                                                              color: 'var(--on-accent)',
                                                          }
                                                        : {
                                                              borderColor: 'var(--border-color)',
                                                              color: 'var(--text-primary)',
                                                              backgroundColor: 'var(--bg-secondary)',
                                                          }
                                                }
                                            >
                                                <span className="material-symbols-outlined text-[15px]">{opt.icon}</span>
                                                {opt.label}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {errorMsg && (
                                <p className="text-xs font-semibold text-red-600 dark:text-red-400 flex items-center gap-1.5">
                                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                    <span>{errorMsg}</span>
                                </p>
                            )}

                            {/* Submit */}
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-3.5 rounded-xl transition-all duration-300 flex items-center justify-center gap-2 shadow-md disabled:opacity-60 font-bold cursor-pointer hover:opacity-95"
                                style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                            >
                                <span className={`material-symbols-outlined ${loading ? 'animate-spin' : ''}`}>
                                    {loading ? 'progress_activity' : 'auto_awesome'}
                                </span>
                                {loading
                                    ? t('Crafting Itinerary...', 'جارٍ تصميم البرنامج...')
                                    : t('Generate Itinerary', 'أنشئ خطة الرحلة بالذكاء الاصطناعي')}
                            </button>
                        </form>

                        {/* Save Trip & Print Offline Eco-Pass */}
                        {itinerary && (
                            <div className="mt-6 pt-5 border-t space-y-2.5" style={{ borderColor: 'var(--border-color)' }}>
                                <button
                                    type="button"
                                    onClick={user ? executeSave : () => setShowModal(true)}
                                    disabled={saveStatus === 'saving'}
                                    className="w-full flex items-center justify-center gap-2 py-3 rounded-full transition-all duration-300 disabled:opacity-60 text-sm font-bold cursor-pointer shadow-sm"
                                    style={
                                        user
                                            ? { backgroundColor: 'var(--accent-hover)', color: 'var(--on-accent-hover)' }
                                            : {
                                                  backgroundColor: 'var(--bg-secondary)',
                                                  color: 'var(--text-primary)',
                                                  border: '1px solid var(--border-strong)',
                                              }
                                    }
                                >
                                    {saveStatus === 'saving' ? (
                                        <>
                                            <span className="animate-spin material-symbols-outlined text-[18px]">progress_activity</span>
                                            {t('Saving...', 'جارٍ الحفظ...')}
                                        </>
                                    ) : user ? (
                                        <>
                                            <span className="material-symbols-outlined text-[18px]">bookmark_add</span>
                                            {t(
                                                `Save This Trip (${ecoStats.total_co2.toFixed(1)} kg CO₂)`,
                                                `احفظ هذه الرحلة (${ecoStats.total_co2.toFixed(1)} كجم CO₂)`
                                            )}
                                        </>
                                    ) : (
                                        <>
                                            <span className="material-symbols-outlined text-[18px]">person</span>
                                            {t('Sign In to Save Trip', 'سجّل الدخول لحفظ الرحلة')}
                                        </>
                                    )}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setShowEcoPass(true)}
                                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-full transition-all text-sm font-bold cursor-pointer border"
                                    style={{
                                        backgroundColor: 'rgba(245, 158, 11, 0.12)',
                                        borderColor: 'var(--accent)',
                                        color: 'var(--accent)',
                                    }}
                                >
                                    <QrCode className="w-4 h-4" />
                                    {t('Print / Offline Eco-Pass', 'طباعة / بطاقة الرحلة أوفلاين')}
                                </button>

                                {saveStatus === 'ok' && (
                                    <p className="text-center text-xs font-semibold inline-flex items-center justify-center gap-1 w-full" style={{ color: 'var(--eco)' }}>
                                        <Check className="w-3.5 h-3.5" />
                                        <span>{t('Trip saved to your dashboard!', 'تم حفظ الرحلة في لوحتك بنجاح!')}</span>
                                    </p>
                                )}
                                {saveStatus === 'error' && (
                                    <p className="text-center text-xs font-semibold" style={{ color: 'var(--terracotta-warm)' }}>
                                        {t('Could not save right now. Please try again.', 'تعذر الحفظ الآن. يرجى المحاولة لاحقاً.')}
                                    </p>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Reactive Eco-Analyzer Summary Widget */}
                    <div
                        className="rounded-2xl p-5 flex items-start gap-4 border"
                        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                    >
                        <div
                            className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                            style={{ backgroundColor: 'var(--eco-light)', color: 'var(--eco)' }}
                        >
                            <Leaf className="w-5 h-5" />
                        </div>
                        <div className="flex-1">
                            <h4 className="text-base font-bold leading-tight mb-1" style={{ color: 'var(--eco)' }}>
                                {t('Live Eco-Analyzer', 'المحلل البيئي المباشر')}
                            </h4>
                            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                                {itinerary ? (
                                    lang === 'ar' ? (
                                        <>
                                            المسار الحالي ({ecoStats.total_km} كم) أنظف بنسبة{' '}
                                            <strong style={{ color: 'var(--text-primary)' }}>{ecoStats.pct}%</strong> من السيارة التقليدية، ويوفّر{' '}
                                            <strong style={{ color: 'var(--eco)' }}>{ecoStats.saved_co2.toFixed(1)} كجم CO₂</strong>.
                                        </>
                                    ) : (
                                        <>
                                            Current route ({ecoStats.total_km} km) is{' '}
                                            <strong style={{ color: 'var(--text-primary)' }}>{ecoStats.pct}% cleaner</strong> than a gas car, saving{' '}
                                            <strong style={{ color: 'var(--eco)' }}>{ecoStats.saved_co2.toFixed(1)} kg CO₂</strong>.
                                        </>
                                    )
                                ) : (
                                    t(
                                        'Select interests and generate a plan to measure your oasis-by-oasis CO₂ footprint and savings.',
                                        'اختر اهتماماتك وأنشئ خطة لقياس البصمة الكربونية لرحلتك بين الواحات بدقة GPS.'
                                    )
                                )}
                            </p>
                            <div
                                className="w-full h-1.5 rounded-full mt-3 overflow-hidden"
                                style={{ backgroundColor: 'var(--bg-secondary)' }}
                            >
                                <div
                                    className="h-full rounded-full transition-all duration-500"
                                    style={{ width: `${ecoBarPct}%`, backgroundColor: 'var(--eco)' }}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* RIGHT PANEL — AI Route Map & Timeline */}
                <div className="lg:col-span-8">
                    {localizedItinerary ? (
                        <>
                            <div
                                className="mb-6 flex flex-wrap items-center justify-between gap-3 pb-4 border-b"
                                style={{ borderColor: 'var(--border-color)' }}
                            >
                                <div>
                                    <h2 className="text-headline-lg" style={{ color: 'var(--text-primary)' }}>
                                        {t('Your Curated Journey', 'رحلتك المقترحة')}
                                    </h2>
                                    {localizedSummary && (
                                        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
                                            {localizedSummary}
                                        </p>
                                    )}
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <span
                                        className="inline-flex items-center gap-1.5 text-label-sm uppercase tracking-widest px-3.5 py-1.5 rounded-full font-bold"
                                        style={{
                                            color: 'var(--on-accent)',
                                            backgroundColor: 'var(--accent)',
                                        }}
                                    >
                                        {aiMeta.ai_powered && <Sparkles className="w-3.5 h-3.5" />}
                                        <span>
                                            {aiMeta.ai_powered
                                                ? t('Gemini AI Curated', 'مصممة بذكاء Gemini')
                                                : t('Smart Oasis Route', 'مسار واحات ذكي')}
                                        </span>
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setShowEcoPass(true)}
                                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border cursor-pointer hover:opacity-90"
                                        style={{
                                            backgroundColor: 'var(--bg-secondary)',
                                            borderColor: 'var(--accent)',
                                            color: 'var(--accent)',
                                        }}
                                    >
                                        <Printer className="w-3.5 h-3.5" />
                                        {t('Eco-Pass', 'بطاقة الرحلة')}
                                    </button>
                                </div>
                            </div>

                            {/* Cost Banner */}
                            <div
                                className="rounded-2xl p-5 mb-6 flex flex-wrap items-center justify-between gap-4 shadow-sm border"
                                style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                            >
                                <div>
                                    <h4 className="font-bold text-lg" style={{ color: 'var(--text-primary)' }}>
                                        {t('Estimated Total Cost', 'التكلفة التقديرية الإجمالية')}
                                    </h4>
                                    <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                                        {t(
                                            'Includes oasis lodging, dining, local transport, and entry tickets.',
                                            'تشمل الإقامة في الواحات والوجبات والمواصلات المحلية وتذاكر الدخول.'
                                        )}
                                    </p>
                                </div>
                                <span className="text-3xl font-extrabold" style={{ color: 'var(--accent)' }} dir="ltr">
                                    ≈ {Number(estimatedCost).toLocaleString()}{' '}
                                    <span className="text-lg">{t('EGP', 'ج.م')}</span>
                                </span>
                            </div>

                            {/* Visual Leaflet Itinerary Route Map */}
                            <ItineraryRouteMap itinerary={localizedItinerary} />

                            {/* Timeline (Fixed desktop & RTL dot alignment) */}
                            <div
                                className={
                                    isRtl
                                        ? 'relative mr-3 md:mr-5 pr-7 md:pr-10 space-y-12 pb-8 border-r-2'
                                        : 'relative ml-3 md:ml-5 pl-7 md:pl-10 space-y-12 pb-8 border-l-2'
                                }
                                style={{ borderColor: 'var(--border-color)' }}
                            >
                                {localizedItinerary.map((day) => {
                                    const lodgeInfo = dayLodgeMatches[day.day];
                                    return (
                                        <div key={day.day} className="relative group">
                                            <div
                                                className={`absolute top-1 w-5 h-5 rounded-full group-hover:scale-110 transition-transform duration-300 z-10 ${
                                                    isRtl
                                                        ? '-right-[39px] md:-right-[51px]'
                                                        : '-left-[39px] md:-left-[51px]'
                                                }`}
                                                style={{
                                                    backgroundColor: 'var(--bg-primary)',
                                                    border: '3px solid var(--accent)',
                                                }}
                                            />

                                            <div className="space-y-4">
                                                <div className="flex flex-wrap items-baseline gap-3">
                                                    <h3 className="text-headline-md" style={{ color: 'var(--text-primary)' }}>
                                                        {t(`Day ${day.day}`, `اليوم ${day.day}`)}
                                                    </h3>
                                                    {day.theme && (
                                                        <span
                                                            className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full"
                                                            style={{
                                                                backgroundColor: 'var(--bg-secondary)',
                                                                color: 'var(--accent)',
                                                            }}
                                                        >
                                                            {day.theme}
                                                        </span>
                                                    )}
                                                </div>

                                                {(day.activities || []).map((act, idx) => (
                                                    <div
                                                        key={`${day.day}-${idx}`}
                                                        className="grid grid-cols-1 md:grid-cols-2 gap-5 p-3 rounded-2xl border transition-colors shadow-sm"
                                                        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                                                    >
                                                        {act.image && (
                                                            <div className="h-52 md:h-full min-h-[190px] rounded-xl overflow-hidden relative">
                                                                <img
                                                                    src={resolveMediaUrl(act.image)}
                                                                    alt={act.name}
                                                                    className="w-full h-full object-cover"
                                                                />
                                                                <div
                                                                    className="absolute top-3 left-3 px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wide shadow"
                                                                    style={{
                                                                        backgroundColor: 'var(--bg-card)',
                                                                        color: 'var(--text-primary)',
                                                                    }}
                                                                >
                                                                    {act.time}
                                                                </div>
                                                            </div>
                                                        )}
                                                        <div className={`p-3 md:p-5 flex flex-col justify-center ${!act.image ? 'md:col-span-2' : ''}`}>
                                                            {act.id ? (
                                                                <Link
                                                                    to={`/attractions/${act.id}`}
                                                                    className="text-xl font-bold mb-2 hover:underline inline-flex items-center gap-1.5"
                                                                    style={{ color: 'var(--accent)' }}
                                                                >
                                                                    <span>{act.name}</span>
                                                                    <ExternalLink className="w-4 h-4 shrink-0" />
                                                                </Link>
                                                            ) : (
                                                                <h4 className="text-xl font-bold mb-2" style={{ color: 'var(--accent)' }}>
                                                                    {act.name}
                                                                </h4>
                                                            )}
                                                            <p className="text-sm mb-3 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                                                                {act.description}
                                                            </p>
                                                            {act.tip && (
                                                                <p
                                                                    className="text-xs px-3 py-2 rounded-lg border flex items-start gap-1.5"
                                                                    style={{
                                                                        backgroundColor: 'var(--bg-secondary)',
                                                                        borderColor: 'var(--border-color)',
                                                                        color: 'var(--text-primary)',
                                                                    }}
                                                                >
                                                                    <Lightbulb className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: 'var(--accent)' }} />
                                                                    <span>
                                                                        <strong>{t('Tip:', 'نصيحة:')}</strong> {act.tip}
                                                                    </span>
                                                                </p>
                                                            )}
                                                            {!act.image && (
                                                                <span className="mt-2 text-label-sm uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
                                                                    {act.time}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))}

                                                {(!day.activities || day.activities.length === 0) && (
                                                    <p className="italic text-body-md" style={{ color: 'var(--text-muted)' }}>
                                                        {t(
                                                            'Relax and explore the local markets and hot springs.',
                                                            'استرخِ واستكشف الأسواق المحلية والعيون الكبريتية الدافئة.'
                                                        )}
                                                    </p>
                                                )}

                                                {/* Matched Oasis Eco-Lodge Recommendations for this Day */}
                                                {lodgeInfo && lodgeInfo.hotels.length > 0 && (
                                                    <div
                                                        className="rounded-xl p-4 border"
                                                        style={{
                                                            backgroundColor: 'var(--bg-secondary)',
                                                            borderColor: 'var(--border-color)',
                                                        }}
                                                    >
                                                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                                                            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
                                                                <BedDouble className="w-4 h-4" />
                                                                <span>
                                                                    {t(
                                                                        `Recommended Stay · ${lodgeInfo.oasisName}`,
                                                                        `إقامة بيئية مقترحة · ${lodgeInfo.oasisName}`
                                                                    )}
                                                                </span>
                                                            </div>
                                                            <Link
                                                                to={`/hotels?oasis=${lodgeInfo.oasisKey}`}
                                                                className="text-[11px] font-bold hover:underline"
                                                                style={{ color: 'var(--accent)' }}
                                                            >
                                                                {t('All Oasis Lodges', 'كل فنادق الواحة')} {isRtl ? '←' : '→'}
                                                            </Link>
                                                        </div>
                                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                            {lodgeInfo.hotels.map((hotel) => (
                                                                <Link
                                                                    key={hotel.id}
                                                                    to={`/hotels?oasis=${lodgeInfo.oasisKey}`}
                                                                    className="flex items-center gap-3 p-2.5 rounded-xl border transition-all hover:shadow-sm"
                                                                    style={{
                                                                        backgroundColor: 'var(--bg-card)',
                                                                        borderColor: 'var(--border-color)',
                                                                    }}
                                                                >
                                                                    <div
                                                                        className="w-11 h-11 rounded-lg overflow-hidden shrink-0 flex items-center justify-center"
                                                                        style={{ backgroundColor: 'var(--bg-secondary)' }}
                                                                    >
                                                                        {hotel.image ? (
                                                                            <img
                                                                                src={resolveMediaUrl(hotel.image)}
                                                                                alt={hotel.name}
                                                                                className="w-full h-full object-cover"
                                                                            />
                                                                        ) : (
                                                                            <BedDouble className="w-5 h-5" style={{ color: 'var(--accent)' }} />
                                                                        )}
                                                                    </div>
                                                                    <div className="min-w-0 flex-1">
                                                                        <p className="font-bold text-xs sm:text-sm truncate" style={{ color: 'var(--text-primary)' }}>
                                                                            {hotel.name}
                                                                        </p>
                                                                        <div className="flex items-center gap-2 text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                                                            {hotel.stars && (
                                                                                <span className="inline-flex items-center gap-0.5 text-amber-500">
                                                                                    {Array.from({ length: Math.min(5, Number(hotel.stars)) }).map((_, sIdx) => (
                                                                                        <Star key={sIdx} className="w-3 h-3 fill-current" />
                                                                                    ))}
                                                                                </span>
                                                                            )}
                                                                            {hotel.price_range && (
                                                                                <span className="font-bold" style={{ color: 'var(--accent)' }}>
                                                                                    {hotel.price_range}
                                                                                </span>
                                                                            )}
                                                                            <span>· {hotel.roadKm ?? hotel.distanceKm} {t('km away', 'كم')}</span>
                                                                        </div>
                                                                    </div>
                                                                </Link>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </>
                    ) : (
                        <div
                            className="h-full min-h-[380px] flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-12 text-center"
                            style={{
                                borderColor: 'var(--border-color)',
                                color: 'var(--text-muted)',
                                backgroundColor: 'var(--bg-card)',
                            }}
                        >
                            <span className="material-symbols-outlined text-[64px] mb-5 opacity-40" style={{ color: 'var(--accent)' }}>
                                map
                            </span>
                            <h3 className="text-headline-md mb-3" style={{ color: 'var(--text-primary)' }}>
                                {t('Your Journey Awaits', 'رحلتك بانتظارك')}
                            </h3>
                            <p className="text-body-md max-w-md" style={{ color: 'var(--text-secondary)' }}>
                                {t(
                                    'Choose your trip length, budget, and interests — our Gemini AI planner will organize an authentic New Valley itinerary grouped by oasis.',
                                    'اختر عدد الأيام والميزانية والاهتمامات — وسيقوم مخطط الذكاء الاصطناعي بتنظيم برنامج متكامل حسب كل واحة.'
                                )}
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {/* Eco Analyzer divider */}
            <div className={`flex items-center gap-4 my-12 ${showEcoPass ? 'print:hidden' : ''}`}>
                <div className="flex-1 h-px" style={{ backgroundColor: 'var(--border-color)' }} />
                <span
                    className="text-label-sm uppercase tracking-widest whitespace-nowrap flex items-center gap-2"
                    style={{ color: 'var(--text-muted)' }}
                >
                    <span className="material-symbols-outlined text-[16px]">eco</span>{' '}
                    {t('Eco-Analyzer', 'المحلل البيئي')}
                </span>
                <div className="flex-1 h-px" style={{ backgroundColor: 'var(--border-color)' }} />
            </div>

            <div className={showEcoPass ? 'print:hidden' : ''}>
                <RevealOnScroll width="100%">
                    <TripPlanner
                        addedAttractions={itinerary ? itinerary.flatMap((day) => day.activities || []) : []}
                        onEcoChange={handleEcoChange}
                    />
                </RevealOnScroll>
            </div>

            {/* Print / Offline Eco-Pass Modal */}
            {showEcoPass && localizedItinerary && (
                <div
                    className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm print:static print:inset-auto print:bg-transparent print:p-0 print:block"
                    onClick={() => setShowEcoPass(false)}
                >
                    <div
                        data-printable="true"
                        className="eco-pass-printable w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border shadow-2xl p-6 sm:p-8 space-y-6"
                        style={{
                            backgroundColor: 'var(--bg-card)',
                            borderColor: 'var(--border-color)',
                            color: 'var(--text-primary)',
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Pass Header */}
                        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b" style={{ borderColor: 'var(--border-color)' }}>
                            <div className="space-y-1">
                                <span
                                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider"
                                    style={{ backgroundColor: 'var(--eco-light)', color: 'var(--eco)' }}
                                >
                                    <Leaf className="w-3.5 h-3.5" />
                                    <span>{t('New Valley Hub · Offline Eco-Pass', 'بوابة الوادي الجديد · بطاقة الرحلة أوفلاين')}</span>
                                </span>
                                <h3 className="text-2xl font-bold font-display">
                                    {t(`${localizedItinerary.length}-Day New Valley Itinerary`, `برنامج الوادي الجديد (${localizedItinerary.length} أيام)`)}
                                </h3>
                                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                                    {budgetLabel} · {t('Approx.', 'تقريباً')} {Number(estimatedCost).toLocaleString()} {t('EGP', 'ج.م')} ·{' '}
                                    {new Date().toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB')}
                                </p>
                            </div>

                            <div className="bg-white p-2.5 rounded-xl border border-stone-200 shadow-sm shrink-0">
                                <QRCode value={ecoPassQrValue} size={96} />
                            </div>
                        </div>

                        {/* Eco & CO2 Summary Strip */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                            <div className="p-3 rounded-xl border" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
                                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{t('Total Distance', 'المسافة الكلية')}</p>
                                <p className="text-base font-extrabold mt-0.5">{ecoStats.total_km} {t('km', 'كم')}</p>
                            </div>
                            <div className="p-3 rounded-xl border" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
                                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{t('Trip Footprint', 'البصمة الكربونية')}</p>
                                <p className="text-base font-extrabold mt-0.5">{ecoStats.total_co2.toFixed(1)} kg</p>
                            </div>
                            <div className="p-3 rounded-xl border" style={{ backgroundColor: 'var(--eco-light)', borderColor: 'var(--eco)' }}>
                                <p className="text-[11px] font-semibold" style={{ color: 'var(--eco)' }}>{t('CO₂ Saved', 'توفير CO₂')}</p>
                                <p className="text-base font-extrabold mt-0.5" style={{ color: 'var(--eco)' }}>
                                    {ecoStats.saved_co2.toFixed(1)} kg ({ecoStats.pct}%)
                                </p>
                            </div>
                            <div className="p-3 rounded-xl border" style={{ backgroundColor: 'var(--eco-light)', borderColor: 'var(--eco)' }}>
                                <p className="text-[11px] font-semibold" style={{ color: 'var(--eco)' }}>{t('Date Palms Eq.', 'ما يعادل نخيل')}</p>
                                <p className="text-base font-extrabold mt-0.5 inline-flex items-center justify-center gap-1" style={{ color: 'var(--eco)' }}>
                                    <Palmtree className="w-4 h-4" />
                                    <span>{palmsEquivalent}</span>
                                </p>
                            </div>
                        </div>

                        {/* Compact Day-by-Day Route Summary */}
                        <div className="space-y-3">
                            <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                                {t('Day-by-Day Route Summary', 'ملخص المسار اليومي')}
                            </h4>
                            <div className="space-y-2.5">
                                {localizedItinerary.map((day) => {
                                    const topLodge = dayLodgeMatches[day.day]?.hotels?.[0];
                                    return (
                                        <div
                                            key={`pass-day-${day.day}`}
                                            className="p-3 rounded-xl border text-xs space-y-1.5"
                                            style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="font-bold text-sm" style={{ color: 'var(--accent)' }}>
                                                    {t(`Day ${day.day}`, `اليوم ${day.day}`)}{day.theme ? ` — ${day.theme}` : ''}
                                                </span>
                                            </div>
                                            <ul className="space-y-1">
                                                {(day.activities || []).map((act, i) => (
                                                    <li key={i} className="flex items-center justify-between gap-2">
                                                        <span>
                                                            <strong>{act.time}:</strong> {act.name}
                                                        </span>
                                                        {act.oasis && (
                                                            <span className="text-[11px] shrink-0" style={{ color: 'var(--text-muted)' }}>
                                                                {act.oasis}
                                                            </span>
                                                        )}
                                                    </li>
                                                ))}
                                            </ul>
                                            {topLodge && (
                                                <p className="text-[11px] pt-1 border-t inline-flex items-center gap-1.5" style={{ borderColor: 'var(--border-color)', color: 'var(--accent)' }}>
                                                    <BedDouble className="w-3.5 h-3.5 shrink-0" />
                                                    <span>
                                                        {t('Suggested Stay:', 'الإقامة المقترحة:')} <strong>{topLodge.name}</strong>
                                                    </span>
                                                </p>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Offline Desert Emergency Numbers */}
                        <div
                            className="p-4 rounded-xl border"
                            style={{
                                backgroundColor: 'rgba(220, 38, 38, 0.08)',
                                borderColor: '#DC2626',
                            }}
                        >
                            <h4 className="text-xs font-bold uppercase tracking-wider mb-2.5 flex items-center gap-1.5 text-red-600 dark:text-red-400">
                                <Siren className="w-4 h-4" />
                                {t('Essential New Valley Emergency Numbers (Works Offline)', 'أرقام الطوارئ الأساسية بالوادي الجديد (تعمل بدون إنترنت)')}
                            </h4>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                                {EMERGENCY_PASS_NUMBERS.map((item) => (
                                    <div
                                        key={item.num}
                                        className="flex items-center justify-between px-2.5 py-1.5 rounded-lg border"
                                        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                                    >
                                        <span className="font-semibold">{lang === 'ar' ? item.labelAr : item.labelEn}</span>
                                        <span className="font-extrabold text-red-600 dark:text-red-400" dir="ltr">
                                            {item.num}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Modal Actions (hidden on print) */}
                        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 print:hidden">
                            <button
                                type="button"
                                onClick={() => setShowEcoPass(false)}
                                className="px-4 py-2.5 rounded-full text-xs font-bold border cursor-pointer"
                                style={{
                                    backgroundColor: 'var(--bg-secondary)',
                                    borderColor: 'var(--border-color)',
                                    color: 'var(--text-primary)',
                                }}
                            >
                                {t('Close', 'إغلاق')}
                            </button>
                            <button
                                type="button"
                                onClick={handlePrintPass}
                                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-bold shadow cursor-pointer"
                                style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                            >
                                <Printer className="w-4 h-4" />
                                {t('Print / Save PDF', 'طباعة / حفظ PDF')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <LoginModal open={showModal} onClose={() => setShowModal(false)} onSuccess={handleLoginSuccess} />
        </div>
    );
};

export default PlannerPage;
