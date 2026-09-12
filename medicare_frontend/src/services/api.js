import axios from 'axios';

const rawBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';
const baseURL = rawBaseUrl.endsWith('/') ? rawBaseUrl.slice(0, -1) : rawBaseUrl;

const apiClient = axios.create({
    baseURL,
    headers: {
        'Content-Type': 'application/json',
    },
});

apiClient.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('medicare_token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
    (response) => response.data,
    (error) => {
        const status = error.response?.status;
        const serverMessage = error.response?.data?.message;

        if (status === 401) {
            localStorage.removeItem('medicare_token');
            localStorage.removeItem('medicare_user');
            window.dispatchEvent(new CustomEvent('medicare:unauthorized'));
            return Promise.reject(new Error(serverMessage || 'Session expired. Please sign in again.'));
        }

        if (status === 403) {
            return Promise.reject(new Error(serverMessage || 'Access denied. You do not have permission for this action.'));
        }

        const message = serverMessage || error.message || 'We could not complete that request.';
        return Promise.reject(new Error(message));
    }
);

export const api = {
    get: (url, config = {}) => apiClient.get(url, config),
    post: (url, data, config = {}) => apiClient.post(url, data, config),
    put: (url, data, config = {}) => apiClient.put(url, data, config),
    delete: (url, config = {}) => apiClient.delete(url, config),
    client: apiClient,
};

export default api;

