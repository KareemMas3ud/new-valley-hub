import React from 'react';
import { Link } from 'react-router-dom';
import {
    Camera,
    Sparkles,
    Image as ImageIcon,
    Crown,
    Share2,
    Palette,
    PenTool,
    Lightbulb,
    Landmark,
    Compass,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import SouvenirMaker from '../components/SouvenirMaker';

const SouvenirPage = () => {
    const { t } = useLanguage();

    const badges = [
        {
            Icon: Sparkles,
            label: t('Offline Oasis Backdrops', 'خلفيات واحات جاهزة أوفلاين'),
        },
        {
            Icon: ImageIcon,
            label: t('3 Artistic Postcard Frames', '3 إطارات بطاقات بريدية'),
        },
        {
            Icon: Crown,
            label: t(
                'Amiri, Cairo, Aref Ruqaa & Royal Cartouche',
                'أميري، كايرو، الرقعة والخرطوش الملكي'
            ),
        },
        {
            Icon: Share2,
            label: t('1-Tap Share & Download', 'مشاركة وتحميل بضغطة واحدة'),
        },
    ];

    const tips = [
        {
            Icon: Palette,
            title: t('Choose Your Oasis Scene', 'اختر مشهد الواحة'),
            desc: t(
                'Pick from our offline-ready White Desert & Farafra backdrops, curated oasis scenes, or upload your own desert photo.',
                'اختر من خلفيات الصحراء البيضاء والفرافرة الجاهزة حتى أوفلاين أو ارفع صورتك الخاصة من الرحلة.'
            ),
        },
        {
            Icon: ImageIcon,
            title: t('Add a Signature Postcard Frame', 'أضف إطار بطاقة بريدية مميز'),
            desc: t(
                'Switch between the Pharaonic Gold Border, Vintage Oasis Stamp with today’s date, or Classic Polaroid matte.',
                'اختر بين الإطار الفرعوني الذهبي، أو ختم الواحة الكلاسيكي بتاريخ اليوم، أو إطار البولارويد الأنيق.'
            ),
        },
        {
            Icon: PenTool,
            title: t('Arabic Calligraphy & Royal Cartouche', 'الخط العربي والخرطوش الهيروغليفي الملكي'),
            desc: t(
                'Style captions in Amiri, Cairo, or Aref Ruqaa, or transliterate Arabic and English text into authentic Egyptian Hieroglyphs inside a gold Royal Cartouche.',
                'صمّم عباراتك بخطوط أميري وكايرو والرقعة الفنية، أو حوّل اسمك العربي أو الإنجليزي إلى هيروغليفية مصرية أصلية داخل خرطوش فرعوني ذهبي.'
            ),
        },
        {
            Icon: Share2,
            title: t('Share Instantly or Save to Profile', 'شارك فوراً أو احفظ في حسابك'),
            desc: t(
                'Download a crisp 800×600 postcard, tap Share directly on mobile, or save a compact JPEG copy to your Explorer dashboard.',
                'حمّل بطاقتك بجودة عالية، أو شاركها بضغطة واحدة على الموبايل، أو احفظها في لوحة المستكشف الخاصة بك.'
            ),
        },
    ];

    return (
        <div className="container mx-auto px-4 py-12 min-h-screen" style={{ backgroundColor: 'var(--bg-primary)' }}>
            {/* Page Header */}
            <div className="text-center mb-12">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border mb-4"
                    style={{
                        backgroundColor: 'rgba(245, 158, 11, 0.12)',
                        borderColor: 'rgba(245, 158, 11, 0.35)',
                    }}
                >
                    <Crown className="w-4 h-4" style={{ color: '#F59E0B' }} />
                    <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
                        {t('Royal Egyptian Typography Studio', 'استوديو الخط العربي والخرطوش الملكي')}
                    </span>
                </div>

                <h1
                    className="text-4xl md:text-5xl font-bold mb-4 flex items-center justify-center gap-3.5 flex-wrap"
                    style={{ color: 'var(--text-primary)' }}
                >
                    <span
                        className="w-11 h-11 rounded-xl inline-flex items-center justify-center border shadow-sm"
                        style={{
                            backgroundColor: 'rgba(245, 158, 11, 0.14)',
                            borderColor: 'rgba(245, 158, 11, 0.38)',
                            color: '#F59E0B',
                        }}
                    >
                        <Camera className="w-6 h-6" />
                    </span>
                    <span>{t('Digital Souvenir Maker', 'استوديو التذكارات الرقمية')}</span>
                    <span
                        className="w-11 h-11 rounded-xl inline-flex items-center justify-center border shadow-sm"
                        style={{
                            backgroundColor: 'rgba(245, 158, 11, 0.14)',
                            borderColor: 'rgba(245, 158, 11, 0.38)',
                            color: '#F59E0B',
                        }}
                    >
                        <Sparkles className="w-6 h-6" />
                    </span>
                </h1>
                <p className="max-w-3xl mx-auto text-lg leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {t(
                        'Create personalized memories of your New Valley adventure. Design framed desert postcards with Amiri, Cairo, and Aref Ruqaa calligraphy or a Royal Hieroglyphic Cartouche.',
                        'اصنع ذكريات لا تُنسى لرحلتك في الوادي الجديد. صمّم بطاقات بريدية صحراوية بإطارات فرعونية وخطوط أميري وكايرو والرقعة وخرطوش هيروغليفي ملكي.'
                    )}
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                    {badges.map((badge) => (
                        <div
                            key={badge.label}
                            className="px-4 py-2 rounded-full border inline-flex items-center gap-2"
                            style={{
                                backgroundColor: 'var(--bg-secondary)',
                                borderColor: 'rgba(245, 158, 11, 0.32)',
                            }}
                        >
                            <badge.Icon className="w-4 h-4 flex-shrink-0" style={{ color: '#F59E0B' }} />
                            <p className="font-semibold text-xs sm:text-sm" style={{ color: 'var(--text-primary)' }}>
                                {badge.label}
                            </p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Canvas Editor */}
            <SouvenirMaker />

            {/* Tips Section */}
            <div className="mt-12 max-w-4xl mx-auto">
                <div
                    className="rounded-2xl p-8 shadow-lg border"
                    style={{
                        background: 'linear-gradient(135deg, var(--bg-secondary), var(--bg-card))',
                        borderColor: 'var(--border-color)',
                    }}
                >
                    <h2
                        className="text-2xl font-bold mb-6 flex items-center justify-center gap-2.5"
                        style={{ color: 'var(--text-primary)' }}
                    >
                        <Lightbulb className="w-6 h-6" style={{ color: '#F59E0B' }} />
                        <span>{t('Design Tips', 'نصائح للتصميم')}</span>
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6" style={{ color: 'var(--text-secondary)' }}>
                        {tips.map((tip) => (
                            <div key={tip.title} className="flex gap-3.5 items-start">
                                <span
                                    className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 border"
                                    style={{
                                        backgroundColor: 'rgba(245, 158, 11, 0.14)',
                                        borderColor: 'rgba(245, 158, 11, 0.32)',
                                        color: '#F59E0B',
                                    }}
                                >
                                    <tip.Icon className="w-5 h-5" />
                                </span>
                                <div>
                                    <h3 className="font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
                                        {tip.title}
                                    </h3>
                                    <p className="text-sm leading-relaxed">{tip.desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Call to Action */}
            <div className="mt-12 text-center">
                <div
                    className="inline-block p-[2px] rounded-2xl shadow-lg"
                    style={{
                        background: 'linear-gradient(135deg, #B45309 0%, #D97706 50%, #92400E 100%)',
                    }}
                >
                    <div
                        className="rounded-2xl px-8 py-7"
                        style={{
                            background:
                                'linear-gradient(160deg, rgba(17, 14, 12, 0.96) 0%, rgba(33, 26, 22, 0.96) 100%)',
                        }}
                    >
                        <p
                            className="font-bold text-lg mb-2 flex items-center justify-center gap-2 flex-wrap"
                            style={{ color: '#FDE68A' }}
                        >
                            <Landmark className="w-5 h-5 flex-shrink-0" style={{ color: '#F59E0B' }} />
                            <span>
                                {t(
                                    'Want to explore 3D artifacts in AR?',
                                    'هل تريد استكشاف الآثار ثلاثية الأبعاد بالواقع المعزز؟'
                                )}
                            </span>
                        </p>
                        <p className="mb-5 text-sm max-w-xl mx-auto" style={{ color: '#CBB394' }}>
                            {t(
                                'Visit our Virtual Museum to inspect ancient Egyptian artifacts from New Valley in interactive 3D.',
                                'زُر المتحف الافتراضي لمشاهدة آثار الوادي الجديد بتقنية ثلاثية الأبعاد وتجربتها في غرفتك بالواقع المعزز.'
                            )}
                        </p>
                        <Link
                            to="/museum"
                            className="inline-flex items-center gap-2 font-bold px-7 py-3 rounded-full transition-all duration-300 hover:-translate-y-0.5 hover:brightness-105 shadow-md"
                            style={{
                                background: 'linear-gradient(135deg, #D97706 0%, #F59E0B 100%)',
                                color: '#18130E',
                            }}
                        >
                            <Compass className="w-4 h-4" />
                            <span>{t('Visit Virtual Museum', 'زيارة المتحف الافتراضي')}</span>
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SouvenirPage;
