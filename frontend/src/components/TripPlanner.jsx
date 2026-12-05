import React, { useState, useMemo, useEffect } from 'react';

// Comprehensive triangular distance matrix (approximate road km between New Valley oases & landmarks)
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

// Maps lowercase keywords in all 27+ New Valley attractions to MATRIX keys
const ALIASES = [
    // Kharga & Baris cluster
    { keys: ['hibis', 'nadora'], matrix: 'Hibis Temple' },
    { keys: ['bagawat', 'necropolis', 'mustafa kashef', 'labeka'], matrix: 'Bagawat Necropolis' },
    { keys: ['ghweita', 'ghuwayta'], matrix: 'Qasr el-Ghweita' },
    { keys: ['zaiyan', 'zayan'], matrix: 'Qasr el-Zaiyan' },
    { keys: ['dush'], matrix: 'Qasr el-Dush' },
    { keys: ['baris'], matrix: 'Baris' },
    { keys: ['kharga', 'new valley museum'], matrix: 'Kharga' },
    // Dakhla & Balat cluster
    { keys: ['qasr dakhla', 'qasr el-dakhla', 'al-qasr', 'islamic village'], matrix: 'Qasr Dakhla' },
    { keys: ['muzzawaka', 'muzawaka', 'deir el-hagar', 'hagar'], matrix: 'El-Muzzawaka' },
    { keys: ['ain asil', 'asil', 'balat', 'bashendi', 'khentika'], matrix: 'Ain Asil' },
    { keys: ['date palm', 'palm farm'], matrix: 'Date Palm Farms' },
    { keys: ['dakhla', 'mut'], matrix: 'Dakhla' },
    // Farafra & White Desert cluster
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

function getDistance(nameA, nameB) {
    const normA = (nameA || '').trim().toLowerCase();
    const normB = (nameB || '').trim().toLowerCase();

    if (!normA || !normB || normA === normB) {
        return { km: 0, estimated: false };
    }

    const ka = findKey(nameA);
    const kb = findKey(nameB);

    if (!ka || !kb) {
        return { km: SMART_GUESS_KM, estimated: true };
    }

    if (ka === kb) {
        return { km: INTRA_OASIS_KM, estimated: false };
    }

    const direct = MATRIX[ka]?.[kb];
    const reverse = MATRIX[kb]?.[ka];

    if (direct !== undefined) return { km: direct, estimated: false };
    if (reverse !== undefined) return { km: reverse, estimated: false };

    return { km: SMART_GUESS_KM, estimated: true };
}

function calcSegments(attractions) {
    const segs = [];
    for (let i = 0; i < attractions.length - 1; i++) {
        const { km, estimated } = getDistance(attractions[i].name, attractions[i + 1].name);
        segs.push({ from: attractions[i].name, to: attractions[i + 1].name, km, estimated });
    }
    return segs;
}

const TRANSPORT_MODES = [
    { id: 'walk', emoji: '🚶‍♂️', label: 'Walking / Bicycle', factor: 0.00, tag: 'Zero Emission', tone: 'teal' },
    { id: 'ebus', emoji: '🚌', label: 'Electric Eco-Bus', factor: 0.05, tag: 'Low Emission', tone: 'teal' },
    { id: 'car', emoji: '🚕', label: 'Standard Gas Car', factor: 0.20, tag: 'High Emission', tone: 'warn' },
];

const GAS_FACTOR = 0.20;

function greenPct(co2, gasCo2) {
    if (gasCo2 === 0) return 100;
    return Math.round(((gasCo2 - co2) / gasCo2) * 100);
}

function getBadge(mode, co2, gasCo2, stopCount) {
    const pct = greenPct(co2, gasCo2);
    if (mode.id === 'walk') {
        return {
            icon: '🌿',
            title: 'Net-Zero Hero!',
            msg: `Your ${stopCount}-stop trip emits ZERO kg of CO₂. You saved ${gasCo2.toFixed(1)} kg compared to a gas car.`,
            isWarning: false,
            netZero: true,
            pct: 100,
        };
    }
    if (mode.id === 'ebus') {
        return {
            icon: '🏆',
            title: 'Sustainable Choice!',
            msg: `Your ${stopCount}-stop trip is ${pct}% greener than a gas car, preventing ${(gasCo2 - co2).toFixed(1)} kg of CO₂.`,
            isWarning: false,
            netZero: false,
            pct,
        };
    }
    return {
        icon: '⚠️',
        title: 'Room to Improve',
        msg: `Your ${stopCount}-stop trip emits ${co2.toFixed(1)} kg CO₂. Switch to the Electric Eco-Bus to cut emissions by 75%!`,
        isWarning: true,
        netZero: false,
        pct: 0,
    };
}

function EmissionBar({ pct }) {
    const barColor =
        pct === 0
            ? '#EA580C'
            : pct < 50
                ? '#CA8A04'
                : 'var(--teal)';
    return (
        <div className="mt-1">
            <div className="flex justify-between text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                <span>Gas Car baseline</span>
                <span className="font-semibold">{pct}% cleaner</span>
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

function SegmentRow({ from, to, km, co2, estimated }) {
    return (
        <div
            className="flex items-center justify-between text-xs py-2.5 border-b last:border-0 gap-1"
            style={{ borderColor: 'var(--border-color)' }}
        >
            <span className="font-medium flex-1 truncate" style={{ color: 'var(--text-primary)' }}>{from}</span>
            <span className="flex-shrink-0 mx-1 font-bold" style={{ color: 'var(--accent)' }}>→</span>
            <span className="font-medium flex-1 truncate text-right" style={{ color: 'var(--text-primary)' }}>{to}</span>
            <span className="ml-2 flex-shrink-0 flex items-center gap-1">
                <span className="whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>{km} km</span>
                {estimated && (
                    <span
                        className="text-[10px] bg-amber-500/20 text-amber-700 dark:text-amber-300 px-1.5 py-0.5 rounded-full font-semibold leading-none"
                        title="Using average New Valley inter-oasis estimate"
                    >
                        Est.
                    </span>
                )}
            </span>
            <span
                className="ml-2 font-semibold whitespace-nowrap w-14 text-right flex-shrink-0"
                style={{ color: 'var(--text-primary)' }}
            >
                {co2.toFixed(2)} kg
            </span>
        </div>
    );
}

function EcoHeader() {
    return (
        <div className="text-center mb-8">
            <span
                className="inline-block border text-xs font-bold px-3 py-1 rounded-full mb-3 tracking-wide uppercase"
                style={{
                    backgroundColor: 'rgba(26, 122, 110, 0.12)',
                    borderColor: 'var(--teal)',
                    color: 'var(--teal)',
                }}
            >
                🌍 Eco Travel · SDG 13
            </span>
            <h2 className="text-3xl md:text-4xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
                Trip Eco-Analyzer
            </h2>
            <p className="max-w-xl mx-auto text-sm" style={{ color: 'var(--text-secondary)' }}>
                Your itinerary&apos;s real carbon footprint — calculated stop by stop.
            </p>
        </div>
    );
}

const TripPlanner = ({ addedAttractions = [], onEcoChange }) => {
    const [selectedModeId, setSelectedModeId] = useState('ebus');
    const mode = TRANSPORT_MODES.find((m) => m.id === selectedModeId) || TRANSPORT_MODES[1];

    const segments = useMemo(() => calcSegments(addedAttractions), [addedAttractions]);
    const totalKm = useMemo(() => segments.reduce((sum, seg) => sum + seg.km, 0), [segments]);
    const hasEstimate = useMemo(() => segments.some((s) => s.estimated), [segments]);
    const co2 = useMemo(() => totalKm * mode.factor, [totalKm, mode]);
    const gasCo2 = useMemo(() => totalKm * GAS_FACTOR, [totalKm]);
    const pct = useMemo(() => greenPct(co2, gasCo2), [co2, gasCo2]);
    const badge = useMemo(
        () => getBadge(mode, co2, gasCo2, addedAttractions.length),
        [mode, co2, gasCo2, addedAttractions.length]
    );

    useEffect(() => {
        if (typeof onEcoChange === 'function') {
            onEcoChange({
                transport_mode: selectedModeId,
                total_co2: Number(co2.toFixed(2)),
                total_km: totalKm,
                pct,
                saved_co2: Number(Math.max(0, gasCo2 - co2).toFixed(2)),
            });
        }
    }, [selectedModeId, co2, gasCo2, totalKm, pct, onEcoChange]);

    if (addedAttractions.length === 0) {
        return (
            <section className="w-full max-w-4xl mx-auto px-4 py-10">
                <EcoHeader />
                <div
                    className="border-2 border-dashed rounded-2xl p-12 text-center"
                    style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-secondary)',
                    }}
                >
                    <p className="text-4xl mb-4">🗺️</p>
                    <p className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
                        Generate your AI itinerary above
                    </p>
                    <p className="text-sm mt-1">
                        Your eco-footprint will be calculated automatically once attractions are scheduled.
                    </p>
                </div>
            </section>
        );
    }

    if (addedAttractions.length === 1) {
        return (
            <section className="w-full max-w-4xl mx-auto px-4 py-10">
                <EcoHeader />
                <div
                    className="border-2 border-dashed rounded-2xl p-10 text-center"
                    style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-secondary)',
                    }}
                >
                    <p className="text-4xl mb-3">📍</p>
                    <p className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
                        Only 1 stop: <span style={{ color: 'var(--accent)' }}>{addedAttractions[0].name}</span>
                    </p>
                    <p className="text-sm mt-1">
                        Generate a multi-stop itinerary to calculate travel distances and emissions.
                    </p>
                </div>
            </section>
        );
    }

    return (
        <section className="w-full max-w-4xl mx-auto px-4 py-10">
            <EcoHeader />

            {hasEstimate && (
                <div
                    className="mb-6 flex items-start gap-2 text-xs rounded-xl px-4 py-3 border bg-amber-500/10 border-amber-500/40"
                    style={{ color: 'var(--text-primary)' }}
                >
                    <span className="text-base flex-shrink-0">⚠️</span>
                    <span>
                        <strong>Estimated distances included</strong> — segments marked{' '}
                        <span className="bg-amber-500/20 text-amber-700 dark:text-amber-300 px-1.5 py-0.5 rounded-full font-semibold">
                            Est.
                        </span>{' '}
                        use the average New Valley inter-oasis estimate ({SMART_GUESS_KM} km).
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
                        <h3 className="text-base font-bold mb-4" style={{ color: 'var(--text-primary)' }}>
                            📍 Your Itinerary — {addedAttractions.length} Stops
                        </h3>
                        <ol className="space-y-2.5">
                            {addedAttractions.map((a, i) => (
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
                        <h3 className="text-base font-bold mb-3" style={{ color: 'var(--text-primary)' }}>
                            🛣️ Segment Breakdown
                        </h3>
                        <div
                            className="flex justify-between text-[10px] font-semibold mb-2 uppercase tracking-wide"
                            style={{ color: 'var(--text-muted)' }}
                        >
                            <span>From → To</span>
                            <span className="flex gap-3">
                                <span>km</span>
                                <span className="w-14 text-right">CO₂ (kg)</span>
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
                            />
                        ))}
                        <div
                            className="flex justify-between items-center mt-3 pt-3 border-t font-bold text-sm"
                            style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                        >
                            <span>Total</span>
                            <span className="flex gap-3">
                                <span>{totalKm} km</span>
                                <span className="w-14 text-right">{co2.toFixed(2)} kg</span>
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
                        <h3 className="text-base font-bold mb-4" style={{ color: 'var(--text-primary)' }}>
                            ⚡ How Will You Travel?
                        </h3>
                        <div className="space-y-3">
                            {TRANSPORT_MODES.map((m) => {
                                const isSelected = selectedModeId === m.id;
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
                                        <span className="flex items-center gap-2">
                                            <span className="text-xl">{m.emoji}</span>
                                            <span>{m.label}</span>
                                        </span>
                                        <span
                                            className="text-xs font-bold px-2.5 py-0.5 rounded-full"
                                            style={
                                                m.tone === 'teal'
                                                    ? { backgroundColor: 'rgba(26, 122, 110, 0.14)', color: 'var(--teal)' }
                                                    : { backgroundColor: 'rgba(234, 88, 12, 0.15)', color: '#EA580C' }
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
                        <h3 className="text-base font-bold mb-4" style={{ color: 'var(--text-primary)' }}>
                            📊 Trip Footprint
                        </h3>
                        <div className="flex items-end gap-2 mb-4">
                            <span
                                className="text-5xl font-extrabold tracking-tight transition-all duration-500"
                                style={{
                                    color: co2 === 0 ? 'var(--teal)' : co2 < 20 ? 'var(--teal)' : '#EA580C',
                                }}
                            >
                                {co2.toFixed(1)}
                            </span>
                            <span className="text-lg mb-1 font-semibold" style={{ color: 'var(--text-muted)' }}>
                                kg CO₂
                            </span>
                        </div>
                        <EmissionBar pct={pct} />
                        <div className="grid grid-cols-2 gap-3 mt-5">
                            <div
                                className="border rounded-xl p-3 text-center"
                                style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                            >
                                <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Total Distance</p>
                                <p className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>{totalKm} km</p>
                            </div>
                            <div
                                className="border rounded-xl p-3 text-center"
                                style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                            >
                                <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Stops</p>
                                <p className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>{addedAttractions.length}</p>
                            </div>
                            <div
                                className="border rounded-xl p-3 text-center col-span-2"
                                style={{
                                    backgroundColor: 'rgba(26, 122, 110, 0.1)',
                                    borderColor: 'var(--teal)',
                                }}
                            >
                                <p className="text-xs mb-1 font-semibold" style={{ color: 'var(--teal)' }}>
                                    CO₂ Saved vs Gas Car 🌍
                                </p>
                                <p className="text-2xl font-extrabold" style={{ color: 'var(--teal)' }}>
                                    {Math.max(0, gasCo2 - co2).toFixed(1)} kg
                                </p>
                            </div>
                        </div>
                    </div>

                    <div
                        className="border-2 rounded-2xl p-5 transition-all duration-500"
                        style={
                            badge.isWarning
                                ? {
                                    backgroundColor: 'rgba(234, 88, 12, 0.1)',
                                    borderColor: 'rgba(234, 88, 12, 0.5)',
                                    color: 'var(--text-primary)',
                                }
                                : {
                                    backgroundColor: 'rgba(26, 122, 110, 0.1)',
                                    borderColor: 'var(--teal)',
                                    color: 'var(--text-primary)',
                                }
                        }
                    >
                        <div className="flex items-start gap-3">
                            <span className="text-3xl">{badge.icon}</span>
                            <div>
                                <p
                                    className="font-bold text-lg"
                                    style={{ color: badge.isWarning ? '#EA580C' : 'var(--teal)' }}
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
                                className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full border"
                                style={{
                                    backgroundColor: 'var(--bg-card)',
                                    borderColor: 'var(--border-color)',
                                    color: 'var(--text-primary)',
                                }}
                            >
                                🎯 SDG 13: Climate Action
                            </span>
                            {badge.netZero && (
                                <span
                                    className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full border"
                                    style={{
                                        backgroundColor: 'var(--bg-card)',
                                        borderColor: 'var(--teal)',
                                        color: 'var(--teal)',
                                    }}
                                >
                                    ✅ Net-Zero Journey
                                </span>
                            )}
                            {pct >= 50 && !badge.netZero && (
                                <span
                                    className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full border"
                                    style={{
                                        backgroundColor: 'var(--bg-card)',
                                        borderColor: 'var(--teal)',
                                        color: 'var(--teal)',
                                    }}
                                >
                                    🌱 {pct}% Greener Trip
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
