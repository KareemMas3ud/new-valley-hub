import React, { useEffect, useState } from 'react';
import { getServiceHierarchy, getServices, getServicesByParent } from '../services/api';

const PARENT_ICONS = {
    'dining-restaurants': '🍽️',
    medical: '🏥',
    emergency: '🚨',
    'general-services': '🏢',
};

const ServicesPage = () => {
    const [hierarchy, setHierarchy] = useState([]);
    const [services, setServices] = useState([]);
    const [totalServicesCount, setTotalServicesCount] = useState(0);
    const [selectedParent, setSelectedParent] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        Promise.all([getServiceHierarchy(), getServices()])
            .then(([hierRes, svcRes]) => {
                setHierarchy(hierRes.data || []);
                const list = svcRes.data || [];
                setServices(list);
                setTotalServicesCount(list.length);
            })
            .catch((err) => console.error('Error fetching services:', err))
            .finally(() => setLoading(false));
    }, []);

    const filterByParent = (parentSlug) => {
        setSelectedParent(parentSlug);
        const request = parentSlug ? getServicesByParent(parentSlug) : getServices();
        request
            .then((res) => setServices(res.data || []))
            .catch((err) => console.error('Error filtering services:', err));
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-[70vh]" style={{ backgroundColor: 'var(--bg-primary)' }}>
                <div className="text-center">
                    <div
                        className="animate-spin rounded-full h-14 w-14 border-4 border-t-transparent mx-auto mb-4"
                        style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }}
                    />
                    <p style={{ color: 'var(--text-secondary)' }}>Loading Services...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen" style={{ backgroundColor: 'var(--bg-primary)' }}>
            {/* Hero Section */}
            <div className="text-white py-16 px-4" style={{ background: 'linear-gradient(135deg, #5C3A21, #8C6239)' }}>
                <div className="container mx-auto text-center max-w-4xl">
                    <h1 className="text-4xl md:text-5xl font-bold mb-4">⚙️ Essential Services</h1>
                    <p className="text-lg md:text-xl max-w-2xl mx-auto text-white/90">
                        Emergency numbers, hospitals, restaurants, pharmacies, and visitor facilities across New Valley.
                    </p>
                </div>
            </div>

            <div className="container mx-auto px-4 py-12 max-w-6xl">
                {/* Category Filter Tabs — 5 columns evenly aligned on desktop */}
                <div className="mb-12">
                    <h2 className="text-2xl font-bold mb-6 text-center" style={{ color: 'var(--text-primary)' }}>
                        Browse by Category
                    </h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                        <button
                            type="button"
                            onClick={() => filterByParent(null)}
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
                            <div className="text-3xl mb-2">🌍</div>
                            <div className="font-bold text-sm">All Services</div>
                            <div className="text-xs opacity-80 mt-0.5">{totalServicesCount} total</div>
                        </button>

                        {hierarchy.map((parent) => {
                            const isActive = selectedParent === parent.slug;
                            return (
                                <button
                                    key={parent.id}
                                    type="button"
                                    onClick={() => filterByParent(parent.slug)}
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
                                    <div className="text-3xl mb-2">{PARENT_ICONS[parent.slug] || '📍'}</div>
                                    <div className="font-bold text-sm">{parent.name}</div>
                                    <div className="text-xs opacity-80 mt-0.5">{parent.total_services} services</div>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Services Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {services.map((service) => (
                        <div
                            key={service.id}
                            className="rounded-2xl shadow-md overflow-hidden hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 border"
                            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                        >
                            <div className="p-6">
                                {/* Category & Priority Badges */}
                                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                                    <span
                                        className="text-xs px-3 py-1 rounded-full font-bold uppercase tracking-wide"
                                        style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--accent)' }}
                                    >
                                        {service.category_name}
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                        {service.is_emergency && (
                                            <span
                                                className="text-[11px] px-2.5 py-1 rounded-full font-bold"
                                                style={{ backgroundColor: 'var(--terracotta)', color: 'var(--on-terracotta)' }}
                                            >
                                                🚨 EMERGENCY
                                            </span>
                                        )}
                                        {service.is_24_hours && (
                                            <span
                                                className="text-[11px] px-2.5 py-1 rounded-full font-bold"
                                                style={{ backgroundColor: 'var(--teal)', color: 'var(--on-teal)' }}
                                            >
                                                24/7
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <h3 className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
                                    {service.name}
                                </h3>
                                <p className="text-sm mb-4 line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                                    {service.description}
                                </p>

                                {/* Contact Info */}
                                <div className="space-y-2 text-sm">
                                    {service.phone_number && (
                                        <div className="flex items-center" style={{ color: 'var(--text-primary)' }}>
                                            <span className="mr-2">📞</span>
                                            <a
                                                href={`tel:${service.phone_number}`}
                                                className="font-semibold hover:underline"
                                                style={{ color: 'var(--accent)' }}
                                            >
                                                {service.phone_number}
                                            </a>
                                        </div>
                                    )}
                                    {service.address && (
                                        <div className="flex items-start" style={{ color: 'var(--text-secondary)' }}>
                                            <span className="mr-2">📍</span>
                                            <span className="flex-1">{service.address}</span>
                                        </div>
                                    )}
                                    {service.website && (
                                        <div className="flex items-center">
                                            <span className="mr-2">🌐</span>
                                            <a
                                                href={service.website}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="hover:underline truncate font-semibold"
                                                style={{ color: 'var(--accent)' }}
                                            >
                                                Visit Website
                                            </a>
                                        </div>
                                    )}
                                </div>

                                {service.opening_time && service.closing_time && (
                                    <div className="mt-4 pt-3 border-t" style={{ borderColor: 'var(--border-color)' }}>
                                        <div className="flex items-center text-xs" style={{ color: 'var(--text-muted)' }}>
                                            <span className="mr-2">🕐</span>
                                            <span>
                                                {String(service.opening_time).slice(0, 5)} – {String(service.closing_time).slice(0, 5)}
                                            </span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>

                {services.length === 0 && (
                    <div className="text-center py-16">
                        <div className="text-6xl mb-4">🔍</div>
                        <h3 className="text-2xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
                            No Services Found
                        </h3>
                        <p style={{ color: 'var(--text-secondary)' }}>Try selecting a different category.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ServicesPage;
