import React, { useEffect, useState } from 'react';
import { getHotels } from '../services/api';
import HotelCard from '../components/HotelCard';

const HotelsPage = () => {
    const [hotels, setHotels] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        getHotels()
            .then((res) => {
                setHotels(res.data || []);
                setLoading(false);
            })
            .catch((err) => {
                console.error('Error fetching hotels:', err);
                setLoading(false);
            });
    }, []);

    if (loading) {
        return (
            <div className="min-h-[70vh] flex items-center justify-center" style={{ backgroundColor: 'var(--bg-primary)' }}>
                <div className="text-center">
                    <div
                        className="animate-spin rounded-full h-14 w-14 border-4 border-t-transparent mx-auto mb-4"
                        style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }}
                    />
                    <p className="font-semibold" style={{ color: 'var(--text-secondary)' }}>
                        Loading Hotels &amp; Eco-Lodges...
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen py-10 px-4 sm:px-8" style={{ backgroundColor: 'var(--bg-primary)' }}>
            <div className="container mx-auto max-w-6xl">
                <div className="text-center mb-10">
                    <h1 className="text-3xl md:text-4xl font-bold mb-3" style={{ color: 'var(--text-primary)' }}>
                        Stay in Comfort
                    </h1>
                    <p className="max-w-2xl mx-auto text-sm md:text-base" style={{ color: 'var(--text-secondary)' }}>
                        Curated eco-lodges, desert resorts, and traditional oasis stays across Kharga, Dakhla, and Farafra.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {hotels.map((hotel) => (
                        <HotelCard key={hotel.id} hotel={hotel} />
                    ))}
                </div>

                {hotels.length === 0 && (
                    <div className="text-center mt-10" style={{ color: 'var(--text-muted)' }}>
                        No hotels found.
                    </div>
                )}
            </div>
        </div>
    );
};

export default HotelsPage;
