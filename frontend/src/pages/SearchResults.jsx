import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { MapPin, BedDouble, ShoppingBag, Star, Loader2, AlertTriangle, Search } from 'lucide-react';
import { searchAll, resolveMediaUrl } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { localizeRecord, localizeCategoryName } from '../i18n/catalogAr';

const getResultLink = (result) => {
    if (result.type === 'attraction') return `/attractions/${result.id}`;
    if (result.type === 'hotel') return '/hotels';
    if (result.type === 'product') return '/marketplace';
    return '/';
};

const SearchResults = () => {
    const { lang, isRtl, t } = useLanguage();
    const [searchParams, setSearchParams] = useSearchParams();
    const query = (searchParams.get('q') || '').trim();
    const [inputValue, setInputValue] = useState(query);
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(() => Boolean(query));
    const [error, setError] = useState(null);

    useEffect(() => {
        setInputValue(query);
    }, [query]);

    const fetchResults = useCallback(
        async (searchTerm) => {
            if (!searchTerm) {
                setResults([]);
                setLoading(false);
                setError(null);
                return;
            }
            try {
                setLoading(true);
                setError(null);
                const response = await searchAll(searchTerm);
                setResults(response.data?.results || []);
            } catch (err) {
                console.error('Search error:', err);
                setError(
                    t(
                        'Failed to fetch search results. Please check your connection and try again.',
                        'تعذر جلب نتائج البحث. يرجى التأكد من اتصالك والمحاولة مرة أخرى.'
                    )
                );
            } finally {
                setLoading(false);
            }
        },
        [t]
    );

    useEffect(() => {
        fetchResults(query);
    }, [query, fetchResults]);

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        const trimmed = inputValue.trim();
        if (trimmed) {
            setSearchParams({ q: trimmed });
        } else {
            setSearchParams({});
        }
    };

    const getTypeIcon = (type) => {
        switch (type) {
            case 'attraction':
                return <MapPin className="w-4 h-4" style={{ color: 'var(--accent)' }} />;
            case 'hotel':
                return <BedDouble className="w-4 h-4" style={{ color: 'var(--accent)' }} />;
            case 'product':
                return <ShoppingBag className="w-4 h-4" style={{ color: 'var(--terracotta)' }} />;
            default:
                return null;
        }
    };

    const getTypeLabel = (type) => {
        switch (type) {
            case 'attraction':
                return t('Attraction', 'معلم سياحي');
            case 'hotel':
                return t('Hotel', 'فندق');
            case 'product':
                return t('Artisan Product', 'منتج محلي');
            default:
                return type;
        }
    };

    const getTypeBadge = (type) => {
        const badges = {
            attraction: { backgroundColor: 'rgba(245, 158, 11, 0.14)', color: 'var(--accent)' },
            hotel: { backgroundColor: 'var(--bg-secondary)', color: 'var(--accent)' },
            product: { backgroundColor: 'rgba(224, 90, 71, 0.14)', color: 'var(--terracotta)' },
        };
        return badges[type] || { backgroundColor: 'var(--bg-secondary)', color: 'var(--text-muted)' };
    };

    const displayResults = useMemo(() => {
        if (!query) return [];
        return results.map((r) => localizeRecord(r, lang, r.type || 'auto'));
    }, [query, results, lang]);

    if (loading && query) {
        return (
            <div className="min-h-[70vh] flex items-center justify-center" style={{ backgroundColor: 'var(--bg-primary)' }}>
                <div className="text-center">
                    <Loader2 className="animate-spin w-12 h-12 mx-auto mb-4" style={{ color: 'var(--accent)' }} />
                    <p className="text-lg" style={{ color: 'var(--text-secondary)' }}>
                        {t(`Searching for "${query}"...`, `جارٍ البحث عن «${query}»...`)}
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8" style={{ backgroundColor: 'var(--bg-primary)' }}>
            <div className="max-w-7xl mx-auto">
                {/* Header + Inline Search */}
                <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
                            {query
                                ? t(`Search Results for "${query}"`, `نتائج البحث عن «${query}»`)
                                : t('Search New Valley Hub', 'ابحث في بوابة الوادي الجديد')}
                        </h1>
                        <p style={{ color: 'var(--text-secondary)' }}>
                            {t(
                                `Found ${displayResults.length} result${displayResults.length !== 1 ? 's' : ''}`,
                                `تم العثور على ${displayResults.length} نتيجة`
                            )}
                        </p>
                    </div>

                    <form
                        onSubmit={handleSearchSubmit}
                        className="w-full md:w-96 flex items-center rounded-full p-1.5 border shadow-sm"
                        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                    >
                        <span className="material-symbols-outlined ms-3 me-2 text-[20px]" style={{ color: 'var(--text-muted)' }}>
                            search
                        </span>
                        <input
                            type="text"
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            placeholder={t(
                                'White Desert, Hibis, Baris, Silk...',
                                'الصحراء البيضاء، هيبس، باريس، حرير...'
                            )}
                            className="w-full bg-transparent outline-none text-base sm:text-sm"
                            style={{ color: 'var(--text-primary)' }}
                        />
                        <button
                            type="submit"
                            className="px-4 py-2 rounded-full text-xs font-bold cursor-pointer shrink-0"
                            style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                        >
                            {t('Search', 'بحث')}
                        </button>
                    </form>
                </div>

                {/* Error State with Retry */}
                {error && (
                    <div
                        className="rounded-2xl p-6 mb-6 border flex flex-wrap items-center justify-between gap-4"
                        style={{
                            backgroundColor: 'rgba(196, 87, 58, 0.1)',
                            borderColor: 'var(--terracotta)',
                            color: 'var(--terracotta)',
                        }}
                    >
                        <p className="font-semibold text-sm inline-flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 shrink-0" />
                            <span>{error}</span>
                        </p>
                        <button
                            type="button"
                            onClick={() => fetchResults(query)}
                            className="px-5 py-2 rounded-full text-xs font-bold cursor-pointer"
                            style={{ backgroundColor: 'var(--terracotta)', color: 'var(--on-terracotta)' }}
                        >
                            {t('Try Again', 'إعادة المحاولة')}
                        </button>
                    </div>
                )}

                {/* Empty State */}
                {!loading && !error && displayResults.length === 0 && (
                    <div
                        className="rounded-2xl shadow-md p-10 sm:p-12 text-center border"
                        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                    >
                        <Search className="w-14 h-14 mx-auto mb-4" style={{ color: 'var(--accent)' }} />
                        <h2 className="text-2xl font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
                            {query
                                ? t('No results found', 'لم يتم العثور على نتائج')
                                : t('Start Your Search', 'ابدأ البحث')}
                        </h2>
                        <p className="mb-6 max-w-lg mx-auto text-sm sm:text-base" style={{ color: 'var(--text-secondary)' }}>
                            {query
                                ? t(
                                      `We couldn't find anything matching "${query}". Try searching for White Desert, Hibis, Baris, Dates, or Dakhla.`,
                                      `لم نجد نتائج مطابقة لـ «${query}». جرّب البحث عن White Desert أو Hibis أو Baris أو Dates أو Dakhla.`
                                  )
                                : t(
                                      'Enter a keyword above to explore attractions, eco-lodges, and local artisan products.',
                                      'أدخل كلمة بحث بالأعلى لاستكشاف المعالم والفنادق البيئية ومنتجات الحرفيين المحليين.'
                                  )}
                        </p>
                        <div className="flex flex-wrap justify-center gap-2 mb-6">
                            {['White Desert', 'Hibis', 'Dakhla', 'Baris', 'Dates', 'Silk'].map((term) => (
                                <button
                                    key={term}
                                    type="button"
                                    onClick={() => setSearchParams({ q: term })}
                                    className="px-3.5 py-1.5 rounded-full text-xs font-bold border cursor-pointer hover:opacity-80"
                                    style={{
                                        backgroundColor: 'var(--bg-secondary)',
                                        borderColor: 'var(--border-color)',
                                        color: 'var(--accent)',
                                    }}
                                >
                                    {term}
                                </button>
                            ))}
                        </div>
                        <Link
                            to="/"
                            className="inline-block px-6 py-3 rounded-full transition-colors font-bold text-sm"
                            style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                        >
                            {t('Back to Home', 'العودة للرئيسية')}
                        </Link>
                    </div>
                )}

                {displayResults.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {displayResults.map((result, index) => (
                            <Link
                                key={`${result.type}-${result.id}-${index}`}
                                to={getResultLink(result)}
                                className="group block rounded-2xl shadow-md overflow-hidden hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border"
                                style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                            >
                                {result.image && (
                                    <div className="h-48 overflow-hidden" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                                        <img
                                            src={resolveMediaUrl(result.image)}
                                            alt={result.name}
                                            loading="lazy"
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                        />
                                    </div>
                                )}

                                <div className="p-5">
                                    <div className="flex items-center gap-2 mb-3">
                                        {getTypeIcon(result.type)}
                                        <span
                                            className="text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wide"
                                            style={getTypeBadge(result.type)}
                                        >
                                            {getTypeLabel(result.type)}
                                        </span>
                                    </div>

                                    <h3
                                        className="text-xl font-bold mb-2 line-clamp-2 group-hover:underline"
                                        style={{ color: 'var(--text-primary)' }}
                                    >
                                        {result.name}
                                    </h3>

                                    <p className="text-sm mb-4 line-clamp-3" style={{ color: 'var(--text-secondary)' }}>
                                        {result.description}
                                    </p>

                                    <div
                                        className="flex items-center justify-between pt-2 border-t"
                                        style={{ borderColor: 'var(--border-color)' }}
                                    >
                                        {result.type === 'hotel' && result.rating && (
                                            <div
                                                className="flex items-center gap-1 font-semibold text-sm"
                                                style={{ color: 'var(--accent)' }}
                                            >
                                                <span>{result.rating}</span>
                                                <Star className="w-3.5 h-3.5 fill-current" />
                                            </div>
                                        )}
                                        {result.type === 'product' && result.price && (
                                            <div className="font-extrabold text-lg" style={{ color: 'var(--accent)' }}>
                                                {lang === 'ar'
                                                    ? `${Number(result.price).toLocaleString()} ج.م`
                                                    : `EGP ${Number(result.price).toLocaleString()}`}
                                            </div>
                                        )}
                                        {result.type === 'attraction' && result.category && (
                                            <div
                                                className="text-xs uppercase font-bold tracking-wider"
                                                style={{ color: 'var(--text-muted)' }}
                                            >
                                                {localizeCategoryName(result.category, lang)}
                                            </div>
                                        )}
                                        <span
                                            className="text-xs font-bold inline-flex items-center gap-1 ms-auto"
                                            style={{ color: 'var(--accent)' }}
                                        >
                                            {t('View', 'عرض')}{' '}
                                            <span
                                                className={`material-symbols-outlined text-sm ${
                                                    isRtl ? 'rotate-180' : ''
                                                }`}
                                            >
                                                arrow_forward
                                            </span>
                                        </span>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default SearchResults;
