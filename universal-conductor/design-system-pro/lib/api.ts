/**
 * API Client for Backend Communication
 *
 * Handles all HTTP requests to the Universal Conductor backend.
 * Automatically includes authentication tokens in requests.
 */

import { supabase } from './supabase';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

/**
 * Get authentication token from Supabase session
 */
async function getAuthToken(): Promise<string | null> {
  const {
    data: { session }
  } = await supabase.auth.getSession();
  return session?.access_token || null;
}

/**
 * Make an authenticated API request
 */
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getAuthToken();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>)
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }

  return response.json();
}

/**
 * API Client Methods
 */
export const api = {
  // Authentication
  auth: {
    signup: (email: string, password: string, name?: string) =>
      apiRequest('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ email, password, name })
      }),

    login: (email: string, password: string) =>
      apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      }),

    logout: () =>
      apiRequest('/api/auth/logout', {
        method: 'POST'
      }),

    me: () => apiRequest('/api/auth/me'),

    resetPassword: (email: string) =>
      apiRequest('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email })
      }),

    updatePassword: (password: string) =>
      apiRequest('/api/auth/update-password', {
        method: 'POST',
        body: JSON.stringify({ password })
      }),

    updateProfile: (data: { name?: string; avatar_url?: string }) =>
      apiRequest('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(data)
      })
  },

  // Projects (to be implemented)
  projects: {
    list: () => apiRequest('/api/projects'),
    get: (id: string) => apiRequest(`/api/projects/${id}`),
    create: (data: any) =>
      apiRequest('/api/projects', {
        method: 'POST',
        body: JSON.stringify(data)
      }),
    delete: (id: string) =>
      apiRequest(`/api/projects/${id}`, {
        method: 'DELETE'
      })
  },

  // Generation
  generate: {
    quick: (prompt: string, sessionId?: string) =>
      apiRequest('/api/generate', {
        method: 'POST',
        body: JSON.stringify({ prompt, sessionId, forcePipeline: 'quick' })
      }),

    full: (figmaFileKey: string, userRequirements?: any) =>
      apiRequest('/api/generate', {
        method: 'POST',
        body: JSON.stringify({
          figmaFileKey,
          userRequirements,
          forcePipeline: 'full'
        })
      })
  }
};
