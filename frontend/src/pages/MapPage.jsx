import React from 'react';
import MapComponent from '../components/MapComponent';
import { useLanguage } from '../context/LanguageContext';

const MapPage = () => {
    const { t } = useLanguage();

    return (
        <div className="container mx-auto px-4 sm:px-6 py-8 md:py-10 max-w-7xl">
            <div className="text-center mb-8 space-y-2.5">
                <span
                    className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider border"
                    style={{
                        backgroundColor: 'var(--bg-secondary)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--accent)',
                    }}
                >
                    <span className="material-symbols-outlined text-[15px]">map</span>
                    {t('44% of Egypt · 5 Oases + Gilf Kebir', '٤٤٪ من مساحة مصر · ٥ واحات + الجلف الكبير')}
                </span>
                <h1
                    className="text-3xl md:text-4xl font-bold font-display"
                    style={{ color: 'var(--text-primary)' }}
                >
                    {t('Interactive New Valley Map', 'خريطة الوادي الجديد التفاعلية')}
                </h1>
                <p className="max-w-2xl mx-auto text-sm md:text-base" style={{ color: 'var(--text-secondary)' }}>
                    {t(
                        'Explore ancient temples, desert reserves, eco-lodges, and essential services across Kharga, Dakhla, Farafra, Balat, and Baris with live GPS directions.',
                        'استكشف المعابد الأثرية والمحميات الطبيعية والنزل البيئية والخدمات الأساسية في الخارجة والداخلة والفرافرة وبلاط وباريس مع توجيه فوري عبر الخرائط.'
                    )}
                </p>
            </div>
            <MapComponent />
        </div>
    );
};

export default MapPage;
