import { API_BASE_URL } from '../config/env';

const TOKEN_KEY = 'agriwise_access_token';

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = { ...(options.headers || {}) };
  const isFormData = options.body instanceof FormData;

  if (!isFormData && options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
      body: isFormData ? options.body : options.body ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    const err = new Error('Unable to reach the AgriWise AI server. Please verify the FastAPI backend is running.');
    err.status = 0;
    throw err;
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : await response.text();

  if (!response.ok) {
    const message =
      (typeof data === 'object' && (data?.detail || data?.message)) ||
      `Request failed with status ${response.status}`;
    const err = new Error(Array.isArray(message) ? message.map((m) => m.msg).join(', ') : message);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  // System
  health: () => request('/api/health'),
  submitContact: (payload) => request('/api/contact', { method: 'POST', body: payload }),

  // Auth
  register: (payload) => request('/api/auth/register', { method: 'POST', body: payload }),
  login: (payload) => request('/api/auth/login', { method: 'POST', body: payload }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  me: () => request('/api/auth/me'),
  updateProfile: (payload) => request('/api/auth/profile', { method: 'PUT', body: payload }),
  requestPasswordReset: (email) =>
    request('/api/auth/password-reset/request', { method: 'POST', body: { email } }),
  confirmPasswordReset: (payload) =>
    request('/api/auth/password-reset/confirm', { method: 'POST', body: payload }),

  // Vision Analysis
  visionStatus: () => request('/api/analysis/model-status'),
  analyzeImage: (formData) => request('/api/analysis/analyze', { method: 'POST', body: formData }),
  analysisHistory: (analysisType) =>
    request(`/api/analysis/history${analysisType ? `?analysis_type=${encodeURIComponent(analysisType)}` : ''}`),
  getAnalysis: (id) => request(`/api/analysis/${id}`),
  saveReport: (id, payload) => request(`/api/analysis/${id}/save`, { method: 'POST', body: payload }),
  deleteAnalysis: (id) => request(`/api/analysis/${id}`, { method: 'DELETE' }),

  // Assistant
  assistantStatus: () => request('/api/assistant/status'),
  sendChat: (formData) => request('/api/assistant/chat', { method: 'POST', body: formData }),
  chatSessions: () => request('/api/assistant/sessions'),
  chatHistory: (sessionId) => request(`/api/assistant/history/${encodeURIComponent(sessionId)}`),

  // Recommendations
  cropModelStatus: () => request('/api/recommendations/crop-model-status'),
  recommendCrops: (payload) => request('/api/recommendations/crops', { method: 'POST', body: payload }),
  recommendFertilizer: (payload) => request('/api/recommendations/fertilizer', { method: 'POST', body: payload }),
  planIrrigation: (payload) => request('/api/recommendations/irrigation', { method: 'POST', body: payload }),

  // Knowledge Base
  crops: (params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== '')).toString();
    return request(`/api/knowledge/crops${qs ? `?${qs}` : ''}`);
  },
  diseases: (params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== '')).toString();
    return request(`/api/knowledge/diseases${qs ? `?${qs}` : ''}`);
  },

  // Dashboard
  dashboardSummary: () => request('/api/dashboard/summary'),

  // Admin
  adminOverview: () => request('/api/admin/overview'),
  adminUsers: () => request('/api/admin/users'),
  adminUpdateUser: (id, payload) => request(`/api/admin/users/${id}`, { method: 'PATCH', body: payload }),
  adminCreateCrop: (payload) => request('/api/admin/crops', { method: 'POST', body: payload }),
  adminDeleteCrop: (id) => request(`/api/admin/crops/${id}`, { method: 'DELETE' }),
  adminCreateDisease: (payload) => request('/api/admin/diseases', { method: 'POST', body: payload }),
  adminDeleteDisease: (id) => request(`/api/admin/diseases/${id}`, { method: 'DELETE' }),
  adminSettings: () => request('/api/admin/settings'),
  adminUpdateSetting: (key, payload) => request(`/api/admin/settings/${encodeURIComponent(key)}`, { method: 'PUT', body: payload }),
  adminMessages: () => request('/api/admin/messages'),

  // Ecosystem Modules
  mlMetrics: () => request('/api/ecosystem/ml/metrics'),
  predictYield: (payload) => request('/api/ecosystem/yield/predict', { method: 'POST', body: payload }),
  yieldHistory: () => request('/api/ecosystem/yield/history'),
  simulateScenarios: (payload) => request('/api/ecosystem/simulator/compare', { method: 'POST', body: payload }),
  runMultiAgent: (payload) => request('/api/ecosystem/multi-agent/run', { method: 'POST', body: payload }),
  agentRuns: () => request('/api/ecosystem/multi-agent/runs'),
  weather: (location) => request(`/api/ecosystem/weather${location ? `?location=${encodeURIComponent(location)}` : ''}`),
  diseaseRisk: (payload) => request('/api/ecosystem/disease-risk', { method: 'POST', body: payload }),
  knowledgeGraph: (crop, category) => {
    const qs = new URLSearchParams();
    if (crop) qs.set('crop', crop);
    if (category && category !== 'All') qs.set('category', category);
    const s = qs.toString();
    return request(`/api/ecosystem/knowledge-graph${s ? `?${s}` : ''}`);
  },
  analyzeAerial: (formData) => request('/api/ecosystem/aerial/analyze', { method: 'POST', body: formData }),
  aerialHistory: () => request('/api/ecosystem/aerial/history'),
  fields: () => request('/api/ecosystem/fields'),
  createField: (payload) => request('/api/ecosystem/fields', { method: 'POST', body: payload }),
  deleteField: (id) => request(`/api/ecosystem/fields/${id}`, { method: 'DELETE' }),
  addFieldLog: (id, payload) => request(`/api/ecosystem/fields/${id}/logs`, { method: 'POST', body: payload }),
  calendarTasks: () => request('/api/ecosystem/calendar'),
  createCalendarTask: (payload) => request('/api/ecosystem/calendar', { method: 'POST', body: payload }),
  toggleCalendarTask: (id) => request(`/api/ecosystem/calendar/${id}/toggle`, { method: 'PATCH' }),
  deleteCalendarTask: (id) => request(`/api/ecosystem/calendar/${id}`, { method: 'DELETE' }),
  generateCalendar: (payload) => request('/api/ecosystem/calendar/generate', { method: 'POST', body: payload }),
  finance: () => request('/api/ecosystem/finance'),
  addExpense: (payload) => request('/api/ecosystem/finance', { method: 'POST', body: payload }),
  deleteExpense: (id) => request(`/api/ecosystem/finance/${id}`, { method: 'DELETE' }),
  estimateProfit: (payload) => request('/api/ecosystem/finance/estimate', { method: 'POST', body: payload }),
  analyticsOverview: () => request('/api/ecosystem/analytics/overview'),
};
