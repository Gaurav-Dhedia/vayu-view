import { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/client';
import { socket } from '../api/socket';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('vayuview_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('vayuview_token'));
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (token) {
      socket.connect();
    } else {
      socket.disconnect();
    }
    return () => {
      socket.disconnect();
    };
  }, [token]);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      const { accessToken, user: userData } = data.data;
      localStorage.setItem('vayuview_token', accessToken);
      localStorage.setItem('vayuview_user', JSON.stringify(userData));
      setToken(accessToken);
      setUser(userData);
      return userData;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('vayuview_token');
    localStorage.removeItem('vayuview_user');
    setToken(null);
    setUser(null);
    socket.disconnect();
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, isAuthenticated: !!token }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);