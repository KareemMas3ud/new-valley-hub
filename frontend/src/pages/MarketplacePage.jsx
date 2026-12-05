import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    ShoppingBag,
    Palmtree,
    ShoppingBasket,
    Shirt,
    Leaf,
    AlertTriangle,
    Wheat,
    User,
    Smartphone,
    Globe2,
    Check,
    HeartHandshake,
    Store,
    X,
    MessageCircle,
    ClipboardCopy,
    Sparkles,
    Phone,
} from 'lucide-react';
import { getProducts, resolveMediaUrl } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { localizeRecord } from '../i18n/catalogAr';
import { AmphoraEmblem } from '../components/BrandIcons';

const MARKETPLACE_CATEGORIES = [
    { key: 'all', Icon: ShoppingBag, labelEn: 'All', labelAr: 'الكل' },
    { key: 'dates_honey', Icon: Palmtree, labelEn: 'Dates & Honey', labelAr: 'تمور وعسل' },
    { key: 'pottery', Icon: AmphoraEmblem, labelEn: 'Pottery', labelAr: 'فخار وخزف' },
    { key: 'palm_crafts', Icon: ShoppingBasket, labelEn: 'Palm Crafts', labelAr: 'خوص وجريد' },
    { key: 'textiles_silk', Icon: Shirt, labelEn: 'Textiles & Silk', labelAr: 'منسوجات وحرير' },
    { key: 'oils_herbs', Icon: Leaf, labelEn: 'Oils & Herbs', labelAr: 'زيوت وأعشاب' },
];

const classifyProduct = (product) => {
    const text = `${product?.name || ''} ${product?.description || ''} ${product?.seller_name || ''}`.toLowerCase();
    if (/silk|scarf|kilim|rug|wool|textile|embroider|weaving|حرير|وشاح|كليم|سجاد|منسوج/.test(text)) {
        return 'textiles_silk';
    }
    if (/pottery|ceramic|clay|tagine|pitcher|fakhoura|tafta|فخار|طاجن|خزف/.test(text)) {
        return 'pottery';
    }
    if (/palm|basket|arjoon|jareed|frond|arabesque|lantern|tray|خوص|جريد|عرجون|نخيل/.test(text)) {
        return 'palm_crafts';
    }
    if (/oil|olive|jojoba|herb|mint|halfa|hibiscus|moringa|botanical|زيت|زيتون|جوجوبا|أعشاب|نعناع|كركديه/.test(text)) {
        return 'oils_herbs';
    }
    if (/date|medjool|saidi|molasses|dibs|syrup|honey|apiary|تمر|بلح|عسل|دبس/.test(text)) {
        return 'dates_honey';
    }
    return 'palm_crafts';
};

const toIntlEgyptDigits = (contact) => {
    const digits = String(contact || '').replace(/\D/g, '');
    if (!digits) return '201002458101';
    if (digits.startsWith('20')) return digits;
    if (digits.startsWith('0')) return `20${digits.slice(1)}`;
    return digits;
};

const MarketplacePage = () => {
    const { lang, isRtl, t } = useLanguage();
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Filters & Search
    const [activeCategory, setActiveCategory] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');

    // Multi-Item Artisan Cart Drawer
    const [cart, setCart] = useState([]); // [{ product, quantity }]
    const [cartOpen, setCartOpen] = useState(false);
    const [cartCopied, setCartCopied] = useState(false);

    // Direct Single-Item Order Modal
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [quantity, setQuantity] = useState(1);
    const [buyerName, setBuyerName] = useState('');
    const [buyerPhone, setBuyerPhone] = useState('');
    const [orderConfirmed, setOrderConfirmed] = useState(null);
    const [notifySubscribed, setNotifySubscribed] = useState(false);

    const [reloadTick, setReloadTick] = useState(0);

    const handleRetry = useCallback(() => {
        setLoading(true);
        setError(null);
        setReloadTick((n) => n + 1);
    }, []);

    useEffect(() => {
        let active = true;
        getProducts()
            .then((res) => {
                if (!active) return;
                setProducts(Array.isArray(res.data) ? res.data : []);
                setError(null);
            })
            .catch((err) => {
                if (!active) return;
                console.error('Error fetching products:', err);
                setError(err.message || 'Unable to load products.');
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [reloadTick]);

    const categoryCounts = useMemo(() => {
        const counts = { all: products.length };
        MARKETPLACE_CATEGORIES.forEach((c) => {
            if (c.key !== 'all') counts[c.key] = 0;
        });
        products.forEach((p) => {
            const cat = classifyProduct(p);
            counts[cat] = (counts[cat] || 0) + 1;
        });
        return counts;
    }, [products]);

    const filteredProducts = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return products
            .filter((product) => {
                if (activeCategory !== 'all' && classifyProduct(product) !== activeCategory) {
                    return false;
                }
                if (!q) return true;
                const arProd = localizeRecord(product, 'ar', 'product');
                const haystack = [
                    product.name,
                    product.description,
                    product.seller_name,
                    arProd?.name,
                    arProd?.description,
                    arProd?.seller_name,
                ]
                    .filter(Boolean)
                    .join(' ')
                    .toLowerCase();
                return haystack.includes(q);
            })
            .map((rawProduct) => ({
                raw: rawProduct,
                catKey: classifyProduct(rawProduct),
                localized: localizeRecord(rawProduct, lang, 'product'),
            }));
    }, [products, activeCategory, searchQuery, lang]);

    // Cart Operations
    const addToCart = (product) => {
        setCart((prev) => {
            const existing = prev.find((item) => item.product.id === product.id);
            if (existing) {
                return prev.map((item) =>
                    item.product.id === product.id
                        ? { ...item, quantity: Math.min(20, item.quantity + 1) }
                        : item
                );
            }
            return [...prev, { product, quantity: 1 }];
        });
    };

    const updateCartQty = (productId, delta) => {
        setCart((prev) =>
            prev
                .map((item) =>
                    item.product.id === productId
                        ? { ...item, quantity: Math.min(20, item.quantity + delta) }
                        : item
                )
                .filter((item) => item.quantity > 0)
        );
    };

    const removeFromCart = (productId) => {
        setCart((prev) => prev.filter((item) => item.product.id !== productId));
    };

    const clearCart = () => setCart([]);

    const cartTotalItems = useMemo(
        () => cart.reduce((sum, item) => sum + item.quantity, 0),
        [cart]
    );

    const cartSubtotal = useMemo(
        () => cart.reduce((sum, item) => sum + Number(item.product.price || 0) * item.quantity, 0),
        [cart]
    );

    const cartItemQty = (productId) =>
        cart.find((item) => item.product.id === productId)?.quantity || 0;

    const buildCartSummaryText = useCallback(() => {
        const lines = cart.map((item, idx) => {
            const loc = localizeRecord(item.product, lang, 'product');
            const totalItem = (Number(item.product.price || 0) * item.quantity).toLocaleString();
            return lang === 'ar'
                ? `${idx + 1}. ${item.quantity}× ${loc.name} — ${totalItem} ج.م (${loc.seller_name})`
                : `${idx + 1}. ${item.quantity}x ${loc.name} — EGP ${totalItem} (${loc.seller_name})`;
        });
        return lang === 'ar'
            ? `مرحباً! أرغب في طلب المنتجات التالية مباشرة من حرفيي الوادي الجديد عبر بوابة الوادي الجديد (0% عمولة):\n${lines.join('\n')}\n\nالإجمالي: ${cartSubtotal.toLocaleString()} ج.م`
            : `Hello! I would like to order these New Valley artisan items via New Valley Hub (0% Commission · Direct to Artisans):\n${lines.join('\n')}\n\nTotal: EGP ${cartSubtotal.toLocaleString()}`;
    }, [cart, cartSubtotal, lang]);

    const combinedWhatsAppHref = useMemo(() => {
        if (cart.length === 0) return '#';
        const primaryContact = cart.find((c) => c.product.seller_contact)?.product.seller_contact;
        const intl = toIntlEgyptDigits(primaryContact);
        return `https://wa.me/${intl}?text=${encodeURIComponent(buildCartSummaryText())}`;
    }, [cart, buildCartSummaryText]);

    const handleCopyCartSummary = async () => {
        try {
            await navigator.clipboard.writeText(buildCartSummaryText());
            setCartCopied(true);
            setTimeout(() => setCartCopied(false), 2500);
        } catch {
            // Clipboard blocked
        }
    };

    // Single-Item Order Modal
    const openOrderModal = (product) => {
        setSelectedProduct(product);
        setQuantity(1);
        setOrderConfirmed(null);
    };

    const closeOrderModal = () => {
        setSelectedProduct(null);
        setOrderConfirmed(null);
    };

    const localizedSelectedProduct = useMemo(
        () => (selectedProduct ? localizeRecord(selectedProduct, lang, 'product') : null),
        [selectedProduct, lang]
    );

    const handleConfirmOrder = (e) => {
        e.preventDefault();
        if (!selectedProduct || !localizedSelectedProduct) return;
        const unitPrice = Number(selectedProduct.price || 0);
        const total = unitPrice * quantity;
        const refCode = `NVH-${String(Date.now()).slice(-5)}`;
        setOrderConfirmed({
            refCode,
            productName: localizedSelectedProduct.name,
            quantity,
            total,
            sellerName: localizedSelectedProduct.seller_name,
            sellerContact: selectedProduct.seller_contact,
        });
    };

    const formatWhatsAppHref = (contact, productName, qty, total) => {
        const intl = toIntlEgyptDigits(contact);
        const msg = encodeURIComponent(
            lang === 'ar'
                ? `مرحباً! أود طلب ${qty}× "${productName}" (${total.toLocaleString()} ج.م) عبر بوابة الوادي الجديد.`
                : `Hello! I would like to order ${qty}x "${productName}" (EGP ${total.toLocaleString()}) via New Valley Hub.`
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
                        {t('Loading Artisan Marketplace...', 'جارٍ تحميل سوق الحرفيين...')}
                    </p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="container mx-auto px-4 py-16 max-w-2xl">
                <div
                    className="border-s-4 p-6 rounded-xl shadow-sm"
                    style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--terracotta)',
                        color: 'var(--text-primary)',
                    }}
                >
                    <h3 className="font-bold mb-2 inline-flex items-center gap-2" style={{ color: 'var(--terracotta-warm)' }}>
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>{t('Error Loading Marketplace', 'تعذر تحميل السوق المحلي')}</span>
                    </h3>
                    <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
                        {error}
                    </p>
                    <button
                        type="button"
                        onClick={handleRetry}
                        className="px-5 py-2.5 rounded-full font-bold text-sm cursor-pointer"
                        style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                    >
                        {t('Try Again', 'إعادة المحاولة')}
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen" style={{ backgroundColor: 'var(--bg-primary)' }}>
            {/* Hero Section */}
            <div
                className="relative text-white py-14 px-4 mb-10"
                style={{ background: 'linear-gradient(135deg, #5C3A21, #8C6239)' }}
            >
                <div className="container mx-auto text-center max-w-4xl">
                    <h1 className="text-4xl md:text-5xl font-bold mb-4 inline-flex items-center justify-center gap-3">
                        <ShoppingBag className="w-9 h-9 text-amber-300" />
                        <span>{t('Local Artisan Marketplace', 'سوق الحرفيين المحلي')}</span>
                    </h1>
                    <p className="text-lg md:text-xl text-white/90 max-w-2xl mx-auto">
                        {t(
                            'Support New Valley artisans by purchasing authentic oasis dates, hand-painted pottery, natural silk, and palm-frond crafts directly from local makers.',
                            'ادعم حرفيي وأسر الوادي الجديد بشراء التمور الأصيلة والفخار اليدوي والحرير الطبيعي ومنتجات الجريد والزيوت مباشرة من صانعيها.'
                        )}
                    </p>

                    <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
                        <div className="inline-flex flex-wrap items-center justify-center gap-2 bg-white/15 backdrop-blur-sm border border-amber-300/35 text-white text-xs sm:text-sm font-semibold px-5 py-2.5 rounded-full shadow-lg">
                            <AmphoraEmblem className="w-4 h-4 text-amber-300 shrink-0" />
                            <span>
                                {t(
                                    '0% Commission · 100% Direct to New Valley Artisans (SDG 8)',
                                    '0% عمولة · 100% دعم مباشر لحرفيي الوادي الجديد (SDG 8)'
                                )}
                            </span>
                            <span className="bg-amber-400/25 text-amber-200 text-xs font-bold px-2 py-0.5 rounded-full">
                                SDG 8
                            </span>
                        </div>

                        <button
                            type="button"
                            onClick={() => setCartOpen(true)}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-bold text-xs sm:text-sm shadow-lg transition-transform hover:scale-105 cursor-pointer"
                            style={{ backgroundColor: '#F59E0B', color: '#18130E' }}
                        >
                            <ShoppingBasket className="w-4 h-4" />
                            <span>{t('Artisan Cart', 'سلة الحرفيين')}</span>
                            <span className="px-2 py-0.5 rounded-full bg-[#18130E] text-[#FDE68A] text-xs font-extrabold">
                                {cartTotalItems}
                            </span>
                            {cartSubtotal > 0 && (
                                <span className="hidden sm:inline font-extrabold">
                                    · {lang === 'ar' ? `${cartSubtotal.toLocaleString()} ج.م` : `EGP ${cartSubtotal.toLocaleString()}`}
                                </span>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            <div className="container mx-auto px-4 pb-16 max-w-6xl">
                {products.length > 0 ? (
                    <>
                        {/* Search + Category Filter Pills */}
                        <div className="mb-10 space-y-5">
                            {/* Search Input */}
                            <div className="max-w-xl mx-auto">
                                <div
                                    className="flex items-center rounded-full px-4 py-2.5 border shadow-sm"
                                    style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                                >
                                    <span
                                        className="material-symbols-outlined me-2 text-[20px]"
                                        style={{ color: 'var(--text-muted)' }}
                                    >
                                        search
                                    </span>
                                    <input
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder={t(
                                            'Search dates, silk, pottery, kilim, olive oil, herbs...',
                                            'ابحث عن تمور، حرير، فخار، كليم، زيت زيتون، أعشاب...'
                                        )}
                                        className="w-full bg-transparent outline-none text-base sm:text-sm"
                                        style={{ color: 'var(--text-primary)' }}
                                    />
                                    {searchQuery && (
                                        <button
                                            type="button"
                                            onClick={() => setSearchQuery('')}
                                            aria-label={t('Clear search', 'مسح البحث')}
                                            className="p-1 rounded-full hover:opacity-75 cursor-pointer"
                                            style={{ color: 'var(--text-muted)' }}
                                        >
                                            <span className="material-symbols-outlined text-[18px]">close</span>
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Category Pills */}
                            <div className="flex flex-wrap gap-2.5 justify-center">
                                {MARKETPLACE_CATEGORIES.map((cat) => {
                                    const active = activeCategory === cat.key;
                                    const CatIcon = cat.Icon;
                                    return (
                                        <button
                                            key={cat.key}
                                            type="button"
                                            onClick={() => setActiveCategory(cat.key)}
                                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer border"
                                            style={
                                                active
                                                    ? {
                                                          backgroundColor: 'var(--accent)',
                                                          color: 'var(--on-accent)',
                                                          borderColor: 'var(--accent)',
                                                          boxShadow: '0 2px 8px var(--shadow-strong)',
                                                      }
                                                    : {
                                                          backgroundColor: 'var(--bg-card)',
                                                          color: 'var(--text-primary)',
                                                          borderColor: 'var(--border-color)',
                                                      }
                                            }
                                        >
                                            <CatIcon className="w-4 h-4 shrink-0" />
                                            <span>{lang === 'ar' ? cat.labelAr : cat.labelEn}</span>
                                            <span className="opacity-75">({categoryCounts[cat.key] || 0})</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Products Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                            {filteredProducts.map(({ raw: rawProduct, catKey, localized: product }) => {
                                const catObj = MARKETPLACE_CATEGORIES.find((c) => c.key === catKey);
                                const CatBadgeIcon = catObj?.Icon;
                                const inCartCount = cartItemQty(rawProduct.id);
                                return (
                                    <div
                                        key={rawProduct.id}
                                        className="rounded-2xl shadow-lg overflow-hidden border hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1 flex flex-col"
                                        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                                    >
                                        {/* Product Image */}
                                        <div
                                            className="h-56 relative overflow-hidden"
                                            style={{ backgroundColor: 'var(--bg-secondary)' }}
                                        >
                                            {rawProduct.image ? (
                                                <img
                                                    src={resolveMediaUrl(rawProduct.image)}
                                                    alt={product.name}
                                                    loading="lazy"
                                                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center">
                                                    <Wheat className="w-12 h-12" style={{ color: 'var(--accent)' }} />
                                                </div>
                                            )}
                                            {catObj && CatBadgeIcon && (
                                                <div
                                                    className="absolute top-3 start-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold shadow-md backdrop-blur-sm"
                                                    style={{
                                                        backgroundColor: 'rgba(17, 14, 12, 0.72)',
                                                        color: '#FDE68A',
                                                        border: '1px solid rgba(245, 158, 11, 0.35)',
                                                    }}
                                                >
                                                    <CatBadgeIcon className="w-3.5 h-3.5 text-amber-400" />
                                                    <span>{lang === 'ar' ? catObj.labelAr : catObj.labelEn}</span>
                                                </div>
                                            )}
                                            <div
                                                className="absolute top-3 end-3 px-3 py-1 rounded-full text-xs font-bold shadow-md"
                                                style={{ backgroundColor: 'var(--bg-card)', color: 'var(--accent)' }}
                                            >
                                                {t('Authentic', 'أصيل')}
                                            </div>
                                        </div>

                                        {/* Product Details */}
                                        <div className="p-6 flex flex-col flex-1">
                                            <h3 className="font-bold text-xl mb-2" style={{ color: 'var(--text-primary)' }}>
                                                {product.name}
                                            </h3>
                                            <p
                                                className="text-sm mb-5 line-clamp-3 flex-1"
                                                style={{ color: 'var(--text-secondary)' }}
                                            >
                                                {product.description}
                                            </p>

                                            {/* Price */}
                                            <div className="flex items-baseline justify-between mb-4">
                                                <div className="text-2xl font-extrabold" style={{ color: 'var(--accent)' }}>
                                                    {lang === 'ar'
                                                        ? `${Number(rawProduct.price).toLocaleString()} ج.م`
                                                        : `EGP ${Number(rawProduct.price).toLocaleString()}`}
                                                </div>
                                                <span
                                                    className="text-[11px] font-bold px-2.5 py-0.5 rounded-full"
                                                    style={{ backgroundColor: 'var(--eco-light)', color: 'var(--eco)' }}
                                                >
                                                    {t('0% Fee', 'بدون عمولة')}
                                                </span>
                                            </div>

                                            {/* Dual Actions: Add to Cart + Buy Now */}
                                            <div className="flex gap-2 mb-4">
                                                <button
                                                    type="button"
                                                    onClick={() => addToCart(rawProduct)}
                                                    className="flex-1 py-2.5 px-3 rounded-xl font-bold text-xs sm:text-sm border transition-all cursor-pointer flex items-center justify-center gap-1.5"
                                                    style={
                                                        inCartCount > 0
                                                            ? {
                                                                  backgroundColor: 'var(--accent-hover)',
                                                                  borderColor: 'var(--accent-hover)',
                                                                  color: 'var(--on-accent-hover)',
                                                              }
                                                            : {
                                                                  backgroundColor: 'var(--bg-secondary)',
                                                                  borderColor: 'var(--accent)',
                                                                  color: 'var(--accent)',
                                                              }
                                                    }
                                                >
                                                    <ShoppingBasket className="w-4 h-4 shrink-0" />
                                                    <span>
                                                        {inCartCount > 0
                                                            ? `${t('In Cart', 'في السلة')} (${inCartCount})`
                                                            : t('Add to Cart', 'أضف للسلة')}
                                                    </span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => openOrderModal(rawProduct)}
                                                    className="px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-md transition-all duration-200 hover:opacity-90 cursor-pointer shrink-0"
                                                    style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                                                >
                                                    {t('Buy Now', 'اطلب الآن')}
                                                </button>
                                            </div>

                                            {/* Seller Info */}
                                            <div
                                                className="border-t pt-3 mt-1 space-y-1 text-xs"
                                                style={{
                                                    borderColor: 'var(--border-color)',
                                                    color: 'var(--text-secondary)',
                                                }}
                                            >
                                                <div className="flex items-center gap-2">
                                                    <User className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                                                    <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                                                        {product.seller_name}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <Smartphone className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                                                    <a
                                                        href={`tel:${rawProduct.seller_contact}`}
                                                        className="hover:underline"
                                                        style={{ color: 'var(--accent)' }}
                                                        dir="ltr"
                                                    >
                                                        {rawProduct.seller_contact}
                                                    </a>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {filteredProducts.length === 0 && (
                            <div
                                className="text-center py-14 px-6 rounded-2xl border"
                                style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                            >
                                <AmphoraEmblem className="w-12 h-12 mx-auto mb-3" style={{ color: 'var(--accent)' }} />
                                <h3 className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
                                    {t('No matching artisan products', 'لا توجد منتجات مطابقة لبحثك')}
                                </h3>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setActiveCategory('all');
                                        setSearchQuery('');
                                    }}
                                    className="mt-3 px-6 py-2.5 rounded-full font-bold text-sm cursor-pointer"
                                    style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                                >
                                    {t('Show All Products', 'عرض جميع المنتجات')}
                                </button>
                            </div>
                        )}

                        {/* SDG 8 Impact Banner */}
                        <div
                            className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-5 border rounded-2xl px-8 py-6 text-center sm:text-start shadow-md"
                            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                        >
                            <div
                                className="flex-shrink-0 w-16 h-16 rounded-2xl border flex flex-col items-center justify-center"
                                style={{ backgroundColor: 'rgba(245, 158, 11, 0.14)', borderColor: 'var(--accent)', color: 'var(--accent)' }}
                            >
                                <AmphoraEmblem className="w-7 h-7" />
                                <span className="text-[9px] font-black tracking-widest mt-0.5" style={{ color: 'var(--accent)' }}>
                                    SDG 8
                                </span>
                            </div>
                            <div className="flex-1">
                                <p className="font-bold text-lg leading-snug" style={{ color: 'var(--text-primary)' }}>
                                    {t(
                                        '0% Commission — 100% Direct to New Valley Artisans (SDG 8)',
                                        '0% عمولة — 100% دعم مباشر لحرفيي وأسر الوادي الجديد (SDG 8)'
                                    )}
                                </p>
                                <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
                                    {t(
                                        'Every purchase directly supports UN SDG 8 (Decent Work & Economic Growth) — preserving oasis heritage and channeling 100% of revenue directly to New Valley families.',
                                        'كل عملية شراء تدعم مباشرة الهدف الثامن للتنمية المستدامة (العمل اللائق ونمو الاقتصاد) وتحافظ على التراث الواحاتي وتصل بالكامل إلى الأسر المنتجة.'
                                    )}
                                </p>
                            </div>
                            <div className="flex flex-wrap sm:flex-col gap-2 flex-shrink-0 justify-center">
                                <span
                                    className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full border"
                                    style={{
                                        backgroundColor: 'var(--bg-secondary)',
                                        borderColor: 'var(--border-color)',
                                        color: 'var(--text-primary)',
                                    }}
                                >
                                    <Globe2 className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                                    <span>UN SDG 8</span>
                                </span>
                                <span
                                    className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full border"
                                    style={{
                                        backgroundColor: 'var(--eco-light)',
                                        borderColor: 'var(--eco)',
                                        color: 'var(--eco)',
                                    }}
                                >
                                    <Check className="w-3.5 h-3.5" />
                                    <span>{t('Fair Trade', 'تجارة عادلة')}</span>
                                </span>
                                <span
                                    className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full border"
                                    style={{
                                        backgroundColor: 'var(--bg-secondary)',
                                        borderColor: 'var(--accent)',
                                        color: 'var(--accent)',
                                    }}
                                >
                                    <HeartHandshake className="w-3.5 h-3.5" />
                                    <span>{t('Handmade', 'صناعة يدوية')}</span>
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
                            <Store className="w-14 h-14 mx-auto mb-4" style={{ color: 'var(--accent)' }} />
                            <h3 className="text-2xl font-bold mb-3" style={{ color: 'var(--text-primary)' }}>
                                {t('Marketplace Coming Soon!', 'السوق المحلي قريباً!')}
                            </h3>
                            <p className="mb-6 text-sm" style={{ color: 'var(--text-secondary)' }}>
                                {t(
                                    "We're curating authentic dates, handicrafts, and pottery from local artisans.",
                                    'نقوم بتجهيز أجود التمور والحرف اليدوية والفخار من حرفيي الواحات.'
                                )}
                            </p>
                            <button
                                type="button"
                                onClick={() => setNotifySubscribed(true)}
                                className="inline-flex items-center gap-1.5 px-8 py-3 rounded-full font-bold transition-colors cursor-pointer"
                                style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                            >
                                {notifySubscribed ? (
                                    <>
                                        <Check className="w-4 h-4" />
                                        <span>{t('You’re on the list!', 'تم تسجيلك بنجاح!')}</span>
                                    </>
                                ) : (
                                    t('Notify Me', 'أخبرني عند الإطلاق')
                                )}
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Sticky Bottom-Center Cart Pill when items in cart and drawer closed */}
            {cartTotalItems > 0 && !cartOpen && (
                <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[45]">
                    <button
                        type="button"
                        onClick={() => setCartOpen(true)}
                        className="flex items-center gap-3 px-6 py-3 rounded-full font-bold text-sm shadow-2xl border transition-transform hover:scale-105 cursor-pointer"
                        style={{
                            backgroundColor: 'var(--accent)',
                            color: 'var(--on-accent)',
                            borderColor: 'rgba(253,230,138,0.4)',
                        }}
                    >
                        <ShoppingBasket className="w-5 h-5" />
                        <span>
                            {cartTotalItems} {t(cartTotalItems === 1 ? 'item' : 'items', 'منتج')} ·{' '}
                            {lang === 'ar'
                                ? `${cartSubtotal.toLocaleString()} ج.م`
                                : `EGP ${cartSubtotal.toLocaleString()}`}
                        </span>
                        <span className="underline text-xs">{t('Open Cart', 'افتح السلة')}</span>
                    </button>
                </div>
            )}

            {/* Slide-Out Multi-Item Artisan Cart Drawer */}
            {cartOpen && (
                <div
                    className="fixed inset-0 z-[70] flex"
                    style={{
                        backgroundColor: 'var(--overlay)',
                        backdropFilter: 'blur(4px)',
                        justifyContent: isRtl ? 'flex-start' : 'flex-end',
                    }}
                    onClick={(e) => e.target === e.currentTarget && setCartOpen(false)}
                >
                    <aside
                        className="w-full max-w-md h-full flex flex-col shadow-2xl border-s"
                        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-strong)' }}
                    >
                        {/* Drawer Header */}
                        <div
                            className="px-6 py-4 flex items-center justify-between border-b"
                            style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                        >
                            <div>
                                <h3 className="text-lg font-extrabold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                                    <ShoppingBasket className="w-5 h-5" style={{ color: 'var(--accent)' }} />
                                    <span>{t('Artisan Cart', 'سلة الحرفيين')}</span>
                                    <span
                                        className="text-xs px-2 py-0.5 rounded-full"
                                        style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                                    >
                                        {cartTotalItems}
                                    </span>
                                </h3>
                                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                                    {t('Direct WhatsApp Checkout · No Middlemen', 'طلب مباشر عبر واتساب · بدون وسطاء')}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setCartOpen(false)}
                                aria-label={t('Close cart', 'إغلاق السلة')}
                                className="w-9 h-9 rounded-full flex items-center justify-center hover:opacity-75 cursor-pointer"
                                style={{ backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)' }}
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* SDG 8 Live Impact Counter */}
                        <div
                            className="px-5 py-3.5 border-b"
                            style={{
                                backgroundColor: 'var(--eco-light)',
                                borderColor: 'var(--border-color)',
                            }}
                        >
                            <p className="text-xs font-extrabold flex items-center gap-1.5" style={{ color: 'var(--eco)' }}>
                                <AmphoraEmblem className="w-4 h-4 shrink-0" />
                                <span>
                                    {t(
                                        '0% Commission — 100% Direct to New Valley Artisans (SDG 8)',
                                        '0% عمولة — 100% دعم مباشر لحرفيي الوادي الجديد (SDG 8)'
                                    )}
                                </span>
                            </p>
                            <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                                {cartSubtotal > 0
                                    ? t(
                                          `EGP ${cartSubtotal.toLocaleString()} goes directly to local New Valley families (EGP 0 platform commission).`,
                                          `مبلغ ${cartSubtotal.toLocaleString()} ج.م يذهب بالكامل مباشرة للأسر والحرفيين في الوادي الجديد (0 ج.م عمولة).`
                                      )
                                    : t(
                                          'Add handmade oasis goods to support local workshops directly.',
                                          'أضف منتجات الواحات اليدوية لدعم الورش والأسر المنتجة مباشرة.'
                                      )}
                            </p>
                        </div>

                        {/* Cart Items List */}
                        <div className="flex-1 overflow-y-auto p-5 space-y-3">
                            {cart.length === 0 ? (
                                <div className="text-center py-16">
                                    <ShoppingBag className="w-12 h-12 mx-auto mb-3" style={{ color: 'var(--accent)' }} />
                                    <p className="font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
                                        {t('Your artisan basket is empty', 'سلة المشتريات فارغة')}
                                    </p>
                                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                                        {t(
                                            'Tap "Add to Cart" on any product to combine items into one WhatsApp order.',
                                            'اضغط «أضف للسلة» على أي منتج لتجميع مشترياتك في طلب واتساب واحد.'
                                        )}
                                    </p>
                                </div>
                            ) : (
                                cart.map(({ product: rawItem, quantity: qty }) => {
                                    const itemLoc = localizeRecord(rawItem, lang, 'product');
                                    return (
                                    <div
                                        key={rawItem.id}
                                        className="p-3.5 rounded-xl border flex gap-3 items-center"
                                        style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                                    >
                                        {rawItem.image && (
                                            <img
                                                src={resolveMediaUrl(rawItem.image)}
                                                alt={itemLoc.name}
                                                className="w-16 h-16 rounded-lg object-cover shrink-0"
                                            />
                                        )}
                                        <div className="flex-1 min-w-0">
                                            <h4 className="font-bold text-sm truncate" style={{ color: 'var(--text-primary)' }}>
                                                {itemLoc.name}
                                            </h4>
                                            <p className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                                                {itemLoc.seller_name}
                                            </p>
                                            <p className="text-sm font-extrabold mt-0.5" style={{ color: 'var(--accent)' }}>
                                                {lang === 'ar'
                                                    ? `${(Number(rawItem.price || 0) * qty).toLocaleString()} ج.م`
                                                    : `EGP ${(Number(rawItem.price || 0) * qty).toLocaleString()}`}
                                            </p>
                                        </div>
                                        <div className="flex flex-col items-end gap-1.5">
                                            <div className="flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => updateCartQty(rawItem.id, -1)}
                                                    aria-label={t('Decrease quantity', 'تقليل الكمية')}
                                                    className="w-7 h-7 rounded-full border font-bold text-xs cursor-pointer"
                                                    style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                                                >
                                                    −
                                                </button>
                                                <span className="w-5 text-center font-bold text-xs" style={{ color: 'var(--text-primary)' }}>
                                                    {qty}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => updateCartQty(rawItem.id, 1)}
                                                    aria-label={t('Increase quantity', 'زيادة الكمية')}
                                                    className="w-7 h-7 rounded-full border font-bold text-xs cursor-pointer"
                                                    style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                                                >
                                                    +
                                                </button>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => removeFromCart(rawItem.id)}
                                                className="text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                                            >
                                                {t('Remove', 'حذف')}
                                            </button>
                                        </div>
                                    </div>
                                    );
                                })
                            )}
                        </div>

                        {/* Cart Footer */}
                        {cart.length > 0 && (
                            <div
                                className="p-5 border-t space-y-3"
                                style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                            >
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-bold" style={{ color: 'var(--text-secondary)' }}>
                                        {t('Direct Artisan Subtotal', 'الإجمالي المباشر للحرفيين')}
                                    </span>
                                    <span className="text-2xl font-extrabold" style={{ color: 'var(--accent)' }}>
                                        {lang === 'ar'
                                            ? `${cartSubtotal.toLocaleString()} ج.م`
                                            : `EGP ${cartSubtotal.toLocaleString()}`}
                                    </span>
                                </div>

                                <a
                                    href={combinedWhatsAppHref}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-full py-3 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-opacity hover:opacity-90"
                                    style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                                >
                                    <MessageCircle className="w-4 h-4" />
                                    <span>{t('Send Combined WhatsApp Order', 'إرسال الطلب المجمع عبر واتساب')}</span>
                                </a>

                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={handleCopyCartSummary}
                                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl font-bold text-xs border cursor-pointer"
                                        style={{
                                            backgroundColor: 'var(--bg-card)',
                                            borderColor: 'var(--border-color)',
                                            color: 'var(--text-primary)',
                                        }}
                                    >
                                        {cartCopied ? (
                                            <>
                                                <Check className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                                                <span>{t('Summary Copied', 'تم نسخ الملخص')}</span>
                                            </>
                                        ) : (
                                            <>
                                                <ClipboardCopy className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                                                <span>{t('Copy Order', 'نسخ الطلب')}</span>
                                            </>
                                        )}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={clearCart}
                                        className="py-2 px-4 rounded-xl font-bold text-xs border cursor-pointer text-red-600 dark:text-red-400 border-red-500/30 hover:bg-red-500/10"
                                    >
                                        {t('Clear', 'تفريغ')}
                                    </button>
                                </div>
                            </div>
                        )}
                    </aside>
                </div>
            )}

            {/* Direct Single-Item Order Modal */}
            {selectedProduct && localizedSelectedProduct && (
                <div
                    className="fixed inset-0 z-[70] flex items-center justify-center p-4"
                    style={{ backgroundColor: 'var(--overlay)', backdropFilter: 'blur(6px)' }}
                    onClick={(e) => e.target === e.currentTarget && closeOrderModal()}
                >
                    <div
                        className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl shadow-2xl border"
                        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-strong)' }}
                    >
                        <div
                            className="px-6 py-4 flex items-center justify-between border-b sticky top-0 z-10"
                            style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                        >
                            <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                                {orderConfirmed
                                    ? t('Order Request Confirmed', 'تم تأكيد طلبك')
                                    : t('Direct Artisan Order', 'طلب مباشر من الحرفي')}
                            </h3>
                            <button
                                type="button"
                                onClick={closeOrderModal}
                                aria-label={t('Close order modal', 'إغلاق نافذة الطلب')}
                                className="w-8 h-8 rounded-full flex items-center justify-center hover:opacity-70 cursor-pointer"
                                style={{ color: 'var(--text-muted)' }}
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="p-6">
                            {orderConfirmed ? (
                                <div className="text-center space-y-4">
                                    <div
                                        className="w-14 h-14 mx-auto rounded-2xl flex items-center justify-center"
                                        style={{ backgroundColor: 'rgba(245, 158, 11, 0.16)', color: 'var(--accent)' }}
                                    >
                                        <Sparkles className="w-7 h-7" />
                                    </div>
                                    <h4 className="text-xl font-extrabold" style={{ color: 'var(--text-primary)' }}>
                                        {t(
                                            `Thank you${buyerName ? `, ${buyerName}` : ''}!`,
                                            `شكراً لك${buyerName ? `، ${buyerName}` : ''}!`
                                        )}
                                    </h4>
                                    <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                                        {t('Your order reference is', 'رقم مرجع طلبك هو')}{' '}
                                        <strong className="font-mono" style={{ color: 'var(--accent)' }}>
                                            {orderConfirmed.refCode}
                                        </strong>{' '}
                                        — <strong>{orderConfirmed.quantity}× {orderConfirmed.productName}</strong>{' '}
                                        (
                                        <strong>
                                            {lang === 'ar'
                                                ? `${orderConfirmed.total.toLocaleString()} ج.م`
                                                : `EGP ${orderConfirmed.total.toLocaleString()}`}
                                        </strong>
                                        ).
                                    </p>
                                    <div
                                        className="rounded-xl p-4 border text-start text-xs space-y-1"
                                        style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                                    >
                                        <p style={{ color: 'var(--text-primary)' }}>
                                            <strong>{t('Artisan / Seller:', 'الحرفي / البائع:')}</strong>{' '}
                                            {orderConfirmed.sellerName}
                                        </p>
                                        <p style={{ color: 'var(--text-secondary)' }}>
                                            <strong>{t('Direct Phone:', 'الهاتف المباشر:')}</strong>{' '}
                                            <span dir="ltr">{orderConfirmed.sellerContact}</span>
                                        </p>
                                        <p className="font-semibold pt-1 inline-flex items-center gap-1" style={{ color: 'var(--eco)' }}>
                                            <Check className="w-3.5 h-3.5" />
                                            <span>{t('0% Commission — 100% goes to the artisan', '0% عمولة — المبلغ بالكامل يصل للحرفي')}</span>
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
                                            className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-bold text-sm text-center"
                                            style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                                        >
                                            <MessageCircle className="w-4 h-4" />
                                            <span>{t('Message via WhatsApp', 'تواصل عبر واتساب')}</span>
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
                                            {t('Done', 'تم')}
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
                                                alt={localizedSelectedProduct.name}
                                                className="w-16 h-16 rounded-lg object-cover shrink-0"
                                            />
                                        )}
                                        <div className="min-w-0 flex-1">
                                            <h4 className="font-bold text-base truncate" style={{ color: 'var(--text-primary)' }}>
                                                {localizedSelectedProduct.name}
                                            </h4>
                                            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                                                {t('Sold by', 'بواسطة')} {localizedSelectedProduct.seller_name}
                                            </p>
                                            <p className="text-sm font-extrabold mt-0.5" style={{ color: 'var(--accent)' }}>
                                                {lang === 'ar'
                                                    ? `${Number(selectedProduct.price).toLocaleString()} ج.م / قطعة`
                                                    : `EGP ${Number(selectedProduct.price).toLocaleString()} each`}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Quantity */}
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                                            {t('Quantity', 'الكمية')}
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
                                                {t('Your Name', 'الاسم الكامل')}
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                value={buyerName}
                                                onChange={(e) => setBuyerName(e.target.value)}
                                                placeholder={t('Full name', 'الاسم الكامل')}
                                                className="w-full px-3 py-2 rounded-lg border text-base sm:text-sm focus:outline-none"
                                                style={{
                                                    backgroundColor: 'var(--bg-secondary)',
                                                    borderColor: 'var(--border-color)',
                                                    color: 'var(--text-primary)',
                                                }}
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold mb-1" style={{ color: 'var(--text-secondary)' }}>
                                                {t('Phone Number', 'رقم الهاتف')}
                                            </label>
                                            <input
                                                type="tel"
                                                required
                                                value={buyerPhone}
                                                onChange={(e) => setBuyerPhone(e.target.value)}
                                                placeholder="010xxxxxxxx"
                                                className="w-full px-3 py-2 rounded-lg border text-base sm:text-sm focus:outline-none"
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
                                            {t('Estimated Total', 'الإجمالي التقديري')}
                                        </span>
                                        <span className="text-2xl font-extrabold" style={{ color: 'var(--accent)' }}>
                                            {lang === 'ar'
                                                ? `${(Number(selectedProduct.price || 0) * quantity).toLocaleString()} ج.م`
                                                : `EGP ${(Number(selectedProduct.price || 0) * quantity).toLocaleString()}`}
                                        </span>
                                    </div>

                                    <div className="flex flex-wrap gap-3">
                                        <button
                                            type="submit"
                                            className="flex-1 py-3 rounded-xl font-bold text-sm shadow-md cursor-pointer"
                                            style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                                        >
                                            {t('Confirm Order Request', 'تأكيد طلب الشراء')}
                                        </button>
                                        <a
                                            href={`tel:${selectedProduct.seller_contact}`}
                                            className="inline-flex items-center justify-center gap-1.5 py-3 px-4 rounded-xl font-bold text-sm border text-center"
                                            style={{
                                                backgroundColor: 'var(--bg-secondary)',
                                                borderColor: 'var(--border-color)',
                                                color: 'var(--text-primary)',
                                            }}
                                        >
                                            <Phone className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                                            <span>{t('Call Seller', 'اتصل بالبائع')}</span>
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
