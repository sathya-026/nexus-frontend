import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api',
  withCredentials: true, // sends HTTP-only cookies on every request automatically
});

// ─── Silent refresh interceptor ───────────────────────────────────────────────
// On a 401, attempt one silent refresh then retry the original request.
// If refresh also fails → redirect to /login.
// Queue concurrent 401s so only one refresh call fires at a time.

let isRefreshing = false;
let pendingQueue: Array<{ resolve: () => void; reject: (e: unknown) => void }> = [];

const drainQueue = (err?: unknown) => {
  pendingQueue.forEach((p) => (err ? p.reject(err) : p.resolve()));
  pendingQueue = [];
};

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    const is401 = err.response?.status === 401;
    const isAuthRoute = (original.url as string)?.includes('/auth/') && !(original.url as string)?.includes('/me');
    const alreadyRetried = original._retry;

    if (!is401 || isAuthRoute || alreadyRetried) return Promise.reject(err);

    if (isRefreshing) {
      // Queue this request until the in-flight refresh resolves
      return new Promise<void>((resolve, reject) => {
        pendingQueue.push({ resolve, reject });
      })
        .then(() => api(original))
        .catch((e) => Promise.reject(e));
    }

    original._retry = true;
    isRefreshing = true;

    try {
      // Refresh cookie is scoped to /auth/refresh — browser sends it automatically
      await api.post('/auth/refresh');
      drainQueue();
      return api(original);
    } catch (refreshErr) {
      drainQueue(refreshErr);
      window.dispatchEvent(new CustomEvent('auth-expired'));
      return Promise.reject(refreshErr);
    } finally {
      isRefreshing = false;
    }
  },
);
