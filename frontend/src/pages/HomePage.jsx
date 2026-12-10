import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getAttractions, resolveMediaUrl } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { detectOasisCenter } from '../utils/geo';
import { getOasisByKey } from '../data/oases';
import { localizeRecord } from '../i18n/catalogAr';
import { OasisIcon } from '../components/BrandIcons';
import WeatherWidget from '../components/WeatherWidget';
import ImpactMetricsBand from '../components/ImpactMetricsBand';
import FiveOasesSection from '../components/FiveOasesSection';
import EgyptVision2030Section from '../components/EgyptVision2030Section';
import GovernorSection from '../components/GovernorSection';
import RevealOnScroll from '../components/RevealOnScroll';

const sortIconicAttractions = (list) =>
    [...list].sort((a, b) => {
        const featuredDiff = (b?.is_featured ? 1 : 0) - (a?.is_featured ? 1 : 0);
        if (featuredDiff !== 0) return featuredDiff;
        const rankA = Number.isFinite(Number(a?.popularity_rank)) ? Number(a.popularity_rank) : 50;
        const rankB = Number.isFinite(Number(b?.popularity_rank)) ? Number(b.popularity_rank) : 50;
        if (rankA !== rankB) return rankA - rankB;
        return (a?.id || 0) - (b?.id || 0);
    });

const HomePage = () => {
    const { lang, isRtl, t } = useLanguage();
    const [topAttractions, setTopAttractions] = useState([]);
    const [totalAttractions, setTotalAttractions] = useState(52);
    const [attractionsLoading, setAttractionsLoading] = useState(true);
    const [attractionsError, setAttractionsError] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const navigate = useNavigate();

    const openChatbot = () => {
        window.dispatchEvent(new Event('nvh-open-chatbot'));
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
                return type || t('Heritage', 'تراث');
        }
    };

    const localizedTopAttractions = useMemo(
        () => topAttractions.map((att) => localizeRecord(att, lang, 'attraction')),
        [topAttractions, lang]
    );

    const getOasisMeta = (attraction) => {
        const key = attraction?.oasis_center || detectOasisCenter(attraction);
        const oasis = getOasisByKey(key);
        if (!oasis) return null;
        return { key: oasis.key, label: lang === 'ar' ? oasis.nameAr : oasis.nameEn };
    };

    const [reloadTick, setReloadTick] = useState(0);

    const handleRetryAttractions = useCallback(() => {
        setAttractionsLoading(true);
        setAttractionsError(false);
        setReloadTick((n) => n + 1);
    }, []);

    useEffect(() => {
        document.title = t(
            'New Valley Hub | Digital Tourism Ecosystem',
            'بوابة الوادي الجديد | المنظومة السياحية الرقمية'
        );
    }, [lang, t]);

    useEffect(() => {
        let active = true;
        getAttractions()
            .then((res) => {
                if (!active) return;
                const list = Array.isArray(res.data) ? res.data : [];
                const sorted = sortIconicAttractions(list);
                setTopAttractions(sorted.slice(0, 4));
                if (list.length > 0) setTotalAttractions(list.length);
                setAttractionsError(false);
            })
            .catch((err) => {
                if (!active) return;
                console.error('Error fetching attractions:', err);
                setAttractionsError(true);
            })
            .finally(() => {
                if (active) setAttractionsLoading(false);
            });
        return () => {
            active = false;
        };
    }, [reloadTick]);

    const features = [
        {
            title: t('AI Tour Guide', 'المرشد السياحي الذكي'),
            description: t(
                "Chat with our local expert 'Am Sa3eed' for instant advice, hidden gems, and 24/7 support.",
                'تحدث مع خبيرنا المحلي «عم سعيد» بالصوت أو الكتابة للحصول على نصائح فورية وكنوز مخفية على مدار الساعة.'
            ),
            icon: 'support_agent',
            link: null,
            action: openChatbot,
            cta: t('Chat Now', 'تحدث الآن'),
        },
        {
            title: t('Smart Trip Planner', 'مخطط الرحلات الذكي'),
            description: t(
                'Get a personalized AI itinerary tailored to your budget, pace, and eco-footprint in seconds.',
                'احصل على برنامج رحلة مخصص بالذكاء الاصطناعي مع خريطة مسار وحساب البصمة الكربونية في ثوانٍ.'
            ),
            icon: 'auto_awesome',
            link: '/planner',
            cta: t('Explore', 'استكشف'),
        },
        {
            title: t('Interactive Map', 'الخريطة التفاعلية'),
            description: t(
                `Explore ${totalAttractions}+ destinations, hotels, and essential services on an interactive map.`,
                `استكشف أكثر من ${totalAttractions} معلماً وفندقاً وخدمة أساسية عبر المراكز الخمسة على خريطة تفاعلية.`
            ),
            icon: 'map',
            link: '/map',
            cta: t('Explore', 'استكشف'),
        },
        {
            title: t('Hotels & Eco-Lodges', 'الفنادق والنُزُل البيئية'),
            description: t(
                'Find the perfect stay, from tranquil desert eco-lodges to authentic mud-brick retreats.',
                'اعثر على الإقامة المثالية من النُزُل البيئية الهادئة إلى المنتجعات الصحراوية الأصيلة في كل الواحات.'
            ),
            icon: 'hotel',
            link: '/hotels',
            cta: t('Explore', 'استكشف'),
        },
        {
            title: t('Local Marketplace', 'سوق الحرفيين المحلي'),
            description: t(
                'Buy authentic handmade crafts, pottery, and oasis dates directly from New Valley artisans.',
                'اشترِ التمور الفاخرة والفخار اليدوي والحرير الطبيعي مباشرة من حرفيي الوادي الجديد بدون عمولة.'
            ),
            icon: 'storefront',
            link: '/marketplace',
            cta: t('Explore', 'استكشف'),
        },
        {
            title: t('Digital Souvenir', 'صانع التذكارات الرقمية'),
            description: t(
                'Design personalized desert keepsakes with ancient Egyptian typography and download instantly.',
                'صمّم بطاقات بريدية صحراوية بخطوط فرعونية وعربية وإطارات فنية وحمّلها أو شاركها فوراً.'
            ),
            icon: 'photo_camera',
            link: '/souvenir',
            cta: t('Explore', 'استكشف'),
        },
    ];

    const handleSearch = (e) => {
        e.preventDefault();
        if (searchQuery.trim()) {
            navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
        }
    };

    const arrowFlip = isRtl ? 'rotate-180' : '';

    return (
        <div className="flex flex-col">
            {/* HERO SECTION — Local offline-ready background */}
            <section
                className="relative min-h-screen flex items-center justify-center pt-24 overflow-hidden"
                style={{
                    backgroundImage: `url('/images/white_desert.jpg')`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                }}
            >
                <div className="absolute inset-0 bg-black/40" />

                <div
                    className="relative z-10 w-full mx-auto px-5 md:px-16 flex flex-col items-center text-center"
                    style={{ maxWidth: '1280px' }}
                >
                    <RevealOnScroll width="100%">
                        <div className="mb-8 w-full flex justify-center">
                            <WeatherWidget />
                        </div>

                        <h1 className="text-display-lg-mobile md:text-display-lg text-white mb-6 text-shadow-lg">
                            {t('Discover the Silence', 'اكتشف سحر الصمت والواحات')}
                        </h1>
                        <p className="text-body-lg text-white/95 max-w-2xl mx-auto mb-12 text-shadow-sm">
                            {t(
                                'A sanctuary of raw beauty and ancient landscapes. Experience the untamed elegance of Egypt’s New Valley.',
                                'ملاذ للجمال الصحراوي البكر والحضارة العريقة عبر 44% من مساحة مصر. عِش سحر واحات الوادي الجديد.'
                            )}
                        </p>

                        {/* Glass Search Bar */}
                        <form
                            onSubmit={handleSearch}
                            className="w-full max-w-xl mx-auto glass-panel rounded-full p-2 flex items-center shadow-lg transition-transform hover:scale-[1.02] duration-300"
                        >
                            <span className="material-symbols-outlined text-white ms-4 me-2">search</span>
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder={t(
                                    'Search oases, temples, hotels, or crafts...',
                                    'ابحث عن الواحات، المعابد، الفنادق، أو الحرف اليدوية...'
                                )}
                                className="w-full bg-transparent border-none text-white placeholder-white/80 focus:ring-0 text-base sm:text-sm outline-none"
                            />
                            <button
                                type="submit"
                                className="px-6 py-3 rounded-full text-label-sm uppercase tracking-widest transition-colors font-bold cursor-pointer shrink-0"
                                style={{ backgroundColor: 'var(--accent-hover)', color: 'var(--on-accent-hover)' }}
                            >
                                {t('Discover', 'اكتشف')}
                            </button>
                        </form>
                    </RevealOnScroll>
                </div>

                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 animate-bounce">
                    <span className="material-symbols-outlined text-white text-3xl">expand_more</span>
                </div>
            </section>

            {/* IMPACT METRICS BAND */}
            <ImpactMetricsBand totalAttractions={totalAttractions} />

            {/* TOP ATTRACTIONS — Iconic Flagship Bento Grid */}
            <section className="py-16 md:py-24 px-5 md:px-16" style={{ backgroundColor: 'var(--bg-primary)' }}>
                <div className="mx-auto" style={{ maxWidth: '1280px' }}>
                    <RevealOnScroll width="100%">
                        <div className="mb-12 md:mb-16 text-center md:text-start">
                            <p
                                className="text-label-sm uppercase tracking-widest mb-3"
                                style={{ color: 'var(--accent)' }}
                            >
                                {t('Iconic Landmarks', 'أبرز المعالم الأيقونية')}
                            </p>
                            <h2
                                className="text-display-lg-mobile md:text-headline-lg mb-4"
                                style={{ color: 'var(--text-primary)' }}
                            >
                                {t('Top Attractions', 'أشهر المعالم السياحية')}
                            </h2>
                            <p className="text-body-lg max-w-2xl" style={{ color: 'var(--text-secondary)' }}>
                                {t(
                                    'Discover the raw beauty and ancient secrets of the New Valley. From boundless white deserts to enduring temples, find your tranquil adventure.',
                                    'اكتشف الجمال البكر وأسرار التاريخ العريق في الوادي الجديد، من الصحراء البيضاء الساحرة إلى أعرق المعابد الفرعونية والقرى التراثية.'
                                )}
                            </p>
                        </div>
                    </RevealOnScroll>

                    <RevealOnScroll width="100%">
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                            {attractionsLoading ? (
                                <>
                                    <div
                                        className="md:col-span-8 rounded-xl overflow-hidden animate-pulse"
                                        style={{ backgroundColor: 'var(--bg-muted)' }}
                                    >
                                        <div className="aspect-[16/9]" />
                                    </div>
                                    <div
                                        className="md:col-span-4 rounded-xl overflow-hidden animate-pulse"
                                        style={{ backgroundColor: 'var(--bg-muted)' }}
                                    >
                                        <div className="aspect-[4/3]" />
                                        <div className="p-8 space-y-3">
                                            <div
                                                className="h-6 rounded"
                                                style={{ backgroundColor: 'var(--bg-elevated)', width: '60%' }}
                                            />
                                            <div
                                                className="h-4 rounded"
                                                style={{ backgroundColor: 'var(--bg-elevated)' }}
                                            />
                                            <div
                                                className="h-4 rounded"
                                                style={{ backgroundColor: 'var(--bg-elevated)', width: '75%' }}
                                            />
                                        </div>
                                    </div>
                                </>
                            ) : attractionsError || topAttractions.length === 0 ? (
                                <div
                                    className="md:col-span-12 rounded-2xl p-8 md:p-12 text-center border shadow-sm"
                                    style={{
                                        backgroundColor: 'var(--bg-card)',
                                        borderColor: 'var(--border-color)',
                                    }}
                                >
                                    <span
                                        className="material-symbols-outlined text-5xl mb-3 block"
                                        style={{ color: 'var(--accent)' }}
                                    >
                                        cloud_off
                                    </span>
                                    <h3
                                        className="text-headline-md mb-2"
                                        style={{ color: 'var(--text-primary)' }}
                                    >
                                        {t(
                                            'Unable to Load Featured Attractions Right Now',
                                            'تعذر تحميل المعالم المميزة حالياً'
                                        )}
                                    </h3>
                                    <p
                                        className="text-body-md max-w-lg mx-auto mb-6"
                                        style={{ color: 'var(--text-secondary)' }}
                                    >
                                        {t(
                                            'You may be offline or the server is waking up. Retry loading the catalog or explore offline-cached tools.',
                                            'قد تكون غير متصل بالإنترنت أو الخادم يستعيد نشاطه. أعد المحاولة أو استكشف الخريطة والأدوات المتاحة.'
                                        )}
                                    </p>
                                    <div className="flex flex-wrap justify-center gap-3">
                                        <button
                                            type="button"
                                            onClick={handleRetryAttractions}
                                            className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-label-sm uppercase tracking-widest font-bold cursor-pointer shadow-sm"
                                            style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                                        >
                                            <span className="material-symbols-outlined text-[18px]">refresh</span>
                                            {t('Try Again', 'إعادة المحاولة')}
                                        </button>
                                        <Link
                                            to="/attractions"
                                            className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-label-sm uppercase tracking-widest font-bold border"
                                            style={{
                                                backgroundColor: 'var(--bg-secondary)',
                                                borderColor: 'var(--border-color)',
                                                color: 'var(--text-primary)',
                                            }}
                                        >
                                            <span className="material-symbols-outlined text-[18px]">explore</span>
                                            {t('Browse Directory', 'تصفح الدليل')}
                                        </Link>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    {/* Featured Large Card — 8 cols */}
                                    <Link
                                        to={`/attractions/${localizedTopAttractions[0].id}`}
                                        className="md:col-span-8 flex flex-col group relative rounded-xl overflow-hidden border"
                                        style={{
                                            borderColor: 'var(--border-color)',
                                            backgroundColor: 'var(--bg-card)',
                                        }}
                                    >
                                        <div className="aspect-[4/3] md:aspect-[16/9] w-full overflow-hidden relative">
                                            <img
                                                src={resolveMediaUrl(localizedTopAttractions[0].image)}
                                                alt={localizedTopAttractions[0].name}
                                                className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-700 ease-in-out"
                                            />
                                            {getOasisMeta(localizedTopAttractions[0]) && (
                                                <div className="absolute top-4 end-4">
                                                    <span
                                                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold shadow-md backdrop-blur-sm"
                                                        style={{
                                                            backgroundColor: 'rgba(17, 14, 12, 0.72)',
                                                            color: '#FDE68A',
                                                            border: '1px solid rgba(245, 158, 11, 0.35)',
                                                        }}
                                                    >
                                                        <OasisIcon oasisKey={getOasisMeta(localizedTopAttractions[0]).key} className="w-3.5 h-3.5 text-amber-400" />
                                                        <span>{getOasisMeta(localizedTopAttractions[0]).label}</span>
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                        <div className="p-6 md:p-10 flex flex-col justify-between flex-1">
                                            <div>
                                                <span
                                                    className="inline-flex items-center px-3 py-1 rounded-full text-label-sm uppercase tracking-widest mb-4"
                                                    style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                                                >
                                                    {translateType(localizedTopAttractions[0].attraction_type)}
                                                </span>
                                                <h3
                                                    className="text-headline-lg mb-2"
                                                    style={{ color: 'var(--text-primary)' }}
                                                >
                                                    {localizedTopAttractions[0].name}
                                                </h3>
                                                <p
                                                    className="text-body-md mb-6 max-w-2xl hidden md:block line-clamp-2"
                                                    style={{ color: 'var(--text-secondary)' }}
                                                >
                                                    {localizedTopAttractions[0].description}
                                                </p>
                                            </div>
                                            <span
                                                className="self-start inline-block px-6 py-3 rounded text-label-sm uppercase tracking-widest transition-all duration-300 shadow-sm font-bold"
                                                style={{
                                                    backgroundColor: 'var(--accent-hover)',
                                                    color: 'var(--on-accent-hover)',
                                                }}
                                            >
                                                {t('Explore', 'استكشف')}
                                            </span>
                                        </div>
                                    </Link>

                                    {/* Side Card — 4 cols */}
                                    {localizedTopAttractions[1] && (
                                        <Link
                                            to={`/attractions/${localizedTopAttractions[1].id}`}
                                            className="md:col-span-4 flex flex-col group rounded-xl overflow-hidden border"
                                            style={{
                                                borderColor: 'var(--border-color)',
                                                backgroundColor: 'var(--bg-card)',
                                            }}
                                        >
                                            <div className="aspect-[4/3] md:flex-1 w-full overflow-hidden relative">
                                                <img
                                                    src={resolveMediaUrl(localizedTopAttractions[1].image)}
                                                    alt={localizedTopAttractions[1].name}
                                                    className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-700 ease-in-out"
                                                />
                                                {getOasisMeta(localizedTopAttractions[1]) && (
                                                    <div className="absolute top-4 end-4">
                                                        <span
                                                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold shadow-md backdrop-blur-sm"
                                                            style={{
                                                                backgroundColor: 'rgba(17, 14, 12, 0.72)',
                                                                color: '#FDE68A',
                                                                border: '1px solid rgba(245, 158, 11, 0.35)',
                                                            }}
                                                        >
                                                            <OasisIcon oasisKey={getOasisMeta(localizedTopAttractions[1]).key} className="w-3.5 h-3.5 text-amber-400" />
                                                            <span>{getOasisMeta(localizedTopAttractions[1]).label}</span>
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                            <div className="p-6 md:p-8 flex flex-col justify-between md:min-h-[250px]">
                                                <div>
                                                    <span
                                                        className="inline-flex items-center px-3 py-1 rounded-full text-label-sm uppercase tracking-widest mb-4"
                                                        style={{
                                                            backgroundColor: 'var(--accent)',
                                                            color: 'var(--on-accent)',
                                                        }}
                                                    >
                                                        {translateType(localizedTopAttractions[1].attraction_type)}
                                                    </span>
                                                    <h3
                                                        className="text-headline-md mb-2"
                                                        style={{ color: 'var(--text-primary)' }}
                                                    >
                                                        {localizedTopAttractions[1].name}
                                                    </h3>
                                                    <p
                                                        className="text-body-md line-clamp-3 mb-6"
                                                        style={{ color: 'var(--text-secondary)' }}
                                                    >
                                                        {localizedTopAttractions[1].description}
                                                    </p>
                                                </div>
                                                <span
                                                    className="self-start px-6 py-2 rounded border text-label-sm uppercase tracking-widest transition-all duration-300 font-bold"
                                                    style={{
                                                        borderColor: 'var(--border-strong)',
                                                        color: 'var(--text-primary)',
                                                        backgroundColor: 'var(--bg-primary)',
                                                    }}
                                                >
                                                    {t('Explore', 'استكشف')}
                                                </span>
                                            </div>
                                        </Link>
                                    )}

                                    {/* Standard Cards — 4 cols each */}
                                    {localizedTopAttractions.slice(2, 4).map((attraction) => {
                                        const oasisMeta = getOasisMeta(attraction);
                                        return (
                                        <Link
                                            key={attraction.id}
                                            to={`/attractions/${attraction.id}`}
                                            className="md:col-span-4 rounded-xl overflow-hidden border group relative"
                                            style={{
                                                borderColor: 'var(--border-color)',
                                                backgroundColor: 'var(--bg-card)',
                                            }}
                                        >
                                            <div className="aspect-[4/3] overflow-hidden relative">
                                                <img
                                                    src={resolveMediaUrl(attraction.image)}
                                                    alt={attraction.name}
                                                    loading="lazy"
                                                    className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-700 ease-in-out"
                                                />
                                                <div className="absolute top-4 start-4">
                                                    <span
                                                        className="inline-flex items-center px-3 py-1 rounded-full text-label-sm uppercase tracking-widest shadow-md"
                                                        style={{
                                                            backgroundColor: 'var(--accent)',
                                                            color: 'var(--on-accent)',
                                                        }}
                                                    >
                                                        {translateType(attraction.attraction_type)}
                                                    </span>
                                                </div>
                                                {oasisMeta && (
                                                    <div className="absolute top-4 end-4">
                                                        <span
                                                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold shadow-md backdrop-blur-sm"
                                                            style={{
                                                                backgroundColor: 'rgba(17, 14, 12, 0.72)',
                                                                color: '#FDE68A',
                                                                border: '1px solid rgba(245, 158, 11, 0.35)',
                                                            }}
                                                        >
                                                            <OasisIcon oasisKey={oasisMeta.key} className="w-3.5 h-3.5 text-amber-400" />
                                                            <span>{oasisMeta.label}</span>
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                            <div className="p-6">
                                                <h3
                                                    className="text-headline-md mb-2"
                                                    style={{ color: 'var(--text-primary)' }}
                                                >
                                                    {attraction.name}
                                                </h3>
                                                <p
                                                    className="text-body-md mb-6 line-clamp-2"
                                                    style={{ color: 'var(--text-secondary)' }}
                                                >
                                                    {attraction.description}
                                                </p>
                                                <span
                                                    className="block w-full text-center px-6 py-2.5 rounded text-label-sm uppercase tracking-widest transition-all duration-300 font-bold"
                                                    style={{
                                                        backgroundColor: 'var(--accent-hover)',
                                                        color: 'var(--on-accent-hover)',
                                                    }}
                                                >
                                                    {t('Explore', 'استكشف')}
                                                </span>
                                            </div>
                                        </Link>
                                        );
                                    })}

                                    {/* More Discoveries CTA Card */}
                                    <Link
                                        to="/attractions"
                                        className="md:col-span-4 flex items-center justify-center p-8 border rounded-xl text-center group"
                                        style={{
                                            borderColor: 'var(--border-color)',
                                            backgroundColor: 'var(--bg-secondary)',
                                        }}
                                    >
                                        <div>
                                            <span
                                                className="material-symbols-outlined text-5xl mb-4 block"
                                                style={{ color: 'var(--accent)' }}
                                            >
                                                explore
                                            </span>
                                            <h3
                                                className="text-headline-md mb-2"
                                                style={{ color: 'var(--text-primary)' }}
                                            >
                                                {t('More Discoveries', 'المزيد من الاكتشافات')}
                                            </h3>
                                            <p
                                                className="text-body-md mb-6"
                                                style={{ color: 'var(--text-secondary)' }}
                                            >
                                                {t(
                                                    'Unearth hidden gems and exclusive eco-tours across all five New Valley oases.',
                                                    'اكتشف الكنوز الخفية والمسارات البيئية الفريدة عبر المراكز الخمسة في الوادي الجديد.'
                                                )}
                                            </p>
                                            <span
                                                className="text-label-sm uppercase tracking-widest inline-flex items-center gap-2 font-bold group-hover:translate-x-1 transition-transform"
                                                style={{ color: 'var(--accent)' }}
                                            >
                                                {t(`View All ${totalAttractions}`, `عرض جميع المعالم (${totalAttractions})`)}{' '}
                                                <span className={`material-symbols-outlined text-[16px] ${arrowFlip}`}>
                                                    arrow_forward
                                                </span>
                                            </span>
                                        </div>
                                    </Link>
                                </>
                            )}
                        </div>
                    </RevealOnScroll>
                </div>
            </section>

            {/* EXPLORE THE FIVE OASES PORTAL */}
            <FiveOasesSection />

            {/* EGYPT VISION 2030 & UN SDGs ALIGNMENT */}
            <EgyptVision2030Section />

            {/* Governor Section */}
            <GovernorSection />

            {/* FEATURES SECTION */}
            <section className="py-20" style={{ backgroundColor: 'var(--bg-footer)' }}>
                <div className="mx-auto px-5 md:px-16" style={{ maxWidth: '1280px' }}>
                    <RevealOnScroll width="100%">
                        <div className="text-center mb-16">
                            <p
                                className="text-label-sm uppercase tracking-widest mb-4"
                                style={{ color: 'var(--accent-hover)' }}
                            >
                                {t('What We Offer', 'ماذا نقدم لك')}
                            </p>
                            <h2 className="text-display-lg-mobile md:text-headline-lg text-white mb-4">
                                {t('Platform Features', 'مزايا المنصة الذكية')}
                            </h2>
                            <p
                                className="text-body-lg max-w-2xl mx-auto"
                                style={{ color: 'rgba(255,255,255,0.72)' }}
                            >
                                {t(
                                    'Everything you need to explore the New Valley like a local',
                                    'كل ما تحتاجه لاستكشاف الوادي الجديد بأمان وسهولة كأنك من أهل الواحات'
                                )}
                            </p>
                        </div>
                    </RevealOnScroll>

                    <RevealOnScroll width="100%">
                        <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                            {features.map((feature, index) => {
                                const CardContent = (
                                    <>
                                        <div
                                            className="w-14 h-14 rounded-xl flex items-center justify-center mb-6 transition-all duration-300 group-hover:scale-110"
                                            style={{ backgroundColor: 'rgba(212,175,55,0.16)' }}
                                        >
                                            <span
                                                className="material-symbols-outlined text-[28px]"
                                                style={{ color: 'var(--accent-hover)' }}
                                            >
                                                {feature.icon}
                                            </span>
                                        </div>
                                        <h3 className="text-headline-md text-white mb-3 group-hover:text-[var(--accent-hover)] transition-colors duration-300">
                                            {feature.title}
                                        </h3>
                                        <p className="text-body-md" style={{ color: 'rgba(255,255,255,0.68)' }}>
                                            {feature.description}
                                        </p>
                                        <div
                                            className="mt-6 flex items-center gap-2 opacity-80 group-hover:opacity-100 transition-opacity duration-300"
                                            style={{ color: 'var(--accent-hover)' }}
                                        >
                                            <span className="text-label-sm uppercase tracking-widest">
                                                {feature.cta}
                                            </span>
                                            <span
                                                className={`material-symbols-outlined text-[16px] group-hover:translate-x-1 transition-transform ${arrowFlip}`}
                                            >
                                                arrow_forward
                                            </span>
                                        </div>
                                    </>
                                );

                                const cardClasses =
                                    'group relative p-8 rounded-xl bg-white/[0.04] backdrop-blur-sm border border-white/[0.08] transition-all duration-500 hover:-translate-y-2 hover:bg-white/[0.08] hover:border-white/[0.18] overflow-hidden text-start w-full block cursor-pointer';

                                return feature.link ? (
                                    <Link key={index} to={feature.link} className={cardClasses}>
                                        {CardContent}
                                    </Link>
                                ) : (
                                    <button
                                        key={index}
                                        type="button"
                                        onClick={feature.action}
                                        className={cardClasses}
                                    >
                                        {CardContent}
                                    </button>
                                );
                            })}
                        </div>
                    </RevealOnScroll>
                </div>
            </section>

            {/* CALL TO ACTION BANNER — Local offline-ready background */}
            <section className="relative py-24 px-5 md:px-16">
                <div className="absolute inset-0 overflow-hidden">
                    <img
                        src="/images/farafra_oasis.jpg"
                        alt={t('Farafra Oasis', 'واحة الفرافرة')}
                        loading="lazy"
                        className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/55" />
                </div>
                <div className="relative z-10 text-center mx-auto text-white" style={{ maxWidth: '1280px' }}>
                    <p
                        className="text-label-sm uppercase tracking-widest mb-4"
                        style={{ color: 'var(--accent-hover)' }}
                    >
                        {t('Ready to Begin', 'مستعد لبداية الرحلة؟')}
                    </p>
                    <h2 className="text-display-lg-mobile md:text-headline-lg mb-6 text-shadow-sm">
                        {t('Design Your Serenity', 'صمّم رحلتك البيئية الهادئة')}
                    </h2>
                    <p className="text-body-lg text-white/85 max-w-xl mx-auto mb-10">
                        {t(
                            'Let our AI craft a journey tailored to your pace, balancing comfort with the raw beauty of the Egyptian desert.',
                            'دع الذكاء الاصطناعي يخطط لك مساراً مثالياً يناسب وقتك وميزانيتك، ويوازن بين الراحة والسياحة المستدامة.'
                        )}
                    </p>
                    <Link
                        to="/planner"
                        className="inline-flex items-center gap-3 px-8 py-4 rounded-full text-label-sm uppercase tracking-widest shadow-lg transition-all duration-300 hover:scale-105 hover:-translate-y-1 font-bold"
                        style={{ backgroundColor: 'var(--accent-hover)', color: 'var(--on-accent-hover)' }}
                    >
                        <span className="material-symbols-outlined">auto_awesome</span>
                        {t('Generate Itinerary', 'اصنع برنامج رحلتك')}
                    </Link>
                </div>
            </section>
        </div>
    );
};

export default HomePage;
