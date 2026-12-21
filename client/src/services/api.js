const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');
const TOKEN_KEY = 'resumate_access_token';

export const tokenStorage = {
  get: () => {
    try {
      return window.localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set: (token) => {
    try {
      if (token) window.localStorage.setItem(TOKEN_KEY, token);
      else window.localStorage.removeItem(TOKEN_KEY);
    } catch {
      // Ignore storage access errors in restricted privacy contexts
    }
  },
  clear: () => {
    try {
      window.localStorage.removeItem(TOKEN_KEY);
    } catch {
      // Ignore
    }
  },
};

export class ApiClientError extends Error {
  constructor(message, status, details = null) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

let unauthorizedHandler = null;
export const setUnauthorizedHandler = (handler) => {
  unauthorizedHandler = handler;
};

async function request(endpoint, options = {}) {
  const { method = 'GET', body, headers = {}, isFormData = false, auth = true } = options;

  const finalHeaders = { ...headers };
  if (!isFormData && body !== undefined) {
    finalHeaders['Content-Type'] = 'application/json';
  }

  if (auth) {
    const token = tokenStorage.get();
    if (token) {
      finalHeaders.Authorization = `Bearer ${token}`;
    }
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method,
      headers: finalHeaders,
      body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiClientError(
      'Unable to reach the Resumate server. If the free-tier server is waking up, please wait a moment and try again.',
      0
    );
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    if (response.status === 401 && auth && !endpoint.startsWith('/auth/login') && !endpoint.startsWith('/auth/register')) {
      tokenStorage.clear();
      if (unauthorizedHandler) unauthorizedHandler();
    }
    throw new ApiClientError(
      data?.message || `Request failed with status ${response.status}.`,
      response.status,
      data?.details || null
    );
  }

  return data;
}

export const api = {
  get: (endpoint, options) => request(endpoint, { ...options, method: 'GET' }),
  post: (endpoint, body, options) => request(endpoint, { ...options, method: 'POST', body }),
  put: (endpoint, body, options) => request(endpoint, { ...options, method: 'PUT', body }),
  del: (endpoint, options) => request(endpoint, { ...options, method: 'DELETE' }),
  upload: (endpoint, formData) => request(endpoint, { method: 'POST', body: formData, isFormData: true }),
};

export const authApi = {
  register: (payload) => api.post('/auth/register', payload, { auth: false }),
  login: (payload) => api.post('/auth/login', payload, { auth: false }),
  logout: () => api.post('/auth/logout', {}),
  me: () => api.get('/auth/me'),
};

export const resumeApi = {
  list: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return api.get(`/resumes${query ? `?${query}` : ''}`);
  },
  get: (id) => api.get(`/resumes/${id}`),
  create: (payload) => api.post('/resumes', payload),
  update: (id, payload) => api.put(`/resumes/${id}`, payload),
  remove: (id) => api.del(`/resumes/${id}`),
  duplicate: (id) => api.post(`/resumes/${id}/duplicate`, {}),
};

export const analysisApi = {
  create: (payload) => api.post('/analyses', payload),
  list: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return api.get(`/analyses${query ? `?${query}` : ''}`);
  },
  get: (id) => api.get(`/analyses/${id}`),
  remove: (id) => api.del(`/analyses/${id}`),
};

export const uploadApi = {
  parseResumePdf: (file) => {
    const formData = new FormData();
    formData.append('resume', file);
    return api.upload('/upload/resume', formData);
  },
};

export const assistantApi = {
  status: () => api.get('/assistant/status'),
  improve: (payload) => api.post('/assistant/improve', payload),
  summary: (payload) => api.post('/assistant/summary', payload),
};

export const profileApi = {
  get: () => api.get('/profile'),
  update: (payload) => api.put('/profile', payload),
  changePassword: (payload) => api.put('/profile/password', payload),
};

export const dashboardApi = {
  stats: () => api.get('/dashboard/stats'),
};
