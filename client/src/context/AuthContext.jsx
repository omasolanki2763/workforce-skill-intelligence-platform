import React, { createContext, useState, useContext, useEffect } from 'react';
import { authAPI, userAPI } from '../services/api';
import { toast } from 'react-hot-toast';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const token = localStorage.getItem('token');
      const userData = localStorage.getItem('user');

      if (!token) {
        setIsAuthenticated(false);
        setUser(null);
        setLoading(false);
        return;
      }

      // DeptHead sessions bypass the verify endpoint
      if (userData) {
        try {
          const parsed = JSON.parse(userData);
          if (parsed?.role?.name === 'DeptHead' || parsed?.role === 'depthead') {
            setUser(parsed);
            setIsAuthenticated(true);
            setLoading(false);
            return;
          }
        } catch (_) {}
      }

      const response = await authAPI.verify();
      if (response.data && response.data.success) {
        setUser(response.data.user || JSON.parse(userData));
        setIsAuthenticated(true);
      } else {
        clearAuthData();
      }
    } catch (error) {
      clearAuthData();
    } finally {
      setLoading(false);
    }
  };

  const clearAuthData = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setIsAuthenticated(false);
    setUser(null);
  };

  const login = async (email, password) => {
    try {
      const response = await authAPI.login(email, password);
      if (response.data) {
        const token = response.data.token || response.data.accessToken || response.data.jwt;
        const userData = response.data.user || response.data.data;

        if (!token) {
          toast.error('Login failed: No token received');
          return { success: false, error: 'No token received' };
        }

        localStorage.setItem('token', token);
        if (userData) {
          localStorage.setItem('user', JSON.stringify(userData));
          setUser(userData);
        }

        setIsAuthenticated(true);
        toast.success('Login successful!');
        return { success: true };
      } else {
        toast.error('Login failed: Invalid response');
        return { success: false, error: 'Invalid response' };
      }
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        'Login failed';
      toast.error(errorMessage);
      return { success: false, error: errorMessage, status: error.response?.status };
    }
  };

  const logout = async () => {
    try {
      const token = localStorage.getItem('token');
      if (token) await userAPI.logout();
    } catch (_) {
    } finally {
      clearAuthData();
      toast.success('Logged out successfully');
      setTimeout(() => { window.location.href = '/login'; }, 500);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        loading,
        login,
        logout,
        checkAuth,
        clearAuthData,
        isAdmin: user?.role === 'admin',
        isDeptHead: user?.role === 'depthead' || user?.role?.name === 'DeptHead'
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
