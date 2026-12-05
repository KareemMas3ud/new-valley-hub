import React, { useMemo } from 'react';
import { ExternalLink, MapPin, Navigation, Phone, Star } from 'lucide-react';
import { resolveMediaUrl } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { detectOasisCenter } from '../utils/geo';
import { getOasisByKey } from '../data/oases';
import { localizeRecord } from '../i18n/catalogAr';
import { OasisIcon } from './BrandIcons';

const HotelCard = ({ hotel: rawHotel }) => {
    const { lang, t } = useLanguage();
    const hotel = useMemo(() => localizeRecord(rawHotel, lang, 'hotel'), [rawHotel, lang]);
    const imgSrc = resolveMediaUrl(rawHotel.image);
    // Oasis detection always runs on the raw (machine) record.
    const oasisKey = rawHotel.oasis_center || detectOasisCenter(rawHotel);
    const oasis = getOasisByKey(oasisKey);
    const oasisLabel = oasis ? (lang === 'ar' ? oasis.nameAr : oasis.nameEn) : null;
    const starCount = Math.max(0, Math.min(5, Math.round(Number(rawHotel.stars) || 0)));

    return (
        <div
            className="shadow-md rounded-xl overflow-hidden transition-all duration-300 hover:shadow-xl hover:-translate-y-1 flex flex-col theme-transition"
            style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
            }}
        >
            <div className="h-48 overflow-hidden relative">
                {imgSrc ? (
                    <img
                        src={imgSrc}
                        alt={hotel.name}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                    />
                ) : (
                    <div
                        className="w-full h-full flex items-center justify-center"
                        style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-muted)' }}
                    >
                        {t('No Image', 'لا توجد صورة')}
                    </div>
                )}

                {oasisLabel && (
                    <div className="absolute top-3 start-3">
                        <span
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold shadow backdrop-blur-sm"
                            style={{ backgroundColor: 'rgba(17, 14, 12, 0.72)', color: '#FFFFFF' }}
                        >
                            {oasis ? (
                                <OasisIcon oasisKey={oasis.key} className="w-3.5 h-3.5" style={{ color: 'var(--sand-gold)' }} />
                            ) : (
                                <MapPin className="w-3.5 h-3.5" style={{ color: 'var(--sand-gold)' }} aria-hidden="true" />
                            )}
                            <span>{oasisLabel}</span>
                        </span>
                    </div>
                )}

                <div
                    className="absolute top-3 end-3 px-2.5 py-1 rounded-full font-bold text-xs shadow inline-flex items-center gap-1"
                    style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                    aria-label={t(`${rawHotel.stars} stars`, `${rawHotel.stars} نجوم`)}
                >
                    <span>{rawHotel.stars}</span>
                    <Star className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                </div>
            </div>

            <div className="p-5 flex-grow flex flex-col justify-between">
                <div>
                    <h3 className="text-xl font-bold mb-1 font-display" style={{ color: 'var(--text-primary)' }}>
                        {hotel.name}
                    </h3>
                    {starCount > 0 && (
                        <div className="flex items-center gap-0.5 mb-1.5" style={{ color: '#F59E0B' }} aria-hidden="true">
                            {Array.from({ length: starCount }).map((_, i) => (
                                <Star key={i} className="w-3.5 h-3.5 fill-current" />
                            ))}
                        </div>
                    )}
                    {hotel.address && (
                        <p className="text-xs mb-2 flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
                            <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span className="truncate">{hotel.address}</span>
                        </p>
                    )}
                    <p className="text-sm mb-3 line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                        {hotel.description}
                    </p>
                    <div
                        className="text-sm mb-2 flex flex-wrap items-center justify-between gap-2"
                        style={{ color: 'var(--text-muted)' }}
                    >
                        <span>
                            {t('Price Tier:', 'الفئة السعرية:')}{' '}
                            <span className="font-bold" style={{ color: 'var(--accent)' }}>
                                {rawHotel.price_range}
                            </span>
                        </span>
                        {rawHotel.phone_number && (
                            <a
                                href={`tel:${rawHotel.phone_number}`}
                                className="text-xs font-semibold hover:underline inline-flex items-center gap-1"
                                style={{ color: 'var(--accent)' }}
                                dir="ltr"
                            >
                                <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                                {rawHotel.phone_number}
                            </a>
                        )}
                    </div>
                </div>

                <div className="flex gap-2 mt-4">
                    {rawHotel.google_map_url && (
                        <a
                            href={rawHotel.google_map_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 text-center border-2 font-bold py-2 px-2 rounded-lg transition-colors duration-200 flex items-center justify-center gap-1.5 hover:opacity-80 text-sm"
                            style={{ borderColor: 'var(--accent)', color: 'var(--accent)' }}
                            title={t('Get Directions', 'الاتجاهات')}
                        >
                            <Navigation className="w-4 h-4" aria-hidden="true" /> {t('Directions', 'الاتجاهات')}
                        </a>
                    )}
                    {rawHotel.booking_url && (
                        <a
                            href={rawHotel.booking_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-[2] text-center font-bold py-2.5 px-4 rounded-lg transition-all duration-200 hover:opacity-90 text-sm inline-flex items-center justify-center gap-1.5"
                            style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                        >
                            {t('Book Now', 'احجز الآن')}
                            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                    )}
                </div>
            </div>
        </div>
    );
};

export default HotelCard;
