const TOKEN_KEY = 'sohba_token';

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Storage unavailable (private mode / restricted context)
  }
}

export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Storage unavailable
  }
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(path, {
    ...options,
    headers,
  });

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const message =
      (data && (data.error || data.message)) ||
      `Request failed with status ${response.status}`;
    const err = new Error(message);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  health() {
    return request('/api/health');
  },

  signup(payload) {
    return request('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload) {
    return request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  me() {
    return request('/api/auth/me');
  },

  updateProfile(payload) {
    return request('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  explore({ q = '', filter = 'all' } = {}) {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (filter && filter !== 'all') params.set('filter', filter);
    const qs = params.toString();
    return request(`/api/users/explore${qs ? `?${qs}` : ''}`);
  },

  getUser(id) {
    return request(`/api/users/${encodeURIComponent(id)}`);
  },

  getFriends({ q = '' } = {}) {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    const qs = params.toString();
    return request(`/api/friends${qs ? `?${qs}` : ''}`);
  },

  getFollowRequests() {
    return request('/api/friends/requests');
  },

  addFriend(friendId) {
    return request(`/api/friends/${encodeURIComponent(friendId)}`, {
      method: 'POST',
    });
  },

  acceptFollow(friendId) {
    return request(`/api/friends/${encodeURIComponent(friendId)}/accept`, {
      method: 'POST',
    });
  },

  declineFollow(friendId) {
    return request(`/api/friends/${encodeURIComponent(friendId)}/decline`, {
      method: 'POST',
    });
  },

  removeFriend(friendId) {
    return request(`/api/friends/${encodeURIComponent(friendId)}`, {
      method: 'DELETE',
    });
  },
};
