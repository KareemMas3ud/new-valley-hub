import React from 'react';
import { resolveMediaUrl } from '../services/api';

const HotelCard = ({ hotel }) => {
    const imgSrc = resolveMediaUrl(hotel.image);

    return (
        <div
            className="shadow-md rounded-xl overflow-hidden transition-all duration-300 hover:shadow-xl hover:-translate-y-1 flex flex-col theme-transition"
            style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
            }}
        >
            <div className="h-48 overflow-hidden relative">
                {imgSrc ? (
                    <img
                        src={imgSrc}
                        alt={hotel.name}
                        className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                    />
                ) : (
                    <div
                        className="w-full h-full flex items-center justify-center"
                        style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-muted)' }}
                    >
                        No Image
                    </div>
                )}
                <div
                    className="absolute top-3 right-3 px-2.5 py-1 rounded-full font-bold text-xs shadow"
                    style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                >
                    {hotel.stars} ★
                </div>
            </div>
            <div className="p-5 flex-grow flex flex-col justify-between">
                <div>
                    <h3 className="text-xl font-bold mb-1 font-display" style={{ color: 'var(--text-primary)' }}>
                        {hotel.name}
                    </h3>
                    <p className="text-sm mb-3 line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                        {hotel.description}
                    </p>
                    <div className="text-sm mb-2 flex items-center justify-between" style={{ color: 'var(--text-muted)' }}>
                        <span>
                            Price Tier: <span className="font-bold" style={{ color: 'var(--accent)' }}>{hotel.price_range}</span>
                        </span>
                        {hotel.phone_number && (
                            <span className="text-xs">{hotel.phone_number}</span>
                        )}
                    </div>
                </div>

                <div className="flex gap-2 mt-4">
                    {hotel.google_map_url && (
                        <a
                            href={hotel.google_map_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 text-center border-2 font-bold py-2 px-2 rounded-lg transition-colors duration-200 flex items-center justify-center gap-1.5 hover:opacity-80 text-sm"
                            style={{ borderColor: 'var(--teal)', color: 'var(--teal)' }}
                            title="Get Directions"
                        >
                            <span>📍</span> Directions
                        </a>
                    )}
                    <a
                        href={hotel.booking_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-[2] text-center font-bold py-2.5 px-4 rounded-lg transition-all duration-200 hover:opacity-90 text-sm"
                        style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                    >
                        Book Now ↗
                    </a>
                </div>
            </div>
        </div>
    );
};

export default HotelCard;
