import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true, // required for httpOnly cookie-based refresh tokens
});

const isPublicEndpoint = (url) => {
  const publicEndpoints = [
    '/auth/login',
    '/auth/admin-login',
    '/auth/register',
    '/auth/register-enhanced',
    '/auth/verify-email',
    '/auth/resend-verification-otp',
    '/auth/forgot-password',
    '/auth/verify-password-reset-otp',
    '/auth/reset-password',
    '/auth/forgot-email',
    '/auth/public-logout',
    '/users/login',
    '/users/register',
    '/users/register-enhanced',
    '/users/verify-email',
    '/users/resend-verification-otp',
    '/users/forgot-password',
    '/users/verify-password-reset-otp',
    '/users/reset-password',
    '/users/forgot-email',
    '/users/public-logout',
    '/deptheads/login',
    '/degree-options',
    '/advertisements/active',
    '/departments',
    '/health',
  ];
  return publicEndpoints.some((ep) => url?.includes(ep));
};

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');

    if (!(config.data instanceof FormData)) {
      config.headers['Content-Type'] = 'application/json';
    }

    const isMutation = ['post', 'put', 'delete', 'patch'].includes(
      config.method?.toLowerCase()
    );
    if (token && (!isPublicEndpoint(config.url) || isMutation)) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Silent refresh state
let isRefreshing = false;
let refreshQueue = []; // pending requests waiting for new token

const processQueue = (error, token = null) => {
  refreshQueue.forEach(({ resolve, reject }) => error ? reject(error) : resolve(token));
  refreshQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/refresh') &&
      !originalRequest.url?.includes('/auth/login')
    ) {
      if (isRefreshing) {
        // Queue request until refresh completes
        return new Promise((resolve, reject) => {
          refreshQueue.push({ resolve, reject });
        }).then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return api(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const { data } = await api.post('/auth/refresh', {}, { withCredentials: true });
        const newToken = data.token;
        localStorage.setItem('token', newToken);
        api.defaults.headers.common.Authorization = `Bearer ${newToken}`;
        processQueue(null, newToken);
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        // Refresh failed — clear auth and redirect
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        const currentPath = window.location.pathname;
        if (!['/login', '/register', '/'].includes(currentPath)) {
          window.location.href = '/login?session=expired';
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

// ==================== AUTH ====================
export const authAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  adminLogin: (email, password) => api.post('/auth/admin-login', { email, password }),
  verify: () => api.get('/auth/verify'),
  refresh: () => api.post('/auth/refresh'),
  logout: () => api.post('/auth/logout'),
  verifyEmail: (email, otp) => api.post('/auth/verify-email', { email, otp }),
  resendVerificationOtp: (email) => api.post('/auth/resend-verification-otp', { email }),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  forgotEmail: (mobile) => api.post('/auth/forgot-email', { mobile }),
  verifyPasswordResetOtp: (email, otp) =>
    api.post('/auth/verify-password-reset-otp', { email, otp }),
  resetPassword: (resetToken, newPassword, confirmPassword) =>
    api.post('/auth/reset-password', { resetToken, newPassword, confirmPassword }),
  checkVerificationStatus: (email) => api.get(`/auth/verification-status/${email}`),
};

// ==================== USERS ====================
export const userAPI = {
  register: (formData) =>
    api.post('/users/register', formData, { timeout: 30000 }),
  registerEnhanced: (formData) =>
    api.post('/users/register-enhanced', formData, { timeout: 30000 }),
  getAll: () => api.get('/users/all'),
  getProfile: () => api.get('/users/profile'),
  getUserById: (id) => api.get(`/users/grid/view/${id}`),
  updateUser: (id, formData) => api.put(`/users/grid/edit/${id}`, formData, { timeout: 30000 }),
  deleteUser: (id) => api.delete(`/users/${id}`),
  logout: () => api.post('/users/logout'),
  publicLogout: () => api.post('/users/public-logout'),
  testConnection: () => api.get('/health'),

  // Admin
  getAdminUsers: (advertisementId = null) =>
    api.get('/users/admin/users', { params: { advertisementId } }),
  getAdminUserById: (id) => api.get(`/users/admin/users/${id}`),
  approveUser: (id, adminNotes = '') =>
    api.put(`/users/admin/users/${id}/approve`, { adminNotes }),
  rejectUser: (id, adminNotes = '') =>
    api.put(`/users/admin/users/${id}/reject`, { adminNotes }),
  setPendingUser: (id, adminNotes = '') =>
    api.put(`/users/admin/users/${id}/pending`, { adminNotes }),
  setEligibleUser: (id, adminNotes = '') =>
    api.put(`/users/admin/users/${id}/eligible`, { adminNotes }),
  bulkRejectUsers: (userIds, adminNotes = '') =>
    api.post('/users/admin/users/bulk-reject', { userIds, adminNotes }),
  bulkEligibleUsers: (userIds, adminNotes = '') =>
    api.post('/users/admin/users/bulk-eligible', { userIds, adminNotes }),
  bulkPendingUsers: (userIds, adminNotes = '') =>
    api.post('/users/admin/users/bulk-pending', { userIds, adminNotes }),
  bulkDeleteUsers: (userIds) => api.post('/users/admin/users/bulk-delete', { userIds }),
  assignPanel: (id, data) => api.put(`/users/admin/users/${id}/assign-panel`, data),
  assignPanelsBulk: (id, assignments) =>
    api.put(`/users/admin/users/${id}/assign-panels-bulk`, { assignments }),
  scheduleInterview: (id, data) =>
    api.put(`/users/admin/users/${id}/schedule-interview`, data),
  sendInterviewEmail: (id, data) =>
    api.post(`/users/admin/users/${id}/send-interview-email`, data),
  assignMarks: (id, data) => api.put(`/users/admin/users/${id}/assign-marks`, data),
  bulkUpload: (formData) => api.post('/users/bulk-upload', formData, { timeout: 120000 }),
  bulkRegisterMany: (records) => api.post('/users/bulk-register-many', { records }),
};

// ==================== DEPARTMENTS ====================
export const departmentAPI = {
  getAll: () => api.get('/departments'),
  getById: (id) => api.get(`/departments/${id}`),
  create: (data) => api.post('/departments', data),
  update: (id, data) => api.put(`/departments/${id}`, data),
  delete: (id) => api.delete(`/departments/${id}`),
};

// ==================== DEPARTMENT TYPES ====================
export const departmentTypeAPI = {
  getAll: () => api.get('/department-types'),
  create: (data) => api.post('/department-types', data),
  update: (id, data) => api.put(`/department-types/${id}`, data),
  delete: (id) => api.delete(`/department-types/${id}`),
};

// ==================== ROLES ====================
export const roleAPI = {
  getAll: () => api.get('/roles'),
  getByDepartment: (departmentId) => api.get(`/roles?department=${departmentId}`),
  getById: (id) => api.get(`/roles/${id}`),
  create: (data) => api.post('/roles', data),
  update: (id, data) => api.put(`/roles/${id}`, data),
  delete: (id) => api.delete(`/roles/${id}`),
};

// ==================== JOBS ====================
export const jobAPI = {
  getAll: () => api.get('/jobs'),
  getByDepartment: (departmentId) => api.get(`/jobs?department=${departmentId}`),
  create: (data) => api.post('/jobs', data),
  update: (id, data) => api.put(`/jobs/${id}`, data),
  delete: (id) => api.delete(`/jobs/${id}`),
};

// ==================== JOB DESCRIPTIONS ====================
export const jobDescriptionAPI = {
  getAll: () => api.get('/job-descriptions'),
  create: (data) => api.post('/job-descriptions', data),
  update: (id, data) => api.put(`/job-descriptions/${id}`, data),
  delete: (id) => api.delete(`/job-descriptions/${id}`),
};

// ==================== DEGREE OPTIONS ====================
export const degreeOptionAPI = {
  getAll: () => api.get('/degree-options'),
  create: (data) => api.post('/degree-options', data),
  update: (id, data) => api.put(`/degree-options/${id}`, data),
  delete: (id) => api.delete(`/degree-options/${id}`),
};

// ==================== ADVERTISEMENTS ====================
export const advertisementAPI = {
  getAll: () => api.get('/advertisements'),
  getActive: () => api.get('/advertisements/active'),
  getById: (id) => api.get(`/advertisements/${id}`),
  create: (formData) => api.post('/advertisements', formData),
  update: (id, formData) => api.put(`/advertisements/${id}`, formData),
  delete: (id) => api.delete(`/advertisements/${id}`),
};

// ==================== PANELS ====================
export const panelAPI = {
  getAll: () => api.get('/panels'),
  create: (data) => api.post('/panels', data),
  update: (id, data) => api.put(`/panels/${id}`, data),
  delete: (id) => api.delete(`/panels/${id}`),
};

// ==================== NORMALIZATION ====================
export const normalizationAPI = {
  meritMode: (advertisementId) =>
    api.post('/normalization/merit-mode', { advertisementId }),
  generateMeritlist: (advertisementId) =>
    api.post('/normalization/generate-meritlist', { advertisementId }),
  getFinalMerits: () => api.get('/normalization/final-merits'),
  getFinalMeritByAd: (advertisementId) =>
    api.get(`/normalization/final-merit/${advertisementId}`),
  runFitness: (advertisementId, meritListId) =>
    api.post('/normalization/run-fitness', { advertisementId, meritListId }),
  saveFitnessAllocation: (data) =>
    api.post('/normalization/save-fitness-allocation', data),
  saveFitnessAllocationBatch: (batchItems) =>
    api.post('/normalization/save-fitness-allocation-batch', { batchItems }),
};

// ==================== FITNESS TFIDF ====================
export const fitnessTfidfAPI = {
  getAll: () => api.get('/fitnesstfidf'),
  upload: (formData) => api.post('/fitnesstfidf/upload', formData, { timeout: 120000 }),
  getByAdvertisement: (adId) => api.get(`/fitnesstfidf?advertisement=${adId}`),
};

// ==================== EMPLOYEES ====================
export const employeeAPI = {
  getAll: () => api.get('/employees'),
  getById: (id) => api.get(`/employees/${id}`),
  create: (data) => api.post('/employees', data),
  update: (id, data) => api.put(`/employees/${id}`, data),
  delete: (id) => api.delete(`/employees/${id}`),
};

// ==================== DEPT HEAD ====================
export const deptHeadAPI = {
  login: (email, password) => api.post('/deptheads/login', { email, password }),
  signup: (data) => api.post('/deptheads/signup', data),
};

// ==================== GOALS ====================
export const goalAPI = {
  getAll: () => api.get('/goals'),
  create: (data) => api.post('/goals', data),
  update: (id, data) => api.put(`/goals/${id}`, data),
  delete: (id) => api.delete(`/goals/${id}`),
};

// ==================== AUTHORITIES ====================
export const authorityAPI = {
  getAll: () => api.get('/authorities'),
  create: (data) => api.post('/authorities', data),
  update: (id, data) => api.put(`/authorities/${id}`, data),
  delete: (id) => api.delete(`/authorities/${id}`),
};

// ==================== AUTHORITY ASSIGNMENTS ====================
export const authorityAssignmentAPI = {
  getAll: (params) => api.get('/authority-assignments', { params }),
  create: (data) => api.post('/authority-assignments', data),
  delete: (id) => api.delete(`/authority-assignments/${id}`),
};

// ==================== DEPARTMENT HEADS ====================
export const departmentHeadAPI = {
  getAll: (params) => api.get('/department-heads', { params }),
  create: (data) => api.post('/department-heads', data),
  update: (id, data) => api.put(`/department-heads/${id}`, data),
  delete: (id) => api.delete(`/department-heads/${id}`),
};

// ==================== SKILLS ====================
export const skillAPI = {
  getAll: (params) => api.get('/skills', { params }),
  getTree: () => api.get('/skills/tree'),
  getById: (id) => api.get(`/skills/${id}`),
  create: (data) => api.post('/skills', data),
  update: (id, data) => api.put(`/skills/${id}`, data),
  delete: (id) => api.delete(`/skills/${id}`),
};

// ==================== SKILL FRAMEWORKS ====================
export const skillFrameworkAPI = {
  getAll: () => api.get('/skill-frameworks'),
  getById: (id) => api.get(`/skill-frameworks/${id}`),
  getByRole: (roleId) => api.get(`/skill-frameworks?role=${roleId}`),
  create: (data) => api.post('/skill-frameworks', data),
  update: (id, data) => api.put(`/skill-frameworks/${id}`, data),
  delete: (id) => api.delete(`/skill-frameworks/${id}`),
  exportCsv: (id) =>
    api.get(`/skill-frameworks/${id}/export-csv`, { responseType: 'blob' }),
};

// ==================== PROJECT PIPELINES ====================
export const projectPipelineAPI = {
  getAll: (params) => api.get('/project-pipelines', { params }),
  getById: (id) => api.get(`/project-pipelines/${id}`),
  create: (data) => api.post('/project-pipelines', data),
  update: (id, data) => api.put(`/project-pipelines/${id}`, data),
  delete: (id) => api.delete(`/project-pipelines/${id}`),
};

// ==================== SKILL GAP ====================
export const skillGapAPI = {
  normalizeResumeSkills: (data) => api.post('/skill-gap/normalize-resume-skills', data),
  compute: (data) => api.post('/skill-gap/compute', data, { timeout: 90000 }),
  predictRecommendation: (data) =>
    api.post('/skill-gap/predict-recommendation', data, { timeout: 90000 }),
  getMatrix: (params) => api.get('/skill-gap/matrix', { params }),
  selfAssessment: (employeeId, skills) =>
    api.put(`/skill-gap/self-assessment/${employeeId}`, { skills }),
};

// ==================== ACCESS / RBAC ====================
export const accessAPI = {
  getRolePermissions: (roleId) => api.get(`/access/roles/${roleId}`),
  updateRolePermissions: (roleId, data) => api.post(`/access/roles/${roleId}`, data),
  getOverrides: (employeeId) =>
    api.get(employeeId ? `/access/overrides/${employeeId}` : '/access/overrides'),
  createOverride: (data) => api.post('/access/overrides', data),
  deleteOverride: (id) => api.delete(`/access/overrides/${id}`),
  getDelegations: () => api.get('/access/delegations'),
  createDelegation: (data) => api.post('/access/delegations', data),
  getDashboard: () => api.get('/access/dashboard'),
  getAuditLogs: () => api.get('/access/audit-logs'),
};

// ==================== DASHBOARD ====================
export const dashboardAPI = {
  getSummary: () => api.get('/dashboard/summary'),
};

export default api;
