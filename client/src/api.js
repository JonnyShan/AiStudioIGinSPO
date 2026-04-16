async function fetchJSON(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (res.status === 401) {
    // Don't auto-redirect for the status check itself
    if (!url.includes('/auth/status')) {
      window.location.href = '/auth/google';
    }
    throw new Error('Not authenticated');
  }

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || 'Request failed');
  }

  return res.json();
}

export const api = {
  // Auth
  getAuthStatus: () => fetchJSON('/auth/status'),
  logout: () => fetchJSON('/auth/logout', { method: 'POST' }),

  // Emails
  getEmails: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return fetchJSON(`/api/emails?${query}`);
  },
  getEmail: (id) => fetchJSON(`/api/emails/${id}`),
  getThread: (threadId) => fetchJSON(`/api/emails/thread/${threadId}`),
  sendEmail: (data) =>
    fetchJSON('/api/emails/send', { method: 'POST', body: JSON.stringify(data) }),
  archiveEmail: (id) => fetchJSON(`/api/emails/${id}/archive`, { method: 'POST' }),
  markAsRead: (id) => fetchJSON(`/api/emails/${id}/read`, { method: 'POST' }),
  markAsUnread: (id) => fetchJSON(`/api/emails/${id}/unread`, { method: 'POST' }),

  // AI
  generateDraft: (data) =>
    fetchJSON('/api/ai/draft', { method: 'POST', body: JSON.stringify(data) }),
  regenerateDraft: (data) =>
    fetchJSON('/api/ai/regenerate', { method: 'POST', body: JSON.stringify(data) }),
  categorizeEmail: (data) =>
    fetchJSON('/api/ai/categorize', { method: 'POST', body: JSON.stringify(data) }),
  prioritizeEmails: (emails) =>
    fetchJSON('/api/ai/prioritize', { method: 'POST', body: JSON.stringify({ emails }) }),

  // Training
  getTrainingExamples: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return fetchJSON(`/api/training?${query}`);
  },
  addTrainingExample: (data) =>
    fetchJSON('/api/training', { method: 'POST', body: JSON.stringify(data) }),
  updateTrainingExample: (id, data) =>
    fetchJSON(`/api/training/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteTrainingExample: (id) => fetchJSON(`/api/training/${id}`, { method: 'DELETE' }),
  submitFeedback: (data) =>
    fetchJSON('/api/training/feedback', { method: 'POST', body: JSON.stringify(data) }),

  // Settings
  getSettings: () => fetchJSON('/api/settings'),
  updateSettings: (data) =>
    fetchJSON('/api/settings', { method: 'PUT', body: JSON.stringify(data) }),

  // Reminders
  getReminders: (status) => fetchJSON(`/api/reminders?status=${status || 'pending'}`),
  createReminder: (data) =>
    fetchJSON('/api/reminders', { method: 'POST', body: JSON.stringify(data) }),
  updateReminder: (id, data) =>
    fetchJSON(`/api/reminders/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteReminder: (id) => fetchJSON(`/api/reminders/${id}`, { method: 'DELETE' }),
  checkReminders: () => fetchJSON('/api/reminders/check'),

  // Drafts
  getDrafts: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return fetchJSON(`/api/drafts?${query}`);
  },
  getDraft: (id) => fetchJSON(`/api/drafts/${id}`),
  updateDraft: (id, data) =>
    fetchJSON(`/api/drafts/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteDraft: (id) => fetchJSON(`/api/drafts/${id}`, { method: 'DELETE' }),
};
