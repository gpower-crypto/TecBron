
import React, { Suspense, lazy, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './components/layouts/AppLayout';
import PublicLayout from './components/layouts/PublicLayout';
import LoadingSpinner from './components/ui/LoadingSpinner';
import ErrorBoundary from './components/ErrorBoundary';

// Redirects authenticated users away from guest-only pages (/, /login, /signup)
const GuestRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-background">
        <LoadingSpinner size="lg" />
      </div>
    );
  }
  if (isAuthenticated) return <Navigate to="/home" replace />;
  return <>{children}</>;
};

// Placeholder Pages (Lazy Loaded)
const Landing = lazy(() => import('./pages/Landing'));
const Login = lazy(() => import('./pages/Login'));
const Signup = lazy(() => import('./pages/Signup'));
const Pricing = lazy(() => import('./pages/Pricing'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const AuthCallback = lazy(() => import('./pages/AuthCallback'));
const Home = lazy(() => import('./pages/Home'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Settings = lazy(() => import('./pages/Settings'));
const Onboarding = lazy(() => import('./pages/Onboarding'));
const ProjectDetails = lazy(() => import('./pages/ProjectDetails'));
const NotFound = lazy(() => import('./pages/NotFound'));

// Route Title Handler
const TitleHandler: React.FC = () => {
  const location = useLocation();
  
  useEffect(() => {
    const path = location.pathname;
    let title = "CodeForge — Build Frontend with AI";
    
    if (path === '/login') title = "Sign In — CodeForge";
    else if (path === '/signup') title = "Create Account — CodeForge";
    else if (path === '/home') title = "Home — CodeForge";
    else if (path === '/dashboard') title = "Projects — CodeForge";
    else if (path === '/settings') title = "Settings — CodeForge";
    else if (path === '/pricing') title = "Pricing — CodeForge";
    else if (path === '/onboarding') title = "Welcome — CodeForge";
    else if (path.startsWith('/project/')) {
      const id = path.split('/').pop() || '';
      title = `Project ${id.slice(0, 8)} — CodeForge`;
    }
    
    document.title = title;
  }, [location]);

  return null;
};

const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ToastProvider>
          <TitleHandler />
          <Suspense fallback={
            <div className="h-screen w-screen flex items-center justify-center bg-background">
              <LoadingSpinner size="lg" />
            </div>
          }>
            <Routes>
              {/* OAuth Callback (no layout) */}
              <Route path="/auth/callback" element={<AuthCallback />} />

              {/* Public Routes */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<GuestRoute><Landing /></GuestRoute>} />
                <Route path="/pricing" element={<Pricing />} />
                <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
                <Route path="/signup" element={<GuestRoute><Signup /></GuestRoute>} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
              </Route>

              {/* Protected Routes */}
              <Route element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }>
                <Route path="/home" element={<Home />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/onboarding" element={<Onboarding />} />
                <Route path="/project/:id" element={<ProjectDetails />} />
                <Route path="/settings" element={<Settings />} />
                {/* Default redirect for protected area */}
                <Route path="/" element={<Navigate to="/home" replace />} />
              </Route>

              {/* 404 Route */}
              <Route path="/404" element={<NotFound />} />
              <Route path="*" element={<Navigate to="/404" replace />} />
            </Routes>
          </Suspense>
        </ToastProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
};

export default App;
