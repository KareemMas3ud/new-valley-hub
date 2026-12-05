import React, { useEffect, useState } from 'react';
import axios from 'axios';

const getWeatherConditionText = (code) => {
    if (code === 0) return 'Clear Sky';
    if (code === 1) return 'Mainly Clear';
    if (code === 2) return 'Partly Cloudy';
    if (code === 3) return 'Overcast';
    if (code >= 45) return 'Fog / Rain';
    return 'Clear';
};

const generateAdvice = (temp, code) => {
    if (temp > 35) return '⚠️ High Heat Alert. Stay hydrated and seek shade.';
    if (temp < 15) return '🧥 Desert chill! Bring a light jacket.';
    if (code === 0 || code === 1) return "☀️ Sunny & Clear. Don't forget sunglasses!";
    if (code === 2 || code === 3) return '☁️ Perfect weather for an oasis walking tour.';
    if (code >= 45) return '🌫️ Visibility may be reduced in desert mist.';
    return 'Enjoy the New Valley oasis weather!';
};

const WeatherWidget = () => {
    const [weather, setWeather] = useState({
        temp: '--',
        conditionCode: 0,
        conditionText: 'Loading...',
        isDay: 1,
        location: 'Kharga Oasis',
    });
    const [advice, setAdvice] = useState('Fetching live desert weather...');

    useEffect(() => {
        let cancelled = false;
        const fetchWeather = async () => {
            try {
                const response = await axios.get(
                    'https://api.open-meteo.com/v1/forecast?latitude=25.4390&longitude=30.5586&current_weather=true'
                );
                if (cancelled) return;
                const data = response.data.current_weather;
                setWeather({
                    temp: data.temperature,
                    conditionCode: data.weathercode,
                    conditionText: getWeatherConditionText(data.weathercode),
                    isDay: data.is_day,
                    location: 'Kharga Oasis',
                });
                setAdvice(generateAdvice(data.temperature, data.weathercode));
            } catch (error) {
                if (cancelled) return;
                console.error('Error fetching weather:', error);
                setAdvice('Live weather unavailable in offline mode.');
                setWeather((prev) => ({ ...prev, temp: 'N/A', conditionText: 'Offline' }));
            }
        };

        fetchWeather();
        return () => { cancelled = true; };
    }, []);

    const getIcon = () => {
        const { conditionCode, isDay } = weather;
        if (conditionCode === 0 || conditionCode === 1) return isDay ? '☀️' : '🌙';
        if (conditionCode === 2) return isDay ? '⛅' : '☁️';
        if (conditionCode === 3) return '☁️';
        if (conditionCode >= 45) return '🌧️';
        return '🌤️';
    };

    return (
        <div className="bg-black/30 backdrop-blur-md border border-white/30 rounded-2xl p-4 text-white shadow-lg w-full max-w-sm animate-fade-in hover:bg-black/40 transition duration-300 transform hover:scale-105">
            <div className="flex justify-between items-start mb-2">
                <div>
                    <h3 className="text-lg font-bold drop-shadow-sm">{weather.location}, EG</h3>
                    <p className="text-xs text-white/80">
                        {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
                    </p>
                </div>
                <div className="text-3xl filter drop-shadow-sm">{getIcon()}</div>
            </div>

            <div className="flex items-center gap-2 mb-3">
                <span className="text-4xl font-bold tracking-tighter drop-shadow-sm">{weather.temp}°C</span>
                <span className="text-sm bg-white/20 text-white px-2.5 py-0.5 rounded-full backdrop-blur-sm">
                    {weather.conditionText}
                </span>
            </div>

            <div className="bg-white/10 p-3 rounded-xl backdrop-blur-sm border border-white/20 shadow-inner">
                <p className="text-sm font-medium leading-relaxed text-white/95">
                    💡 {advice}
                </p>
            </div>
        </div>
    );
};

export default WeatherWidget;
