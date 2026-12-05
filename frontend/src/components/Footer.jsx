import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

const Footer = () => {
    const { t } = useLanguage();

    return (
        <footer
            className="w-full mt-auto theme-transition no-print"
            style={{ backgroundColor: 'var(--bg-muted)', borderTop: '1px solid var(--border)' }}
        >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 px-5 md:px-16 py-12 mx-auto" style={{ maxWidth: '1280px' }}>
                {/* Brand */}
                <div className="flex flex-col gap-3">
                    <span className="text-headline-md font-bold" style={{ color: 'var(--tertiary)' }}>
                        {t('brand.name')}
                    </span>
                    <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                        {t('footer.governorate')}
                    </p>
                    <p className="text-label-sm" style={{ color: 'var(--tertiary)', opacity: 0.75 }}>
                        {t('footer.rights')}
                    </p>
                    <p className="text-label-sm" style={{ color: 'var(--tertiary)', opacity: 0.65 }}>
                        {t('footer.builtBy')}{' '}
                        <span className="font-bold" style={{ color: 'var(--accent)' }}>
                            {t('footer.team')}
                        </span>
                    </p>
                </div>

                {/* Quick Links */}
                <div className="flex flex-col gap-3 text-label-sm">
                    <span className="uppercase tracking-widest mb-1 font-bold" style={{ color: 'var(--accent)' }}>
                        {t('footer.explore')}
                    </span>
                    <Link to="/attractions" className="transition-colors hover:opacity-80" style={{ color: 'var(--tertiary)' }}>
                        {t('nav.attractions')}
                    </Link>
                    <Link to="/map" className="transition-colors hover:opacity-80" style={{ color: 'var(--tertiary)' }}>
                        {t('nav.map')}
                    </Link>
                    <Link to="/hotels" className="transition-colors hover:opacity-80" style={{ color: 'var(--tertiary)' }}>
                        {t('nav.hotels')}
                    </Link>
                    <Link to="/planner" className="transition-colors hover:opacity-80" style={{ color: 'var(--tertiary)' }}>
                        {t('nav.planner')}
                    </Link>
                </div>

                {/* Social & Connect */}
                <div className="flex flex-col gap-3 text-label-sm md:items-end">
                    <span className="uppercase tracking-widest mb-1 font-bold" style={{ color: 'var(--accent)' }}>
                        {t('footer.connect')}
                    </span>
                    <Link to="/marketplace" className="transition-colors hover:opacity-80" style={{ color: 'var(--tertiary)' }}>
                        {t('nav.marketplace')}
                    </Link>
                    <Link to="/services" className="transition-colors hover:opacity-80" style={{ color: 'var(--tertiary)' }}>
                        {t('footer.localServices')}
                    </Link>
                    <Link to="/museum" className="transition-colors hover:opacity-80" style={{ color: 'var(--tertiary)' }}>
                        {t('footer.virtualMuseum')}
                    </Link>
                    <Link to="/souvenir" className="transition-colors hover:opacity-80" style={{ color: 'var(--tertiary)' }}>
                        {t('footer.digitalSouvenir')}
                    </Link>
                    <Link to="/contact" className="transition-colors hover:opacity-80" style={{ color: 'var(--tertiary)' }}>
                        {t('nav.contact')}
                    </Link>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
