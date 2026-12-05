/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { BASE } from '../services/api';

const AuthContext = createContext(null);

function decodeJwtPayload(token) {
    try {
        const part = String(token || '').split('.')[1];
        if (!part) return {};
        const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
        const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
        return JSON.parse(atob(padded));
    } catch {
        return {};
    }
}

function readStoredUser() {
    try {
        const raw = localStorage.getItem('nvh_user');
        return raw ? JSON.parse(raw) : null;
    } catch {
        localStorage.removeItem('nvh_user');
        return null;
    }
}

export const AuthProvider = ({ children }) => {
    const [accessToken, setAccessToken] = useState(() => localStorage.getItem('nvh_access'));
    const [user, setUser] = useState(() => (localStorage.getItem('nvh_access') ? readStoredUser() : null));
    const loading = false;

    const persist = useCallback((token, userData) => {
        localStorage.setItem('nvh_access', token);
        localStorage.setItem('nvh_user', JSON.stringify(userData));
        setAccessToken(token);
        setUser(userData);
    }, []);

    const logout = useCallback(() => {
        localStorage.removeItem('nvh_access');
        localStorage.removeItem('nvh_refresh');
        localStorage.removeItem('nvh_user');
        setAccessToken(null);
        setUser(null);
    }, []);

    useEffect(() => {
        const onRefreshed = (e) => {
            if (e?.detail?.access) setAccessToken(e.detail.access);
        };
        const onForcedLogout = () => {
            setAccessToken(null);
            setUser(null);
        };
        window.addEventListener('nvh-auth-refreshed', onRefreshed);
        window.addEventListener('nvh-auth-logout', onForcedLogout);
        return () => {
            window.removeEventListener('nvh-auth-refreshed', onRefreshed);
            window.removeEventListener('nvh-auth-logout', onForcedLogout);
        };
    }, []);

    const login = useCallback(async (email, password) => {
        const normalizedEmail = String(email || '').trim().toLowerCase();
        const res = await axios.post(
            `${BASE}/api/auth/token/`,
            { username: normalizedEmail, password },
            { timeout: 15000 }
        );
        const { access, refresh, email: returnedEmail, user_id } = res.data;
        localStorage.setItem('nvh_refresh', refresh);
        const payload = decodeJwtPayload(access);
        const userData = {
            email: returnedEmail || normalizedEmail,
            user_id: user_id ?? payload.user_id,
        };
        persist(access, userData);
        return { user: userData, accessToken: access };
    }, [persist]);

    const register = useCallback(async (email, password) => {
        const normalizedEmail = String(email || '').trim().toLowerCase();
        const res = await axios.post(
            `${BASE}/api/auth/register/`,
            { email: normalizedEmail, password },
            { timeout: 15000 }
        );
        const { access, refresh, email: returnedEmail, user_id } = res.data;
        localStorage.setItem('nvh_refresh', refresh);
        const userData = { email: returnedEmail || normalizedEmail, user_id };
        persist(access, userData);
        return { user: userData, accessToken: access };
    }, [persist]);

    return (
        <AuthContext.Provider value={{ user, accessToken, loading, login, register, logout }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
    return ctx;
};

export default AuthContext;
