import React, { useState, useMemo, useEffect } from 'react';
import {
    Globe2,
    Footprints,
    Bus,
    Car,
    Leaf,
    Award,
    AlertTriangle,
    Map as MapIcon,
    MapPin,
    Route,
    Zap,
    BarChart3,
    Palmtree,
    Target,
    CheckCircle2,
    Sprout,
} from 'lucide-react';
import { roadDistanceKm, co2ToDatePalms } from '../utils/geo';
import { useLanguage } from '../context/LanguageContext';
import { localizeRecord } from '../i18n/catalogAr';

// Fallback triangular distance matrix when GPS coordinates are unavailable
const MATRIX = {
    'Kharga': {
        'Hibis Temple': 5,
        'Bagawat Necropolis': 6,
        'Qasr el-Ghweita': 22,
        'Qasr el-Zaiyan': 38,
        'Qasr el-Dush': 98,
        'Baris': 90,
        'Dakhla': 190,
        'Ain Asil': 220,
        'Qasr Dakhla': 225,
        'El-Muzzawaka': 222,
        'Farafra': 490,
        'White Desert': 470,
        'Crystal Mountain': 570,
        'El-Bawiti': 650,
        'Wadi Rayan': 700,
        'Date Palm Farms': 200,
    },
    'Hibis Temple': {
        'Bagawat Necropolis': 2,
        'Qasr el-Ghweita': 20,
        'Qasr el-Zaiyan': 35,
        'Qasr el-Dush': 95,
        'Baris': 88,
        'Dakhla': 193,
        'Ain Asil': 223,
        'Qasr Dakhla': 228,
        'El-Muzzawaka': 225,
        'Farafra': 493,
        'White Desert': 473,
        'Crystal Mountain': 573,
        'El-Bawiti': 653,
        'Wadi Rayan': 703,
        'Date Palm Farms': 203,
    },
    'Bagawat Necropolis': {
        'Qasr el-Ghweita': 19,
        'Qasr el-Zaiyan': 34,
        'Qasr el-Dush': 93,
        'Baris': 86,
        'Dakhla': 194,
        'Ain Asil': 224,
        'Qasr Dakhla': 229,
        'El-Muzzawaka': 226,
        'Farafra': 494,
        'White Desert': 474,
        'Crystal Mountain': 574,
        'El-Bawiti': 654,
        'Date Palm Farms': 204,
    },
    'Qasr el-Ghweita': {
        'Qasr el-Zaiyan': 18,
        'Qasr el-Dush': 78,
        'Baris': 70,
        'Dakhla': 210,
        'Ain Asil': 240,
        'Qasr Dakhla': 245,
        'El-Muzzawaka': 242,
        'Farafra': 510,
        'White Desert': 490,
        'Crystal Mountain': 590,
        'El-Bawiti': 670,
        'Date Palm Farms': 220,
    },
    'Qasr el-Zaiyan': {
        'Qasr el-Dush': 62,
        'Baris': 55,
        'Dakhla': 220,
        'Ain Asil': 250,
        'Qasr Dakhla': 255,
        'El-Muzzawaka': 252,
        'Farafra': 520,
        'White Desert': 500,
        'Crystal Mountain': 600,
        'El-Bawiti': 680,
        'Date Palm Farms': 230,
    },
    'Qasr el-Dush': {
        'Baris': 15,
        'Dakhla': 270,
        'Ain Asil': 300,
        'Qasr Dakhla': 305,
        'El-Muzzawaka': 302,
        'Farafra': 570,
        'White Desert': 550,
        'Crystal Mountain': 650,
        'El-Bawiti': 730,
        'Date Palm Farms': 280,
    },
    'Baris': {
        'Dakhla': 260,
        'Ain Asil': 290,
        'Qasr Dakhla': 295,
        'El-Muzzawaka': 292,
        'Farafra': 560,
        'White Desert': 540,
        'Crystal Mountain': 640,
        'El-Bawiti': 720,
        'Date Palm Farms': 270,
    },
    'Dakhla': {
        'Ain Asil': 30,
        'Qasr Dakhla': 35,
        'El-Muzzawaka': 32,
        'Date Palm Farms': 15,
        'Farafra': 300,
        'White Desert': 285,
        'Crystal Mountain': 375,
        'El-Bawiti': 470,
        'Wadi Rayan': 520,
    },
    'Ain Asil': {
        'Qasr Dakhla': 42,
        'El-Muzzawaka': 45,
        'Date Palm Farms': 35,
        'Farafra': 325,
        'White Desert': 310,
        'Crystal Mountain': 400,
        'El-Bawiti': 495,
    },
    'Qasr Dakhla': {
        'El-Muzzawaka': 10,
        'Date Palm Farms': 40,
        'Farafra': 320,
        'White Desert': 305,
        'Crystal Mountain': 395,
        'El-Bawiti': 490,
    },
    'El-Muzzawaka': {
        'Date Palm Farms': 38,
        'Farafra': 322,
        'White Desert': 307,
        'Crystal Mountain': 397,
        'El-Bawiti': 492,
    },
    'Date Palm Farms': {
        'Farafra': 295,
        'White Desert': 280,
        'Crystal Mountain': 370,
        'El-Bawiti': 460,
        'Wadi Rayan': 510,
    },
    'Farafra': {
        'White Desert': 45,
        'Crystal Mountain': 110,
        'El-Bawiti': 190,
        'Wadi Rayan': 250,
    },
    'White Desert': {
        'Crystal Mountain': 65,
        'El-Bawiti': 160,
        'Wadi Rayan': 240,
    },
    'Crystal Mountain': {
        'El-Bawiti': 95,
        'Wadi Rayan': 140,
    },
    'El-Bawiti': {
        'Wadi Rayan': 110,
    },
};

const ALIASES = [
    { keys: ['hibis', 'nadora'], matrix: 'Hibis Temple' },
    { keys: ['bagawat', 'necropolis', 'mustafa kashef', 'labeka'], matrix: 'Bagawat Necropolis' },
    { keys: ['ghweita', 'ghuwayta'], matrix: 'Qasr el-Ghweita' },
    { keys: ['zaiyan', 'zayan'], matrix: 'Qasr el-Zaiyan' },
    { keys: ['dush'], matrix: 'Qasr el-Dush' },
    { keys: ['baris'], matrix: 'Baris' },
    { keys: ['kharga', 'new valley museum'], matrix: 'Kharga' },
    { keys: ['qasr dakhla', 'qasr el-dakhla', 'al-qasr', 'islamic village'], matrix: 'Qasr Dakhla' },
    { keys: ['muzzawaka', 'muzawaka', 'deir el-hagar', 'hagar'], matrix: 'El-Muzzawaka' },
    { keys: ['ain asil', 'asil', 'balat', 'bashendi', 'khentika'], matrix: 'Ain Asil' },
    { keys: ['date palm', 'palm farm'], matrix: 'Date Palm Farms' },
    { keys: ['dakhla', 'mut'], matrix: 'Dakhla' },
    { keys: ['white desert'], matrix: 'White Desert' },
    { keys: ['crystal mountain', 'crystal'], matrix: 'Crystal Mountain' },
    { keys: ['black desert', 'bawiti', 'bahariya', 'baharia'], matrix: 'El-Bawiti' },
    { keys: ['farafra', 'badr museum', 'bir sitta', 'bir sahara'], matrix: 'Farafra' },
    { keys: ['wadi rayan', 'rayan'], matrix: 'Wadi Rayan' },
];

const SMART_GUESS_KM = 175;
const INTRA_OASIS_KM = 6;

function findKey(name) {
    if (!name) return null;
    const lower = name.toLowerCase();
    for (const alias of ALIASES) {
        if (alias.keys.some((k) => lower.includes(k))) return alias.matrix;
    }
    return null;
}

function getMatrixDistance(nameA, nameB) {
    const normA = (nameA || '').trim().toLowerCase();
    const normB = (nameB || '').trim().toLowerCase();

    if (!normA || !normB || normA === normB) {
        return { km: 0, estimated: false, gps: false };
    }

    const ka = findKey(nameA);
    const kb = findKey(nameB);

    if (!ka || !kb) {
        return { km: SMART_GUESS_KM, estimated: true, gps: false };
    }

    if (ka === kb) {
        return { km: INTRA_OASIS_KM, estimated: false, gps: false };
    }

    const direct = MATRIX[ka]?.[kb];
    const reverse = MATRIX[kb]?.[ka];

    if (direct !== undefined) return { km: direct, estimated: false, gps: false };
    if (reverse !== undefined) return { km: reverse, estimated: false, gps: false };

    return { km: SMART_GUESS_KM, estimated: true, gps: false };
}

function hasValidCoords(stop) {
    if (!stop) return false;
    const lat = Number(stop.latitude);
    const lng = Number(stop.longitude);
    return Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);
}

function getStopSegmentDistance(stopA, stopB) {
    const normA = (stopA?.name || '').trim().toLowerCase();
    const normB = (stopB?.name || '').trim().toLowerCase();
    if (!normA || !normB || normA === normB) {
        return { km: 0, estimated: false, gps: true };
    }

    // Primary: True Haversine GPS road distance whenever both stops have valid coordinates
    if (hasValidCoords(stopA) && hasValidCoords(stopB)) {
        const km = Math.max(
            2,
            roadDistanceKm(
                Number(stopA.latitude),
                Number(stopA.longitude),
                Number(stopB.latitude),
                Number(stopB.longitude)
            )
        );
        return { km, estimated: false, gps: true };
    }

    // Fallback: Lookup matrix only when GPS coordinates are missing
    return getMatrixDistance(stopA?.name, stopB?.name);
}

function calcSegments(attractions) {
    const segs = [];
    for (let i = 0; i < attractions.length - 1; i++) {
        const { km, estimated, gps } = getStopSegmentDistance(attractions[i], attractions[i + 1]);
        segs.push({ from: attractions[i].name, to: attractions[i + 1].name, km, estimated, gps });
    }
    return segs;
}

const GAS_FACTOR = 0.2;

function greenPct(co2, gasCo2) {
    if (gasCo2 === 0) return 100;
    return Math.round(((gasCo2 - co2) / gasCo2) * 100);
}

function EmissionBar({ pct, t }) {
    const barColor = pct === 0 ? '#EA580C' : pct < 50 ? '#D97706' : 'var(--eco)';
    return (
        <div className="mt-1">
            <div className="flex justify-between text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                <span>{t('Gas Car baseline', 'مقارنة بسيارة البنزين')}</span>
                <span className="font-semibold">
                    {pct}% {t('cleaner', 'أنظف')}
                </span>
            </div>
            <div
                className="w-full h-3 rounded-full overflow-hidden border"
                style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
            >
                <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${pct}%`, backgroundColor: barColor }}
                />
            </div>
        </div>
    );
}

function SegmentRow({ from, to, km, co2, estimated, gps, t, isRtl }) {
    return (
        <div
            className="flex items-center justify-between text-xs py-2.5 border-b last:border-0 gap-1"
            style={{ borderColor: 'var(--border-color)' }}
        >
            <span className="font-medium flex-1 truncate" style={{ color: 'var(--text-primary)' }}>
                {from}
            </span>
            <span className="flex-shrink-0 mx-1 font-bold" style={{ color: 'var(--accent)' }}>
                {isRtl ? '←' : '→'}
            </span>
            <span className="font-medium flex-1 truncate text-end" style={{ color: 'var(--text-primary)' }}>
                {to}
            </span>
            <span className="ms-2 flex-shrink-0 flex items-center gap-1">
                <span className="whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>
                    {km} {t('km', 'كم')}
                </span>
                {gps && (
                    <span
                        className="text-[9px] px-1.5 py-0.5 rounded-full font-bold leading-none"
                        style={{ backgroundColor: 'rgba(245, 158, 11, 0.14)', color: 'var(--accent)' }}
                        title={t('True GPS Haversine road distance', 'مسافة طريق حقيقية بحساب GPS')}
                    >
                        GPS
                    </span>
                )}
                {estimated && (
                    <span
                        className="text-[10px] bg-amber-500/20 text-amber-700 dark:text-amber-300 px-1.5 py-0.5 rounded-full font-semibold leading-none"
                        title={t('Using average New Valley inter-oasis estimate', 'تقدير متوسط المسافة بين واحات الوادي الجديد')}
                    >
                        {t('Est.', 'تقديري')}
                    </span>
                )}
            </span>
            <span
                className="ms-2 font-semibold whitespace-nowrap w-14 text-end flex-shrink-0"
                style={{ color: 'var(--text-primary)' }}
                dir="ltr"
            >
                {co2.toFixed(2)} kg
            </span>
        </div>
    );
}

function EcoHeader({ t }) {
    return (
        <div className="text-center mb-8">
            <span
                className="inline-flex items-center gap-1.5 border text-xs font-bold px-3.5 py-1 rounded-full mb-3 tracking-wide uppercase"
                style={{
                    backgroundColor: 'var(--eco-light)',
                    borderColor: 'var(--eco)',
                    color: 'var(--eco)',
                }}
            >
                <Globe2 className="w-3.5 h-3.5" />
                <span>{t('Eco Travel · SDG 13', 'السياحة المستدامة · هدف المناخ SDG 13')}</span>
            </span>
            <h2 className="text-3xl md:text-4xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
                {t('Trip Eco-Analyzer', 'محلل البصمة الكربونية للرحلة')}
            </h2>
            <p className="max-w-xl mx-auto text-sm" style={{ color: 'var(--text-secondary)' }}>
                {t(
                    "Your itinerary's real GPS carbon footprint — calculated stop by stop.",
                    'البصمة الكربونية الفعلية لبرنامجك محسوبـة بدقة GPS محطة بمحطة.'
                )}
            </p>
        </div>
    );
}

const TripPlanner = ({ addedAttractions = [], onEcoChange }) => {
    const { lang, isRtl, t } = useLanguage();
    const [selectedModeId, setSelectedModeId] = useState('ebus');

    const transportModes = useMemo(
        () => [
            {
                id: 'walk',
                Icon: Footprints,
                label: t('Walking / Bicycle', 'المشي / الدراجة الهوائية'),
                factor: 0.0,
                tag: t('Zero Emission', 'صفر انبعاثات'),
                tone: 'eco',
            },
            {
                id: 'ebus',
                Icon: Bus,
                label: t('Electric Eco-Bus', 'حافلة كهربائية صديقة للبيئة'),
                factor: 0.05,
                tag: t('Low Emission', 'انبعاثات منخفضة'),
                tone: 'eco',
            },
            {
                id: 'car',
                Icon: Car,
                label: t('Standard Gas Car', 'سيارة بنزين تقليدية'),
                factor: 0.2,
                tag: t('High Emission', 'انبعاثات مرتفعة'),
                tone: 'warn',
            },
        ],
        [t]
    );

    const mode = transportModes.find((m) => m.id === selectedModeId) || transportModes[1];

    const localizedAttractions = useMemo(
        () => addedAttractions.map((a) => localizeRecord(a, lang, 'attraction')),
        [addedAttractions, lang]
    );
    const segments = useMemo(() => {
        const rawSegs = calcSegments(addedAttractions);
        if (lang !== 'ar') return rawSegs;
        return rawSegs.map((seg) => ({
            ...seg,
            from: localizeRecord({ name: seg.from }, lang, 'attraction').name,
            to: localizeRecord({ name: seg.to }, lang, 'attraction').name,
        }));
    }, [addedAttractions, lang]);
    const totalKm = useMemo(() => segments.reduce((sum, seg) => sum + seg.km, 0), [segments]);
    const hasEstimate = useMemo(() => segments.some((s) => s.estimated), [segments]);
    const co2 = useMemo(() => totalKm * mode.factor, [totalKm, mode]);
    const gasCo2 = useMemo(() => totalKm * GAS_FACTOR, [totalKm]);
    const savedCo2 = useMemo(() => Math.max(0, gasCo2 - co2), [gasCo2, co2]);
    const palmsSaved = useMemo(() => co2ToDatePalms(savedCo2), [savedCo2]);
    const pct = useMemo(() => greenPct(co2, gasCo2), [co2, gasCo2]);

    const badge = useMemo(() => {
        const stopCount = addedAttractions.length;
        if (mode.id === 'walk') {
            return {
                Icon: Leaf,
                title: t('Net-Zero Hero!', 'بطل الصفر كربون!'),
                msg:
                    lang === 'ar'
                        ? `رحلتك ذات الـ ${stopCount} محطات تصدر 0 كجم من CO₂، مما يوفّر ${gasCo2.toFixed(1)} كجم مقارنة بسيارة البنزين.`
                        : `Your ${stopCount}-stop trip emits ZERO kg of CO₂. You saved ${gasCo2.toFixed(1)} kg compared to a gas car.`,
                isWarning: false,
                netZero: true,
                pct: 100,
            };
        }
        if (mode.id === 'ebus') {
            return {
                Icon: Award,
                title: t('Sustainable Choice!', 'اختيار مستدام وممتاز!'),
                msg:
                    lang === 'ar'
                        ? `رحلتك عبر ${stopCount} محطات أنظف بنسبة ${pct}% من سيارة البنزين، وتمنع انبعاث ${savedCo2.toFixed(1)} كجم من CO₂.`
                        : `Your ${stopCount}-stop trip is ${pct}% greener than a gas car, preventing ${savedCo2.toFixed(1)} kg of CO₂.`,
                isWarning: false,
                netZero: false,
                pct,
            };
        }
        return {
            Icon: AlertTriangle,
            title: t('Room to Improve', 'فرصة لتقليل الانبعاثات'),
            msg:
                lang === 'ar'
                    ? `رحلتك عبر ${stopCount} محطات تصدر ${co2.toFixed(1)} كجم CO₂. جرّب الحافلة الكهربائية لتقليل الانبعاثات بنسبة 75%!`
                    : `Your ${stopCount}-stop trip emits ${co2.toFixed(1)} kg CO₂. Switch to the Electric Eco-Bus to cut emissions by 75%!`,
            isWarning: true,
            netZero: false,
            pct: 0,
        };
    }, [mode.id, co2, gasCo2, savedCo2, pct, addedAttractions.length, lang, t]);
    const BadgeIcon = badge.Icon;

    useEffect(() => {
        if (typeof onEcoChange === 'function') {
            onEcoChange({
                transport_mode: selectedModeId,
                total_co2: Number(co2.toFixed(2)),
                total_km: totalKm,
                pct,
                saved_co2: Number(savedCo2.toFixed(2)),
            });
        }
    }, [selectedModeId, co2, savedCo2, totalKm, pct, onEcoChange]);

    if (addedAttractions.length === 0) {
        return (
            <section className="w-full max-w-4xl mx-auto px-4 py-10">
                <EcoHeader t={t} />
                <div
                    className="border-2 border-dashed rounded-2xl p-12 text-center"
                    style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-secondary)',
                    }}
                >
                    <MapIcon className="w-10 h-10 mx-auto mb-4" style={{ color: 'var(--accent)' }} />
                    <p className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {t('Generate your AI itinerary above', 'أنشئ خطة رحلتك بالأعلى')}
                    </p>
                    <p className="text-sm mt-1">
                        {t(
                            'Your eco-footprint will be calculated automatically once attractions are scheduled.',
                            'سيتم حساب البصمة الكربونية والمسافات تلقائياً فور جدولة المعالم.'
                        )}
                    </p>
                </div>
            </section>
        );
    }

    if (addedAttractions.length === 1) {
        return (
            <section className="w-full max-w-4xl mx-auto px-4 py-10">
                <EcoHeader t={t} />
                <div
                    className="border-2 border-dashed rounded-2xl p-10 text-center"
                    style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-secondary)',
                    }}
                >
                    <MapPin className="w-10 h-10 mx-auto mb-3" style={{ color: 'var(--accent)' }} />
                    <p className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {t('Only 1 stop:', 'محطة واحدة فقط:')}{' '}
                        <span style={{ color: 'var(--accent)' }}>{localizedAttractions[0].name}</span>
                    </p>
                    <p className="text-sm mt-1">
                        {t(
                            'Generate a multi-stop itinerary to calculate travel distances and emissions.',
                            'أنشئ برنامجاً متعدد المحطات لحساب مسافات التنقل والانبعاثات.'
                        )}
                    </p>
                </div>
            </section>
        );
    }

    return (
        <section className="w-full max-w-4xl mx-auto px-4 py-10">
            <EcoHeader t={t} />

            {hasEstimate && (
                <div
                    className="mb-6 flex items-start gap-2 text-xs rounded-xl px-4 py-3 border bg-amber-500/10 border-amber-500/40"
                    style={{ color: 'var(--text-primary)' }}
                >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
                    <span>
                        <strong>{t('Estimated distances included', 'يتضمن مسافات تقديرية')}</strong> —{' '}
                        {t(
                            `segments without GPS coordinates use the average New Valley inter-oasis estimate (${SMART_GUESS_KM} km).`,
                            `المحطات التي لا تحتوي على إحداثيات GPS تستخدم المتوسط التقديري بين الواحات (${SMART_GUESS_KM} كم).`
                        )}
                    </span>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* LEFT: Itinerary + Segments */}
                <div className="space-y-5">
                    <div
                        className="border rounded-2xl shadow-md p-6 transition-all duration-300"
                        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                    >
                        <h3 className="text-base font-bold mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                            <MapPin className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                            <span>{t(`Your Itinerary — ${localizedAttractions.length} Stops`, `برنامجك — ${localizedAttractions.length} محطات`)}</span>
                        </h3>
                        <ol className="space-y-2.5">
                            {localizedAttractions.map((a, i) => (
                                <li key={`${a.name}-${i}`} className="flex items-center gap-3 text-sm">
                                    <span
                                        className="flex-shrink-0 w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center"
                                        style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                                    >
                                        {i + 1}
                                    </span>
                                    <span className="font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                                        {a.name}
                                    </span>
                                </li>
                            ))}
                        </ol>
                    </div>

                    <div
                        className="border rounded-2xl shadow-md p-6 transition-all duration-300"
                        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                    >
                        <h3 className="text-base font-bold mb-3 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                            <Route className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                            <span>{t('Segment Breakdown', 'تفاصيل المسافات بين المحطات')}</span>
                        </h3>
                        <div
                            className="flex justify-between text-[10px] font-semibold mb-2 uppercase tracking-wide"
                            style={{ color: 'var(--text-muted)' }}
                        >
                            <span>{t('From → To', 'من ← إلى')}</span>
                            <span className="flex gap-3">
                                <span>{t('km', 'كم')}</span>
                                <span className="w-14 text-end">CO₂ (kg)</span>
                            </span>
                        </div>
                        {segments.map((seg, i) => (
                            <SegmentRow
                                key={`${seg.from}-${seg.to}-${i}`}
                                from={seg.from}
                                to={seg.to}
                                km={seg.km}
                                co2={seg.km * mode.factor}
                                estimated={seg.estimated}
                                gps={seg.gps}
                                t={t}
                                isRtl={isRtl}
                            />
                        ))}
                        <div
                            className="flex justify-between items-center mt-3 pt-3 border-t font-bold text-sm"
                            style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                        >
                            <span>{t('Total', 'الإجمالي')}</span>
                            <span className="flex gap-3">
                                <span>
                                    {totalKm} {t('km', 'كم')}
                                </span>
                                <span className="w-14 text-end" dir="ltr">
                                    {co2.toFixed(2)} kg
                                </span>
                            </span>
                        </div>
                    </div>
                </div>

                {/* RIGHT: Mode Picker + Results */}
                <div className="space-y-5">
                    <div
                        className="border rounded-2xl shadow-md p-6 transition-all duration-300"
                        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                    >
                        <h3 className="text-base font-bold mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                            <Zap className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                            <span>{t('How Will You Travel?', 'كيف ستتنقل خلال الرحلة؟')}</span>
                        </h3>
                        <div className="space-y-3">
                            {transportModes.map((m) => {
                                const isSelected = selectedModeId === m.id;
                                const ModeIcon = m.Icon;
                                return (
                                    <button
                                        key={m.id}
                                        type="button"
                                        onClick={() => setSelectedModeId(m.id)}
                                        className="w-full flex items-center justify-between px-4 py-3 rounded-xl border-2 font-semibold text-sm transition-all duration-200 cursor-pointer"
                                        style={
                                            isSelected
                                                ? {
                                                      borderColor: 'var(--accent)',
                                                      backgroundColor: 'var(--bg-secondary)',
                                                      color: 'var(--text-primary)',
                                                  }
                                                : {
                                                      borderColor: 'var(--border-color)',
                                                      backgroundColor: 'transparent',
                                                      color: 'var(--text-secondary)',
                                                  }
                                        }
                                    >
                                        <span className="flex items-center gap-2.5">
                                            <ModeIcon className="w-5 h-5 shrink-0" style={{ color: m.tone === 'eco' ? 'var(--eco)' : 'var(--terracotta-warm)' }} />
                                            <span>{m.label}</span>
                                        </span>
                                        <span
                                            className="text-xs font-bold px-2.5 py-0.5 rounded-full"
                                            style={
                                                m.tone === 'eco'
                                                    ? { backgroundColor: 'var(--eco-light)', color: 'var(--eco)' }
                                                    : { backgroundColor: 'rgba(224, 90, 71, 0.14)', color: 'var(--terracotta-warm)' }
                                            }
                                        >
                                            {m.tag}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div
                        className="border rounded-2xl shadow-md p-6 transition-all duration-300"
                        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                    >
                        <h3 className="text-base font-bold mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                            <BarChart3 className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                            <span>{t('Trip Footprint', 'البصمة الكربونية للرحلة')}</span>
                        </h3>
                        <div className="flex items-end gap-2 mb-4" dir="ltr">
                            <span
                                className="text-5xl font-extrabold tracking-tight transition-all duration-500"
                                style={{
                                    color: co2 === 0 ? 'var(--eco)' : co2 < 20 ? 'var(--eco)' : 'var(--terracotta-warm)',
                                }}
                            >
                                {co2.toFixed(1)}
                            </span>
                            <span className="text-lg mb-1 font-semibold" style={{ color: 'var(--text-muted)' }}>
                                kg CO₂
                            </span>
                        </div>
                        <EmissionBar pct={pct} t={t} />
                        <div className="grid grid-cols-2 gap-3 mt-5">
                            <div
                                className="border rounded-xl p-3 text-center"
                                style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                            >
                                <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                                    {t('Total Distance', 'إجمالي المسافة')}
                                </p>
                                <p className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                                    {totalKm} {t('km', 'كم')}
                                </p>
                            </div>
                            <div
                                className="border rounded-xl p-3 text-center"
                                style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                            >
                                <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                                    {t('Stops', 'عدد المحطات')}
                                </p>
                                <p className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                                    {addedAttractions.length}
                                </p>
                            </div>
                            <div
                                className="border rounded-xl p-3.5 text-center col-span-2 space-y-1.5"
                                style={{
                                    backgroundColor: 'var(--eco-light)',
                                    borderColor: 'var(--eco)',
                                }}
                            >
                                <p className="text-xs font-semibold inline-flex items-center justify-center gap-1.5" style={{ color: 'var(--eco)' }}>
                                    <Globe2 className="w-3.5 h-3.5" />
                                    <span>{t('CO₂ Saved vs Gas Car', 'توفير CO₂ مقارنة بسيارة البنزين')}</span>
                                </p>
                                <p className="text-2xl font-extrabold" style={{ color: 'var(--eco)' }} dir="ltr">
                                    {savedCo2.toFixed(1)} kg
                                </p>
                                <p
                                    className="text-xs font-bold pt-1.5 border-t flex items-center justify-center gap-1.5"
                                    style={{ borderColor: 'rgba(16, 185, 129, 0.25)', color: 'var(--text-primary)' }}
                                >
                                    <Palmtree className="w-4 h-4 shrink-0" style={{ color: 'var(--eco)' }} />
                                    <span>
                                        {savedCo2 > 0
                                            ? lang === 'ar'
                                                ? `يعادل زراعة ${palmsSaved} نخلة صحراوية بالوادي الجديد`
                                                : `Equivalent to planting ${palmsSaved} desert date palms`
                                            : t(
                                                  'Switch to Eco-Bus or Walking to offset desert date palms!',
                                                  'اختر الحافلة الكهربائية أو المشي لتحقيق أثر إيجابي يعادل زراعة النخيل!'
                                              )}
                                    </span>
                                </p>
                            </div>
                        </div>
                    </div>

                    <div
                        className="border-2 rounded-2xl p-5 transition-all duration-500"
                        style={
                            badge.isWarning
                                ? {
                                      backgroundColor: 'rgba(224, 90, 71, 0.1)',
                                      borderColor: 'rgba(224, 90, 71, 0.5)',
                                      color: 'var(--text-primary)',
                                  }
                                : {
                                      backgroundColor: 'var(--eco-light)',
                                      borderColor: 'var(--eco)',
                                      color: 'var(--text-primary)',
                                  }
                        }
                    >
                        <div className="flex items-start gap-3">
                            <div
                                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                                style={{
                                    backgroundColor: badge.isWarning ? 'rgba(224, 90, 71, 0.16)' : 'rgba(16, 185, 129, 0.16)',
                                    color: badge.isWarning ? 'var(--terracotta-warm)' : 'var(--eco)',
                                }}
                            >
                                <BadgeIcon className="w-5 h-5" />
                            </div>
                            <div>
                                <p
                                    className="font-bold text-lg"
                                    style={{ color: badge.isWarning ? 'var(--terracotta-warm)' : 'var(--eco)' }}
                                >
                                    {badge.title}
                                </p>
                                <p className="text-sm mt-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                                    {badge.msg}
                                </p>
                            </div>
                        </div>
                        <div className="mt-4 flex flex-wrap gap-2">
                            <span
                                className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border"
                                style={{
                                    backgroundColor: 'var(--bg-card)',
                                    borderColor: 'var(--border-color)',
                                    color: 'var(--text-primary)',
                                }}
                            >
                                <Target className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                                <span>{t('SDG 13: Climate Action', 'الهدف ١٣: العمل المناخي')}</span>
                            </span>
                            {badge.netZero && (
                                <span
                                    className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border"
                                    style={{
                                        backgroundColor: 'var(--bg-card)',
                                        borderColor: 'var(--eco)',
                                        color: 'var(--eco)',
                                    }}
                                >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>{t('Net-Zero Journey', 'رحلة بصفر انبعاثات')}</span>
                                </span>
                            )}
                            {pct >= 50 && !badge.netZero && (
                                <span
                                    className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border"
                                    style={{
                                        backgroundColor: 'var(--bg-card)',
                                        borderColor: 'var(--eco)',
                                        color: 'var(--eco)',
                                    }}
                                >
                                    <Sprout className="w-3.5 h-3.5" />
                                    <span>{t(`${pct}% Greener Trip`, `رحلة أنظف بنسبة ${pct}%`)}</span>
                                </span>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default TripPlanner;
