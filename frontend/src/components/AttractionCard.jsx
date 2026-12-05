import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { localizeRecord, localizeCategoryName } from '../i18n/catalogAr';
import { OasisIcon } from './BrandIcons';
import { resolveMediaUrl } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { detectOasisCenter } from '../utils/geo';
import { getOasisByKey } from '../data/oases';

const AttractionCard = ({ attraction: rawAttraction }) => {
    const { lang, isRtl, t } = useLanguage();
    const attraction = useMemo(
        () => localizeRecord(rawAttraction, lang, 'attraction'),
        [rawAttraction, lang]
    );
    const imgSrc = resolveMediaUrl(rawAttraction.image);

    const oasisKey = rawAttraction.oasis_center || detectOasisCenter(rawAttraction);
    const oasis = getOasisByKey(oasisKey);
    const oasisLabel = oasis ? (lang === 'ar' ? oasis.nameAr : oasis.nameEn) : null;

    const typeLabels = {
        natural: t('Natural', 'طبيعي'),
        historical: t('Historical', 'أثري'),
        cultural: t('Cultural', 'ثقافي'),
    };
    const rawType = String(rawAttraction.attraction_type || '');
    const typeLabel =
        typeLabels[rawType.toLowerCase()] ||
        (lang === 'ar' ? attraction.type_label || localizeCategoryName(rawType, lang) : rawType);
    const ticketNum = parseFloat(attraction.ticket_price);
    const priceLabel =
        !Number.isFinite(ticketNum) || ticketNum === 0
            ? t('Free Entry', 'دخول مجاني')
            : lang === 'ar'
                ? `${ticketNum} ج.م`
                : `EGP ${attraction.ticket_price}`;

    return (
        <Link
            to={`/attractions/${attraction.id}`}
            className="rounded-xl overflow-hidden transition-all duration-300 hover:-translate-y-2 hover:shadow-xl group relative flex flex-col"
            style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
            }}
        >
            {/* Image with hover zoom */}
            <div className="aspect-[4/3] overflow-hidden relative">
                {imgSrc ? (
                    <img
                        src={imgSrc}
                        alt={attraction.name}
                        loading="lazy"
                        className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-700 ease-in-out"
                    />
                ) : (
                    <div
                        className="w-full h-full flex items-center justify-center"
                        style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-muted)' }}
                    >
                        <span className="material-symbols-outlined text-5xl opacity-30">image</span>
                    </div>
                )}

                {/* Type Badge */}
                <div className="absolute top-3.5 start-3.5">
                    <span
                        className="inline-flex items-center px-3 py-1 rounded-full text-label-sm uppercase tracking-widest shadow-md"
                        style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent, #1A1208)' }}
                    >
                        {typeLabel}
                    </span>
                </div>

                {/* Subtle Oasis Center Badge */}
                {oasisLabel && (
                    <div className="absolute top-3.5 end-3.5">
                        <span
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold shadow-md backdrop-blur-sm"
                            style={{
                                backgroundColor: 'rgba(17, 14, 12, 0.72)',
                                color: '#FFFFFF',
                            }}
                        >
                            <OasisIcon oasisKey={oasis?.key || oasisKey} className="w-3.5 h-3.5" />
                            <span>{oasisLabel}</span>
                        </span>
                    </div>
                )}

                {/* Iconic Featured Star */}
                {attraction.is_featured && (
                    <div className="absolute bottom-3 start-3.5">
                        <span
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shadow"
                            style={{ backgroundColor: 'var(--accent-hover)', color: 'var(--on-accent-hover)' }}
                        >
                            <Star className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                            {t('Iconic', 'معلم أيقوني')}
                        </span>
                    </div>
                )}
            </div>

            {/* Content */}
            <div className="p-6 flex flex-col flex-1 justify-between">
                <div>
                    <h3
                        className="text-headline-md mb-2 group-hover:underline line-clamp-2"
                        style={{ color: 'var(--text-primary)' }}
                    >
                        {attraction.name}
                    </h3>
                    <p
                        className="text-body-md mb-6 line-clamp-2"
                        style={{ color: 'var(--text-secondary)' }}
                    >
                        {attraction.description}
                    </p>
                </div>

                <div>
                    {/* Meta Info */}
                    <div
                        className="flex justify-between items-center text-sm"
                        style={{ color: 'var(--text-muted)' }}
                    >
                        <span className="flex items-center gap-1">
                            <span className="material-symbols-outlined text-[16px]">schedule</span>
                            {attraction.visit_duration_minutes} {t('mins', 'دقيقة')}
                        </span>
                        <span className="font-semibold text-label-sm" style={{ color: 'var(--accent)' }}>
                            {priceLabel}
                        </span>
                    </div>

                    {/* CTA */}
                    <div
                        className="mt-4 pt-4 border-t flex items-center justify-between"
                        style={{ borderColor: 'var(--border-color)' }}
                    >
                        <span
                            className="text-label-sm font-bold uppercase tracking-widest"
                            style={{ color: 'var(--accent)' }}
                        >
                            {t('Explore Details', 'استكشف التفاصيل')}
                        </span>
                        <span
                            className={`material-symbols-outlined transition-transform duration-300 group-hover:translate-x-1 ${
                                isRtl ? 'rotate-180' : ''
                            }`}
                            style={{ color: 'var(--accent)' }}
                        >
                            arrow_forward
                        </span>
                    </div>
                </div>
            </div>
        </Link>
    );
};

export default AttractionCard;
