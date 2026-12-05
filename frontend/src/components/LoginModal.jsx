import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, KeyRound, Sparkles, AlertTriangle, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { ScarabEmblem } from './BrandIcons';

const LoginModal = ({ open, onClose, onSuccess }) => {
    const { login, register } = useAuth();
    const { t } = useLanguage();
    const [tab, setTab] = useState('signin');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    if (!open) return null;

    const reset = () => {
        setEmail('');
        setPassword('');
        setConfirm('');
        setError('');
    };
    const switchTab = (nextTab) => {
        setTab(nextTab);
        reset();
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        const normalizedEmail = email.trim().toLowerCase();
        if (!normalizedEmail) {
            setError(t('auth.errEmail'));
            return;
        }
        if (tab === 'register' && password !== confirm) {
            setError(t('auth.errMismatch'));
            return;
        }
        if (password.length < 8) {
            setError(t('auth.errLength'));
            return;
        }

        setLoading(true);
        try {
            const authResult = tab === 'signin'
                ? await login(normalizedEmail, password)
                : await register(normalizedEmail, password);
            reset();
            onSuccess?.(authResult);
            onClose?.();
        } catch (err) {
            setError(
                err?.response?.data?.error ||
                err?.response?.data?.detail ||
                t('auth.errGeneric')
            );
        } finally {
            setLoading(false);
        }
    };

    const modalNode = (
        <div
            className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto p-4 bg-black/70 backdrop-blur-sm"
            onClick={(e) => e.target === e.currentTarget && onClose?.()}
            role="dialog"
            aria-modal="true"
            aria-label={tab === 'signin' ? t('auth.signInBtn') : t('auth.createAccount')}
        >
            <div
                className="relative w-full max-w-md my-auto max-h-[90vh] overflow-y-auto rounded-3xl shadow-2xl"
                style={{
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-strong)',
                }}
            >
                <button
                    type="button"
                    onClick={onClose}
                    aria-label={t('Close login modal', 'إغلاق نافذة تسجيل الدخول')}
                    className="absolute top-4 end-4 w-8 h-8 rounded-full flex items-center justify-center transition-colors hover:opacity-70 cursor-pointer"
                    style={{ color: 'var(--text-muted)' }}
                >
                    <X className="w-5 h-5" />
                </button>

                <div className="pt-8 pb-4 px-6 sm:px-8 text-center">
                    <div
                        className="w-14 h-14 mx-auto rounded-2xl flex items-center justify-center border"
                        style={{
                            backgroundColor: 'rgba(245, 158, 11, 0.14)',
                            borderColor: 'rgba(245, 158, 11, 0.35)',
                            color: 'var(--accent)',
                        }}
                    >
                        <ScarabEmblem className="w-8 h-8" />
                    </div>
                    <h2 className="mt-3 text-2xl font-extrabold" style={{ color: 'var(--text-primary)' }}>
                        {tab === 'signin' ? t('auth.welcomeBack') : t('auth.createAccount')}
                    </h2>
                    <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                        {tab === 'signin' ? t('auth.signInSubtitle') : t('auth.registerSubtitle')}
                    </p>
                </div>

                <div className="flex mx-6 sm:mx-8 mb-5 rounded-xl overflow-hidden" style={{ border: '1px solid var(--border-color)' }}>
                    {['signin', 'register'].map((mode) => (
                        <button
                            key={mode}
                            type="button"
                            onClick={() => switchTab(mode)}
                            className="flex-1 py-2.5 text-sm font-bold transition-all duration-200 cursor-pointer inline-flex items-center justify-center gap-1.5"
                            style={
                                tab === mode
                                    ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                                    : { backgroundColor: 'transparent', color: 'var(--text-secondary)' }
                            }
                        >
                            {mode === 'signin' ? (
                                <>
                                    <KeyRound className="w-4 h-4" />
                                    <span>{t('auth.signInBtn')}</span>
                                </>
                            ) : (
                                <>
                                    <Sparkles className="w-4 h-4" />
                                    <span>{t('auth.registerBtn')}</span>
                                </>
                            )}
                        </button>
                    ))}
                </div>

                <form onSubmit={handleSubmit} className="px-6 sm:px-8 pb-8 space-y-4">
                    <div>
                        <label className="block text-xs font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
                            {t('auth.email')}
                        </label>
                        <input
                            type="email"
                            dir="ltr"
                            required
                            autoCapitalize="none"
                            autoCorrect="off"
                            spellCheck={false}
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder={t('auth.emailPlaceholder')}
                            className="w-full px-4 py-3 rounded-xl text-base sm:text-sm focus:outline-none focus:ring-2"
                            style={{ border: '1px solid var(--border-color)', backgroundColor: 'var(--input-bg)', color: 'var(--text-primary)', outlineColor: 'var(--accent)' }}
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
                            {t('auth.password')}
                        </label>
                        <input
                            type="password"
                            required
                            autoComplete={tab === 'signin' ? 'current-password' : 'new-password'}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder={t('auth.passwordPlaceholder')}
                            className="w-full px-4 py-3 rounded-xl text-base sm:text-sm focus:outline-none focus:ring-2"
                            style={{ border: '1px solid var(--border-color)', backgroundColor: 'var(--input-bg)', color: 'var(--text-primary)', outlineColor: 'var(--accent)' }}
                        />
                    </div>
                    {tab === 'register' && (
                        <div>
                            <label className="block text-xs font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
                                {t('auth.confirmPassword')}
                            </label>
                            <input
                                type="password"
                                required
                                autoComplete="new-password"
                                value={confirm}
                                onChange={(e) => setConfirm(e.target.value)}
                                placeholder={t('auth.confirmPlaceholder')}
                                className="w-full px-4 py-3 rounded-xl text-base sm:text-sm focus:outline-none focus:ring-2"
                                style={{ border: '1px solid var(--border-color)', backgroundColor: 'var(--input-bg)', color: 'var(--text-primary)', outlineColor: 'var(--accent)' }}
                            />
                        </div>
                    )}
                    {error && (
                        <div
                            className="text-xs rounded-xl px-4 py-3 font-medium flex items-center gap-2"
                            style={{ backgroundColor: 'var(--error-light)', border: '1px solid var(--terracotta-warm)', color: 'var(--terracotta-warm)' }}
                        >
                            <AlertTriangle className="w-4 h-4 shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full disabled:opacity-60 font-extrabold py-3 rounded-xl shadow-md transition-all duration-200 hover:shadow-lg hover:scale-[1.02] mt-2 cursor-pointer inline-flex items-center justify-center gap-2"
                        style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                    >
                        {loading ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span>{t('auth.pleaseWait')}</span>
                            </>
                        ) : tab === 'signin' ? (
                            <>
                                <KeyRound className="w-4 h-4" />
                                <span>{t('auth.signInBtn')}</span>
                            </>
                        ) : (
                            <>
                                <Sparkles className="w-4 h-4" />
                                <span>{t('auth.registerBtn')}</span>
                            </>
                        )}
                    </button>
                    <p className="text-center text-xs pt-1" style={{ color: 'var(--text-muted)' }}>
                        {tab === 'signin' ? (
                            <>
                                {t('auth.noAccount')}{' '}
                                <button
                                    type="button"
                                    onClick={() => switchTab('register')}
                                    className="font-bold hover:underline cursor-pointer"
                                    style={{ color: 'var(--accent)' }}
                                >
                                    {t('auth.createFree')}
                                </button>
                            </>
                        ) : (
                            <>
                                {t('auth.haveAccount')}{' '}
                                <button
                                    type="button"
                                    onClick={() => switchTab('signin')}
                                    className="font-bold hover:underline cursor-pointer"
                                    style={{ color: 'var(--accent)' }}
                                >
                                    {t('auth.signInBtn')}
                                </button>
                            </>
                        )}
                    </p>
                </form>
            </div>
        </div>
    );

    if (typeof document === 'undefined') return modalNode;
    return createPortal(modalNode, document.body);
};

export default LoginModal;
