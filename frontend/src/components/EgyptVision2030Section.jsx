import React from 'react';
import { Link } from 'react-router-dom';
import { motion as Motion } from 'framer-motion';
import {
    Store,
    Leaf,
    Landmark,
    ShieldCheck,
    Globe2,
    Sparkles,
    Quote,
    ArrowUpRight,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const EgyptVision2030Section = () => {
    const { isRtl, t } = useLanguage();

    const visionPillars = [
        {
            key: 'sustainable',
            label: t('Sustainable Development', 'التنمية المستدامة'),
            Icon: Leaf,
        },
        {
            key: 'digital',
            label: t('Digital Transformation', 'التحول الرقمي'),
            Icon: Sparkles,
        },
        {
            key: 'desert',
            label: t('Western Desert Growth', 'تنمية الصحراء الغربية'),
            Icon: Globe2,
        },
    ];

    const sdgCards = [
        {
            key: 'sdg8',
            code: t('UN SDG 8', 'الهدف 8 للتنمية المستدامة'),
            title: t('Decent Work & Economic Growth', 'العمل اللائق ونمو الاقتصاد'),
            badge: t('0% Artisan Fee', '0% عمولة للحرفيين'),
            description: t(
                '0% commission marketplace empowering New Valley artisans, potters, and oasis date cooperatives directly.',
                'سوق إلكتروني بعمولة 0% يمكّن حرفيي الوادي الجديد وصناع الفخار ومزارعي التمور من البيع المباشر.'
            ),
            cta: t('Visit Marketplace', 'تصفح السوق'),
            to: '/marketplace',
            Icon: Store,
            accent: 'var(--royal-gold)',
            tint: 'rgba(245, 158, 11, 0.14)',
            borderTint: 'rgba(245, 158, 11, 0.34)',
        },
        {
            key: 'sdg13',
            code: t('UN SDG 13', 'الهدف 13 للتنمية المستدامة'),
            title: t('Climate Action', 'العمل المناخي'),
            badge: t('Up to 75% CO₂ Cut', 'خفض حتى 75% كربون'),
            description: t(
                'Oasis-clustered eco-routing cutting desert trip CO₂ emissions by up to 75% with printable Offline Eco-Pass QR.',
                'تخطيط مسارات بيئية مجمّعة حسب الواحات يخفض انبعاثات الرحلات الصحراوية حتى 75% مع بطاقة Eco-Pass دون إنترنت.'
            ),
            cta: t('Plan Eco-Trip', 'خطط لرحلتك'),
            to: '/planner',
            Icon: Leaf,
            accent: 'var(--eco)',
            tint: 'var(--eco-light)',
            borderTint: 'rgba(16, 185, 129, 0.38)',
        },
        {
            key: 'sdg9_11',
            code: t('UN SDG 9 & 11', 'الهدفان 9 و11 للتنمية المستدامة'),
            title: t('Digital Infrastructure & Heritage', 'البنية الرقمية وحفظ التراث'),
            badge: t('5 Oases · 3D/AR · SOS', '5 واحات · 3D/AR · SOS'),
            description: t(
                'Unified bilingual gateway across all 5 oases with 3D/AR antiquity preservation and offline GPS desert safety.',
                'بوابة رقمية ثنائية اللغة للمراكز الخمسة مع متحف 3D/AR لحفظ الآثار وخدمة إنقاذ صحراوي GPS دون إنترنت.'
            ),
            cta: t('Explore 3D Museum', 'استكشف المتحف 3D'),
            to: '/museum',
            Icon: Landmark,
            accent: 'var(--terracotta)',
            tint: 'rgba(217, 119, 6, 0.15)',
            borderTint: 'rgba(217, 119, 6, 0.36)',
        },
    ];

    return (
        <section
            id="egypt-vision-2030"
            aria-label={t('Egypt Vision 2030 and UN SDGs Alignment', 'التوافق مع رؤية مصر 2030 وأهداف التنمية المستدامة')}
            className="relative py-16 md:py-24 px-5 md:px-16 overflow-hidden theme-transition"
            style={{
                backgroundColor: 'var(--bg-primary)',
                borderTop: '1px solid var(--border-color)',
                borderBottom: '1px solid var(--border-color)',
            }}
        >
            {/* Subtle Royal Gold top accent line */}
            <div
                className="absolute top-0 inset-x-0 h-0.5 pointer-events-none"
                style={{
                    background: 'linear-gradient(90deg, transparent 0%, var(--royal-gold) 50%, transparent 100%)',
                    opacity: 0.75,
                }}
            />

            {/* Subtle warm ambient corner glow */}
            <div
                className="absolute inset-0 pointer-events-none"
                style={{
                    background:
                        'radial-gradient(ellipse 60% 45% at 15% 15%, rgba(245, 158, 11, 0.08) 0%, transparent 70%), radial-gradient(ellipse 50% 45% at 88% 85%, rgba(16, 185, 129, 0.06) 0%, transparent 70%)',
                }}
            />

            <div className="relative z-10 mx-auto" style={{ maxWidth: '1280px' }}>
                {/* Section Header */}
                <Motion.div
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-50px' }}
                    transition={{ duration: 0.45 }}
                    className="mb-10 md:mb-12 text-start max-w-4xl"
                >
                    <div
                        className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-4"
                        style={{
                            backgroundColor: 'rgba(245, 158, 11, 0.12)',
                            color: 'var(--accent)',
                            border: '1px solid rgba(245, 158, 11, 0.30)',
                        }}
                    >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>{t('National Alignment · Egypt Vision 2030', 'التوافق الوطني · رؤية مصر 2030')}</span>
                    </div>

                    <h2
                        className="text-display-lg-mobile md:text-headline-lg mb-3"
                        style={{ color: 'var(--text-primary)' }}
                    >
                        {t('Aligned with Egypt Vision 2030 & UN SDGs', 'متوافق مع رؤية مصر 2030 وأهداف التنمية المستدامة')}
                    </h2>

                    <p className="text-body-lg" style={{ color: 'var(--text-secondary)' }}>
                        {t(
                            'Supporting sustainable Western Desert development, digital heritage preservation, and direct community prosperity across Al Wadi Al Jadid.',
                            'دعم التنمية المستدامة بالصحراء الغربية، وحفظ التراث رقمياً، وتحقيق عائد اقتصادي مباشر لأهالي محافظة الوادي الجديد.'
                        )}
                    </p>
                </Motion.div>

                {/* Flagship Leadership & Egypt Vision 2030 Card */}
                <Motion.div
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-50px' }}
                    transition={{ duration: 0.5 }}
                    className="rounded-2xl overflow-hidden border shadow-lg mb-8 md:mb-10"
                    style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'rgba(245, 158, 11, 0.30)',
                    }}
                >
                    <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                        {/* Portrait Column */}
                        <div
                            className="lg:col-span-4 relative flex items-center justify-center p-6 sm:p-8"
                            style={{
                                background:
                                    'linear-gradient(155deg, rgba(245, 158, 11, 0.12) 0%, rgba(17, 14, 12, 0.12) 100%)',
                            }}
                        >
                            <div className="relative w-full max-w-[270px] sm:max-w-[290px]">
                                <div
                                    className="absolute -inset-2 rounded-2xl pointer-events-none"
                                    style={{
                                        border: '1.5px solid var(--royal-gold)',
                                        opacity: 0.35,
                                    }}
                                />
                                <div
                                    className="relative rounded-xl overflow-hidden shadow-2xl aspect-[4/5]"
                                    style={{
                                        border: '4px solid var(--bg-secondary)',
                                        backgroundColor: 'var(--bg-secondary)',
                                    }}
                                >
                                    <img
                                        src="/images/president_sisi.jpg"
                                        alt={t(
                                            'President Abdel Fattah El-Sisi — President of the Arab Republic of Egypt',
                                            'الرئيس عبد الفتاح السيسي — رئيس جمهورية مصر العربية'
                                        )}
                                        loading="lazy"
                                        className="w-full h-full object-cover object-top"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Vision 2030 Emblem + Quote + Attribution Column */}
                        <div className="lg:col-span-8 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6 text-start">
                            {/* Top Row: Official Egypt Vision 2030 Emblem inside High-Contrast Ivory Badge */}
                            <div className="flex flex-wrap items-center justify-between gap-4 pb-5" style={{ borderBottom: '1px solid var(--border)' }}>
                                <div className="flex items-center gap-4">
                                    <div
                                        className="px-3.5 py-2 rounded-xl shadow-sm shrink-0 flex items-center justify-center"
                                        style={{
                                            backgroundColor: 'rgba(255, 253, 248, 0.95)',
                                            border: '1px solid rgba(245, 158, 11, 0.35)',
                                        }}
                                    >
                                        <img
                                            src="/images/egypt_vision_2030.png"
                                            alt={t('Egypt Vision 2030 Official Emblem', 'شعار رؤية مصر 2030 الرسمي')}
                                            loading="lazy"
                                            className="h-14 sm:h-16 w-auto object-contain"
                                        />
                                    </div>
                                    <div>
                                        <p
                                            className="text-xs font-bold uppercase tracking-widest"
                                            style={{ color: 'var(--accent)' }}
                                        >
                                            {t('National Strategy', 'الاستراتيجية الوطنية')}
                                        </p>
                                        <h3
                                            className="text-lg sm:text-xl font-bold font-display mt-0.5"
                                            style={{ color: 'var(--text-primary)' }}
                                        >
                                            {t('Egypt Vision 2030 · New Republic', 'رؤية مصر 2030 · الجمهورية الجديدة')}
                                        </h3>
                                    </div>
                                </div>

                                <span
                                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold"
                                    style={{
                                        backgroundColor: 'var(--eco-light)',
                                        color: 'var(--eco)',
                                        border: '1px solid rgba(16, 185, 129, 0.35)',
                                    }}
                                >
                                    <Globe2 className="w-3.5 h-3.5" />
                                    <span>{t('UN SDGs 8 · 9 · 11 · 13', 'أهداف التنمية المستدامة 8 · 9 · 11 · 13')}</span>
                                </span>
                            </div>

                            {/* Presidential Vision Quote */}
                            <div className="relative">
                                <Quote
                                    className={`w-8 h-8 mb-3 opacity-35 ${isRtl ? 'scale-x-[-1]' : ''}`}
                                    style={{ color: 'var(--royal-gold)' }}
                                />
                                <blockquote
                                    className="text-base sm:text-lg md:text-xl leading-relaxed font-medium"
                                    style={{ color: 'var(--text-primary)' }}
                                >
                                    {t(
                                        '"Building the New Republic begins with unlocking the potential of every Egyptian governorate, turning the Western Desert’s heritage and natural wealth into engines of sustainable development, digital transformation, and dignified local opportunity."',
                                        '«بناء الجمهورية الجديدة يبدأ بتعظيم إمكانات كل محافظات مصر، وتحويل التراث العريق والثروات الطبيعية في الصحراء الغربية إلى ركائز للتنمية المستدامة والتحول الرقمي وتوفير فرص عمل كريمة لأبنائنا.»'
                                    )}
                                </blockquote>
                            </div>

                            {/* Attribution + Strategic Pillars */}
                            <div className="flex flex-col gap-4 pt-2">
                                <div
                                    className="ps-4 py-1"
                                    style={{
                                        borderInlineStart: '4px solid var(--royal-gold)',
                                    }}
                                >
                                    <div
                                        className="text-lg sm:text-xl font-bold font-display"
                                        style={{ color: 'var(--text-primary)' }}
                                    >
                                        {t('President Abdel Fattah El-Sisi', 'الرئيس عبد الفتاح السيسي')}
                                    </div>
                                    <div
                                        className="text-sm font-semibold mt-0.5"
                                        style={{ color: 'var(--accent)' }}
                                    >
                                        {t('President of the Arab Republic of Egypt', 'رئيس جمهورية مصر العربية')}
                                    </div>
                                </div>

                                <div className="flex flex-wrap gap-2">
                                    {visionPillars.map((pillar) => {
                                        const PillarIcon = pillar.Icon;
                                        return (
                                            <span
                                                key={pillar.key}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold"
                                                style={{
                                                    backgroundColor: 'var(--bg-secondary)',
                                                    color: 'var(--text-secondary)',
                                                    border: '1px solid var(--border-color)',
                                                }}
                                            >
                                                <PillarIcon className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                                                <span>{pillar.label}</span>
                                            </span>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </div>
                </Motion.div>

                {/* 3 Compact UN SDG Alignment Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-6">
                    {sdgCards.map((sdg, idx) => {
                        const SdgIcon = sdg.Icon;
                        return (
                            <Motion.div
                                key={sdg.key}
                                initial={{ opacity: 0, y: 16 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true, margin: '-40px' }}
                                transition={{ duration: 0.4, delay: idx * 0.08 }}
                                className="h-full"
                            >
                                <Link
                                    to={sdg.to}
                                    className="group h-full flex flex-col justify-between rounded-2xl p-6 border transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl text-start"
                                    style={{
                                        backgroundColor: 'var(--bg-card)',
                                        borderColor: sdg.borderTint,
                                    }}
                                >
                                    <div>
                                        <div className="flex items-center justify-between gap-3 mb-4">
                                            <div
                                                className="w-11 h-11 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110 shrink-0"
                                                style={{ backgroundColor: sdg.tint, color: sdg.accent }}
                                            >
                                                <SdgIcon className="w-5 h-5" />
                                            </div>
                                            <span
                                                className="px-3 py-1 rounded-full text-[11px] font-bold"
                                                style={{
                                                    backgroundColor: sdg.tint,
                                                    color: sdg.accent,
                                                    border: `1px solid ${sdg.borderTint}`,
                                                }}
                                            >
                                                {sdg.badge}
                                            </span>
                                        </div>

                                        <p
                                            className="text-[11px] font-extrabold uppercase tracking-widest mb-1"
                                            style={{ color: sdg.accent }}
                                        >
                                            {sdg.code}
                                        </p>

                                        <h3
                                            className="text-lg font-bold font-display mb-2.5 leading-snug"
                                            style={{ color: 'var(--text-primary)' }}
                                        >
                                            {sdg.title}
                                        </h3>

                                        <p
                                            className="text-sm leading-relaxed"
                                            style={{ color: 'var(--text-secondary)' }}
                                        >
                                            {sdg.description}
                                        </p>
                                    </div>

                                    <div
                                        className="mt-5 pt-4 flex items-center justify-between text-xs font-bold uppercase tracking-wider"
                                        style={{
                                            borderTop: '1px solid var(--border)',
                                            color: sdg.accent,
                                        }}
                                    >
                                        <span>{sdg.cta}</span>
                                        <ArrowUpRight
                                            className={`w-4 h-4 transition-transform duration-200 group-hover:-translate-y-0.5 ${
                                                isRtl ? '-scale-x-100 group-hover:-translate-x-0.5' : 'group-hover:translate-x-0.5'
                                            }`}
                                        />
                                    </div>
                                </Link>
                            </Motion.div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
};

export default EgyptVision2030Section;
