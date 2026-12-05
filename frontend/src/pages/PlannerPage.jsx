import React, { useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { generateItinerary, resolveMediaUrl, saveTripApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import TripPlanner from '../components/TripPlanner';
import RevealOnScroll from '../components/RevealOnScroll';
import LoginModal from '../components/LoginModal';

const PlannerPage = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const initialIncludeId = searchParams.get('include');
    const initialIncludeName = searchParams.get('name');

    const [mustInclude, setMustInclude] = useState(() =>
        initialIncludeId
            ? { id: Number(initialIncludeId), name: initialIncludeName || `Attraction #${initialIncludeId}` }
            : null
    );
    const [formData, setFormData] = useState({ days: 3, budget: 'medium', interests: [] });
    const [daysInput, setDaysInput] = useState('3');
    const [itinerary, setItinerary] = useState(null);
    const [aiMeta, setAiMeta] = useState({ ai_powered: false, summary: '' });
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [estimatedCost, setEstimatedCost] = useState(0);
    const [ecoStats, setEcoStats] = useState({
        transport_mode: 'ebus',
        total_co2: 0,
        total_km: 0,
        pct: 75,
        saved_co2: 0,
    });

    const { user, accessToken } = useAuth();
    const [showModal, setShowModal] = useState(false);
    const [saveStatus, setSaveStatus] = useState(null);

    const interestOptions = [
        { key: 'natural', label: 'Eco-Tours', icon: 'park' },
        { key: 'historical', label: 'Heritage', icon: 'account_balance' },
        { key: 'cultural', label: 'Culture', icon: 'palette' },
    ];

    const handleEcoChange = useCallback((stats) => {
        setEcoStats(stats);
    }, []);

    const clearMustInclude = () => {
        setMustInclude(null);
        const nextParams = new URLSearchParams(searchParams);
        nextParams.delete('include');
        nextParams.delete('name');
        setSearchParams(nextParams, { replace: true });
    };

    const handleInterestChange = (interest) => {
        setFormData((prev) => {
            const newInterests = prev.interests.includes(interest)
                ? prev.interests.filter((i) => i !== interest)
                : [...prev.interests, interest];
            return { ...prev, interests: newInterests };
        });
    };

    const handleDaysChange = (e) => {
        const val = e.target.value;
        setDaysInput(val);
        const parsed = parseInt(val, 10);
        if (!Number.isNaN(parsed)) {
            setFormData((prev) => ({ ...prev, days: Math.min(7, Math.max(1, parsed)) }));
        }
    };

    const handleDaysBlur = () => {
        const parsed = parseInt(daysInput, 10);
        const safeDays = Number.isNaN(parsed) ? 3 : Math.min(7, Math.max(1, parsed));
        setDaysInput(String(safeDays));
        setFormData((prev) => ({ ...prev, days: safeDays }));
    };

    const executeSave = async () => {
        const token = accessToken || localStorage.getItem('nvh_access');
        if (!token) {
            setShowModal(true);
            return;
        }

        setSaveStatus('saving');
        const stops = itinerary ? itinerary.flatMap((d) => d.activities).map((a) => a.name) : [];
        try {
            await saveTripApi(
                {
                    transport_mode: ecoStats.transport_mode || 'ebus',
                    total_co2: Number(ecoStats.total_co2 || 0),
                    route_data: stops,
                },
                token
            );
            setSaveStatus('ok');
            setTimeout(() => setSaveStatus(null), 3500);
        } catch (err) {
            console.error('[PlannerPage] save error:', err?.response?.data ?? err.message);
            setSaveStatus('error');
            setTimeout(() => setSaveStatus(null), 3500);
        }
    };

    const handleLoginSuccess = () => {
        setShowModal(false);
        setTimeout(executeSave, 80);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const parsed = parseInt(daysInput, 10);
        const safeDays = Number.isNaN(parsed) ? 3 : Math.min(7, Math.max(1, parsed));
        setDaysInput(String(safeDays));

        setLoading(true);
        setErrorMsg('');
        try {
            const payload = {
                days: safeDays,
                budget: formData.budget,
                interests: formData.interests,
                ...(mustInclude?.id ? { must_include_id: mustInclude.id } : {}),
            };
            const res = await generateItinerary(payload);
            if (res.data?.itinerary) {
                setItinerary(res.data.itinerary);
                setEstimatedCost(res.data.total_estimated_cost ?? 0);
                setAiMeta({
                    ai_powered: Boolean(res.data.ai_powered),
                    summary: res.data.summary || '',
                });
            } else {
                setItinerary(Array.isArray(res.data) ? res.data : []);
            }
        } catch (err) {
            console.error('Error generating plan:', err);
            setErrorMsg('Could not generate an itinerary right now. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    // Reactive left-panel Eco summary score
    const ecoBarPct = itinerary
        ? Math.max(10, Math.min(100, ecoStats.pct))
        : formData.interests.includes('natural')
            ? 92
            : formData.interests.length > 0
                ? 82
                : 75;

    return (
        <div className="flex-grow pt-6 pb-16 md:pt-10 md:pb-24 px-5 md:px-16 mx-auto w-full" style={{ maxWidth: '1280px' }}>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 relative">
                {/* Background Decorative Element */}
                <div
                    className="absolute top-0 right-0 w-2/3 h-[520px] rounded-full blur-3xl opacity-40 -z-10 translate-x-1/4 -translate-y-1/4 pointer-events-none"
                    style={{ backgroundColor: 'var(--bg-secondary)' }}
                />

                {/* LEFT PANEL — Form */}
                <div className="lg:col-span-4 flex flex-col gap-6 lg:sticky lg:top-24 self-start">
                    <div className="space-y-3">
                        <h1 className="text-display-lg-mobile md:text-display-md leading-tight" style={{ color: 'var(--text-primary)' }}>
                            Design Your Serenity
                        </h1>
                        <p className="text-body-md" style={{ color: 'var(--text-secondary)' }}>
                            Let our AI craft a geographically smart itinerary across New Valley&apos;s oases tailored to your budget and pace.
                        </p>
                    </div>

                    {/* Glass Form Card */}
                    <div
                        className="rounded-2xl p-6 md:p-7 shadow-lg relative overflow-hidden border"
                        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                    >
                        <form onSubmit={handleSubmit} className="space-y-7 relative z-10">
                            {mustInclude && (
                                <div
                                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-semibold"
                                    style={{
                                        backgroundColor: 'var(--bg-secondary)',
                                        borderColor: 'var(--accent)',
                                        color: 'var(--text-primary)',
                                    }}
                                >
                                    <span className="truncate">
                                        📍 Must include: <strong style={{ color: 'var(--accent)' }}>{mustInclude.name}</strong>
                                    </span>
                                    <button
                                        type="button"
                                        onClick={clearMustInclude}
                                        className="shrink-0 hover:opacity-70 cursor-pointer"
                                        aria-label="Remove included attraction"
                                    >
                                        ✕
                                    </button>
                                </div>
                            )}

                            {/* Duration */}
                            <div className="space-y-2">
                                <label
                                    htmlFor="planner-days"
                                    className="text-label-sm uppercase tracking-widest flex items-center gap-2"
                                    style={{ color: 'var(--text-secondary)' }}
                                >
                                    <span className="material-symbols-outlined text-[16px]">calendar_month</span> Duration (1–7 Days)
                                </label>
                                <input
                                    id="planner-days"
                                    type="number"
                                    min="1"
                                    max="7"
                                    value={daysInput}
                                    onChange={handleDaysChange}
                                    onBlur={handleDaysBlur}
                                    className="w-full bg-transparent border-0 border-b py-2 px-0 text-body-md focus:ring-0 focus:outline-none transition-colors"
                                    style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
                                    placeholder="3"
                                />
                            </div>

                            {/* Budget */}
                            <div className="space-y-2">
                                <label
                                    htmlFor="planner-budget"
                                    className="text-label-sm uppercase tracking-widest flex items-center gap-2"
                                    style={{ color: 'var(--text-secondary)' }}
                                >
                                    <span className="material-symbols-outlined text-[16px]">account_balance_wallet</span> Pace &amp; Budget
                                </label>
                                <select
                                    id="planner-budget"
                                    value={formData.budget}
                                    onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                                    className="w-full bg-transparent border-0 border-b py-2 px-0 text-body-md focus:ring-0 focus:outline-none cursor-pointer"
                                    style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
                                >
                                    <option value="high">Exclusive Reserve (High-End)</option>
                                    <option value="medium">Balanced Explorer</option>
                                    <option value="low">Minimalist Nomad</option>
                                </select>
                            </div>

                            {/* Interests */}
                            <div className="space-y-2.5">
                                <label className="text-label-sm uppercase tracking-widest flex items-center gap-2" style={{ color: 'var(--text-secondary)' }}>
                                    <span className="material-symbols-outlined text-[16px]">explore</span> Core Interests
                                </label>
                                <div className="flex flex-wrap gap-2">
                                    {interestOptions.map((opt) => {
                                        const selected = formData.interests.includes(opt.key);
                                        return (
                                            <button
                                                key={opt.key}
                                                type="button"
                                                onClick={() => handleInterestChange(opt.key)}
                                                className="px-4 py-1.5 rounded-full border text-sm transition-all flex items-center gap-1.5 cursor-pointer font-semibold"
                                                style={
                                                    selected
                                                        ? {
                                                            backgroundColor: 'var(--accent)',
                                                            borderColor: 'var(--accent)',
                                                            color: 'var(--on-accent)',
                                                        }
                                                        : {
                                                            borderColor: 'var(--border-color)',
                                                            color: 'var(--text-primary)',
                                                            backgroundColor: 'var(--bg-secondary)',
                                                        }
                                                }
                                            >
                                                <span className="material-symbols-outlined text-[15px]">{opt.icon}</span>
                                                {opt.label}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {errorMsg && (
                                <p className="text-xs font-semibold text-red-600 dark:text-red-400">⚠️ {errorMsg}</p>
                            )}

                            {/* Submit */}
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-3.5 rounded-xl transition-all duration-300 flex items-center justify-center gap-2 shadow-md disabled:opacity-60 font-bold cursor-pointer hover:opacity-95"
                                style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                            >
                                <span className={`material-symbols-outlined ${loading ? 'animate-spin' : ''}`}>
                                    {loading ? 'progress_activity' : 'auto_awesome'}
                                </span>
                                {loading ? 'Crafting Itinerary...' : 'Generate Itinerary'}
                            </button>
                        </form>

                        {/* Save Trip */}
                        {itinerary && (
                            <div className="mt-6 pt-5 border-t" style={{ borderColor: 'var(--border-color)' }}>
                                <button
                                    type="button"
                                    onClick={user ? executeSave : () => setShowModal(true)}
                                    disabled={saveStatus === 'saving'}
                                    className="w-full flex items-center justify-center gap-2 py-3 rounded-full transition-all duration-300 disabled:opacity-60 text-sm font-bold cursor-pointer shadow-sm"
                                    style={
                                        user
                                            ? { backgroundColor: 'var(--accent-hover)', color: 'var(--on-accent-hover)' }
                                            : {
                                                backgroundColor: 'var(--bg-secondary)',
                                                color: 'var(--text-primary)',
                                                border: '1px solid var(--border-strong)',
                                            }
                                    }
                                >
                                    {saveStatus === 'saving' ? (
                                        <>
                                            <span className="animate-spin material-symbols-outlined text-[18px]">progress_activity</span>
                                            Saving...
                                        </>
                                    ) : user ? (
                                        <>
                                            <span className="material-symbols-outlined text-[18px]">bookmark_add</span>
                                            Save This Trip ({ecoStats.total_co2.toFixed(1)} kg CO₂)
                                        </>
                                    ) : (
                                        <>
                                            <span className="material-symbols-outlined text-[18px]">person</span>
                                            Sign In to Save Trip
                                        </>
                                    )}
                                </button>
                                {saveStatus === 'ok' && (
                                    <p className="mt-2 text-center text-xs font-semibold" style={{ color: 'var(--teal)' }}>
                                        ✓ Trip saved to your dashboard!
                                    </p>
                                )}
                                {saveStatus === 'error' && (
                                    <p className="mt-2 text-center text-xs font-semibold" style={{ color: 'var(--terracotta)' }}>
                                        Could not save right now. Please try again.
                                    </p>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Reactive Eco-Analyzer Summary Widget */}
                    <div
                        className="rounded-2xl p-5 flex items-start gap-4 border"
                        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                    >
                        <div
                            className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                            style={{ backgroundColor: 'rgba(26, 122, 110, 0.14)' }}
                        >
                            <span className="material-symbols-outlined fill-icon" style={{ color: 'var(--teal)' }}>
                                eco
                            </span>
                        </div>
                        <div className="flex-1">
                            <h4 className="text-base font-bold leading-tight mb-1" style={{ color: 'var(--teal)' }}>
                                Live Eco-Analyzer
                            </h4>
                            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                                {itinerary ? (
                                    <>
                                        Current route ({ecoStats.total_km} km) is{' '}
                                        <strong style={{ color: 'var(--text-primary)' }}>{ecoStats.pct}% cleaner</strong> than a gas car, saving{' '}
                                        <strong style={{ color: 'var(--teal)' }}>{ecoStats.saved_co2.toFixed(1)} kg CO₂</strong>.
                                    </>
                                ) : (
                                    <>
                                        Select interests and generate a plan to measure your oasis-by-oasis CO₂ footprint and savings.
                                    </>
                                )}
                            </p>
                            <div
                                className="w-full h-1.5 rounded-full mt-3 overflow-hidden"
                                style={{ backgroundColor: 'var(--bg-secondary)' }}
                            >
                                <div
                                    className="h-full rounded-full transition-all duration-500"
                                    style={{ width: `${ecoBarPct}%`, backgroundColor: 'var(--teal)' }}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* RIGHT PANEL — AI Timeline */}
                <div className="lg:col-span-8">
                    {itinerary ? (
                        <>
                            <div
                                className="mb-8 flex flex-wrap items-center justify-between gap-3 pb-4 border-b"
                                style={{ borderColor: 'var(--border-color)' }}
                            >
                                <div>
                                    <h2 className="text-headline-lg" style={{ color: 'var(--text-primary)' }}>
                                        Your Curated Journey
                                    </h2>
                                    {aiMeta.summary && (
                                        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
                                            {aiMeta.summary}
                                        </p>
                                    )}
                                </div>
                                <span
                                    className="text-label-sm uppercase tracking-widest px-3.5 py-1.5 rounded-full font-bold"
                                    style={{
                                        color: 'var(--on-accent)',
                                        backgroundColor: 'var(--accent)',
                                    }}
                                >
                                    {aiMeta.ai_powered ? '✨ Gemini AI Curated' : 'Smart Oasis Route'}
                                </span>
                            </div>

                            {/* Cost Banner */}
                            <div
                                className="rounded-2xl p-5 mb-8 flex flex-wrap items-center justify-between gap-4 shadow-sm border"
                                style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                            >
                                <div>
                                    <h4 className="font-bold text-lg" style={{ color: 'var(--text-primary)' }}>
                                        Estimated Total Cost
                                    </h4>
                                    <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                                        Includes oasis lodging, dining, local transport, and entry tickets.
                                    </p>
                                </div>
                                <span className="text-3xl font-extrabold" style={{ color: 'var(--accent)' }}>
                                    ≈ {Number(estimatedCost).toLocaleString()} <span className="text-lg">EGP</span>
                                </span>
                            </div>

                            {/* Timeline */}
                            <div
                                className="relative ml-3 md:ml-5 pl-7 md:pl-10 space-y-12 pb-8"
                                style={{ borderLeft: '2px solid var(--border-color)' }}
                            >
                                {itinerary.map((day) => (
                                    <div key={day.day} className="relative group">
                                        <div
                                            className="absolute top-1 w-5 h-5 rounded-full group-hover:scale-110 transition-transform duration-300 z-10"
                                            style={{
                                                left: '-39px',
                                                backgroundColor: 'var(--bg-primary)',
                                                border: '3px solid var(--accent)',
                                            }}
                                        />

                                        <div className="space-y-4">
                                            <div className="flex flex-wrap items-baseline gap-3">
                                                <h3 className="text-headline-md" style={{ color: 'var(--text-primary)' }}>
                                                    Day {day.day}
                                                </h3>
                                                {day.theme && (
                                                    <span
                                                        className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full"
                                                        style={{
                                                            backgroundColor: 'var(--bg-secondary)',
                                                            color: 'var(--accent)',
                                                        }}
                                                    >
                                                        {day.theme}
                                                    </span>
                                                )}
                                            </div>

                                            {(day.activities || []).map((act, idx) => (
                                                <div
                                                    key={`${day.day}-${idx}`}
                                                    className="grid grid-cols-1 md:grid-cols-2 gap-5 p-3 rounded-2xl border transition-colors shadow-sm"
                                                    style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                                                >
                                                    {act.image && (
                                                        <div className="h-52 md:h-full min-h-[190px] rounded-xl overflow-hidden relative">
                                                            <img
                                                                src={resolveMediaUrl(act.image)}
                                                                alt={act.name}
                                                                className="w-full h-full object-cover"
                                                            />
                                                            <div
                                                                className="absolute top-3 left-3 px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wide shadow"
                                                                style={{
                                                                    backgroundColor: 'var(--bg-card)',
                                                                    color: 'var(--text-primary)',
                                                                }}
                                                            >
                                                                {act.time}
                                                            </div>
                                                        </div>
                                                    )}
                                                    <div className={`p-3 md:p-5 flex flex-col justify-center ${!act.image ? 'md:col-span-2' : ''}`}>
                                                        {act.id ? (
                                                            <Link
                                                                to={`/attractions/${act.id}`}
                                                                className="text-xl font-bold mb-2 hover:underline inline-flex items-center gap-1"
                                                                style={{ color: 'var(--accent)' }}
                                                            >
                                                                {act.name}
                                                                <span className="material-symbols-outlined text-base">open_in_new</span>
                                                            </Link>
                                                        ) : (
                                                            <h4 className="text-xl font-bold mb-2" style={{ color: 'var(--accent)' }}>
                                                                {act.name}
                                                            </h4>
                                                        )}
                                                        <p className="text-sm mb-3 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                                                            {act.description}
                                                        </p>
                                                        {act.tip && (
                                                            <p
                                                                className="text-xs px-3 py-2 rounded-lg border"
                                                                style={{
                                                                    backgroundColor: 'var(--bg-secondary)',
                                                                    borderColor: 'var(--border-color)',
                                                                    color: 'var(--text-primary)',
                                                                }}
                                                            >
                                                                💡 <strong>Tip:</strong> {act.tip}
                                                            </p>
                                                        )}
                                                        {!act.image && (
                                                            <span className="mt-2 text-label-sm uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
                                                                {act.time}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}

                                            {(!day.activities || day.activities.length === 0) && (
                                                <p className="italic text-body-md" style={{ color: 'var(--text-muted)' }}>
                                                    Relax and explore the local markets and hot springs.
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </>
                    ) : (
                        <div
                            className="h-full min-h-[380px] flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-12 text-center"
                            style={{
                                borderColor: 'var(--border-color)',
                                color: 'var(--text-muted)',
                                backgroundColor: 'var(--bg-card)',
                            }}
                        >
                            <span className="material-symbols-outlined text-[64px] mb-5 opacity-40" style={{ color: 'var(--accent)' }}>
                                map
                            </span>
                            <h3 className="text-headline-md mb-3" style={{ color: 'var(--text-primary)' }}>
                                Your Journey Awaits
                            </h3>
                            <p className="text-body-md max-w-md" style={{ color: 'var(--text-secondary)' }}>
                                Choose your trip length, budget, and interests — our Gemini AI planner will organize an authentic New Valley itinerary grouped by oasis.
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {/* Eco Analyzer divider */}
            <div className="flex items-center gap-4 my-12">
                <div className="flex-1 h-px" style={{ backgroundColor: 'var(--border-color)' }} />
                <span
                    className="text-label-sm uppercase tracking-widest whitespace-nowrap flex items-center gap-2"
                    style={{ color: 'var(--text-muted)' }}
                >
                    <span className="material-symbols-outlined text-[16px]">eco</span> Eco-Analyzer
                </span>
                <div className="flex-1 h-px" style={{ backgroundColor: 'var(--border-color)' }} />
            </div>

            <RevealOnScroll width="100%">
                <TripPlanner
                    addedAttractions={itinerary ? itinerary.flatMap((day) => day.activities || []) : []}
                    onEcoChange={handleEcoChange}
                />
            </RevealOnScroll>

            <LoginModal open={showModal} onClose={() => setShowModal(false)} onSuccess={handleLoginSuccess} />
        </div>
    );
};

export default PlannerPage;
