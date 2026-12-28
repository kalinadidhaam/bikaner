import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { RegisterPage } from './pages/RegisterPage';
import { GalleryPage } from './pages/GalleryPage';
import { StatusCheckPage } from './pages/StatusCheckPage';
import { ContactPage } from './pages/ContactPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

const ProtectedAdminDashboard: React.FC = () => {
  const { authReady, isAdmin } = useApp();
  if (!authReady) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-[#581C24] gap-2">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span className="text-sm">जांच हो रही है...</span>
      </div>
    );
  }
  return isAdmin ? <AdminDashboardPage /> : <Navigate to="/admin/login" replace />;
};

const AdminLoginRoute: React.FC = () => {
  const { authReady, isAdmin } = useApp();
  if (!authReady) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-[#581C24] gap-2">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span className="text-sm">जांच हो रही है...</span>
      </div>
    );
  }
  return isAdmin ? <Navigate to="/admin/dashboard" replace /> : <AdminLoginPage />;
};

export default function App() {
  const routerBasename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';

  return (
    <ErrorBoundary>
      <AppProvider>
        <BrowserRouter basename={routerBasename}>
          <Layout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/gallery" element={<GalleryPage />} />
              <Route path="/status" element={<StatusCheckPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="/admin/login" element={<AdminLoginRoute />} />
              <Route path="/admin/dashboard" element={<ProtectedAdminDashboard />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Layout>
        </BrowserRouter>
      </AppProvider>
    </ErrorBoundary>
  );
}
