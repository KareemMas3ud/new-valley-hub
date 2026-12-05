import React, { useEffect, useState, useCallback } from 'react';
import {
    Sun,
    Moon,
    CloudSun,
    Cloud,
    CloudFog,
    Wind,
    Sparkles,
} from 'lucide-react';
import { CORE_FIVE_OASES } from '../data/oases';
import { useLanguage } from '../context/LanguageContext';

const WEATHER_CACHE_KEY = 'nvh_oasis_weather_v1';
const CACHE_FRESH_MS = 10 * 60 * 1000; // 10 minutes
const FETCH_TIMEOUT_MS = 6000;

function readWeatherCache() {
    try {
        const raw = localStorage.getItem(WEATHER_CACHE_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
        return {};
    }
}

function writeWeatherCache(nextCache) {
    try {
        localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(nextCache));
    } catch {
        // ignore quota errors
    }
}

const getConditionKey = (code) => {
    if (code === 0) return 'weather.clearSky';
    if (code === 1) return 'weather.mainlyClear';
    if (code === 2) return 'weather.partlyCloudy';
    if (code === 3) return 'weather.overcast';
    if (code >= 45) return 'weather.fogRain';
    return 'weather.clear';
};

const getAdviceKey = (temp, code) => {
    if (typeof temp !== 'number') return 'weather.adviceOffline';
    if (temp > 35) return 'weather.adviceHeat';
    if (temp < 15) return 'weather.adviceChill';
    if (code === 0 || code === 1) return 'weather.adviceSunny';
    if (code === 2 || code === 3) return 'weather.adviceCloudy';
    if (code >= 45) return 'weather.adviceMist';
    return 'weather.adviceDefault';
};

const WeatherConditionIcon = ({ code, isDay, className = 'w-8 h-8 text-amber-300' }) => {
    if (code === 0 || code === 1) {
        return isDay ? <Sun className={className} /> : <Moon className={className} />;
    }
    if (code === 2) {
        return isDay ? <CloudSun className={className} /> : <Cloud className={className} />;
    }
    if (code === 3) return <Cloud className={className} />;
    if (code >= 45) return <CloudFog className={className} />;
    return <CloudSun className={className} />;
};

const WeatherWidget = () => {
    const { lang, t } = useLanguage();
    const [selectedKey, setSelectedKey] = useState(CORE_FIVE_OASES[0].key);
    const [cacheMap, setCacheMap] = useState(readWeatherCache);
    const [loadingKey, setLoadingKey] = useState(null);
    const [offlineError, setOfflineError] = useState(false);

    const activeOasis = CORE_FIVE_OASES.find((o) => o.key === selectedKey) || CORE_FIVE_OASES[0];
    const currentReading = cacheMap[activeOasis.key] || null;

    const fetchOasisWeather = useCallback(async (oasis, signal) => {
        setLoadingKey(oasis.key);
        setOfflineError(false);

        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

        const onExternalAbort = () => controller.abort();
        if (signal) {
            signal.addEventListener('abort', onExternalAbort);
        }

        try {
            const url = `https://api.open-meteo.com/v1/forecast?latitude=${oasis.lat}&longitude=${oasis.lng}&current_weather=true`;
            const response = await fetch(url, { signal: controller.signal });
            if (!response.ok) {
                throw new Error(`Weather HTTP ${response.status}`);
            }
            const json = await response.json();
            const cw = json?.current_weather;
            if (!cw || typeof cw.temperature !== 'number') {
                throw new Error('Malformed Open-Meteo payload');
            }

            const entry = {
                temp: Math.round(cw.temperature),
                conditionCode: cw.weathercode ?? 0,
                isDay: cw.is_day ?? 1,
                windspeed: Math.round(cw.windspeed ?? 0),
                updatedAt: Date.now(),
            };

            setCacheMap((prev) => {
                const updated = { ...prev, [oasis.key]: entry };
                writeWeatherCache(updated);
                return updated;
            });
            setOfflineError(false);
        } catch (err) {
            if (signal?.aborted) return;
            if (err?.name !== 'AbortError') {
                console.warn(`Live weather unavailable for ${oasis.key}:`, err?.message || err);
            }
            setOfflineError(true);
        } finally {
            window.clearTimeout(timeoutId);
            if (signal) {
                signal.removeEventListener('abort', onExternalAbort);
            }
            setLoadingKey((curr) => (curr === oasis.key ? null : curr));
        }
    }, []);

    useEffect(() => {
        const cached = cacheMap[activeOasis.key];
        const isFresh = cached && Date.now() - cached.updatedAt < CACHE_FRESH_MS;
        if (isFresh && navigator.onLine) return;

        const controller = new AbortController();
        fetchOasisWeather(activeOasis, controller.signal);

        const handleOnline = () => fetchOasisWeather(activeOasis, controller.signal);
        window.addEventListener('online', handleOnline);

        return () => {
            controller.abort();
            window.removeEventListener('online', handleOnline);
        };
        // Intentionally refetch when activeOasis changes (not on every cacheMap write)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeOasis.key, fetchOasisWeather]);

    const isLoading = loadingKey === activeOasis.key && !currentReading;
    const isStaleOrOffline = offlineError || (typeof navigator !== 'undefined' && !navigator.onLine);
    const oasisTitle = lang === 'ar' ? activeOasis.nameAr : activeOasis.nameEn;
    const formattedDate = new Date().toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
    });

    const conditionLabel = isLoading
        ? t('weather.loading')
        : currentReading
            ? t(getConditionKey(currentReading.conditionCode))
            : t('weather.offline');

    const adviceText = isLoading
        ? t('weather.adviceFetching')
        : currentReading
            ? t(getAdviceKey(currentReading.temp, currentReading.conditionCode))
            : t('weather.adviceOffline');

    const shortOasisLabel = (oasis) => {
        if (lang === 'ar') {
            return oasis.nameAr.replace(/^(واحة|مركز)\s+/, '');
        }
        return oasis.nameEn.replace(/\s+Oasis$/, '');
    };

    return (
        <div className="bg-black/40 backdrop-blur-md border border-white/25 rounded-2xl p-4 sm:p-5 text-white shadow-xl w-full max-w-md animate-fade-in transition-all duration-300">
            {/* 5-Oasis Switcher Pills */}
            <div
                className="flex items-center justify-between gap-1 mb-3.5 p-1 rounded-full bg-white/10 border border-white/15 overflow-x-auto"
                role="tablist"
                aria-label={t('Select Oasis Weather', 'اختر طقس الواحة')}
            >
                {CORE_FIVE_OASES.map((oasis) => {
                    const active = oasis.key === activeOasis.key;
                    return (
                        <button
                            key={oasis.key}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => setSelectedKey(oasis.key)}
                            className={`flex-1 min-w-fit px-2.5 py-1 rounded-full text-xs font-bold transition-all duration-200 whitespace-nowrap cursor-pointer ${
                                active
                                    ? 'shadow-sm'
                                    : 'text-white/80 hover:text-white hover:bg-white/10'
                            }`}
                            style={
                                active
                                    ? { backgroundColor: 'var(--accent-hover)', color: 'var(--on-accent-hover)' }
                                    : {}
                            }
                        >
                            {shortOasisLabel(oasis)}
                        </button>
                    );
                })}
            </div>

            {/* Header Row */}
            <div className="flex justify-between items-start gap-3 mb-2 text-start">
                <div>
                    <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-lg font-bold drop-shadow-sm">
                            {oasisTitle}
                        </h3>
                        <span
                            className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full"
                            style={{
                                backgroundColor: isStaleOrOffline ? 'rgba(217,119,6,0.35)' : 'rgba(245,158,11,0.28)',
                                border: '1px solid rgba(253,230,138,0.28)',
                            }}
                        >
                            <span
                                className={`w-1.5 h-1.5 rounded-full ${isStaleOrOffline ? 'bg-amber-300' : 'bg-amber-400 animate-pulse'}`}
                            />
                            {isStaleOrOffline ? t('weather.cachedBadge') : t('common.live')}
                        </span>
                    </div>
                    <p className="text-xs text-white/75 mt-0.5">{formattedDate}</p>
                </div>
                <div className="filter drop-shadow-sm leading-none flex items-center justify-center w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-300/25">
                    <WeatherConditionIcon
                        code={currentReading?.conditionCode ?? 0}
                        isDay={currentReading?.isDay ?? 1}
                        className="w-6 h-6 text-amber-300"
                    />
                </div>
            </div>

            {/* Temperature + Condition Row */}
            <div className="flex items-center gap-3 mb-3">
                <span className="text-4xl font-bold tracking-tighter drop-shadow-sm" dir="ltr">
                    {currentReading ? `${currentReading.temp}°C` : isLoading ? '--°C' : 'N/A'}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs sm:text-sm bg-white/20 text-white px-2.5 py-0.5 rounded-full backdrop-blur-sm font-medium">
                        {conditionLabel}
                    </span>
                    {currentReading && currentReading.windspeed > 0 && (
                        <span className="inline-flex items-center gap-1 text-xs bg-white/10 text-amber-100 px-2.5 py-0.5 rounded-full" dir="ltr">
                            <Wind className="w-3.5 h-3.5 text-amber-300" />
                            {currentReading.windspeed} km/h
                        </span>
                    )}
                </div>
            </div>

            {/* Desert Advisory */}
            <div className="bg-white/10 px-3.5 py-2.5 rounded-xl backdrop-blur-sm border border-amber-200/20 shadow-inner text-start">
                <p className="text-xs sm:text-sm font-medium leading-relaxed text-white/95 flex items-start gap-2">
                    <Sparkles className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                    <span>{adviceText}</span>
                </p>
            </div>
        </div>
    );
};

export default WeatherWidget;
