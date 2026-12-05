import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Star, Map as MapIcon, Globe2, Trees, Landmark, Palette } from 'lucide-react';
import { getAttractions } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { OASES, getOasisByKey } from '../data/oases';
import { detectOasisCenter } from '../utils/geo';
import { localizeRecord } from '../i18n/catalogAr';
import { OasisIcon } from '../components/BrandIcons';
import AttractionCard from '../components/AttractionCard';

const sortByFame = (list) =>
    [...list].sort((a, b) => {
        const featuredDiff = (b?.is_featured ? 1 : 0) - (a?.is_featured ? 1 : 0);
        if (featuredDiff !== 0) return featuredDiff;
        const rankA = Number.isFinite(Number(a?.popularity_rank)) ? Number(a.popularity_rank) : 50;
        const rankB = Number.isFinite(Number(b?.popularity_rank)) ? Number(b.popularity_rank) : 50;
        if (rankA !== rankB) return rankA - rankB;
        return (a?.id || 0) - (b?.id || 0);
    });

const AttractionsPage = () => {
    const { lang, t } = useLanguage();
    const [searchParams, setSearchParams] = useSearchParams();
    const validOasisKeys = useMemo(() => new Set(OASES.map((o) => o.key)), []);

    const [attractions, setAttractions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [reloadTick, setReloadTick] = useState(0);
    const [typeFilter, setTypeFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');

    // Derive active oasis directly from ?oasis= query param (instant sync with FiveOasesSection)
    const paramOasis = (searchParams.get('oasis') || '').toLowerCase();
    const oasisFilter = validOasisKeys.has(paramOasis) ? paramOasis : 'all';

    const handleOasisSelect = (key) => {
        const next = new URLSearchParams(searchParams);
        if (key === 'all') {
            next.delete('oasis');
        } else {
            next.set('oasis', key);
        }
        setSearchParams(next, { replace: true });
    };

    const handleRetry = useCallback(() => {
        setLoading(true);
        setError(false);
        setReloadTick((n) => n + 1);
    }, []);

    useEffect(() => {
        let active = true;
        getAttractions()
            .then((res) => {
                if (!active) return;
                const list = Array.isArray(res.data) ? res.data : [];
                setAttractions(sortByFame(list));
                setError(false);
            })
            .catch((err) => {
                if (!active) return;
                console.error('Error fetching attractions:', err);
                setError(true);
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [reloadTick]);

    const getItemOasis = useCallback(
        (attr) => attr?.oasis_center || detectOasisCenter(attr),
        []
    );

    const oasisCounts = useMemo(() => {
        const counts = { all: attractions.length };
        OASES.forEach((o) => {
            counts[o.key] = 0;
        });
        attractions.forEach((attr) => {
            const key = getItemOasis(attr);
            if (counts[key] !== undefined) counts[key] += 1;
        });
        return counts;
    }, [attractions, getItemOasis]);

    const oasisScopedAttractions = useMemo(() => {
        if (oasisFilter === 'all') return attractions;
        return attractions.filter((attr) => getItemOasis(attr) === oasisFilter);
    }, [attractions, oasisFilter, getItemOasis]);

    const filteredAttractions = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return oasisScopedAttractions.filter((attr) => {
            if (typeFilter !== 'all' && attr.attraction_type !== typeFilter) return false;
            if (!q) return true;
            const oasis = getOasisByKey(getItemOasis(attr));
            const localized = localizeRecord(attr, 'ar', 'attraction');
            const haystack = [
                attr.name,
                attr.description,
                attr.address,
                attr.attraction_type,
                localized?.name,
                localized?.description,
                localized?.address,
                oasis?.nameEn,
                oasis?.nameAr,
            ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase();
            return haystack.includes(q);
        });
    }, [oasisScopedAttractions, typeFilter, searchQuery, getItemOasis]);

    const typeOptions = [
        { key: 'all', label: t('All Types', 'كل الأنواع'), Icon: Globe2 },
        { key: 'natural', label: t('Natural', 'طبيعي'), Icon: Trees },
        { key: 'historical', label: t('Historical', 'أثري'), Icon: Landmark },
        { key: 'cultural', label: t('Cultural', 'ثقافي'), Icon: Palette },
    ];

    const activeOasisObj = oasisFilter !== 'all' ? getOasisByKey(oasisFilter) : null;

    if (loading) {
        return (
            <div className="min-h-screen" style={{ backgroundColor: 'var(--bg-primary)' }}>
                <div className="pt-8 md:pt-12 pb-12 px-5 md:px-16" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                    <div className="mx-auto" style={{ maxWidth: '1280px' }}>
                        <div className="h-10 w-48 md:w-64 rounded animate-pulse mb-4" style={{ backgroundColor: 'var(--bg-muted)' }} />
                        <div className="h-6 w-3/4 md:w-96 rounded animate-pulse" style={{ backgroundColor: 'var(--bg-muted)' }} />
                    </div>
                </div>

                <div className="mx-auto px-5 md:px-16 py-12" style={{ maxWidth: '1280px' }}>
                    <div className="flex flex-wrap gap-3 justify-center mb-10">
                        {[1, 2, 3, 4, 5, 6].map((i) => (
                            <div key={i} className="h-10 w-28 rounded-full animate-pulse" style={{ backgroundColor: 'var(--bg-muted)' }} />
                        ))}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {[1, 2, 3, 4, 5, 6].map((i) => (
                            <div
                                key={i}
                                className="rounded-2xl h-[420px] animate-pulse overflow-hidden border"
                                style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                            >
                                <div className="h-48 w-full" style={{ backgroundColor: 'var(--bg-muted)' }} />
                                <div className="p-5 space-y-3">
                                    <div className="h-6 w-3/4 rounded" style={{ backgroundColor: 'var(--bg-muted)' }} />
                                    <div className="h-4 w-full rounded" style={{ backgroundColor: 'var(--bg-muted)' }} />
                                    <div className="h-4 w-5/6 rounded" style={{ backgroundColor: 'var(--bg-muted)' }} />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen" style={{ backgroundColor: 'var(--bg-primary)' }}>
            {/* Page Header */}
            <div className="pt-8 md:pt-12 pb-12 px-5 md:px-16" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                <div className="mx-auto" style={{ maxWidth: '1280px' }}>
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                        <span
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border"
                            style={{
                                backgroundColor: 'var(--bg-card)',
                                borderColor: 'var(--border-color)',
                                color: 'var(--accent)',
                            }}
                        >
                            <Star className="w-3.5 h-3.5 fill-current" />
                            {t('Sorted by Most Iconic First', 'مرتبة حسب الأشهر والأهم أولاً')}
                        </span>
                        {activeOasisObj && (
                            <span
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold"
                                style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                            >
                                <OasisIcon oasisKey={activeOasisObj.key} className="w-3.5 h-3.5" />
                                {lang === 'ar' ? activeOasisObj.nameAr : activeOasisObj.nameEn}
                            </span>
                        )}
                    </div>
                    <h1 className="text-display-lg-mobile md:text-headline-lg mb-3" style={{ color: 'var(--text-primary)' }}>
                        {activeOasisObj
                            ? t(
                                  `${activeOasisObj.nameEn} Attractions`,
                                  `معالم ${activeOasisObj.nameAr}`
                              )
                            : t('Top Attractions', 'أبرز المعالم السياحية')}
                    </h1>
                    <p className="text-body-lg max-w-2xl" style={{ color: 'var(--text-secondary)' }}>
                        {t(
                            `Discover ${attractions.length} breathtaking landmarks across Kharga, Dakhla, Farafra, Balat, Baris, and Gilf Kebir.`,
                            `اكتشف ${attractions.length} معلماً ساحراً عبر مراكز الخارجة والداخلة والفرافرة وبلاط وباريس ومحمية الجلف الكبير.`
                        )}
                    </p>
                </div>
            </div>

            <div className="mx-auto px-5 md:px-16 py-10" style={{ maxWidth: '1280px' }}>
                {error ? (
                    <div
                        className="text-center p-12 rounded-2xl border"
                        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                    >
                        <span className="material-symbols-outlined text-5xl mb-3 block" style={{ color: 'var(--terracotta)' }}>
                            wifi_off
                        </span>
                        <h2 className="text-headline-md mb-2" style={{ color: 'var(--text-primary)' }}>
                            {t('Could not load attractions', 'تعذر تحميل المعالم السياحية')}
                        </h2>
                        <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
                            {t(
                                'Check your connection and try again.',
                                'تأكد من اتصالك بالإنترنت وحاول مرة أخرى.'
                            )}
                        </p>
                        <button
                            type="button"
                            onClick={handleRetry}
                            className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-label-sm uppercase tracking-widest font-bold cursor-pointer"
                            style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                        >
                            <span className="material-symbols-outlined text-[18px]">refresh</span>
                            {t('Retry', 'إعادة المحاولة')}
                        </button>
                    </div>
                ) : (
                    <>
                        {/* Instant Inline Search Bar */}
                        <div className="max-w-xl mx-auto mb-8">
                            <div
                                className="flex items-center rounded-full px-4 py-2.5 border shadow-sm"
                                style={{
                                    backgroundColor: 'var(--bg-card)',
                                    borderColor: 'var(--border-color)',
                                }}
                            >
                                <span
                                    className="material-symbols-outlined me-2 text-[20px]"
                                    style={{ color: 'var(--text-muted)' }}
                                >
                                    search
                                </span>
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder={t(
                                        'Filter by temple, spring, village, or oasis...',
                                        'ابحث عن معبد، عين كبريتية، قرية، أو واحة...'
                                    )}
                                    className="w-full bg-transparent outline-none text-base sm:text-sm"
                                    style={{ color: 'var(--text-primary)' }}
                                />
                                {searchQuery && (
                                    <button
                                        type="button"
                                        onClick={() => setSearchQuery('')}
                                        aria-label={t('Clear search', 'مسح البحث')}
                                        className="p-1 rounded-full hover:opacity-75 cursor-pointer"
                                        style={{ color: 'var(--text-muted)' }}
                                    >
                                        <span className="material-symbols-outlined text-[18px]">close</span>
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Oasis / Center Location Filter Pills */}
                        <div className="mb-6">
                            <p
                                className="text-xs font-bold uppercase tracking-widest text-center mb-3"
                                style={{ color: 'var(--text-muted)' }}
                            >
                                {t('Filter by Oasis / Center', 'تصفية حسب الواحة أو المركز')}
                            </p>
                            <div className="flex flex-wrap gap-2.5 justify-center">
                                <button
                                    type="button"
                                    onClick={() => handleOasisSelect('all')}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer border"
                                    style={
                                        oasisFilter === 'all'
                                            ? {
                                                  backgroundColor: 'var(--accent)',
                                                  color: 'var(--on-accent)',
                                                  borderColor: 'var(--accent)',
                                                  boxShadow: '0 2px 8px var(--shadow-strong)',
                                              }
                                            : {
                                                  backgroundColor: 'var(--bg-card)',
                                                  color: 'var(--text-primary)',
                                                  borderColor: 'var(--border-color)',
                                              }
                                    }
                                >
                                    <MapIcon className="w-4 h-4" />
                                    <span>{t('All Oases', 'كل الواحات')}</span>
                                    <span className="opacity-75">({oasisCounts.all})</span>
                                </button>

                                {OASES.map((oasis) => {
                                    const isActive = oasisFilter === oasis.key;
                                    const count = oasisCounts[oasis.key] || 0;
                                    return (
                                        <button
                                            key={oasis.key}
                                            type="button"
                                            onClick={() => handleOasisSelect(oasis.key)}
                                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer border"
                                            style={
                                                isActive
                                                    ? {
                                                          backgroundColor: 'var(--accent)',
                                                          color: 'var(--on-accent)',
                                                          borderColor: 'var(--accent)',
                                                          boxShadow: '0 2px 8px var(--shadow-strong)',
                                                      }
                                                    : {
                                                          backgroundColor: 'var(--bg-card)',
                                                          color: 'var(--text-primary)',
                                                          borderColor: 'var(--border-color)',
                                                      }
                                            }
                                        >
                                            <OasisIcon oasisKey={oasis.key} className="w-4 h-4" />
                                            <span>{lang === 'ar' ? oasis.nameAr : oasis.nameEn}</span>
                                            <span className="opacity-75">({count})</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Type Filter Tabs */}
                        <div className="flex flex-wrap gap-2.5 justify-center mb-10">
                            {typeOptions.map((opt) => {
                                const isActive = typeFilter === opt.key;
                                const OptIcon = opt.Icon;
                                const count =
                                    opt.key === 'all'
                                        ? oasisScopedAttractions.length
                                        : oasisScopedAttractions.filter((a) => a.attraction_type === opt.key).length;
                                return (
                                    <button
                                        key={opt.key}
                                        type="button"
                                        onClick={() => setTypeFilter(opt.key)}
                                        className="flex items-center gap-2 px-4 py-2 rounded-full text-label-sm uppercase tracking-widest transition-all duration-300 cursor-pointer font-bold"
                                        style={
                                            isActive
                                                ? {
                                                      backgroundColor: 'var(--accent)',
                                                      color: 'var(--on-accent)',
                                                      boxShadow: '0 2px 8px var(--shadow-strong)',
                                                  }
                                                : {
                                                      backgroundColor: 'var(--bg-card)',
                                                      color: 'var(--text-primary)',
                                                      border: '1px solid var(--border-color)',
                                                  }
                                        }
                                    >
                                        <OptIcon className="w-4 h-4" />
                                        {opt.label}
                                        <span className="opacity-75">({count})</span>
                                    </button>
                                );
                            })}
                        </div>

                        {/* Active results count */}
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-6 text-sm" style={{ color: 'var(--text-secondary)' }}>
                            <span>
                                {t(
                                    `Showing ${filteredAttractions.length} of ${attractions.length} attractions`,
                                    `عرض ${filteredAttractions.length} من أصل ${attractions.length} معلماً`
                                )}
                            </span>
                            {(oasisFilter !== 'all' || typeFilter !== 'all' || searchQuery) && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        handleOasisSelect('all');
                                        setTypeFilter('all');
                                        setSearchQuery('');
                                    }}
                                    className="text-xs font-bold underline cursor-pointer"
                                    style={{ color: 'var(--accent)' }}
                                >
                                    {t('Reset all filters', 'إعادة ضبط الفلاتر')}
                                </button>
                            )}
                        </div>

                        {/* Attractions Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {filteredAttractions.map((attr) => (
                                <AttractionCard key={attr.id} attraction={attr} />
                            ))}
                        </div>

                        {filteredAttractions.length === 0 && (
                            <div
                                className="text-center mt-12 p-12 rounded-2xl border"
                                style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                            >
                                <span
                                    className="material-symbols-outlined text-5xl mb-4 block"
                                    style={{ color: 'var(--text-muted)' }}
                                >
                                    search_off
                                </span>
                                <p className="text-headline-md mb-2" style={{ color: 'var(--text-primary)' }}>
                                    {t('No matching attractions found', 'لم يتم العثور على معالم مطابقة')}
                                </p>
                                <p className="text-sm mb-5" style={{ color: 'var(--text-secondary)' }}>
                                    {t(
                                        'Try clearing your search or selecting another oasis or category.',
                                        'جرّب مسح البحث أو اختيار واحة أو فئة أخرى.'
                                    )}
                                </p>
                                <button
                                    type="button"
                                    onClick={() => {
                                        handleOasisSelect('all');
                                        setTypeFilter('all');
                                        setSearchQuery('');
                                    }}
                                    className="text-label-sm uppercase tracking-widest inline-flex items-center gap-2 cursor-pointer font-bold px-6 py-3 rounded-full"
                                    style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                                >
                                    {t('View All Attractions', 'عرض كل المعالم')}
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default AttractionsPage;
