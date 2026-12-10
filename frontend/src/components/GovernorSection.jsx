import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { getGovernorProfile, resolveMediaUrl } from '../services/api';
import { useLanguage } from '../context/LanguageContext';

const FALLBACK_GOVERNOR_PHOTO = '/images/governor_portrait.jpg';

const FALLBACK_GOVERNOR_PROFILE = {
    id: 1,
    name: 'الدكتورة / حنان مجدي نور الدين',
    title: 'محافظ الوادي الجديد',
    photo: FALLBACK_GOVERNOR_PHOTO,
    welcome_heading: 'كلمة السيد المحافظ',
    welcome_message:
        'أعتز بثقة القيادة السياسية التي تمثل تكليفًا ومسؤولية كبيرة لتحمّل أعباء العمل التنفيذي والتنمية على مستوى المحافظة. هذه المرحلة تتطلب مواصلة العمل بجهدٍ وإخلاص لخدمة المواطنين وتحقيق تطلعاتهم. وباعتباري ابنة من أبناء الوادي الجديد، فإن هدفي الأول هو استكمال مسيرة التنمية وتوفير أفضل الخدمات لأهالينا، وتعظيم مواردنا الطبيعية والسياحية، معتمدين على الكفاءات والعمل بروح الفريق الواحد لرفعة محافظتنا العريقة.',
    career_highlights:
        'بيانات عامة:\n• محل الميلاد: محافظة الوادي الجديد - مركز الداخلة - قرية بدخلو.\n• تاريخ الميلاد: سبتمبر 1988.\n\nالمؤهلات العلمية:\n• بكالوريوس العلوم (تخصص كيمياء ونبات) من جامعة القاهرة.\n• ماجستير الهندسة الوراثية والتكنولوجيا الحيوية من جامعة القاهرة.\n• ماجستير إدارة الأعمال (MBA) من الأكاديمية العربية للعلوم والتكنولوجيا والنقل البحري.\n• باحثة دكتوراة في إدارة الأعمال.\n• باحثة دكتوراة في القيادة الاستراتيجية والدراسات الإدارية من جامعة ماريوود الأمريكية.\n\nالتأهيل القيادي والبرامج الدولية:\n• خريجة الدفعة الأولى من البرنامج الرئاسي لتأهيل الشباب للقيادة (PLP) التابع لرئاسة الجمهورية.\n• خريجة الدفعة الأولى لبرنامج قيادات حكومات المستقبل بكلية محمد بن راشد للإدارة الحكومية.\n\nالمسيرة المهنية والخبرات:\n• عملت كيميائية ومراقبة جودة في عدة مؤسسات صناعية وطبية كبرى.\n• عُينت نائباً لمحافظ الوادي الجديد في عام 2018 كأصغر سيدة تشغل هذا المنصب في ذلك الوقت.\n• جددت القيادة السياسية الثقة فيها نائباً للمحافظ في عام 2019.\n• أدت اليمين الدستورية أمام السيد رئيس الجمهورية في فبراير 2026 لتولي منصب محافظ الوادي الجديد.\n• تُعد أول سيدة في تاريخ مصر تتولى منصب "محافظ" لإحدى المحافظات الحدودية.',
};

const GovernorSection = () => {
    const [profile, setProfile] = useState(FALLBACK_GOVERNOR_PROFILE);
    const [photoSrc, setPhotoSrc] = useState(FALLBACK_GOVERNOR_PHOTO);
    const [showModal, setShowModal] = useState(false);
    const { t } = useLanguage();

    useEffect(() => {
        let active = true;
        const fetchProfile = async () => {
            try {
                const response = await getGovernorProfile();
                const data = response.data;
                if (active && Array.isArray(data) && data.length > 0 && data[0]?.name) {
                    const live = data[0];
                    setProfile({ ...FALLBACK_GOVERNOR_PROFILE, ...live });
                    setPhotoSrc(live.photo ? resolveMediaUrl(live.photo) : FALLBACK_GOVERNOR_PHOTO);
                }
            } catch (error) {
                console.error('Error fetching governor profile (using offline fallback):', error);
            }
        };

        fetchProfile();
        return () => {
            active = false;
        };
    }, []);

    const bioModal = showModal ? (
        <div
            className="fixed inset-0 z-[70] flex items-center justify-center p-4 backdrop-blur-sm"
            style={{ backgroundColor: 'var(--overlay)' }}
            onClick={() => setShowModal(false)}
            role="dialog"
            aria-modal="true"
            aria-label={t('governor.bioTitle')}
        >
            <div
                className="rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
                style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
                onClick={(e) => e.stopPropagation()}
                dir="rtl"
            >
                <div
                    className="p-6 flex justify-between items-center rounded-t-2xl"
                    style={{ borderBottom: '1px solid var(--border)', backgroundColor: 'var(--bg-secondary)' }}
                >
                    <h3 className="text-2xl font-bold font-arabic" style={{ color: 'var(--text-primary)' }}>
                        {t('governor.bioTitle')}
                    </h3>
                    <button
                        type="button"
                        onClick={() => setShowModal(false)}
                        aria-label={t('governor.close')}
                        className="transition-colors hover:opacity-70 cursor-pointer"
                        style={{ color: 'var(--text-muted)' }}
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
                <div className="p-6 sm:p-8 font-arabic">
                    <h4 className="text-xl font-bold mb-4" style={{ color: 'var(--accent)' }}>
                        {profile.name}
                    </h4>
                    <div className="whitespace-pre-line leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        {profile.career_highlights}
                    </div>
                </div>
                <div
                    className="p-6 rounded-b-2xl text-left"
                    style={{ backgroundColor: 'var(--bg-secondary)', borderTop: '1px solid var(--border)' }}
                >
                    <button
                        type="button"
                        onClick={() => setShowModal(false)}
                        className="px-6 py-2 rounded-lg font-bold transition-colors cursor-pointer"
                        style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)' }}
                    >
                        {t('governor.close')}
                    </button>
                </div>
            </div>
        </div>
    ) : null;

    return (
        <section id="governor-vision" className="py-16 sm:py-20 relative overflow-hidden">
            {/* Background with Geometric Pattern */}
            <div className="absolute inset-0 z-0" style={{ backgroundColor: 'var(--bg-primary)' }}>
                <div
                    className="absolute inset-0 opacity-5"
                    style={{
                        backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23b8860b' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
                    }}
                />
            </div>

            <div className="container mx-auto px-5 md:px-10 relative z-10" style={{ maxWidth: '1280px' }}>
                <div className="flex flex-col md:flex-row items-center justify-between gap-12 lg:gap-16">
                    {/* Left Side: Official Arabic Content (RTL) */}
                    <div className="w-full md:w-1/2 text-right order-2 md:order-1 font-arabic" dir="rtl">
                        <div className="relative inline-block mb-6 sm:mb-8">
                            <h2
                                className="text-3xl sm:text-4xl font-extrabold leading-tight font-arabic"
                                style={{ color: 'var(--text-primary)' }}
                            >
                                {profile.welcome_heading}
                            </h2>
                            <div className="h-1.5 w-32 mt-3 ml-auto rounded-full" style={{ backgroundColor: 'var(--accent)' }} />
                        </div>

                        <div className="prose prose-xl leading-loose font-arabic mb-8 sm:mb-10">
                            <p className="text-lg sm:text-xl md:text-2xl leading-9 sm:leading-10 font-medium" style={{ color: 'var(--text-secondary)' }}>
                                "{profile.welcome_message}"
                            </p>
                        </div>

                        <div
                            className="mb-8 sm:mb-10 px-5 sm:px-6 py-4 rounded-l-lg backdrop-blur-sm"
                            style={{ borderRight: '4px solid var(--accent)', backgroundColor: 'var(--bg-secondary)' }}
                        >
                            <h3 className="text-2xl sm:text-3xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
                                {profile.name}
                            </h3>
                            <p className="font-bold text-lg sm:text-xl" style={{ color: 'var(--accent)' }}>
                                {profile.title}
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={() => setShowModal(true)}
                            className="group inline-flex items-center gap-3 px-7 sm:px-8 py-3.5 sm:py-4 text-white rounded-xl transition-all shadow-lg hover:shadow-2xl transform hover:-translate-y-1 duration-300 font-bold text-base sm:text-lg cursor-pointer"
                            style={{ backgroundColor: '#1a365d' }}
                        >
                            <span>{t('governor.readBio')}</span>
                            <svg className="w-6 h-6 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                        </button>
                    </div>

                    {/* Right Side: Portrait with overflow-safe decorative frame */}
                    <div className="w-full md:w-1/2 flex justify-center md:justify-end order-1 md:order-2 px-4 sm:px-6 pb-4">
                        <div className="relative group w-full max-w-sm sm:max-w-md">
                            {/* Decorative Frames kept safely inside container padding on narrow viewports */}
                            <div
                                className="absolute -inset-2 sm:-inset-3.5 rounded-2xl transform rotate-2 sm:rotate-3 group-hover:rotate-1 transition-transform duration-500 pointer-events-none"
                                style={{ border: '2px solid var(--accent)', opacity: 0.3 }}
                            />
                            <div
                                className="absolute -inset-2 sm:-inset-3.5 rounded-2xl transform -rotate-1 sm:-rotate-2 group-hover:rotate-0 transition-transform duration-500 pointer-events-none"
                                style={{ border: '2px solid var(--text-muted)', opacity: 0.2 }}
                            />

                            {photoSrc ? (
                                <img
                                    src={photoSrc}
                                    alt={profile.name}
                                    loading="lazy"
                                    onError={(e) => {
                                        if (e.currentTarget.src.endsWith(FALLBACK_GOVERNOR_PHOTO)) return;
                                        e.currentTarget.onerror = null;
                                        setPhotoSrc(FALLBACK_GOVERNOR_PHOTO);
                                    }}
                                    className="relative rounded-xl shadow-2xl w-full object-cover"
                                    style={{ maxHeight: '550px', border: '6px solid var(--bg-secondary)' }}
                                />
                            ) : (
                                <div
                                    className="relative w-full max-w-80 mx-auto h-96 rounded-xl flex items-center justify-center shadow-xl"
                                    style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-muted)', border: '6px solid var(--bg-secondary)' }}
                                >
                                    {t('governor.noImage')}
                                </div>
                            )}

                            {/* Emblem kept inside viewport bounds on mobile */}
                            <div
                                className="absolute bottom-2 left-2 sm:-bottom-5 sm:-left-5 p-3 sm:p-4 rounded-full shadow-lg"
                                style={{
                                    backgroundColor: 'var(--accent)',
                                    color: 'var(--on-accent)',
                                    border: '4px solid var(--bg-primary)',
                                }}
                            >
                                <svg className="w-6 h-6 sm:w-8 sm:h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {bioModal && (typeof document !== 'undefined' ? createPortal(bioModal, document.body) : bioModal)}
        </section>
    );
};

export default GovernorSection;
