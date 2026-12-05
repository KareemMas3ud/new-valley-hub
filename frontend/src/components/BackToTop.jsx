import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';

const BackToTop = () => {
    const { t } = useLanguage();
    const [visible, setVisible] = useState(false);
    const [isOffline, setIsOffline] = useState(() => !navigator.onLine);

    useEffect(() => {
        const handleScroll = () => {
            setVisible(window.scrollY > window.innerHeight * 1.5);
        };
        const handleOnline = () => setIsOffline(false);
        const handleOffline = () => setIsOffline(true);

        window.addEventListener('scroll', handleScroll, { passive: true });
        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        return () => {
            window.removeEventListener('scroll', handleScroll);
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    const scrollToTop = () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const bottomClass = isOffline ? 'bottom-32 md:bottom-16' : 'bottom-20 md:bottom-6';

    return (
        <button
            type="button"
            data-no-print="true"
            onClick={scrollToTop}
            className={`
                no-print fixed ${bottomClass} right-4 md:right-6 z-40 w-12 h-12 rounded-full flex items-center justify-center
                shadow-lg transition-all duration-300 hover:scale-110 hover:-translate-y-1 cursor-pointer print:hidden
                ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'}
            `}
            style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--on-accent)',
                boxShadow: '0 4px 16px var(--shadow-strong)',
            }}
            aria-label={t('Back to top', 'العودة إلى الأعلى')}
            title={t('Back to top', 'العودة إلى الأعلى')}
        >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 15l7-7 7 7" />
            </svg>
        </button>
    );
};

export default BackToTop;
