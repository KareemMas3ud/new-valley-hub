import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getAttractionById } from '../services/api';

const ROUTE_LABELS = {
    attractions: 'Attractions',
    hotels: 'Hotels',
    services: 'Services',
    map: 'Interactive Map',
    planner: 'Trip Planner',
    museum: 'Virtual Museum',
    souvenir: 'Souvenir Maker',
    marketplace: 'Marketplace',
    contact: 'Contact Us',
    'my-trips': 'My Trips',
    search: 'Search Results',
};

const Breadcrumbs = () => {
    const location = useLocation();
    const [resolvedLabels, setResolvedLabels] = useState({});

    const pathnames = location.pathname.split('/').filter(Boolean);
    const attractionId =
        pathnames[0] === 'attractions' && pathnames[1] && /^\d+$/.test(pathnames[1])
            ? pathnames[1]
            : null;

    useEffect(() => {
        if (!attractionId || resolvedLabels[`attr-${attractionId}`]) return;
        let cancelled = false;
        getAttractionById(attractionId)
            .then((res) => {
                if (!cancelled && res.data?.name) {
                    setResolvedLabels((prev) => ({
                        ...prev,
                        [`attr-${attractionId}`]: res.data.name,
                    }));
                }
            })
            .catch(() => {});
        return () => { cancelled = true; };
    }, [attractionId, resolvedLabels]);

    if (location.pathname === '/') {
        return null;
    }

    const formatName = (segment, index) => {
        if (index === 1 && pathnames[0] === 'attractions' && /^\d+$/.test(segment)) {
            return resolvedLabels[`attr-${segment}`] || 'Attraction Details';
        }
        return ROUTE_LABELS[segment] || segment.charAt(0).toUpperCase() + segment.slice(1);
    };

    return (
        <div className="w-full mx-auto px-5 md:px-16 py-3" style={{ maxWidth: '1280px' }}>
            <nav className="flex items-center text-sm font-medium" aria-label="Breadcrumb">
                <ol className="inline-flex flex-wrap items-center space-x-1 md:space-x-2">
                    <li className="inline-flex items-center">
                        <Link
                            to="/"
                            className="inline-flex items-center transition-colors hover:opacity-70"
                            style={{ color: 'var(--text-muted)' }}
                        >
                            <span className="material-symbols-outlined text-[18px] mr-1">home</span>
                            Home
                        </Link>
                    </li>
                    {pathnames.map((name, index) => {
                        const routeTo = `/${pathnames.slice(0, index + 1).join('/')}`;
                        const isLast = index === pathnames.length - 1;
                        return (
                            <li key={routeTo}>
                                <div className="flex items-center">
                                    <span className="material-symbols-outlined text-[16px] mx-1" style={{ color: 'var(--border-strong)' }}>
                                        chevron_right
                                    </span>
                                    {isLast ? (
                                        <span
                                            className="ml-1 md:ml-2 font-bold"
                                            style={{ color: 'var(--accent)' }}
                                            aria-current="page"
                                        >
                                            {formatName(name, index)}
                                        </span>
                                    ) : (
                                        <Link
                                            to={routeTo}
                                            className="ml-1 md:ml-2 transition-colors hover:opacity-70"
                                            style={{ color: 'var(--text-muted)' }}
                                        >
                                            {formatName(name, index)}
                                        </Link>
                                    )}
                                </div>
                            </li>
                        );
                    })}
                </ol>
            </nav>
        </div>
    );
};

export default Breadcrumbs;
