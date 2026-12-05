import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getAttractionById } from '../services/api';
import { useLanguage } from '../context/LanguageContext';

const ROUTE_LABEL_KEYS = {
    attractions: 'route.attractions',
    hotels: 'route.hotels',
    services: 'route.services',
    map: 'route.map',
    planner: 'route.planner',
    museum: 'route.museum',
    souvenir: 'route.souvenir',
    marketplace: 'route.marketplace',
    contact: 'route.contact',
    'my-trips': 'route.my-trips',
    search: 'route.search',
};

const Breadcrumbs = () => {
    const location = useLocation();
    const { isRtl, t } = useLanguage();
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
            return resolvedLabels[`attr-${segment}`] || t('route.attractionDetails');
        }
        const labelKey = ROUTE_LABEL_KEYS[segment];
        if (labelKey) return t(labelKey);
        return segment.charAt(0).toUpperCase() + segment.slice(1);
    };

    return (
        <div className="w-full mx-auto px-5 md:px-16 py-3 no-print" style={{ maxWidth: '1280px' }}>
            <nav className="flex items-center text-sm font-medium" aria-label={t('Breadcrumb', 'مسار التنقل')}>
                <ol className="inline-flex flex-wrap items-center gap-1 md:gap-1.5">
                    <li className="inline-flex items-center">
                        <Link
                            to="/"
                            className="inline-flex items-center gap-1 transition-colors hover:opacity-70"
                            style={{ color: 'var(--text-muted)' }}
                        >
                            <span className="material-symbols-outlined text-[18px]">home</span>
                            <span>{t('route.home')}</span>
                        </Link>
                    </li>
                    {pathnames.map((name, index) => {
                        const routeTo = `/${pathnames.slice(0, index + 1).join('/')}`;
                        const isLast = index === pathnames.length - 1;
                        return (
                            <li key={routeTo}>
                                <div className="flex items-center gap-1 md:gap-1.5">
                                    <span className="material-symbols-outlined text-[16px]" style={{ color: 'var(--border-strong)' }}>
                                        {isRtl ? 'chevron_left' : 'chevron_right'}
                                    </span>
                                    {isLast ? (
                                        <span
                                            className="font-bold"
                                            style={{ color: 'var(--accent)' }}
                                            aria-current="page"
                                        >
                                            {formatName(name, index)}
                                        </span>
                                    ) : (
                                        <Link
                                            to={routeTo}
                                            className="transition-colors hover:opacity-70"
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
