import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import LoginModal from './LoginModal';
import logo from '../assets/Logo.png';

const NAV_CATEGORIES = [
    {
        id: 'explore',
        titleKey: 'nav.explore',
        links: [
            { path: '/attractions', labelKey: 'nav.attractions' },
            { path: '/map', labelKey: 'nav.map' },
            { path: '/hotels', labelKey: 'nav.hotels' },
        ],
    },
    {
        id: 'discover',
        titleKey: 'nav.discover',
        links: [
            { path: '/museum', labelKey: 'nav.museum' },
            { path: '/souvenir', labelKey: 'nav.souvenir' },
            { path: '/marketplace', labelKey: 'nav.marketplace' },
        ],
    },
    {
        id: 'more',
        titleKey: 'nav.more',
        links: [
            { path: '/services', labelKey: 'nav.services' },
            { path: '/contact', labelKey: 'nav.contact' },
        ],
    },
];

const Navbar = () => {
    const [isScrolled, setIsScrolled] = useState(false);
    const [deferredPrompt, setDeferredPrompt] = useState(null);
    const [showInstallBtn, setShowInstallBtn] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [showLoginModal, setShowLoginModal] = useState(false);
    const [openCategory, setOpenCategory] = useState(null);
    const { user, logout } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const { lang, toggleLang, t } = useLanguage();
    const location = useLocation();

    const closeMenus = () => {
        setIsMobileMenuOpen(false);
        setOpenCategory(null);
    };

    useEffect(() => {
        const handleScroll = () => setIsScrolled(window.scrollY > 50);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useEffect(() => {
        const handleBeforeInstallPrompt = (e) => {
            e.preventDefault();
            setDeferredPrompt(e);
            setShowInstallBtn(true);
        };
        const handleAppInstalled = () => {
            setShowInstallBtn(false);
            setDeferredPrompt(null);
        };
        window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
        window.addEventListener('appinstalled', handleAppInstalled);
        return () => {
            window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
            window.removeEventListener('appinstalled', handleAppInstalled);
        };
    }, []);

    const handleInstallClick = async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        await deferredPrompt.userChoice;
        setDeferredPrompt(null);
        setShowInstallBtn(false);
    };

    const userLabel = user?.email ? user.email.split('@')[0] : t('Explorer', 'مستكشف');
    const isHomeTop = location.pathname === '/' && !isScrolled;

    const langToggleButton = (compact = false) => (
        <button
            type="button"
            onClick={toggleLang}
            className={`flex-shrink-0 inline-flex items-center gap-1 rounded-full font-bold transition-all duration-300 hover:scale-105 cursor-pointer ${
                compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'
            }`}
            style={{
                backgroundColor: isHomeTop ? 'rgba(255,255,255,0.14)' : 'var(--bg-elevated)',
                border: `1px solid ${isHomeTop ? 'rgba(255,255,255,0.34)' : 'var(--border-color)'}`,
                color: isHomeTop ? '#ffffff' : 'var(--text-primary)',
            }}
            aria-label={lang === 'ar' ? 'Switch language to English' : 'التبديل إلى اللغة العربية'}
            title={lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية'}
        >
            <span
                className="font-arabic px-1.5 py-0.5 rounded-full transition-colors"
                style={
                    lang === 'ar'
                        ? { backgroundColor: 'var(--accent-hover)', color: 'var(--on-accent-hover)' }
                        : { opacity: 0.78 }
                }
            >
                عربي
            </span>
            <span className="opacity-40">/</span>
            <span
                className="px-1.5 py-0.5 rounded-full transition-colors"
                style={
                    lang === 'en'
                        ? { backgroundColor: 'var(--accent-hover)', color: 'var(--on-accent-hover)' }
                        : { opacity: 0.78 }
                }
            >
                EN
            </span>
        </button>
    );

    return (
        <>
        <nav
            className={`
                fixed left-0 right-0 z-50 transition-all duration-300 ease-in-out mx-auto no-print
                ${isScrolled
                    ? `top-4 w-[calc(100%-2rem)] max-w-7xl ${isMobileMenuOpen ? 'rounded-3xl overflow-hidden' : 'rounded-full'} bg-white/90 dark:bg-[#1A1814]/90 backdrop-blur-md shadow-lg border border-black/5 dark:border-white/10`
                    : 'top-0 w-full border-b border-white/10 backdrop-blur-md'
                }
            `}
            style={
                !isScrolled
                    ? {
                        backgroundColor: isHomeTop
                            ? 'rgba(17, 14, 12, 0.35)'
                            : theme === 'dark'
                                ? 'rgba(17, 14, 12, 0.88)'
                                : 'rgba(253, 249, 244, 0.88)',
                    }
                    : {}
            }
        >
            <div className="flex justify-between items-center w-full px-5 md:px-10 py-3 mx-auto gap-3" style={{ maxWidth: '1280px' }}>
                {/* Logo */}
                <Link to="/" onClick={closeMenus} className="hover:opacity-90 transition-opacity flex-shrink-0">
                    <img
                        src={logo}
                        alt={t('brand.name')}
                        className={`w-auto object-contain transition-all duration-500 ${isScrolled ? 'h-11' : 'h-13'}`}
                    />
                </Link>

                {/* Desktop Nav */}
                <div className="hidden lg:flex items-center gap-5 flex-1 justify-end min-w-0">
                    <Link
                        to="/"
                        onClick={closeMenus}
                        className={`text-body-md transition-colors duration-300 relative whitespace-nowrap ${
                            location.pathname === '/' ? 'border-b-2 pb-1 font-semibold' : 'hover:opacity-80'
                        }`}
                        style={{
                            color: isHomeTop
                                ? '#ffffff'
                                : location.pathname === '/'
                                    ? 'var(--accent)'
                                    : 'var(--text-primary)',
                            borderColor: location.pathname === '/'
                                ? isHomeTop ? '#e9c349' : 'var(--accent)'
                                : 'transparent',
                        }}
                    >
                        {t('nav.home')}
                    </Link>

                    {/* Category Dropdowns */}
                    {NAV_CATEGORIES.map((category) => (
                        <div key={category.id} className="relative group">
                            <button
                                type="button"
                                className="text-body-md transition-colors py-3 whitespace-nowrap flex items-center gap-1 font-medium cursor-pointer"
                                style={{ color: isHomeTop ? '#ffffff' : 'var(--text-primary)' }}
                            >
                                {t(category.titleKey)}
                                <svg className="w-3 h-3 opacity-70 group-hover:rotate-180 transition-transform duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                                </svg>
                            </button>
                            <div className="absolute top-full start-0 invisible group-hover:visible opacity-0 group-hover:opacity-100 transition-all duration-200 pt-2 min-w-[205px] z-50">
                                <div
                                    className="rounded-xl py-2 shadow-xl backdrop-blur-md"
                                    style={{
                                        backgroundColor: 'var(--bg-card)',
                                        border: '1px solid var(--border-color)',
                                        boxShadow: '0 12px 40px var(--shadow-strong)',
                                    }}
                                >
                                    {category.links.map((link) => (
                                        <Link
                                            key={link.path}
                                            to={link.path}
                                            onClick={closeMenus}
                                            className="block px-4 py-2.5 text-body-md transition-colors hover:opacity-90 whitespace-nowrap"
                                            style={{
                                                color: location.pathname === link.path ? 'var(--accent)' : 'var(--text-primary)',
                                                fontWeight: location.pathname === link.path ? 700 : 400,
                                                backgroundColor: 'transparent',
                                            }}
                                            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--bg-secondary)'; }}
                                            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                                        >
                                            {t(link.labelKey)}
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        </div>
                    ))}

                    {/* Language Toggle Pill */}
                    {langToggleButton(false)}

                    {/* Theme Toggle */}
                    <button
                        type="button"
                        onClick={toggleTheme}
                        className="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition-transform duration-300 hover:scale-110 cursor-pointer"
                        style={{
                            backgroundColor: 'var(--bg-elevated)',
                            color: 'var(--accent)',
                            border: '1px solid var(--border-color)',
                        }}
                        aria-label={theme === 'light' ? t('nav.switchDark') : t('nav.switchLight')}
                        title={theme === 'light' ? t('nav.switchDark') : t('nav.switchLight')}
                    >
                        <span className="material-symbols-outlined text-[20px]">
                            {theme === 'light' ? 'dark_mode' : 'light_mode'}
                        </span>
                    </button>

                    {/* Install App Button */}
                    {showInstallBtn && (
                        <button
                            type="button"
                            onClick={handleInstallClick}
                            className="flex-shrink-0 flex items-center gap-2 border font-bold px-4 py-2 rounded-full transition-colors text-label-sm uppercase tracking-widest cursor-pointer"
                            style={{ borderColor: 'var(--accent)', color: isHomeTop ? '#e9c349' : 'var(--accent)' }}
                        >
                            <span className="material-symbols-outlined text-[18px]">download</span>
                            {t('nav.install')}
                        </button>
                    )}

                    {/* Login Button */}
                    {!user && (
                        <button
                            type="button"
                            onClick={() => setShowLoginModal(true)}
                            className="flex-shrink-0 flex items-center gap-2 px-4 py-2 rounded-full transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg whitespace-nowrap cursor-pointer"
                            style={{
                                backgroundColor: isHomeTop ? 'rgba(255,255,255,0.12)' : 'transparent',
                                color: isHomeTop ? '#ffffff' : 'var(--accent)',
                                border: `1px solid ${isHomeTop ? 'rgba(255,255,255,0.4)' : 'var(--border-color)'}`,
                            }}
                        >
                            <span className="material-symbols-outlined text-[20px]">person</span>
                            <span className="text-body-md font-semibold">{t('nav.signIn')}</span>
                        </button>
                    )}

                    {/* Trip Planner CTA */}
                    <Link
                        to="/planner"
                        onClick={closeMenus}
                        className="flex-shrink-0 flex items-center gap-2 px-5 py-2.5 rounded-full shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md whitespace-nowrap font-bold"
                        style={{
                            backgroundColor: 'var(--accent-hover)',
                            color: 'var(--on-accent-hover)',
                        }}
                    >
                        <span className="material-symbols-outlined text-[20px]">auto_awesome</span>
                        <span className="text-label-sm uppercase tracking-widest">{t('nav.planner')}</span>
                    </Link>

                    {/* Auth pill + Logout */}
                    {user && (
                        <div className="flex-shrink-0 flex items-center gap-2.5">
                            <Link
                                to="/my-trips"
                                onClick={closeMenus}
                                className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border transition-colors whitespace-nowrap max-w-[140px] overflow-hidden text-ellipsis"
                                style={{ color: 'var(--text-primary)', backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-color)' }}
                                title={`${user.email || ''} — ${t('nav.myTrips')}`}
                            >
                                <span className="material-symbols-outlined text-[16px]">person</span>
                                <span className="truncate">{userLabel}</span>
                            </Link>
                            <button
                                type="button"
                                onClick={logout}
                                className="flex-shrink-0 text-xs font-extrabold px-4 py-2 rounded-full transition-all duration-300 whitespace-nowrap shadow-sm hover:-translate-y-0.5 cursor-pointer"
                                style={{ backgroundColor: 'var(--terracotta)', color: 'var(--on-terracotta)' }}
                            >
                                {t('nav.logout')}
                            </button>
                        </div>
                    )}
                </div>

                {/* Mobile: Language Toggle + Theme Toggle + Menu Button */}
                <div className="lg:hidden flex items-center gap-2">
                    {langToggleButton(true)}
                    <button
                        type="button"
                        onClick={toggleTheme}
                        className="w-9 h-9 rounded-full flex items-center justify-center transition-all cursor-pointer"
                        style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--accent)', border: '1px solid var(--border-color)' }}
                        aria-label={theme === 'light' ? t('nav.switchDark') : t('nav.switchLight')}
                    >
                        <span className="material-symbols-outlined text-[19px]">
                            {theme === 'light' ? 'dark_mode' : 'light_mode'}
                        </span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setIsMobileMenuOpen((prev) => !prev)}
                        className="p-1.5 focus:outline-none cursor-pointer"
                        style={{ color: isHomeTop ? '#ffffff' : 'var(--text-primary)' }}
                        aria-label={t('nav.toggleMenu')}
                    >
                        <span className="material-symbols-outlined text-[28px]">
                            {isMobileMenuOpen ? 'close' : 'menu'}
                        </span>
                    </button>
                </div>
            </div>

            {/* Mobile Menu Dropdown */}
            <div
                className={`
                    lg:hidden overflow-hidden transition-all duration-300 ease-in-out
                    ${isMobileMenuOpen ? 'max-h-[80vh] opacity-100' : 'max-h-0 opacity-0'}
                `}
                style={{ backgroundColor: 'var(--bg-card)' }}
            >
                <div className="px-5 py-3 space-y-3 overflow-y-auto max-h-[70vh]" style={{ borderTop: '1px solid var(--border-color)' }}>
                    <Link
                        to="/"
                        onClick={closeMenus}
                        className="block text-body-md font-semibold px-4 py-2"
                        style={{ color: 'var(--text-primary)' }}
                    >
                        {t('nav.home')}
                    </Link>

                    {NAV_CATEGORIES.map((category) => (
                        <div key={category.id}>
                            <button
                                type="button"
                                onClick={() => setOpenCategory(openCategory === category.id ? null : category.id)}
                                className="w-full flex items-center justify-between px-4 py-2 text-label-sm uppercase tracking-widest cursor-pointer"
                                style={{ color: 'var(--text-muted)' }}
                            >
                                {t(category.titleKey)}
                                <span className={`material-symbols-outlined text-[18px] transition-transform duration-200 ${openCategory === category.id ? 'rotate-180' : ''}`}>
                                    expand_more
                                </span>
                            </button>
                            <div className={`overflow-hidden transition-all duration-200 ${openCategory === category.id ? 'max-h-56' : 'max-h-0'}`}>
                                <div className="ps-6 space-y-1 pb-2 border-s-2" style={{ borderColor: 'var(--border-color)' }}>
                                    {category.links.map((link) => (
                                        <Link
                                            key={link.path}
                                            to={link.path}
                                            onClick={closeMenus}
                                            className="block text-body-md font-medium py-2 px-2 rounded-lg"
                                            style={{ color: location.pathname === link.path ? 'var(--accent)' : 'var(--text-primary)' }}
                                        >
                                            {t(link.labelKey)}
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        </div>
                    ))}

                    <div className="pt-3 space-y-3" style={{ borderTop: '1px solid var(--border-color)' }}>
                        <Link
                            to="/planner"
                            onClick={closeMenus}
                            className="flex items-center justify-center gap-2 px-6 py-3 rounded-full text-label-sm uppercase tracking-widest font-bold text-center shadow-sm"
                            style={{ backgroundColor: 'var(--accent-hover)', color: 'var(--on-accent-hover)' }}
                        >
                            <span className="material-symbols-outlined text-[20px]">auto_awesome</span>
                            {t('nav.planner')}
                        </Link>

                        {!user && (
                            <button
                                type="button"
                                onClick={() => { setShowLoginModal(true); closeMenus(); }}
                                className="w-full flex items-center justify-center gap-2 border px-6 py-3 rounded-full text-body-md font-semibold text-center cursor-pointer"
                                style={{ borderColor: 'var(--border-color)', color: 'var(--accent)' }}
                            >
                                <span className="material-symbols-outlined text-[20px]">person</span>
                                {t('nav.signInRegister')}
                            </button>
                        )}

                        {user && (
                            <div className="pt-2 space-y-2" style={{ borderTop: '1px solid var(--border-color)' }}>
                                <Link
                                    to="/my-trips"
                                    onClick={closeMenus}
                                    className="flex items-center gap-2 text-xs px-4 py-1 font-semibold"
                                    style={{ color: 'var(--text-primary)' }}
                                >
                                    <span className="material-symbols-outlined text-[16px]">person</span>
                                    <span className="truncate">{user.email} · {t('nav.myTrips')}</span>
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => { logout(); closeMenus(); }}
                                    className="w-full text-sm font-bold px-5 py-3 rounded-xl cursor-pointer"
                                    style={{ color: 'var(--on-terracotta)', backgroundColor: 'var(--terracotta)' }}
                                >
                                    {t('nav.logout')}
                                </button>
                            </div>
                        )}

                        {showInstallBtn && (
                            <button
                                type="button"
                                onClick={() => { handleInstallClick(); closeMenus(); }}
                                className="w-full flex items-center justify-center gap-2 border font-bold px-5 py-3 rounded-full text-label-sm uppercase tracking-widest cursor-pointer"
                                style={{ borderColor: 'var(--accent)', color: 'var(--accent)' }}
                            >
                                <span className="material-symbols-outlined text-[18px]">download</span>
                                {t('nav.installApp')}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </nav>

        <LoginModal
            open={showLoginModal}
            onClose={() => setShowLoginModal(false)}
            onSuccess={() => setShowLoginModal(false)}
        />
        </>
    );
};

export default Navbar;
