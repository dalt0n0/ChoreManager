import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { TimerProvider } from './context/TimerContext';
import AppShell from './components/layout/AppShell';
import TodayPage from './pages/TodayPage';
import LibraryPage from './pages/LibraryPage';
import SchedulePage from './pages/SchedulePage';
import MetricsPage from './pages/MetricsPage';
import AdminPage from './pages/AdminPage';
import LoginPage from './pages/LoginPage';

function AuthGuard({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center min-h-screen text-gray-500">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function AdminGuard({ children }) {
  const { user, loading, isAdmin } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/" replace />;
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<AuthGuard><AppShell /></AuthGuard>}>
        <Route index element={<TodayPage />} />
        <Route path="library" element={<LibraryPage />} />
        <Route path="schedule" element={<SchedulePage />} />
        <Route path="metrics" element={<MetricsPage />} />
        <Route path="admin" element={<AdminGuard><AdminPage /></AdminGuard>} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <TimerProvider>
          <AppRoutes />
        </TimerProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
