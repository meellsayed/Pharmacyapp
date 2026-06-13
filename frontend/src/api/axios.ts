import axios from "axios";
import { useAuthStore } from "../store/authStore";

const api = axios.create({
  baseURL: "http://localhost:5000/api",
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    const requestConfig = config as typeof config & { headers: Record<string, string> };
    requestConfig.headers = requestConfig.headers ?? {};
    requestConfig.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as (typeof error.config & { _retry?: boolean; headers?: Record<string, string> }) | undefined;

    if (!error.response || error.response.status !== 401 || !originalRequest || originalRequest._retry) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;
    const refreshToken = useAuthStore.getState().refreshToken;

    if (!refreshToken) {
      useAuthStore.getState().logout();
      window.location.href = "/login";
      return Promise.reject(error);
    }

    try {
      const refreshResponse = await axios.post("http://localhost:5000/api/auth/refresh", {
        refreshToken,
      });
      const { accessToken, user } = refreshResponse.data.data;
      useAuthStore.getState().setAuth(user, accessToken, refreshToken);
      originalRequest.headers = originalRequest.headers ?? {};
      originalRequest.headers.Authorization = `Bearer ${accessToken}`;
      return api(originalRequest);
    } catch (_refreshError) {
      useAuthStore.getState().logout();
      window.location.href = "/login";
      return Promise.reject(error);
    }
  }
);

export default api;
