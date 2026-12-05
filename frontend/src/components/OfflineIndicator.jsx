/* eslint-disable react-refresh/only-export-components */
import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';

export const useOfflineStatus = () => {
    const [isOffline, setIsOffline] = useState(
        typeof navigator !== 'undefined' ? !navigator.onLine : false
    );

    useEffect(() => {
        const update = (offline) => {
            setIsOffline(offline);
            if (typeof document !== 'undefined') {
                document.documentElement.dataset.network = offline ? 'offline' : 'online';
            }
            window.dispatchEvent(
                new CustomEvent('nvh-network-status', {
                    detail: { isOffline: offline, isOnline: !offline },
                })
            );
        };

        const handleOnline = () => update(false);
        const handleOffline = () => update(true);

        if (typeof document !== 'undefined') {
            document.documentElement.dataset.network = !navigator.onLine ? 'offline' : 'online';
        }

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    return isOffline;
};

const OfflineIndicator = () => {
    const isOffline = useOfflineStatus();
    const { t } = useLanguage();

    if (!isOffline) return null;

    return (
        <div
            role="status"
            aria-live="polite"
            data-offline-banner="true"
            className="fixed bottom-0 left-0 right-0 z-[65] px-4 py-3 shadow-xl animate-slide-up no-print"
            style={{
                backgroundColor: 'var(--bg-secondary)',
                borderTop: '3px solid var(--warning)',
                color: 'var(--text-primary)',
            }}
        >
            <div className="max-w-5xl mx-auto flex items-center justify-center gap-3 text-center sm:text-start">
                <span
                    className="material-symbols-outlined text-[22px] flex-shrink-0"
                    style={{ color: 'var(--warning)' }}
                >
                    wifi_off
                </span>
                <div className="leading-snug">
                    <p className="font-bold text-sm">
                        {t('offline.banner')}
                    </p>
                    <p className="text-xs opacity-80 hidden sm:block" style={{ color: 'var(--text-secondary)' }}>
                        {t('offline.sub')}
                    </p>
                </div>
            </div>
        </div>
    );
};

export default OfflineIndicator;
