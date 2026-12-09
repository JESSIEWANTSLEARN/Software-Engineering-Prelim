import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from './components/ProtectedRoute'
import { ROLE_HOME } from './constants/cabuyao'
import { AuthProvider } from './context/AuthContext'
import { useAuth } from './context/useAuth'

const AdminDashboard = lazy(() =>
  import('./pages/AdminDashboard').then((m) => ({ default: m.AdminDashboard })),
)
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })),
)
const RegisterPage = lazy(() =>
  import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage })),
)
const ResidentDashboard = lazy(() =>
  import('./pages/ResidentDashboard').then((m) => ({ default: m.ResidentDashboard })),
)
const StaffDashboard = lazy(() =>
  import('./pages/StaffDashboard').then((m) => ({ default: m.StaffDashboard })),
)
const FAQPage = lazy(() =>
  import('./pages/FAQPage').then((m) => ({ default: m.FAQPage })),
)

function HomeRedirect() {
  const { user, loading } = useAuth()
  if (loading) {
    return <div className="center-screen">Loading Cabuyao HAIN Center portal...</div>
  }
  if (!user) {
    return <Navigate to="/login" replace />
  }
  return <Navigate to={ROLE_HOME[user.role] || '/resident'} replace />
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<div className="center-screen">Loading Cabuyao HAIN Center portal...</div>}>
          <Routes>
            <Route path="/" element={<HomeRedirect />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/faq" element={<FAQPage />} />
            <Route
              path="/resident"
              element={
                <ProtectedRoute allowedRoles={['resident']}>
                  <ResidentDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/staff"
              element={
                <ProtectedRoute allowedRoles={['health_staff', 'admin']}>
                  <StaffDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  )
}
