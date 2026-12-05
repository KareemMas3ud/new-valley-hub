import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion as Motion } from 'framer-motion';
import { MapPin, Landmark, BedDouble, Map as MapIcon, ArrowRight, ArrowLeft } from 'lucide-react';
import { CORE_FIVE_OASES, getOasisByKey } from '../data/oases';
import { resolveMediaUrl } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { OasisIcon } from './BrandIcons';

const OasisCard = ({ oasis, featured = false }) => {
    const { lang, isRtl, t } = useLanguage();
    const [imgFailed, setImgFailed] = useState(false);

    const name = lang === 'ar' ? oasis.nameAr : oasis.nameEn;
    const badge = lang === 'ar' ? oasis.badgeAr : oasis.badgeEn;
    const tagline = lang === 'ar' ? oasis.taglineAr : oasis.taglineEn;
    const specialty = lang === 'ar' ? oasis.specialtyAr : oasis.specialtyEn;
    const imageUrl = resolveMediaUrl(oasis.image);

    return (
        <Motion.article
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ duration: 0.45 }}
            className={`group relative flex flex-col rounded-2xl overflow-hidden border transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl ${
                featured ? 'lg:col-span-3' : 'lg:col-span-2'
            }`}
            style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-color)',
            }}
        >
            {/* Photo Header */}
            <div
                className={`relative w-full overflow-hidden ${featured ? 'aspect-[16/9]' : 'aspect-[16/10]'}`}
                style={{
                    background: 'linear-gradient(135deg, #5c4724 0%, #2a1d14 100%)',
                }}
            >
                {!imgFailed && (
                    <img
                        src={imageUrl}
                        alt={name}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        onError={(e) => {
                            e.currentTarget.onerror = null;
                            setImgFailed(true);
                        }}
                    />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />

                {/* Top Badge + Map Pin Quick Jump */}
                <div className="absolute top-3.5 inset-x-3.5 flex items-center justify-between gap-2">
                    <span
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold backdrop-blur-md shadow-sm"
                        style={{
                            backgroundColor: 'rgba(17, 14, 12, 0.62)',
                            color: '#f2e4ce',
                            border: '1px solid rgba(233, 195, 73, 0.42)',
                        }}
                    >
                        <OasisIcon oasisKey={oasis.key} className="w-3.5 h-3.5 text-amber-400" />
                        <span>{badge}</span>
                    </span>

                    <Link
                        to={`/map?lat=${oasis.lat}&lng=${oasis.lng}&zoom=${oasis.zoom}`}
                        aria-label={`${name} — ${t('oases.mapCta')}`}
                        title={t('oases.mapCta')}
                        className="w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md transition-transform duration-200 hover:scale-110"
                        style={{
                            backgroundColor: 'rgba(17, 14, 12, 0.58)',
                            color: '#F59E0B',
                            border: '1px solid rgba(245, 158, 11, 0.35)',
                        }}
                    >
                        <MapPin className="w-4 h-4" />
                    </Link>
                </div>

                {/* Title over Bottom Scrim */}
                <div className="absolute bottom-3.5 inset-x-4 text-start">
                    <h3 className="text-xl sm:text-2xl font-bold font-display text-white drop-shadow-sm">
                        {name}
                    </h3>
                    <p className="text-xs text-amber-200/90 font-medium mt-0.5 line-clamp-1">
                        {specialty}
                    </p>
                </div>
            </div>

            {/* Body & Dual Action Links */}
            <div className="p-5 flex flex-col justify-between flex-1 gap-4 text-start">
                <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {tagline}
                </p>

                <div className="flex flex-wrap items-center gap-2.5 pt-2" style={{ borderTop: '1px solid var(--border)' }}>
                    <Link
                        to={`/attractions?oasis=${oasis.key}`}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-200 hover:opacity-90 shadow-sm"
                        style={{
                            backgroundColor: 'var(--accent)',
                            color: 'var(--on-accent)',
                        }}
                    >
                        <Landmark className="w-3.5 h-3.5" />
                        <span>{t('oases.sitesCta')}</span>
                        {isRtl ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
                    </Link>

                    <Link
                        to={`/hotels?oasis=${oasis.key}`}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider border transition-all duration-200 hover:opacity-85"
                        style={{
                            borderColor: 'var(--border-strong)',
                            color: 'var(--text-primary)',
                            backgroundColor: 'var(--bg-primary)',
                        }}
                    >
                        <BedDouble className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                        <span>{t('oases.staysCta')}</span>
                    </Link>
                </div>
            </div>
        </Motion.article>
    );
};

const FiveOasesSection = () => {
    const { lang, isRtl, t } = useLanguage();
    const gilf = getOasisByKey('gilf_kebir');

    return (
        <section
            id="five-oases"
            className="py-16 md:py-24 px-5 md:px-16 theme-transition"
            style={{ backgroundColor: 'var(--bg-secondary)' }}
        >
            <div className="mx-auto" style={{ maxWidth: '1280px' }}>
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 text-start">
                    <div className="max-w-2xl">
                        <p
                            className="text-label-sm uppercase tracking-widest mb-3 font-bold"
                            style={{ color: 'var(--accent)' }}
                        >
                            {t('oases.eyebrow')}
                        </p>
                        <h2
                            className="text-display-lg-mobile md:text-headline-lg mb-3"
                            style={{ color: 'var(--text-primary)' }}
                        >
                            {t('oases.title')}
                        </h2>
                        <p className="text-body-lg" style={{ color: 'var(--text-secondary)' }}>
                            {t('oases.subtitle')}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        {gilf && (
                            <Link
                                to="/attractions?oasis=gilf_kebir"
                                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold border transition-all hover:-translate-y-0.5"
                                style={{
                                    borderColor: 'var(--border-strong)',
                                    backgroundColor: 'var(--bg-card)',
                                    color: 'var(--text-primary)',
                                }}
                            >
                                <OasisIcon oasisKey={gilf.key} className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                                <span>{lang === 'ar' ? gilf.nameAr : gilf.nameEn}</span>
                            </Link>
                        )}
                        <Link
                            to="/map"
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-widest transition-all hover:-translate-y-0.5 shadow-sm"
                            style={{
                                backgroundColor: 'var(--accent-hover)',
                                color: 'var(--on-accent-hover)',
                            }}
                        >
                            <MapIcon className="w-4 h-4" />
                            <span>{t('oases.mapCta')}</span>
                            {isRtl ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
                        </Link>
                    </div>
                </div>

                {/* 2 + 3 Balanced Architectural Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6">
                    {CORE_FIVE_OASES.map((oasis, index) => (
                        <OasisCard key={oasis.key} oasis={oasis} featured={index < 2} />
                    ))}
                </div>
            </div>
        </section>
    );
};

export default FiveOasesSection;
