import React, { useEffect, useState } from 'react';
import { getProducts, resolveMediaUrl } from '../services/api';

const MarketplacePage = () => {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [quantity, setQuantity] = useState(1);
    const [buyerName, setBuyerName] = useState('');
    const [buyerPhone, setBuyerPhone] = useState('');
    const [orderConfirmed, setOrderConfirmed] = useState(null);
    const [notifySubscribed, setNotifySubscribed] = useState(false);

    useEffect(() => {
        getProducts()
            .then((res) => {
                setProducts(res.data || []);
                setLoading(false);
            })
            .catch((err) => {
                console.error('Error fetching products:', err);
                setError(err.message || 'Unable to load products.');
                setLoading(false);
            });
    }, []);

    const openOrderModal = (product) => {
        setSelectedProduct(product);
        setQuantity(1);
        setOrderConfirmed(null);
    };

    const closeOrderModal = () => {
        setSelectedProduct(null);
        setOrderConfirmed(null);
    };

    const handleConfirmOrder = (e) => {
        e.preventDefault();
        if (!selectedProduct) return;
        const unitPrice = Number(selectedProduct.price || 0);
        const total = unitPrice * quantity;
        const refCode = `NVH-${String(Date.now()).slice(-5)}`;
        setOrderConfirmed({
            refCode,
            productName: selectedProduct.name,
            quantity,
            total,
            sellerName: selectedProduct.seller_name,
            sellerContact: selectedProduct.seller_contact,
        });
    };

    const formatWhatsAppHref = (contact, productName, qty, total) => {
        const digits = String(contact || '').replace(/\D/g, '');
        const intl = digits.startsWith('0') ? `20${digits.slice(1)}` : digits;
        const msg = encodeURIComponent(
            `Hello! I would like to order ${qty}x "${productName}" (EGP ${total.toLocaleString()}) via New Valley Hub.`
        );
        return `https://wa.me/${intl}?text=${msg}`;
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-[70vh]" style={{ backgroundColor: 'var(--bg-primary)' }}>
                <div className="text-center">
                    <div
                        className="animate-spin rounded-full h-14 w-14 border-4 border-t-transparent mx-auto mb-4"
                        style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }}
                    />
                    <p className="font-semibold" style={{ color: 'var(--text-secondary)' }}>
                        Loading Marketplace...
                    </p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="container mx-auto px-4 py-16">
                <div
                    className="border-l-4 p-6 rounded-xl"
                    style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--terracotta)',
                        color: 'var(--text-primary)',
                    }}
                >
                    <h3 className="font-bold mb-2" style={{ color: 'var(--terracotta)' }}>
                        ⚠️ Error Loading Marketplace
                    </h3>
                    <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{error}</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen" style={{ backgroundColor: 'var(--bg-primary)' }}>
            {/* Hero Section */}
            <div
                className="relative text-white py-16 px-4 mb-12"
                style={{ background: 'linear-gradient(135deg, #5C3A21, #8C6239)' }}
            >
                <div className="container mx-auto text-center max-w-4xl">
                    <h1 className="text-4xl md:text-5xl font-bold mb-4">🛍️ Local Marketplace</h1>
                    <p className="text-lg md:text-xl text-white/90 max-w-2xl mx-auto">
                        Support New Valley artisans by purchasing authentic Siwi dates, hand-painted pottery, and palm-frond crafts directly from local makers.
                    </p>

                    <div className="inline-flex flex-wrap items-center justify-center gap-2 mt-6 bg-white/15 backdrop-blur-sm border border-white/25 text-white text-xs sm:text-sm font-semibold px-5 py-2.5 rounded-full shadow-lg">
                        <span className="text-base">🏺</span>
                        <span>Empowering Local Artisans · SDG 8: Decent Work &amp; Economic Growth</span>
                        <span className="bg-white/25 text-white text-xs font-bold px-2 py-0.5 rounded-full">SDG 8</span>
                    </div>
                </div>
            </div>

            <div className="container mx-auto px-4 pb-16 max-w-6xl">
                {products.length > 0 ? (
                    <>
                        {/* Products Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                            {products.map((product) => (
                                <div
                                    key={product.id}
                                    className="rounded-2xl shadow-lg overflow-hidden border hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1 flex flex-col"
                                    style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                                >
                                    {/* Product Image */}
                                    <div
                                        className="h-60 relative overflow-hidden"
                                        style={{ backgroundColor: 'var(--bg-secondary)' }}
                                    >
                                        {product.image ? (
                                            <img
                                                src={resolveMediaUrl(product.image)}
                                                alt={product.name}
                                                className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center">
                                                <span className="text-6xl">🌾</span>
                                            </div>
                                        )}
                                        <div
                                            className="absolute top-3.5 right-3.5 px-3 py-1 rounded-full text-xs font-bold shadow-md"
                                            style={{ backgroundColor: 'var(--bg-card)', color: 'var(--accent)' }}
                                        >
                                            Authentic
                                        </div>
                                    </div>

                                    {/* Product Details */}
                                    <div className="p-6 flex flex-col flex-1">
                                        <h3 className="font-bold text-xl mb-2" style={{ color: 'var(--text-primary)' }}>
                                            {product.name}
                                        </h3>
                                        <p className="text-sm mb-5 line-clamp-2 flex-1" style={{ color: 'var(--text-secondary)' }}>
                                            {product.description}
                                        </p>

                                        {/* Price and Action */}
                                        <div className="flex justify-between items-center mb-4 gap-3">
                                            <div className="text-2xl font-extrabold" style={{ color: 'var(--accent)' }}>
                                                EGP {Number(product.price).toLocaleString()}
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => openOrderModal(product)}
                                                className="px-5 py-2.5 rounded-full font-bold text-sm shadow-md transition-all duration-200 hover:scale-105 cursor-pointer"
                                                style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                                            >
                                                Buy Now
                                            </button>
                                        </div>

                                        {/* Seller Info */}
                                        <div
                                            className="border-t pt-3 mt-1 space-y-1 text-xs"
                                            style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
                                        >
                                            <div className="flex items-center gap-2">
                                                <span>👤</span>
                                                <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                                                    {product.seller_name}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <span>📱</span>
                                                <a
                                                    href={`tel:${product.seller_contact}`}
                                                    className="hover:underline"
                                                    style={{ color: 'var(--accent)' }}
                                                >
                                                    {product.seller_contact}
                                                </a>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* SDG 8 Impact Banner */}
                        <div
                            className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-5 border rounded-2xl px-8 py-6 text-center sm:text-left shadow-md"
                            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                        >
                            <div
                                className="flex-shrink-0 w-16 h-16 rounded-2xl border flex flex-col items-center justify-center"
                                style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--accent)' }}
                            >
                                <span className="text-2xl leading-none">🏺</span>
                                <span className="text-[9px] font-black tracking-widest mt-0.5" style={{ color: 'var(--accent)' }}>
                                    SDG 8
                                </span>
                            </div>
                            <div className="flex-1">
                                <p className="font-bold text-lg leading-snug" style={{ color: 'var(--text-primary)' }}>
                                    Empowering Local Artisans &amp; Supporting Decent Work
                                </p>
                                <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
                                    Every purchase directly supports <strong style={{ color: 'var(--text-primary)' }}>UN SDG 8</strong>: Decent Work &amp; Economic Growth — preserving oasis heritage and channeling income directly to New Valley families.
                                </p>
                            </div>
                            <div className="flex flex-wrap sm:flex-col gap-2 flex-shrink-0 justify-center">
                                <span
                                    className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-full border"
                                    style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                                >
                                    🌍 UN SDG 8
                                </span>
                                <span
                                    className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-full border"
                                    style={{ backgroundColor: 'rgba(26, 122, 110, 0.14)', borderColor: 'var(--teal)', color: 'var(--teal)' }}
                                >
                                    ✓ Fair Trade
                                </span>
                                <span
                                    className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-full border"
                                    style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--accent)', color: 'var(--accent)' }}
                                >
                                    🤲 Handmade
                                </span>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="text-center py-20">
                        <div
                            className="rounded-2xl shadow-xl p-12 max-w-md mx-auto border"
                            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                        >
                            <div className="text-6xl mb-4">🏪</div>
                            <h3 className="text-2xl font-bold mb-3" style={{ color: 'var(--text-primary)' }}>
                                Marketplace Coming Soon!
                            </h3>
                            <p className="mb-6 text-sm" style={{ color: 'var(--text-secondary)' }}>
                                We&apos;re curating authentic dates, handicrafts, and pottery from local artisans.
                            </p>
                            <button
                                type="button"
                                onClick={() => setNotifySubscribed(true)}
                                className="px-8 py-3 rounded-full font-bold transition-colors cursor-pointer"
                                style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                            >
                                {notifySubscribed ? '✓ You’re on the list!' : 'Notify Me'}
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Interactive Order / Contact Seller Modal */}
            {selectedProduct && (
                <div
                    className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
                    style={{ backgroundColor: 'var(--overlay)', backdropFilter: 'blur(6px)' }}
                    onClick={(e) => e.target === e.currentTarget && closeOrderModal()}
                >
                    <div
                        className="relative w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden border"
                        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-strong)' }}
                    >
                        <div
                            className="px-6 py-4 flex items-center justify-between border-b"
                            style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                        >
                            <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                                {orderConfirmed ? 'Order Request Confirmed' : 'Direct Artisan Order'}
                            </h3>
                            <button
                                type="button"
                                onClick={closeOrderModal}
                                aria-label="Close order modal"
                                className="text-xl hover:opacity-70 cursor-pointer"
                                style={{ color: 'var(--text-muted)' }}
                            >
                                ✕
                            </button>
                        </div>

                        <div className="p-6">
                            {orderConfirmed ? (
                                <div className="text-center space-y-4">
                                    <div className="text-5xl">🎉</div>
                                    <h4 className="text-xl font-extrabold" style={{ color: 'var(--text-primary)' }}>
                                        Thank you{buyerName ? `, ${buyerName}` : ''}!
                                    </h4>
                                    <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                                        Your order reference is{' '}
                                        <strong className="font-mono" style={{ color: 'var(--accent)' }}>
                                            {orderConfirmed.refCode}
                                        </strong>{' '}
                                        for <strong>{orderConfirmed.quantity}× {orderConfirmed.productName}</strong>{' '}
                                        (<strong>EGP {orderConfirmed.total.toLocaleString()}</strong>).
                                    </p>
                                    <div
                                        className="rounded-xl p-4 border text-left text-xs space-y-1"
                                        style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                                    >
                                        <p style={{ color: 'var(--text-primary)' }}>
                                            <strong>Artisan / Seller:</strong> {orderConfirmed.sellerName}
                                        </p>
                                        <p style={{ color: 'var(--text-secondary)' }}>
                                            <strong>Direct Phone:</strong> {orderConfirmed.sellerContact}
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap gap-3 pt-2">
                                        <a
                                            href={formatWhatsAppHref(
                                                orderConfirmed.sellerContact,
                                                orderConfirmed.productName,
                                                orderConfirmed.quantity,
                                                orderConfirmed.total
                                            )}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex-1 py-2.5 px-4 rounded-xl font-bold text-sm text-center"
                                            style={{ backgroundColor: 'var(--teal)', color: 'var(--on-teal)' }}
                                        >
                                            💬 Message via WhatsApp
                                        </a>
                                        <button
                                            type="button"
                                            onClick={closeOrderModal}
                                            className="flex-1 py-2.5 px-4 rounded-xl font-bold text-sm border cursor-pointer"
                                            style={{
                                                backgroundColor: 'var(--bg-secondary)',
                                                borderColor: 'var(--border-color)',
                                                color: 'var(--text-primary)',
                                            }}
                                        >
                                            Done
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <form onSubmit={handleConfirmOrder} className="space-y-5">
                                    {/* Product Summary */}
                                    <div
                                        className="flex items-center gap-4 p-3 rounded-xl border"
                                        style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                                    >
                                        {selectedProduct.image && (
                                            <img
                                                src={resolveMediaUrl(selectedProduct.image)}
                                                alt={selectedProduct.name}
                                                className="w-16 h-16 rounded-lg object-cover shrink-0"
                                            />
                                        )}
                                        <div className="min-w-0 flex-1">
                                            <h4 className="font-bold text-base truncate" style={{ color: 'var(--text-primary)' }}>
                                                {selectedProduct.name}
                                            </h4>
                                            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                                                Sold by {selectedProduct.seller_name}
                                            </p>
                                            <p className="text-sm font-extrabold mt-0.5" style={{ color: 'var(--accent)' }}>
                                                EGP {Number(selectedProduct.price).toLocaleString()} each
                                            </p>
                                        </div>
                                    </div>

                                    {/* Quantity */}
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                                            Quantity
                                        </span>
                                        <div className="flex items-center gap-3">
                                            <button
                                                type="button"
                                                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                                                className="w-8 h-8 rounded-full border font-bold cursor-pointer"
                                                style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                                            >
                                                −
                                            </button>
                                            <span className="w-6 text-center font-bold" style={{ color: 'var(--text-primary)' }}>
                                                {quantity}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                                                className="w-8 h-8 rounded-full border font-bold cursor-pointer"
                                                style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                                            >
                                                +
                                            </button>
                                        </div>
                                    </div>

                                    {/* Contact Details */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-xs font-bold mb-1" style={{ color: 'var(--text-secondary)' }}>
                                                Your Name
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                value={buyerName}
                                                onChange={(e) => setBuyerName(e.target.value)}
                                                placeholder="Full name"
                                                className="w-full px-3 py-2 rounded-lg border text-sm focus:outline-none"
                                                style={{
                                                    backgroundColor: 'var(--bg-secondary)',
                                                    borderColor: 'var(--border-color)',
                                                    color: 'var(--text-primary)',
                                                }}
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold mb-1" style={{ color: 'var(--text-secondary)' }}>
                                                Phone Number
                                            </label>
                                            <input
                                                type="tel"
                                                required
                                                value={buyerPhone}
                                                onChange={(e) => setBuyerPhone(e.target.value)}
                                                placeholder="010xxxxxxxx"
                                                className="w-full px-3 py-2 rounded-lg border text-sm focus:outline-none"
                                                style={{
                                                    backgroundColor: 'var(--bg-secondary)',
                                                    borderColor: 'var(--border-color)',
                                                    color: 'var(--text-primary)',
                                                }}
                                            />
                                        </div>
                                    </div>

                                    {/* Subtotal */}
                                    <div
                                        className="flex items-center justify-between pt-3 border-t"
                                        style={{ borderColor: 'var(--border-color)' }}
                                    >
                                        <span className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>
                                            Estimated Total
                                        </span>
                                        <span className="text-2xl font-extrabold" style={{ color: 'var(--accent)' }}>
                                            EGP {(Number(selectedProduct.price || 0) * quantity).toLocaleString()}
                                        </span>
                                    </div>

                                    <div className="flex flex-wrap gap-3">
                                        <button
                                            type="submit"
                                            className="flex-1 py-3 rounded-xl font-bold text-sm shadow-md cursor-pointer"
                                            style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                                        >
                                            Confirm Order Request
                                        </button>
                                        <a
                                            href={`tel:${selectedProduct.seller_contact}`}
                                            className="py-3 px-4 rounded-xl font-bold text-sm border text-center"
                                            style={{
                                                backgroundColor: 'var(--bg-secondary)',
                                                borderColor: 'var(--border-color)',
                                                color: 'var(--text-primary)',
                                            }}
                                        >
                                            📞 Call Seller
                                        </a>
                                    </div>
                                </form>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MarketplacePage;
