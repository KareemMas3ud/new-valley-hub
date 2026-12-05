import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import LoginModal from './LoginModal';
import logo from '../assets/Logo.png';

const navCategories = [
    {
        title: 'Explore',
        links: [
            { path: '/attractions', label: 'Attractions' },
            { path: '/map', label: 'Interactive Map' },
            { path: '/hotels', label: 'Hotels' },
        ],
    },
    {
        title: 'Discover',
        links: [
            { path: '/museum', label: 'Museum 🏛️' },
            { path: '/souvenir', label: 'Souvenir 📸' },
            { path: '/marketplace', label: 'Marketplace' },
        ],
    },
    {
        title: 'More',
        links: [
            { path: '/services', label: 'Services' },
            { path: '/contact', label: 'Contact Us' },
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

    const userLabel = user?.email ? user.email.split('@')[0] : 'Explorer';
    const isHomeTop = location.pathname === '/' && !isScrolled;

    return (
        <>
        <nav
            className={`
                fixed left-0 right-0 z-50 transition-all duration-300 ease-in-out mx-auto
                ${isScrolled
                    ? 'top-4 w-[calc(100%-2rem)] max-w-7xl rounded-full bg-white/90 dark:bg-[#1A1814]/90 backdrop-blur-md shadow-lg border border-black/5 dark:border-white/10'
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
            <div className="flex justify-between items-center w-full px-5 md:px-12 py-3 mx-auto" style={{ maxWidth: '1280px' }}>
                {/* Logo */}
                <Link to="/" onClick={closeMenus} className="hover:opacity-90 transition-opacity flex-shrink-0">
                    <img
                        src={logo}
                        alt="New Valley Hub Logo"
                        className={`w-auto object-contain transition-all duration-500 ${isScrolled ? 'h-11' : 'h-13'}`}
                    />
                </Link>

                {/* Desktop Nav */}
                <div className="hidden lg:flex items-center gap-6 flex-1 justify-end min-w-0">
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
                        Home
                    </Link>

                    {/* Category Dropdowns */}
                    {navCategories.map((category) => (
                        <div key={category.title} className="relative group">
                            <button
                                type="button"
                                className="text-body-md transition-colors py-3 whitespace-nowrap flex items-center gap-1 font-medium"
                                style={{ color: isHomeTop ? '#ffffff' : 'var(--text-primary)' }}
                            >
                                {category.title}
                                <svg className="w-3 h-3 opacity-70 group-hover:rotate-180 transition-transform duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                                </svg>
                            </button>
                            <div className="absolute top-full left-0 invisible group-hover:visible opacity-0 group-hover:opacity-100 transition-all duration-200 pt-2 min-w-[190px] z-50">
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
                                            className="block px-4 py-2.5 text-body-md transition-colors hover:opacity-90"
                                            style={{
                                                color: location.pathname === link.path ? 'var(--accent)' : 'var(--text-primary)',
                                                fontWeight: location.pathname === link.path ? 700 : 400,
                                                backgroundColor: 'transparent',
                                            }}
                                            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--bg-secondary)'; }}
                                            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                                        >
                                            {link.label}
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        </div>
                    ))}

                    {/* Theme Toggle */}
                    <button
                        onClick={toggleTheme}
                        className="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition-transform duration-300 hover:scale-110"
                        style={{
                            backgroundColor: 'var(--bg-elevated)',
                            color: 'var(--accent)',
                            border: '1px solid var(--border-color)',
                        }}
                        aria-label="Toggle theme"
                        title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
                    >
                        <span className="material-symbols-outlined text-[20px]">
                            {theme === 'light' ? 'dark_mode' : 'light_mode'}
                        </span>
                    </button>

                    {/* Install App Button */}
                    {showInstallBtn && (
                        <button
                            onClick={handleInstallClick}
                            className="flex-shrink-0 flex items-center gap-2 border font-bold px-4 py-2 rounded-full transition-colors text-label-sm uppercase tracking-widest"
                            style={{ borderColor: 'var(--accent)', color: isHomeTop ? '#e9c349' : 'var(--accent)' }}
                        >
                            <span className="material-symbols-outlined text-[18px]">download</span>
                            Install
                        </button>
                    )}

                    {/* Login Button */}
                    {!user && (
                        <button
                            onClick={() => setShowLoginModal(true)}
                            className="flex-shrink-0 flex items-center gap-2 px-5 py-2 rounded-full transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg whitespace-nowrap"
                            style={{
                                backgroundColor: isHomeTop ? 'rgba(255,255,255,0.12)' : 'transparent',
                                color: isHomeTop ? '#ffffff' : 'var(--accent)',
                                border: `1px solid ${isHomeTop ? 'rgba(255,255,255,0.4)' : 'var(--border-color)'}`,
                            }}
                        >
                            <span className="material-symbols-outlined text-[20px]">person</span>
                            <span className="text-body-md font-semibold">Sign In</span>
                        </button>
                    )}

                    {/* Trip Planner CTA */}
                    <Link
                        to="/planner"
                        onClick={closeMenus}
                        className="flex-shrink-0 flex items-center gap-2 px-6 py-2.5 rounded-full shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md whitespace-nowrap font-bold"
                        style={{
                            backgroundColor: 'var(--accent-hover)',
                            color: 'var(--on-accent-hover)',
                        }}
                    >
                        <span className="material-symbols-outlined text-[20px]">auto_awesome</span>
                        <span className="text-label-sm uppercase tracking-widest">Trip Planner</span>
                    </Link>

                    {/* Auth pill + Logout */}
                    {user && (
                        <div className="flex-shrink-0 flex items-center gap-3">
                            <Link
                                to="/my-trips"
                                onClick={closeMenus}
                                className="flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full border transition-colors whitespace-nowrap max-w-[140px] overflow-hidden text-ellipsis"
                                style={{ color: 'var(--text-primary)', backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-color)' }}
                                title={`${user.email || ''} — My Trips`}
                            >
                                <span className="material-symbols-outlined text-[16px]">person</span>
                                {userLabel}
                            </Link>
                            <button
                                onClick={logout}
                                className="flex-shrink-0 text-xs font-extrabold px-4 py-2 rounded-full transition-all duration-300 whitespace-nowrap shadow-sm hover:-translate-y-0.5"
                                style={{ backgroundColor: 'var(--terracotta)', color: 'var(--on-terracotta)' }}
                            >
                                Logout
                            </button>
                        </div>
                    )}
                </div>

                {/* Mobile: Theme Toggle + Menu Button */}
                <div className="lg:hidden flex items-center gap-3">
                    <button
                        onClick={toggleTheme}
                        className="w-10 h-10 rounded-full flex items-center justify-center transition-all"
                        style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--accent)', border: '1px solid var(--border-color)' }}
                        aria-label="Toggle theme"
                    >
                        <span className="material-symbols-outlined text-[20px]">
                            {theme === 'light' ? 'dark_mode' : 'light_mode'}
                        </span>
                    </button>
                    <button
                        onClick={() => setIsMobileMenuOpen((prev) => !prev)}
                        className="p-2 focus:outline-none"
                        style={{ color: isHomeTop ? '#ffffff' : 'var(--text-primary)' }}
                        aria-label="Toggle menu"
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
                        Home
                    </Link>

                    {navCategories.map((category) => (
                        <div key={category.title}>
                            <button
                                type="button"
                                onClick={() => setOpenCategory(openCategory === category.title ? null : category.title)}
                                className="w-full flex items-center justify-between px-4 py-2 text-label-sm uppercase tracking-widest"
                                style={{ color: 'var(--text-muted)' }}
                            >
                                {category.title}
                                <span className={`material-symbols-outlined text-[18px] transition-transform duration-200 ${openCategory === category.title ? 'rotate-180' : ''}`}>
                                    expand_more
                                </span>
                            </button>
                            <div className={`overflow-hidden transition-all duration-200 ${openCategory === category.title ? 'max-h-48' : 'max-h-0'}`}>
                                <div className="pl-6 space-y-1 pb-2" style={{ borderLeft: '2px solid var(--border-color)' }}>
                                    {category.links.map((link) => (
                                        <Link
                                            key={link.path}
                                            to={link.path}
                                            onClick={closeMenus}
                                            className="block text-body-md font-medium py-2 px-2 rounded-lg"
                                            style={{ color: 'var(--text-primary)' }}
                                        >
                                            {link.label}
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
                            Trip Planner
                        </Link>

                        {!user && (
                            <button
                                onClick={() => { setShowLoginModal(true); closeMenus(); }}
                                className="w-full flex items-center justify-center gap-2 border px-6 py-3 rounded-full text-body-md font-semibold text-center"
                                style={{ borderColor: 'var(--border-color)', color: 'var(--accent)' }}
                            >
                                <span className="material-symbols-outlined text-[20px]">person</span>
                                Sign In / Register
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
                                    {user.email} · My Trips →
                                </Link>
                                <button
                                    onClick={() => { logout(); closeMenus(); }}
                                    className="w-full text-sm font-bold px-5 py-3 rounded-xl"
                                    style={{ color: 'var(--on-terracotta)', backgroundColor: 'var(--terracotta)' }}
                                >
                                    Logout
                                </button>
                            </div>
                        )}

                        {showInstallBtn && (
                            <button
                                onClick={() => { handleInstallClick(); closeMenus(); }}
                                className="w-full flex items-center justify-center gap-2 border font-bold px-5 py-3 rounded-full text-label-sm uppercase tracking-widest"
                                style={{ borderColor: 'var(--accent)', color: 'var(--accent)' }}
                            >
                                <span className="material-symbols-outlined text-[18px]">download</span>
                                Install App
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
