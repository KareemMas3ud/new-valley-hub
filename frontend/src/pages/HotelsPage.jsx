import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BedDouble, Map as MapIcon, Star, Tent } from 'lucide-react';
import { getHotels } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { CORE_FIVE_OASES } from '../data/oases';
import { detectOasisCenter } from '../utils/geo';
import { OasisIcon } from '../components/BrandIcons';
import HotelCard from '../components/HotelCard';

const STAR_OPTIONS = [
    { key: 'all', labelEn: 'All Stars', labelAr: 'كل التقييمات', showStar: false },
    { key: '5', labelEn: '5', labelAr: '5 نجوم', showStar: true },
    { key: '4', labelEn: '4', labelAr: '4 نجوم', showStar: true },
    { key: '3_under', labelEn: '3 & under', labelAr: '3 فأقل', showStar: true },
];

const PRICE_OPTIONS = [
    { key: 'all', labelEn: 'All Tiers', labelAr: 'كل الفئات' },
    { key: '$', labelEn: '$', labelAr: '$ اقتصادي' },
    { key: '$$', labelEn: '$$', labelAr: '$$ متوسط' },
    { key: '$$$', labelEn: '$$$', labelAr: '$$$ فاخر' },
    { key: '$$$$', labelEn: '$$$$', labelAr: '$$$$ فائق الفخامة' },
];

const HotelsPage = () => {
    const { lang, t } = useLanguage();
    const [searchParams, setSearchParams] = useSearchParams();
    const validOasisKeys = useMemo(() => new Set(CORE_FIVE_OASES.map((o) => o.key)), []);

    const [hotels, setHotels] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [reloadTick, setReloadTick] = useState(0);

    const paramOasis = (searchParams.get('oasis') || '').toLowerCase();
    const oasisFilter = validOasisKeys.has(paramOasis) ? paramOasis : 'all';
    const [starFilter, setStarFilter] = useState('all');
    const [priceFilter, setPriceFilter] = useState('all');

    const handleOasisSelect = (key) => {
        const next = new URLSearchParams(searchParams);
        if (key === 'all') next.delete('oasis');
        else next.set('oasis', key);
        setSearchParams(next, { replace: true });
    };

    const handleRetry = useCallback(() => {
        setLoading(true);
        setError(false);
        setReloadTick((n) => n + 1);
    }, []);

    useEffect(() => {
        let active = true;
        getHotels()
            .then((res) => {
                if (!active) return;
                setHotels(Array.isArray(res.data) ? res.data : []);
                setError(false);
            })
            .catch((err) => {
                if (!active) return;
                console.error('Error fetching hotels:', err);
                setError(true);
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [reloadTick]);

    const getHotelOasis = useCallback(
        (hotel) => hotel?.oasis_center || detectOasisCenter(hotel),
        []
    );

    const oasisCounts = useMemo(() => {
        const counts = { all: hotels.length };
        CORE_FIVE_OASES.forEach((o) => {
            counts[o.key] = 0;
        });
        hotels.forEach((h) => {
            const key = getHotelOasis(h);
            if (counts[key] !== undefined) counts[key] += 1;
        });
        return counts;
    }, [hotels, getHotelOasis]);

    const filteredHotels = useMemo(() => {
        return hotels.filter((hotel) => {
            if (oasisFilter !== 'all' && getHotelOasis(hotel) !== oasisFilter) return false;
            const stars = Number(hotel.stars || 0);
            if (starFilter === '5' && stars !== 5) return false;
            if (starFilter === '4' && stars !== 4) return false;
            if (starFilter === '3_under' && stars > 3) return false;
            if (priceFilter !== 'all' && String(hotel.price_range || '').trim() !== priceFilter) {
                return false;
            }
            return true;
        });
    }, [hotels, oasisFilter, starFilter, priceFilter, getHotelOasis]);

    const hasActiveFilters = oasisFilter !== 'all' || starFilter !== 'all' || priceFilter !== 'all';

    const resetFilters = () => {
        handleOasisSelect('all');
        setStarFilter('all');
        setPriceFilter('all');
    };

    if (loading) {
        return (
            <div className="min-h-[70vh] flex items-center justify-center" style={{ backgroundColor: 'var(--bg-primary)' }}>
                <div className="text-center">
                    <div
                        className="animate-spin rounded-full h-14 w-14 border-4 border-t-transparent mx-auto mb-4"
                        style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }}
                    />
                    <p className="font-semibold" style={{ color: 'var(--text-secondary)' }}>
                        {t('Loading Hotels & Eco-Lodges...', 'جارٍ تحميل الفنادق والنُزُل البيئية...')}
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen py-10 px-4 sm:px-8" style={{ backgroundColor: 'var(--bg-primary)' }}>
            <div className="container mx-auto max-w-6xl">
                <div className="text-center mb-10">
                    <span
                        className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest px-4 py-1.5 rounded-full mb-3 border"
                        style={{
                            backgroundColor: 'var(--bg-secondary)',
                            borderColor: 'var(--border-color)',
                            color: 'var(--accent)',
                        }}
                    >
                        <BedDouble className="w-3.5 h-3.5" />
                        <span>{t('5-Oasis Hospitality Directory', 'دليل الضيافة عبر المراكز الخمسة')}</span>
                    </span>
                    <h1 className="text-3xl md:text-4xl font-bold mb-3" style={{ color: 'var(--text-primary)' }}>
                        {t('Stay in Comfort', 'أقم في قلب الواحات')}
                    </h1>
                    <p className="max-w-2xl mx-auto text-sm md:text-base" style={{ color: 'var(--text-secondary)' }}>
                        {t(
                            'Curated eco-lodges, desert resorts, and traditional oasis stays across Kharga, Dakhla, Farafra, Balat, and Baris.',
                            'نُزُل بيئية مختارة ومنتجعات صحراوية وإقامات واحاتية أصيلة عبر مراكز الخارجة والداخلة والفرافرة وبلاط وباريس.'
                        )}
                    </p>
                </div>

                {error ? (
                    <div
                        className="rounded-2xl p-10 text-center border"
                        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                    >
                        <span className="material-symbols-outlined text-5xl mb-3 block" style={{ color: 'var(--terracotta)' }}>
                            cloud_off
                        </span>
                        <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
                            {t('Unable to load hotels', 'تعذر تحميل الفنادق حالياً')}
                        </h2>
                        <button
                            type="button"
                            onClick={handleRetry}
                            className="mt-3 px-6 py-2.5 rounded-full font-bold text-sm cursor-pointer"
                            style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                        >
                            {t('Try Again', 'إعادة المحاولة')}
                        </button>
                    </div>
                ) : (
                    <>
                        {/* Filters Panel */}
                        <div
                            className="rounded-2xl p-5 mb-8 border space-y-5 shadow-sm"
                            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                        >
                            {/* Oasis Filter Pills */}
                            <div>
                                <p
                                    className="text-xs font-bold uppercase tracking-widest mb-2.5"
                                    style={{ color: 'var(--text-muted)' }}
                                >
                                    {t('Filter by Oasis Center', 'تصفية حسب المركز / الواحة')}
                                </p>
                                <div className="flex flex-wrap gap-2">
                                    <button
                                        type="button"
                                        onClick={() => handleOasisSelect('all')}
                                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer border"
                                        style={
                                            oasisFilter === 'all'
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
                                        <MapIcon className="w-4 h-4" />
                                        <span>{t('All Oases', 'كل الواحات')}</span>
                                        <span className="opacity-75">({oasisCounts.all})</span>
                                    </button>
                                    {CORE_FIVE_OASES.map((oasis) => {
                                        const active = oasisFilter === oasis.key;
                                        return (
                                            <button
                                                key={oasis.key}
                                                type="button"
                                                onClick={() => handleOasisSelect(oasis.key)}
                                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer border"
                                                style={
                                                    active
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
                                                <OasisIcon oasisKey={oasis.key} className="w-4 h-4" />
                                                <span>{lang === 'ar' ? oasis.nameAr : oasis.nameEn}</span>
                                                <span className="opacity-75">({oasisCounts[oasis.key] || 0})</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Star Rating + Price Tier Filters */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t" style={{ borderColor: 'var(--border-color)' }}>
                                <div>
                                    <p
                                        className="text-xs font-bold uppercase tracking-widest mb-2"
                                        style={{ color: 'var(--text-muted)' }}
                                    >
                                        {t('Star Rating', 'التصنيف بالنجوم')}
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        {STAR_OPTIONS.map((opt) => {
                                            const active = starFilter === opt.key;
                                            return (
                                                <button
                                                    key={opt.key}
                                                    type="button"
                                                    onClick={() => setStarFilter(opt.key)}
                                                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border"
                                                    style={
                                                        active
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
                                                    <span>{lang === 'ar' ? opt.labelAr : opt.labelEn}</span>
                                                    {opt.showStar && <Star className="w-3.5 h-3.5 fill-current" />}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div>
                                    <p
                                        className="text-xs font-bold uppercase tracking-widest mb-2"
                                        style={{ color: 'var(--text-muted)' }}
                                    >
                                        {t('Price Tier', 'الفئة السعرية')}
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        {PRICE_OPTIONS.map((opt) => {
                                            const active = priceFilter === opt.key;
                                            return (
                                                <button
                                                    key={opt.key}
                                                    type="button"
                                                    onClick={() => setPriceFilter(opt.key)}
                                                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border"
                                                    style={
                                                        active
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
                                                    <span>{lang === 'ar' ? opt.labelAr : opt.labelEn}</span>
                                                    {opt.showStar && <Star className="w-3.5 h-3.5 fill-current" />}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Count + Reset */}
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-6 text-sm" style={{ color: 'var(--text-secondary)' }}>
                            <span>
                                {t(
                                    `Showing ${filteredHotels.length} of ${hotels.length} stays`,
                                    `عرض ${filteredHotels.length} من أصل ${hotels.length} فندق ونُزُل بيئي`
                                )}
                            </span>
                            {hasActiveFilters && (
                                <button
                                    type="button"
                                    onClick={resetFilters}
                                    className="text-xs font-bold underline cursor-pointer"
                                    style={{ color: 'var(--accent)' }}
                                >
                                    {t('Reset filters', 'إعادة ضبط الفلاتر')}
                                </button>
                            )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {filteredHotels.map((hotel) => (
                                <HotelCard key={hotel.id} hotel={hotel} />
                            ))}
                        </div>

                        {filteredHotels.length === 0 && (
                            <div
                                className="text-center mt-10 p-10 rounded-2xl border"
                                style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                            >
                                <Tent className="w-12 h-12 mx-auto mb-3" style={{ color: 'var(--accent)' }} />
                                <h3 className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
                                    {t('No matching stays found', 'لا توجد فنادق مطابقة لهذه الفلاتر')}
                                </h3>
                                <p className="text-sm mb-5" style={{ color: 'var(--text-secondary)' }}>
                                    {t(
                                        'Try adjusting the oasis, star rating, or price tier filter.',
                                        'جرّب تغيير فلتر الواحة أو النجوم أو الفئة السعرية.'
                                    )}
                                </p>
                                <button
                                    type="button"
                                    onClick={resetFilters}
                                    className="px-6 py-2.5 rounded-full font-bold text-sm cursor-pointer"
                                    style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                                >
                                    {t('Show All Stays', 'عرض كل الفنادق')}
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default HotelsPage;
