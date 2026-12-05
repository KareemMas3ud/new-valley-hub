import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { searchAll, resolveMediaUrl } from '../services/api';
import { FaMapMarkerAlt, FaHotel, FaShoppingBag, FaStar, FaSpinner } from 'react-icons/fa';

const getResultLink = (result) => {
    if (result.type === 'attraction') return `/attractions/${result.id}`;
    if (result.type === 'hotel') return '/hotels';
    if (result.type === 'product') return '/marketplace';
    return '/';
};

const SearchResults = () => {
    const [searchParams] = useSearchParams();
    const query = (searchParams.get('q') || '').trim();
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(() => Boolean(query));
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!query) return;
        let active = true;

        const fetchResults = async () => {
            try {
                setLoading(true);
                const response = await searchAll(query);
                if (!active) return;
                setResults(response.data?.results || []);
                setError(null);
            } catch (err) {
                if (!active) return;
                console.error('Search error:', err);
                setError('Failed to fetch search results. Please try again.');
            } finally {
                if (active) setLoading(false);
            }
        };

        fetchResults();
        return () => {
            active = false;
        };
    }, [query]);

    const getTypeIcon = (type) => {
        switch (type) {
            case 'attraction':
                return <FaMapMarkerAlt style={{ color: 'var(--teal)' }} />;
            case 'hotel':
                return <FaHotel style={{ color: 'var(--accent)' }} />;
            case 'product':
                return <FaShoppingBag style={{ color: 'var(--terracotta)' }} />;
            default:
                return null;
        }
    };

    const getTypeBadge = (type) => {
        const badges = {
            attraction: { backgroundColor: 'rgba(26, 122, 110, 0.14)', color: 'var(--teal)' },
            hotel: { backgroundColor: 'var(--bg-secondary)', color: 'var(--accent)' },
            product: { backgroundColor: 'rgba(181, 69, 44, 0.14)', color: 'var(--terracotta)' },
        };
        return badges[type] || { backgroundColor: 'var(--bg-secondary)', color: 'var(--text-muted)' };
    };

    if (loading && query) {
        return (
            <div className="min-h-[70vh] flex items-center justify-center" style={{ backgroundColor: 'var(--bg-primary)' }}>
                <div className="text-center">
                    <FaSpinner className="animate-spin text-5xl mx-auto mb-4" style={{ color: 'var(--teal)' }} />
                    <p className="text-lg" style={{ color: 'var(--text-secondary)' }}>
                        Searching for &ldquo;{query}&rdquo;...
                    </p>
                </div>
            </div>
        );
    }

    const displayResults = query ? results : [];

    return (
        <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8" style={{ backgroundColor: 'var(--bg-primary)' }}>
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-3xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
                        {query ? `Search Results for "${query}"` : 'Search New Valley Hub'}
                    </h1>
                    <p style={{ color: 'var(--text-secondary)' }}>
                        Found {displayResults.length} result{displayResults.length !== 1 ? 's' : ''}
                    </p>
                </div>

                {error && (
                    <div
                        className="rounded-xl p-4 mb-6 border"
                        style={{
                            backgroundColor: 'rgba(196, 87, 58, 0.1)',
                            borderColor: 'var(--terracotta)',
                            color: 'var(--terracotta)',
                        }}
                    >
                        <p>{error}</p>
                    </div>
                )}

                {!loading && !error && displayResults.length === 0 && (
                    <div
                        className="rounded-2xl shadow-md p-12 text-center border"
                        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                    >
                        <div className="text-6xl mb-4">🔍</div>
                        <h2 className="text-2xl font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
                            No results found
                        </h2>
                        <p className="mb-6" style={{ color: 'var(--text-secondary)' }}>
                            {query
                                ? `We couldn't find anything matching "${query}". Try searching for White Desert, Hibis, Dates, or Dakhla.`
                                : 'Enter a keyword in the search bar to explore attractions, hotels, and local products.'}
                        </p>
                        <Link
                            to="/"
                            className="inline-block px-6 py-3 rounded-full transition-colors font-bold"
                            style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                        >
                            Back to Home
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
                                            {result.type}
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

                                    <div className="flex items-center justify-between pt-2 border-t" style={{ borderColor: 'var(--border-color)' }}>
                                        {result.type === 'hotel' && result.rating && (
                                            <div className="flex items-center gap-1 font-semibold text-sm" style={{ color: 'var(--accent)' }}>
                                                <FaStar />
                                                <span>{result.rating} ★</span>
                                            </div>
                                        )}
                                        {result.type === 'product' && result.price && (
                                            <div className="font-extrabold text-lg" style={{ color: 'var(--teal)' }}>
                                                EGP {Number(result.price).toLocaleString()}
                                            </div>
                                        )}
                                        {result.type === 'attraction' && result.category && (
                                            <div className="text-xs uppercase font-bold tracking-wider" style={{ color: 'var(--text-muted)' }}>
                                                {result.category}
                                            </div>
                                        )}
                                        <span className="text-xs font-bold inline-flex items-center gap-1 ml-auto" style={{ color: 'var(--accent)' }}>
                                            View <span className="material-symbols-outlined text-sm">arrow_forward</span>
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
