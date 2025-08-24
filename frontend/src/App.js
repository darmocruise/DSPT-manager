import { useState, useEffect, createContext, useContext } from "react";
import "./App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import axios from "axios";
import { Toaster } from "./components/ui/sonner";
import { toast } from "sonner";
import LoginPage from "./components/LoginPage";
import MFAVerification from "./components/MFAVerification";
import Dashboard from "./components/Dashboard";
import DSPTRecords from "./components/DSPTRecords";
import RecordDetails from "./components/RecordDetails";
import CreateRecord from "./components/CreateRecord";
import EditRecord from "./components/EditRecord";
import Layout from "./components/Layout";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Auth Context
const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Configure axios defaults
axios.defaults.headers.common['Content-Type'] = 'application/json';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mfaPending, setMfaPending] = useState(null); // Store username/password for MFA step

  useEffect(() => {
    // Check if user is already logged in
    const token = localStorage.getItem('token');
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      // Verify token is still valid
      axios.get(`${API}/auth/me`)
        .then(response => {
          setUser(response.data);
        })
        .catch(() => {
          // Token is invalid, remove it
          localStorage.removeItem('token');
          delete axios.defaults.headers.common['Authorization'];
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (username, password, mfaToken = null) => {
    try {
      let response;
      
      if (mfaToken) {
        // MFA verification step
        response = await axios.post(`${API}/auth/verify-mfa`, {
          username,
          password,
          mfa_token: mfaToken
        });
      } else {
        // Initial login step
        response = await axios.post(`${API}/auth/login`, {
          username,
          password
        });
      }
      
      const { access_token, user: userData, requires_mfa } = response.data;
      
      if (requires_mfa) {
        // MFA is required, store credentials for MFA verification step
        setMfaPending({ username, password });
        toast.info('Please provide your authenticator code');
        return { requiresMFA: true };
      }
      
      // Full login successful
      localStorage.setItem('token', access_token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
      setUser(userData);
      setMfaPending(null);
      
      toast.success('Login successful!');
      return { success: true };
      
    } catch (error) {
      const message = error.response?.data?.detail || 'Login failed';
      toast.error(message);
      return { success: false, error: message };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
    setUser(null);
    setMfaPending(null);
    toast.success('Logged out successfully');
  };

  const authValue = {
    user,
    login,
    logout,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'admin',
    isEditor: user?.role === 'editor' || user?.role === 'admin',
    isViewer: user?.role === 'viewer' || user?.role === 'editor' || user?.role === 'admin'
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={authValue}>
      <div className="App">
        <BrowserRouter>
          <Routes>
            {/* MFA Verification Route */}
            {mfaPending && (
              <Route path="*" element={
                <MFAVerification
                  username={mfaPending.username}
                  password={mfaPending.password}
                  onSuccess={() => {
                    // MFA verification successful, user should be logged in
                    setMfaPending(null);
                  }}
                  onBack={() => {
                    setMfaPending(null);
                  }}
                />
              } />
            )}
            
            {/* Login Route */}
            {!mfaPending && !authValue.isAuthenticated && (
              <Route path="*" element={<LoginPage />} />
            )}
            
            {/* Protected Routes */}
            {!mfaPending && authValue.isAuthenticated && (
              <Route path="/" element={<Layout />}>
                <Route index element={<Dashboard />} />
                <Route path="records" element={<DSPTRecords />} />
                <Route path="records/:id" element={<RecordDetails />} />
                <Route path="records/:id/edit" element={<EditRecord />} />
                <Route path="create" element={<CreateRecord />} />
              </Route>
            )}
          </Routes>
        </BrowserRouter>
        <Toaster position="top-right" />
      </div>
    </AuthContext.Provider>
  );
}

export default App;