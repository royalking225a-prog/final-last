// REPLACE the entire file: frontend/src/lib/api.js
// FIX: withCredentials must be FALSE when backend uses Authorization-header
// auth (Bearer) AND when we want CORS to not require origin-pinning.
// Token is read from localStorage on every request; this is what was
// already intended — only the `withCredentials: true` line was breaking
// CORS preflight in combination with the backend's `allow_origins: ["*"]`.

import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || "";
export const API = `${BACKEND_URL}/api`;

const api = axios.create({
    baseURL: API,
    withCredentials: false, // <-- was true; do NOT send cookies (we use Bearer)
    timeout: 30000,
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem("dilse_token");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Auto-logout on 401 so stale tokens don't lock the UI in a broken state
api.interceptors.response.use(
    (res) => res,
    (err) => {
        if (err?.response?.status === 401) {
            const path = window.location.pathname;
            if (path !== "/login" && path !== "/register" && path !== "/" && !path.startsWith("/forgot") && !path.startsWith("/reset")) {
                localStorage.removeItem("dilse_token");
                window.location.replace("/login");
            }
        }
        return Promise.reject(err);
    }
);

export default api;

export function fileUrl(path) {
    if (!path) return null;
    const token = localStorage.getItem("dilse_token");
    return `${API}/files/${path}${token ? `?auth=${token}` : ""}`;
}

export function formatErrorDetail(detail) {
    if (detail == null) return "Something went wrong. Please try again.";
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail))
        return detail
            .map((e) => (e && typeof e.msg === "string" ? e.msg : JSON.stringify(e)))
            .filter(Boolean)
            .join(" ");
    if (detail && typeof detail.msg === "string") return detail.msg;
    return String(detail);
}
