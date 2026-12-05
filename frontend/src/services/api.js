import axios from 'axios';

// Single source of truth for the backend URL
export const BASE = (
    import.meta.env.VITE_API_URL || 'https://api.newvalley.kareemmas3ud.me'
).replace(/\/+$/, '');

export const resolveMediaUrl = (url) => {
    if (!url) return '';
    if (/^(https?:|data:|blob:)/i.test(url)) return url;
    return `${BASE}${url.startsWith('/') ? '' : '/'}${url}`;
};

const api = axios.create({
    baseURL: `${BASE}/api/`,
    timeout: 15000,
    headers: { 'Content-Type': 'application/json' },
});

// Automatically attach JWT Bearer token if available
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('nvh_access');
    if (token && !config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Automatically refresh expired JWT access tokens on 401
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
    failedQueue.forEach((prom) => {
        if (error) prom.reject(error);
        else prom.resolve(token);
    });
    failedQueue = [];
};

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;
        const statusCode = error?.response?.status;
        const isAuthEndpoint = originalRequest?.url?.includes('auth/token');

        if (statusCode === 401 && !originalRequest?._retry && !isAuthEndpoint) {
            const refresh = localStorage.getItem('nvh_refresh');
            if (!refresh) {
                return Promise.reject(error);
            }

            if (isRefreshing) {
                return new Promise((resolve, reject) => {
                    failedQueue.push({ resolve, reject });
                }).then((newToken) => {
                    originalRequest.headers.Authorization = `Bearer ${newToken}`;
                    return api(originalRequest);
                });
            }

            originalRequest._retry = true;
            isRefreshing = true;

            try {
                const res = await axios.post(
                    `${BASE}/api/auth/token/refresh/`,
                    { refresh },
                    { timeout: 15000 }
                );
                const newAccess = res.data.access;
                localStorage.setItem('nvh_access', newAccess);
                if (res.data.refresh) {
                    localStorage.setItem('nvh_refresh', res.data.refresh);
                }
                window.dispatchEvent(new CustomEvent('nvh-auth-refreshed', { detail: { access: newAccess } }));
                processQueue(null, newAccess);
                originalRequest.headers.Authorization = `Bearer ${newAccess}`;
                return api(originalRequest);
            } catch (refreshError) {
                processQueue(refreshError, null);
                const refreshStatus = refreshError?.response?.status;
                if (refreshStatus === 400 || refreshStatus === 401) {
                    localStorage.removeItem('nvh_access');
                    localStorage.removeItem('nvh_refresh');
                    localStorage.removeItem('nvh_user');
                    window.dispatchEvent(new Event('nvh-auth-logout'));
                }
                return Promise.reject(refreshError);
            } finally {
                isRefreshing = false;
            }
        }
        return Promise.reject(error);
    }
);

// Public catalog endpoints
export const getAttractions = () => api.get('tourism/attractions/');
export const getAttractionById = (id) => api.get(`tourism/attractions/${id}/`);
export const getMuseumArtifacts = () => api.get('tourism/museum-artifacts/');
export const getSouvenirAssets = (category = 'background') =>
    api.get(`tourism/souvenir-assets/by_category/?category=${encodeURIComponent(category)}`);
export const getArtifacts = () => api.get('tourism/artifacts/');
export const getServices = () => api.get('services/items/');
export const getServiceCategories = () => api.get('services/categories/');
export const getServiceHierarchy = () => api.get('services/categories/hierarchy/');
export const getServicesByParent = (parentSlug) =>
    api.get(`services/items/by_parent_category/?parent=${encodeURIComponent(parentSlug)}`);
export const getHotels = () => api.get('hospitality/hotels/');
export const getProducts = () => api.get('marketplace/products/');
export const getTeamMembers = () => api.get('tourism/team/');
export const getGovernorProfile = () => api.get('tourism/governor/');
export const searchAll = (query) => api.get(`tourism/search/?q=${encodeURIComponent(query)}`);
export const sendChatMessage = (message) => api.post('tourism/chat/', { message });
export const generateItinerary = (data) => api.post('tourism/attractions/generate_plan/', data);
export const sendContactMessage = (data) => api.post('tourism/contact/', data);

// Auth helpers
export const loginUser = (email, password) =>
    axios.post(
        `${BASE}/api/auth/token/`,
        { username: String(email || '').trim().toLowerCase(), password },
        { timeout: 15000 }
    );

export const registerUser = (email, password) =>
    axios.post(
        `${BASE}/api/auth/register/`,
        { email: String(email || '').trim().toLowerCase(), password },
        { timeout: 15000 }
    );

const authHeaders = (token) => (
    token ? { headers: { Authorization: `Bearer ${token}` } } : {}
);

// Trips
export const saveTripApi = async (tripData, token) => {
    const authToken = token || localStorage.getItem('nvh_access');
    if (!authToken) throw new Error('No access token.');
    const payload = {
        transport_mode: tripData.transport_mode ?? 'ebus',
        total_co2: Number(tripData.total_co2 ?? 0),
        route_data: Array.isArray(tripData.route_data) ? tripData.route_data : [],
    };
    return api.post('auth/save-trip/', payload, authHeaders(authToken));
};

export const getMyTrips = (token) => api.get('auth/save-trip/', authHeaders(token));
export const deleteTrip = (id, token) => api.delete(`auth/save-trip/${id}/`, authHeaders(token));

// Souvenirs
export const saveSouvenir = (imageData, caption, token) =>
    api.post('auth/souvenirs/', { image_data: imageData, caption }, authHeaders(token));

export const getMySouvenirs = (token) => api.get('auth/souvenirs/', authHeaders(token));
export const deleteSouvenir = (id, token) => api.delete(`auth/souvenirs/${id}/`, authHeaders(token));

export default api;
