// src/api/axios.ts
/**
 * Base Axios instance.
 *
 * Request interceptor  → attaches the JWT from localStorage to every request.
 * Response interceptor → on 401, clears auth state and redirects to /login.
 *                        Centralised here so no individual hook needs to handle it.
 */

import axios, { AxiosError } from "axios";

const BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3001/api/v1";

export const api = axios.create({
  baseURL: BASE_URL,
  headers: { "Content-Type": "application/json" },
});

// ── Request: inject JWT ────────────────────────────────────────────────────
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("nexus_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ── Response: handle 401 globally ─────────────────────────────────────────
api.interceptors.response.use(
  (res) => res,
  (err: AxiosError) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("nexus_token");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);