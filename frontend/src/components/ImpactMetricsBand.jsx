import React from 'react';
import { Link } from 'react-router-dom';
import { motion as Motion } from 'framer-motion';
import {
    Globe2,
    Mountain,
    Landmark,
    Store,
    Leaf,
    ArrowUpRight,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const ImpactMetricsBand = ({ totalAttractions = 50 }) => {
    const { lang, t } = useLanguage();

    const siteCount = Math.max(50, Number(totalAttractions) || 50);
    const formattedSiteCount =
        lang === 'ar'
            ? `${siteCount.toLocaleString('ar-EG')}+`
            : `${siteCount}+`;

    const metrics = [
        {
            key: 'area',
            value: t('impact.areaValue'),
            label: t('impact.areaLabel'),
            sub: t('Egypt’s Largest Governorate', 'أكبر محافظات مصر مساحةً'),
            Icon: Globe2,
            accent: 'var(--accent)',
            tint: 'rgba(245, 158, 11, 0.14)',
            to: '/map',
        },
        {
            key: 'oases',
            value: t('impact.oasesValue'),
            label: t('impact.oasesLabel'),
            sub: t('Kharga · Dakhla · Farafra · Balat · Baris', 'الخارجة · الداخلة · الفرافرة · بلاط · باريس'),
            Icon: Mountain,
            accent: 'var(--terracotta)',
            tint: 'rgba(217, 119, 6, 0.15)',
            href: '#five-oases',
        },
        {
            key: 'sites',
            value: formattedSiteCount,
            label: t('impact.sitesLabel'),
            sub: t('Temples, Springs & Reserves', 'معابد وعيون ومحميات طبيعية'),
            Icon: Landmark,
            accent: 'var(--accent)',
            tint: 'rgba(245, 158, 11, 0.14)',
            to: '/attractions',
        },
        {
            key: 'sdg8',
            value: t('impact.commissionValue'),
            label: t('impact.commissionLabel'),
            sub: t('100% Direct to Local Artisans', '١٠٠٪ مباشر لحرفيي الواحات'),
            Icon: Store,
            accent: 'var(--gold)',
            tint: 'rgba(253, 230, 138, 0.16)',
            to: '/marketplace',
        },
        {
            key: 'sdg13',
            value: t('impact.co2Value'),
            label: t('impact.co2Label'),
            sub: t('AI Low-Carbon Desert Transit', 'تخطيط ذكي لرحلات منخفضة الكربون'),
            Icon: Leaf,
            accent: 'var(--eco)',
            tint: 'var(--eco-light)',
            to: '/planner',
        },
    ];

    return (
        <section
            aria-label={t('New Valley Impact Metrics', 'مؤشرات أثر بوابة الوادي الجديد')}
            className="relative w-full theme-transition"
            style={{
                backgroundColor: 'var(--bg-secondary)',
                borderTop: '1px solid var(--border-color)',
                borderBottom: '1px solid var(--border-color)',
            }}
        >
            <div
                className="h-0.5 w-full"
                style={{
                    background: 'linear-gradient(90deg, transparent 0%, var(--royal-gold) 50%, transparent 100%)',
                    opacity: 0.7,
                }}
            />

            <div className="mx-auto px-4 sm:px-6 md:px-12 py-8 md:py-10" style={{ maxWidth: '1280px' }}>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 md:gap-5">
                    {metrics.map((item, idx) => {
                        const MetricIcon = item.Icon;
                        const cardBody = (
                            <Motion.div
                                initial={{ opacity: 0, y: 14 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true, margin: '-40px' }}
                                transition={{ duration: 0.4, delay: idx * 0.06 }}
                                className="group h-full flex flex-col justify-between rounded-2xl p-4 sm:p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-md"
                                style={{
                                    backgroundColor: 'var(--bg-card)',
                                    border: '1px solid var(--border)',
                                }}
                            >
                                <div className="flex items-center justify-between gap-2 mb-3">
                                    <div
                                        className="w-10 h-10 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110"
                                        style={{ backgroundColor: item.tint, color: item.accent }}
                                    >
                                        <MetricIcon className="w-5 h-5" />
                                    </div>
                                    <ArrowUpRight
                                        className="w-4 h-4 opacity-0 group-hover:opacity-80 transition-opacity"
                                        style={{ color: item.accent }}
                                    />
                                </div>

                                <div>
                                    <div
                                        className="text-2xl sm:text-3xl font-extrabold font-display leading-tight mb-1"
                                        style={{ color: 'var(--text-primary)' }}
                                    >
                                        {item.value}
                                    </div>
                                    <div
                                        className="text-xs sm:text-sm font-bold leading-snug"
                                        style={{ color: item.accent }}
                                    >
                                        {item.label}
                                    </div>
                                    <p
                                        className="text-[11px] sm:text-xs mt-1 leading-relaxed line-clamp-2"
                                        style={{ color: 'var(--text-muted)' }}
                                    >
                                        {item.sub}
                                    </p>
                                </div>
                            </Motion.div>
                        );

                        const spanClass = idx === 4 ? 'col-span-2 sm:col-span-1' : '';

                        if (item.href) {
                            return (
                                <a key={item.key} href={item.href} className={`block h-full ${spanClass}`}>
                                    {cardBody}
                                </a>
                            );
                        }

                        return (
                            <Link key={item.key} to={item.to} className={`block h-full ${spanClass}`}>
                                {cardBody}
                            </Link>
                        );
                    })}
                </div>
            </div>
        </section>
    );
};

export default ImpactMetricsBand;
