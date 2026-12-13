import { createContext, useCallback, useContext, useState } from 'react';

const AuthContext = createContext(null);

// Session used across the app:
// { token, role, email, name, picture, isProfileComplete, profile }
function toSession(token, profile) {
  return {
    token,
    role: profile.role,
    email: profile.email,
    name: profile.fullName || '',
    picture: profile.profilePhoto || '',
    isProfileComplete: !!profile.isProfileComplete,
    profile,
  };
}

function persist(session) {
  const { token, ...rest } = session;
  localStorage.setItem('token', token);
  localStorage.setItem('auth', JSON.stringify(rest));
}

// First name for the welcome message ("Welcome, Dheeraj").
function firstName(fullName) {
  return (fullName || '').trim().split(/\s+/)[0] || 'there';
}

export function AuthProvider({ children }) {
  // Set on each sign-in (not on page reload); WelcomeSplash plays it and calls clearWelcome.
  const [welcome, setWelcome] = useState(null);

  const [auth, setAuth] = useState(() => {
    const token = localStorage.getItem('token');
    if (!token) return null;
    try {
      const saved = JSON.parse(localStorage.getItem('auth') || 'null');
      if (saved) return { ...saved, token };
    } catch { /* fall through to the older storage keys */ }
    // Sessions saved before the profile update have no 'auth' entry.
    const role = localStorage.getItem('role');
    if (!role) return null;
    return {
      token, role, email: '', name: localStorage.getItem('name') || '',
      picture: '', isProfileComplete: false, profile: null,
    };
  });

  // data: { access_token, user } from /api/auth/login, /register or /google (status LOGGED_IN)
  const login = (data) => {
    const { user } = data;
    const profile = { ...user.profile, email: user.email, role: user.role };
    const session = toSession(data.access_token, profile);
    persist(session);
    setAuth(session);
    setWelcome({ name: firstName(profile.fullName), id: Date.now() });
  };

  const clearWelcome = useCallback(() => setWelcome(null), []);

  // profile: the full object from GET or PUT /api/profile/me
  const updateProfile = (profile) => setAuth(prev => {
    if (!prev) return prev;
    const merged = { role: prev.role, email: prev.email, ...profile };
    const next = toSession(prev.token, merged);
    persist(next);
    return next;
  });

  const logout = () => {
    localStorage.clear();
    setAuth(null);
  };

  return (
    <AuthContext.Provider value={{ auth, login, logout, updateProfile, welcome, clearWelcome }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
