/* ============================================================
   App.jsx — Standalone Website Profil, SPMB & Portal Control Unit
   Terpisah sepenuhnya dari repo & database SIA Akademik.
   ============================================================ */

import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './hooks/useAuth';
import LoadingSpinner from './components/shared/LoadingSpinner';
import ErrorBoundary from './components/shared/ErrorBoundary';
import PublicLayout from './components/layout/PublicLayout';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 60 * 1000,
      gcTime: 10 * 60 * 1000,
      retry: 1,
    },
  },
});

const HomePage = lazy(() => import('./pages/public/HomePage'));
const ProfilPage = lazy(() => import('./pages/public/ProfilPage'));
const KejuruanPage = lazy(() => import('./pages/public/KejuruanPage'));
const KejuruanDetailPage = lazy(() => import('./pages/public/KejuruanDetailPage'));
const BeritaPage = lazy(() => import('./pages/public/BeritaPage'));
const BeritaDetailPage = lazy(() => import('./pages/public/BeritaDetailPage'));
const PPDBPage = lazy(() => import('./pages/public/PPDBPage'));
const PPDBPacketPage = lazy(() => import('./pages/public/PPDBPacketPage'));
const PortalAdminLoginPage = lazy(() => import('./pages/portal/PortalAdminLoginPage'));
const PortalControlUnitPage = lazy(() => import('./pages/portal/PortalControlUnitPage'));
const VerifierLoginPage = lazy(() => import('./pages/verifier/VerifierLoginPage'));
const VerifierAppPage = lazy(() => import('./pages/verifier/VerifierAppPage'));

function PortalAdminRoute({ children }) {
  const { isAuthenticated, isLoading, user } = useAuth();
  if (isLoading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0B162C' }}>
        <LoadingSpinner message="Memverifikasi akses Portal Control Unit..." />
      </div>
    );
  }
  if (!isAuthenticated || !user || !['admin', 'staff'].includes(user.role)) {
    return <Navigate to="/portal-admin/login" replace />;
  }
  return children;
}

function VerifierRoute({ children }) {
  const { isAuthenticated, isLoading, user } = useAuth();
  if (isLoading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F8FAFC' }}>
        <LoadingSpinner message="Memverifikasi akses petugas verifikasi PPDB..." />
      </div>
    );
  }
  if (!isAuthenticated || !user || !['admin', 'staff'].includes(user.role)) {
    return <Navigate to="/verifikasi/login" replace />;
  }
  return children;
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BrowserRouter>
            <Suspense fallback={<LoadingSpinner />}>
              <Routes>
                <Route element={<PublicLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/profil" element={<ProfilPage />} />
                  <Route path="/kejuruan" element={<KejuruanPage />} />
                  <Route path="/kejuruan/:majorId" element={<KejuruanDetailPage />} />
                  <Route path="/berita" element={<BeritaPage />} />
                  <Route path="/berita/:id" element={<BeritaDetailPage />} />
                  <Route path="/ppdb" element={<PPDBPage />} />
                  <Route path="/ppdb/berkas" element={<PPDBPacketPage />} />
                </Route>

                <Route path="/portal-admin/login" element={<PortalAdminLoginPage />} />
                <Route
                  path="/portal-admin"
                  element={
                    <PortalAdminRoute>
                      <PortalControlUnitPage />
                    </PortalAdminRoute>
                  }
                />
                <Route path="/portal-admin/*" element={<Navigate to="/portal-admin" replace />} />

                <Route path="/verifikasi/login" element={<VerifierLoginPage />} />
                <Route
                  path="/verifikasi"
                  element={
                    <VerifierRoute>
                      <VerifierAppPage />
                    </VerifierRoute>
                  }
                />
                <Route path="/verifikasi/*" element={<Navigate to="/verifikasi" replace />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
