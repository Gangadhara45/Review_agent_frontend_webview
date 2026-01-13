import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { SelectedAppProvider } from "@/context/SelectedAppContext";
import ShootingStarsBackground from "@/components/ShootingStarsBackground";
import { queryClient } from "@/lib/queryClient";

const LoginPage = lazy(() => import("@/pages/LoginPage"));
const SignupPage = lazy(() => import("@/pages/SignupPage"));
const AppPublishingPage = lazy(() => import("@/pages/AppPublishingPage"));
const HomePage = lazy(() => import("@/pages/HomePage"));
const OverviewPage = lazy(() => import("@/pages/OverviewPage"));
const TagDetailPage = lazy(() => import("@/pages/TagDetailPage"));
const SettingsPage = lazy(() => import("@/pages/SettingsPage"));
const CompetitorAnalysisPage = lazy(() => import("@/pages/CompetitorAnalysisPage"));
const LeoSettingsPage = lazy(() => import("@/pages/LeoSettingsPage"));
const NotFound = lazy(() => import("@/pages/NotFound"));
const TicketIntegrationPage = lazy(() => import("@/pages/TicketIntegrationPage"));

// Setup persistence using localStorage (session-like but survives reload)
const persister = createSyncStoragePersister({
  storage: window.localStorage,
  key: 'REVIEW_AGENT_CACHE',
});

function LoadingFallback() {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-[#050510]">
      <div className="relative">
        <div className="h-16 w-16 rounded-full border-t-2 border-b-2 border-blue-500 animate-spin"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-blue-500 h-2 w-2 rounded-full animate-ping"></div>
      </div>
    </div>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  const { isAuthenticated } = useAuth();

  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/" replace /> : <LoginPage />}
      />
      <Route
        path="/signup"
        element={isAuthenticated ? <Navigate to="/" replace /> : <SignupPage />}
      />
      <Route
        path="/app-publishing"
        element={<AppPublishingPage />}
      />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <HomePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/overview"
        element={
          <ProtectedRoute>
            <OverviewPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/tags/:tagName"
        element={
          <ProtectedRoute>
            <TagDetailPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/settings"
        element={
          <ProtectedRoute>
            <SettingsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/competitor-analysis"
        element={
          <ProtectedRoute>
            <CompetitorAnalysisPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/johnny"
        element={
          <ProtectedRoute>
            <LeoSettingsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/ticket-integration"
        element={
          <ProtectedRoute>
            <TicketIntegrationPage />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

const App = () => (
  <PersistQueryClientProvider
    client={queryClient}
    persistOptions={{ persister }}
  >
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <ShootingStarsBackground />
          <SelectedAppProvider>
            <Suspense fallback={<LoadingFallback />}>
              <AppRoutes />
            </Suspense>
          </SelectedAppProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </PersistQueryClientProvider>
);

export default App;