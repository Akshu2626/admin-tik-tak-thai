import axios from 'axios';
import { UserPayload } from '@/types';

// --- Environment Detection ---
export let IS_SANDBOX = true;
const productionHosts = ['hr.kimlwallet.com', 'www.hr.kimlwallet.com'];

if (typeof window !== 'undefined') {
  IS_SANDBOX = !productionHosts.includes(window.location.host);
}

const API_BASE_URL = 'http://localhost:3001/dev';
// const API_BASE_URL = 'https://api.kimelgrow.com';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
  params: {
    sandbox: IS_SANDBOX,
  },
});

// Request interceptor — attach JWT
api.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

function clearSession() {
  localStorage.removeItem('token');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('user');
  document.cookie = 'token=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;';
  window.location.href = '/login';
}

// Tracks in-flight refresh so concurrent 401s don't each trigger a refresh.
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
}> = [];

function processQueue(error: unknown, token: string | null) {
  failedQueue.forEach((p) => (error ? p.reject(error) : p.resolve(token!)));
  failedQueue = [];
}

// Response interceptor — handle 401 with token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as typeof error.config & {
      _retry?: boolean;
    };

    // Auth endpoints return 401 for wrong credentials — don't treat as session expiry.
    const isAuthEndpoint = (
      originalRequest?.url as string | undefined
    )?.includes('/auth/');

    if (
      error.response?.status !== 401 ||
      isAuthEndpoint ||
      typeof window === 'undefined'
    ) {
      return Promise.reject(error);
    }

    // Already retried this request — refresh token is also invalid.
    if (originalRequest._retry) {
      clearSession();
      return Promise.reject(error);
    }

    const refreshToken = localStorage.getItem('refreshToken');
    if (!refreshToken) {
      clearSession();
      return Promise.reject(error);
    }

    // Another request is already refreshing — queue this one.
    if (isRefreshing) {
      return new Promise<string>((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      })
        .then((newToken) => {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return api(originalRequest);
        })
        .catch((err) => Promise.reject(err));
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      const res = await api.post('/auth/employee/refresh-token', {
        refreshToken,
      });

      const tokens = res.data?.data?.tokens ?? res.data?.data ?? res.data;
      const newAccessToken = tokens?.accessToken ?? tokens?.token;
      const newRefreshToken = tokens?.refreshToken;

      if (!newAccessToken)
        throw new Error('No access token in refresh response');

      localStorage.setItem('token', newAccessToken);
      if (newRefreshToken)
        localStorage.setItem('refreshToken', newRefreshToken);
      document.cookie = `token=${newAccessToken}; path=/; max-age=604800; SameSite=Lax`;

      api.defaults.headers.Authorization = `Bearer ${newAccessToken}`;
      originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

      processQueue(null, newAccessToken);
      return api(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError, null);
      clearSession();
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

export default api;

// ---- API Service Functions ----

// Auth
export const authApi = {
  login: (email: string, password: string) =>
    api.post('/auth/employee/signin', { email, password }),
  logout: () => api.post('/auth/logout'),
  resetPassword: (email: string) =>
    api.post('/auth/employee/forget-password', { email }),
  verifyOtp: (email: string, otp: string) =>
    api.post('/auth/employee/verify-otp', { email, otp }),
  updatePassword: (
    email: string,
    otp: string,
    password: string,
    cpassword: string
  ) =>
    api.post(
      '/auth/employee/reset-password',
      { email, otp, password, cpassword, sandbox: IS_SANDBOX },
      { params: {} }
    ),
  changePassword: (email: string, password: string, cpassword: string) =>
    api.post('/auth/employee/change-password', { email, password, cpassword }),
};

// Attendance
export const attendanceApi = {
  checkIn: () => api.post('/attendance/checkin'),
  checkOut: () => api.put('/attendance/checkout'),
  getMyAttendance: (params?: Record<string, string>) =>
    api.get('/attendance/me', { params }),
  getTeamAttendance: (params?: Record<string, string>) =>
    api.get('/attendance/team', { params }),
  override: (id: string, data: { status: string; overrideReason: string }) =>
    api.put(`/attendance/${id}/override`, data),
  getSummary: (params?: Record<string, string>) =>
    api.get('/attendance/report', { params }), // JSON response for dashboard
  downloadReport: (params?: Record<string, string>) =>
    api.get('/attendance/report', { params, responseType: 'blob' }), // Blob response for downloads
};

// Leaves
export const leavesApi = {
  apply: (data: {
    leaveType: string;
    fromDate: string;
    toDate: string;
    reason: string;
    documents?: { name: string; base64: string }[];
    isHalfDay?: boolean;
  }) => api.post('/leaves/apply', data),
  getMyLeaves: () => api.get('/leaves/me'),
  getBalance: () => api.get('/leaves/balance'),
  cancel: (id: string) => api.delete(`/leaves/${id}/cancel`),
  getPending: () => api.get('/leaves/pending'),
  approve: (id: string, comment: string) =>
    api.put(`/leaves/${id}/approve`, { comment }),
  decline: (id: string, comment: string) =>
    api.put(`/leaves/${id}/decline`, { comment }),
  getAll: (params?: Record<string, string>) =>
    api.get('/leaves/all', { params }),
  downloadReport: (params?: Record<string, string>) =>
    api.get('/leaves/report', { params, responseType: 'blob' }),
  getReportSummary: (params?: Record<string, string>) =>
    api.get('/leaves/report', { params }),
  getUploadUrl: (fileName: string, fileType: string) =>
    api.get('/leaves/upload-url', { params: { fileName, fileType } }),
};

// Notifications
export const notificationsApi = {
  getAll: () => api.get('/notifications'),
  getUnreadCount: () => api.get('/notifications/unread-count'),
  markRead: (id: string) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/read-all'),
};

// Users
export const usersApi = {
  getAll: (params?: Record<string, string>) =>
    api.get('/admin/employees', { params }),
  create: (data: UserPayload) => api.post('/admin/employee/add', data),
  update: (id: string, data: UserPayload) =>
    api.put(`/admin/employee/${id}`, data),
  delete: (id: string) => api.delete(`/admin/employee/${id}`),
};

// Settings (Holidays, Policies)
export const settingsApi = {
  getHolidays: () => api.get('/settings/holidays'),
  addHoliday: (data: { name: string; date: string; isRecurring: boolean }) =>
    api.post('/settings/holidays', data),
  updateHoliday: (
    id: string,
    data: { name: string; date: string; isRecurring: boolean }
  ) => api.put(`/settings/holidays/${id}`, data),
  deleteHoliday: (id: string) => api.delete(`/settings/holidays/${id}`),
};
