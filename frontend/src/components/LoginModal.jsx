import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../context/AuthContext';

const LoginModal = ({ open, onClose, onSuccess }) => {
    const { login, register } = useAuth();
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
    const switchTab = (t) => {
        setTab(t);
        reset();
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        const normalizedEmail = email.trim().toLowerCase();
        if (!normalizedEmail) {
            setError('Please enter your email address.');
            return;
        }
        if (tab === 'register' && password !== confirm) {
            setError('Passwords do not match.');
            return;
        }
        if (password.length < 8) {
            setError('Password must be at least 8 characters.');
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
                'Something went wrong. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };

    const modalNode = (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4 bg-black/70 backdrop-blur-sm"
            onClick={(e) => e.target === e.currentTarget && onClose?.()}
            role="dialog"
            aria-modal="true"
            aria-label={tab === 'signin' ? 'Sign In' : 'Create Account'}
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
                    aria-label="Close login modal"
                    className="absolute top-4 right-4 text-2xl leading-none transition-colors hover:opacity-70 cursor-pointer"
                    style={{ color: 'var(--text-muted)' }}
                >
                    ✕
                </button>

                <div className="pt-8 pb-4 px-8 text-center">
                    <span className="text-4xl">🏺</span>
                    <h2 className="mt-2 text-2xl font-extrabold" style={{ color: 'var(--text-primary)' }}>
                        {tab === 'signin' ? 'Welcome Back' : 'Create Account'}
                    </h2>
                    <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                        {tab === 'signin' ? 'Sign in to save your eco-trips & souvenirs' : 'Join the New Valley community'}
                    </p>
                </div>

                <div className="flex mx-8 mb-5 rounded-xl overflow-hidden" style={{ border: '1px solid var(--border-color)' }}>
                    {['signin', 'register'].map((t) => (
                        <button
                            key={t}
                            type="button"
                            onClick={() => switchTab(t)}
                            className="flex-1 py-2.5 text-sm font-bold transition-all duration-200 cursor-pointer"
                            style={
                                tab === t
                                    ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                                    : { backgroundColor: 'transparent', color: 'var(--text-secondary)' }
                            }
                        >
                            {t === 'signin' ? '🔑 Sign In' : '✨ Create Account'}
                        </button>
                    ))}
                </div>

                <form onSubmit={handleSubmit} className="px-8 pb-8 space-y-4">
                    <div>
                        <label className="block text-xs font-bold mb-1" style={{ color: 'var(--text-primary)' }}>Email</label>
                        <input
                            type="email"
                            required
                            autoCapitalize="none"
                            autoCorrect="off"
                            spellCheck={false}
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            className="w-full px-4 py-3 rounded-xl text-sm focus:outline-none focus:ring-2"
                            style={{ border: '1px solid var(--border-color)', backgroundColor: 'var(--input-bg)', color: 'var(--text-primary)', outlineColor: 'var(--accent)' }}
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold mb-1" style={{ color: 'var(--text-primary)' }}>Password</label>
                        <input
                            type="password"
                            required
                            autoComplete={tab === 'signin' ? 'current-password' : 'new-password'}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Min. 8 characters"
                            className="w-full px-4 py-3 rounded-xl text-sm focus:outline-none focus:ring-2"
                            style={{ border: '1px solid var(--border-color)', backgroundColor: 'var(--input-bg)', color: 'var(--text-primary)', outlineColor: 'var(--accent)' }}
                        />
                    </div>
                    {tab === 'register' && (
                        <div>
                            <label className="block text-xs font-bold mb-1" style={{ color: 'var(--text-primary)' }}>Confirm Password</label>
                            <input
                                type="password"
                                required
                                autoComplete="new-password"
                                value={confirm}
                                onChange={(e) => setConfirm(e.target.value)}
                                placeholder="Repeat your password"
                                className="w-full px-4 py-3 rounded-xl text-sm focus:outline-none focus:ring-2"
                                style={{ border: '1px solid var(--border-color)', backgroundColor: 'var(--input-bg)', color: 'var(--text-primary)', outlineColor: 'var(--accent)' }}
                            />
                        </div>
                    )}
                    {error && (
                        <div
                            className="text-xs rounded-xl px-4 py-3 font-medium"
                            style={{ backgroundColor: 'var(--error-light)', border: '1px solid var(--terracotta)', color: 'var(--terracotta)' }}
                        >
                            ⚠️ {error}
                        </div>
                    )}
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full disabled:opacity-60 font-extrabold py-3 rounded-xl shadow-md transition-all duration-200 hover:shadow-lg hover:scale-[1.02] mt-2 cursor-pointer"
                        style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                    >
                        {loading ? '⏳ Please wait…' : tab === 'signin' ? '🔑 Sign In' : '✨ Create Account'}
                    </button>
                    <p className="text-center text-xs pt-1" style={{ color: 'var(--text-muted)' }}>
                        {tab === 'signin'
                            ? <>No account? <button type="button" onClick={() => switchTab('register')} className="font-bold hover:underline cursor-pointer" style={{ color: 'var(--accent)' }}>Create one free</button></>
                            : <>Already have an account? <button type="button" onClick={() => switchTab('signin')} className="font-bold hover:underline cursor-pointer" style={{ color: 'var(--accent)' }}>Sign in</button></>}
                    </p>
                </form>
            </div>
        </div>
    );

    if (typeof document === 'undefined') return modalNode;
    return createPortal(modalNode, document.body);
};

export default LoginModal;
