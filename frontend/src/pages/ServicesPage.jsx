import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    Utensils,
    Hospital,
    Siren,
    Building2,
    MapPin,
    Fuel,
    Droplets,
    WifiOff,
    ShieldCheck,
    Phone,
    ThermometerSnowflake,
    Wrench,
    Globe2,
    Map as MapIcon,
    Globe,
    Clock,
    Search,
    Check,
} from 'lucide-react';
import { getServiceHierarchy, getServices } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { CORE_FIVE_OASES, getOasisByKey } from '../data/oases';
import { detectOasisCenter } from '../utils/geo';
import { localizeRecord, localizeCategoryName } from '../i18n/catalogAr';
import { OasisIcon } from '../components/BrandIcons';

const PARENT_ICONS = {
    'dining-restaurants': Utensils,
    medical: Hospital,
    emergency: Siren,
    'general-services': Building2,
};

const PARENT_NAMES_AR = {
    'dining-restaurants': 'المطاعم والمأكولات',
    medical: 'الخدمات الطبية',
    emergency: 'الطوارئ والإغاثة',
    'general-services': 'خدمات عامة ونقل',
};

const ServicesPage = () => {
    const { lang, t } = useLanguage();
    const [hierarchy, setHierarchy] = useState([]);
    const [allServices, setAllServices] = useState([]);
    const [selectedParent, setSelectedParent] = useState(null);
    const [oasisFilter, setOasisFilter] = useState('all');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [reloadTick, setReloadTick] = useState(0);
    const [safetyOpen, setSafetyOpen] = useState(false);
    const [checkedTips, setCheckedTips] = useState({});

    const handleRetry = useCallback(() => {
        setLoading(true);
        setError(false);
        setReloadTick((n) => n + 1);
    }, []);

    useEffect(() => {
        let active = true;
        Promise.all([getServiceHierarchy(), getServices()])
            .then(([hierRes, svcRes]) => {
                if (!active) return;
                setHierarchy(Array.isArray(hierRes.data) ? hierRes.data : []);
                setAllServices(Array.isArray(svcRes.data) ? svcRes.data : []);
                setError(false);
            })
            .catch((err) => {
                if (!active) return;
                console.error('Error fetching services:', err);
                setError(true);
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [reloadTick]);

    // Build lookup map from subcategory id/slug -> parent slug so filtering is 100% client-side & offline-safe
    const categoryToParentSlug = useMemo(() => {
        const byId = new Map();
        const bySlug = new Map();
        hierarchy.forEach((parent) => {
            byId.set(parent.id, parent.slug);
            bySlug.set(parent.slug, parent.slug);
            if (Array.isArray(parent.subcategories)) {
                parent.subcategories.forEach((sub) => {
                    byId.set(sub.id, parent.slug);
                    if (sub.slug) bySlug.set(sub.slug, parent.slug);
                });
            }
        });
        return { byId, bySlug };
    }, [hierarchy]);

    const resolveParentSlug = useCallback(
        (service) => {
            if (service?.parent_category_slug) return service.parent_category_slug;
            if (service?.parent_category?.slug) return service.parent_category.slug;
            if (service?.category_slug && categoryToParentSlug.bySlug.has(service.category_slug)) {
                return categoryToParentSlug.bySlug.get(service.category_slug);
            }
            if (service?.category !== undefined && categoryToParentSlug.byId.has(service.category)) {
                return categoryToParentSlug.byId.get(service.category);
            }
            return null;
        },
        [categoryToParentSlug]
    );

    const getServiceOasis = useCallback(
        (service) => service?.oasis_center || detectOasisCenter(service),
        []
    );

    const parentCounts = useMemo(() => {
        const counts = {};
        allServices.forEach((svc) => {
            const pSlug = resolveParentSlug(svc);
            if (pSlug) counts[pSlug] = (counts[pSlug] || 0) + 1;
        });
        return counts;
    }, [allServices, resolveParentSlug]);

    const oasisCounts = useMemo(() => {
        const counts = { all: allServices.length };
        CORE_FIVE_OASES.forEach((o) => {
            counts[o.key] = 0;
        });
        allServices.forEach((svc) => {
            const key = getServiceOasis(svc);
            if (counts[key] !== undefined) counts[key] += 1;
        });
        return counts;
    }, [allServices, getServiceOasis]);

    // 100% client-side filtering — zero network requests on tab clicks!
    const filteredServices = useMemo(() => {
        return allServices
            .filter((svc) => {
                if (selectedParent && resolveParentSlug(svc) !== selectedParent) return false;
                if (oasisFilter !== 'all' && getServiceOasis(svc) !== oasisFilter) return false;
                return true;
            })
            .map((svc) => localizeRecord(svc, lang, 'service'));
    }, [allServices, selectedParent, oasisFilter, resolveParentSlug, getServiceOasis, lang]);

    const safetyChecklist = [
        {
            id: 'fuel',
            Icon: Fuel,
            title: t('Full Tank Before Desert Highways', 'تفويل الوقود قبل المحاور الصحراوية'),
            detail: t(
                'Refuel completely before driving the 190–300 km stretches (Kharga–Asyut 230 km, Kharga–Dakhla 190 km, Dakhla–Farafra 300 km). EV fast-chargers are scarce.',
                'املأ خزان الوقود بالكامل قبل التحرك على المحاور الطويلة (190–300 كم: الخارجة–أسيوط 230 كم، الخارجة–الداخلة 190 كم، الداخلة–الفرافرة 300 كم). شواحن السيارات الكهربائية نادرة.'
            ),
        },
        {
            id: 'water',
            Icon: Droplets,
            title: t('4L+ Water Per Person & Recovery Gear', '4+ لتر مياه لكل شخص ومعدات إنقاذ'),
            detail: t(
                'Carry at least 4 liters of drinking water per traveler, sun protection, a spare tire, tow strap, and basic first-aid kit.',
                'احمل ما لا يقل عن 4 لتر ماء شرب لكل فرد، وواقي شمس، وإطاراً احتياطياً، وحبل سحب، وحقيبة إسعافات أولية.'
            ),
        },
        {
            id: 'offline',
            Icon: WifiOff,
            title: t('Cache Offline PWA Before Departure', 'تفعيل الكاش الأوفلاين قبل الانطلاق'),
            detail: t(
                'Open the Map, Trip Planner, and Services pages once on Wi-Fi before leaving the oasis so maps, numbers, and itineraries work with zero signal.',
                'افتح صفحات الخريطة ومخطط الرحلات والخدمات مرة واحدة على الواي فاي قبل مغادرة الواحة لتعمل كل الخرائط والأرقام بدون إنترنت.'
            ),
        },
        {
            id: 'permits',
            Icon: ShieldCheck,
            title: t('Licensed Guide & Border Guard Permits', 'مرشد مرخّص وتصاريح حرس الحدود'),
            detail: t(
                'Independent off-road entry is prohibited. Book a licensed Bedouin guide & safari operator with passport copies and vehicle plates for White Desert (fast-tracked) and advance clearance for Gilf Kebir.',
                'الدخول الفردي العشوائي للصحراء ممنوع. يجب الحجز عبر شركة سفاري ومرشد بدوي مرخّص بصورة جواز السفر ولوحات السيارة للصحراء البيضاء، وتصريح مسبق للجلف الكبير.'
            ),
        },
        {
            id: 'rescue',
            Icon: Phone,
            title: t('Highway Rescue 01221110000 & Hotlines', 'إغاثة الطرق 01221110000 وأرقام الطوارئ'),
            detail: t(
                'Save Highway Rescue (01221110000), Ambulance (123), Police (122), Tourism Police (126), Traffic (128), and Civil Protection/Fire (180).',
                'احفظ أرقام إغاثة الطرق السريعة (01221110000)، الإسعاف (123)، الشرطة (122)، شرطة السياحة (126)، المرور (128)، والحماية المدنية (180).'
            ),
            phone: '01221110000',
        },
        {
            id: 'layers',
            Icon: ThermometerSnowflake,
            title: t('Warm Layers for Desert Winter Nights', 'ملابس ثقيلة لبرودة ليل الصحراء شتاءً'),
            detail: t(
                'Desert temperatures plunge rapidly after sunset (especially November–March). Pack thermal layers and windproof outerwear for White Desert camps.',
                'تنخفض درجات حرارة الصحراء بشدة بعد الغروب خاصة من نوفمبر إلى مارس. احرص على حمل ملابس دافئة ومعطف مقاوم للرياح لمخيمات الصحراء البيضاء.'
            ),
        },
    ];

    const toggleTip = (tipId) => {
        setCheckedTips((prev) => ({ ...prev, [tipId]: !prev[tipId] }));
    };

    const checkedCount = Object.values(checkedTips).filter(Boolean).length;

    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-[70vh]" style={{ backgroundColor: 'var(--bg-primary)' }}>
                <div className="text-center">
                    <div
                        className="animate-spin rounded-full h-14 w-14 border-4 border-t-transparent mx-auto mb-4"
                        style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }}
                    />
                    <p style={{ color: 'var(--text-secondary)' }}>
                        {t('Loading Essential Services...', 'جارٍ تحميل الخدمات الأساسية...')}
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen" style={{ backgroundColor: 'var(--bg-primary)' }}>
            {/* Hero Section */}
            <div className="text-white py-16 px-4" style={{ background: 'linear-gradient(135deg, #5C3A21, #8C6239)' }}>
                <div className="container mx-auto text-center max-w-4xl">
                    <h1 className="text-4xl md:text-5xl font-bold mb-4 inline-flex items-center justify-center gap-3">
                        <Wrench className="w-9 h-9 text-amber-300" />
                        <span>{t('Essential Services', 'الخدمات الأساسية والطوارئ')}</span>
                    </h1>
                    <p className="text-lg md:text-xl max-w-2xl mx-auto text-white/90">
                        {t(
                            'Emergency numbers, hospitals, desert rescue corridors, fuel hubs, pharmacies, and visitor facilities across all 5 New Valley centers.',
                            'أرقام الطوارئ والمستشفيات ونقاط إسعاف المحاور الصحراوية ومحطات الوقود والصيدليات وخدمات الزوار عبر المراكز الخمسة.'
                        )}
                    </p>
                </div>
            </div>

            <div className="container mx-auto px-4 py-10 max-w-6xl">
                {/* Collapsible Desert Safari, Highway & Border Guard Permit Safety Checklist */}
                <div
                    className="mb-10 rounded-2xl border shadow-md overflow-hidden"
                    style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--accent)',
                    }}
                >
                    <button
                        type="button"
                        onClick={() => setSafetyOpen((prev) => !prev)}
                        aria-expanded={safetyOpen}
                        className="w-full p-5 sm:p-6 flex items-center justify-between gap-4 text-start cursor-pointer transition-colors"
                        style={{ backgroundColor: 'var(--bg-secondary)' }}
                    >
                        <div className="flex items-start sm:items-center gap-3.5">
                            <div
                                className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border"
                                style={{
                                    backgroundColor: 'rgba(245, 158, 11, 0.14)',
                                    borderColor: 'rgba(245, 158, 11, 0.35)',
                                    color: 'var(--accent)',
                                }}
                            >
                                <ShieldCheck className="w-6 h-6" />
                            </div>
                            <div>
                                <div className="flex flex-wrap items-center gap-2 mb-1">
                                    <span
                                        className="text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full"
                                        style={{ backgroundColor: 'var(--terracotta-warm)', color: 'var(--on-terracotta)' }}
                                    >
                                        {t('Traveler Safety Protocol', 'دليل الأمان الصحراوي')}
                                    </span>
                                    {checkedCount > 0 && (
                                        <span
                                            className="text-[11px] font-bold px-2.5 py-0.5 rounded-full"
                                            style={{ backgroundColor: 'rgba(245, 158, 11, 0.16)', color: 'var(--accent)' }}
                                        >
                                            {checkedCount}/{safetyChecklist.length} {t('Ready', 'جاهز')}
                                        </span>
                                    )}
                                </div>
                                <h2 className="text-lg sm:text-xl font-extrabold" style={{ color: 'var(--text-primary)' }}>
                                    {t(
                                        'Desert Safari, Highway & Border Guard Permit Safety Checklist',
                                        'قائمة فحص أمان السفاري والطرق الصحراوية وتصاريح حرس الحدود'
                                    )}
                                </h2>
                                <p className="text-xs sm:text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                                    {t(
                                        'Tap to review mandatory permits, fuel stops, water minimums, and Highway Rescue (01221110000).',
                                        'اضغط لمراجعة التصاريح الإلزامية وتفويل المحاور والمياه ورقم إغاثة الطرق السريعة (01221110000).'
                                    )}
                                </p>
                            </div>
                        </div>
                        <span
                            className={`material-symbols-outlined text-2xl transition-transform duration-300 shrink-0 ${
                                safetyOpen ? 'rotate-180' : ''
                            }`}
                            style={{ color: 'var(--accent)' }}
                        >
                            expand_more
                        </span>
                    </button>

                    {safetyOpen && (
                        <div className="p-5 sm:p-6 border-t space-y-4" style={{ borderColor: 'var(--border-color)' }}>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                                {safetyChecklist.map((item) => {
                                    const isChecked = Boolean(checkedTips[item.id]);
                                    const TipIcon = item.Icon;
                                    return (
                                        <div
                                            key={item.id}
                                            onClick={() => toggleTip(item.id)}
                                            role="checkbox"
                                            aria-checked={isChecked}
                                            tabIndex={0}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' || e.key === ' ') {
                                                    e.preventDefault();
                                                    toggleTip(item.id);
                                                }
                                            }}
                                            className="p-4 rounded-xl border flex items-start gap-3 cursor-pointer transition-all"
                                            style={{
                                                backgroundColor: isChecked
                                                    ? 'rgba(245, 158, 11, 0.12)'
                                                    : 'var(--bg-secondary)',
                                                borderColor: isChecked ? 'var(--accent)' : 'var(--border-color)',
                                            }}
                                        >
                                            <span
                                                className="w-6 h-6 rounded-md border-2 flex items-center justify-center shrink-0 mt-0.5"
                                                style={
                                                    isChecked
                                                        ? {
                                                              backgroundColor: 'var(--accent)',
                                                              borderColor: 'var(--accent)',
                                                              color: 'var(--on-accent)',
                                                          }
                                                        : {
                                                              borderColor: 'var(--border-strong)',
                                                              color: 'transparent',
                                                          }
                                                }
                                            >
                                                <Check className="w-3.5 h-3.5" />
                                            </span>
                                            <div className="flex-1 min-w-0">
                                                <h3
                                                    className="font-bold text-sm mb-1 flex items-center gap-1.5"
                                                    style={{ color: 'var(--text-primary)' }}
                                                >
                                                    <TipIcon className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                                                    <span>{item.title}</span>
                                                </h3>
                                                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                                                    {item.detail}
                                                </p>
                                                {item.phone && (
                                                    <a
                                                        href={`tel:${item.phone}`}
                                                        onClick={(e) => e.stopPropagation()}
                                                        className="inline-flex items-center gap-1.5 mt-2 text-xs font-extrabold px-3 py-1 rounded-full"
                                                        style={{
                                                            backgroundColor: '#DC2626',
                                                            color: '#FFFFFF',
                                                        }}
                                                    >
                                                        <Phone className="w-3.5 h-3.5" />
                                                        <span>
                                                            {t('Call Highway Rescue:', 'اتصل بإغاثة الطرق:')} {item.phone}
                                                        </span>
                                                    </a>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>

                {error ? (
                    <div
                        className="rounded-2xl p-10 text-center border"
                        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                    >
                        <span className="material-symbols-outlined text-5xl mb-3 block" style={{ color: 'var(--terracotta)' }}>
                            wifi_off
                        </span>
                        <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
                            {t('Unable to load services directory', 'تعذر تحميل دليل الخدمات')}
                        </h2>
                        <button
                            type="button"
                            onClick={handleRetry}
                            className="mt-3 px-6 py-2.5 rounded-full font-bold text-sm cursor-pointer"
                            style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                        >
                            {t('Retry', 'إعادة المحاولة')}
                        </button>
                    </div>
                ) : (
                    <>
                        {/* Category Filter Tabs — 100% Client-Side */}
                        <div className="mb-8">
                            <h2 className="text-2xl font-bold mb-6 text-center" style={{ color: 'var(--text-primary)' }}>
                                {t('Browse by Category', 'تصفح حسب الفئة')}
                            </h2>
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                                <button
                                    type="button"
                                    onClick={() => setSelectedParent(null)}
                                    className="p-5 rounded-2xl shadow-md transition-all duration-200 cursor-pointer border text-center"
                                    style={
                                        selectedParent === null
                                            ? {
                                                  backgroundColor: 'var(--accent)',
                                                  color: 'var(--on-accent)',
                                                  borderColor: 'var(--accent)',
                                                  transform: 'translateY(-2px)',
                                              }
                                            : {
                                                  backgroundColor: 'var(--bg-card)',
                                                  color: 'var(--text-primary)',
                                                  borderColor: 'var(--border-color)',
                                              }
                                    }
                                >
                                    <Globe2 className="w-7 h-7 mx-auto mb-2" style={{ color: selectedParent === null ? 'var(--on-accent)' : 'var(--accent)' }} />
                                    <div className="font-bold text-sm">{t('All Services', 'كل الخدمات')}</div>
                                    <div className="text-xs opacity-80 mt-0.5">
                                        {allServices.length} {t('total', 'إجمالي')}
                                    </div>
                                </button>

                                {hierarchy.map((parent) => {
                                    const isActive = selectedParent === parent.slug;
                                    const count = parentCounts[parent.slug] ?? parent.total_services ?? 0;
                                    const ParentIcon = PARENT_ICONS[parent.slug] || MapPin;
                                    const label =
                                        lang === 'ar'
                                            ? PARENT_NAMES_AR[parent.slug] || localizeCategoryName(parent.slug || parent.name, lang)
                                            : parent.name;
                                    return (
                                        <button
                                            key={parent.id}
                                            type="button"
                                            onClick={() => setSelectedParent(parent.slug)}
                                            className="p-5 rounded-2xl shadow-md transition-all duration-200 cursor-pointer border text-center"
                                            style={
                                                isActive
                                                    ? {
                                                          backgroundColor: 'var(--accent)',
                                                          color: 'var(--on-accent)',
                                                          borderColor: 'var(--accent)',
                                                          transform: 'translateY(-2px)',
                                                      }
                                                    : {
                                                          backgroundColor: 'var(--bg-card)',
                                                          color: 'var(--text-primary)',
                                                          borderColor: 'var(--border-color)',
                                                      }
                                            }
                                        >
                                            <ParentIcon
                                                className="w-7 h-7 mx-auto mb-2"
                                                style={{ color: isActive ? 'var(--on-accent)' : 'var(--accent)' }}
                                            />
                                            <div className="font-bold text-sm">{label}</div>
                                            <div className="text-xs opacity-80 mt-0.5">
                                                {count} {t('services', 'خدمة')}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Oasis Filter Pills */}
                        <div className="mb-8">
                            <p
                                className="text-xs font-bold uppercase tracking-widest text-center mb-3"
                                style={{ color: 'var(--text-muted)' }}
                            >
                                {t('Filter by Oasis / Center', 'تصفية حسب المركز / الواحة')}
                            </p>
                            <div className="flex flex-wrap gap-2 justify-center">
                                <button
                                    type="button"
                                    onClick={() => setOasisFilter('all')}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer border"
                                    style={
                                        oasisFilter === 'all'
                                            ? {
                                                  backgroundColor: 'var(--accent)',
                                                  color: 'var(--on-accent)',
                                                  borderColor: 'var(--accent)',
                                              }
                                            : {
                                                  backgroundColor: 'var(--bg-card)',
                                                  color: 'var(--text-primary)',
                                                  borderColor: 'var(--border-color)',
                                              }
                                    }
                                >
                                    <MapIcon className="w-4 h-4" />
                                    <span>{t('All Oases', 'كل الواحات')}</span>
                                    <span className="opacity-75">({oasisCounts.all})</span>
                                </button>
                                {CORE_FIVE_OASES.map((oasis) => {
                                    const active = oasisFilter === oasis.key;
                                    return (
                                        <button
                                            key={oasis.key}
                                            type="button"
                                            onClick={() => setOasisFilter(oasis.key)}
                                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer border"
                                            style={
                                                active
                                                    ? {
                                                          backgroundColor: 'var(--accent)',
                                                          color: 'var(--on-accent)',
                                                          borderColor: 'var(--accent)',
                                                      }
                                                    : {
                                                          backgroundColor: 'var(--bg-card)',
                                                          color: 'var(--text-primary)',
                                                          borderColor: 'var(--border-color)',
                                                      }
                                            }
                                        >
                                            <OasisIcon oasisKey={oasis.key} className="w-4 h-4" />
                                            <span>{lang === 'ar' ? oasis.nameAr : oasis.nameEn}</span>
                                            <span className="opacity-75">({oasisCounts[oasis.key] || 0})</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Services Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {filteredServices.map((service) => {
                                const oasis = getOasisByKey(getServiceOasis(service));
                                return (
                                    <div
                                        key={service.id}
                                        className="rounded-2xl shadow-md overflow-hidden hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 border flex flex-col"
                                        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                                    >
                                        <div className="p-6 flex flex-col flex-1">
                                            {/* Category & Priority Badges */}
                                            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                                                <span
                                                    className="text-xs px-3 py-1 rounded-full font-bold uppercase tracking-wide"
                                                    style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--accent)' }}
                                                >
                                                    {service.category_name || localizeCategoryName(service.category_slug, lang)}
                                                </span>
                                                <div className="flex items-center gap-1.5">
                                                    {service.is_emergency && (
                                                        <span
                                                            className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full font-bold"
                                                            style={{
                                                                backgroundColor: '#DC2626',
                                                                color: '#FFFFFF',
                                                            }}
                                                        >
                                                            <Siren className="w-3 h-3" />
                                                            {t('EMERGENCY', 'طوارئ')}
                                                        </span>
                                                    )}
                                                    {service.is_24_hours && (
                                                        <span
                                                            className="text-[11px] px-2.5 py-1 rounded-full font-bold"
                                                            style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                                                        >
                                                            24/7
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            <h3 className="text-xl font-bold mb-1.5" style={{ color: 'var(--text-primary)' }}>
                                                {service.name}
                                            </h3>

                                            {oasis && (
                                                <p className="text-xs font-semibold mb-2 inline-flex items-center gap-1.5" style={{ color: 'var(--accent)' }}>
                                                    <OasisIcon oasisKey={oasis.key} className="w-3.5 h-3.5" />
                                                    <span>{lang === 'ar' ? oasis.nameAr : oasis.nameEn}</span>
                                                </p>
                                            )}

                                            <p className="text-sm mb-4 line-clamp-3 flex-1" style={{ color: 'var(--text-secondary)' }}>
                                                {service.description}
                                            </p>

                                            {/* Contact Info */}
                                            <div className="space-y-2 text-sm">
                                                {service.phone_number && (
                                                    <div className="flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                                                        <Phone className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                                                        <a
                                                            href={`tel:${service.phone_number}`}
                                                            className="font-semibold hover:underline"
                                                            style={{ color: 'var(--accent)' }}
                                                            dir="ltr"
                                                        >
                                                            {service.phone_number}
                                                        </a>
                                                    </div>
                                                )}
                                                {service.address && (
                                                    <div className="flex items-start gap-2" style={{ color: 'var(--text-secondary)' }}>
                                                        <MapPin className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--accent)' }} />
                                                        <span className="flex-1">{service.address}</span>
                                                    </div>
                                                )}
                                                {service.website && (
                                                    <div className="flex items-center gap-2">
                                                        <Globe className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                                                        <a
                                                            href={service.website}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="hover:underline truncate font-semibold"
                                                            style={{ color: 'var(--accent)' }}
                                                        >
                                                            {t('Visit Website', 'زيارة الموقع')}
                                                        </a>
                                                    </div>
                                                )}
                                            </div>

                                            {service.opening_time && service.closing_time && (
                                                <div className="mt-4 pt-3 border-t" style={{ borderColor: 'var(--border-color)' }}>
                                                    <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                                                        <Clock className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                                                        <span>
                                                            {String(service.opening_time).slice(0, 5)} –{' '}
                                                            {String(service.closing_time).slice(0, 5)}
                                                        </span>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {filteredServices.length === 0 && (
                            <div
                                className="text-center py-14 px-6 rounded-2xl border"
                                style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                            >
                                <Search className="w-14 h-14 mx-auto mb-4" style={{ color: 'var(--accent)' }} />
                                <h3 className="text-2xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
                                    {t('No Services Found', 'لم يتم العثور على خدمات مطابقة')}
                                </h3>
                                <p className="mb-5 text-sm" style={{ color: 'var(--text-secondary)' }}>
                                    {t(
                                        'Try selecting a different category or oasis center.',
                                        'جرّب اختيار فئة أو مركز واحاتي آخر.'
                                    )}
                                </p>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelectedParent(null);
                                        setOasisFilter('all');
                                    }}
                                    className="px-6 py-2.5 rounded-full font-bold text-sm cursor-pointer"
                                    style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                                >
                                    {t('Show All Services', 'عرض جميع الخدمات')}
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default ServicesPage;
