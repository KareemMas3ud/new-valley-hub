import React from 'react';
import { Phone, Globe } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const ServiceCard = ({ service }) => {
    const { t } = useLanguage();
    return (
        <div className="bg-brand-beige p-4 rounded-lg shadow border border-brand-taupe/20 flex items-start gap-4 hover:bg-brand-ivory transition-colors">
            <div className="flex-shrink-0">
                <div className="w-12 h-12 rounded-full bg-brand-sand/30 flex items-center justify-center text-brand-dark font-bold text-xl">
                    {service.category_name ? service.category_name[0] : 'S'}
                </div>
            </div>
            <div className="flex-grow">
                <h4 className="text-lg font-bold text-brand-dark">{service.name}</h4>
                <p className="text-brand-taupe text-sm">{service.category_name}</p>
                <div className="mt-2 text-sm space-y-1">
                    {service.phone_number && (
                        <p className="inline-flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                            <Phone className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                            <span dir="ltr">{service.phone_number}</span>
                        </p>
                    )}
                    {service.website && (
                        <div>
                            <a
                                href={service.website}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-brand-sand hover:underline"
                            >
                                <Globe className="w-3.5 h-3.5 shrink-0" />
                                <span>{t('Website', 'الموقع الإلكتروني')}</span>
                            </a>
                        </div>
                    )}
                </div>
            </div>
            {service.is_emergency && (
                <div className="flex-shrink-0">
                    <span className="bg-red-600 text-white text-xs px-2 py-1 rounded-full uppercase font-bold animate-pulse">
                        {t('Emergency', 'طوارئ')}
                    </span>
                </div>
            )}
        </div>
    );
};

export default ServiceCard;
